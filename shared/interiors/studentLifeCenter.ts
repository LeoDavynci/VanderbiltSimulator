// Student Life Center: Commodore Ballroom, the glass gallery, the hall south of the ballroom and the lobby.
// The ballroom is measured from its Matterport scan and has that newer look. The stage and the rows of chairs follow the older
// virtual tour. The gallery, hall and lobby have no drawing or photo: they are inferred from the outside walls and doors.
// Written in the meters of the exterior's own grid: u runs right on the plan and w runs down.
import type { InteriorPlan, PlanBackdrop, PlanBeam, PlanFixture, PlanFloor, PlanOpening, PlanPathWall, PlanPoint, PlanPrism, PlanRect, PlanTube, PlanWall } from "../interiorPlan";
import { VEE_ASPECT, VEE_OUTLINE } from "../veeMark";

type Color = PlanFixture["color"];

const PX = 50, U0 = -475.5, W0 = 211.8;
const px = (m: number): number => Math.round(m * PX * 1000) / 1000;
const x = (u: number): number => px(u - U0), y = (w: number): number => px(w - W0);
const at = (u: number, w: number): PlanPoint => [x(u), y(w)];
const rect = (u0: number, u1: number, w0: number, w1: number): PlanRect => [x(u0), x(u1), y(w0), y(w1)];
const steps = (n: number, first: number, by: number): number[] => Array.from({ length: n }, (_, i) => first + i * by);

const OFF_WHITE: Color = [0.88, 0.86, 0.82, 1], PANEL: Color = [0.56, 0.57, 0.57, 1], SEAM: Color = [0.3, 0.3, 0.31, 1], STONE: Color = [0.72, 0.65, 0.56, 1];
const MAPLE: Color = [0.76, 0.55, 0.28, 1], BLACK: Color = [0.03, 0.03, 0.035, 1], CHARCOAL: Color = [0.13, 0.13, 0.14, 1], DECK: Color = [0.36, 0.36, 0.37, 1];
const SCREEN: Color = [0.86, 0.86, 0.85, 1], CHERRY: Color = [0.36, 0.13, 0.07, 1], GOLD: Color = [0.78, 0.66, 0.36, 1], TAN: Color = [0.62, 0.45, 0.24, 1];
const CLOTH: Color = [0.2, 0.22, 0.26, 1], DAY: Color = [0.72, 0.88, 1.1, 1];

// Room faces.
const WEST = -475.5, EAST = -437.2, SOUTH = 233.6; // ballroom
const BLOCK = { u: [-463, -445.1], w: 215 }, RECESS = { u: [-459.4, -448.7], w: 214.05 }; // the grey block and the stage recess in it
const GALLERY_E = -431.1, HALL_N = 234.8, HALL_S = 239.5;
const LOBBY = { w: -474.5, e: -451, s: 255.6 };
const TOP = 7.14, LOW = 3.2, GALLERY_TOP = 6.2, GLASS = 5.4; // ceilings, and the head of the tall west windows
const MIDDLE = -454; // of the stage, the chairs and the center aisle

const EAST_DOORS = [215.6, 220.8, 225.9, 231.1], ALCOVES = [-461.8, -457.9, -450.2, -446.3];
const GALLERY_EXITS = [["gallery-0", 218.5], ["gallery", 224.5], ["gallery-2", 230.5]] as const;

/** An opening by its middle and width, in meters along the wall. */
const gap = (kind: PlanOpening["kind"], along: typeof x, middle: number, width: number, rest: Partial<PlanOpening> = {}): PlanOpening =>
  ({ kind, a: along(middle - width / 2), b: along(middle + width / 2), ...rest });
const across = (w: number, u0: number, u1: number, t: number, openings: PlanOpening[] = [], height?: number): PlanWall => ({ dir: "x", at: y(w), from: x(u0), to: x(u1), t: px(t), openings, height });
const down = (u: number, w0: number, w1: number, t: number, openings: PlanOpening[] = [], height?: number): PlanWall => ({ dir: "y", at: x(u), from: y(w0), to: y(w1), t: px(t), openings, height });
const box = (u0: number, u1: number, w0: number, w1: number, low: number, high: number, color: Color, surface?: PlanFixture["surface"]): PlanFixture => ({ rect: rect(u0, u1, w0, w1), y: low, h: high - low, color, surface });

