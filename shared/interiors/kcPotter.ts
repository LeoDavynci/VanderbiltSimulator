// K.C. Potter Center, the ground floor of an 1880s cottage: front lounge, stair hall and dining room, and the landing upstairs.
// One plan pixel is a centimeter from the front NW corner of the exterior fit, so walls and doors line up with it.
// The lounge and what shows through its two openings come from one tour panorama. Everything else is inferred, each marked below.
import type { GuardFinish, InteriorPlan, PlanBeam, PlanFixture, PlanOpening, PlanPoint, PlanPrism, PlanRect, PlanSign, PlanTube, PlanWall, Side } from "../interiorPlan";

type Color = PlanFixture["color"];
type Span = readonly [number, number];
/** A wall line and which way (+1 is right or down the plan) the room lies. */
interface Line { dir: "x" | "y"; at: number; t: number; into: 1 | -1 }

const WHITE: Color = [0.93, 0.91, 0.87, 1], CREAM: Color = [0.87, 0.75, 0.52, 1], OLIVE: Color = [0.31, 0.34, 0.24, 1], PURPLE: Color = [0.29, 0.2, 0.42, 1];
const OAK: Color = [0.47, 0.28, 0.16, 1], DARK_OAK: Color = [0.2, 0.075, 0.045, 1], CRIMSON: Color = [0.62, 0.06, 0.17, 1], CRIMSON_BACK: Color = [0.45, 0.035, 0.12, 1], WEAVE: Color = [0.4, 0.17, 0.26, 1], CUSHION: Color = [0.5, 0.3, 0.29, 1];
const BLACK: Color = [0.045, 0.045, 0.05, 1], TRAY: Color = [0.085, 0.055, 0.05, 1], BRASS: Color = [0.55, 0.42, 0.2, 1], NICKEL: Color = [0.62, 0.6, 0.57, 1];
const GREY: Color = [0.27, 0.27, 0.29, 1], CHARCOAL: Color = [0.18, 0.175, 0.2, 1], NAVY: Color = [0.075, 0.09, 0.19, 1], LAMP: Color = [1, 0.95, 0.82, 1], SLAT: Color = [0.8, 0.88, 1.02, 1];

const CEILING = 3.3, UPPER = 3.5, SILL = 0.7, HEAD = 3.05, DOOR = 2.3, TRANSOM = 2.87;
const OUTER = 35, WIDTH = 1057, DEPTH = 1155;
/** Inner faces of the outer walls. */
const IN = { left: OUTER, right: WIDTH - OUTER, top: OUTER, bottom: DEPTH - OUTER };
const FRONT: Line = { dir: "x", at: OUTER / 2, t: OUTER, into: 1 }, REAR: Line = { dir: "x", at: DEPTH - OUTER / 2, t: OUTER, into: -1 };
const RIGHT: Line = { dir: "y", at: WIDTH - OUTER / 2, t: OUTER, into: -1 }, LEFT: Line = { dir: "y", at: OUTER / 2, t: OUTER, into: 1 };
const HALL: Line = { dir: "y", at: 532, t: 40, into: 1 }, CROSS: Line = { dir: "x", at: 592, t: 37, into: -1 };
const HALL_UP: Line = { ...HALL, t: 20, into: -1 }, CROSS_UP: Line = { ...CROSS, t: 20 };

const times = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));
const box = (rect: PlanRect, y: number, h: number, color: Color, surface?: PlanFixture["surface"]): PlanFixture => ({ rect, y, h, color, surface });
/** A rectangle measured along a wall and out from its middle toward the room. */
const on = ({ dir, at, into }: Line, [a, b]: Span, out: Span): PlanRect => {
  const c = Math.min(at + into * out[0], at + into * out[1]), d = Math.max(at + into * out[0], at + into * out[1]);
  return dir === "x" ? [a, b, c, d] : [c, d, a, b];
};
const wall = ({ dir, at, t }: Line, from: number, to: number, openings: readonly PlanOpening[] = []): PlanWall => ({ dir, at, t, from, to, openings });

