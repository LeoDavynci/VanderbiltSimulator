import { pathGeometry } from "../../src/world/pathGeometry";
import { CONFIG } from "../../src/core/config";
import { expect, it } from "vitest";
import { inArea } from "../../src/world/groundCover";
import { indexSurfaces, sidewalkFilletRadius, surfaceClearance, surfaceLayout } from "../../src/world/surfaceLayout";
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
      expect(at(3,6.005)).toEqual(["sidewalk"]); // inside the 2.94m right-angle corner flare
      expect(at(3.3,6.7)).toEqual(["sidewalk"]); // dist to (1.06, 8.94) = 3.17 > 2.94, inside the ~3m flare
      expect(at(3,7)).toEqual([]); // dist to (1.06, 8.94) = 2.74 < 2.94, outside the arc in lawn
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

it("ramps sidewalk fillet radius from 1.5m (acute) to 3m (right and obtuse) across chunk edges", () => {
  expect(sidewalkFilletRadius(30)).toBeCloseTo(1.5);
  expect(sidewalkFilletRadius(45)).toBeCloseTo(1.5);
  expect(sidewalkFilletRadius(67.5)).toBeCloseTo(2.25);
  expect(sidewalkFilletRadius(90)).toBeCloseTo(3.0);
  expect(sidewalkFilletRadius(120)).toBeCloseTo(3.0);
  const cross = walk([[128.5, 1], [128.5, 12]]); // edge x = 127.5 in chunk 0, crossing into chunk 1
  const chunks = indexSurfaces([horizontal, cross], [], 3);
  const c0 = surfaceLayout(chunks.get("0,0")!, 0, 0).result;
  const c1 = surfaceLayout(chunks.get("1,0")!, 1, 0).result;
  const has = (list: typeof c0, x: number, z: number) => list.some(a => a.kind === "sidewalk" && inArea(x, z, a));
  // Inside corner is (127.5, 6); 90-deg fillet arc centered at (124.5, 9) with radius 3.0.
  expect(has(c0, 126.9, 6.2)).toBe(true); // curved flare in chunk 0
  expect(has(c0, 127.1, 6.9)).toBe(true); // dist to (124.5, 9) = 3.34 > 3.0, inside the 3m flare (would be lawn at 1.5m)
  expect(has(c0, 127.99, 6.5)).toBe(true); // straight walk side inside chunk 0
  expect(has(c1, 128.01, 6.5)).toBe(true); // matches across boundary in chunk 1
  expect(has(c0, 125.5, 8.0)).toBe(false); // outside the 3m arc in lawn
  const clearance = surfaceClearance(chunks, 3);
  expect(clearance(126.9, 6.2)).toBe(0); // inside rounded corner flare
  expect(clearance(50, 7.0)).toBeGreaterThan(0.5); // straight edge still allows grass nearby
});

it("draws no curbs for a drive across a painted car park, and keeps those of a street", () => {
  const lot = { id: "strip/test-lot", kind: "road", width: 0, area: true as const, points: [[10, 10], [60, 10], [60, 60], [10, 60]] as Pt[] };
  const ground = indexSurfaces([lot], []).get("0,0")!, tall = (street: boolean, areas: typeof ground): number =>
    pathGeometry({ ground: areas, items: [{ points: [[20, 35], [50, 35]], kind: "road", width: 3.5, ...(street && { street: true as const }) }] as never, cx: 0, cz: 0 }, () => false).t.positions.length;
  expect(tall(false, ground)).toBeLessThan(tall(true, ground));
  const plain = ground.map(({ lot: _, ...a }) => a);
  expect(tall(false, plain)).toBeGreaterThan(tall(false, ground));
});
