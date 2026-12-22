import { describe, expect, it } from "vitest";
import { findOverlaps, type Tri } from "../../tools/zfight/overlap";

const tri = (look: string, x: number, z = 0, facing = 1): Tri => ({
  p: [[x, 0, z], [x + 2, 0, z], [x, 2, z]], n: [0, 0, facing], uv: [[0, 0], [1, 0], [0, 1]], look, owner: look,
});
const run = (...tris: Tri[]) => findOverlaps(tris, { gap: 0.006, minArea: 0.05, uvTolerance: 0.02 });

describe("findOverlaps", () => {
  it("reports two different faces in one plane with their shared area", () => {
    const [hit] = run(tri("brick", 0), tri("stone", 1));
    expect(hit!.area).toBeCloseTo(0.5);
  });
  it("finds a pair split across two depth bins", () => {
    expect(run(tri("brick", 0, 0.048), tri("stone", 0, 0.052))).toHaveLength(1);
  });
  it("ignores faces apart in depth, facing opposite ways, only touching, or identical", () => {
    expect(run(tri("brick", 0), tri("stone", 0, 0.02))).toHaveLength(0);
    expect(run(tri("brick", 0), tri("stone", 0, 0, -1))).toHaveLength(0);
    expect(run(tri("brick", 0), tri("stone", 2))).toHaveLength(0);
    expect(run(tri("brick", 0), tri("brick", 0))).toHaveLength(0);
  });
});