/** White casing through the wall, which also lines the opening. `cover` hides the dark frame of a door leaf. */
function casing(line: Line, a: number, b: number, head: number, cover = 3): PlanFixture[] {
  const deep = Math.max(line.t / 2 + 3, line.t / 6 + 10), out: Span = [-deep, deep];
  return [...[[a - 14, a + cover], [b - cover, b + 14]].map(([from, to]) => box(on(line, [from!, to!], out), 0, head, WHITE)), box(on(line, [a - 14, b + 14], out), head - cover / 50, 0.14 + cover / 50, WHITE)];
}
/** Four panels on the room side of a shut leaf. */
const doorPanels = (line: Line, a: number, b: number): PlanFixture[] => [[0.25, 0.7], [1.15, 0.95]].flatMap(([y, h]) => [[a + 14, (a + b) / 2 - 5], [(a + b) / 2 + 5, b - 14]]
  .map(([from, to]) => box(on(line, [from!, to!], [line.t / 6, line.t / 6 + 1.5]), y!, h!, [0.09, 0.09, 0.1, 1])));
const shutDoor = (line: Line, a: number, b: number): PlanFixture[] => [...casing(line, a, b, DOOR, 5), ...doorPanels(line, a, b)];
/** The light over a front door, on the face of the wall. */
const transom = (line: Line, a: number, b: number): PlanFixture[] => {
  const face = line.t / 2;
  return [box(on(line, [a - 14, b + 14], [face, face + 3]), DOOR, TRANSOM - DOOR + 0.12, WHITE), box(on(line, [a + 6, b - 6], [face, face + 3.6]), DOOR + 0.12, TRANSOM - DOOR - 0.14, WHITE, "exteriorWindow")];
};
/** Sash bars, casing, sill and blinds drawn down to `low`. */
function sash(line: Line, a: number, b: number, head: number, low: number): PlanFixture[] {
  const face = line.t / 2, mid = (a + b) / 2, half = (SILL + head) / 2, tall = head - SILL, slats = Math.floor((head - 0.08 - low) / 0.07);
  const part = (along: Span, out: Span, y: number, h: number): PlanFixture => box(on(line, along, out), y, h, WHITE);
  return [
    ...[[a - 12, a + 3.5], [b - 3.5, b + 12]].map(([from, to]) => part([from!, to!], [4, face + 4], SILL, tall)), part([a - 14, b + 14], [4, face + 5], head - 0.04, 0.16), part([a, b], [4, face + 4], SILL, 0.04),
    part([mid - 2.5, mid + 2.5], [4, 8.5], SILL, tall), part([a, b], [4, 9], half - 0.03, 0.06),
    part([a - 16, b + 16], [face, face + 8], SILL - 0.05, 0.05), part([a - 11, b + 11], [face, face + 3], SILL - 0.17, 0.12),
    // Daylight comes through the slats, so they shine a little.
    ...times(slats, (i) => box(on(line, [a + 4, b - 4], [10, 14.5]), head - 0.08 - i * 0.07, 0.012, SLAT, "glow")), box(on(line, [a + 4, b - 4], [10, 14.5]), low, 0.025, SLAT, "glow"),
  ];
}

