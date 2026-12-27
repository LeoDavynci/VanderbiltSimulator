import { describe, expect, it } from "vitest";
import { CAMPUS_FITS_WEST } from "../../shared/campusFitsWest";
import { EBI_INTERIOR_PLAN } from "../../shared/ebiInteriorPlan";
import { gridPoint, toGrid } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { planBuildingEntrances, walkingDoor, type BuildingEntrance } from "../../src/world/buildingEntrances";
import { buildEbiInterior } from "../../src/world/ebiInterior";

const EBI_ID = CONFIG.ebiInterior.buildingId;

function rectBlocked(u: number, w: number, radius = 0.35): boolean {
  return EBI_INTERIOR_PLAN.walls.some(
    (wall) => u + radius > wall.u[0] && u - radius < wall.u[1] && w + radius > wall.w[0] && w - radius < wall.w[1],
  );
}

describe("EBI 1st-floor interior", () => {
  it("extracts the public rooms, walls, windows, and stays under the 50k triangle budget", () => {
    expect(EBI_INTERIOR_PLAN.grid).toBe(58.9);
    expect(EBI_INTERIOR_PLAN.rooms.length).toBeGreaterThanOrEqual(8);
    expect(EBI_INTERIOR_PLAN.floorRects.length).toBeGreaterThan(50);
    expect(EBI_INTERIOR_PLAN.walls.length).toBeGreaterThan(100);

    const built = buildEbiInterior();
    const tris =
      (built.solid.indices.length +
        built.detail.indices.length +
        built.glass.indices.length +
        built.glow.indices.length) /
      3;
    expect(tris).toBeGreaterThan(2000);
    expect(tris).toBeLessThan(50000);
  });

  it("connects every public room without wall obstructions along key doorways", () => {
    const waypoints: Array<[string, number, number]> = [
      ["Entrance 1000 spawn", -56.67, -46.23],
      ["Entrance to Lobby", -56.67, -49.0],
      ["Lobby center", -53.5, -53.5],
      ["1010B cross hall", -59.5, -51.5],
      ["1010B to Dining Hall", -63.8, -51.7],
      ["Dining Hall center", -76.0, -53.5],
      ["Dining Bay 1010A", -91.3, -52.1],
      ["Dining to Servery", -83.2, -60.3],
      ["Servery center", -83.2, -66.0],
      ["Lobby to Multi-Purpose 1003", -47.91, -51.33],
      ["Multi-Purpose Room 1003", -39.0, -53.5],
      ["South Gallery 1000C6 west", -54.0, -47.0],
      ["South Gallery 1000C6 to Great Room", -28.8, -47.2],
      ["Great Room / Library center", -23.2, -55.0],
      ["Library to North Corridor 1000C7", -23.14, -65.2],
      ["North Corridor 1000C7", -23.14, -71.0],
    ];
    for (const [label, u, w] of waypoints) {
      expect(rectBlocked(u, w), `blocked at ${label} (${u}, ${w})`).toBe(false);
    }
  });

  it("pairs the vestibule, library passage and courtyard lobby with their own exterior doors", () => {
    const built = buildEbiInterior();
    const massing = CAMPUS_FITS_WEST[EBI_ID]!;
    const doors = planBuildingEntrances({ id: EBI_ID, massing }, 0, [], () => 0);
    for (const exit of built.exits) {
      const door = built.outsideFor!(exit, doors)!;
      expect(door, exit.name).toBeDefined();
      expect(door.nx * exit.nx + door.nz * exit.nz).toBeCloseTo(-1);
      const arrival = built.spawn(door);
      expect(walkingDoor(built.exits, arrival, 3)).toBe(exit);
      for (let i = 0; i <= 10; i++) {
        const x = arrival.x + (exit.x - arrival.x) * i / 10;
        const z = arrival.z + (exit.z - arrival.z) * i / 10;
        expect(rectBlocked(...toGrid(massing.grid, x, z)), exit.name).toBe(false);
      }
    }
  });

  it("spawns inside the main vestibule or north corridor and matches an exit portal", () => {
    const built = buildEbiInterior();
    expect(built.exits).toHaveLength(3);

    const [cx, cz] = gridPoint(EBI_INTERIOR_PLAN.grid, -56.7, -44);
    const campusDoor: BuildingEntrance = {
      building: EBI_ID,
      name: "E. Bronson Ingram College",
      x: cx,
      z: cz,
      y: 5.13,
      nx: 0.516,
      nz: -0.856,
      width: 2.75,
      height: 3.15,
    };
    const mainArrival = built.spawn(campusDoor);
    expect(mainArrival.y).toBe(CONFIG.ebiInterior.elevation);
    const [mu, mw] = [EBI_INTERIOR_PLAN.portals[0]!.u, EBI_INTERIOR_PLAN.portals[0]!.w];
    const [mx, mz] = gridPoint(EBI_INTERIOR_PLAN.grid, mu, mw - 0.8);
    expect(walkingDoor(built.exits, { x: mx, y: CONFIG.ebiInterior.elevation, z: mz })).toBe(built.exits[0]);
    expect(Math.hypot(mainArrival.x - mx, mainArrival.z - mz)).toBeLessThan(3);

    const [kx, kz] = gridPoint(EBI_INTERIOR_PLAN.grid, 22.45, -83.95);
    const kirklandDoor: BuildingEntrance = {
      ...campusDoor,
      x: kx,
      z: kz,
      nx: 0.856,
      nz: 0.516,
    };
    const northArrival = built.spawn(kirklandDoor);
    expect(northArrival.y).toBe(CONFIG.ebiInterior.elevation);
    expect(Math.hypot(northArrival.x - mainArrival.x, northArrival.z - mainArrival.z)).toBeGreaterThan(20);
  });
});