const NORTH_LINE = W0 - 0.15, BALLROOM_E = EAST + 0.15, ALCOVE_BACK = HALL_N - 0.2, GALLERY_LINE = GALLERY_E + 0.1, HALL_LINE = HALL_S + 0.1, LOBBY_W = LOBBY.w - 0.15, LOBBY_E = LOBBY.e + 0.1, LOBBY_S = LOBBY.s + 0.15;
const walls: PlanWall[] = [
  // North wall, with the doors to the service wing and to catering.
  across(NORTH_LINE, WEST - 0.1, BLOCK.u[0]! + 0.1, 0.3, [gap("shut", x, -469.6, 2)]),
  across(NORTH_LINE, BLOCK.u[1]! - 0.1, GALLERY_LINE, 0.3, [gap("shut", x, -442.5, 1.9)]),
  // The block round the stage recess.
  down(BLOCK.u[0]! + 0.1, NORTH_LINE, BLOCK.w - 0.1, 0.2), across(BLOCK.w - 0.1, BLOCK.u[0]! + 0.1, RECESS.u[0]! - 0.1, 0.2), down(RECESS.u[0]! - 0.1, RECESS.w - 0.1, BLOCK.w - 0.1, 0.2),
  across(RECESS.w - 0.1, RECESS.u[0]! - 0.1, RECESS.u[1]! + 0.1, 0.2),
  down(RECESS.u[1]! + 0.1, RECESS.w - 0.1, BLOCK.w - 0.1, 0.2), across(BLOCK.w - 0.1, RECESS.u[1]! + 0.1, BLOCK.u[1]! - 0.1, 0.2), down(BLOCK.u[1]! - 0.1, NORTH_LINE, BLOCK.w - 0.1, 0.2),
  // East and south sides of the ballroom. The south one is two walls deep: alcoves, then the doors at their back.
  down(BALLROOM_E, NORTH_LINE, ALCOVE_BACK, 0.3, EAST_DOORS.map((w) => gap("door", y, w, 2.4, { hinge: "both", into: "right", head: 2.45 }))),
  across(SOUTH + 0.4, -473.4, EAST, 0.8, ALCOVES.map((u) => gap("door", x, u, 2.5, { head: 3.3 }))),
  across(ALCOVE_BACK, LOBBY_W, BALLROOM_E, 0.4, ALCOVES.map((u) => gap("door", x, u, 2.1, { hinge: "both", into: "bottom" }))),
  // Gallery glass, floor to ceiling, with the three doors to the court terrace.
  down(GALLERY_LINE, NORTH_LINE, HALL_LINE, 0.2, [
    ...GALLERY_EXITS.map(([name, w]) => gap("exit", y, w, 2, { name, out: "right", glazed: true })),
    ...[[212.2, 217.5], [219.5, 223.5], [225.5, 229.5], [231.5, 239.2]].map(([a, b]) => gap("fullGlass", y, (a! + b!) / 2, b! - a!)),
  ], GALLERY_TOP + 0.05),
  // Hall and lobby. The rooms behind the shut doors are not modeled.
  across(HALL_LINE, LOBBY_E, GALLERY_LINE, 0.2, [gap("shut", x, -447.5, 1.9), gap("shut", x, -441.5, 1), gap("shut", x, -435, 1.9)]),
  down(LOBBY_E, HALL_LINE, LOBBY_S, 0.2, [gap("shut", y, 242.6, 1), gap("shut", y, 247.2, 1.9), gap("shut", y, 252, 1)]),
  down(LOBBY_W, ALCOVE_BACK, LOBBY_S, 0.3, [
    gap("fullGlass", y, 238, 0.7), gap("fullGlass", y, 239.7, 0.7), gap("fullGlass", y, 241.4, 0.7), gap("fullGlass", y, 247.7, 2.6),
    gap("exit", y, 251, 2.6, { name: "main", out: "left", glazed: true }), gap("fullGlass", y, 253.9, 2.4),
  ], LOW + 0.05),
  across(LOBBY_S, LOBBY_W, LOBBY_E, 0.3, [
    ...[-472.6, ...steps(4, -469.175, 3.65)].map((u) => gap("fullGlass", x, u, 2.2)), gap("exit", x, -454.575, 2.2, { name: "colonnade", out: "bottom", glazed: true }),
  ], LOW + 0.05),
];

