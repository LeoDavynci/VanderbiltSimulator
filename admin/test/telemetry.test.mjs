import { test } from "node:test";
import assert from "node:assert/strict";
import { PlayAnalytics } from "../../src/systems/playAnalytics.ts";

test("five minutes of play, idle cutoff, pause and anonymous metric packets", (t) => {
  const listeners = {},
    packets = [];
  globalThis.window = { addEventListener: (k, cb) => (listeners[k] = cb) };
  globalThis.document = { hidden: false, addEventListener: (k, cb) => (listeners[k] = cb) };
  globalThis.matchMedia = () => ({ matches: false });
  let now = 1000000;
  t.mock.method(Date, "now", () => now);
  t.mock.method(globalThis, "setInterval", () => 0);
  const a = new PlayAnalytics(
    () => ({ playing: true, paused: false, indoors: false, ride: 0, swing: false, fps: 60 }),
    (m) => packets.push(m),
    () => ["Furman Hall"],
    () => ({ x: 509, z: -722 }),
  );
  a.connect();
  for (let i = 1; i <= 300; i++) {
    now += 1000;
    if (i <= 120) listeners.keydown();
    a.tick();
  }
  document.hidden = true;
  listeners.visibilitychange();
  now += 10000;
  a.finish();
  const beats = packets.filter((p) => p.t === "beat");
  const sums = { active: 0, idle: 0, paused: 0 };
  for (const p of beats) for (const [l, h, state] of p.spans) sums[state] += h - l;
  assert.deepEqual(sums, { active: 180000, idle: 120000, paused: 10000 });
  assert.equal(beats.at(-1).finished, true);
  assert.ok(!JSON.stringify(beats).includes("Furman"));
  const metrics = packets.filter((p) => p.t === "metrics");
  assert.equal(metrics.filter((p) => p.samples["Visit · Furman Hall"]).length, 1);
  assert.ok(metrics.some((p) => p.samples["Cell · 20,-29"] >= 1));
  assert.ok(!JSON.stringify(beats).includes("Cell"));
  assert.ok(metrics.every((p) => !p.sid));
  a.connect();
  assert.notEqual(packets.filter((p) => p.t === "beat").at(-1).sid, beats[0].sid);
});

test("guest keys persist across visits and never accompany signed-in play", (t) => {
  const storage = new Map(),
    packets = [];
  globalThis.localStorage = { getItem: (k) => storage.get(k), setItem: (k, v) => storage.set(k, v) };
  globalThis.window = { addEventListener: () => {} };
  globalThis.document = { hidden: false, addEventListener: () => {} };
  globalThis.matchMedia = () => ({ matches: false });
  t.mock.method(globalThis, "setInterval", () => 0);
  const make = () =>
    new PlayAnalytics(
      () => ({ playing: true, paused: false, indoors: false, ride: 0, swing: false, fps: 60 }),
      (m) => packets.push(m),
      () => [],
    );
  make().connect(true);
  assert.equal(storage.size, 1);
  const second = make();
  second.connect(true);
  second.finish();
  second.connect(false);
  const beats = packets.filter((m) => m.t === "beat");
  assert.ok(beats[0].browser);
  assert.equal(beats[0].browser, beats[1].browser);
  assert.notEqual(beats[0].sid, beats[1].sid);
  assert.ok(!beats.at(-1).browser);
  assert.ok(!packets.some((m) => m.t === "metrics" && m.browser));
});
