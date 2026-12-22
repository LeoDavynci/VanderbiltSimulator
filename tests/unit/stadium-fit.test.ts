import { describe, expect, it } from "vitest";
import { gridPoint } from "../../shared/grid";
import { specFor } from "../../shared/buildingSpecs";
import { CAMPUS_FITS_ATHLETICS } from "../../shared/campusFitsAthletics";
import { STADIUM_MASSING } from "../../shared/fitStadium";
import { CONFIG } from "../../src/core/config";
import { emptyMesh, type MeshData } from "../../src/world/buildingGeometry";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";
import { isRemovedGroundArea } from "../../src/world/groundCover";
import { addStadiumBowl } from "../../src/world/stadiumBowl";

function assertValidMesh(m: MeshData): void {
  const nVerts = m.positions.length / 3;
  expect(nVerts).toBeGreaterThan(0);
  expect(m.normals.length).toBe(nVerts * 3);
  expect(m.uvs.length).toBe(nVerts * 2);
  expect(m.colors.length).toBe(nVerts * 4);
  expect(m.indices.length).toBeGreaterThan(0);
  expect(m.indices.length % 3).toBe(0);
  for (const v of m.positions) expect(Number.isFinite(v)).toBe(true);
  for (const v of m.normals) expect(Number.isFinite(v)).toBe(true);
  for (const idx of m.indices) expect(idx).toBeLessThan(nVerts);
}

describe("FirstBank Stadium fit", () => {
  it("registers custom massing and fitted doors for the stadium and neighboring athletic buildings", () => {
    const stadium = specFor({ id: "way/187083441", name: "FirstBank Stadium", area: 20_000, lat: 36.144, lon: -86.809 });
    expect(stadium.massing).toBe(STADIUM_MASSING);
    expect(stadium.massing?.grid).toBe(9.2);
    expect(stadium.massing?.stadiumBowl).toBe(true);
    expect(stadium.massing?.doors).toHaveLength(5);
    expect(stadium.massing?.doors?.every((d) => d.name === "FirstBank Stadium")).toBe(true);

    const parmer = CAMPUS_FITS_ATHLETICS["way/544597255"];
    expect(parmer?.baseH).toBe(0);
    expect(parmer?.doors).toHaveLength(1);

    const annex = CAMPUS_FITS_ATHLETICS["way/840679510"];
    expect(annex?.baseH).toBe(0);
    expect(annex?.doors).toHaveLength(1);
  });

  it("generates valid collidable stadium bowl and detail field marking meshes", () => {
    const roofs = emptyMesh();
    addStadiumBowl(roofs, 9.2, -7.2, () => -7.0);
    assertValidMesh(roofs);
    expect(roofs.detail).toBeDefined();
    assertValidMesh(roofs.detail!);
  });

  it("exposes Dudley Field and Huber landing as walkable surfaces", () => {
    const b = { id: "way/187083441", footprint: [gridPoint(9.2, -640, -540), gridPoint(9.2, -450, -540), gridPoint(9.2, -450, -400), gridPoint(9.2, -640, -400)], height: 22 };
    const spec = { id: b.id, family: "F8", wall: "stadium_charcoal", trim: "glass", roof: "flat", floorHeight: 4, massing: STADIUM_MASSING };
    const walkAt = buildingWalkSurfaces([b], new Map([[b.id, spec]]), () => -7.2);
    const [fx, fz] = gridPoint(9.2, -550, -467);
    expect(walkAt(fx, fz)).toBeGreaterThan(-7.0);
  });

  it("suppresses overlapping turf and plaza ground-cover areas inside Dudley Field and Huber plaza", () => {
    const fieldRing = [
      gridPoint(9.2, -600, -490),
      gridPoint(9.2, -495, -490),
      gridPoint(9.2, -495, -445),
      gridPoint(9.2, -600, -445),
    ];
    expect(isRemovedGroundArea(fieldRing, CONFIG.ground.cover.removed)).toBe(true);
    // West of Natchez Trace. (Hawkins Field, east of the stadium, now clears its own ground areas.)
    const awayRing = [gridPoint(9.2, -550, -650), gridPoint(9.2, -530, -650), gridPoint(9.2, -530, -630)] as [number, number][];
    expect(isRemovedGroundArea(awayRing, CONFIG.ground.cover.removed)).toBe(false);
  });
});
