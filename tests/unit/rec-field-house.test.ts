import { NullEngine, Scene } from "@babylonjs/core";
import { afterAll, describe, expect, it } from "vitest";
import { LANDMARKS } from "../../shared/buildingSpecs";
import { gridPoint, toGrid } from "../../shared/grid";
import { layoutInterior, type Uw } from "../../shared/interiorPlan";
import { LAYERS, REC_FIELD_HOUSE as PLAN } from "../../shared/interiors/recFieldHouse";
import { CONFIG } from "../../src/core/config";
import { interiorForDoor } from "../../src/systems/buildingAccess";
import { planBuildingEntrances } from "../../src/world/buildingEntrances";
import { buildPlanInterior, PLAN_DIMS } from "../../src/world/planInterior";
import { addSolid, bodyWalker } from "../support/walk";

const layout = layoutInterior(PLAN, PLAN_DIMS), floor = layout.floors[0]!, exit = layout.exits[0]!;
const built = buildPlanInterior(PLAN);
const layers = [built, ...(built.storeys ?? [])];
const engine = new NullEngine(), scene = new Scene(engine);
for (const data of [built.walk, built.ceilings, built.guardExtensions, built.clear, built.exteriorWindows, built.tintedWindows, ...layers.flatMap((l) => [l.solid, l.glass])]) addSolid(scene, data);
const toWorld = (u: number, w: number): [number, number] => gridPoint(PLAN.grid, u, w);
const walk = bodyWalker(scene, toWorld, 6000); // steps enough for the whole length of the hall
const push = bodyWalker(scene, toWorld, 600);
afterAll(() => engine.dispose());

// Grid meters, u north and w east. East corners stop at the store rooms that fill the ends of that side.
const MIDFIELD: Uw = [-939.3, -375.6], INSIDE: Uw = [exit.at[0] + exit.inward[0] * 1.5, exit.at[1] + exit.inward[1] * 1.5];
const SW: Uw = [-1007, -408], NW: Uw = [-872, -408], NE: Uw = [-872, -339], SE: Uw = [-1007, -339];

describe("Recreation and Wellness Center field house", () => {
  it("is one floor at its own height, entered by the south storefront", () => {
    expect(PLAN).toMatchObject({ slug: "recFieldHouse", buildingId: "way/544597213", elevation: 4500, storey: 22.6, lightRange: 40, grid: 6.1 });
    expect(layout.problems).toEqual([]);
    expect(layout.floors).toHaveLength(1);
    expect(layout.exits).toHaveLength(1);
  });

  for (const [name, corner] of Object.entries({ SW, NW, NE, SE })) {
    it(`walks from the exit to midfield, to the ${name} corner and back out`, () => {
      const route = [INSIDE, MIDFIELD, corner];
      for (const way of [route, [...route].reverse()]) {
        const end = walk(0, way);
        expect(end.stuck).toBeUndefined();
        expect(end.y).toBeCloseTo(0, 1);
      }
    });
  }

  it("walks right round the track", () => {
    const end = walk(0, [INSIDE, SW, NW, NE, [-884, -341], [-900, -341], [-980, -341], SE, INSIDE]);
    expect(end.stuck).toBeUndefined();
    expect(end.y).toBeCloseTo(0, 1);
  });

  it("stops people at the glass ends, the windows, the west wall and every shut door", () => {
    const outside: [string, Uw, Uw][] = [
      ["south glass", [-1007, -372], [-1012, -372]], ["north glass", [-872, -372], [-867, -372]],
      ["east windows", [-920, -339], [-920, -329]], ["west wall", [-960, -408], [-960, -415]],
      ["south-west doors", [-1007, -404.2], [-1012, -404.2]], ["north doors", [-872, -378.6], [-867, -378.6]],
      ["west doors", [-942.5, -408], [-942.5, -415]], ["roll-up door", [-925, -408], [-925, -415]],
      ["east doors", [-923.7, -339], [-923.7, -329]], ["store room doors", [-991.2, -339], [-991.2, -334]],
    ];
    for (const [name, from, to] of outside) {
      const end = push(0, [from, to]), [u, w] = toGrid(PLAN.grid, end.x, end.z);
      expect(end.stuck, name).toBeDefined();
      expect(Math.hypot(u - from[0], w - from[1]), `${name} is reached`).toBeGreaterThan(1);
    }
  });

  it("opens from the south storefront and from no other door of the building", () => {
    const massing = LANDMARKS[PLAN.landmark!]!.massing!;
    const doors = planBuildingEntrances({ id: PLAN.buildingId, massing }, 0, [], () => 0);
    expect(doors.length).toBeGreaterThan(1);
    const open = doors.filter((d) => interiorForDoor(d));
    expect(open.map((d) => d.name)).toEqual(["south-storefront"]);
    expect(interiorForDoor(open[0]!)).toMatchObject({ name: "recFieldHouseInterior", elevation: 4500 });
    const [u, w] = toGrid(PLAN.grid, open[0]!.x, open[0]!.z);
    expect(Math.hypot(u - exit.at[0], w - exit.at[1])).toBeLessThan(2);
  });

  it("keeps the layers of field paint a centimeter apart", () => {
    const heights = [0, ...Object.values(LAYERS)];
    heights.slice(1).forEach((y, i) => expect(y - heights[i]!).toBeGreaterThanOrEqual(0.01));
    expect(new Set(PLAN.floors[0]!.prisms!.filter((p) => p.h === 0).map((p) => p.y))).toEqual(new Set(Object.values(LAYERS)));
  });

  it("stays in budget with every mesh in view", () => {
    const meshes = [
      ...layers.flatMap((l) => [l.solid, l.detail, l.glow, l.glass]), built.clear, built.tintedWindows, built.exteriorWindows, built.backdrop, built.decals?.mesh, built.signs?.mesh,
      ...(built.roomDoors ?? []).flatMap((d) => d.leaves.map((l) => l.data)),
    ].filter((m) => m !== undefined && m.indices.length > 0);
    const load = { triangles: meshes.reduce((n, m) => n + m!.indices.length / 3, 0), meshes: meshes.length, lamps: floor.lights.length };
    console.log("recFieldHouse load", load);
    expect(CONFIG.planInterior.limits).toEqual({ triangles: 300_000, meshes: 150, lamps: 128 });
    expect(load.triangles).toBeLessThanOrEqual(300_000);
    expect(load.meshes).toBeLessThanOrEqual(150);
    expect(load.lamps).toBeLessThanOrEqual(128);
  });
});
