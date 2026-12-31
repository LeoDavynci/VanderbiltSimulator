// Buttrick Hall: the way round the atrium on all three floors, and which outside doors lead in.
import { NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { BUTTRICK } from "../../shared/fitButtrick";
import { gridPoint } from "../../shared/grid";
import { checkInterior } from "../../shared/interiorChecks";
import { fittedInteriorDoors } from "../../shared/interiorExterior";
import { layoutInterior, toUw, type PlanPoint, type Uw } from "../../shared/interiorPlan";
import { BUTTRICK_INTERIOR as plan } from "../../shared/interiors/buttrick";
import { CONFIG } from "../../src/core/config";
import { interiorForDoor } from "../../src/systems/buildingAccess";
import { planBuildingEntrances } from "../../src/world/buildingEntrances";
import { buildPlanInterior, PLAN_DIMS } from "../../src/world/planInterior";
import { addSolid, bodyWalker } from "../support/walk";

const layout = layoutInterior(plan, PLAN_DIMS), [, second, third] = layout.floors.map((f) => f.y) as [number, number, number];
const at = (...points: PlanPoint[]): Uw[] => points.map((p) => toUw(plan.frame, p));

describe("Buttrick Hall atrium", () => {
  const scene = new Scene(new NullEngine()), built = buildPlanInterior(plan);
  for (const mesh of [built.walk, built.ceilings, built.guardExtensions, built.clear, built.exteriorWindows, built.tintedWindows,
    ...[built, ...(built.storeys ?? [])].flatMap((f) => [f.solid, f.glass])]) addSolid(scene, mesh);
  const walk = bodyWalker(scene, (u, w) => gridPoint(plan.grid, u, w));

  it("walks from the north door up the stair, over both bridges to the west galleries, and back", () => {
    const toStair = at([150, 40], [146, 90], [150, 210], [178, 215], [205, 215], [205, 245]);
    // From the head of the stair over the bridge, up the west gallery to the north and back again.
    const gallery = at([207, 245], [207, 213], [163, 213], [120, 213], [120, 60], [120, 213], [163, 213], [207, 213], [207, 245]);
    const [first, next] = layout.stairs.map((s) => s.path) as [Uw[], Uw[]];
    const route = [...toStair, ...first, ...gallery, ...next, ...gallery.slice(0, 5)];
    const up = walk(0, route);
    expect(up.stuck).toBeUndefined();
    expect(up.y).toBeCloseTo(third, 1);
    const down = walk(third, [...route].reverse());
    expect(down.stuck).toBeUndefined();
    expect(down.y).toBeCloseTo(0, 1);
  });

  it("joins every entrance on the ground floor", () => {
    const route = at([150, 40], [146, 90], [150, 213], [285, 213], [150, 213], [144, 320], [149, 400], [149, 530], [165, 597], [182, 597], [182, 634], [155, 650], [151, 700]);
    for (const way of [route, [...route].reverse()]) {
      const end = walk(0, way);
      expect(end.stuck).toBeUndefined();
      expect(end.y).toBeCloseTo(0, 1);
    }
  });

  it("keeps people on the bridges and galleries", () => {
    for (const y of [second, third]) for (const [from, to] of [[[163, 213], [163, 180]], [[163, 213], [163, 245]], [[120, 100], [160, 100]], [[163, 40], [163, 80]], [[163, 392], [163, 350]], [[207, 190], [170, 187]]] as const) {
      expect(walk(y, at(from, to)).stuck, `${from} to ${to} at ${y}`).toBeDefined();
    }
  });

  it("matches five exits to the five named doors, and leaves the tower and north west service doors shut", () => {
    const outside = fittedInteriorDoors(plan)!, { radius, height } = CONFIG.student, C = CONFIG.planInterior.check;
    expect(outside).toHaveLength(5);
    expect(layout.exits).toHaveLength(5);
    expect(checkInterior(layout, { radius, height, step: C.stepHeight, cell: C.cell, maxSlopeDeg: C.maxSlopeDeg, minStorey: C.minStorey, slabThickness: CONFIG.planInterior.slab, roomLight: C.roomLight, maxDoorGap: 0.6, outside })).toEqual([]);

    const doors = planBuildingEntrances({ id: plan.buildingId, name: "Buttrick Hall", massing: BUTTRICK }, 0, [], () => 0);
    const open = doors.filter((d) => interiorForDoor(d)).map((d) => d.name);
    expect(open.sort()).toEqual([...plan.entranceNames!].sort());
    const shut = BUTTRICK.doors!.filter((d) => !d.name);
    expect(shut.map((d) => d.buttrick)).toEqual(["side", "metal"]);
    for (const { u, w } of shut) {
      const [x, z] = gridPoint(BUTTRICK.grid, u, w), door = doors.find((d) => Math.hypot(d.x - x, d.z - z) < 0.01)!;
      expect(interiorForDoor(door)).toBeUndefined();
    }
  });
});
