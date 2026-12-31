// Walks through Benton Chapel, and which of the Divinity School's doors lead into it.
import { NullEngine, Scene } from "@babylonjs/core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { LANDMARKS } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { BENTON_CHAPEL_INTERIOR as PLAN } from "../../shared/interiors/bentonChapel";
import { interiorForDoor } from "../../src/systems/buildingAccess";
import { planBuildingEntrances } from "../../src/world/buildingEntrances";
import { buildPlanInterior } from "../../src/world/planInterior";
import { addSolid, bodyWalker, type Spot } from "../support/walk";

const PLATFORM = 0.45;

describe("Benton Chapel interior", () => {
  let engine: NullEngine, walk: ReturnType<typeof bodyWalker>;
  beforeAll(() => {
    engine = new NullEngine();
    const scene = new Scene(engine), built = buildPlanInterior(PLAN);
    for (const data of [built.walk, built.ceilings, built.guardExtensions, built.solid, built.glass, built.tintedWindows]) addSolid(scene, data);
    walk = bodyWalker(scene, (u, w) => gridPoint(PLAN.grid, u, w));
  });
  afterAll(() => engine.dispose());

  const arrives = (feet: number, route: readonly Spot[], end: number): void => {
    const e = walk(feet, route);
    expect(e.stuck).toBeUndefined();
    expect(e.y).toBeCloseTo(end, 1);
  };

  it("walks from the doors up the steps, round behind the altar and back", () => {
    const route: Spot[] = [[-199.4, 216], [-196, 216], [-180, 216], [-166.4, 216], [-165, 213.8], [-161.6, 213.8], [-161.6, 216], [-161.6, 218.2], [-165, 218.2], [-166.4, 216]];
    arrives(0, route, PLATFORM);
    arrives(PLATFORM, [...route].reverse(), 0);
  });

  it("walks a loop through both aisles", () => {
    arrives(0, [[-193.4, 216], [-193.4, 223.4], [-180, 223.4], [-160, 223.4], [-170.8, 223.4], [-170.8, 216], [-170.8, 209], [-160, 209], [-180, 209], [-193.4, 209], [-193.4, 216]], 0);
  });

  it.each([-1, 1])("walks into the choir stalls on side %s", (side) => {
    arrives(0, [[-170.8, 216], [-169.6, 216 + side * 3.45], [-167.6, 216 + side * 3.45], [-167.6, 216 + side * 4.72], [-161.6, 216 + side * 4.72]], 0);
  });

  it("stops people at the pews", () => {
    expect(walk(0, [[-180, 216], [-180, 219]]).stuck).toBeDefined();
  });

  it("opens from the chapel doors only, and leaves by them", () => {
    const doors = planBuildingEntrances({ id: PLAN.buildingId, massing: LANDMARKS[PLAN.landmark!]!.massing! }, 0, [], () => 0);
    expect(doors.map((d) => d.name).sort()).toEqual(["chapel", "east", "north", "tower"]);
    // A door without an interior says "Interior coming soon".
    expect(doors.filter((d) => interiorForDoor(d)).map((d) => d.name)).toEqual(["chapel"]);
    const chapel = doors.find((d) => d.name === "chapel")!, [exit] = buildPlanInterior(PLAN).exits;
    expect(interiorForDoor(chapel)?.name).toBe("bentonChapelInterior");
    expect(Math.hypot(chapel.x - exit!.x, chapel.z - exit!.z)).toBeLessThan(2.5);
    expect(chapel.nx * exit!.nx + chapel.nz * exit!.nz).toBeCloseTo(-1);
  });
});
