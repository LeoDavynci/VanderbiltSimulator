import type { InteriorPlan, PlanFixture, PlanPoint, PlanRect } from "../interiorPlan";
import { EBI_RESIDENCE } from "./ebi";

// Ready 1139, "shared living room": 940 sq ft between the two courtyards, with a vault at each end. Meters from its north-west
// corner, across to the east bay and down to the south vault. Walls and doors are traced, the furniture is estimated.
const EAST = 10.7, SOUTH = 8.27;
const walnut = [0.32, 0.16, 0.09, 1] as const, leather = [0.55, 0.37, 0.26, 1] as const, felt = [0.08, 0.37, 0.29, 1] as const;
const cream = [0.97, 0.92, 0.77, 1] as const, ink = [0.08, 0.08, 0.1, 1] as const, red = [0.7, 0.14, 0.11, 1] as const, gold = [0.95, 0.68, 0.12, 1] as const;

/** A nine foot table, long side across the plan, with its lamp, a rack of balls and two cues. */
function poolTable([x, y]: PlanPoint): PlanFixture[] {
  const at = (long: number, deep: number, dx = 0, dy = 0): PlanRect => [x + dx - long / 2, x + dx + long / 2, y + dy - deep / 2, y + dy + deep / 2];
  const detail = (rect: PlanRect, z: number, h: number, color: PlanFixture["color"]): PlanFixture => ({ rect, y: z, h, color, surface: "detail" });
  const corners = [-1, 1].flatMap((i) => [-1, 1].map((k) => [i, k] as const));
  // Five rows of the triangle, its point toward the cue ball.
  const rack = [0, 1, 2, 3, 4].flatMap((row) => Array.from({ length: row + 1 }, (_, k) => [0.62 + row * 0.056, (k - row / 2) * 0.064] as const));
  return [
    ...corners.map(([i, k]): PlanFixture => ({ rect: at(0.18, 0.18, i * 1.15, k * 0.52), y: 0, h: 0.6, color: walnut, surface: "solid" })),
    { rect: at(2.84, 1.57), y: 0.6, h: 0.2, color: walnut, surface: "solid" },
    detail(at(2.54, 1.27), 0.8, 0.008, felt),
    ...[-1, 1].flatMap((i) => [detail(at(2.84, 0.13, 0, i * 0.72), 0.8, 0.045, walnut), detail(at(0.13, 1.31, i * 1.355), 0.8, 0.045, walnut)]),
    ...[-1, 0, 1].flatMap((i) => [-1, 1].map((k) => detail(at(0.12, 0.12, i * 1.25, k * 0.62), 0.801, 0.046, ink))),
    ...[[-0.65, 0.05] as const, ...rack].map(([dx, dy], i) => detail(at(0.05, 0.05, dx, dy), 0.808, 0.05, i ? [red, gold, ink, felt, walnut][i % 5]! : cream)),
    detail(at(1.45, 0.02, -0.5, 0.71), 0.846, 0.02, gold),
    detail(at(1.5, 0.36), 2.02, 0.14, felt),
    { rect: at(1.44, 0.3), y: 2, h: 0.02, color: cream, surface: "glow" },
    ...[-0.6, 0.6].map((dx) => detail(at(0.02, 0.02, dx), 2.16, 1.04, ink)),
  ];
}
/** Cues standing in a rack against the wall at x, reaching into the room. */
const cueRack = (x: number, y: number): PlanFixture[] => [
  ...[0.6, 1.35].map((h): PlanFixture => ({ rect: [x, x + 0.09, y - 0.35, y + 0.35], y: h, h: 0.07, color: walnut, surface: "detail" })),
  ...[-0.25, -0.12, 0, 0.12, 0.25].map((d): PlanFixture => ({ rect: [x + 0.03, x + 0.06, y + d - 0.012, y + d + 0.012], y: 0.4, h: 1.45, color: d ? gold : cream, surface: "detail" })),
];
const windows = [[0.65, 1.55], [2.8, 3.7], [7.2, 8.05], [9.2, 10.15]].map(([a, b]) => ({ kind: "window" as const, a: a!, b: b! }));
const DIVIDER = 4.3;

