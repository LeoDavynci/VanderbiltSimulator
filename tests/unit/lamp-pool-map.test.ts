import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { bakeLampPoolMap, isCharacterLampMaterial, isLampPoolMaterial, poolFalloffAt } from "../../src/world/lampPoolMap";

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
});