// West side of the ballroom: a flat bay, then four teeth. The long face of a tooth is glass with a stone end, the short one a stone fin.
const TEETH = [[218.8, 221.1], [222.4, 224.6], [226, 228.2], [229.6, 231.8]] as const, INNER = -473.7;
const outline: [number, number][] = [[WEST, NORTH_LINE], [WEST, 217.5], ...TEETH.flatMap(([a, b]): [number, number][] => [[INNER, a], [WEST, b]]), [-473.3, SOUTH + 0.1]];
const lengths = outline.slice(1).map(([u, w], i) => Math.hypot(u - outline[i]![0], w - outline[i]![1]));
const reach = lengths.map((_, i) => lengths.slice(0, i).reduce((sum, l) => sum + l, 0));
const pane = (a: number, b: number): PlanOpening => ({ kind: "fullGlass", a: px(a), b: px(b) });
const sawtooth: PlanPathWall = {
  points: outline.map(([u, w]) => at(u, w)), t: px(0.2), height: GLASS,
  openings: [pane(3, 5.6), ...TEETH.map((_, i) => pane(reach[2 + 2 * i]! + 0.6, reach[3 + 2 * i]! - 0.15))],
};
const bars: PlanBeam[] = TEETH.map(([a, b]) => ({ from: [...at(INNER, a), 2.7], to: [...at(WEST, b), 2.7], size: [0.12, 0.07], color: CHARCOAL }));

const STAGE = { u: [MIDDLE - 3.65, MIDDLE + 3.65], w: [214.4, 218.1], top: 0.55 } as const, STEP = { w: [215.3, 216.5], tread: 0.3 };
const LECTERN = { u: MIDDLE, w: 217.3, top: STAGE.top + 1.15 };

/** The Vanderbilt V on a face that looks down the plan, cut into thin rows. */
function vee(u: number, w: number, bottom: number, height: number, color: Color): PlanFixture[] {
  const rows = 28, width = height * VEE_ASPECT, row = height / rows;
  return Array.from({ length: rows }, (_, i) => {
    const level = (i + 0.5) / rows;
    const cuts = VEE_OUTLINE.flatMap(([x0, y0], k): number[] => {
      const [x1, y1] = VEE_OUTLINE[(k + 1) % VEE_OUTLINE.length]!;
      return (y0 > level) === (y1 > level) ? [] : [x0 + (x1 - x0) * (level - y0) / (y1 - y0)];
    }).sort((a, b) => a - b);
    return cuts.flatMap((from, k) => (k % 2 ? [] : [box(u + (from - 0.5) * width, u + (cuts[k + 1]! - 0.5) * width, w, w + 0.012, bottom + height - (i + 1) * row, bottom + height - i * row, color)]));
  }).flat();
}

/** A blank projection screen hung from the ceiling, seen from below on the plan. */
const screen = (u: number, w: number, width: number, bottom: number, top: number): PlanFixture[] => [
  box(u - width / 2 - 0.06, u + width / 2 + 0.06, w - 0.05, w, bottom - 0.06, top + 0.55, BLACK), box(u - width / 2, u + width / 2, w, w + 0.02, bottom, top, SCREEN),
  box(u - width / 2 - 0.12, u + width / 2 + 0.12, w - 0.12, w + 0.06, top + 0.55, top + 0.72, OFF_WHITE),
];
const SIDE_SCREENS = [-466.1, -442.4], SCREEN_W = 213.7;

const HIGH_WINDOWS = [-470.5, -466, -438.6], BEAMS = steps(6, MIDDLE - 5 * 2.745, 5.49), LIGHT_BARS = [-468.5, -461, MIDDLE, -447, -441.5].flatMap((u) => [219.6, 226.8].map((w) => [u, w] as const));
const STONE_ROWS = 11, STONE_H = 0.4;

