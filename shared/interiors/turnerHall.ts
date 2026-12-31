// Steve and Judy Turner Recital Hall in the Blair School of Music: a small lobby, the raked house and the organ stage.
// Plan pixels are those of the 2026 seating chart at 150 dpi, with the stage at the top. The left half is written out and mirrored.
// Heights are meters above the lobby, the back of the house and the stage, which are level: the house dips between them.
// Layout and seats follow the chart. The organ, slatted walls, reflectors and baffles were read off a 2015 tour photo.
// Inferred, with no picture or plan: the lobby, the dip of the house, and the seat and floor colors of the 2025 renovation.
import type { PlanFurniture } from "../interiorFurniture";
import type { InteriorPlan, PlanBeam, PlanFixture, PlanFloor, PlanOpening, PlanPoint, PlanPoint3, PlanPrism, PlanRect, PlanTube } from "../interiorPlan";

type Color = readonly [number, number, number, number];
const PX = 59, STOREY = 10.5, TOP = STOREY - 0.16, MIDDLE = 597;
/** The floor in front of the stage. It must stay on or above the unseen floor under every interior (CONFIG.planInterior.groundDrop). */
const LOW = -0.5, FOOT = -0.9;
/** Plan rows: back wall of the stage, its front step, foot and head of the rake, and the back wall of the house. */
const BACK = 244, RAKE = [760, 1410] as const, REAR = 1471;
const HEAD = 2.35;
const PLAZA = 2096.6, LOBBY = [250, 1480] as const;

const DARK: Color = [0.05, 0.042, 0.038, 1], BLACK: Color = [0.025, 0.025, 0.03, 1], WALNUT: Color = [0.3, 0.17, 0.09, 1], WALNUT_DARK: Color = [0.19, 0.105, 0.06, 1];
const SLATS: readonly Color[] = [[0.47, 0.27, 0.14, 1], [0.42, 0.235, 0.12, 1], [0.51, 0.3, 0.16, 1]];
const PALE: Color = [0.8, 0.65, 0.46, 1], CARPET: Color = [0.24, 0.22, 0.2, 1], CARPET_DARK: Color = [0.2, 0.183, 0.167, 1], CARPET_PALE: Color = [0.285, 0.262, 0.236, 1];
const CHERRY: Color = [0.62, 0.34, 0.15, 1], CASE: Color = [0.7, 0.4, 0.2, 1], CASE_DARK: Color = [0.42, 0.2, 0.09, 1], RED: Color = [0.5, 0.08, 0.05, 1];
const SILVER: Color = [0.72, 0.72, 0.7, 1], GOLD: Color = [0.8, 0.64, 0.33, 1], REFLECTOR: Color = [0.72, 0.44, 0.23, 1];
const CUSHION: Color = [0.17, 0.17, 0.19, 1], STEEL: Color = [0.3, 0.29, 0.28, 1], LAMP: Color = [1, 0.92, 0.74, 1];
const CREAM: Color = [0.86, 0.83, 0.76, 1], BENCH: Color = [0.25, 0.24, 0.25, 1];

