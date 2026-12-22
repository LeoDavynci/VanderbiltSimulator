import earcut from "earcut";
import { describe, expect, it } from "vitest";
import type { GabledWall } from "../../shared/gabledWall";
import { emptyMesh, type MeshData } from "../../src/world/buildingGeometry";
import { addGabledWall, trimOutline, wallOutline } from "../../src/world/gabledWall";

const wall: GabledWall = { u: 0, w: 0, width: 12, y0: 0, eave: 15, ridge: 18, thick: 1, facade: "brick_divinity_plain", coping: 0.3,
  openings: [{ at: 0, width: 3, y: 1, shoulder: 10, apex: 11, frame: 0.5, proud: 0.1, back: { width: 2, shoulder: 9, apex: 9.6 } }] };
/** Area of the triangles standing in the plane z = at. */
const areaAt = (m: MeshData, at: number): number => {
  let area = 0;
  const p = (i: number): number[] => m.positions.slice(i * 3, i * 3 + 3);
  for (let i = 0; i < m.indices.length; i += 3) {
    const [a, b, c] = [p(m.indices[i]!), p(m.indices[i + 1]!), p(m.indices[i + 2]!)] as [number[], number[], number[]];
    if ([a, b, c].some((v) => Math.abs(v[2]! - at) > 1e-6)) continue;
    area += Math.abs((b[0]! - a[0]!) * (c[1]! - a[1]!) - (c[0]! - a[0]!) * (b[1]! - a[1]!)) / 2;
  }
  return area;
};

describe("gabled wall", () => {
  it("keeps the trim the same width on the legs and square to the slanted head", () => {
    const o = wall.openings[0]!, t = trimOutline(o);
    expect(t[0]![0]).toBeCloseTo(-2);
    const grade = (o.apex - o.shoulder) / 1.5; // distance between the two parallel head lines
    expect((t[2]![1] - o.apex) / Math.hypot(1, grade)).toBeCloseTo(0.5);
    expect((t[2]![1] - t[1]![1]) / 2).toBeCloseTo(grade);
  });
  it("cuts the opening out of the brick face", () => {
    const skin = emptyMesh(), stone = emptyMesh();
    addGabledWall(stone, { data: skin }, 0, wall, 0, earcut);
    expect(areaAt(skin, 0)).toBeCloseTo(12 * 15 + 12 * 3 / 2 - (3 * 9 + 3 / 2), 3);
    expect(areaAt(skin, -1)).toBe(0); // closed: nothing drawn behind
    expect(skin.normals.length).toBe(skin.positions.length);
    expect([...stone.positions, ...stone.normals].every(Number.isFinite)).toBe(true);
  });
  it("draws the back face of an open arcade and a level top without a ridge", () => {
    const { ridge: _, coping: __, ...level } = wall, skin = emptyMesh();
    addGabledWall(emptyMesh(), { data: skin }, 0, { ...level, open: true }, 0, earcut);
    expect(wallOutline(level)).toHaveLength(4);
    expect(areaAt(skin, -1)).toBeCloseTo(areaAt(skin, 0), 6);
  });
});
