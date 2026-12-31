import { describe, expect, it } from "vitest";
import { CAMPUS_FITS_WEST } from "../../shared/campusFitsWest";
import { EBI_INTERIOR_PLAN } from "../../shared/ebiInteriorPlan";
import { gridPoint, toGrid } from "../../shared/grid";
import { layoutInterior, toUw } from "../../shared/interiorPlan";
import { buildPlanInterior, PLAN_DIMS } from "../../src/world/planInterior";
import { EBI_OUTSIDE_UNITS, EBI_UNIT_DOORS, ebiRoom, ebiPublicDoors } from "../../shared/interiors/ebiRooms";
import { EBI_GAME } from "../../shared/interiors/ebiGame";
import { EBI_RESIDENCE, EBI_UNITS } from "../../shared/interiors/ebi";
import { interiorForDoor } from "../../src/systems/buildingAccess";
import { CONFIG } from "../../src/core/config";
import { planBuildingEntrances, walkingDoor, type BuildingEntrance } from "../../src/world/buildingEntrances";
import { buildEbiInterior } from "../../src/world/ebiInterior";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { addMassing } from "../../src/world/buildingMassing";

const EBI_ID = CONFIG.ebiInterior.buildingId;

/** Every room that loads on its own: from the halls, from the public rooms and from outside. */
const UNITS = [...EBI_UNIT_DOORS, ...ebiPublicDoors(CONFIG.ebiInterior.elevation), ...Object.values(EBI_OUTSIDE_UNITS).map((code) => ({ code }))];
const outsideDoors = () => planBuildingEntrances({ id: EBI_ID, massing: CAMPUS_FITS_WEST[EBI_ID]! }, 0, [], () => 0);

function rectBlocked(u: number, w: number, radius = 0.35): boolean {
  return EBI_INTERIOR_PLAN.walls.some(
    (wall) => u + radius > wall.u[0] && u - radius < wall.u[1] && w + radius > wall.w[0] && w - radius < wall.w[1],
  );
}