// Corner fireplace, across the corner between the two openings.
const HEARTH: readonly [PlanPoint, PlanPoint] = [[545, 473], [643, 580]], HEARTH_T = 12;
const hearthLength = Math.hypot(HEARTH[1][0] - HEARTH[0][0], HEARTH[1][1] - HEARTH[0][1]), ACROSS: PlanPoint = [(HEARTH[1][0] - HEARTH[0][0]) / hearthLength, (HEARTH[1][1] - HEARTH[0][1]) / hearthLength];
/** A point `s` along the fireplace from its middle and `d` out from the face of its wall, into the room. */
const hearth = (s: number, d: number): PlanPoint => {
  const out = d + HEARTH_T / 2;
  return [(HEARTH[0][0] + HEARTH[1][0]) / 2 + ACROSS[0] * s + ACROSS[1] * out, (HEARTH[0][1] + HEARTH[1][1]) / 2 + ACROSS[1] * s - ACROSS[0] * out];
};
const block = ([a, b]: Span, [c, d]: Span, y: number, h: number, color: Color, solid = false): PlanPrism => ({ points: [hearth(a, c), hearth(b, c), hearth(b, d), hearth(a, d)], y, h, color, solid });
const strip = (a: Span, b: Span, d: number, size: Span, color: Color): PlanBeam => ({ from: [...hearth(a[0], d), a[1]], to: [...hearth(b[0], d), b[1]], size, color });
const ARCH = { half: 38, spring: 0.32, rise: 0.4 }, archAt = (turn: number, grow = 0): Span => [-Math.cos(turn) * (ARCH.half + grow), ARCH.spring + Math.sin(turn) * (ARCH.rise + grow / 100)];
const FIREPLACE: readonly PlanPrism[] = [
  block([-54, 54], [0, 16], 0, 1.48, WHITE, true), block([-59, 59], [0, 20], 1.48, 0.05, WHITE), block([-64, 64], [0, 25], 1.53, 0.06, WHITE),
  // The arch is filled in, painted like the walls.
  ...times(16, (i) => { const a = -ARCH.half + i * ARCH.half / 8, middle = (a + ARCH.half / 16) / ARCH.half; return block([a, a + ARCH.half / 8], [16, 16.8], 0, ARCH.spring + ARCH.rise * Math.sqrt(1 - middle * middle), CREAM); }),
  block([-47, 47], [2, 8], 1.67, 0.56, BLACK), block([-44, 44], [8, 8.4], 1.71, 0.49, [0.02, 0.022, 0.03, 1]),
  // Two loose ottomans pushed up to the hearth, clear of the way into the dining room.
  ...[-43, 23].flatMap((s) => [block([s - 31, s + 31], [19, 75], 0.08, 0.2, WEAVE, true), block([s - 32, s + 32], [18, 76], 0.28, 0.16, CRIMSON, true)]),
];
const FIREPLACE_TRIM: readonly PlanBeam[] = [
  ...times(12, (i) => strip(archAt(i / 12 * Math.PI, 3), archAt((i + 1) / 12 * Math.PI, 3), 17, [0.03, 0.07], WHITE)), ...[-1, 1].map((s) => strip([s * 41, 0], [s * 41, ARCH.spring], 17, [0.07, 0.03], WHITE)),
  ...[-1, 1].flatMap((s) => [[[s * 5, 0.88], [s * 47, 0.88]], [[s * 5, 1.36], [s * 47, 1.36]], [[s * 5, 0.88], [s * 5, 1.36]], [[s * 47, 0.88], [s * 47, 1.36]]].map(([a, b]) => strip(a as unknown as Span, b as unknown as Span, 16.5, [0.025, 0.025], [0.74, 0.72, 0.68, 1]))),
];

/** An armless stretch of the sectional in a rectangle, its back away from `faces`. */
function sectional(rect: PlanRect, faces: "bottom" | "left" | "top", places: number): PlanFixture[] {
  const [x0, x1, y0, y1] = rect, back = 24, seat: PlanRect = faces === "bottom" ? [x0, x1, y0 + back, y1] : faces === "top" ? [x0, x1, y0, y1 - back] : [x0, x1 - back, y0, y1];
  const rest: PlanRect = faces === "bottom" ? [x0, x1, y0, y0 + back] : faces === "top" ? [x0, x1, y1 - back, y1] : [x1 - back, x1, y0, y1];
  return [
    box([x0 + 5, x1 - 5, y0 + 5, y1 - 5], 0, 0.08, DARK_OAK), box(rect, 0.08, 0.2, WEAVE, "solid"), box(rest, 0.28, 0.54, CRIMSON_BACK, "solid"),
    ...times(places, (i): PlanFixture => {
      const [a, b] = faces === "left" ? [seat[2], seat[3]] : [seat[0], seat[1]], from = a + (b - a) * i / places + 0.6, to = a + (b - a) * (i + 1) / places - 0.6;
      return { ...box(faces === "left" ? [seat[0], seat[1], from, to] : [from, to, seat[2], seat[3]], 0.28, 0.17, CRIMSON), seat: { faces, rise: 0 } };
    }),
  ];
}
const pillow = (x: number, y: number, along: "x" | "y", color: Color): PlanFixture => box(along === "x" ? [x - 20, x + 20, y - 7, y + 7] : [x - 7, x + 7, y - 20, y + 20], 0.45, 0.36, color);
const SOFAS: readonly PlanFixture[] = [
  ...sectional([690, 927, IN.top, 130], "bottom", 2), ...sectional([927, IN.right, IN.top, 573], "left", 5), ...sectional([865, 927, 478, 573], "top", 1),
  box([927, 998, IN.top, 59], 0.45, 0.37, CRIMSON_BACK, "solid"), // back of the corner seat
  ...([[720, CRIMSON], [785, CUSHION], [860, CUSHION]] as const).map(([x, c]) => pillow(x, 67, "x", c)),
  ...([[95, CUSHION], [185, CRIMSON], [240, CUSHION], [330, CRIMSON], [385, CUSHION], [465, CRIMSON]] as const).map(([y, c]) => pillow(990, y, "y", c)), pillow(893, 541, "x", CUSHION),
];
const trayOttoman = (x: number, y: number): PlanFixture[] => [
  box([x - 35, x + 35, y - 35, y + 35], 0.08, 0.2, WEAVE, "solid"), box([x - 37, x + 37, y - 37, y + 37], 0.28, 0.16, CRIMSON, "solid"), box([x - 32, x + 32, y - 32, y + 32], 0.44, 0.02, TRAY),
  ...[-32, 30].flatMap((s) => [box([x + s, x + s + 2, y - 32, y + 32], 0.46, 0.05, BLACK), box([x - 30, x + 30, y + s, y + s + 2], 0.46, 0.05, BLACK)]),
];

