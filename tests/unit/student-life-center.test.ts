import { NullEngine, Scene } from "@babylonjs/core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { gridPoint } from "../../shared/grid";
import { checkInterior } from "../../shared/interiorChecks";
import { fittedInteriorDoors } from "../../shared/interiorExterior";
import { layoutInterior, type Uw } from "../../shared/interiorPlan";
import { STUDENT_LIFE_CENTER_INTERIOR as PLAN } from "../../shared/interiors/studentLifeCenter";
import { STUDENT_LIFE_CENTER } from "../../shared/fitStudentLifeCenter";
import { CONFIG } from "../../src/core/config";
import { interiorForDoor } from "../../src/systems/buildingAccess";
import { buildPlanInterior, PLAN_DIMS } from "../../src/world/planInterior";
import { addSolid, bodyWalker, type Spot, type Walked } from "../support/walk";

const S = CONFIG.student, C = CONFIG.planInterior.check;

describe("Student Life Center interior", () => {
  let engine: NullEngine, walk: (feet: number, route: readonly Spot[]) => Walked;
  beforeAll(() => {
    engine = new NullEngine();
    const scene = new Scene(engine), built = buildPlanInterior(PLAN);
    for (const data of [built.walk, built.solid, built.ceilings, built.tintedWindows]) addSolid(scene, data);
    walk = bodyWalker(scene, (u, w) => gridPoint(PLAN.grid, u, w));
  });
  afterAll(() => engine.dispose());

  const both = (route: readonly Uw[], from = 0, to = 0): void => {
    const there = walk(from, route), back = walk(to, [...route].reverse());
    expect(there.stuck).toBeUndefined();
    expect(there.y).toBeCloseTo(to, 1);
    expect(back.stuck).toBeUndefined();
    expect(back.y).toBeCloseTo(from, 1);
  };

  it("walks from the gallery through the ballroom, down the center aisle and out through the lobby", () => {
    both([[-432, 224.5], [-434.5, 220.8], [-439, 220.8], [-439, 219.9], [-454, 219.9], [-454, 231.5], [-457.9, 232], [-457.9, 237], [-471.5, 237.5], [-471.5, 251], [-473.6, 251]]);
  });

  it("walks through every ballroom door, and from the colonnade up the gallery", () => {
    for (const w of [215.6, 220.8, 225.9, 231.1]) both([[-440, w], [-434, w]]);
    for (const u of [-461.8, -457.9, -450.2, -446.3]) both([[u, 232], [u, 237]]);
    both([[-454.6, 254.6], [-454.6, 237.2], [-434, 237.2], [-434, 230.5], [-432, 230.5]]);
    both([[-434, 218.5], [-432, 218.5]]);
  });

  it("climbs the steps at both ends of the stage", () => {
    for (const side of [-1, 1]) both([[-454 + side * 6, 219.5], [-454 + side * 4.7, 215.9], [-454 + side * 2.5, 215.9], [-454 + side * 1.5, 215.9]], 0, 0.55);
  });

  it("keeps people inside the west windows and the gallery glass", () => {
    expect(walk(0, [[-472, 224.6], [-477, 224.6]]).stuck).toBeDefined();
    expect(walk(0, [[-433, 221.5], [-429, 221.5]]).stuck).toBeDefined();
  });

  it("meets each of its five entrances within half a meter", () => {
    const layout = layoutInterior(PLAN, PLAN_DIMS), outside = fittedInteriorDoors(PLAN)!;
    expect(outside).toHaveLength(5);
    expect(layout.exits.map((e) => e.name).sort()).toEqual([...PLAN.entranceNames!].sort());
    expect(checkInterior(layout, { radius: S.radius, height: S.height, step: C.stepHeight, cell: C.cell, maxSlopeDeg: C.maxSlopeDeg, minStorey: C.minStorey, roomLight: C.roomLight, maxDoorGap: 0.5, outside })).toEqual([]);
  });

  it("opens from its public doors only, not from the service or east end doors", () => {
    const opens = STUDENT_LIFE_CENTER.doors!.filter(({ name, width, height }) =>
      interiorForDoor({ building: PLAN.buildingId, name, width, height, x: 0, y: 0, z: 0, nx: 0, nz: 1 })).map((d) => d.name);
    expect(opens.sort()).toEqual(["colonnade", "gallery", "gallery-0", "gallery-2", "main"]);
    expect(STUDENT_LIFE_CENTER.doors!.map((d) => d.name)).toEqual(expect.arrayContaining(["service", "east-end"]));
  });
});