export const EBI_GAME: InteriorPlan = {
  ...EBI_RESIDENCE, slug: "ebiGame", entranceNames: ["EBI game room"], elevation: 2150,
  frame: { ...EBI_RESIDENCE.frame, uw: [-28.5, -89.6] }, stairs: [], elevators: [],
  floors: [{
    id: "1", y: 0, slabs: [[0, EAST, 0, SOUTH], [EAST, 11.3, 1.9, 6.3], [11.3, 11.95, 1.9, 6.3]],
    walls: [
      { dir: "y", at: 0, from: 0, to: SOUTH, t: 0.18, openings: [{ kind: "exit", a: 3.63, b: 4.58, glazed: true, name: "Main courtyard" }] },
      { dir: "x", at: 0, from: 0, to: EAST, t: 0.18, openings: [...windows, { kind: "exit", a: 4.8, b: 5.8, glazed: true, name: "North vault" }] },
      { dir: "x", at: SOUTH, from: 0, to: EAST, t: 0.18, openings: [...windows, { kind: "exit", a: 4.8, b: 5.8, glazed: true, name: "South vault" }] },
      { dir: "y", at: EAST, from: 0, to: SOUTH, t: 0.18, openings: [{ kind: "door", a: 1.9, b: 6.3, head: 2.8 }] },
      { dir: "y", at: DIVIDER, from: 0, to: SOUTH, t: 0.3, openings: [{ kind: "door", a: 2.1, b: 6.2, head: 2.8 }] },
    ],
    paths: [{ points: [[EAST, 1.9], [11.3, 1.9], [11.95, 2.6], [11.95, 5.6], [11.3, 6.3], [EAST, 6.3]], t: 0.18, openings: [{ kind: "window", a: 1.8, b: 2.7 }, { kind: "window", a: 2.85, b: 3.75 }, { kind: "window", a: 3.9, b: 4.3 }] }],
    rooms: [{ name: "1139 game room", at: [5.3, 4.1] }, { name: "Parlor", at: [1, 4.1] }, { name: "Bay", at: [11, 4.1] }],
    lights: [[2.1, 2], [2.1, 6.2], [5.6, 4.1], [8.1, 1.5], [8.1, 6.8], [10.6, 4.1]],
    fixtures: [
      ...poolTable([8.1, 4.1]), ...cueRack(DIVIDER + 0.15, 7.2),
      // The two posts between the alcoves.
      ...[1.75, 6.5].map((y): PlanFixture => ({ rect: [6.4, 6.6, y - 0.1, y + 0.1], y: 0, h: 3.2, color: walnut, surface: "solid" })),
      // Television on the divider, over a low cabinet.
      { rect: [DIVIDER - 0.21, DIVIDER - 0.15, 6.45, 8.05], y: 1.05, h: 0.92, color: ink, surface: "detail" },
    ],
    furniture: [
      { kind: "sofa", at: [1.55, 7.25], turn: 90, color: leather, size: [1.7] },
      { kind: "coffeeTable", at: [2.75, 7.25], turn: 90, color: walnut },
      { kind: "roundTable", at: [2.1, 1.5], count: 4, color: walnut },
      { kind: "bookcase", at: [3.95, 1.05], turn: -90, size: [1.7, 0.35, 1.8] },
      { kind: "armchair", at: [7.55, 0.65], turn: 180, color: leather }, { kind: "armchair", at: [9.7, 0.65], turn: 180, color: leather },
      { kind: "roundTable", at: [8.62, 0.65], size: [0.6, 0.6, 0.5], color: walnut },
      { kind: "armchair", at: [7.55, 7.6], turn: 0, color: leather }, { kind: "armchair", at: [9.7, 7.6], turn: 0, color: leather },
      { kind: "roundTable", at: [8.62, 7.6], size: [0.6, 0.6, 0.5], color: walnut },
    ],
    finish: { ...EBI_RESIDENCE.floors[0]!.finish, floor: { kind: "wood", color: [0.49, 0.29, 0.19, 1] }, ceiling: { kind: "plain", height: 3.2 } },
  }],
};
