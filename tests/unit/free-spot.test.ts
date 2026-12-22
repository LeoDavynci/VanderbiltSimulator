import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { type Body, findOpen, findSpot, type Ground, SolidTris, standAt } from "../../src/player/freeSpot";

const S = CONFIG.student, B: Body = { r: S.radius, h: S.height / 2, mid: S.height / 2 };

/** A level sheet at height y. Its top side faces up, or down for an underside. */
function sheet(x0: number, x1: number, z0: number, z1: number, y: number, top = true): number[] {
  const a = [x0, y, z0], b = [x1, y, z0], c = [x1, y, z1], d = [x0, y, z1];
  return top ? [...a, ...b, ...c, ...a, ...c, ...d] : [...a, ...c, ...b, ...a, ...d, ...c];
}
/** An upright sheet from (x0, z0) to (x1, z1). */
function wall(x0: number, z0: number, x1: number, z1: number, y0: number, y1: number): number[] {
  const a = [x0, y0, z0], b = [x1, y0, z1], c = [x1, y1, z1], d = [x0, y1, z0];
  return [...a, ...b, ...c, ...a, ...c, ...d];
}
const floor = sheet(-40, 40, -40, 40, 0);
const world = (t: number[], more: Partial<Ground> = {}): Ground => { const s = new SolidTris(t); return { solids: () => s, clear: () => true, allowed: () => true, ...more }; };
const pen = (r: number, h: number) => [...wall(-r, -r, r, -r, 0, h), ...wall(r, -r, r, r, 0, h), ...wall(r, r, -r, r, 0, h), ...wall(-r, r, -r, -r, 0, h)];

describe("SolidTris", () => {
  it("measures how far the body reaches into a wall", () => {
    const s = new SolidTris(wall(-5, 0, 5, 0, 0, 3));
    expect(s.depth({ x: 0, y: 0, z: 1 }, B)).toBe(0);
    expect(s.depth({ x: 0, y: 0, z: S.radius / 2 }, B)).toBeCloseTo(0.5, 3);
    expect(s.depth({ x: 0, y: 0, z: 0 }, B)).toBeCloseTo(1, 3);
  });
  it("pushes a sunken body back out the side it came from", () => {
    const s = new SolidTris([...wall(-5, 0, 5, 0, 0, 3), ...wall(1, -5, 1, 5, 0, 3)]);
    for (const [x, z] of [[0.8, -0.1], [0.9, 0.2], [0, -0.3]] as const) {
      const p = { x, y: 0.05, z };
      expect(s.pushOut(p, B)).toBe(true);
      expect(Math.abs(p.z)).toBeGreaterThanOrEqual(S.radius * 0.99);
      expect(Math.sign(p.z)).toBe(Math.sign(z));
      expect(p.x).toBeLessThanOrEqual(1 - S.radius * 0.99);
    }
  });
  it("pushes a body out of a thin rail at waist height", () => {
    const s = new SolidTris(wall(-5, 0, 5, 0, 0.95, 1)), p = { x: 0, y: 0, z: 0.05 };
    expect(s.pushOut(p, B)).toBe(true);
    expect(p.z).toBeGreaterThan(0.3);
  });
});

describe("findSpot", () => {
  it("leaves a body on open ground where it is", () => {
    const spot = findSpot(world(floor), { x: 3, y: 0, z: 4 }, B)!;
    expect(spot).toMatchObject({ x: 3, z: 4 });
  });
  it("moves at least the asked distance, so a second press tries somewhere else", () => {
    const spot = findSpot(world(floor), { x: 3, y: 0, z: 4 }, B, CONFIG.unstick.moveM)!;
    expect(Math.hypot(spot.x - 3, spot.z - 4)).toBeCloseTo(CONFIG.unstick.moveM);
  });
  it("gets out of a railing, and out of a pen too small to walk in", () => {
    const rail = findSpot(world([...floor, ...wall(-9, 0, 9, 0, 0.1, 1)]), { x: 0, y: 0, z: 0 }, B)!;
    expect(Math.abs(rail.z)).toBeGreaterThan(S.radius);
    const out = findSpot(world([...floor, ...pen(2.5, 2)]), { x: 0, y: 0, z: 0 }, B)!;
    expect(Math.max(Math.abs(out.x), Math.abs(out.z))).toBeGreaterThan(2.5 + S.radius * 0.9);
  });
  it("does not leave anyone inside a terrace, but is fine under a roof with an underside", () => {
    const p = { x: 0, y: 0, z: 0 }, top = sheet(-9, 9, -9, 9, 3);
    expect(standAt(world([...floor, ...top]), 0, 0, 0, B)?.y).toBeGreaterThan(3); // up on the deck instead
    expect(findSpot(world([...floor, ...top, ...sheet(-9, 9, -9, 9, 2.8, false)]), p, B)!.y).toBeLessThan(0.5);
  });
  it("keeps off buildings and out of trees", () => {
    const g = world(floor, { allowed: (x) => x > 4, clear: (x) => x > 6 }), spot = findSpot(g, { x: 0, y: 0, z: 0 }, B)!;
    expect(spot.x).toBeGreaterThan(6);
  });
  it("walks up a stair but not up a wall", () => {
    const steps = Array.from({ length: 30 }, (_, i) => [...sheet(-1, 1, i * 0.3, i * 0.3 + 0.3, i * 0.15), ...wall(-1, i * 0.3, 1, i * 0.3, (i - 1) * 0.15, i * 0.15)]).flat();
    expect(standAt(world(steps), 0, 0, 0.5, B)).not.toBeNull();
    expect(standAt(world(sheet(-1, 1, -1, 1, 0)), 0, 0, 0, B)).toBeNull(); // a ledge with a drop all round
  });
  it("falls back to anywhere outdoors when nothing is loaded", () => {
    const g = world([], { allowed: (x) => x > 4 });
    expect(findSpot(g, { x: 0, y: 0, z: 0 }, B)).toBeNull();
    expect(findOpen(g, { x: 0, y: 0, z: 0 }).x).toBeGreaterThan(4);
  });
});
