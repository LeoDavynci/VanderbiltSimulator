import { test } from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";

// Wrangler bundles the bots' map as bytes; Node cannot load it, and these tests spawn no bots.
registerHooks({
  load: (url, context, next) =>
    url.endsWith(".bin") ? { format: "module", source: "export default new ArrayBuffer(0)", shortCircuit: true } : next(url, context),
});
const { default: worker, Room } = await import("../../server/src/worker.ts");

test("the report is for Owners from the dashboard's own origin", async (t) => {
  const id = crypto.randomUUID(),
    origin = "https://admin.example",
    rooms = new Map();
  const env = {
    ADMIN_ORIGIN: origin,
    SUPABASE_SERVICE_ROLE_KEY: "stub",
    READS: { limit: async () => ({ success: true }) },
    ROOM: {
      idFromName: (k) => k,
      get: (k) => ({ fetch: (url, opts) => rooms.get(k).fetch(new Request(url, opts)) }),
    },
  };
  rooms.set("!presence", new Room({}, env));
  const request = (path, from = origin) =>
    worker.fetch(
      new Request("https://relay.example/" + path, { headers: { Origin: from, Authorization: "Bearer synthetic" } }),
      env,
    );
  let role;
  t.mock.method(globalThis, "fetch", async (url) => {
    if (url.endsWith("/user")) return Response.json({ id, app_metadata: { dashboard_role: role } });
    if (url.endsWith("ops_report")) return Response.json({ players: [] });
    if (url.endsWith("ops_sessions")) return Response.json([{ sid: "abcd" }]);
    return new Response(null, { status: 204 });
  });
  await rooms
    .get("!presence")
    .fetch(
      new Request("https://relay/internal", {
        method: "POST",
        body: JSON.stringify({
          room: "lobby",
          ids: [id],
          dots: [{ id: 3, name: "Magnolia", x: 12.4, z: -28.6, guest: false, ride: 2, account: "should-not-leak" }],
        }),
      }),
    );
  assert.equal((await request("admin/report?days=1")).status, 403);
  assert.ok(!(await (await request("internal")).text()).includes(id));
  role = "Owner";
  assert.equal((await request("admin/report?days=1", "https://other.example")).status, 403);
  assert.equal((await request("admin/command")).status, 404);
  const report = await (await request("admin/report?days=1")).json();
  assert.deepEqual(report.online, [id]);
  assert.deepEqual(report.live, [{ id: 3, name: "Magnolia", x: 12, z: -29, room: "lobby", guest: false, ride: 2 }]);
  assert.ok(!JSON.stringify(report.live).includes("should-not-leak"));
  assert.deepEqual(report.log, [{ sid: "abcd" }]);
});

test("secret keys use apikey alone, legacy JWTs also use bearer auth", async (t) => {
  const { rpc } = await import("../../server/src/admin.ts");
  const seen = [];
  t.mock.method(globalThis, "fetch", async (_, init) => {
    seen.push(init.headers);
    return Response.json(true);
  });
  for (const key of ["sb_secret_fixture", "legacy.jwt.fixture"]) {
    await rpc({ SUPABASE_SERVICE_ROLE_KEY: key }, "peak", {});
  }
  assert.equal(seen[0].apikey, "sb_secret_fixture");
  assert.equal(seen[0].authorization, undefined);
  assert.equal(seen[1].authorization, "Bearer legacy.jwt.fixture");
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
      await room.record(p, JSON.stringify({t:"metrics", samples:{"FPS:56":1}}));
      await room.record(p, JSON.stringify({t:"beat", sid:crypto.randomUUID(), seq:0, spans:[]}));
      if (p === dev) assert.deepEqual(writes, []);
    }
    assert.deepEqual(writes, ["ops_metrics", "ops_beat", "ops_tag"]);
  } finally {
    clearInterval(room.pulse);
  }
});
