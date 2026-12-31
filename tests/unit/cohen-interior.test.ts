import { NullEngine, Scene } from "@babylonjs/core";
import { afterAll, describe, expect, it } from "vitest";
import { gridPoint } from "../../shared/grid";
import { fittedInteriorDoors } from "../../shared/interiorExterior";
import { layoutInterior, toUw, type PlanPoint } from "../../shared/interiorPlan";
import { COHEN_INTERIOR as PLAN } from "../../shared/interiors/cohen";
import { buildPlanInterior, PLAN_DIMS } from "../../src/world/planInterior";
import { addSolid, bodyWalker } from "../support/walk";

describe("Cohen Memorial Hall interior", () => {
  const engine = new NullEngine(), scene = new Scene(engine), built = buildPlanInterior(PLAN), layout = layoutInterior(PLAN, PLAN_DIMS);
  for (const data of [built.walk, built.ceilings, built.guardExtensions, built.clear, built.exteriorWindows, built.tintedWindows, ...[built, ...(built.storeys ?? [])].flatMap((s) => [s.solid, s.glass])]) addSolid(scene, data);
  const walker = bodyWalker(scene, (u, w) => gridPoint(PLAN.grid, u, w));
  const walk = (y: number, route: readonly PlanPoint[]) => walker(y, route.map((p) => toUw(PLAN.frame, p)));
  const upstairs = layout.floors[1]!.y;
  afterAll(() => engine.dispose());

  /** From the mall door up the shared flight, along the back wall and out onto the balcony. */
  const climb = (s: 1 | -1): PlanPoint[] => [[308, 530], [308, 420], [308, 260], [308, 141], [308 + s * 97, 136], [308 + s * 97, 240]];
  const ring: PlanPoint[] = [[211, 225], [211, 410], [308, 430], [405, 410], [405, 225]];

  it.each([["south", -1], ["north", 1]] as const)("climbs the %s half of the split stair from the door and comes back down", (_, s) => {
    const up = walk(0, climb(s));
    expect(up.stuck).toBeUndefined();
    expect(up.y).toBeCloseTo(upstairs, 1);
    const down = walk(upstairs, climb(s).reverse());
    expect(down.stuck).toBeUndefined();
    expect(down.y).toBeCloseTo(0, 1);
  });

  it("joins the ring balcony to both galleries", () => {
    for (const route of [ring, [...ring].reverse(), [[211, 300], [211, 240], [172, 240], [120, 300], [91, 420], [91, 500]] satisfies PlanPoint[]]) {
      const end = walk(upstairs, route);
      expect(end.stuck).toBeUndefined();
      expect(end.y).toBeCloseTo(upstairs, 1);
    }
  });

  it("walks both aisles and through the side doors", () => {
    for (const route of [[[308, 340], [260, 277], [214, 277], [214, 235]], [[308, 340], [356, 277], [405, 277], [405, 350]], [[308, 460], [150, 460]], [[308, 460], [466, 460]]] satisfies PlanPoint[][]) {
      expect(walk(0, route).stuck).toBeUndefined();
    }
  });

  it("stops people at the balcony rail, the landing rail and the masonry under the stair", () => {
    for (const [y, route] of [
      [upstairs, [[211, 300], [308, 300]]], [upstairs, [[405, 300], [308, 300]]], [upstairs, [[308, 430], [308, 300]]],
      [layout.stairs[0]!.runs![0]!.y1, [[308, 154], [250, 156]]], [0, [[250, 175], [250, 130]]],
    ] satisfies [number, PlanPoint[]][]) expect(walk(y, route).stuck, `${route[0]} to ${route[1]}`).toBeDefined();
  });

  it("puts its one exit at the fitted mall door", () => {
    const outside = fittedInteriorDoors(PLAN)!;
    expect(outside).toHaveLength(1);
    expect(layout.exits).toHaveLength(1);
    expect(Math.hypot(layout.exits[0]!.at[0] - outside[0]![0], layout.exits[0]!.at[1] - outside[0]![1])).toBeLessThan(0.3);
  });
});
