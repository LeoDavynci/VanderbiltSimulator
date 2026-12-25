import { describe, expect, it } from "vitest";
import type { WallBand } from "../../shared/buildingSpecs";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { addWallBands } from "../../src/world/wallBands";

const corners = (extra: Partial<WallBand>): number[][] => {
  const roofs = emptyMesh();
  addWallBands(roofs, 0, [{ path: [[0, 0], [10, 0]], y: [5], h: 2, pitch: 20, plain: true, glass: "night", frame: "iron", ...extra }], 0);
  const p = roofs.glass!.positions;
  return Array.from({ length: p.length / 3 }, (_, i) => [p[i * 3]!, p[i * 3 + 1]!, p[i * 3 + 2]!]);
};
const spread = (v: number[]): number => Math.max(...v) - Math.min(...v);
/** How far apart the panes' lower and upper edges stand, measured across the wall. */
const depth = (points: number[][]): number => {
  const low = points.filter((p) => p[1] === 5), high = points.filter((p) => p[1] === 7);
  return Math.min(...low.map((a) => Math.min(...high.map((b) => Math.hypot(a[0]! - b[0]!, a[2]! - b[2]!)))));
};

describe("wall bands", () => {
  it("keeps a plain band upright and level", () => {
    expect(depth(corners({}))).toBeCloseTo(0);
    expect(spread(corners({}).map((p) => p[1]!))).toBeCloseTo(2);
  });
  it("leans back by the rate above the foot only", () => {
    expect(depth(corners({ lean: { foot: 5, rate: 0.5 } }))).toBeCloseTo(1);
    expect(depth(corners({ lean: { foot: 9, rate: 0.5 } }))).toBeCloseTo(0);
  });
  it("climbs along the path with the grade", () => {
    expect(spread(corners({ grade: 0.1 }).map((p) => p[1]!))).toBeCloseTo(3);
  });
});
