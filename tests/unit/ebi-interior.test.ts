import { describe, expect, it } from "vitest";
import { CAMPUS_FITS_WEST } from "../../shared/campusFitsWest";
import { EBI_INTERIOR_PLAN } from "../../shared/ebiInteriorPlan";
import { gridPoint, toGrid } from "../../shared/grid";
import { layoutInterior, toUw } from "../../shared/interiorPlan";
import { buildPlanInterior, PLAN_DIMS } from "../../src/world/planInterior";
import { EBI_UNIT_DOORS, ebiRoom, ebiPublicDoors } from "../../shared/interiors/ebiRooms";
import { EBI_RESIDENCE } from "../../shared/interiors/ebi";
import { interiorForDoor } from "../../src/systems/buildingAccess";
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
  it("extracts the public rooms, walls, windows, and stays under the 75k triangle budget", () => {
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
    expect(tris).toBeLessThan(75000);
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

  it("leaves the public routes clear of the walls and furniture that are really built", () => {
    const { solid } = buildEbiInterior(), P = solid.positions, reach = CONFIG.student.radius;
    // Triangles between knee and head height, on the grid. The nearest edge of one is where a walker would stop.
    const blocks: [number, number][][] = [];
    for (let i = 0; i < solid.indices.length; i += 3) {
      const at = solid.indices.slice(i, i + 3), ys = at.map((k) => P[k * 3 + 1]!);
      if (Math.max(...ys) > 0.3 && Math.min(...ys) < 1.8) blocks.push(at.map((k) => toGrid(EBI_INTERIOR_PLAN.grid, P[k * 3]!, P[k * 3 + 2]!)));
    }
    const gap = (u: number, w: number): number => Math.min(...blocks.flatMap((t) => t.map((a, i) => {
      const b = t[(i + 1) % 3]!, du = b[0] - a[0], dw = b[1] - a[1], along = Math.max(0, Math.min(1, ((u - a[0]) * du + (w - a[1]) * dw) / (du * du + dw * dw || 1)));
      return Math.hypot(u - a[0] - along * du, w - a[1] - along * dw);
    })));
    const routes: Record<string, [number, number][]> = {
      "vestibule to dining bay": [[-56.67, -46.2], [-56.67, -51.8], [-88.4, -51.9]],
      "dining hall to servery": [[-83.8, -51.9], [-83.8, -60.3]],
      "vestibule to multi-purpose room": [[-56.67, -50.9], [-49, -50.75], [-48.65, -51.1], [-48.17, -51.33], [-46.5, -51.33]],
      "courtyard door to cross hall": [[-49.64, -58.8], [-49.64, -55.4], [-55.3, -55.4], [-55.3, -51.9], [-60, -51.9]],
      "behind the lobby desk": [[-50.1, -57.9], [-50.9, -58.02], [-52, -58.13], [-54, -58.13]],
      "gallery through the great room to the north hall": [[-30, -47.1], [-24.5, -47.1], [-24, -48.6], [-22.4, -49.6], [-22.4, -59], [-23.14, -61], [-23.14, -71]],
    };
    for (const [name, points] of Object.entries(routes)) for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1]!, points[i]!], steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2);
      for (let k = 0; k <= steps; k++) {
        const u = a[0] + (b[0] - a[0]) * k / steps, w = a[1] + (b[1] - a[1]) * k / steps;
        expect(gap(u, w), `${name} at ${u.toFixed(2)}, ${w.toFixed(2)}`).toBeGreaterThan(reach);
      }
    }
  });

  it("keeps the wall opposite the lift bank intact except for the second-floor kitchen", () => {
    const layout = layoutInterior(EBI_RESIDENCE, PLAN_DIMS);
    for (const floor of layout.floors) {
      const [u, w] = toUw(floor.frame, [4.8, -8.7]);
      const blocked = floor.pieces.some(p => p.kind === "wall" && p.y < 1 && p.y + p.h > 1 &&
        p.u[0] <= u && u <= p.u[1] && p.w[0] <= w && w <= p.w[1]);
      expect(blocked, floor.id).toBe(floor.id !== "2");
    }
  });

  it("opens the lounge and suite hall and loads the numbered rooms individually", () => {
    const floor = EBI_RESIDENCE.floors.find(f => f.id === "2")!;
    const openings = floor.walls.flatMap(w => w.openings ?? []);
    for (const number of ["2018", "2020", "2020A", "2024", "2114", "2126"]) {
      expect(openings.find(o => o.sign?.text === number)?.kind, number).toBe("door");
    }
    for (const letter of "ABCDE") {
      expect(EBI_UNIT_DOORS.map(d => d.code)).toContain("2018" + letter);
    }
    const layout = layoutInterior(EBI_RESIDENCE, PLAN_DIMS);
    expect(layout.floors.find(f => f.id === "2")!.signs.map(s => s.text)).toContain("2018D");
  });

  it("serves every listed bedroom with a bed and desk for each resident", () => {
    const bedrooms = new Set<string>();
    let doubles = 0;
    for (const door of EBI_UNIT_DOORS) {
      const approach = { x: door.x + door.nx * 0.85, y: door.y, z: door.z + door.nz * 0.85 };
      expect(walkingDoor(EBI_UNIT_DOORS, approach, CONFIG.entrances.interaction.walkInReach)?.code).toBe(door.code);
      const plan = ebiRoom(door.code);
      const pieces = plan.floors.flatMap(f => f.furniture ?? []);
      const beds = pieces.filter(p => p.kind === "bed").length;
      expect(pieces.filter(p => p.kind === "studyDesk"), door.code).toHaveLength(beds);
      const names = plan.floors.flatMap(f => f.rooms ?? []).map(r => r.name).filter(n => /^\d{4}[A-G]?$/.test(n));
      for (const name of names) bedrooms.add(name);
      if (names.length === 1 && beds === 2) doubles++;
      else expect(beds, door.code).toBe(names.length);
    }
    expect(bedrooms.size).toBe(307);
    expect(doubles).toBe(41);
    expect(bedrooms).toContain("3000F");
  });

  it("includes the listed bathrooms and kitchens with fixtures and distinct hall approaches", () => {
    const publicDoors = ebiPublicDoors(CONFIG.ebiInterior.elevation);
    for (const door of publicDoors) {
      const approach = { x: door.x + door.nx * 0.85, y: door.y, z: door.z + door.nz * 0.85 };
      expect(walkingDoor(publicDoors, approach)?.code).toBe(door.code);
    }
    const floors = [...EBI_RESIDENCE.floors, ...[...EBI_UNIT_DOORS, ...publicDoors].flatMap(d => ebiRoom(d.code).floors)];
    const baths: string[] = [], kitchens: string[] = [];
    for (const floor of floors) {
      const names = floor.rooms?.map(r => r.name) ?? [];
      const bathrooms = names.filter(n => n.endsWith(" bath"));
      const kitchen = names.filter(n => n.endsWith(" kitchen"));
      const pieces = floor.furniture ?? [];
      expect(pieces.filter(p => p.kind === "toilet").length).toBeGreaterThanOrEqual(bathrooms.length);
      expect(pieces.filter(p => p.kind === "sink" || p.kind === "sinkCounter").length).toBeGreaterThanOrEqual(bathrooms.length + kitchen.length);
      expect(pieces.filter(p => p.kind === "fridge").length).toBeGreaterThanOrEqual(kitchen.length);
      baths.push(...bathrooms.map(n => n.split(" ")[0]!));
      kitchens.push(...kitchen);
    }
    expect(kitchens.sort()).toEqual(["1114M kitchen", "1120H kitchen", "2024 kitchen", "2055 kitchen"]);
    expect(new Set(baths).size).toBe(97); // 96 listed plus the inferred bath in 2112
    expect(baths).toEqual(expect.arrayContaining(["0005", "0018H", "1042EA", "1114H", "1120G", "2018E", "3000G", "4158"]));
  });

  it("only admits residents through the courtyard and returns to that same door", () => {
    const massing = CAMPUS_FITS_WEST[EBI_ID]!;
    const doors = planBuildingEntrances({ id: EBI_ID, massing }, 0, [], () => 0);
    const residential = doors.filter(d => interiorForDoor(d)?.name === "ebiResidenceInterior");
    expect(residential).toHaveLength(1);
    const court = residential[0]!;
    const built = buildPlanInterior(EBI_RESIDENCE);
    expect(built.exits).toHaveLength(1);
    expect(built.outsideFor!(built.exits[0]!, doors)).toBe(court);
    const [u, w] = toGrid(massing.grid, court.x, court.z);
    expect(u).toBeCloseTo(-29.5);
    expect(w).toBeCloseTo(-93.5);
    expect(toGrid(massing.grid, court.nx, court.nz)[0]).toBeCloseTo(-1);
    for (const door of doors.filter(d => d !== court)) expect(interiorForDoor(door)?.name).toBe("ebiInterior");
    expect(interiorForDoor({ ...court, name: undefined })?.name).toBe("ebiInterior");
  });

  it("connects both lift banks to the courtyard level and keeps the south studies off the bedroom hall", () => {
    for (const car of EBI_RESIDENCE.elevators!) expect(car.floors).toEqual(["1", "2", "3", "4"]);
    const third = EBI_RESIDENCE.floors.find(f => f.id === "3")!;
    const doors = third.walls.flatMap(w => w.openings ?? []);
    expect(doors.find(o => o.sign?.text === "3026")?.kind).toBe("shut");
    for (const name of ["3028 study", "3036 study"]) {
      expect(third.rooms?.find(r => r.name === name)?.at[1]).toBeGreaterThan(44);
    }
  });

  it("closes both ends of the entry wall in study 3036 and puts the kitchen beside the west lifts", () => {
    const layout = layoutInterior(EBI_RESIDENCE, PLAN_DIMS);
    const third = layout.floors.find(f => f.id === "3")!;
    for (const x of [3, 4.8, 6.6]) {
      const [u, w] = toUw(third.frame, [x, 50]);
      const wall = third.pieces.some(p => p.kind === "wall" && p.y < 1 && p.y + p.h > 1 &&
        p.u[0] <= u && u <= p.u[1] && p.w[0] <= w && w <= p.w[1]);
      expect(wall, String(x)).toBe(x !== 4.8);
    }
    const kitchen = EBI_RESIDENCE.floors[1]!.rooms!.find(r => r.name === "2055 kitchen")!;
    expect(kitchen.at[1]).toBeGreaterThan(-4.9);
    expect(kitchen.at[1]).toBeLessThan(0);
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
