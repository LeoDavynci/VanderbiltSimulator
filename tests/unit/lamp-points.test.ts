import { describe, expect, it } from "vitest";
import { lampPoints } from "../../src/props/lampPoints";
import { writeMatrix } from "../../src/props/instanceLod";
import { nearestStreetlights } from "../../src/world/lamps";
import { CONFIG } from "../../src/core/config";

it("limits local lights to the nearest intact streetlights", () => {
  const { count, selectionRange } = CONFIG.lamps.local;
  const matrices = new Float32Array((count + 3) * 16);
  writeMatrix(matrices, 0, 0, Infinity, 0, 0, 1, 1, 1);
  writeMatrix(matrices, 1, selectionRange + 1, 0, 0, 0, 1, 1, 1);
  for (let i = 2; i < count + 3; i++) writeMatrix(matrices, i, count + 3 - i, 0, 0, 0, 1, 1, 1);
  expect(nearestStreetlights(matrices, 0, 0)).toEqual(Array.from({ length: count }, (_, i) => (count + 2 - i) * 16));
  expect(nearestStreetlights(matrices, 0, selectionRange + 1)).toEqual([]);
});

it("keeps a distant lamp ahead of the camera in the lighting budget", () => {
  const { count, selectionRange } = CONFIG.lamps.local;
  const matrices = new Float32Array((count + 1) * 16);
  for (let i = 0; i < count; i++) writeMatrix(matrices, i, 0, 0, -20 - i, 0, 1, 1, 1);
  writeMatrix(matrices, count, 0, 0, selectionRange - 20, 0, 1, 1, 1);
  expect(nearestStreetlights(matrices, 0, 0, { x: 0, z: 1 })).toContain(count * 16);
  expect(nearestStreetlights(matrices, 0, 0, { x: 0, z: -1 })).not.toContain(count * 16);
});

it("keeps a nearby lamp behind the camera so its light still reaches ahead", () => {
  const { count, rearKeepM } = CONFIG.lamps.local;
  const matrices = new Float32Array((count + 1) * 16);
  // Put `count` lamps ahead at 20..25 m and one lamp just behind within rearKeepM.
  for (let i = 0; i < count; i++) writeMatrix(matrices, i, 0, 0, 20 + i, 0, 1, 1, 1);
  writeMatrix(matrices, count, 0, 0, -(rearKeepM - 1), 0, 1, 1, 1);
  expect(nearestStreetlights(matrices, 0, 0, { x: 0, z: 1 })).toContain(count * 16);
});

describe("lampPoints", () => {
  it("spaces lamps along a line, half a spacing in", () => {
    const p = lampPoints([[0, 0], [100, 0]], 30, 0);
    expect(p.map((q) => q.x)).toEqual([15, 45, 75]);
  });
  it("offsets to the left of travel, and flips", () => {
    expect(lampPoints([[0, 0], [10, 0]], 10, 2)[0]).toEqual({ x: 5, z: 2 }); // heading +x, left is +z
    expect(lampPoints([[0, 0], [10, 0]], 10, 2, true)[0]).toEqual({ x: 5, z: -2 });
  });
  it("keeps spacing across corners", () => {
    const p = lampPoints([[0, 0], [20, 0], [20, 20]], 20, 0);
    expect(p.length).toBe(2); // at 10 m and at 30 m
    expect(p[1]).toEqual({ x: 20, z: 10 });
  });
  it("handles degenerate input", () => {
    expect(lampPoints([], 10, 1)).toEqual([]);
    expect(lampPoints([[1, 1], [1, 1]], 10, 1)).toEqual([]);
  });
});
