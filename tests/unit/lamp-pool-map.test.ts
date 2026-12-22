import { describe, expect, it } from "vitest";
import { ShaderStore } from "@babylonjs/core";
import "@babylonjs/core/Shaders/default.fragment";
import { CONFIG } from "../../src/core/config";
import { AFTER_LIGHTS, bakeLampLightMap, bakeLampPoolMap, isCharacterLampMaterial, isLampPoolMaterial, isLampSurfaceMaterial, poolFalloffAt } from "../../src/world/lampPoolMap";

describe("lampPoolMap", () => {
  it("interpolates falloff stops and reaches zero at the radius edge", () => {
    const stops = CONFIG.night.poolFalloff;
    expect(poolFalloffAt(0, stops)).toBe(1);
    expect(poolFalloffAt(0.35, stops)).toBeCloseTo(0.66, 5);
    expect(poolFalloffAt(0.7, stops)).toBeCloseTo(0.18, 5);
    expect(poolFalloffAt(1, stops)).toBe(0);
    expect(poolFalloffAt(1.5, stops)).toBe(0);
  });

  it("bakes a smooth world-space radial gradient that combines overlapping lamps without clipping", () => {
    const stops = CONFIG.night.poolFalloff;
    expect(bakeLampPoolMap([], 13, stops)).toBeNull();
    const map = bakeLampPoolMap([{ x: 0, z: 0 }, { x: 8, z: 0 }], 13, stops, 128)!;
    const sample = (x: number, z: number): number => {
      const ix = Math.floor((x - map.minX) * map.invSpanX * map.width);
      const iz = Math.floor((z - map.minZ) * map.invSpanZ * map.height);
      return map.data[iz * map.width + ix]! / 255;
    };
    expect(sample(0, 0)).toBeGreaterThan(0.95);
    expect(sample(4, 0)).toBeGreaterThan(sample(0, 10));
    expect(sample(4, 0)).toBeLessThanOrEqual(1);
    expect(sample(-12.5, 0)).toBeGreaterThan(0);
    expect(sample(-12.5, 0)).toBeLessThan(sample(-6, 0));
    expect(sample(-6, 0)).toBeLessThan(sample(0, 0));
  });

  it("targets terrain and path materials only", () => {
    expect(isLampPoolMaterial("terrainMat")).toBe(true);
    expect(isLampPoolMaterial("paths")).toBe(true);
    expect(isLampPoolMaterial("promenadePaths")).toBe(true);
    expect(isLampPoolMaterial("brickPaths")).toBe(true);
    expect(isLampPoolMaterial("roofs")).toBe(false);
    expect(isLampPoolMaterial("foliage")).toBe(false);
  });

  it("targets player and NPC materials for character night lighting", () => {
    expect(isCharacterLampMaterial("avatar")).toBe(true);
    expect(isCharacterLampMaterial("crowd")).toBe(true);
    expect(isCharacterLampMaterial("terrainMat")).toBe(false);
    expect(isCharacterLampMaterial("roofs")).toBe(false);
  });

  it("bakes direction, strength and height toward the nearest lamp", () => {
    expect(bakeLampLightMap([], 30, 256)).toBeNull();
    const map = bakeLampLightMap([{ x: 0, y: 4, z: 0 }, { x: 200, y: 14, z: 0 }], 30, 1024)!;
    const at = (x: number, z: number): number[] => {
      const i = (Math.floor((z - map.minZ) * map.invSpanZ * map.height) * map.width + Math.floor((x - map.minX) * map.invSpanX * map.width)) * 4;
      return [map.data[i]! / 127.5 - 1, map.data[i + 1]! / 127.5 - 1, map.data[i + 2]! / 255, map.minY + (map.data[i + 3]! / 255) * map.spanY];
    };
    const west = at(-15, 0), north = at(200, 15);
    expect(west[0]).toBeCloseTo(1, 1); // the lamp is to the east
    expect(west[2]).toBeCloseTo(0.5, 1);
    expect(west[3]).toBeCloseTo(4, 1);
    expect(north[1]).toBeCloseTo(-1, 1); // the lamp is to the south
    expect(north[3]).toBeCloseTo(14, 1);
    expect(at(100, 0)[2]).toBe(0);
  });

  it("lights buildings and trees, and Babylon still has the shader line it hooks", () => {
    for (const name of ["roofs", "roofDetail", "foliage", "facadeMat_brick_red"]) expect(isLampSurfaceMaterial(name)).toBe(true);
    expect(isLampSurfaceMaterial("terrainMat")).toBe(false);
    expect(ShaderStore.ShadersStore["defaultPixelShader"]).toContain(AFTER_LIGHTS);
  });
});
