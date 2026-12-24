import { describe, expect, it } from "vitest";
import { smoothNormals } from "../../src/player/smoothNormals";
import { pondLevel } from "../../src/world/water";
import { CONFIG } from "../../src/core/config";
import { hyperLook, indoorSurface, layerOf, surfaceLookup, surfaceNamed, SURFACE_NAMES, tagVertices, wallSurface } from "../../src/world/surfaces";
import { leafSprays } from "../../src/world/hyperLeaves";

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

it("draws leaf sprays that keep a solid middle and clear corners", () => {
  const size = 64, d = leafSprays(size), w = size * CONFIG.trees.clumps.atlas.variants;
  expect(d[(32 * w + 32) * 4 + 3]).toBe(255);
  expect(d[3]).toBe(0);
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
