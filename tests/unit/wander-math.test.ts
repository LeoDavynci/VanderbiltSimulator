import { describe, expect, it } from "vitest";
import { Wanderer, type WanderTuning } from "../../src/npc/wanderMath";
import { buildGraph } from "../../src/props/sidewalkGraph";

const K: WanderTuning = { speed: 2, idleMin: 1, idleMax: 1, rangeM: 100, nodeM: 15, turnRate: 100 };
const line = buildGraph([{ points: [[0, 0], [30, 0], [30, 40]] }], 0);

describe("Wanderer", () => {
  it("rests first, then walks the sidewalk and rests again at the end", () => {
    const w = new Wanderer(2, 1, 0, line, K, () => 0.99); // always picks the last goal
    w.step(0.5);
    expect([w.x, w.z, w.speed]).toEqual([2, 1, 0]);
    w.step(0.6); // the rest is over: it sets off
    expect(w.speed).toBe(2);
    let top = 0;
    for (let i = 0; i < 400; i++) { w.step(0.25); top = Math.max(top, w.z); if (w.speed === 0 && i > 5) break; }
    expect(w.speed).toBe(0);
    expect(Math.hypot(w.x - 30, w.z - 40)).toBeLessThan(0.5); // at the far end of the walk
  });
  it("turns toward where it walks", () => {
    const w = new Wanderer(0, 0, Math.PI, line, K, () => 0.99);
    for (let i = 0; i < 8; i++) w.step(0.25);
    expect(w.yaw).toBeCloseTo(Math.PI / 2, 1); // heading east along the first stretch
  });
  it("stands still with no walk nearby, or no map yet", () => {
    for (const w of [new Wanderer(500, 500, 0, line, K), new Wanderer(0, 0, 0, null, K)]) {
      for (let i = 0; i < 40; i++) w.step(0.25);
      expect([w.x, w.z, w.speed]).toEqual([w.x, w.z, 0]);
    }
    const far = new Wanderer(500, 500, 0, line, K);
    for (let i = 0; i < 40; i++) far.step(0.25);
    expect([far.x, far.z]).toEqual([500, 500]);
  });
});