const fixtures: PlanFixture[] = [
  // Solid header over the tall windows.
  box(WEST - 0.25, -473.5, 217.4, SOUTH + 0.1, GLASS, TOP + 0.05, OFF_WHITE), box(WEST - 0.25, WEST + 0.12, NORTH_LINE, 217.4, GLASS, TOP + 0.05, OFF_WHITE),
  // Small high windows.
  ...HIGH_WINDOWS.flatMap((u) => [box(u - 1, u + 1, W0, W0 + 0.05, 5.25, 6.35, CHARCOAL), box(u - 0.94, u + 0.94, W0, W0 + 0.07, 5.31, 6.29, DAY, "exteriorWindow")]),
  // Seams between the panels of the grey block.
  ...([[BLOCK.u[0]!, 1], [BLOCK.u[1]!, -1]] as const).flatMap(([u, s]) => {
    const seam = (a: number, b: number, low: number, high: number): PlanFixture => box(Math.min(u + s * a, u + s * b), Math.max(u + s * a, u + s * b), BLOCK.w, BLOCK.w + 0.04, low, high, SEAM);
    return [seam(2.2, 2.225, 0.15, TOP), seam(3.1, 3.125, 0.15, TOP), seam(0, 2.2, 3, 3.025), seam(0, 2.2, 3.65, 3.675)];
  }),
  // Stage: skirt, deck, and steps at both ends.
  box(STAGE.u[0], STAGE.u[1], ...STAGE.w, 0, STAGE.top - 0.06, BLACK, "platform"), box(STAGE.u[0] - 0.02, STAGE.u[1] + 0.02, STAGE.w[0], STAGE.w[1] + 0.02, STAGE.top - 0.06, STAGE.top, DECK, "platform"),
  ...[1, 2].flatMap((n) => {
    const out = (3 - n) * STEP.tread, high = STAGE.top * n / 3;
    return [box(STAGE.u[0] - out, STAGE.u[0] - out + STEP.tread, STEP.w[0]!, STEP.w[1]!, 0, high, CHARCOAL, "platform"), box(STAGE.u[1] + out - STEP.tread, STAGE.u[1] + out, STEP.w[0]!, STEP.w[1]!, 0, high, CHARCOAL, "platform")];
  }),
  // Curtain in folds, below the black header.
  ...steps(42, RECESS.u[0]!, (RECESS.u[1]! - RECESS.u[0]!) / 42).map((u, i) => box(u, u + (RECESS.u[1]! - RECESS.u[0]!) / 42, RECESS.w, RECESS.w + (i % 2 ? 0.3 : 0.2), 0, 6.4, i % 2 ? BLACK : [0.045, 0.045, 0.055, 1])),
  ...screen(MIDDLE - 0.3, 214.95, 5.2, 3.4, 6), ...SIDE_SCREENS.flatMap((u) => screen(u, SCREEN_W, 5.2, 3.3, 5.9)),
  // Lectern.
  box(LECTERN.u - 0.33, LECTERN.u + 0.33, LECTERN.w - 0.27, LECTERN.w + 0.27, STAGE.top, STAGE.top + 0.1, CHERRY), box(LECTERN.u - 0.3, LECTERN.u + 0.3, LECTERN.w - 0.24, LECTERN.w + 0.24, STAGE.top, LECTERN.top, CHERRY, "solid"),
  box(LECTERN.u - 0.35, LECTERN.u + 0.35, LECTERN.w - 0.28, LECTERN.w + 0.28, LECTERN.top, LECTERN.top + 0.04, CHERRY),
  box(LECTERN.u - 0.22, LECTERN.u + 0.22, LECTERN.w + 0.24, LECTERN.w + 0.255, LECTERN.top - 0.6, LECTERN.top - 0.16, BLACK), ...vee(LECTERN.u, LECTERN.w + 0.255, LECTERN.top - 0.5, 0.24, GOLD),
  // Stone round the east doors, in courses, with a dark panel over the leaves.
  ...EAST_DOORS.flatMap((w) => [
    ...Array.from({ length: STONE_ROWS }, (_, i) => {
      const tone = 0.96 + 0.05 * ((i * 7 + 3) % 5) / 4, color: Color = [STONE[0] * tone, STONE[1] * tone, STONE[2] * tone, 1], low = i * STONE_H, high = low + STONE_H;
      return low < 2.99 ? [-1, 1].map((s) => box(EAST - 0.08, EAST, w + (s < 0 ? -1.85 : 1.3), w + (s < 0 ? -1.3 : 1.85), low, Math.min(high, 3), color)) : [box(EAST - 0.08, EAST, w - 1.85, w + 1.85, low, high, color)];
    }).flat(),
    box(EAST - 0.05, EAST, w - 1.3, w + 1.3, 2.56, 3.19, CHARCOAL), ...[-1, 1].map((s) => box(EAST - 0.05, EAST, w + s * 1.25 - 0.05, w + s * 1.25 + 0.05, 0, 2.56, CHARCOAL)),
  ]),
  box(EAST - 0.04, EAST, 212.6, 213.5, 0, 2.2, CHARCOAL), // closet door in the north-east corner
  // Ceiling beams. Those over the stage start at the block.
  ...BEAMS.map((u) => box(u - 0.18, u + 0.18, u > BLOCK.u[0]! && u < BLOCK.u[1]! ? BLOCK.w : W0, SOUTH, TOP - 0.45, TOP + 0.05, OFF_WHITE)),
  // Hanging speakers either side of the stage.
  ...[-460.2, -447.9].flatMap((u) => steps(5, 0, 1).map((i) => box(u - 0.36, u + 0.36, 216.4 - i * 0.05, 216.9 - i * 0.05, 5.9 - i * 0.27, 6.14 - i * 0.27, BLACK))),
];

