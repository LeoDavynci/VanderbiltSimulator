import { describe, expect, it } from "vitest";
import { WallStop } from "../../src/player/wallStop";

const from = { x: 0, y: 1, z: 0 };

describe("WallStop", () => {
  it("undoes a blocked push and holds it until the player turns, moves or jumps", () => {
    const wall = new WallStop(), p = { x: 0, y: 1, z: 0.02 };
    wall.check(p, from, 0, 0.14, true, () => true);
    expect(p).toEqual(from);
    expect(wall.holds(p, 0, 0.14)).toBe(true);
    expect(wall.holds(p, 0.14, 0)).toBe(false);
    expect(wall.holds({ ...p, x: 0.2 }, 0, 0.14)).toBe(false);
    expect(wall.holds({ ...p, y: 1.3 }, 0, 0.14)).toBe(false);
  });
  it("allows the same push once a sliding gate moves clear", () => {
    const wall = new WallStop(), p = { ...from };
    wall.check(p, from, 0, 0.14, true, () => true);
    wall.clear();
    expect(wall.holds(p, 0, 0.14)).toBe(false);
  });
  it("leaves alone a slide along a wall, a ride up a lip and open ground", () => {
    for (const [end, hit] of [[{ x: 0.1, y: 1, z: 0 }, true], [{ x: 0, y: 1.05, z: 0.02 }, true], [{ x: 0, y: 1, z: 0.02 }, false]] as const) {
      const wall = new WallStop(), p = { ...end };
      wall.check(p, from, 0, 0.14, hit, () => true);
      expect(p).toEqual(end);
      expect(wall.holds(p, 0, 0.14)).toBe(false);
    }
  });
  it("does not hold a push that nothing upright stands in the way of", () => {
    const wall = new WallStop(), p = { x: 0, y: 1, z: 0.02 };
    wall.check(p, from, 0, 0.14, true, () => false);
    expect(p.z).toBe(0.02);
    expect(wall.holds(p, 0, 0.14)).toBe(false);
  });
});
