import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { steadyFaces } from "../../src/world/steadyFaces";
import { Sculpt } from "../../src/world/sculptKit";

const ys = (m: { positions: readonly number[] }): number => Math.max(...m.positions.filter((_, i) => i % 3 === 1));
describe("surfaces that lie on each other", () => {
  it("moves a rug off the boards and leaves the boards", () => {
    const floor = emptyMesh(), rug = emptyMesh(); new Sculpt(floor, [2300, 900, 1400], 0.4).box(0, 0, 0, 4, 0.2, 4, [0.4, 0.3, 0.2]); new Sculpt(rug, [2300, 900, 1400], 0.4).box(0, 0.1, 0, 1, 0.104, 1, [0.8, 0.1, 0.1]);
    expect(steadyFaces([floor, rug])).toBe(1); expect(ys(floor)).toBeCloseTo(900.2, 4); expect(ys(rug) - ys(floor)).toBeCloseTo(CONFIG.interiorFaces.gap, 3); expect(steadyFaces([floor, rug])).toBe(0);
  });
  it("leaves alone what is well apart, side by side, or back to back", () => {
    const a = emptyMesh(), s = new Sculpt(a, [0, 0, 0], 0); s.box(0, 0, 0, 1, 1, 1, [1, 0, 0]); s.box(3, 0, 0, 1, 1.005, 1, [0, 1, 0]); s.box(0, 1.1, 0, 0.5, 0.2, 0.5, [0, 0, 1]);
    expect(steadyFaces([a])).toBe(0);
  });
});
