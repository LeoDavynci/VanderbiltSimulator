import { describe, expect, it } from "vitest";
import { smoothNormals } from "../../src/player/smoothNormals";
import { pondLevel } from "../../src/world/water";
import { hyperLook, indoorSurface, layerOf, surfaceLookup, surfaceNamed, SURFACE_NAMES, tagVertices, wallSurface } from "../../src/world/surfaces";
import { leafCode, LEAF_KINDS } from "../../src/world/hyperLeaves";
import { leafKind, treeGeometry } from "../../src/world/hyperTrees";
import { packTree, unpackTree, type TreeModel } from "../../shared/treeModel";

describe("Hyper surfaces", () => {
  it("reads what a tone is from its name", () => {
    expect(surfaceNamed("calhounBrick")).toBe("brick");
    expect(surfaceNamed("bensonSlate")).toBe("slate");
    expect(surfaceNamed("copper")).toBe("metal");
    expect(surfaceNamed("whoKnows")).toBe("plaster");
    expect(wallSurface("brick_red")).toBe("brick");
    expect(wallSurface("stone_kirkland")).toBe("ashlar");
  });
  it("keeps plaster in layer 0, the value meshes without a tag read", () => expect(SURFACE_NAMES[0]).toBe("plaster"));
  it("finds a vertex color in the palettes, and shaded copies by hue", () => {
    const at = surfaceLookup([{ redBrick: [0.6, 0.3, 0.2], roadGrey: [0.3, 0.3, 0.32] }]);
    expect(at(0.6, 0.3, 0.2)).toBe(layerOf("brick"));
    expect(at(0.5, 0.25, 0.17)).toBe(layerOf("brick"));
    expect([...tagVertices(new Uint8Array([153, 77, 51, 255, 77, 77, 82, 255]), at)]).toEqual([layerOf("brick"), layerOf("asphalt")]);
  });
  it("knows the ground, the leaves and people by material name", () => {
    expect(hyperLook("terrainMat").kind).toBe("ground");
    expect(hyperLook("foliage").kind).toBe("leaf");
    expect(hyperLook("avatar").kind).toBe("person");
  });
});

const sapling: TreeModel = {
  aspect: 2.5, trunk: [[0, 0.01, 0, 0.1]],
  wood: [{ pos: Float32Array.of(0, 0, 0, 0.1, 0, 0, 0, 1, 0), nor: Float32Array.of(0, 0, 1, 0, 0, 1, 0, 0, 1), idx: Uint32Array.of(0, 1, 2) }],
  leaves: [[{ at: [0.5, 0.8, -0.25], size: 0.1, open: 0.9 }, { at: [-0.5, 0.6, 0.25], size: 0.1, open: 0.2 }]],
};
it("packs a tree model and reads the same one back", () => {
  const back = unpackTree(packTree(sapling).slice().buffer);
  expect(back.aspect).toBe(2.5);
  expect([...back.wood[0]!.idx]).toEqual([0, 1, 2]);
  expect(back.wood[0]!.pos[3]).toBeCloseTo(0.1, 3);
  expect(back.leaves[0]![0]!.at[2]).toBeCloseTo(-0.25, 3);
  expect(back.leaves[0]![1]!.open).toBeCloseTo(0.2, 3);
});
it("hangs every spray where the model has leaves, inside the crown's size", () => {
  const g = treeGeometry(sapling, 0, 1.35, 1.2, [0.3, 0.2, 0.1]), n = g.pos.length / 3;
  for (const a of [g.nor, g.col, g.uv, g.at, g.to]) expect(a.length % n).toBe(0);
  expect(g.at.slice(12, 15)).toEqual([expect.closeTo(0.675, 2), expect.closeTo(0.96, 2), expect.closeTo(0.3375, 2)]);
  expect(Math.max(...g.idx)).toBe(n - 1);
});
it("gives a surveyed tree its own leaf and keeps the crown's fullness apart from it", () => {
  expect(leafKind("Quercus", "green", 0.9)).toBe("oak");
  expect(leafKind("Magnolia", "green", 0)).toBe("magnolia");
  expect(leafKind("Quercus", "gold", 0)).toBe("yellow");
  for (const kind of LEAF_KINDS) for (const full of [0, 1]) {
    expect(Math.floor(leafCode(kind, full)) - 2).toBe(LEAF_KINDS.indexOf(kind));
    expect((leafCode(kind, full) % 1) / 0.99).toBeCloseTo(full, 5);
  }
});

it("rounds a shallow fold and keeps a right angle", () => {
  const s = Math.SQRT1_2, pos = [0, 0, 0, 0, 0, 0], shallow = [0, 1, 0, 0.5, Math.sqrt(0.75), 0];
  const soft = smoothNormals(pos, shallow, 0.5);
  expect(soft.slice(0, 3)).toEqual(soft.slice(3));
  expect(smoothNormals(pos, [0, 1, 0, 1, 0, 0], s)).toEqual([0, 1, 0, 1, 0, 0]);
});

it("floods most of a pond's bed and leaves its banks dry", () => {
  const level = pondLevel([5, 0, 0.1, 0.2, 0.1, 0, 0.1, 0.2, 0.1, 4]); // a flat bed with two bank points
  expect(level).toBeGreaterThan(0.2);
  expect(level).toBeLessThan(4);
  expect(pondLevel([])).toBe(0);
});

it("floors rooms with boards or tiles by their color", () => {
  expect(indoorSurface("floor", [0.55, 0.46, 0.36])).toBe("planks");
  expect(indoorSurface("floor", [0.6, 0.6, 0.6])).toBe("tile");
  expect(indoorSurface("wall", [0.86, 0.83, 0.76])).toBe("plaster");
});
