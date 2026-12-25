import { describe, expect, it } from "vitest";
import type { PanelWall } from "../../shared/buildingSpecs";
import { detailOf, emptyMesh } from "../../src/world/buildingGeometry";
import { addPanelWalls } from "../../src/world/facetedPanels";

const wall: PanelWall = { path: [[0, 0], [10, 0]], foot: 0, top: 8, sills: [1.5, 5], first: 2, pitch: 2, count: 4, window: [0.8, 1.4], depth: 0.2 };
const build = (extra: Partial<PanelWall> = {}): { panes: number; normals: number[]; back: number } => {
  const roofs = emptyMesh();
  addPanelWalls(roofs, 0, [{ ...wall, ...extra }], 0);
  const mesh = detailOf(roofs), across = mesh.positions.filter((_, i) => i % 3 === 0); // the wall runs along z
  return { panes: (roofs.glass?.positions.length ?? 0) / 12, normals: mesh.normals.filter((_, i) => i % 3 === 0), back: Math.max(...across) - Math.min(...across) };
};

describe("faceted panel walls", () => {
  it("glazes every window but the blind ones", () => {
    expect(build().panes).toBe(8);
    expect(build({ blind: [1, 2] }).panes).toBe(4);
  });
  it("turns every face to the outside, whichever way the wall runs", () => {
    const one = build().normals, other = build({ path: [[10, 0], [0, 0]] }).normals;
    expect(new Set(one.map(Math.sign)).size).toBe(1);
    expect(new Set(other.map(Math.sign)).size).toBe(1);
    expect(Math.sign(one[0]!)).toBe(-Math.sign(other[0]!));
  });
  it("sets the windows back by the depth", () => {
    expect(build({ depth: 0.5 }).back - build().back).toBeCloseTo(0.3);
  });
});
