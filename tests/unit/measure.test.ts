import { describe, expect, it } from "vitest";
import { toLatLon } from "../../shared/coords";
import { measure } from "../../tools/validate/measure";

const sources = {
  roof: () => ({ x0: 0, z0: 2, w: 2, h: 2, cell: 1, base: 150, dm: [100, 200, 300, -999] }),
  terrain: ([x, z]: [number, number]) => 150 + x - z,
};
const run = (job: Record<string, unknown>) => measure(job, sources);
const square = [[0, 0], [2, 0], [2, 2], [0, 2]];

describe("measured references", () => {
  it("samples north-first roof cells and excludes nodata", () => {
    expect(run({ kind: "roof", building: "way/1", region: square }))
      .toMatchObject({ samples: 3, cells: 4, coverage: 0.75, median: 20, mean: 20, p95: 29 });
    expect(run({ kind: "roof", building: "way/1", region: [[0, 1], [2, 1], [2, 2], [0, 2]] }))
      .toMatchObject({ samples: 2, median: 15 });
  });

  it("measures mixed coordinates, terrain and floor spacing", () => {
    expect(run({ kind: "distance", from: [0, 0], to: toLatLon({ x: 3, z: 4 }) }))
      .toMatchObject({ meters: expect.closeTo(5) });
    expect(run({ kind: "terrain", point: [4, 2] })).toEqual({ elevation: 152 });
    expect(run({ kind: "terrainDelta", from: [4, 2], to: [1, 2] })).toEqual({ meters: -3 });
    expect(run({ kind: "floorSpacing", lower: 150, upper: 162, intervals: 3 })).toEqual({ meters: 4 });
    expect(() => run({ kind: "floorSpacing", lower: 0, upper: 10, intervals: 0 })).toThrow();
  });

  it("reports overlap and signed model displacement and errors", () => {
    expect(run({ kind: "outline", reference: square, model: [[1, 0], [3, 0], [3, 2], [1, 2]] }))
      .toMatchObject({ referenceArea: 4, modelArea: 4, intersectionArea: 2, iou: 1 / 3, dx: 1, dz: 0, displacement: 1 });
    expect(run({ kind: "entrance", reference: [0, 0], model: [-3, 4] })).toEqual({ dx: -3, dz: 4, error: 5 });
    expect(run({ kind: "height", reference: 20, model: 18 })).toEqual({ delta: -2, error: 2 });
  });
});
