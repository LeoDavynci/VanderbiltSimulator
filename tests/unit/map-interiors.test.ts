import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { interiorBuildingIds } from "../../src/systems/buildingAccess";
import { GARAGE_LOT } from "../../shared/garagePlan";
import { INTERIOR_PLANS } from "../../shared/interiors";

it("maps every fitted campus and Broadway interior to a real footprint, excluding ride-only destinations", () => {
  const buildings = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as { id: string }[];
  const footprints = new Set(buildings.map(b => b.id));
  expect([...interiorBuildingIds].filter(id => !footprints.has(id))).toEqual([]);
  expect(interiorBuildingIds.has(CONFIG.kartRace.buildingId)).toBe(false);
  for (const id of [CONFIG.alumniInterior.buildingId, CONFIG.aldean.buildingId, GARAGE_LOT, ...INTERIOR_PLANS.map(p => p.buildingId)]) {
    expect(interiorBuildingIds.has(id)).toBe(true);
  }
});