const prisms: PlanPrism[] = [
  // Floor in the teeth of the west windows.
  ...TEETH.map(([a, b], i): PlanPrism => ({ points: [at(INNER, a), at(WEST, b), at(INNER, TEETH[i + 1]?.[0] ?? 233.28)], y: -0.15, h: 0.15, color: MAPLE, walkable: true })),
  { points: [at(INNER, 217.4), at(WEST, 217.4), at(INNER, 218.8)], y: -0.15, h: 0.15, color: MAPLE, walkable: true },
  // Black header over the stage, bowed toward the room.
  { points: [at(RECESS.u[0]!, RECESS.w), at(RECESS.u[1]!, RECESS.w), ...steps(13, 0, 1).map((i) => {
    const t = i / 12;
    return at(RECESS.u[1]! + (RECESS.u[0]! - RECESS.u[1]!) * t, BLOCK.w + 1.4 * Math.sin(Math.PI * t));
  })], y: 6.4, h: TOP - 6.4, color: BLACK },
];

const rail = (a: readonly [number, number, number], b: readonly [number, number, number], radius = 0.02): PlanTube => ({ from: [...at(a[0], a[1]), a[2]], to: [...at(b[0], b[1]), b[2]], radius, color: BLACK });
const tubes: PlanTube[] = [
  // Handrails of the stage steps.
  ...([[STAGE.u[0], -1], [STAGE.u[1], 1]] as const).flatMap(([u, s]) => STEP.w.flatMap((w) => {
    const foot = u + s * 0.58, end = u - s * 0.35;
    return [rail([foot, w, 0], [foot, w, 1.05]), rail([foot, w, 1.05], [u, w, 1.5]), rail([u, w, 1.5], [end, w, 1.5]), rail([end, w, STAGE.top], [end, w, 1.5]), rail([foot, w, 0.6], [u, w, 1.05], 0.014), rail([u, w, 1.05], [end, w, 1.05], 0.014)];
  })),
  // Light bars: a pipe on two hangers with five lamps.
  ...LIGHT_BARS.flatMap(([u, w]) => [
    rail([u - 1.2, w, 6.3], [u + 1.2, w, 6.3], 0.025), ...[-0.9, 0.9].map((d) => rail([u + d, w, 6.3], [u + d, w, TOP], 0.012)),
    ...steps(5, -1, 0.5).map((d): PlanTube => ({ from: [...at(u + d, w), 6.2], to: [...at(u + d * 1.05, w - 0.3), 5.88], radius: 0.06, endRadius: 0.1, color: BLACK })),
  ]),
  ...SIDE_SCREENS.flatMap((u) => [-2, 2].map((d) => rail([u + d, SCREEN_W, 6.6], [u + d, SCREEN_W, TOP], 0.012))),
  ...[-460.2, -447.9].map((u) => rail([u, 216.6, 6.1], [u, 216.6, TOP], 0.02)),
];
// Rails along the gallery glass, at the head of its doors and again above.
const mullions = [2.42, 4.4].map((h): PlanBeam => ({ from: [...at(GALLERY_LINE, 212.2), h], to: [...at(GALLERY_LINE, 239.2), h], size: [0.16, 0.08], color: CHARCOAL }));

