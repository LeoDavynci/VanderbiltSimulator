// Martha Rivers Ingram Hall: the lobby round it, 15 curved rows on a rake, and the stage.
// Plan pixels are those of the 2026 seating chart at 150 dpi, with the stage at the top. The left half is written out and mirrored.
// Heights are meters above row D and the lobby. The hall and stage follow the chart and a 2013 tour photo. No picture or plan of the
// lobby was found: its outline and glass come from the outside model, its finishes and furniture are inferred.
import type { PlanFurniture } from "../interiorFurniture";
import type { InteriorPlan, PlanBeam, PlanFixture, PlanFloor, PlanOpening, PlanPoint, PlanPoint3, PlanPrism, PlanRect, PlanTube, PlanWall } from "../interiorPlan";

type Color = readonly [number, number, number, number];
const PX = 46, STOREY = 10.5, MIDDLE = 649.5;
/** Every row is an arc about one point behind the stage, a row pitch apart. */
const CENTRE = -163, ROW_D = 632.4, PITCH = 46.73, LEGROOM = 31.7;
const STAGE = 0.9, HEAD = 2.35;
/** Inner and outer faces of the hall's side wall, and the inside line of the aisle along it. */
const WALL = 125, OUT = 80, AISLE = 165;
const REAR = 1204;

const CREAM: Color = [0.82, 0.76, 0.62, 1], TAN: Color = [0.62, 0.47, 0.27, 1], TAN_DARK: Color = [0.5, 0.37, 0.21, 1], GOLD: Color = [0.76, 0.69, 0.5, 1];
const CEILING: Color = [0.86, 0.79, 0.66, 1], BLACK: Color = [0.025, 0.025, 0.03, 1], STAGE_FLOOR: Color = [0.2, 0.18, 0.18, 1], TIER: Color = [0.4, 0.36, 0.3, 1], STEP: Color = [0.27, 0.24, 0.21, 1];
const CUSHION: Color = [0.8, 0.71, 0.56, 1], ARMS: Color = [0.45, 0.17, 0.08, 1], DOOR: Color = [0.24, 0.07, 0.055, 1], FRAME: Color = [0.13, 0.04, 0.035, 1];
const DRAPE: Color = [0.2, 0.165, 0.14, 1], DRAPE_DARK: Color = [0.145, 0.12, 0.105, 1], NIGHT: Color = [0.05, 0.06, 0.09, 1], NIGHT_DARK: Color = [0.03, 0.035, 0.055, 1];
const STEEL: Color = [0.3, 0.28, 0.26, 1], LAMP: Color = [1, 0.92, 0.74, 1], WHITE: Color = [0.88, 0.87, 0.84, 1];

/** Seats, half the angle the row covers in degrees, and its height. The chart gives the first two, the tour photo the last. */
const ROWS = {
  D: [36, 39.4, 0], E: [38, 38.6, 0.05], F: [33, 31.4, 0.15], G: [33, 28.5, 0.28], H: [34, 28.1, 0.57], J: [39, 30.6, 0.86], K: [40, 29.9, 1.16], L: [38, 27.7, 1.48],
  M: [40, 27.5, 1.8], N: [39, 26.3, 2.13], O: [37, 23.8, 2.49], P: [39, 24.1, 2.85], Q: [39, 22.9, 3.21], R: [36, 20.3, 3.53], S: [19, 0, 3.83],
} as const;
type Row = keyof typeof ROWS;
const NAMES = Object.keys(ROWS) as Row[];
const height = (row: Row): number => ROWS[row][2];
const radius = (row: Row): number => ROW_D + NAMES.indexOf(row) * PITCH;
const front = (row: Row): number => radius(row) - LEGROOM;
const onArc = (r: number, x: number, centre = CENTRE): number => centre + Math.sqrt(r * r - (x - MIDDLE) ** 2);

