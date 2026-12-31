// Ways through Turner Recital Hall, walked with the player's body: the shared checks stop where its floor starts to slope.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { NullEngine, Scene } from "@babylonjs/core";
import { gridPoint } from "../../shared/grid";
import { fittedInteriorDoors } from "../../shared/interiorExterior";
import { layoutInterior, toUw, type PlanPoint } from "../../shared/interiorPlan";
import { INTERIOR_PLANS } from "../../shared/interiors";
import { TURNER_HALL_INTERIOR as PLAN } from "../../shared/interiors/turnerHall";
import { CONFIG } from "../../src/core/config";
import { buildPlanInterior, PLAN_DIMS } from "../../src/world/planInterior";
import { addSolid, bodyWalker } from "../support/walk";

const MIDDLE = 597, LOW = -0.5;
const built = buildPlanInterior(PLAN), layout = layoutInterior(PLAN, PLAN_DIMS);
const engine = new NullEngine(), scene = new Scene(engine);
let walk: ReturnType<typeof bodyWalker>;
beforeAll(() => {
  for (const data of [built.walk, built.ceilings, built.exteriorWindows, built.solid, built.glass]) addSolid(scene, data);
  walk = bodyWalker(scene, (x, y) => gridPoint(PLAN.grid, ...toUw(PLAN.frame, [x, y])));
});
afterAll(() => engine.dispose());

/** Walks a route given in plan pixels there and back, and returns the height of the feet at its far end. */
const ways = (start: number, route: readonly PlanPoint[]): number => {
  const there = walk(start, route), back = walk(there.y, [...route].reverse());
  expect(there.stuck).toBeUndefined();
  expect(back.stuck).toBeUndefined();
  expect(back.y).toBeCloseTo(start, 1);
  return there.y;
};
const flip = (route: readonly PlanPoint[]): PlanPoint[] => route.map(([x, y]) => [2 * MIDDLE - x, y]);

const TO_REAR: PlanPoint[] = [[1069, 2060], [1069, 1850], [557, 1850], [557, 1548], [333, 1548], [333, 1440]];
const AISLE: PlanPoint[] = [[326, 1440], [326, 790]];
const FRONT: PlanPoint[] = [[326, 790], [255, 745], [160, 672], [150, 610], [80, 605]];
const STAGE_STEPS: PlanPoint[] = [[80, 605], [80, 480], [150, 430], [250, 450], [420, 480], [MIDDLE, 560]];

describe("Turner Recital Hall", () => {
  it("opens only from the plaza door of the school, on a height of its own", () => {
    const doors = fittedInteriorDoors(PLAN)!;
    expect(doors).toHaveLength(1);
    expect(layout.exits).toHaveLength(1);
    expect(Math.hypot(layout.exits[0]!.at[0] - doors[0]![0], layout.exits[0]!.at[1] - doors[0]![1])).toBeLessThan(0.3);
    expect(INTERIOR_PLANS.filter((p) => p !== PLAN && Math.abs(p.elevation - PLAN.elevation) < 100)).toEqual([]);
  });

  it("leads from the plaza through the one rear door, down the aisle and up the steps onto the stage", () => {
    expect(ways(0, TO_REAR)).toBeCloseTo(0, 1);
    expect(ways(0, AISLE)).toBeCloseTo(LOW, 1);
    expect(ways(LOW, [...FRONT, ...STAGE_STEPS.slice(1)])).toBeCloseTo(0, 1);
    expect(ways(0, [...TO_REAR, ...AISLE, ...FRONT, ...STAGE_STEPS].filter((p, i, all) => p !== all[i - 1]))).toBeCloseTo(0, 1);
  });

  it("reaches the far aisle behind the seats and the far steps along the front", () => {
    expect(ways(0, [[333, 1440], [860, 1440], ...flip(AISLE).slice(1), ...flip(FRONT).slice(1), ...flip(STAGE_STEPS).slice(1)])).toBeCloseTo(0, 1);
    expect(ways(LOW, [[326, 790], [MIDDLE, 795], [868, 790]])).toBeCloseTo(LOW, 1);
  });

  it("slopes evenly and gently between the front and the rear", () => {
    expect(walk(0, [[326, 1440], [326, 1085]]).y).toBeCloseTo(LOW / 2, 1);
  });

  const blocked: readonly (readonly [string, number, PlanPoint, PlanPoint])[] = [
    ["the rear wall, away from the door", 0, [700, 1440], [700, 1540]], ["the wall where the second rear door was", 0, [860, 1440], [860, 1540]],
    ["the side wall", LOW, [230, 750], [20, 790]], ["the grid screen", LOW, [150, 690], [60, 690]],
    ["the pier beside the stage", 0, [260, 540], [140, 545]], ["the slanted stage wall", 0, [420, 330], [230, 330]], ["the wall under the organ", 0, [MIDDLE, 420], [MIDDLE, 225]],
    ["the wing door", 0, [120, 460], [20, 460]], ["the lobby wall", 0, [900, 1800], [900, 1560]],
  ];
  for (const [what, feet, from, to] of blocked) it(`is stopped by ${what}`, () => { expect(walk(feet, [from, to]).stuck).toBeDefined(); });

  it("has the 250 seats of the 2026 chart, each at sitting height over the slope and facing the stage", () => {
    const seats = layout.floors[0]!.seats.filter((s) => s.at[0] < -1093.5);
    expect(seats).toHaveLength(250);
    expect(seats.every((s) => Math.abs(s.height - 0.45) < 1e-6 && s.facing[0] < -0.9 && s.rise >= LOW && s.rise <= 0)).toBe(true); // -u is the stage
  });

  it("hangs a tall organ below the ceiling and clear of heads", () => {
    const pipes = PLAN.floors[0]!.tubes!.filter((t) => t.from[1] < 310 && t.endRadius === undefined);
    expect(pipes.length).toBeGreaterThan(40);
    expect(Math.max(...pipes.map((t) => t.to[2]))).toBeGreaterThan(7.5);
    const organ = PLAN.floors[0]!.prisms!.filter((p) => p.points.every(([x, y]) => Math.abs(x - MIDDLE) < 270 && y > 244 && y < 320) && p.y > 1);
    expect(Math.min(...organ.map((p) => p.y))).toBeGreaterThan(CONFIG.student.height);
    expect(Math.max(...organ.map((p) => p.y + p.h))).toBeCloseTo(8.9);
    expect(8.9).toBeLessThan(PLAN.storey - 1);
  });

  it("stays well inside the detail limits", () => {
    const triangles = [built.solid, built.detail, built.glow, built.glass, built.exteriorWindows].reduce((n, m) => n + (m?.indices.length ?? 0) / 3, 0);
    expect(triangles).toBeLessThan(120_000);
    expect(layout.floors[0]!.lights.length).toBeLessThan(32);
  });
});
