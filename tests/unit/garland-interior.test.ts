import { NullEngine, Scene } from "@babylonjs/core";
import { expect, it } from "vitest";
import { gridPoint } from "../../shared/grid";
import { toUw, type PlanPoint } from "../../shared/interiorPlan";
import { GARLAND_INTERIOR as plan } from "../../shared/interiors/garland";
import { buildPlanInterior } from "../../src/world/planInterior";
import { addSolid, bodyWalker } from "../support/walk";

it("walks the Garland study ramp, through both landings and back, with the glass in place", () => {
  const engine = new NullEngine();
  try {
    const scene = new Scene(engine);
    const built = buildPlanInterior(plan);
    for (const mesh of [built.walk, built.ceilings, built.guardExtensions, built.clear, built.exteriorWindows,
      built.tintedWindows, ...[built, ...(built.storeys ?? [])].flatMap(f => [f.solid, f.glass])]) addSolid(scene, mesh);
    const walk = bodyWalker(scene, (u, w) => gridPoint(plan.grid, u, w));
    const route: PlanPoint[] = [[733, 482], [600, 482], [600, 177], [526, 177], [526, 545], [728, 545]];
    const floor = plan.floors[0]!;
    for (const points of [route, [...route].reverse()]) {
      const path = points.map(p => toUw(plan.frame, p));
      const landing = walk(floor.y, path.slice(0, 3));
      expect(landing.stuck).toBeUndefined();
      expect(landing.y).toBeCloseTo(floor.y + 0.9, 1);
      const end = walk(floor.y, path);
      expect(end.stuck).toBeUndefined();
      expect(end.y).toBeCloseTo(floor.y, 1);
    }
  } finally {
    engine.dispose();
  }
});