const across = (x: number): number => 2 * MIDDLE - x;
const mirrored = (points: readonly PlanPoint[]): PlanPoint[] => points.map(([x, y]) => [across(x), y]);
const both = (prisms: readonly PlanPrism[]): PlanPrism[] => prisms.flatMap((p) => [p, { ...p, points: mirrored(p.points) }]);
const spread = (from: number, to: number, count: number): number[] => Array.from({ length: count }, (_, i) => from + (to - from) * i / (count - 1));
const corners = ([x0, x1, y0, y1]: PlanRect): PlanPoint[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prism = (points: readonly PlanPoint[], from: number, to: number, color: Color, extra: Partial<PlanPrism> = {}): PlanPrism => ({ points, y: from, h: to - from, color, ...extra });
const block = (rect: PlanRect, from: number, to: number, color: Color, extra: Partial<PlanPrism> = {}): PlanPrism => prism(corners(rect), from, to, color, extra);
const box = (rect: PlanRect, from: number, to: number, color: Color, surface: PlanFixture["surface"] = "detail"): PlanFixture => ({ rect, y: from, h: to - from, color, surface });
const SOLID = { solid: true } as const, TREAD = { solid: true, tier: true } as const, DECK = { solid: true, walkable: true } as const;
/** The same spread of values from 0 to 1 on every run. */
const scatter = (n: number): number => { const s = Math.sin(n * 12.9898 + 4.137) * 43758.5453; return s - Math.floor(s); };

// Floors and walls ---------------------------------------------------------------------------------------------------

const rake = (y: number): number => LOW * (1 - Math.min(1, Math.max(0, (y - RAKE[0]) / (RAKE[1] - RAKE[0]))));

/** Front edge of the stage, a shallow arc. */
const APRON: PlanPoint[] = spread(257, across(257), 15).map((x) => [x, 750 + 1462 * (Math.cos(Math.asin((x - MIDDLE) / 1462)) - 1)]);
const stage: PlanPrism[] = [
  prism([[316, BACK], [across(316), BACK], [across(252), 398], [252, 398]], FOOT, 0, PALE, DECK), block([44, across(44), 398, 519], FOOT, 0, PALE, DECK),
  prism([[182, 519], [across(182), 519], [across(168), 566], ...[...APRON].reverse(), [168, 566]], FOOT, 0, PALE, DECK),
  // Three risers up into each wing, behind the pier.
  ...both([block([44, 115, 538, 557], FOOT, LOW / 3 * 2, WALNUT_DARK, TREAD), block([44, 115, 519, 538], FOOT, LOW / 3, WALNUT_DARK, TREAD)]),
];

/** Height of the grid screens beside the front row. */
const SCREEN = 7;
const shell: PlanPrism[] = [
  block([22, across(22), 224, BACK], FOOT, TOP, DARK, SOLID),
  ...both([
    block([22, 44, 224, 1414], FOOT, TOP, DARK, SOLID),
    prism([[22, 1404], [276, 1460], [276, 1604], [22, 1604]], FOOT, TOP, DARK, SOLID), // the solid corner behind the last side row
    prism([[44, BACK], [316, BACK], [252, 398], [44, 398]], FOOT, TOP, DARK, SOLID), // the room behind the slanted stage wall
    // The pier between stage and house with its fin, then the walls over the two ways into the wing.
    prism([[115, 519], [181, 519], [163, 581], [130, 581], [115, 562]], FOOT, TOP, DARK, SOLID), prism([[187, 460], [197, 463], [181, 519], [170, 519]], FOOT, TOP, DARK, SOLID),
    prism([[252, 398], [197, 463], [187, 460], [236, 398]], HEAD, TOP, DARK, SOLID), block([44, 115, 519, 560], HEAD, TOP, DARK, SOLID),
    block([44, 187, 398, 519], 2.6, 2.7, DARK),
    prism([[44, 645], [116, 645], [92, 716], [44, 716]], FOOT, SCREEN, DARK, SOLID), block([44, 62, 716, 753], FOOT, SCREEN, DARK, SOLID),
  ]),
];

/** How high the slats of one group reach. Every second one ends low, so the wall thins out toward the ceiling. */
const REACH = [7.7, 3.3, 5.3, 3.9, 6.7, 4.6, 5.8, 3.0];
/** Slats along a wall from a to b, with the room on the left of that way on the plan. Solid wood stands behind them up to the door heads. */
function slats(a: PlanPoint, b: PlanPoint, from: number = LOW, limit = Infinity): PlanPrism[] {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / length, dy = (b[1] - a[1]) / length;
  const strip = (s0: number, s1: number, deep: number, y0: number, y1: number, color: Color): PlanPrism =>
    prism([[s0, 0], [s1, 0], [s1, deep], [s0, deep]].map(([s = 0, d = 0]): PlanPoint => [a[0] + dx * s + dy * d, a[1] + dy * s - dx * d]), y0, y1, color);
  const count = Math.max(2, Math.round(length / PX / 0.1)), pitch = length / count, seed = a[0] + a[1] * 3;
  return [
    ...(from < HEAD ? [strip(0, length, 0.9, from, HEAD, WALNUT)] : []), strip(0, length, 3.4, HEAD, HEAD + 0.05, BLACK),
    ...Array.from({ length: count }, (_, i) => strip((i + 0.25) * pitch, (i + 0.75) * pitch, 2.6, from, Math.min(limit, REACH[i % REACH.length]! + 1.1 * scatter(seed + i)), SLATS[(i * 5) % 3]!)),
  ];
}
/** A point on the left slanted wall behind the stage, by its distance from the back. The stage door is in that wall only. */
const alongStage = (s: number, out = 0): PlanPoint => [316 - 0.3838 * s + 0.9234 * out, BACK + 0.9234 * s + 0.3838 * out];
const STAGE_DOOR = [20, 54, 134] as const;
const REAR_DOOR = [292, 374] as const;
const slattedWalls: PlanPrism[] = [
  ...slats([316, BACK], alongStage(STAGE_DOOR[0])), ...slats(alongStage(STAGE_DOOR[0]), alongStage(STAGE_DOOR[2]), HEAD), ...slats(alongStage(STAGE_DOOR[2]), [252, 398]),
  ...slats([across(252), 398], [across(316), BACK]),
  ...both([
    ...slats([252, 398], [197, 463], HEAD), ...slats([197, 463], [163, 581], 0), ...slats([163, 581], [130, 581]), ...slats([130, 581], [115, 562]),
    ...slats([44, 560], [44, 645]), ...slats([44, 645], [116, 645], LOW, SCREEN), ...slats([116, 645], [92, 716], LOW, SCREEN), ...slats([92, 716], [62, 716], LOW, SCREEN), ...slats([62, 716], [62, 753], LOW, SCREEN),
    ...slats([44, 753], [44, 1409]), ...slats([44, 1409], [286, 1462]),
  ]),
  ...slats([REAR_DOOR[0], REAR], [REAR_DOOR[1], REAR], HEAD), ...slats([REAR_DOOR[1], REAR], [across(286), REAR]),
  // Door leaves that stay shut: a narrow and a wide one in the slanted wall, and those into the rooms off the wings.
  ...STAGE_DOOR.slice(1).map((end, i) => prism([alongStage(STAGE_DOOR[i]! + 1), alongStage(end - 1), alongStage(end - 1, 1.7), alongStage(STAGE_DOOR[i]! + 1, 1.7)], 0, HEAD - 0.03, WALNUT)),
  ...both([
    block([57, 116, 398, 400.5], 0, 2.2, WALNUT_DARK), block([106, 111, 400.5, 403], 0.95, 1.07, STEEL),
  ]),
];

/** Carpet tiles a shade lighter or darker, laid in the aisles and in front of the stage. */
const CELL = 35.4;
const carpet: PlanBeam[] = spread(778, 1378, 18).flatMap((y, row) => spread(65, across(65), 31).flatMap((x, column): PlanBeam[] => {
  const pick = scatter(row * 31 + column);
  if (pick > 0.36) return [];
  return [{ from: [x, y - CELL / 2, rake(y - CELL / 2) - 0.004], to: [x, y + CELL / 2, rake(y + CELL / 2) - 0.004], size: [CELL / PX, 0.024], color: pick > 0.18 ? CARPET_DARK : CARPET_PALE }];
}));

// Seats --------------------------------------------------------------------------------------------------------------

/** Middle and turn of every chair on the chart: eight rows of 14, and beside them on each side a row of six and nine of seven. */
const CENTRE_ROWS = 8, SIDE_ROWS = 10, ARC = 1650;
const spots: { at: PlanPoint; turn: number }[] = [
  ...Array.from({ length: CENTRE_ROWS }, (_, row) => spread(-215, 215, 14).map((x) => ({ at: [MIDDLE + x, 866 + row * 63.1 - x * x / (2 * ARC)] as const, turn: -Math.asin(x / ARC) * 180 / Math.PI }))).flat(),
  ...Array.from({ length: SIDE_ROWS }, (_, row) => spread(83, 272, 7).slice(row ? 0 : 1).flatMap((x) => {
    const t = (x - 83) / 189, outer = 780 + row * 65.1, inner = 836 + row * 63.4, y = outer + (inner - outer) * t + 14 * t * (1 - t), turn = 19 - 7 * t;
    return [{ at: [x, y] as const, turn }, { at: [across(x), y] as const, turn: -turn }];
  })).flat(),
];
const seats: PlanFurniture[] = spots.map(({ at, turn }) => ({ kind: "theaterSeat", at, turn, rise: rake(at[1]), color: CUSHION, trim: WALNUT }));
/** Walnut shell over the back of each chair. */
const seatBacks: PlanPrism[] = spots.map(({ at: [x, y], turn }) => {
  const a = turn * Math.PI / 180, sin = Math.sin(a) * PX, cos = Math.cos(a) * PX;
  return prism(([[-0.235, 0.3], [0.235, 0.3], [0.235, 0.325], [-0.235, 0.325]] as const).map(([side, behind]): PlanPoint => [x + side * cos - behind * sin, y + side * sin + behind * cos]), rake(y) + 0.27, rake(y) + 0.84, WALNUT);
});

// Organ --------------------------------------------------------------------------------------------------------------

/** One bay of the case: from and to in meters right of its middle, how far it stands out, its foot and top, the pipes in it and how they climb. */
interface Bay { x: readonly [number, number]; out: number; y: readonly [number, number]; pipes: number; metal: Color; shape: "up" | "peak"; mouth: number }
const BAYS: readonly Bay[] = [
  { x: [-0.42, 0.42], out: 0.95, y: [2.35, 8.1], pipes: 7, metal: SILVER, shape: "peak", mouth: 0.95 },
  { x: [0.42, 0.85], out: 0.5, y: [2.75, 5.9], pipes: 4, metal: GOLD, shape: "peak", mouth: 0.5 },
  { x: [0.85, 1.65], out: 0.7, y: [2.6, 6.5], pipes: 6, metal: GOLD, shape: "up", mouth: 0.55 },
  { x: [1.65, 2.6], out: 0.7, y: [2.6, 7.2], pipes: 6, metal: SILVER, shape: "peak", mouth: 0.7 },
  { x: [2.6, 4.05], out: 1, y: [2.25, 8.9], pipes: 6, metal: SILVER, shape: "up", mouth: 1.1 },
];
const bays: readonly Bay[] = BAYS.flatMap((bay, i) => (i ? [{ ...bay, x: [-bay.x[1], -bay.x[0]] as const }, bay] : [bay]));
const PLINTH = 0.42, CORNICE = 0.5;
const organX = (m: number): number => MIDDLE + m * PX, organY = (m: number): number => BACK + 1 + m * PX;
const organ: PlanPrism[] = [
  // The flat wall under the case, with cupboard doors where the chart draws them.
  block([317, across(317), BACK, BACK + 4], 0, 2.7, CHERRY, SOLID), block([317, across(317), BACK + 4, BACK + 4.6], 2.3, 2.32, CASE_DARK), block([317, across(317), BACK + 4, BACK + 5], 0, 0.1, BLACK),
  ...[373, 430, 484, 545, 600, 656, 713, 768, 824].map((x) => block([x - 0.6, x + 0.6, BACK + 4, BACK + 4.6], 0.1, 2.7, CASE_DARK)),
  ...bays.flatMap(({ x: [a, b], out, y: [low, high] }): PlanPrism[] => {
    const moulding = (more: number, y0: number, y1: number, color: Color): PlanPrism => block([organX(a - more), organX(b + more), organY(0), organY(out + more)], y0, y1, color);
    return [
      block([organX(a), organX(b), organY(0), organY(out - 0.32)], low, high - CORNICE, DARK, SOLID),
      // Stiles between the bays, and red fretwork over the pipes.
      ...[a, b - 0.07].map((x) => block([organX(x), organX(x + 0.07), organY(out - 0.34), organY(out)], low + PLINTH, high - CORNICE, CASE)),
      block([organX(a + 0.07), organX(b - 0.07), organY(out - 0.1), organY(out - 0.06)], high - CORNICE - 0.22, high - CORNICE, RED),
      moulding(0.02, low, low + 0.2, CASE_DARK), moulding(0.09, low + 0.2, low + PLINTH, CASE), moulding(0.1, low + PLINTH, low + PLINTH + 0.03, RED),
      moulding(0.04, high - CORNICE, high - 0.3, CASE), moulding(0.12, high - 0.3, high - 0.13, CASE), moulding(0.2, high - 0.13, high, CASE_DARK),
    ];
  }),
];
/** Every pipe is a cone for its foot, its body, and a dark mouth between them. */
const pipes = bays.flatMap(({ x: [a, b], out, y: [low, high], pipes: count, metal, shape, mouth }) => {
  const width = (b - a - 0.16) / count, foot = low + PLINTH + 0.03, room = high - CORNICE - 0.1 - foot - mouth;
  return Array.from({ length: count }, (_, i) => {
    // The tall pipes stand at the outside of an "up" bay and in the middle of the others.
    const t = (i + 0.5) / count, tall = shape === "peak" ? 1 - Math.abs(2 * t - 1) : a < 0 ? 1 - t : t;
    return { x: organX(a + 0.08 + width * (i + 0.5)), y: organY(out - 0.2), radius: width * 0.46, foot, mouth: foot + mouth * (0.8 + 0.2 * tall), top: foot + mouth + room * (0.66 + 0.34 * tall), metal };
  });
});
const pipeTubes: PlanTube[] = pipes.flatMap(({ x, y, radius, foot, mouth, top, metal }): PlanTube[] => [
  { from: [x, y, foot], to: [x, y, mouth], radius: radius * 0.3, endRadius: radius, color: metal }, { from: [x, y, mouth], to: [x, y, top], radius, color: metal },
]);
const pipeMouths: PlanFixture[] = pipes.map(({ x, y, radius, mouth }) => {
  const half = radius * PX * 0.5, face = y + radius * PX;
  return box([x - half, x + half, face - 1.5, face + 0.4], mouth + 0.02, mouth + 0.02 + radius * 0.9, DARK);
});

// Overhead -----------------------------------------------------------------------------------------------------------

/** A bent plywood reflector: middle, turn in degrees clockwise, length and width in meters, height of its middle, and how far its ends rise. */
const REFLECTORS: readonly { at: PlanPoint; turn: number; size: readonly [number, number]; y: number; rise: number }[] = [
  { at: [MIDDLE, 590], turn: 0, size: [5.2, 2], y: 7.7, rise: 0.35 },
  ...[1, -1].flatMap((side) => [
    { at: [MIDDLE - side * 262, 545] as const, turn: side * -24, size: [2.5, 2.1] as const, y: 7.4, rise: 0.2 },
    { at: [MIDDLE - side * 205, 715] as const, turn: side * -10, size: [3.7, 1.7] as const, y: 7.6, rise: 0.3 },
  ]),
];
const FACETS = 6;
const reflectors = REFLECTORS.map(({ at: [x, y], turn, size: [length, width], y: h, rise }) => {
  const cos = Math.cos(turn * Math.PI / 180) * PX, sin = Math.sin(turn * Math.PI / 180) * PX;
  const point = (s: number, lift = 0): PlanPoint3 => [x + s * length / 2 * cos, y + s * length / 2 * sin, h + rise * s * s + lift];
  const ends = spread(-1, 1, FACETS + 1);
  return {
    panels: ends.slice(1).map((s, i): PlanBeam => ({ from: point(ends[i]!), to: point(s), size: [width, 0.05], color: REFLECTOR })),
    wires: [-0.7, 0.7].map((s): PlanTube => ({ from: point(s), to: [point(s)[0], point(s)[1], TOP], radius: 0.012, color: STEEL })),
  };
});

/** Four rows of slats over the seats, each in three lengths with the outer ones drawn back: front of the row on the plan, height and slats. */
const BAFFLES = [[800, 7.3, 9], [955, 7.1, 9], [1110, 6.85, 9], [1262, 6.5, 8]] as const;
const baffles: PlanBeam[] = BAFFLES.flatMap(([front, h, count]) => Array.from({ length: count }, (_, i): PlanBeam[] => {
  const y = front + i * 13, up = h - i * 0.035, slat = (x0: number, y0: number, x1: number, y1: number): PlanBeam => ({ from: [x0, y0, up], to: [x1, y1, up], size: [0.045, 0.14], color: SLATS[i % 3]! });
  return [slat(100, y - 34, 402, y), slat(412, y + 4, across(412), y + 4), slat(across(402), y, across(100), y - 34)];
}).flat());

const can = (x: number, y: number, h: number): PlanTube[] => [{ from: [x, y, h + 0.25], to: [x, y, h], radius: 0.09, color: BLACK }, { from: [x, y, h], to: [x, y, h - 0.02], radius: 0.075, color: LAMP, glow: true }];
const lamps: PlanTube[] = [
  ...[935, 1090, 1245].flatMap((y, i) => spread(190, across(190), 6).flatMap((x) => can(x, y, 7 - i * 0.2))),
  ...spread(260, across(260), 8).flatMap((x) => can(x, 440, 8.6)), ...spread(330, across(330), 5).flatMap((x) => can(x, 790, 8.1)),
  { from: [215, 440, 8.9], to: [across(215), 440, 8.9], radius: 0.03, color: STEEL }, { from: [215, 790, 8.4], to: [across(215), 790, 8.4], radius: 0.03, color: STEEL },
];
/** Upright strips of light between the slats of the side walls. */
const sconces: PlanFixture[] = spread(850, 1290, 5).flatMap((y) => [44, across(47.5)].map((x) => box([x, x + 3.5, y - 2.6, y + 2.6], 3.15, 4.25, LAMP, "glow")));
const rail = (from: PlanPoint3, to: PlanPoint3): PlanTube => ({ from, to, radius: 0.022, color: STEEL });
const handrails: PlanTube[] = [48, across(48)].flatMap((x) => [rail([x, 566, LOW + 0.95], [x, 512, 0.95]), rail([x, 566, LOW], [x, 566, LOW + 0.95]), rail([x, 512, 0], [x, 512, 0.95])]);

// Lobby --------------------------------------------------------------------------------------------------------------

const DOOR = [980.5, 1157.5] as const, MOUTH = [444, 671] as const;
const shut = (a: number, b: number): PlanOpening => ({ kind: "shut", a, b });
const window = (a: number, b: number): PlanOpening => ({ kind: "exteriorWindow", a, b, head: 3.1 });

const hall: PlanFloor = {
  id: "1", y: 0,
  slabs: [[22, across(22), RAKE[1], REAR + 10], [276, across(276), REAR + 10, 1605], [LOBBY[0], LOBBY[1], 1605, PLAZA]],
  canopy: [[22, across(22), 224, RAKE[1]]],
  walls: [
    { dir: "x", at: REAR + 10, from: 281, to: across(281), t: 20, openings: [{ kind: "door", a: REAR_DOOR[0], b: REAR_DOOR[1], head: HEAD }] },
    ...[281, across(281)].map((at) => ({ dir: "y" as const, at, from: 1462, to: 1615, t: 10 })),
    { dir: "x", at: 1615, from: LOBBY[0], to: LOBBY[1], t: 20, openings: [{ kind: "door", a: MOUTH[0], b: MOUTH[1], head: 2.6 }, shut(1230, 1290), shut(1350, 1410)] },
    ...LOBBY.map((at) => ({ dir: "y" as const, at, from: 1615, to: PLAZA, t: 12, openings: [shut(1800, 1906)] })),
    { dir: "x", at: PLAZA, from: LOBBY[0], to: LOBBY[1], t: 12, openings: [window(745, 972), window(1166, 1393), { kind: "exit", name: "Plaza doors", a: DOOR[0], b: DOOR[1], head: 2.7, glazed: true }] },
  ],
  prisms: [
    block([22, across(22), 519, RAKE[0]], FOOT, LOW, CARPET, SOLID),
    ...stage, ...shell, ...slattedWalls, ...organ, ...seatBacks,
  ],
  beams: [...carpet, ...baffles, ...reflectors.flatMap((r) => r.panels)],
  tubes: [...pipeTubes, ...lamps, ...handrails, ...reflectors.flatMap((r) => r.wires)],
  fixtures: [
    { rect: [22, across(22), RAKE[0], RAKE[1]], y: LOW, h: -LOW, color: CARPET, uphill: "bottom" },
    ...pipeMouths, ...sconces,
    // The doors from the wings into the corridor of the school, always shut.
    ...[[44, 47], [across(47), across(44)]].map(([a = 0, b = 0]) => box([a, b, 408, 512], 0, 2.25, WALNUT_DARK)),
    // Daylight behind the glass doors, and a mat inside them.
    box([DOOR[0], DOOR[1], PLAZA + 7, PLAZA + 8], 0, 3.2, [0.88, 0.87, 0.84, 1], "exteriorWindow"), box([DOOR[0], DOOR[1], PLAZA - 118, PLAZA - 8], 0.01, 0.022, [0.16, 0.16, 0.17, 1]),
  ],
  furniture: [
    ...seats,
    { kind: "sofa", at: [820, 1652], turn: 180, color: BENCH, trim: WALNUT }, { kind: "sofa", at: [1010, 1652], turn: 180, color: BENCH, trim: WALNUT },
    { kind: "sofa", at: [330, 2052], turn: 0, color: BENCH, trim: WALNUT }, { kind: "sofa", at: [520, 2052], turn: 0, color: BENCH, trim: WALNUT },
    { kind: "table", at: [340, 1655], size: [1.6, 0.6, 0.92], color: WALNUT }, { kind: "bin", at: [715, 1645] }, { kind: "roundTable", at: [610, 1870], size: [0.8, 0, 1.05], color: WALNUT },
  ],
  finish: { floor: { kind: "terrazzo" } },
  areas: [
    { rect: [44, across(44), BACK, 751], floor: { kind: "wood", color: PALE } }, { rect: [22, across(22), RAKE[0], REAR + 10], floor: { kind: "carpetTile", color: CARPET } },
    { rect: [282, across(282), REAR + 11, 1614], floor: { kind: "carpetTile", color: CARPET }, wall: { kind: "paint", color: CREAM }, base: { color: WALNUT_DARK }, ceiling: { kind: "plain", height: 2.9, lights: { kind: "can", every: [2, 2] } } },
    { rect: [LOBBY[0], LOBBY[1], 1616, PLAZA], wall: { kind: "paint", color: CREAM }, base: { color: WALNUT_DARK }, ceiling: { kind: "tile", height: 3.3, lights: { kind: "panel", every: [2.44, 2.44] } } },
  ],
  hideLamps: true,
  rooms: [{ name: "Lobby", at: [900, 1860] }, { name: "Sound lock", at: [557, 1548] }, { name: "Rear of the hall", at: [597, 1435] }],
  lights: [
    ...[280, MIDDLE, across(280)].flatMap((x) => [880, 1090, 1320].map((y): PlanPoint3 => [x, y, 6.2])), ...[400, across(400)].flatMap((x) => [430, 640].map((y): PlanPoint3 => [x, y, 6.6])),
    [MIDDLE, 1548, 2.7], ...[430, 860, 1290].map((x): PlanPoint3 => [x, 1860, 3.1]),
  ],
};

export const TURNER_HALL_INTERIOR: InteriorPlan = {
  slug: "turnerHall",
  buildingId: "way/256716167",
  landmark: "Blair School of Music",
  entranceNames: ["Turner Recital Hall"],
  grid: 7.6,
  elevation: 3700,
  storey: STOREY,
  frame: { px: [MIDDLE, BACK], uw: [-1115, -139], pxPerM: PX, top: "-u" },
  dimensions: { windowSill: 0.1 },
  windowPanelsByWidth: true,
  finish: { floor: CARPET, ceiling: BLACK, wall: DARK, door: WALNUT_DARK, stair: STEEL, rail: [0.2, 0.2, 0.21, 1] },
  lightColor: [1, 0.92, 0.78],
  floors: [hall],
};
