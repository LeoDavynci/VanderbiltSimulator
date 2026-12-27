// The two stairs of Sutherland House, traced from the Ready drawings in the shared frame (20 px per meter).
// Steps are 11 in deep. A run starts half a step before its first riser and ends half a step after its last (5.6 px a step).
import type { GuardFinish, PlanFixture, PlanFloor, PlanGuard, PlanPoint, PlanRect, PlanStair, StairRun } from "../interiorPlan";
import { LEVELS, RISER } from "./sutherlandFrame";

type Color = readonly [number, number, number, number];
type Lane = readonly [number, number];
type FloorId = keyof typeof LEVELS;
const STEP = 5.6;

/** Colors the plan and this file share. The metal is the dark brown guard of the sister house, and the door frames. */
export const FINISH = {
  floor: [0.42, 0.42, 0.42, 1], wall: [0.88, 0.85, 0.77, 1], door: [0.42, 0.23, 0.1, 1], stair: [0.5, 0.49, 0.47, 1], rail: [0.2, 0.17, 0.15, 1],
} as const satisfies Record<string, Color>;
const GUARD: GuardFinish = { cap: FINISH.rail, post: FINISH.rail, band: FINISH.stair };

/** The side lanes of each hall, wall first. Upper floors have an open well between them. The walls of all floors stand in one plane, that of the
 * paint on floor 1, or their edges would show as lines from the stairs. */
export const WEST = { up: [261, 239.3], back: [192, 213.5], wall: 28.4, turn: 49, top: 105 } as const;
export const EAST = { up: [260.8, 239.3], back: [191.8, 213.5], wall: 982.9, turn: 964, top: 908 } as const;
/** From floor 1 to 3 the way back up is the middle lane, so floor 2 keeps a walkway along the wall to its outside door. */
const LOW = { up: [260.8, 238.6], back: [214.3, 236.6], top: 902.5 } as const;
/** Where the short first flight from floor 1 starts, and where the long flight after it does. */
const ENTRY = LOW.top + 4 * STEP, SECOND = EAST.turn - 9 * STEP;

const edge = (x: number, [a, b]: Lane): readonly [PlanPoint, PlanPoint] => [[x, a], [x, b]];
/** A landing across a whole hall, between the wall and the flights. */
const across = (wall: number, turn: number, y0: number, y1: number, lanes: readonly [Lane, Lane]): StairRun<PlanPoint>["landing"] => ({
  outline: [[wall, y0], [turn, y0], [turn, y1], [wall, y1]],
  via: lanes.map(([a, b]): PlanPoint => [(wall + turn) / 2, (a + b) / 2]),
});

/** The openings reach just into the walls, so that no edge of a slab shows in a wall. */
export const VOID = { x: [28, 983.3], y: [191.4, 261.4] } as const;
const westVoid: PlanRect = [VOID.x[0], WEST.top, ...VOID.y];
const eastVoid = (id: FloorId): PlanRect => (id === "2" ? [LOW.top, VOID.x[1], LOW.back[0], VOID.y[1]] : [EAST.top, VOID.x[1], ...VOID.y]);
export const voids = (id: FloorId): PlanRect[] => [westVoid, eastVoid(id)];

const west = (from: string, to: string, first: number): PlanStair => ({
  // From floor 1 the outside door opens onto the landing, so only the first flight is shut off there. The slabs leave out the rest.
  from, to, shape: "turning", rect: first > 10 ? [WEST.turn, WEST.top, WEST.up[1], WEST.up[0]] : westVoid,
  runs: [
    { start: edge(WEST.turn + first * STEP, WEST.up), end: edge(WEST.turn, WEST.up), steps: first, landing: across(WEST.wall, WEST.turn, WEST.back[0], WEST.up[0], [WEST.up, WEST.back]) },
    { start: edge(WEST.turn, WEST.back), end: edge(WEST.top, WEST.back), steps: 10 },
  ],
});
const east = (from: string, to: string): PlanStair => ({
  from, to, shape: "turning", rect: eastVoid("3"),
  runs: [
    { start: edge(EAST.top, EAST.up), end: edge(EAST.turn, EAST.up), steps: 10, landing: across(EAST.wall, EAST.turn, EAST.back[0], EAST.up[0], [EAST.up, EAST.back]) },
    { start: edge(EAST.turn, EAST.back), end: edge(EAST.top, EAST.back), steps: 10 },
  ],
});
const lowLanding = across(EAST.wall, EAST.turn, LOW.back[0], LOW.up[0], [LOW.up, LOW.back]);

