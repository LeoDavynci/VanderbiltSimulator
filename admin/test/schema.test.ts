import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { type Audience, type Report, validCommand, type Command } from "../../shared/admin";
const uid = "12345678-1234-1234-1234-123456789012";
test("role and command validation", () => {
  const c: Command = { id: uid, action: "Ban", target: uid, minutes: 15, value: "", reason: "Test" };
  assert.ok(validCommand(c, "Moderator"));
  assert.ok(!validCommand(c, "Developer"));
  assert.ok(!validCommand({ ...c, target: "guest:lobby:" + uid }, "Owner"));
  assert.ok(!validCommand({ ...c, reason: " " }, "Owner"));
  const weather: Command = { ...c, action: "Weather", target: "lobby", value: "rain" };
  assert.ok(validCommand(weather, "Developer"));
  assert.ok(!validCommand(weather, "Analyst"));
  assert.ok(!validCommand({ ...weather, value: "bad" }, "Owner"));
});
test("fresh database, sessions, reports, redaction and moderation", async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
 create schema auth;create table auth.users(id uuid primary key,email text,raw_user_meta_data jsonb,last_sign_in_at timestamptz);
 create table public.player_stats(user_id uuid,time_played_sec int,discovered text[],webs_swung int,updated_at timestamptz);
 create table public.chat_log(user_id uuid,name text,message text,email text,sent_at timestamptz);
 grant usage on schema auth to service_role;grant select on auth.users,public.player_stats,public.chat_log to service_role;
 insert into auth.users values('${uid}','test@example.invalid','{"name":"Demo"}',now());
 insert into public.chat_log values('${uid}','Demo','hi','test@example.invalid',now());`);
    await db.exec(
      readFileSync(new URL("../../supabase/migrations/20261221000000_game_admin.sql", import.meta.url), "utf8"),
    );
    await db.exec("set role authenticated");
    await assert.rejects(db.query("select public.ops_report('Owner',1,'')"), /permission denied/);
    await assert.rejects(db.query("select public.ops_audience()"), /permission denied/);
    await db.exec("set role service_role");
    const get = async (role: string) =>
      (await db.query<{ r: Report }>("select public.ops_report($1,7,'') r", [role])).rows[0].r;
    assert.equal((await get("Owner")).players.length, 1);
    await db.exec(`select ops_beat('${uid}','${uid}','lobby',0,'[]',false);
 update operations.sessions set started=now()-interval '100 seconds',seen=now()-interval '55 seconds';
 select ops_beat('${uid}','${uid}','lobby',1,'[[45000,90000,"active"]]',true);
 select ops_beat('${uid}','${uid}','lobby',1,'[[45000,90000,"active"]]',true);
 insert into operations.sessions values(gen_random_uuid(),'${uid}',now()-interval '60 seconds',now(),2,true);
 insert into operations.activity select id,'lobby',tstzrange(now()-interval '60 seconds',now()),'active' from operations.sessions where id<>'${uid}';
 select ops_metrics('{"Visit · Rand Hall":6,"Visit · Secret":3,"FPS:56":6}');
 select ops_peak('',10);`);
    const owner = await get("Owner");
    assert.equal(owner.players[0].active, 60);
    assert.equal(owner.players[0].sessions, 2);
    assert.equal(owner.totals.unique, 1);
    assert.equal(owner.players[0].email, "test@example.invalid");
    assert.deepEqual(owner.visits, [["Rand Hall", 6]]);
    assert.ok(!JSON.stringify(await get("Moderator")).includes("@"));
    const analyst = await get("Analyst");
    assert.equal(analyst.players.length + analyst.audit.length + analyst.chat.length, 0);
    for (const expected of [true, false]) {
      const res = await db.query<{ ok: boolean }>("select ops_begin($1,$2) ok", [
        JSON.stringify({ id: uid, action: "Ban", target: uid, minutes: 5, reason: "test" }),
        uid,
      ]);
      assert.equal(res.rows[0].ok, expected);
    }
    assert.ok((await get("Owner")).players[0].banned);
    await db.exec(`update operations.history set first_play=now()-interval '91 days';select ops_cleanup()`);
    assert.equal((await get("Owner")).totals.first, 0);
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
    assert.deepEqual((await get("Analyst")).audience, counts);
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
    assert.deepEqual(
      older.windows.map((w) => w.guests),
      [0, 0, 1],
    );
    assert.equal(older.windows[2].fresh, 1);
  } finally {
    await db.close();
  }
});