// Outside the glass: 25th Avenue to the left, the canopy terrace and the plaza below, the court to the right. Blurred to plain shapes.
function outside(): PlanBackdrop {
  const boxes: PlanBackdrop["boxes"][number][] = [], prisms: NonNullable<PlanBackdrop["prisms"]>[number][] = [];
  const add = (u0: number, u1: number, w0: number, w1: number, low: number, high: number, color: Color) => boxes.push({ rect: rect(u0, u1, w0, w1), y: low, h: high - low, color });
  const grass: Color = [0.36, 0.5, 0.23, 1], paving: Color = [0.72, 0.69, 0.62, 1], road: Color = [0.3, 0.3, 0.32, 1], brick: Color = [0.52, 0.29, 0.22, 1], glass: Color = [0.3, 0.37, 0.44, 1], sky: Color = [0.75, 0.9, 1.15, 1];
  add(-580, -330, 120, 360, -3.4, -3.1, grass);
  add(-505, -492, 120, 360, -3.1, -3.04, road); add(-490.5, -488, 120, 360, -3.1, -3.02, paving);
  add(-478.8, -474.85, 246, 259.1, -0.3, -0.02, paving); add(-474.85, -430, 255.95, 259.4, -0.3, -0.02, paving); add(-480, -416, 259.4, 270, -1.4, -0.9, paving);
  add(-430.95, -427.45, 212, 238.7, -0.3, -0.02, paving);
  add(-545, -530, 190, 275, -3.1, 11, brick); add(-500, -410, 292, 305, -3.1, 12, brick); add(-395, -380, 200, 262, -3.1, 12, brick);
  for (const h of [-1, 3, 7]) {
    for (const w of steps(14, 194, 5.8)) add(-530, -529.9, w, w + 2.4, h, h + 2.2, glass);
    for (const u of steps(14, -496, 6)) add(u, u + 2.4, 291.9, 292, h, h + 2.2, glass);
    for (const w of steps(10, 203, 5.8)) add(-395.1, -395, w, w + 2.4, h, h + 2.2, glass);
  }
  for (const [u, w, size] of [[-487, 214, 2.6], [-486.5, 223, 3], [-487, 232, 2.7], [-486, 243, 2.4], [-512, 226, 3.6], [-511, 247, 3.4], [-468, 276, 3], [-456, 279, 3.4], [-441, 275, 2.8], [-417, 215, 3], [-413, 227, 3.5], [-418, 237, 2.6]] as const) {
    add(u - 0.18, u + 0.18, w - 0.18, w + 0.18, -3.1, 1.5, [0.3, 0.23, 0.17, 1]);
    for (const [low, high, share, tone] of [[0.6, 2.6, 0.85, 0.9], [2.6, 4.8, 1, 1], [4.8, 6.4, 0.62, 1.12]] as const)
      prisms.push({ points: steps(8, 0, Math.PI / 4).map((a) => at(u + size * share * Math.cos(a), w + size * share * Math.sin(a))), y: low, h: high - low, color: [0.24 * tone, 0.38 * tone, 0.17 * tone, 1] });
  }
  add(-581, -580, 120, 360, -4, 70, sky); add(-330, -329, 120, 360, -4, 70, sky); add(-580, -330, 360, 361, -4, 70, sky); add(-580, -330, 119, 120, -4, 70, sky);
  return { boxes, prisms, sun: [-0.5, 0.4, 0.8], shade: 0.7 };
}

type Furniture = NonNullable<PlanFloor["furniture"]>;
const ROW = 0.95, SEAT = 0.55, CENTER_AISLE = 1.8;
const chairs: Furniture = steps(8, 221.8, ROW).flatMap((w) => steps(13, CENTER_AISLE / 2 + SEAT / 2, SEAT).flatMap((d) => [-d, d].map((du) => ({ kind: "diningChair" as const, at: at(MIDDLE + du, w), color: TAN }))));
const lounge = (u: number, w: number): Furniture => [
  { kind: "sofa", at: at(u, w - 1.35), turn: 180, size: [2.1, 0.85], color: CLOTH }, { kind: "coffeeTable", at: at(u, w), color: MAPLE },
  ...[-0.6, 0.6].map((d) => ({ kind: "loungeChair" as const, at: at(u + d, w + 1.3), color: TAN })),
];