describe("EBI 1st-floor interior", () => {
  it("extracts the public rooms, walls, windows, and stays under the 80k triangle budget", () => {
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
    // Up from 75k for the dining hall's dormers and extra seats, and the great room's gallery with its railing. The shared limit is 300k.
    expect(tris).toBeLessThan(80000);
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
      "dining hall to servery": [[-84.4, -51.9], [-84.4, -60.3]],
      "vestibule to multi-purpose room": [[-56.67, -50.9], [-49, -50.75], [-48.65, -51.1], [-48.17, -51.33], [-46.5, -51.33]],
      "courtyard door to cross hall": [[-49.64, -58.8], [-49.64, -55.4], [-55.3, -55.4], [-55.3, -51.9], [-60, -51.9]],
      "behind the lobby desk": [[-50.1, -57.9], [-50.9, -58.02], [-52, -58.13], [-54, -58.13]],
      "the great room to the north hall": [[-26.9, -47.13], [-24.5, -47.1], [-24, -48.6], [-22.4, -49.6], [-22.4, -59], [-23.14, -61], [-23.14, -75.9]],
      "vestibule along the gallery": [[-56.7, -47.15], [-33.7, -47.15]],
      "gallery to the multi-purpose room and its courtyard doors": [[-46.13, -47.15], [-46.13, -57.6], [-36.85, -57.6]],
      "library hall to the guest suite": [[-23.1, -68.9], [-18.4, -68.9]],
    };
    // Every way in leads on to one of the rooms above.
    const g = EBI_INTERIOR_PLAN.grid, built = buildEbiInterior();
    built.exits.forEach((exit, i) => {
      const at = built.spawn({ ...exit, nx: -exit.nx, nz: -exit.nz });
      routes[`${exit.name} ${i}`] = [toGrid(g, at.x, at.z), toGrid(g, exit.x + exit.nx * 0.65, exit.z + exit.nz * 0.65)];
    });
    for (const [name, points] of Object.entries(routes)) for (let i = 1; i < points.length; i++) {
      const [a, b] = [points[i - 1]!, points[i]!], steps = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.2);
      for (let k = 0; k <= steps; k++) {
        const u = a[0] + (b[0] - a[0]) * k / steps, w = a[1] + (b[1] - a[1]) * k / steps;
        expect(gap(u, w), `${name} at ${u.toFixed(2)}, ${w.toFixed(2)}`).toBeGreaterThan(reach);
      }
    }
  });

  it("hangs doors that open in the doorways between the public rooms, with floor to stand on at both sides", () => {
    const { swingDoors = [], swingLeaf } = buildEbiInterior(), g = EBI_INTERIOR_PLAN.grid;
    expect(swingLeaf!.indices.length).toBeGreaterThan(0);
    const at = swingDoors.map((d) => [...toGrid(g, d.x, d.z).map(Math.round), d.hang].join());
    // Dining hall, lobby to the vestibule and to the multi-purpose room, vestibule to the gallery, its two, and the library.
    expect(at.sort()).toEqual(["-65,-52,0", "-57,-50,0", "-48,-51,1", "-55,-47,0", "-46,-48,-1", "-37,-48,1", "-23,-65,-1"].sort());
    for (const d of swingDoors) {
      expect(d.tx * d.nx + d.tz * d.nz).toBeCloseTo(0);
      for (const k of [-1.2, 1.2]) expect(rectBlocked(...toGrid(g, d.x + d.nx * k, d.z + d.nz * k)), at.join(" ")).toBe(false);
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

  it("hangs a door that opens on every room, the suite and the lounges, and loads only the lower level on its own", () => {
    const floor = EBI_RESIDENCE.floors.find(f => f.id === "2")!;
    const openings = floor.walls.flatMap(w => w.openings ?? []);
    for (const number of ["2018", "2020", "2020A", "2024", "2114", "2126"]) {
      expect(openings.find(o => o.sign?.text === number)?.kind, number).toBe("door");
    }
    for (const { floor: id, code } of EBI_UNITS.filter((u) => u.code !== "4000")) {
      const door = EBI_RESIDENCE.floors.find((f) => f.id === id)!.walls.flatMap((w) => w.openings ?? []).filter((o) => o.sign?.text === code);
      expect(door.map((o) => [o.kind, !!o.hinge, !!o.into]), code).toEqual([["door", true, true]]);
    }
    expect(EBI_UNIT_DOORS.map((d) => d.code)).toEqual(["1000S1"]);
    const layout = layoutInterior(EBI_RESIDENCE, PLAN_DIMS);
    expect(layout.floors.find(f => f.id === "2")!.signs.map(s => s.text)).toContain("2018D");
  });

  it("serves every listed bedroom with a bed and desk for each resident", () => {
    const doubles = new Set<string>(), bedrooms = new Set<string>();
    for (const floor of [...EBI_RESIDENCE.floors, ...UNITS.flatMap(({ code }) => ebiRoom(code).floors)]) {
      const names = (floor.rooms ?? []).map((r) => r.name).filter((n) => /^\d{4}[A-G]?$/.test(n)), pieces = floor.furniture ?? [];
      const two = names.filter((n) => EBI_UNITS.some((u) => u.code === n && u.slabs[0] && Math.min(u.slabs[0][1] - u.slabs[0][0], u.slabs[0][3] - u.slabs[0][2]) > 3.8));
      two.forEach((n) => doubles.add(n)); names.forEach((n) => bedrooms.add(n));
      expect(pieces.filter((p) => p.kind === "bed"), floor.id).toHaveLength(names.length + two.length);
      expect(pieces.filter((p) => p.kind === "studyDesk" || (p.kind === "drawers" && p.count === 1)), floor.id).toHaveLength(names.length + two.length); // a loft's desk stands on its own drawers
    }
    // Ready lists 307, with 2112E as one of them. Its drawing shows a bathroom there.
    expect(bedrooms.size).toBe(306);
    expect(doubles.size).toBe(41);
    expect(bedrooms).toContain("3000F");
  });

  it("includes the listed bathrooms and kitchens with fixtures and distinct hall approaches", () => {
    const publicDoors = ebiPublicDoors(CONFIG.ebiInterior.elevation);
    for (const door of publicDoors) {
      const approach = { x: door.x + door.nx * 0.85, y: door.y, z: door.z + door.nz * 0.85 };
      expect(walkingDoor(publicDoors, approach)?.code).toBe(door.code);
    }
    const floors = [...EBI_RESIDENCE.floors, ...UNITS.flatMap(d => ebiRoom(d.code).floors)];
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
    expect(new Set(baths).size).toBe(97); // 96 listed and 2112E
    expect(baths).toEqual(expect.arrayContaining(["0005", "0018H", "1042EA", "1114H", "1120G", "2018E", "3000G", "4158"]));
  });

  it("puts every door of the ground floor in front of the rooms it leads to", () => {
    const doors = outsideDoors().filter((d) => !d.openAir), names = doors.map((d) => interiorForDoor(d)!.name);
    const at = (name: string) => doors.filter((_, i) => names[i] === name).map((d) => toGrid(EBI_INTERIOR_PLAN.grid, d.x, d.z).map(Math.round).join());
    // Residents come in from a courtyard or a vault between two of them, never from a street.
    expect(at("ebiResidenceInterior").sort()).toEqual(["-23,-93", "-58,-96", "-59,-63", "-6,-94", "-65,-84"].sort());
    expect(at("ebiGameInterior").sort()).toEqual(["-23,-81", "-23,-90", "-30,-85"].sort());
    expect(at("ebi1114Interior")).toEqual(["22,-84"]);
    expect(at("ebi1120Interior")).toEqual(["3,-61"]);
    expect(at("ebi1015EInterior")).toEqual(["-80,-96"]);
    expect(at("ebiInterior")).toHaveLength(13);
  });

  it("keeps every tall fitted window, also where a door stands in front of it", () => {
    const mass = CAMPUS_FITS_WEST[EBI_ID]!, rejected: string[] = [];
    addMassing(emptyMesh(), emptyMesh(), mass, 0, 4, () => [], () => 0, { groundAt: () => 0, foundation: [1, 1, 1, 1], entrances: outsideDoors(), window: { w: 1, h: 1, sill: 1 } }, (reason) => rejected.push(reason));
    expect(rejected.filter((r) => r === "opening-overlap")).toEqual([]);
  });

  it.each([EBI_RESIDENCE, EBI_GAME])("$slug returns to the door each way out stands at", (plan) => {
    const built = buildPlanInterior(plan), doors = outsideDoors().filter((d) => interiorForDoor(d)?.name === `${plan.slug}Interior`);
    const used = built.exits.map((exit) => {
      const door = built.outsideFor!(exit, doors)!;
      expect(Math.hypot(door.x - exit.x, door.z - exit.z), exit.name).toBeLessThan(4.5);
      expect(door.nx * exit.nx + door.nz * exit.nz, exit.name).toBeCloseTo(-1);
      return door;
    });
    expect(new Set(used).size).toBe(doors.length);
  });

  it("makes everyone step outside between the gallery and the great room", () => {
    const { solid } = buildEbiInterior(), P = solid.positions, g = EBI_INTERIOR_PLAN.grid;
    for (const u of [-32.1, -28.9]) {
      const spans = [];
      for (let i = 0; i < P.length; i += 3) {
        const [a, w] = toGrid(g, P[i]!, P[i + 2]!);
        if (Math.abs(a - u) < 0.2 && P[i + 1]! < 0.01 && w > -48.4 && w < -45.9) spans.push(w);
      }
      expect(Math.min(...spans)).toBeLessThan(-47.9);
      expect(Math.max(...spans)).toBeGreaterThan(-46.4);
    }
  });

  it("connects both lift banks to the courtyard level and keeps the south studies off the bedroom hall", () => {
    for (const car of EBI_RESIDENCE.elevators!) expect(car.floors).toEqual(["1", "2", "3", "4"]);
    const third = EBI_RESIDENCE.floors.find(f => f.id === "3")!;
    const doors = third.walls.flatMap(w => w.openings ?? []);
    expect(doors.find(o => o.sign?.text === "3026")?.kind).toBe("door");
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

  it("pairs every public way out with an exterior door of its own", () => {
    const built = buildEbiInterior();
    const massing = CAMPUS_FITS_WEST[EBI_ID]!;
    const doors = outsideDoors().filter((d) => !d.openAir && interiorForDoor(d)?.name === "ebiInterior");
    const used = new Set(built.exits.map((exit) => built.outsideFor!(exit, doors)));
    expect(used.size).toBe(built.exits.length);
    expect(used.size).toBe(doors.length);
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

  it("arrives in the vestibule from the campus and in the library hall from the vault", () => {
    const built = buildEbiInterior();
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

    const kirklandDoor = outsideDoors().find((d) => { const [u, w] = toGrid(EBI_INTERIOR_PLAN.grid, d.x, d.z); return Math.abs(u + 23.22) < 0.1 && w > -79; })!;
    const northArrival = built.spawn(kirklandDoor);
    expect(northArrival.y).toBe(CONFIG.ebiInterior.elevation);
    expect(Math.hypot(northArrival.x - mainArrival.x, northArrival.z - mainArrival.z)).toBeGreaterThan(20);
  });
});