/** Big daisies on a dark ground, laid flat one over the other. */
const RUG: PlanRect = [605, 885, 180, 515], RUG_Y = 0.016;
const TONES: readonly Color[] = [[0.72, 0.65, 0.48, 1], [0.6, 0.2, 0.13, 1], [0.24, 0.42, 0.42, 1], [0.7, 0.4, 0.27, 1], [0.46, 0.42, 0.15, 1]];
const flat = (points: readonly PlanPoint[], y: number, color: Color): PlanPrism => ({ points, y, h: 0, color });
const daisy = (x: number, y: number, r: number, tone: number): PlanPrism[] => {
  const petals = (size: number, count: number, lift: number, color: Color): PlanPrism[] => times(count, (i) => {
    const a = i / count * 2 * Math.PI, wide = Math.PI / count * 0.85, at = (d: number, by: number): PlanPoint => [x + Math.cos(a + by) * d * size, y + Math.sin(a + by) * d * size];
    return flat([at(0.15, 0), at(0.75, -wide), at(1, 0), at(0.75, wide)], RUG_Y + lift, color);
  });
  return [...petals(r, 14, 0.006, TONES[tone % 5]!), ...petals(r * 0.58, 12, 0.012, TONES[(tone + 3) % 5]!), flat(times(12, (i) => [x + Math.cos(i / 6 * Math.PI) * r * 0.2, y + Math.sin(i / 6 * Math.PI) * r * 0.2]), RUG_Y + 0.018, TONES[(tone + 1) % 5]!)];
};
const DAISIES = ([[648, 224, 40, 0], [735, 226, 42, 2], [838, 222, 40, 4], [655, 316, 44, 0], [842, 326, 40, 1], [698, 400, 50, 1], [648, 474, 38, 4], [762, 472, 40, 3], [843, 442, 40, 0]] as const).flatMap(([x, y, r, tone]) => daisy(x, y, r, tone));

const drum = ([x, y]: PlanPoint, ceiling: number): PlanTube[] => [
  { from: [x, y, ceiling], to: [x, y, ceiling - 0.13], radius: 0.26, color: [0.3, 0.27, 0.2, 1] }, { from: [x, y, ceiling - 0.02], to: [x, y, ceiling - 0.15], radius: 0.24, color: LAMP, glow: true },
];