export const STUDENT_LIFE_CENTER_INTERIOR: InteriorPlan = {
  slug: "studentLifeCenter",
  buildingId: "way/544597207",
  landmark: "Student Life Center",
  entranceNames: ["main", "colonnade", ...GALLERY_EXITS.map(([name]) => name)],
  grid: 60.4, elevation: 4000, storey: 7.3,
  frame: { px: [0, 0], uw: [U0, W0], pxPerM: PX, top: "-w" },
  finish: { wall: OFF_WHITE, door: [0.66, 0.42, 0.16, 1], rail: CHARCOAL, stair: [0.6, 0.6, 0.6, 1] },
  lightColor: [1, 0.96, 0.88],
  glass: { tint: [0.8, 0.9, 0.95], alpha: 0.12 },
  backdrop: outside(),
  floors: [{
    id: "1", y: 0,
    slabs: [
      rect(INNER, BLOCK.u[0]! + 0.1, NORTH_LINE - 0.15, BLOCK.w - 0.1), rect(WEST - 0.1, INNER, NORTH_LINE - 0.15, 217.4), rect(RECESS.u[0]! - 0.1, RECESS.u[1]! + 0.1, RECESS.w - 0.1, BLOCK.w - 0.1),
      rect(BLOCK.u[1]! - 0.1, GALLERY_E + 0.2, NORTH_LINE - 0.15, BLOCK.w - 0.1), rect(INNER, GALLERY_E + 0.2, BLOCK.w - 0.1, HALL_LINE), rect(LOBBY_W - 0.15, INNER, ALCOVE_BACK, HALL_LINE), rect(LOBBY_W - 0.15, LOBBY_E, HALL_LINE, LOBBY_S + 0.15),
    ],
    walls, paths: [sawtooth],
    // The lobby's finishes stand for every room that differs from it below. Inferred, in the ballroom's colors.
    finish: {
      floor: { kind: "tile", size: 0.61, color: [0.6, 0.55, 0.47, 1] }, ceiling: { kind: "tile", height: LOW, lights: { kind: "can", every: [2.44, 2.44] } },
      wall: { kind: "paint", color: OFF_WHITE }, base: { color: MAPLE, height: 0.15 },
    },
    areas: [
      { rect: rect(BALLROOM_E, GALLERY_E + 0.2, NORTH_LINE, HALL_LINE), ceiling: { kind: "plain", height: GALLERY_TOP, lights: { kind: "can", every: [2.6, 2.6] } } },
      { rect: rect(WEST - 0.3, BALLROOM_E, NORTH_LINE - 0.15, ALCOVE_BACK), floor: { kind: "carpetFleck" }, ceiling: { kind: "tile", height: TOP, lights: { kind: "can", every: [2.745, 2.745] } } },
      { rect: rect(WEST - 0.3, -473.3, NORTH_LINE - 0.15, SOUTH), floor: { kind: "wood", color: MAPLE } },
      { rect: rect(WEST - 0.3, -473.3, 217.55, SOUTH), wall: { kind: "block", color: STONE } },
      { rect: rect(BLOCK.u[0]! - 0.02, RECESS.u[0]!, BLOCK.w, BLOCK.w + 0.2), wall: { kind: "paint", color: PANEL } }, { rect: rect(RECESS.u[1]!, BLOCK.u[1]! + 0.02, BLOCK.w, BLOCK.w + 0.2), wall: { kind: "paint", color: PANEL } },
    ],
    columns: [-468.5, -462.5, -456.5].map((u) => ({ at: at(u, HALL_LINE), size: 0.5, color: STONE, base: CHARCOAL })),
    rooms: [
      { name: "Commodore Ballroom", at: at(MIDDLE, 220) }, { name: "Ballroom windows", at: at(-471, 226) }, { name: "Ballroom rear", at: at(MIDDLE, 231.5) }, { name: "Gallery", at: at(-433.5, 222) },
      { name: "South hall", at: at(-446, 237.5) }, { name: "Lobby", at: at(-458, 247) },
    ],
    lights: [
      ...[-471, -462.5, MIDDLE, -445.5, -440].flatMap((u) => [217.5, 223.5, 230].map((w) => at(u, w))), ...[214, 220, 226, 232, 237.5].map((w) => at(-434, w)),
      ...[-471, -462, -453, -444].map((u) => at(u, 237.2)), ...[-470, -462.5, -455].flatMap((u) => [243.5, 251.5].map((w) => at(u, w))),
    ],
    fixtures, prisms, tubes, beams: [...bars, ...mullions],
    furniture: [
      ...chairs, ...lounge(-464.5, 245), ...lounge(-464.5, 251.8), ...[243.2, 252.2].map((w): Furniture[number] => ({ kind: "roundTable", at: at(-459, w), color: MAPLE, count: 4 })),
      ...[218.2, 223.35, 228.5].map((w): Furniture[number] => ({ kind: "sofa", at: at(-436.42, w), turn: 90, size: [1.8, 0.8], color: CLOTH })),
      { kind: "bin", at: at(-451.4, 249.6) }, { kind: "bin", at: at(-452, 235.2) },
    ],
  }],
};
