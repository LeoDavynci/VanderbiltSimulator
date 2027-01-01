// Ways through Martha Rivers Ingram Hall, walked with the player's body: the shared checks see its rake and stage as flat floor.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Scene, NullEngine } from "@babylonjs/core";
import { gridPoint } from "../../shared/grid";
import { fittedInteriorDoors } from "../../shared/interiorExterior";
import { layoutInterior, toUw, type InteriorPlan, type PlanPoint } from "../../shared/interiorPlan";
import { INGRAM_HALL_INTERIOR as PLAN } from "../../shared/interiors/ingramHall";
import { buildPlanInterior, PLAN_DIMS } from "../../src/world/planInterior";
import { addSolid, bodyWalker } from "../support/walk";

const MIDDLE = 649.5, STAGE = 0.9, BACK_ROW = 3.83;
const built = buildPlanInterior(PLAN), layout = layoutInterior(PLAN, PLAN_DIMS);
const engine = new NullEngine(), scene = new Scene(engine);
let walk: ReturnType<typeof bodyWalker>;
beforeAll(() => {
  for (const data of [built.walk, built.ceilings, built.guardExtensions, built.exteriorWindows, built.tintedWindows, built.solid, built.glass]) addSolid(scene, data);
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

/** From just inside a front double door to the middle of row D, along the front of its seats. */
const INSIDE: PlanPoint[] = [[100, 455], [150, 455], [153, 400], [185, 358]];
const ROW_D: PlanPoint[] = [...INSIDE, [212, 325], [245, 327], [300, 348], [380, 392], [470, 428], [560, 450], [MIDDLE, 456]];
const EAST: PlanPoint[] = [[-190, 798], [0, 760], [20, 455]];
const PLAZA: PlanPoint[] = [[1920, 1194], [1290, 760], [1280, 455]];

describe("Martha Rivers Ingram Hall", () => {
  it("has an exit at each of the two fitted lobby doors", () => {
    expect(fittedInteriorDoors(PLAN)).toHaveLength(2);
    expect(layout.exits).toHaveLength(2);
    for (const [u, w] of fittedInteriorDoors(PLAN)!) expect(Math.min(...layout.exits.map((e) => Math.hypot(e.at[0] - u, e.at[1] - w)))).toBeLessThan(0.3);
  });

  it("joins the two lobbies round the back of the hall", () => {
    expect(ways(0, [[-190, 798], [-60, 1322], [1300, 1322], [1920, 1194]])).toBeCloseTo(0, 1);
  });

  it("leads from both lobby doors to row D", () => {
    expect(ways(0, [...EAST, ...ROW_D])).toBeCloseTo(0, 1);
    expect(ways(0, [...PLAZA, ...flip(ROW_D)])).toBeCloseTo(0, 1);
  });

  for (const [side, turn] of [["east", (r: readonly PlanPoint[]) => r], ["plaza", flip]] as const) {
    it(`climbs the ${side} aisle to row S and passes along it behind the sound desk`, () => {
      expect(ways(0.15, turn([[150, 455], [146, 560], [146, 1060], [220, 1120], [420, 1172], [MIDDLE, 1180]]))).toBeCloseTo(BACK_ROW, 1);
    });

    it(`climbs from the floor to the stage and the pit cover on the ${side} side`, () => {
      expect(ways(0.15, turn([[150, 455], [153, 400], [185, 358], [222, 315], [225, 225], [300, 215], [420, 200], [MIDDLE, 0], [MIDDLE, 380]]))).toBeCloseTo(STAGE, 1);
    });

    it(`reaches rows G, K and Q from the ${side} aisle`, () => {
      expect(ways(0.15, turn([[215, 480], [290, 485]]))).toBeCloseTo(0.28, 1);
      expect(ways(1.16, turn([[146, 590], [215, 615], [300, 657]]))).toBeCloseTo(1.16, 1);
      expect(ways(3.21, turn([[146, 910], [215, 925], [300, 952]]))).toBeCloseTo(3.21, 1);
    });

    it(`keeps the ${side} upper doors shut`, () => {
      for (const [y, floor] of [[646, 1.48], [805, 2.49], [972, 3.53], [1121, BACK_ROW]] as const) {
        expect(walk(floor, turn([[150, y], [60, y]])).stuck, `door at ${y}`).toBeDefined();
      }
    });
  }

  it("cannot be climbed over the edge of the stage", () => {
    for (const x of [450, MIDDLE, 850]) {
      const end = walk(0, [[x, 455 - Math.abs(x - MIDDLE) / 6], [x, 300]]);
      expect(end.stuck, `at ${x}`).toBeDefined();
      expect(end.y).toBeLessThan(0.3);
    }
  });

  it("has the seats of the 2026 chart, each at sitting height over its own row and facing the stage", () => {
    const seats = layout.floors[0]!.seats.filter((s) => PLAN.floors[0]!.furniture!.some((f) => f.kind === "theaterSeat" && Math.hypot(...toUw(PLAN.frame, f.at).map((v, i) => v - s.at[i]!)) < 0.2));
    expect(seats).toHaveLength(540);
    expect(seats.every((s) => Math.abs(s.height - 0.45) < 1e-6 && s.facing[0] < 0)).toBe(true); // -u is the stage
    expect(new Set(seats.map((s) => s.rise)).size).toBe(15);
  });
});

describe("theaterSeat on a tier", () => {
  const plan = (rise?: number): InteriorPlan => ({
    slug: "seatTest", buildingId: "test/seat", grid: 0, elevation: 0, storey: 5, frame: { px: [0, 0], uw: [0, 0], pxPerM: 10, top: "+u" },
    floors: [{ id: "1", y: 0, slabs: [[0, 50, 0, 50]], walls: [], furniture: [{ kind: "theaterSeat", at: [25, 25], turn: 30, rise }] }],
  });
  const heights = (rise?: number): number[] => { const { positions } = buildPlanInterior(plan(rise)).detail; return positions.filter((_, i) => i % 3 === 1); };

  it("draws the chair and puts whoever sits in it `rise` meters up, for at most 100 triangles", () => {
    expect(Math.min(...heights())).toBeCloseTo(0);
    expect(Math.min(...heights(1.8))).toBeCloseTo(1.8);
    expect(Math.max(...heights(1.8)) - Math.max(...heights())).toBeCloseTo(1.8);
    const [low] = buildPlanInterior(plan()).seats!, [high] = buildPlanInterior(plan(1.8)).seats!;
    expect([low!.y, low!.height]).toEqual([0, expect.closeTo(0.45)]);
    expect([high!.y, high!.height]).toEqual([1.8, expect.closeTo(0.45)]);
    expect(buildPlanInterior(plan(1.8)).detail.indices.length / 3).toBeLessThanOrEqual(100);
  });
});
