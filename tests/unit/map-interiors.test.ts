import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { interiorBuildingIds, interiorForDoor } from "../../src/systems/buildingAccess";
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

it("opens the level 2 doors of both Rand and Sarratt into one interior and keeps the level 1 doors shut", () => {
  const into = (building: string, name: string) => interiorForDoor({ building, name, x: 0, y: 0, z: 0, nx: 0, nz: 1, width: 1, height: 2 })?.name;
  const [rand, sarratt] = ["way/1465205768", "way/1465205624"] as const;
  for (const name of ["Rand Dining", "Rand Lobby", "Rand North", "Rand East", "Rand Side Door"]) expect(into(rand, name)).toBe("randSarrattInterior");
  expect(into(sarratt, "Sarratt Upper Lobby")).toBe("randSarrattInterior");
  for (const name of ["Rand Hall", "Rand Post Office"]) expect(into(rand, name)).toBeUndefined();
  for (const name of ["Sarratt Student Center", "Sarratt Plaza", "Sarratt Cinema"]) expect(into(sarratt, name)).toBeUndefined();
});
