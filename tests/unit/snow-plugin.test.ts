import { CONFIG } from "../../src/core/config";
import { emptyMesh, markForSnow, vert } from "../../src/world/buildingGeometry";
import { describe, expect, it } from "vitest";
import { groundSnowAt, isGroundSnowMaterial, GROUND_SNOW, LEAF_SNOW, ROOF_SNOW, snowAmount } from "../../src/world/snowPlugin";

describe("snowAmount", () => {
  it("finds snow on the actual ground surface", () => {
    expect(groundSnowAt(0, 42, 5, 1)).toBe(0);
    expect(groundSnowAt(1, 42, 5, 1)).toBeCloseTo(1);
    expect(groundSnowAt(1, 42, 5, 0)).toBe(0);
    expect(isGroundSnowMaterial("terrainMat")).toBe(true);
    expect(isGroundSnowMaterial("roofs")).toBe(false);
  });

  it("lifts the shared pavement material with the terrain as snow builds up", () => {
    expect(isGroundSnowMaterial("paths")).toBe(true);
    expect(isGroundSnowMaterial("brickPaths")).toBe(true);
    expect(isGroundSnowMaterial("paths2")).toBe(true);
    expect(isGroundSnowMaterial("paths_extra")).toBe(false);
  });

  it("is zero with no cover and full on flat ground under heavy cover", () => {
    expect(snowAmount(0, 1, 0.5, GROUND_SNOW)).toBe(0);
    expect(snowAmount(1, 1, 0.2, GROUND_SNOW)).toBeCloseTo(1);
  });
  it("leaves walls bare and slopes partly covered", () => {
    expect(snowAmount(1, 0, 0, ROOF_SNOW)).toBe(0);
    const slope = snowAmount(1, 0.75, 0, ROOF_SNOW);
    expect(slope).toBeGreaterThan(0);
    expect(slope).toBeLessThan(1);
  });
  it("covers in patches that grow with cover", () => {
    const thin = snowAmount(0.4, 1, 0.9, LEAF_SNOW), thick = snowAmount(1, 1, 0.9, LEAF_SNOW);
    expect(thin).toBeLessThan(thick);
  });
});

describe("markForSnow", () => {
  it("marks only the vertices added since, and leaves their colour alone", () => {
    const m = emptyMesh();
    vert(m, [0, 0, 0], [0, 1, 0], [0, 0], [0.2, 0.3, 0.4, 1]);
    vert(m, [1, 0, 0], [0, 1, 0], [0, 0], [0.5, 0.6, 0.7, 1]);
    markForSnow(m, 1, "still");
    expect(m.colors).toEqual([0.2, 0.3, 0.4, 1, 0.5, 0.6, 0.7, CONFIG.weather.snowMark.still]);
  });
});
