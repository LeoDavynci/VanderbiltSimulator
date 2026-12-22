import { describe, expect, it } from "vitest";
import { emptyMesh, type MeshData } from "../../src/world/buildingGeometry";
import { findOverlaps, type Tri } from "../../src/world/coplanar";
import { separateCoplanar } from "../../src/world/coplanarFix";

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

describe("separateCoplanar", () => {
  const quad = (size: number, shade: number): MeshData => ({ ...emptyMesh(),
    positions: [0, 0, 0, size, 0, 0, size, size, 0, 0, size, 0], normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
    uvs: Array(8).fill(0), colors: Array(4).fill([shade, shade, shade, 1]).flat(), indices: [0, 1, 2, 0, 2, 3] });
  const depths = (m: MeshData) => m.positions.filter((_, i) => i % 3 === 2).slice(0, 4); // the quad itself, before its sealed rim

  it("stands the smaller quads proud, one step each, and leaves the largest", () => {
    const meshes = [quad(4, 0.1), quad(2, 0.5), quad(1, 0.9)];
    separateCoplanar(meshes.map((mesh) => ({ mesh, material: "roof" })));
    expect(depths(meshes[0]!)).toEqual([0, 0, 0, 0]);
    expect(depths(meshes[1]!)).toEqual(Array(4).fill(0.013));
    expect(depths(meshes[2]!)).toEqual(Array(4).fill(0.026));
  });

  it("separates sloped paving that stores a straight up normal", () => {
    const slope = (size: number, shade: number): MeshData => ({ ...quad(size, shade),
      positions: [0, 0, 0, size, size / 10, 0, size, size / 10, size, 0, 0, size], normals: Array(4).fill([0, 1, 0]).flat() });
    const meshes = [slope(4, 0.1), slope(2, 0.5)];
    separateCoplanar(meshes.map((mesh) => ({ mesh, material: "roof" })));
    expect(meshes[1]!.positions[1]).toBeGreaterThan(0.012);
    expect(meshes[0]!.positions[1]).toBe(0);
  });
});
