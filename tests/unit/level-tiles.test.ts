import { MeshBuilder, NullEngine, Scene, StandardMaterial } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { emptyMesh, tri, vert, type MeshData, type V } from "../../src/world/buildingGeometry";
import { buildingVisibility } from "../../src/world/buildingVisibility";
import { levelTiles, packPlain } from "../../src/world/levelTiles";

const UP: V = [0, 1, 0];
const quad = (m: MeshData, x: number, z: number): void => {
  const ids = ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([dx, dz]) => vert(m, [x + dx, 0, z + dz], UP, [0, 0], [x / 100, 0, 0, 1]));
  tri(m, ids[0]!, ids[1]!, ids[2]!, UP);
  tri(m, ids[0]!, ids[2]!, ids[3]!, UP);
};

describe("levelTiles", () => {
  it("keeps every triangle once, in a tile no wider than asked, and shares its vertices", () => {
    const near = emptyMesh();
    quad(near, 2, 2); quad(near, 30, 2); quad(near, -25, -5);
    const tiles = levelTiles({ near }, 24);
    expect(tiles).toHaveLength(3);
    for (const { near: tile } of tiles) expect([tile!.indices.length, tile!.positions.length, tile!.uvs.length, tile!.colors.length]).toEqual([6, 12, 8, 16]);
    expect(tiles.map((t) => t.near!.colors[0])).toEqual([-0.25, 0.02, 0.3]);
  });
  it("packs colours as bytes and keeps the snow marks readable", () => {
    const m = emptyMesh();
    for (const mark of [CONFIG.weather.snowMark.still, CONFIG.weather.snowMark.rise]) vert(m, [0, 0, 0], UP, [0, 0], [1.2, 0.5, 0, mark]);
    const { colors, uvs } = packPlain(m);
    expect([uvs.length, colors[0], colors[1], colors[2]]).toEqual([0, 255, 128, 0]);
    expect(Math.abs(colors[3]! / 255 - CONFIG.weather.snowMark.still)).toBeLessThan(0.004);
    expect(Math.abs(colors[7]! / 255 - CONFIG.weather.snowMark.rise)).toBeLessThan(0.004);
  });
  it("pairs both versions tile by tile, also where one is empty", () => {
    const near = emptyMesh(), far = emptyMesh();
    quad(near, 2, 2); quad(near, 30, 2); quad(far, 2, 2);
    expect(levelTiles({ near, far }, 24).map((t) => [!!t.near, !!t.far])).toEqual([[true, true], [true, false]]);
  });
});

it("draws one version of a tile at a time, by the distance to that tile", () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    const box = (name: string, x: number) => {
      const mesh = MeshBuilder.CreateBox(name, {}, scene);
      mesh.position.x = x;
      mesh.computeWorldMatrix(true);
      return mesh;
    };
    const glass = new StandardMaterial("glass", scene), wall = box("wall", 0);
    const rocks = box("rocks", 0);
    rocks.isVisible = false;
    const here = { near: box("a", 0), far: box("b", 0) }, there = { near: box("c", 60), far: box("d", 60) };
    const lod = buildingVisibility([wall], [], undefined, undefined, glass, glass, [here, there], rocks);
    const shown = () => [here.near, here.far, there.near, there.far].map((m) => m.isVisible);
    expect(shown()).toEqual([true, false, true, false]);
    lod.update({ x: 0, y: 0, z: 0 }, 420);
    expect(shown()).toEqual([true, false, false, true]);
    lod.update({ x: -(CONFIG.siteLod.nearM + 2), y: 0, z: 0 }, 420); // inside the hysteresis band
    expect(shown()).toEqual([true, false, false, true]);
    lod.update({ x: -(CONFIG.siteLod.nearM + 10), y: 0, z: 0 }, 420);
    expect(shown()).toEqual([false, true, false, true]);
    lod.update({ x: -160, y: 0, z: 0 }, 420); // only the light rocks are left
    expect([...shown(), rocks.isVisible]).toEqual([false, false, false, false, true]);
    lod.update({ x: -600, y: 0, z: 0 }, 420); // lost in the fog
    expect([...shown(), rocks.isVisible]).toEqual([false, false, false, false, false]);
  } finally { engine.dispose(); }
});
