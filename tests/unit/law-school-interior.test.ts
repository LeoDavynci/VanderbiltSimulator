import { NullEngine, Scene } from "@babylonjs/core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CAMPUS_FITS_ACADEMIC } from "../../shared/campusFitsAcademic";
import { gridPoint } from "../../shared/grid";
import type { Uw } from "../../shared/interiorPlan";
import { LAW_SCHOOL_INTERIOR as plan } from "../../shared/interiors/lawSchool";
import { interiorForDoor } from "../../src/systems/buildingAccess";
import { buildPlanInterior } from "../../src/world/planInterior";
import { addSolid, bodyWalker, type Walked } from "../support/walk";

// Points on the building grid: u toward 21st Avenue, w toward Owen.
const DOOR: Uw = [211, 146.6], DESK: Uw = [202, 145.6], LOBBY: Uw = [168.5, 145], COMMONS_END: Uw = [169.3, 123.2], STAIR_FOOT: Uw = [157.8, 146.8], STAIR_TOP: Uw = [150.6, 146.8];
const LANDING = 17 * 0.165;

describe("Law School ground floor", () => {
  const engine = new NullEngine(), built = buildPlanInterior(plan);
  let walk: (feet: number, route: readonly Uw[]) => Walked, push: typeof walk;
  beforeAll(() => {
    const scene = new Scene(engine);
    for (const mesh of [built.walk, built.ceilings, built.tintedWindows, built.solid, built.glass]) addSolid(scene, mesh);
    const toWorld = (u: number, w: number) => gridPoint(plan.grid, u, w);
    walk = bodyWalker(scene, toWorld, 1500);
    push = bodyWalker(scene, toWorld, 200); // enough steps to cover the few meters if nothing were in the way
  });
  afterAll(() => engine.dispose());

  it("walks from the front door past the desk and through the lobby to the end of the commons and back", () => {
    const route: Uw[] = [DOOR, DESK, [195, 146.5], LOBBY, [169.3, 141], COMMONS_END];
    for (const way of [route, [...route].reverse()]) {
      const end = walk(0, way);
      expect(end.stuck).toBeUndefined();
      expect(end.y).toBeCloseTo(0, 1);
    }
  });

  it("climbs the west stair from the lobby to its landing and comes back down", () => {
    const up = walk(0, [LOBBY, STAIR_FOOT, STAIR_TOP]);
    expect(up.stuck).toBeUndefined();
    expect(up.y).toBeCloseTo(LANDING, 1);
    const down = walk(LANDING, [STAIR_TOP, STAIR_FOOT, LOBBY]);
    expect(down.stuck).toBeUndefined();
    expect(down.y).toBeCloseTo(0, 1);
  });

  it.each<[string, number, Uw, Uw]>([
    ["west courtyard doors", 0, [167, 146], [167, 149.5]], ["east courtyard doors", 0, [171.4, 146], [171.4, 149.5]], ["courtyard glass without doors", 0, [161.6, 146], [161.6, 149.5]],
    ["commons screen", 0, [170, 123.2], [170, 120]], ["roped off east stair", 0, [192, 144.2], [195.5, 144.2]],
    ["rail beside the west stair", 1.3, [154.7, 146.8], [154.7, 144.3]], ["landing rail", LANDING, STAIR_TOP, [150.6, 144.3]], ["landing door", LANDING, [151.5, 146.8], [148.5, 146.8]],
  ])("keeps people from walking through the %s", (_name, feet, from, to) => {
    expect(push(feet, [from, to]).stuck).toBeDefined();
  });

  it("opens from the front door only, not from the back or north doors", () => {
    const doors = CAMPUS_FITS_ACADEMIC[plan.buildingId]!.doors!;
    expect(doors).toHaveLength(3);
    const open = doors.filter(({ name, u, w, y, width, height }) => {
      const [x, z] = gridPoint(plan.grid, u, w);
      return interiorForDoor({ building: plan.buildingId, name, x, y: y ?? 0, z, nx: 1, nz: 0, width, height }) !== undefined;
    });
    expect(open.map((d) => d.name)).toEqual(["front"]);
    expect(built.exits).toHaveLength(1);
    const [x, z] = gridPoint(plan.grid, open[0]!.u, open[0]!.w);
    expect(Math.hypot(built.exits[0]!.x - x, built.exits[0]!.z - z)).toBeLessThan(0.5);
  });
});
