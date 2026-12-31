import { afterAll, describe, expect, it } from "vitest";
import { NullEngine, Scene } from "@babylonjs/core";
import { CAMPUS_FITS_CORE } from "../../shared/campusFitsCore";
import { gridPoint } from "../../shared/grid";
import { checkInterior } from "../../shared/interiorChecks";
import { fittedInteriorDoors } from "../../shared/interiorExterior";
import { layoutInterior, toUw, type Uw } from "../../shared/interiorPlan";
import { INTERIOR_PLANS } from "../../shared/interiors";
import { OWEN_INTERIOR as OWEN } from "../../shared/interiors/owen";
import { onRing, RING, ringPoint } from "../../shared/interiors/owenFrame";
import { CONFIG } from "../../src/core/config";
import { interiorForDoor } from "../../src/systems/buildingAccess";
import { planBuildingEntrances } from "../../src/world/buildingEntrances";
import { buildPlanInterior, PLAN_DIMS } from "../../src/world/planInterior";
import { addSolid, bodyWalker } from "../support/walk";

const massing = CAMPUS_FITS_CORE[OWEN.buildingId]!;
const layout = layoutInterior(OWEN, PLAN_DIMS);
const DECK = layout.floors[1]!.y;

describe("Owen court lounge", () => {
  it("opens from the porch only, and the south and west doors stay closed", () => {
    const doors = planBuildingEntrances({ id: OWEN.buildingId, massing }, 0, [], () => 0);
    const open = Object.fromEntries(doors.map((d) => [d.name, interiorForDoor(d)?.name]));
    expect(open).toEqual({ "owen-porch": "owenInterior", "owen-south": undefined, "owen-west": undefined });
  });

  it("has one exit, just behind the fitted porch door", () => {
    const outside = fittedInteriorDoors(OWEN)!, { check } = CONFIG.planInterior, { radius, height } = CONFIG.student;
    expect(outside).toHaveLength(1);
    expect(layout.exits.map((e) => e.name)).toEqual(["Porch doors"]);
    expect(checkInterior(layout, { ...check, radius, height, step: check.stepHeight, outside, maxDoorGap: 2.5 })).toEqual([]);
  });

  it("follows the court glass of the exterior fit", () => {
    const court = massing.volumes.find((v) => v.facade === "glass_owen_white" && v.outline && v.eave === 13.2)!.outline!;
    const radius = (p: readonly [number, number]) => Math.hypot(p[0] - RING.centre[0], p[1] - RING.centre[1]);
    const [u, w] = ringPoint(RING.glass, RING.from);
    expect(Math.hypot(court[0]![0] - u, court[0]![1] - w)).toBeLessThan(0.02);
    expect(court.slice(0, 20).every((p) => Math.abs(radius(p) - RING.glass) < 0.02)).toBe(true);
    expect(RING.wall).toBeLessThan(Math.max(...court.map(radius)));
  });

  it("has a world height of its own", () => {
    expect(INTERIOR_PLANS.filter((p) => Math.abs(p.elevation - OWEN.elevation) < 100)).toEqual([OWEN]);
  });

  describe("on foot", () => {
    const engine = new NullEngine(), scene = new Scene(engine), built = buildPlanInterior(OWEN);
    for (const data of [built.walk, built.guardExtensions, built.tintedWindows, built.solid, ...built.storeys!.map((s) => s.solid)]) addSolid(scene, data);
    const walk = bodyWalker(scene, (u, w) => gridPoint(OWEN.grid, u, w));
    const at = (r: number, deg: number): Uw => toUw(OWEN.frame, onRing(r, deg));
    const link: Uw = [261.3, 58], stair = layout.stairs[0]!.path;
    afterAll(() => engine.dispose());

    it("walks from the porch through the lounge, up the stair and along the balcony to the upper link, and back", () => {
      const lower: Uw[] = [link, at(22.6, -53), at(22.6, -40), at(20.4, -20), ...stair];
      const upper: Uw[] = [at(20.2, 13), at(22.9, 14), at(22.9, -10), at(22.9, -40), at(22.9, -55), [261.8, 60]];
      const up = walk(0, [...lower, ...upper]);
      expect(up.stuck).toBeUndefined();
      expect(up.y).toBeCloseTo(DECK, 1);
      const down = walk(DECK, [...lower, ...upper].reverse());
      expect(down.stuck).toBeUndefined();
      expect(down.y).toBeCloseTo(0, 1);
    });

    it("walks under the balcony past the stair to the south end", () => {
      const end = walk(0, [at(23, -50), at(23, -20), at(23, 5), at(23, 18), at(20.2, 18)]);
      expect(end.stuck).toBeUndefined();
      expect(end.y).toBeCloseTo(0, 1);
    });

    it("stops people at the balcony rails and the court glass", () => {
      for (const [y, from, to] of [
        [DECK, at(22.9, -30), at(18, -30)], [DECK, at(20.2, 18), at(17, 18)], [DECK, [261.6, 61], at(18.5, -50)], [0, at(18, -8), at(13, -8)],
      ] as const) expect(walk(y, [from, to]).stuck, `${from.join()} to ${to.join()}`).toBeDefined();
    });
  });
});