export const STAIRS: readonly PlanStair[] = [
  west("1", "2", 11), west("2", "3", 10), west("3", "4", 10), west("4", "5", 10),
  {
    from: "1", to: "2", shape: "turning", rect: [LOW.top, EAST.wall, LOW.up[1], LOW.up[0]],
    runs: [
      // The L shape has to start at the one corner that sees all the others.
      { start: edge(ENTRY, LOW.back), end: edge(LOW.top, LOW.back), steps: 4, landing: {
        outline: [[879, LOW.up[0]], [879, LOW.back[0]], [LOW.top, LOW.back[0]], [LOW.top, LOW.up[1]], [SECOND, LOW.up[1]], [SECOND, LOW.up[0]]], via: [[890, 225.4], [890, 249.8]],
      } },
      { start: edge(SECOND, LOW.up), end: edge(EAST.turn, LOW.up), steps: 9, landing: lowLanding },
      { start: edge(EAST.turn, LOW.back), end: edge(LOW.top, LOW.back), steps: 11 },
    ],
  },
  {
    from: "2", to: "3", shape: "turning", rect: [EAST.top, VOID.x[1], LOW.back[0], VOID.y[1]],
    runs: [
      { start: edge(LOW.top, LOW.up), end: edge(EAST.turn, LOW.up), steps: 11, landing: lowLanding },
      { start: edge(EAST.turn, LOW.back), end: edge(EAST.top, LOW.back), steps: 10 },
    ],
  },
  east("3", "4"), east("4", "5"),
];

const guard = (...points: PlanPoint[]): PlanGuard => ({ ...GUARD, points, y: 0 });
/** Rails along the openings of a floor, but for where a flight starts or arrives. On floor 5 they also shut the way on to the roof. */
export const stairGuards = (id: FloorId): PlanGuard[] => [
  guard([WEST.top, WEST.back[1]], [WEST.top, id === "5" ? WEST.up[0] : WEST.up[1]]),
  ...(id === "2" ? [guard([LOW.top, LOW.back[0]], [EAST.wall, LOW.back[0]]), guard([LOW.top, LOW.back[1]], [LOW.top, LOW.up[1]])]
    : id === "3" ? [guard([EAST.top, EAST.back[0]], [EAST.top, LOW.back[0]]), guard([EAST.top, LOW.back[1]], [EAST.top, EAST.up[1]])]
    : [guard([EAST.top, EAST.back[1]], [EAST.top, id === "5" ? EAST.up[0] : EAST.up[1]])]),
];

/** Floor in front of the first riser of a flight that starts over an opening. */
export const stairFeet = (id: FloorId): PlanFixture[] => (id === "5" ? [] : ([[WEST.top - STEP / 2, WEST.top], id === "2" ? [LOW.top, LOW.top + STEP / 2] : [EAST.top, EAST.top + STEP / 2]] as const)
  .map(([a, b]) => ({ rect: [a, b, id === "2" && a > WEST.top ? LOW.up[1] : EAST.up[1], VOID.y[1]], y: -0.15, h: 0.15, color: FINISH.stair })));

/** Fills the joint between two storeys, flush with both. Walls stop 5 mm under the floor above, which shows round the openings. */
const joint = (rect: PlanRect): PlanFixture => ({ rect, y: -0.007, h: 0.009, color: FINISH.wall });
export const wallJoints = (id: FloorId): PlanFixture[] => {
  const [x0, , y0] = eastVoid(id), low = y0 > VOID.y[0];
  return [
    joint([26, WEST.wall, 190, 263]), joint([26, WEST.top, 190, WEST.back[0]]), joint([26, WEST.top, WEST.up[0], 263]),
    joint([EAST.wall, 985, low ? y0 : 190, 263]), joint([x0, 985, EAST.up[0], 263]), ...(low ? [] : [joint([x0, 985, 190, EAST.back[0]])]),
  ];
};
/** Fascia of the landings half a storey above a floor, where they face the well. */
export const landingFascia = (id: FloorId): PlanFixture[] => {
  if (id === "5") return [];
  const fascia = (x: number, y0: number, y1: number, y: number): PlanFixture => ({ rect: [x - 0.3, x + 0.3, y0, y1], y: y - 0.3, h: 0.29, color: FINISH.stair });
  return [fascia(WEST.turn, WEST.back[1], WEST.up[1], 10 * RISER), ...(id === "2" ? [] : [fascia(EAST.turn, EAST.back[1], EAST.up[1], 10 * RISER)])];
};

