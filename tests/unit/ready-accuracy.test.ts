import { assert, describe, expect, it } from "vitest";
import type { Massing } from "../../shared/buildingSpecs";
import type { InteriorPlan, PlanFloor } from "../../shared/interiorPlan";
import { checkWindowAccuracy } from "../../tools/ready/accuracy";

const floor: PlanFloor = {
  id: "1", y: 0, slabs: [[0, 80, 0, 80]],
  walls: [{ dir: "x", at: 0, from: 0, to: 80, t: 2, openings: [{ kind: "exteriorWindow", a: 10, b: 30 }] }],
};
const plan: InteriorPlan = {
  buildingId: "example", slug: "example", grid: 0, elevation: 1000, storey: 3,
  frame: { px: [0, 0], uw: [10, 0], pxPerM: 10, top: "+u" },
  floors: [floor, { ...floor, id: "2", y: 3, frame: { px: [0, 0], uw: [12, 0], pxPerM: 10, top: "+u" } }],
};
const mass: Massing = {
  grid: 90, volumes: [], featureWindows: [
    { u: 2, w: -10.2, y: 2.8, width: 1.9, height: 1.7, axis: "w" },
    { u: 2, w: -10, y: 5.8, width: 2, height: 1.5, axis: "w" },
    { u: 2, w: -10, y: 2.8, width: 2, height: 1.5, axis: "u" },
    { u: 2, w: -12, y: 5.8, width: 2, height: 1.5, axis: "w" },
  ],
};

describe("registered interior window accuracy", () => {
  it("uses per-floor frames and gates matches on floor and wall direction", () => {
    const report = checkWindowAccuracy(plan, mass, 2);
    expect(report.levels.map((level) => level.exteriorFeaturesBySill)).toEqual([2, 2]);
    const pane = report.levels[0]?.windows?.[0];
    assert(pane?.result === "pair");
    expect(pane.pair.number).toBe(1);
    expect(pane.pair.planeGapM).toBeCloseTo(0.2);
    expect(pane.pair.alongGapM).toBeCloseTo(0);
    expect(pane.pair.sillDeltaM).toBeCloseTo(0.1);
    expect(pane.pair.headDeltaM).toBeCloseTo(-0.1);
    expect(pane.pair.widthDeltaM).toBeCloseTo(0.1);
    expect(report.levels[1]?.windows?.[0]).toMatchObject({ result: "pair", pair: { number: 4 } });
  });

  it("keeps ambiguous matches and missing vertical evidence inconclusive", () => {
    const repeated = { ...mass, featureWindows: [mass.featureWindows![0]!, mass.featureWindows![0]!] };
    expect(checkWindowAccuracy(plan, repeated, 2).levels[0]?.windows?.[0]).toMatchObject({ result: "ambiguous", candidates: [1, 2] });
    expect(checkWindowAccuracy(plan, mass).limitation).toMatch(/vertical datum/);
    expect(checkWindowAccuracy(plan, undefined, 2).limitation).toMatch(/No fitted/);
  });
});
