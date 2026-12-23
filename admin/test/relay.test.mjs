import { test } from "node:test";
import assert from "node:assert/strict";
import worker, { Room } from "../../server/src/worker.ts";

test("private routes, live role checks, room scope and duplicate requests", async (t) => {
  const id = crypto.randomUUID(),
    origin = "https://admin.example",
    audit = new Map(),
    rooms = new Map();
  const env = {
    ADMIN_ORIGIN: origin,
    SUPABASE_SERVICE_ROLE_KEY: "stub",
    ROOM: {
      idFromName: (k) => k,
      get: (k) => ({ fetch: (url, opts) => rooms.get(k).fetch(new Request(url, opts)) }),
    },
  };
  for (const key of ["!presence", "lobby", "commons"]) {
    const instance = new Room({}, env);
    instance.room = key;
    rooms.set(key, instance);
  }
  const request = (path, body) =>
    worker.fetch(
      new Request("https://relay.example/" + path, {
        method: body ? "POST" : "GET",
        headers: { Origin: origin, Authorization: "Bearer synthetic" },
        body: JSON.stringify(body),
      }),
      env,
    );
  let role;
  t.mock.method(globalThis, "fetch", async (url, init) => {
    if (url.endsWith("/user")) return Response.json({ id, app_metadata: { dashboard_role: role } });
    const args = JSON.parse(init.body);
    if (url.endsWith("ops_report")) return Response.json({ players: [], audit: [], chat: [] });
    if (url.endsWith("ops_begin")) {
      if (audit.has(args.cmd.id)) return Response.json(false);
      audit.set(args.cmd.id, "pending");
      return Response.json(true);
    }
    if (url.endsWith("ops_finish")) audit.set(args.request_id, args.outcome);
    return new Response(null, { status: 204 });
  });
  const messages = { lobby: [], commons: [] };
  for (const room of Object.keys(messages)) {
    rooms.get(room).players.set({ send: (s) => messages[room].push(JSON.parse(s)) }, { account: id });
    await rooms
      .get("!presence")
      .fetch(new Request("https://relay/internal", { method: "POST", body: JSON.stringify({ room, ids: [id] }) }));
  }
  assert.equal((await request("admin/report?days=1")).status, 403);
  assert.ok(!(await (await request("internal")).text()).includes(id));
  role = "Analyst";
  const report = await (await request("admin/report?days=1")).json();
  assert.equal(report.online.length, 1);
  assert.ok(!JSON.stringify(report).includes(id));
  const cmd = {
    action: "Weather",
    target: "lobby",
    minutes: 5,
    reason: "test",
    value: "snow",
    id: crypto.randomUUID(),
  };
  assert.equal((await request("admin/command", cmd)).status, 403);
  role = "Developer";
  try {
    assert.equal((await request("admin/command", cmd)).status, 200);
    assert.equal((await request("admin/command", cmd)).status, 409);
    assert.equal(audit.get(cmd.id), "confirmed");
    assert.deepEqual(
      messages.lobby.map((m) => m.weather),
      ["snow"],
    );
    assert.deepEqual(messages.commons, []);
  } finally {
    for (const timer of rooms.get("lobby").timers.values()) clearTimeout(timer);
  }
});

test("secret keys use apikey alone, legacy JWTs also use bearer auth", async (t) => {
  const { rpc } = await import("../../server/src/admin.ts");
  const seen = [];
  t.mock.method(globalThis, "fetch", async (_, init) => {
    seen.push(init.headers);
    return Response.json(true);
  });
  for (const key of ["sb_secret_fixture", "legacy.jwt.fixture"]) {
    await rpc({ SUPABASE_SERVICE_ROLE_KEY: key }, "limits", {});
  }
  assert.equal(seen[0].apikey, "sb_secret_fixture");
  assert.equal(seen[0].authorization, undefined);
  assert.equal(seen[1].authorization, "Bearer legacy.jwt.fixture");
});

test("guest names are checked on join and guest chat still respects mutes", async () => {
  const room = new Room({}, { SUPABASE_SERVICE_ROLE_KEY: "stub" });
  const heard = [],
    feedback = [];
  const from = { send: (m) => feedback.push(JSON.parse(m)) };
  const player = {
    id: 3,
    hi: false,
    muted: 0,
    pending: Promise.resolve(),
    offences: { mutedUntil: 0, strikes: [] },
  };
  room.players.set(from, player);
  room.players.set({ send: (m) => heard.push(JSON.parse(m)) }, { social: true });
  const join = (name) => room.onMessage(from, player, JSON.stringify({ t: "hi", name, social: true }));
  join("f.u.c.k");
  assert.equal(heard.at(-1).name, "Student");
  join("Guest_21");
  await room.chat(from, player, { text: "hello" });
  assert.equal(heard.at(-1).name, "Guest_21");
  assert.equal(heard.at(-1).text, "hello");
  player.muted = Date.now() + 60000;
  await room.chat(from, player, { text: "blocked" });
  assert.equal(feedback.at(-1).t, "unsent");
  assert.equal(heard.at(-1).text, "hello");
});

test("dev sockets use lobby capacity but never contribute activity, metrics or peaks", async (t) => {
  const snapshots = [], writes = [];
  const room = new Room({}, {
    SUPABASE_SERVICE_ROLE_KEY: "stub",
    ROOM: { idFromName: k => k, get: () => ({
      fetch: async (_, init) => { snapshots.push(JSON.parse(init.body).ids); return new Response(); }
    }) },
  });
  t.mock.method(globalThis, "fetch", async (url) => {
    writes.push(url.split("/").pop());
    return Response.json(true);
  });
  const dev = { production: false, guest: "guest:dev" };
  const prod = { production: true, guest: "guest:live" };
  room.players.set({}, dev);
  room.players.set({}, prod);
  try {
    room.presence();
    assert.deepEqual(snapshots, [["guest:live"]]);
    const status = await (await room.fetch(new Request("https://relay.example/status"))).json();
    assert.equal(status.online, 2);
    assert.equal(status.productionOnline, 1);
    for (const p of [dev, prod]) {
      await room.record({}, p, JSON.stringify({t:"metrics", samples:{"FPS:56":1}}));
      await room.record({}, p, JSON.stringify({t:"beat", sid:crypto.randomUUID(), seq:0, spans:[]}));
      if (p === dev) assert.deepEqual(writes, []);
    }
    assert.deepEqual(writes, ["ops_metrics", "ops_beat"]);
  } finally {
    clearInterval(room.pulse);
  }
});
