import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import type { Audience, Report, Visit } from "../../shared/admin";
const uid = "12345678-1234-1234-1234-123456789012";
test("fresh database, sessions and reports", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb,last_sign_in_at timestamptz);
 create table public.player_stats(user_id uuid,time_played_sec int,discovered text[],webs_swung int,updated_at timestamptz);
 create table public.chat_log(user_id uuid,email text,name text,message text,sent_at timestamptz default now());
 grant usage on schema auth to service_role;grant select on auth.users,public.player_stats to service_role;
 insert into auth.users values('${uid}','test@example.invalid','{"name":"Demo"}',now());`);
    await db.exec(
      readFileSync(new URL("../../supabase/migrations/20261221000000_game_admin.sql", import.meta.url), "utf8"),
    );
    await db.exec(
      readFileSync(new URL("../../supabase/migrations/20261224000000_ops_sessions.sql", import.meta.url), "utf8"),
    );
    await db.exec(
      readFileSync(new URL("../../supabase/migrations/20261225000000_ops_console.sql", import.meta.url), "utf8"),
    );
    await db.exec(
      readFileSync(new URL("../../supabase/migrations/20261225000001_hourly_week.sql", import.meta.url), "utf8"),
    );
    await db.exec("set role authenticated");
    await assert.rejects(db.query("select public.ops_chat(1)"), /permission denied/);
    await assert.rejects(db.query("select public.ops_line('x','y')"), /permission denied/);
    await assert.rejects(db.query("select public.ops_sessions(1,'')"), /permission denied/);
    await assert.rejects(db.query("select public.ops_report(1,'')"), /permission denied/);
    await assert.rejects(db.query("select public.ops_audience()"), /permission denied/);
    await db.exec("set role service_role");
    const get = async () => (await db.query<{ r: Report }>("select public.ops_report(7,'') r")).rows[0].r;
    assert.equal((await get()).players.length, 1);
    await db.exec(`insert into operations.peaks
      select ((now() at time zone 'America/Chicago')::date - 6 + h) at time zone 'America/Chicago', '', n
      from (values (time '14:00', 3), (time '09:00', 8)) v(h,n)`);
    const week = (await get()).trend;
    assert.deepEqual(week.map(([label, n]) => [label.slice(8), n]), [["9 AM", 8], ["2 PM", 3]]);
    assert.match(week[0][0], /^[A-Z][a-z]{2} [0-9]{2}, /);
    const month = (await db.query<{ r: Report }>("select public.ops_report(30,'') r")).rows[0].r;
    assert.deepEqual(month.trend, [[week[0][0].slice(0, 6), 8]]);
    await db.exec(`select ops_beat('${uid}','${uid}','lobby',0,'[]',false);
 update operations.sessions set started=now()-interval '100 seconds',seen=now()-interval '55 seconds';
 select ops_beat('${uid}','${uid}','lobby',1,'[[45000,90000,"active"]]',true);
 select ops_beat('${uid}','${uid}','lobby',1,'[[45000,90000,"active"]]',true);
 insert into operations.sessions values(gen_random_uuid(),'${uid}',now()-interval '60 seconds',now(),2,true);
 insert into operations.activity select id,'lobby',tstzrange(now()-interval '60 seconds',now()),'active' from operations.sessions where id<>'${uid}';
 select ops_metrics('{"Visit · Rand Hall":6,"Visit · Secret":3,"FPS:56":6}');
 select ops_peak('',10);`);
    const owner = await get();
    const log = (await db.query<{ l: Visit[] }>("select public.ops_sessions(7,'lobby') l")).rows[0].l;
    assert.equal(log.length, 2);
    assert.ok(log.every((v) => v.name === "Demo" && !v.guest && v.sid.length === 8 && v.left && v.joined < v.left));
    assert.equal(owner.players[0].active, 60);
    assert.equal(owner.players[0].sessions, 2);
    assert.equal(owner.totals.unique, 1);
    assert.equal(owner.players[0].email, "test@example.invalid");
    assert.deepEqual(owner.visits, [["Rand Hall", 6]]);
    await db.exec(`update operations.history set first_play=now()-interval '91 days';select ops_cleanup()`);
    assert.equal((await get()).totals.first, 0);
    const guest = crypto.randomUUID();
    for (const state of ["active", "active", "paused"]) {
      const sid = crypto.randomUUID(),
        browser = state === "active" ? guest : crypto.randomUUID();
      await db.exec(`select ops_beat('${sid}',null,'lobby',0,'[]',false,'${browser}');
       update operations.sessions set started=now()-interval '30 seconds',seen=now()-interval '30 seconds' where id='${sid}';
       select ops_beat('${sid}',null,'lobby',1,'[[0,30000,"${state}"]]',true,'${browser}');`);
    }
    const audience = async () => (await db.query<{ a: Audience }>("select ops_audience() a")).rows[0].a;
    const counts = await audience();
    assert.equal(counts.accounts, 1);
    assert.equal(counts.guests, 1);
    assert.ok(!JSON.stringify(counts).includes(guest));
    assert.deepEqual(counts.windows[1], { days: 7, accounts: 1, guests: 1, fresh: 1, returning: 1, average: 41,
      guestStats: { fresh: 1, returning: 0, sessions: 2, seconds: 60, average: 30 },
    });
    assert.deepEqual((await get()).audience, counts);
    await db.exec("update operations.guest_history set first_day=(now() at time zone 'America/Chicago')::date-9");
    assert.equal((await audience()).windows[1].guestStats?.returning, 1);
    assert.equal((await audience()).windows[1].guestStats?.fresh, 0);
    // A browser without storage contributes playtime without inventing an identity.
    const sid = crypto.randomUUID();
    await db.exec(`select ops_beat('${sid}',null,'lobby',0,'[]',false);
      update operations.sessions set started=now()-interval '12 seconds',seen=now()-interval '12 seconds' where id='${sid}';
      select ops_beat('${sid}',null,'lobby',1,'[[0,12000,"active"]]',false);`);
    const latest = (await audience()).windows[1];
    assert.equal(latest.guests, 1);
    assert.deepEqual(latest.guestStats, { fresh: 0, returning: 1, sessions: 3, seconds: 72, average: 30 });
    await db.exec(`update operations.guest_history set first_day=(now() at time zone 'America/Chicago')::date-9;
       update operations.guest_days set day=(now() at time zone 'America/Chicago')::date-9 where day=(select max(day) from operations.guest_days);
       delete from operations.guest_days where day>(now() at time zone 'America/Chicago')::date-9;`);
    const older = await audience();
    await db.exec(`select ops_tag('${sid}','Commodore0417');select ops_line('Commodore0417','hi');`);
    const visits = (await db.query<{ l: Visit[] }>("select public.ops_sessions(30,'') l")).rows[0].l;
    assert.ok(visits.some((v) => v.guest && v.name === "Commodore0417"));
    const said = (await db.query<{ c: { name: string; text: string }[] }>("select public.ops_chat(1) c")).rows[0].c;
    assert.deepEqual(said.map((c) => [c.name, c.text]), [["Commodore0417", "hi"]]);
    assert.deepEqual(
      older.windows.map((w) => w.guests),
      [0, 0, 1],
    );
    assert.equal(older.windows[2].fresh, 1);
  } finally {
    await db.close();
  }
});