const STEEL: Color = [0.6, 0.62, 0.64, 1], PLATE: Color = [0.08, 0.09, 0.11, 1], RAISED: Color = [0.72, 0.74, 0.76, 1];
/** Strokes of the floor numbers: [left, right, bottom, top] on a figure 1 wide and 2 high. */
const STROKES = { a: [0, 1, 1.75, 2], b: [0.75, 1, 1, 2], c: [0.75, 1, 0, 1], d: [0, 1, 0, 0.25], e: [0, 0.25, 0, 1], f: [0, 0.25, 1, 2], g: [0, 1, 0.88, 1.12] } as const;
const FIGURES: Record<FloorId, string> = { "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd" };
/** Stainless steel over the wooden frame that every elevator has, wide enough on one side for a plate with the floor number. */
export const elevatorTrim = (id: FloorId): PlanFixture[] => {
  const steel = (x0: number, x1: number, y0: number, y1: number, y: number, h: number, color = STEEL): PlanFixture => ({ rect: [x0, x1, y0, y1], y, h, color });
  return [
    steel(570.5, 572.5, 86, 93.5, 0, 2.4), steel(570.5, 572.5, 114.5, 117.8, 0, 2.4), steel(570.5, 572.5, 86, 117.8, 2.39, 0.15), steel(571, 571.4, 118.8, 121.6, 1.04, 0.24),
    steel(570.3, 570.6, 87.6, 91.6, 1.4, 0.2, PLATE),
    ...[...FIGURES[id]].map((k) => { const [a, b, c, d] = STROKES[k as keyof typeof STROKES]; return steel(570.15, 570.4, 88.9 + a * 1.3, 88.9 + b * 1.3, 1.435 + c * 0.065, (d - c) * 0.065, RAISED); }),
  ];
};

/** Height of the landing the west outside door opens onto, above floor 1. */
export const WEST_DOOR_RISE = 11 * RISER;
/** Thickness of the upper, grey half of a landing. */
const LANDING_EDGE = 0.075;
const LOW_RISER = LEVELS["2"] / 24;

/** Boxes that shut the space under a flight, one below each step and up to its underside. */
function shutUnder(x0: number, way: 1 | -1, steps: number, base: number, riser: number, y0: number, y1: number, color: Color = FINISH.wall): PlanFixture[] {
  return Array.from({ length: steps + 1 }, (_, i): PlanFixture => {
    const a = x0 + way * Math.max(0, i - 0.5) * STEP, b = x0 + way * Math.min(steps, i + 0.5) * STEP;
    // A little into the next box, or light shows between them.
    return { rect: [Math.min(a, b), Math.max(a, b) + (i < steps ? 0.4 : 0), y0, y1], y: 0, h: base + (i - 1.15) * riser, color, surface: "solid" };
  });
}

/** What the stairs and the elevator need on floor 1. */
export const FLOOR1_STAIRS = {
  openAbove: voids("2"),
  fixtures: [
    // West: under the second flight, the closet at its top end, and the door leaf on the landing.
    ...shutUnder(WEST.turn, 1, 10, WEST_DOOR_RISE, RISER, 212.7, 213.3),
    { rect: [WEST.top, WEST.top + 1.6, 191.7, WEST.back[1]], y: 0, h: 3.47, color: FINISH.wall, surface: "solid" },
    { rect: [WEST.wall, 29.6, 214.4, 238.3], y: WEST_DOOR_RISE, h: 2.2, color: FINISH.rail }, { rect: [WEST.wall, 30, 216.2, 236.5], y: WEST_DOOR_RISE, h: 2.1, color: FINISH.door },
    { rect: [30, 31, 219, 234], y: WEST_DOOR_RISE + 1, h: 0.05, color: FINISH.stair },
    // East: the side of the low landing and of the short flight up to it, one face down to the floor.
    { rect: [878.8, LOW.top + 0.6, 213.9, 215.5], y: 0, h: 4 * LOW_RISER - 0.005, color: FINISH.stair, surface: "solid" },
    ...[1, 2, 3].map((i): PlanFixture => ({ rect: [LOW.top + 0.5, LOW.top + (i - 0.5) * STEP, 213.9, 214.4], y: 0, h: (4 - i) * LOW_RISER - 0.02, color: FINISH.stair })),
    // East: under the top flight, where the drawing cuts it, and under the landing.
    ...shutUnder(EAST.turn, -1, 3, 13 * LOW_RISER, LOW_RISER, 214.5, 236.4),
    { rect: [EAST.turn, EAST.wall, 214.5, 238.6], y: 0, h: 12 * LOW_RISER, color: FINISH.wall, surface: "solid" },
    ...elevatorTrim("1"),
  ],
  // Under the west landing it is too low to stand. A tier collides without counting for the route checks, which reach the door above on this floor's grid.
  prisms: [{ points: [[48.2, 191.7], [49.3, 191.7], [49.3, 239.5], [48.2, 239.5]], y: 0, h: WEST_DOOR_RISE - LANDING_EDGE, color: FINISH.wall, solid: true, tier: true }],
} as const satisfies Partial<PlanFloor>;
