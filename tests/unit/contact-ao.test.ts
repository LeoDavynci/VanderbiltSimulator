import { describe, expect, it } from "vitest";
import { contactAoStrip } from "../../src/world/contactAo";

const sq: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10]];
const inside = (x: number, z: number): boolean => x > 0 && x < 10 && z > 0 && z < 10;

describe("contactAoStrip", () => {
  for (const [name, ring] of [["either winding", sq], ["reversed", [...sq].reverse()]] as const) {
    it(`pushes the outer edge away from the building, ${name}`, () => {
      const s = contactAoStrip(ring, () => 2, 1, 0.3, 0.05);
      expect(s.positions.length).toBe(ring.length * 6);
      for (let i = 0; i < ring.length; i++) {
        const [ix, iy, iz, ox, , oz] = s.positions.slice(i * 6, i * 6 + 6);
        expect(iy).toBeCloseTo(2.05, 5);
        expect(inside(ox!, oz!)).toBe(false);
        expect(Math.hypot(ox! - ix!, oz! - iz!)).toBeGreaterThan(0.99);
      }
      expect(s.colors.filter((_, k) => k % 8 === 3)).toEqual(ring.map(() => 0.3));
      expect(s.indices).toHaveLength(ring.length * 6);
    });
  }
  it("ignores a closing duplicate and a degenerate footprint", () => {
    expect(contactAoStrip([...sq, sq[0]!], () => 0).positions.length).toBe(24);
    expect(contactAoStrip([[0, 0], [1, 1]], () => 0).indices).toHaveLength(0);
  });
});