// Dining room: seven white chairs with crossed backs round a white table, under a five arm chandelier.
const TABLE: PlanPoint = [834, 900], CHAIRS = 7, CHAIR_OUT = 84;
const CHAIR_TURNS = times(CHAIRS, (i) => (i + 0.5) * 360 / CHAIRS);
const chairBack = (turn: number): PlanBeam[] => {
  const s = Math.sin(turn * Math.PI / 180), c = Math.cos(turn * Math.PI / 180);
  /** `x` to the side of the chair's middle and `z` up its back, which leans out a little. */
  const at = ([x, z]: Span): [number, number, number] => { const out = CHAIR_OUT + 17 + (z - 0.45) * 12; return [TABLE[0] + s * out + c * x, TABLE[1] - c * out + s * x, z]; };
  return ([[[-19, 0.44], [-19, 0.95]], [[19, 0.44], [19, 0.95]], [[-21, 0.93], [21, 0.93]], [[-18, 0.56], [18, 0.88]], [[18, 0.56], [-18, 0.88]]] as const).map(([a, b]) => ({ from: at(a), to: at(b), size: [0.035, 0.035], color: WHITE }));
};
const LIGHT_AT = 2.2;
const arm = (i: number, r: number, z: number): [number, number, number] => [TABLE[0] + Math.cos(i * 0.4 * Math.PI) * r, TABLE[1] + Math.sin(i * 0.4 * Math.PI) * r, z];
const CHANDELIER: readonly PlanTube[] = [
  { from: [...TABLE, CEILING], to: [...TABLE, LIGHT_AT - 0.05], radius: 0.012, color: NICKEL }, { from: [...TABLE, CEILING], to: [...TABLE, CEILING - 0.03], radius: 0.06, color: NICKEL }, { from: [...TABLE, LIGHT_AT + 0.25], to: [...TABLE, LIGHT_AT - 0.06], radius: 0.025, color: NICKEL },
  ...times(5, (i): PlanTube[] => [
    { from: arm(i, 0, LIGHT_AT - 0.03), to: arm(i, 17, LIGHT_AT), radius: 0.01, color: NICKEL }, { from: arm(i, 17, LIGHT_AT), to: arm(i, 27, LIGHT_AT + 0.12), radius: 0.01, color: NICKEL },
    { from: arm(i, 27, LIGHT_AT + 0.12), to: arm(i, 27, LIGHT_AT + 0.28), radius: 0.035, endRadius: 0.055, color: LAMP, glow: true },
  ]).flat(),
];

// Stair: 7 risers up along the front wall, a landing in the corner, then 13 back along the side wall. 3.5 m in 20.
const LANE: Span = [35, 150], FOOT = 325, TOP = 475;
const WELL: PlanRect = [...LANE, LANE[0], TOP], WELL_FRONT: PlanRect = [LANE[1], FOOT, ...LANE];
const RAIL: GuardFinish = { cap: DARK_OAK, post: DARK_OAK, band: WHITE };
const NEWEL: readonly PlanFixture[] = ([[13, 0, 0.18], [9, 0.18, 0.9], [12, 1.08, 0.12], [10, 1.2, 0.04]] as const).map(([half, y, h]) => box([FOOT + 6 - half, FOOT + 6 + half, LANE[1] + 8 - half, LANE[1] + 8 + half], y, h, DARK_OAK));

/** On the outer wall beside the second flight. */
const HANDRAIL: PlanBeam = { from: [LANE[0] + 7, LANE[1], 7 * UPPER / 20 + 0.92], to: [LANE[0] + 7, TOP, UPPER + 0.92], size: [0.05, 0.06], color: DARK_OAK };

const art = (x: number, y: number, faces: Side, text: string, bottom = 1.38, width = 0.32): PlanSign => ({ at: [x, y], faces, y: bottom, width, height: width * 1.35, text, style: "art" });
const outerWalls = (front: readonly PlanOpening[], right: readonly PlanOpening[], rear: readonly PlanOpening[]): PlanWall[] =>
  [wall(FRONT, LEFT.at, RIGHT.at, front), wall(RIGHT, FRONT.at, REAR.at, right), wall(REAR, LEFT.at, RIGHT.at, rear), wall(LEFT, FRONT.at, REAR.at)];

