import { pathGeometry } from "../../src/world/pathGeometry";
import { CONFIG } from "../../src/core/config";
import { expect, it } from "vitest";
import { inArea } from "../../src/world/groundCover";
import { indexSurfaces, surfaceClearance, surfaceLayout } from "../../src/world/surfaceLayout";
import type { Pt } from "../../src/world/pathsGeometry";

const walk = (points: Pt[]) => ({ points, kind: "sidewalk", width: 2 });
const horizontal = walk([[1,5],[140,5]]);
const vertical = walk([[5,1],[5,12]]);

it("merges crossings and duplicates, preserving grass only along the exterior", () => {
  const chunks = indexSurfaces([horizontal, horizontal, vertical, { ...horizontal, kind: "lawn" }], []);
  for (const cx of [0,1]) {
    const { result } = surfaceLayout(chunks.get(cx + ",0")!, cx, 0);
    const at = (x: number, z: number) => result.filter(a => inArea(x,z,a)).map(a => a.kind);
    expect(at(cx ? 128.01 : 127.99, 5)).toEqual(["sidewalk"]);
    if (!cx) {
      expect(at(5,5)).toEqual(["sidewalk"]);
      expect(at(5,6.1)).toEqual(["sidewalk"]);
      expect(at(3.98,6.02)).toEqual(["sidewalk"]);
      expect(at(3,6.005)).toEqual(["edge"]);
      expect(at(3,7)).toEqual([]);
    }
  }
});

it("cuts walks around roads and clips plaza and planting layers underneath", () => {
  const square: Pt[] = [[1,1],[12,1],[12,12],[1,12]];
  const chunks = indexSurfaces([horizontal, { ...vertical, kind: "road" },
    { ...walk(square), area: true, kind: "plaza" }], [{ kind: "mulch", rings: [square] }]);
  const { result } = surfaceLayout(chunks.get("0,0")!, 0, 0);
  for (const [x,z,kind] of [[5,5,"road"],[3,5,"sidewalk"],[3,3,"plaza"]] as const)
    expect(result.filter(a => inArea(x,z,a)).map(a => a.kind)).toEqual([kind]);
});

it("checks grass reach against actual road and sidewalk footprints across chunks", () => {
  const road = { ...walk([[126, 10], [126, 24]]), kind: "road", width: 3 };
  const clearance = surfaceClearance(indexSurfaces([road, horizontal], [], 3), 3);
  expect(clearance(126, 15)).toBe(0);
  expect(clearance(128.01, 15)).toBeLessThan(0.3);
  expect(clearance(129.5, 15)).toBeGreaterThan(0.3);
  expect(clearance(128.01, 6.5)).toBeLessThan(0.3);
  expect(clearance(128.01, 8)).toBeGreaterThan(0.3);
});

it("keeps the promenade border continuous and panel cuts out of intersections", () => {
  const chunks = indexSurfaces([
    { ...horizontal, pavers: true },
    { ...walk([[5,1],[5,19]]), kind: "concrete" },
    { ...walk([[1,10],[19,10]]), kind: "concrete" },
  ], []);
  for (const cx of [0,1]) {
    const { result } = surfaceLayout(chunks.get(cx + ",0")!, cx, 0);
    const at = (x: number, z: number) => result.filter(a => inArea(x,z,a)).map(a => a.kind);
    const x = cx ? 128.01 : 127.99;
    expect(at(x,5)).toEqual(["pavers"]);
    expect(at(x,5.91)).toEqual(["edging"]);
    if (!cx) {
      expect(at(5,5.91)).toEqual(["edging"]);
      expect(at(5,6.05)).toEqual(["concrete"]);
      expect(at(5,10)).toEqual(["concrete"]);
      expect(at(5,15.4)).toEqual(["joint"]);
    }
  }
});

it("packs transferable path buffers with terrain heights and matching attributes", () => {
  const ground = indexSurfaces([horizontal], []).get("0,0")!;
  const { t } = pathGeometry({ ground, items: [], cx: 0, cz: 0 }, () => false,
    { heightAt: () => 5, meshHeightAt: () => 5 });
  const vertices = t.positions.length / 3;
  expect(vertices).toBeGreaterThan(0);
  expect(t.positions[1]).toBeCloseTo(5 + CONFIG.paths.heights.road);
  expect(t.normals).toHaveLength(vertices * 4);
  expect(t.colors).toHaveLength(vertices * 4);
  expect(t.uvs).toHaveLength(vertices * 2);
  expect(t.indices.every(i => i < vertices)).toBe(true);
});