const across = (x: number): number => 2 * MIDDLE - x;
const mirrored = (points: readonly PlanPoint[]): PlanPoint[] => points.map(([x, y]) => [across(x), y]);
const both = (prisms: readonly PlanPrism[]): PlanPrism[] => prisms.flatMap((p) => [p, { ...p, points: mirrored(p.points) }]);
const bothBoxes = (boxes: readonly PlanFixture[]): PlanFixture[] => boxes.flatMap((b) => [b, { ...b, rect: [across(b.rect[1]), across(b.rect[0]), b.rect[2], b.rect[3]] as const }]);
const bothTubes = (tubes: readonly PlanTube[]): PlanTube[] => tubes.flatMap((t) => [t, { ...t, from: [across(t.from[0]), t.from[1], t.from[2]] as const, to: [across(t.to[0]), t.to[1], t.to[2]] as const }]);
const spread = (from: number, to: number, count: number): number[] => Array.from({ length: count }, (_, i) => from + (to - from) * i / (count - 1));
const corners = ([x0, x1, y0, y1]: PlanRect): PlanPoint[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const prism = (points: readonly PlanPoint[], from: number, to: number, color: Color, extra: Partial<PlanPrism> = {}): PlanPrism => ({ points, y: from, h: to - from, color, ...extra });
const block = (rect: PlanRect, from: number, to: number, color: Color, extra: Partial<PlanPrism> = {}): PlanPrism => prism(corners(rect), from, to, color, extra);
const box = (rect: PlanRect, from: number, to: number, color: Color, surface: PlanFixture["surface"] = "detail"): PlanFixture => ({ rect, y: from, h: to - from, color, surface });
const TREAD = { solid: true, tier: true } as const;

/** The strip between two curves from x0 to x1, in pieces about a meter wide so that each is convex. */
function strip(x0: number, x1: number, near: (x: number) => number, far: (x: number) => number, from: number, to: number, color: Color, extra: Partial<PlanPrism> = {}): PlanPrism[] {
  const xs = spread(x0, x1, Math.max(2, Math.round((x1 - x0) / PX) + 1));
  return xs.slice(1).map((b, i) => { const a = xs[i]!; return prism([[a, near(a)], [b, near(b)], [b, far(b)], [a, far(a)]], from, to, color, extra); });
}
const tread = (x0: number, x1: number, r0: number, r1: number, top: number, color = TIER): PlanPrism[] =>
  strip(x0, x1, (x) => onArc(r0, x), (x) => onArc(r1, x), 0, top, color, TREAD);

// The rake -----------------------------------------------------------------------------------------------------------

/** The level floor inside each front double door, where wheelchairs stand. Rows G and H stop at its edge. */
const PAD = 245;
/** The side aisles climb in half steps. Where each step starts, and its height: level with the row beside it, and in front of every door. */
const AISLE_STEPS: readonly (readonly [number, number])[] = [
  [501, 0.33], [514, 0.51], [527, 0.69], [540, height("J")], [560, 1.01], [574, height("K")], [604, 1.32], [618, height("L")], [673, 1.64], [687, height("M")], [722, 1.97], [736, height("N")],
  [767, 2.31], [781, height("O")], [832, 2.67], [846, height("P")], [878, 3.03], [892, height("Q")], [929, 3.37], [943, height("R")], [997, 3.68], [1011, height("S")],
];
const rake: PlanPrism[] = [
  ...tread(WALL, across(WALL), front("E"), front("F"), height("E")),
  ...tread(WALL, across(WALL), front("F"), front("G"), height("F")),
  ...tread(PAD, across(PAD), front("G"), front("H"), height("G")), ...tread(PAD, across(PAD), front("H"), front("J"), height("H")),
  ...both([
    ...tread(AISLE, PAD, front("G"), front("J"), height("F")),
    prism([[WALL, onArc(front("G"), WALL)], [AISLE, onArc(front("G"), AISLE)], [AISLE, 516.5], [WALL, 516.5]], 0, height("F"), TIER, TREAD),
    ...tread(PAD - 26, PAD, front("H"), front("J"), 0.36, STEP), // half way up to row H
    ...AISLE_STEPS.map(([from, top], i) => block([WALL, AISLE, from, AISLE_STEPS[i + 1]?.[0] ?? REAR], 0, top, STEP, TREAD)),
  ]),
  ...NAMES.slice(NAMES.indexOf("J"), -1).flatMap((row, i, rows) => tread(AISLE, across(AISLE), front(row), front(rows[i + 1] ?? "S"), height(row))),
  ...strip(AISLE, across(AISLE), (x) => onArc(front("S"), x), () => REAR, 0, height("S"), TIER, TREAD),
];

const DEG = Math.PI / 180;
const seat = (row: Row, angle: number): PlanFurniture => ({
  kind: "theaterSeat", at: [MIDDLE + radius(row) * Math.sin(angle * DEG), CENTRE + radius(row) * Math.cos(angle * DEG)], turn: -angle, rise: height(row), color: CUSHION, trim: ARMS,
});
const seats: PlanFurniture[] = [
  ...NAMES.slice(0, -1).flatMap((row) => { const [count, half] = ROWS[row]; return spread(-half, half, count).map((angle) => seat(row, angle)); }),
  ...spread(-13.63, -6.94, 7).map((angle) => seat("S", angle)), ...spread(7.12, 19.63, 12).map((angle) => seat("S", angle)), // the sound desk stands between them
];

/** Side wall from the stage to the back in flat facets: from and to along the wall, how far each end stands out, and the underside. */
const FACETS = [[180, 420, 224, 164, 3.7], [420, 612, 178, 158, 3.7], [612, 775, 159, 153, 4.6], [775, 940, 156, 149, 5.4], [940, 1192, 151, 144, 6.62]] as const;
const FACET_TOP = 9;

// Stage --------------------------------------------------------------------------------------------------------------

const PLASTER = 136, BACK = -278, EDGE = 251, PIT = 281.5, PIT_RADIUS = 593;
const STAGE_SIDE = 40, STEPS = 4;
/** A curtain in folds along x. */
const folds = (x0: number, x1: number, y: number, from: number, to: number, [near, far]: readonly [Color, Color], width = 20): PlanPrism[] => {
  const xs = spread(x0, x1, Math.round((x1 - x0) / width) + 1);
  return xs.slice(1).map((b, i) => block([xs[i]!, b, y - (i % 2 ? 4 : 7), y], from, to, i % 2 ? far : near));
};
const stage: PlanPrism[] = [
  block([STAGE_SIDE, across(STAGE_SIDE), BACK, 177], 0, STAGE, STAGE_FLOOR, TREAD), block([WALL, across(WALL), 177, EDGE], 0, STAGE, STAGE_FLOOR, TREAD),
  ...strip(PIT, across(PIT), () => EDGE, (x) => onArc(PIT_RADIUS, x), 0, STAGE, STAGE_FLOOR, TREAD), // the lift over the pit, level with the stage
  ...both([
    // Steps up from the front corners of the house.
    ...Array.from({ length: STEPS }, (_, i) => block([170, 284, EDGE, EDGE + (STEPS - i) * 12], 0, STAGE * (i + 1) / (STEPS + 1), STEP, TREAD)),
    // The solid corner under the wall boxes, then the proscenium wall and its slightly convex pylon.
    prism([[WALL, 248], [205, 248], [WALL, 400]], 0, FACETS[0][4], CREAM, { solid: true }),
    block([222, 232, 134, 156], STAGE, STOREY - 0.16, BLACK, { solid: true }),
    prism([[231, 133], [266, 130], [303, 129], [340, 130], [374, 133], [374, 155], [340, 158], [303, 159], [266, 158], [231, 155]], STAGE, STOREY - 0.16, GOLD, { solid: true }),
    ...folds(225, 385, 96, STAGE, 10.2, [NIGHT, NIGHT_DARK]), ...folds(130, 340, -40, STAGE, 10.2, [NIGHT, NIGHT_DARK]), ...folds(130, 340, -165, STAGE, 10.2, [NIGHT, NIGHT_DARK]),
  ]),
  ...folds(376, across(376), 128, 9.75, STOREY - 0.16, [TAN, TAN_DARK]),
  // Gold panels under a dark drop across the back.
  ...spread(330, across(330), 10).slice(1).map((x, i, xs) => { const a = xs[i - 1] ?? 330; return prism([[a, -266], [x, -266], [x, -258], [(a + x) / 2, -254], [a, -258]], STAGE, 3.7, GOLD, { solid: true }); }),
  ...folds(STAGE_SIDE + 10, across(STAGE_SIDE + 10), -262, 3.7, 10.2, [NIGHT, NIGHT_DARK], 40),
];

/** A grand piano with its lid shut, and the keys on the left. */
const PIANO = { at: [905, -75], legs: [[10, 8], [10, 61], [88, 14]] } as const;
const pianoPart = (points: readonly PlanPoint[], from: number, to: number, color: Color, solid = false): PlanPrism =>
  prism(points.map(([x, y]): PlanPoint => [PIANO.at[0] + x, PIANO.at[1] + y]), STAGE + from, STAGE + to, color, solid ? { solid } : {});
const pianoCase: PlanPoint[] = [[12, 0], [101, 0], [101, 22], [88, 45], [62, 62], [40, 69], [12, 69]];
const piano: PlanPrism[] = [
  pianoPart(pianoCase, 0.62, 0.96, [0.05, 0.045, 0.045, 1], true), pianoPart(pianoCase.map(([x, y]) => [x + (x > 50 ? 1 : 0), y]), 0.96, 0.99, [0.09, 0.08, 0.08, 1]),
  pianoPart(corners([0, 12, 0, 69]), 0.6, 0.7, [0.05, 0.045, 0.045, 1], true), pianoPart(corners([1.5, 8, 4, 65]), 0.7, 0.72, [0.92, 0.91, 0.86, 1]), pianoPart(corners([5, 8, 5, 64]), 0.72, 0.735, BLACK),
];

// Walls and ceilings of the house ------------------------------------------------------------------------------------

const face = ([y0, y1, x0, x1]: (typeof FACETS)[number], y: number, out: number): PlanPoint => [x0 + (x1 - x0) * (y - y0) / (y1 - y0) + out, y];
const upperWalls: PlanPrism[] = both([
  ...FACETS.map((f) => prism([[WALL, f[0]], face(f, f[0], 0), face(f, f[1], 0), [WALL, f[1]]], f[4], FACET_TOP, TAN)),
  // Dark slots for the side lights.
  ...([[FACETS[0], 283, 328], [FACETS[1], 500, 545]] as const).map(([f, a, b]) => prism([face(f, a, -6), face(f, a, 1), face(f, b, 1), face(f, b, -6)], 4.8, 8.1, BLACK)),
]);
/** The underside of the boxes climbs with the seats. */
const slopes: PlanBeam[] = [1, -1].map((side) => {
  const at = (x: number, y: number, h: number): PlanPoint3 => [side > 0 ? x : across(x), y, h];
  return { from: at(140, 606, 4.38), to: at(126, 1192, 7.22), size: [40 / PX, 1.3], color: TAN };
});

const [GALLERY, SOFFIT] = [905, 8.7];
const panel = (y0: number, y1: number, bottom: number): PlanPrism[] =>
  strip(180, across(180), (x) => onArc(y0 + 2200, x, -2200), (x) => onArc(y1 + 2200, x, -2200), bottom, bottom + 0.14, CEILING);
const overhead: PlanPrism[] = [
  ...panel(205, 355, 9.7), ...panel(390, 610, 9.5),
  block([WALL + 1, across(WALL + 1), GALLERY, REAR - 8], SOFFIT, SOFFIT + 0.4, CEILING),
];
const downlight = (x: number, y: number, h: number, radius = 0.09): PlanTube => ({ from: [x, y, h + 0.01], to: [x, y, h - 0.02], radius, color: LAMP, glow: true });
const pendant = (x: number, y: number): PlanTube[] => [{ from: [x, y, 9.3], to: [x, y, 8.95], radius: 0.08, color: STEEL }, downlight(x, y, 8.94, 0.065)];
const ceilingLights: PlanTube[] = [
  ...spread(260, across(260), 6).flatMap((x) => [downlight(x, 235, 9.7), downlight(x + 30, 300, 9.7), downlight(x, 430, 9.5), downlight(x - 25, 545, 9.5)]),
  ...[650, 710, 770, 830, 885].flatMap((y, i) => spread(250 + (i % 2) * 45, across(250 + (i % 2) * 45), 8).flatMap((x) => pendant(x, y))),
  ...spread(240, across(240), 10).flatMap((x) => [downlight(x, 960, SOFFIT), downlight(x, 1090, SOFFIT)]),
];

/** The upper side doors are shut: from and to along the wall, and the height of the floor they open on. The last one is the way on from the apron. */
const UPPER_DOORS = [[622, 670, height("L")], [781, 829, height("O")], [948, 996, height("R")], [1097, 1145, height("S")], [185, 225, STAGE]] as const;
const shutDoors: PlanFixture[] = bothBoxes(UPPER_DOORS.flatMap(([a, b, y]) => [
  box([WALL, WALL + 2.5, a - 4, b + 4], y, y + HEAD + 0.09, FRAME), box([WALL, WALL + 4, a, b], y, y + HEAD, DOOR), box([WALL, WALL + 6, a + 6, b - 6], y + 1, y + 1.05, STEEL),
]));

const rail = (from: PlanPoint3, to: PlanPoint3): PlanTube => ({ from, to, radius: 0.022, color: STEEL });
const handrails: PlanTube[] = bothTubes([
  // Along the wall between the doors.
  ...([[506, 616, 0.15, 1.48], [676, 775, 1.48, 2.49], [835, 942, 2.49, 3.53], [1002, 1091, 3.53, 3.83]] as const).map(([a, b, low, high]) => rail([WALL + 4, a, low + 0.92], [WALL + 4, b, high + 0.92])),
  // Beside the stage steps.
  rail([283, 298, 1.05], [283, 253, 1.85]), rail([283, 298, 0], [283, 298, 1.05]), rail([283, 253, STAGE], [283, 253, 1.85]),
]);
const GUARD = { cap: STEEL, post: STEEL, band: STEEL, grip: 0.05 } as const;
const arcLine = (r: number, x0: number, x1: number): PlanPoint[] => spread(x0, x1, 3).map((x) => [x, onArc(r, x)]);
const guards = [arcLine(front("J") + 2, 172, PAD), arcLine(front("G") - 3, 184, 250)].flatMap((points, i) =>
  [points, mirrored(points)].map((line) => ({ ...GUARD, points: line, y: i ? height("F") : height("J") })));

// Lobby --------------------------------------------------------------------------------------------------------------

const [PLAZA, PARKING, NORTH] = [1956, -224.5, 1378];
const GLASS_HEAD = 8.8;
const T = 12;
const glazing = (...bays: readonly (readonly [number, number])[]): PlanOpening[] => bays.map(([a, b]) => ({ kind: "exteriorWindow", a, b, head: GLASS_HEAD }));
const [PLAZA_DOOR, PARKING_DOOR] = [[1139, 1249], [752.4, 844.4]] as const;
const hallWall = (at: number): PlanWall => ({ dir: "y", at, from: 155.5, to: 1235.5, t: WALL - OUT, openings: [{ kind: "door", a: 412, b: 499, head: HEAD }] });
const walls: PlanWall[] = [
  hallWall((OUT + WALL) / 2), hallWall(across((OUT + WALL) / 2)), { dir: "x", at: 1235.5, from: (OUT + WALL) / 2, to: across((OUT + WALL) / 2), t: 63 },
  // Stage house.
  { dir: "x", at: BACK, from: STAGE_SIDE, to: across(STAGE_SIDE), t: T }, ...[STAGE_SIDE, across(STAGE_SIDE)].map((at): PlanWall => ({ dir: "y", at, from: BACK, to: 155.5, t: T })),
  { dir: "x", at: 155.5, from: STAGE_SIDE, to: 222, t: 43 }, { dir: "x", at: 155.5, from: across(222), to: across(STAGE_SIDE), t: 43 },
  // Glass on three sides of the lobby, brick boxes closing its two ends.
  { dir: "y", at: PLAZA, from: 453, to: NORTH, t: T, openings: [...glazing([470, 790], [806, 1125], [1263, 1364]), { kind: "exit", name: "Plaza doors", a: PLAZA_DOOR[0], b: PLAZA_DOOR[1], glazed: true, out: "right" }] },
  { dir: "y", at: PARKING, from: 495, to: NORTH, t: T, openings: [...glazing([510, 738], [858, 1105], [1121, 1364]), { kind: "exit", name: "East lobby doors", a: PARKING_DOOR[0], b: PARKING_DOOR[1], glazed: true, out: "left" }] },
  { dir: "x", at: NORTH, from: PARKING, to: PLAZA, t: T, openings: glazing(...spread(PARKING + 14, PLAZA + 2, 8).slice(1).map((b, i, ends) => [ends[i - 1] ?? PARKING + 14, b - 16] as const)) },
  { dir: "x", at: 453, from: 1330, to: PLAZA, t: T }, { dir: "y", at: 1330, from: 395, to: 453, t: T }, { dir: "x", at: 395, from: across(OUT), to: 1330, t: T },
  { dir: "x", at: 495, from: PARKING, to: -31, t: T }, { dir: "y", at: -31, from: 395, to: 495, t: T }, { dir: "x", at: 395, from: -31, to: OUT, t: T },
];

const lobbyFixtures: PlanFixture[] = [
  // Daylight behind the glass doors.
  box([PLAZA + 7, PLAZA + 8, ...PLAZA_DOOR], 0, STOREY - 0.2, WHITE, "exteriorWindow"), box([PARKING - 8, PARKING - 7, ...PARKING_DOOR], 0, STOREY - 0.2, WHITE, "exteriorWindow"),
  // Mats, and the front doors of the hall standing open against the corridor.
  box([PLAZA - 120, PLAZA - 8, PLAZA_DOOR[0] - 8, PLAZA_DOOR[1] + 8], 0.01, 0.022, [0.16, 0.16, 0.17, 1]), box([PARKING + 8, PARKING + 100, PARKING_DOOR[0] - 8, PARKING_DOOR[1] + 8], 0.01, 0.022, [0.16, 0.16, 0.17, 1]),
  ...bothBoxes([box([OUT - 44, OUT - 1, 407, 410], 0.02, HEAD, DOOR), box([OUT - 44, OUT - 1, 501, 504], 0.02, HEAD, DOOR)]),
  // A short slope through each thick wall up to the level floor inside.
  { rect: [OUT, WALL, 412, 499], y: 0, h: height("F"), color: STEP, uphill: "right" }, { rect: [across(WALL), across(OUT), 412, 499], y: 0, h: height("F"), color: STEP, uphill: "left" },
];
const BENCH: Color = [0.33, 0.27, 0.23, 1], OAK: Color = [0.55, 0.36, 0.2, 1];
const lobbyFurniture: PlanFurniture[] = [
  { kind: "sofa", at: [1246, 760], turn: 90, color: BENCH, trim: OAK }, { kind: "sofa", at: [1246, 930], turn: 90, color: BENCH, trim: OAK },
  { kind: "sofa", at: [1600, 484], turn: 180, color: BENCH, trim: OAK }, { kind: "table", at: [1420, 486], size: [2.4, 0.75, 0.92], color: OAK },
  { kind: "roundTable", at: [1700, 760], size: [0.8, 0, 1.05], color: OAK }, { kind: "roundTable", at: [1580, 930], size: [0.8, 0, 1.05], color: OAK }, { kind: "bin", at: [1240, 1070] },
  { kind: "sofa", at: [52, 700], turn: 270, color: BENCH, trim: OAK }, { kind: "sofa", at: [52, 950], turn: 270, color: BENCH, trim: OAK }, { kind: "bin", at: [56, 1090] },
];

const hall: PlanFloor = {
  id: "1", y: 0,
  slabs: [
    [OUT, across(OUT), PLASTER, 1267], [STAGE_SIDE, across(STAGE_SIDE), BACK, PLASTER], [across(OUT), PLAZA, 453, NORTH], [across(OUT), 1330, 395, 453],
    [PARKING, OUT, 495, NORTH], [-31, OUT, 395, 495], [OUT, across(OUT), 1267, NORTH],
  ],
  walls,
  prisms: [
    ...rake, ...stage, ...piano, ...upperWalls, ...overhead,
    ...folds(WALL + 1, across(WALL + 1), REAR, height("S"), SOFFIT, [DRAPE, DRAPE_DARK], 24),
  ],
  beams: slopes,
  tubes: [
    ...ceilingLights, ...handrails, ...PIANO.legs.map(([x, y]): PlanTube => ({ from: [PIANO.at[0] + x, PIANO.at[1] + y, STAGE], to: [PIANO.at[0] + x, PIANO.at[1] + y, STAGE + 0.62], radius: 0.05, color: BLACK })),
    // Two pipes of stage lights.
    ...[40, -110].flatMap((y): PlanTube[] => [
      { from: [240, y, 8.9], to: [across(240), y, 8.9], radius: 0.03, color: STEEL },
      ...spread(300, across(300), 9).flatMap((x, i): PlanTube[] => [{ from: [x, y, 8.85], to: [x, y - 9, 8.5], radius: 0.1, endRadius: 0.13, color: BLACK }, ...(i % 4 ? [] : [downlight(x, y - 9, 8.5, 0.11)])]),
    ]),
  ],
  guards,
  fixtures: [
    ...shutDoors, ...lobbyFixtures,
    // The low wall round the sound desk.
    box([541, 782, 1095, 1103], height("S"), 4.8, FRAME, "solid"), box([774, 782, 1103, 1150], height("S"), 4.8, FRAME, "solid"),
    box([610, 700, 1110, 1132], height("S") + 0.74, height("S") + 0.86, BLACK),
  ],
  furniture: [
    ...seats, ...lobbyFurniture, { kind: "stool", at: [PIANO.at[0] - 26, PIANO.at[1] + 34], size: [0.42, 0, 0.48], turn: 90, trim: BLACK, rise: STAGE },
    { kind: "table", at: [655, 1122], size: [2.4, 0.7], rise: height("S"), color: FRAME }, { kind: "officeChair", at: [655, 1152], rise: height("S") },
  ],
  finish: {
    floor: { kind: "terrazzo" }, wall: { kind: "paint", color: [0.86, 0.83, 0.76, 1] }, base: { color: FRAME },
    ceiling: { kind: "plain", height: 9.2, lights: { kind: "can", every: [2.6, 2.6] } },
  },
  areas: [
    // One pixel of overlap: areas that share an edge exactly confuse the wall finish.
    { rect: [STAGE_SIDE - T, across(STAGE_SIDE - T), BACK - T, 178], floor: false, wall: { kind: "paint", color: NIGHT }, base: false, ceiling: { kind: "plain", height: 10.3, color: BLACK } },
    { rect: [OUT + 1, across(OUT + 1), 177, 1266], floor: false, wall: { kind: "paint", color: CREAM }, base: false, bands: [{ color: BLACK, from: FACET_TOP, to: STOREY }], ceiling: { kind: "plain", height: 10.3, color: BLACK } },
  ],
  hideLamps: true,
  rooms: [
    { name: "Plaza lobby", at: [1550, 1000] }, { name: "East lobby", at: [-90, 850] }, { name: "North lobby", at: [650, 1322] }, { name: "Front rows", at: [150, 455] },
    { name: "Rear of the hall", at: [400, 1170] }, { name: "Stage", at: [MIDDLE, 40] },
  ],
  lights: [
    ...[300, MIDDLE, across(300)].flatMap((x) => [330, 560, 790, 1040].map((y): PlanPoint3 => [x, y, 7.4])), ...[400, across(400)].flatMap((x) => [10, -170].map((y): PlanPoint3 => [x, y, 7.6])),
    ...[1430, 1760].flatMap((x) => [640, 960, 1290].map((y): PlanPoint3 => [x, y, 6])), ...[240, MIDDLE, 1060].map((x): PlanPoint3 => [x, 1322, 6]), ...[640, 960, 1290].map((y): PlanPoint3 => [-80, y, 6]),
  ],
};

export const INGRAM_HALL_INTERIOR: InteriorPlan = {
  slug: "ingramHall",
  buildingId: "way/256716252",
  landmark: "Martha River Ingram Center for the Performing Arts",
  grid: 7.6,
  elevation: 3600,
  storey: STOREY,
  frame: { px: [MIDDLE, PLASTER], uw: [-1090.5, -103], pxPerM: PX, top: "-u" },
  dimensions: { windowSill: 0.5 },
  windowRows: 3,
  windowPanelsByWidth: true,
  finish: { floor: TIER, ceiling: WHITE, wall: CREAM, door: DOOR, stair: STEEL, rail: [0.2, 0.2, 0.21, 1] },
  lightColor: [1, 0.92, 0.78],
  floors: [hall],
};