export const KC_POTTER_INTERIOR: InteriorPlan = {
  slug: "kcPotter", buildingId: "way/544662568", landmark: "K.C. Potter Center",
  grid: 59.3, elevation: 4100, storey: 2.7,
  frame: { px: [0, 0], uw: [-210.2, -6.27], pxPerM: 100, top: "+u" },
  dimensions: { windowSill: SILL, windowHead: HEAD }, windowRows: 2, leverColor: BRASS,
  finish: { wall: OLIVE, door: BLACK, stair: WHITE, rail: DARK_OAK },
  floors: [
    {
      id: "1", y: 0, slabs: [[0, WIDTH, 0, DEPTH]], openAbove: [WELL, WELL_FRONT],
      walls: [
        ...outerWalls(
          [{ kind: "exteriorWindow", a: 195, b: 312 }, { kind: "exit", name: "Front door", a: 581, b: 676 }, { kind: "exteriorWindow", a: 743, b: 855 }],
          [{ kind: "exteriorWindow", a: 450, b: 567 }, { kind: "exit", name: "Side door", a: 703, b: 798 }],
          [{ kind: "exteriorWindow", a: 640, b: 750 }],
        ),
        wall(HALL, FRONT.at, REAR.at, [{ kind: "door", a: 152, b: 361, head: 2.25 }]),
        wall(CROSS, LEFT.at, RIGHT.at, [{ kind: "shut", a: 254, b: 346 }, { kind: "door", a: 685, b: 786, head: 2.29 }]), // no photo of the room behind the shut door
        { dir: "y", at: 160, t: 20, from: LANE[1], to: 485 }, { dir: "x", at: 480, t: 10, from: LEFT.at, to: 160 },
      ],
      paths: [{ points: HEARTH, t: HEARTH_T }],
      rooms: [{ name: "Lounge", at: [650, 330] }, { name: "Stair hall", at: [420, 430] }, { name: "Dining room", at: [700, 700] }],
      lights: [[789, 291, 3.1], [350, 400, 3.1], [...TABLE, 2.9]], hideLamps: true,
      // The hall ceiling is not in the photo.
      finish: { floor: { kind: "wood", color: OAK }, ceiling: { kind: "plain", height: CEILING }, wall: { kind: "paint", color: OLIVE }, base: { color: WHITE, height: 0.2 }, bands: [{ color: WHITE, from: 3.12, to: CEILING }] },
      areas: [
        { rect: [HALL.at, WIDTH, 0, CROSS.at], ceiling: { kind: "plain", height: CEILING, color: [0.6, 0.59, 0.36, 1] }, wall: { kind: "paint", color: CREAM }, bands: [{ color: WHITE, from: 3.05, to: CEILING }] },
        { rect: [HALL.at, WIDTH, CROSS.at, DEPTH], floor: { kind: "carpet", color: CHARCOAL }, ceiling: { kind: "plain", height: CEILING, color: [0.36, 0.23, 0.52, 1] }, wall: { kind: "paint", color: PURPLE }, bands: [{ color: WHITE, from: 2.77, to: 2.83 }] },
      ],
      fixtures: [
        ...casing(HALL, 152, 361, 2.25), ...casing(CROSS, 685, 786, 2.29), box([685, 786, 590, 594], 0, 0.014, BRASS),
        ...shutDoor(CROSS, 254, 346), ...shutDoor(FRONT, 581, 676), ...shutDoor(RIGHT, 703, 798), ...transom(FRONT, 581, 676), ...transom(RIGHT, 703, 798),
        ...transom(FRONT, 381, 476), // over the front door that is boarded up on this side
        ...sash(FRONT, 195, 312, HEAD, 1.75), ...sash(FRONT, 743, 855, HEAD, 0.8), ...sash(RIGHT, 450, 567, HEAD, 1.15), ...sash(REAR, 640, 750, HEAD, 1.5),
        ...SOFAS, ...trayOttoman(790, 262), ...trayOttoman(790, 338), ...NEWEL,
        box(RUG, 0, RUG_Y, [0.085, 0.07, 0.075, 1]), box([588, 670, 46, 104], 0, 0.014, [0.2, 0.14, 0.13, 1]), box([330, 470, 200, 330], 0, 0.014, NAVY), box([557, 577, 396, 466], 0, 0.012, BRASS), // rug, two mats, floor vent
        box(on(REAR, [793, 945], [OUTER / 2, OUTER / 2 + 2.5]), 0.96, 1, NICKEL), box(on(REAR, [796, 942], [OUTER / 2, OUTER / 2 + 3]), 0.99, 0.94, WHITE),
      ],
      prisms: [...FIREPLACE, ...DAISIES], beams: [...FIREPLACE_TRIM, ...CHAIR_TURNS.flatMap(chairBack), HANDRAIL],
      tubes: [...drum([789, 291], CEILING), ...drum([350, 400], CEILING), ...CHANDELIER],
      furniture: [
        { kind: "sofa", at: [215, 250], turn: 90, size: [1.5, 0.86], count: 2, color: CRIMSON, trim: WEAVE },
        { kind: "roundTable", at: TABLE, size: [1.45], color: WHITE, trim: WHITE },
        // Cut down to their seats: chairBack gives them crossed backs.
        ...CHAIR_TURNS.map((turn) => ({ kind: "diningChair" as const, at: [TABLE[0] + Math.sin(turn * Math.PI / 180) * CHAIR_OUT, TABLE[1] - Math.cos(turn * Math.PI / 180) * CHAIR_OUT] as const, turn: turn + 180, size: [undefined, undefined, 0.5] as const, color: [0.55, 0.13, 0.08, 1] as const, trim: WHITE })),
      ],
      signs: [
        ...[150, 214, 306, 402].map((y, i) => art(IN.right - 3, y, "left", ["garland", "furman", "calhoun"][i % 3]!)), art(960, IN.top + 3, "bottom", "furman"), art(840, 570, "top", "calhoun"), art(925, 570, "top", "garland", 1.38, 0.4),
        art(173, 250, "right", "calhoun", 1.5, 0.5), art(IN.left + 3, 70, "right", "garland", 2.65), art(IN.left + 3, 118, "right", "furman", 2.65), art(105, IN.top + 3, "bottom", "calhoun", 2.65),
      ],
    },
    {
      // No photo of this floor: finishes follow the hall below, and the window is the one in the exterior fit.
      id: "2", y: UPPER,
      slabs: [[FOOT, WIDTH, 0, DEPTH], [0, FOOT, 0, LANE[0]], [0, LANE[0], LANE[0], TOP], [LANE[1], FOOT, LANE[1], TOP], [0, FOOT, TOP, DEPTH]], canopy: [WELL, WELL_FRONT],
      walls: [
        ...outerWalls([{ kind: "exteriorWindow", a: 201, b: 306, head: 2.2 }], [], []),
        wall(HALL_UP, FRONT.at, REAR.at, [{ kind: "shut", a: 330, b: 422 }]), wall(CROSS_UP, LEFT.at, HALL_UP.at, [{ kind: "shut", a: 185, b: 277 }, { kind: "shut", a: 385, b: 477 }]),
      ],
      rooms: [{ name: "Landing", at: [340, 330] }],
      lights: [[340, 330]], hideLamps: true, tubes: drum([340, 330], 2.55),
      finish: { floor: { kind: "carpet", color: GREY }, wall: { kind: "paint", color: OLIVE }, base: { color: WHITE, height: 0.2 } },
      guards: [{ ...RAIL, y: 0, points: [[154, TOP], [154, 154], [FOOT + 4, 154], [FOOT + 4, IN.top]] }],
      fixtures: [...shutDoor(HALL_UP, 330, 422), ...shutDoor(CROSS_UP, 185, 277), ...shutDoor(CROSS_UP, 385, 477), ...sash(FRONT, 201, 306, 2.2, 1.45)],
      furniture: [{ kind: "bookcase", at: [504, 220], turn: 270, size: [1.1, 0.32, 1.5], count: 4, color: DARK_OAK }],
      signs: [art(331, 579, "top", "garland", 1.38, 0.4)],
    },
  ],
  stairs: [{
    from: "1", to: "2", shape: "turning", rect: WELL, handrails: false, runner: { color: GREY, riser: GREY, inset: 0.05, thickness: 0.012 },
    runs: [
      { start: [[FOOT, LANE[1]], [FOOT, LANE[0]]], end: [[LANE[1], LANE[1]], [LANE[1], LANE[0]]], steps: 7, landing: { outline: [[LANE[1], LANE[0]], [LANE[1], LANE[1]], [LANE[0], LANE[1]], [LANE[0], LANE[0]]], via: [[92.5, 92.5]] } },
      { start: [[LANE[1], LANE[1]], [LANE[0], LANE[1]]], end: [[LANE[1], TOP], [LANE[0], TOP]], steps: 13 },
    ],
  }],
};
