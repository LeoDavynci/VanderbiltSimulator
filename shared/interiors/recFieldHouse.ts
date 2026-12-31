// The Recreation and Wellness Center field house: one clear span hall over an indoor football field, with a brown track round it.
// Shell from shared/fitRecCenter.ts. Heights, doors, windows, trusses and lights measured from a 2014 panorama taken at midfield.
// The rooms behind the shut doors, the upper gallery and the booth are scenery: nobody can get to them.
import { gridPoint } from "../grid";
import type { InteriorPlan, PlanBackdrop, PlanBeam, PlanFixture, PlanOpening, PlanPoint, PlanPoint3, PlanPrism, PlanRect, PlanWall } from "../interiorPlan";
import { frame, paintLine, paintRect, paintText, type Pt } from "../sportsKit";
import { VEE_ASPECT, VEE_COLORS, VEE_OUTLINE } from "../veeMark";

type Color = PlanFixture["color"];
type Span = readonly [number, number];

// Everything below is in grid meters (u north, w east). The plan is drawn at ten pixels to the meter with north at the top.
const GRID = 6.1, MID_U = -939.3, RIDGE_W = -372.8, ORIGIN = 1000, SCALE = 10;
const px = (n: number): number => Math.round((ORIGIN + n * SCALE) * 1000) / 1000;
const X = (w: number): number => px(w - RIDGE_W), Y = (u: number): number => px(MID_U - u);
const at = (u: number, w: number): PlanPoint => [X(w), Y(u)];
const at3 = (u: number, w: number, y: number): PlanPoint3 => [X(w), Y(u), y];
const rect = (u: Span, w: Span): PlanRect => [X(w[0]), X(w[1]), Y(u[1]), Y(u[0])];
const count = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

// Shell
const SOUTH = -1008.7, NORTH = -869.9, WEST = -412, EAST = -332.4;
const RIDGE = 22.4, EAVE = 10.8, PITCH = (RIDGE - EAVE) / (RIDGE_W - WEST);
export const roofAt = (w: number): number => RIDGE - Math.abs(w - RIDGE_W) * PITCH;
const BAY = 11.62, BAYS = 12;
/** The eleven lines between the end walls that carry a roof truss. */
const FRAMES = count(BAYS - 1).map((i) => MID_U + (i - 5) * BAY);
const T = 4, FACE = T / 2 / SCALE; // wall thickness in pixels, and from its middle to its face in meters
/** Store rooms fill both ends of the east side out to the columns, and hide the ends of the glass. */
const COLUMN_W = -336.7, STORE_W = -337, STORES: readonly Span[] = [[SOUTH, FRAMES[2]!], [FRAMES[8]!, NORTH]];
/** Top of the wall under the gable glass, stepping down from west to east in whole panes: [starts at w, height]. */
const PANE = 2.45, ROW = 1.55;
export const SILLS: readonly Span[] = [[WEST, 10.3], [RIDGE_W - 7 * PANE, 9.3], [RIDGE_W - 3 * PANE, 8.8], [RIDGE_W + 5 * PANE, 7.6], [RIDGE_W + 7 * PANE, 7.1]];
const sillAt = (w: number): number => SILLS.filter(([from]) => from <= w + 1e-6).at(-1)![1];
const DECK = 6.6, GALLERY: Span = [-939.8, -888], BOOTH: Span = [-888, -876], GALLERY_BACK = -417.2, SOFFIT = 9.6;

const CREAM: Color = [0.86, 0.81, 0.69, 1], TRIM: Color = [0.8, 0.75, 0.63, 1], TAN: Color = [0.62, 0.51, 0.38, 1], WHITE: Color = [0.93, 0.94, 0.93, 1];
const STEEL: Color = [0.9, 0.9, 0.87, 1], ROOF: Color = [0.74, 0.72, 0.64, 1], METAL: Color = [0.66, 0.68, 0.7, 1], DARK: Color = [0.07, 0.075, 0.085, 1], LAMP: Color = [1, 1.12, 1.45, 1];
// LAMP passes 1 on purpose: the shared lamp material is warm, and these fixtures are white.
const DOOR: Color = [0.5, 0.42, 0.29, 1], SHUTTER: Color = [0.78, 0.77, 0.71, 1], JOINT: Color = [0.62, 0.61, 0.55, 1], DAYLIGHT: Color = [0.72, 0.82, 0.9, 1], BLUE: Color = [0.32, 0.5, 0.68, 1];
const TRACK: Color = [0.42, 0.29, 0.21, 1], LANE: Color = [0.3, 0.2, 0.15, 1], TURF: Color = [0.13, 0.33, 0.11, 1], END_ZONE: Color = [0.07, 0.08, 0.1, 1], PAINT: Color = [0.92, 0.93, 0.9, 1];
const hex = (c: string): Color => [parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255, 1];

const box = (u: Span, w: Span, y: Span, color: Color, surface?: PlanFixture["surface"]): PlanFixture => ({ rect: rect(u, w), y: y[0], h: y[1] - y[0], color, surface });
const block = (u: Span, w: Span, y: Span, color: Color): PlanPrism => ({ points: [at(u[0], w[0]), at(u[1], w[0]), at(u[1], w[1]), at(u[0], w[1])], y: y[0], h: y[1] - y[0], color, solid: true });
const beam = (from: PlanPoint3, to: PlanPoint3, size: Span, color: Color): PlanBeam => ({ from, to, size, color });

// Walls ---------------------------------------------------------------------------------------------------------------------------
const shut = (a: number, b: number): PlanOpening => ({ kind: "shut", a, b });
const doorsU = (...spans: Span[]): PlanOpening[] => spans.map(([a, b]) => shut(Y(b), Y(a)));
const doorsW = (...spans: Span[]): PlanOpening[] => spans.map(([a, b]) => shut(X(a), X(b)));
const wallU = (w: number, [a, b]: Span, height: number, openings: PlanOpening[] = []): PlanWall => ({ dir: "y", at: X(w), from: Y(b), to: Y(a), t: T, height, openings });
const wallW = (u: number, [a, b]: Span, height: number, openings: PlanOpening[] = []): PlanWall => ({ dir: "x", at: Y(u), from: X(a), to: X(b), t: T, height, openings });

const WEST_DOORS: readonly Span[] = [[-1003.5, -1002.5], [-943.7, -941.3], [-922.4, -921.4], [-886.8, -885.8], [-878.6, -876.2], [-874.8, -872.4]];
const doorsIn = ([a, b]: Span): Span[] => WEST_DOORS.filter(([from, to]) => from > a && to < b);
const STORE_DOORS: readonly (readonly Span[])[] = [[[-992.4, -990], [-988.4, -987.4]], [[-891.4, -890.4], [-888.8, -886.4]]];
const gable = (u: number, openings: PlanOpening[]): PlanWall[] => SILLS.map(([from, height], i) => {
  const to = SILLS[i + 1]?.[0] ?? EAST;
  return wallW(u, [from, to], height, openings.filter((o) => o.a >= X(from) && o.b <= X(to)));
});
const SIDE = EAVE + 0.4; // just through the roof, so no daylight shows along the eaves
const BAY_WINDOWS = FRAMES.slice(2, 8).map((u): PlanOpening => ({ kind: "window", a: Y(u + BAY - 0.9), b: Y(u + 0.9) }));
const walls: PlanWall[] = [
  ...gable(SOUTH, [...doorsW([-405.4, -403], [-342.4, -340]), { kind: "exit", name: "South doors", a: X(-366.4), b: X(-364.4) }]),
  ...gable(NORTH, doorsW([-379.8, -377.4], [-342.4, -340])),
  wallU(WEST, [SOUTH, GALLERY[0]], SIDE, doorsU(...doorsIn([SOUTH, GALLERY[0]]))),
  wallU(WEST, GALLERY, DECK, doorsU(...doorsIn(GALLERY))),
  wallU(WEST, [GALLERY[1], NORTH], SIDE, doorsU(...doorsIn([GALLERY[1], NORTH]))),
  // The doors stand at the foot of the wall and the windows over them, so the wall is two lines here: one opening cannot sit over another.
  wallU(EAST, [FRAMES[2]!, FRAMES[8]!], SIDE, BAY_WINDOWS),
  ...STORES.flatMap((u, i): PlanWall[] => {
    const inner = u[0] === SOUTH ? u[1] : u[0];
    return [wallU(STORE_W, u, roofAt(STORE_W) + 0.2, doorsU(...STORE_DOORS[i]!)), wallW(inner, [STORE_W, EAST], roofAt(STORE_W) + 0.2)];
  }),
];

// Roof ----------------------------------------------------------------------------------------------------------------------------
const CHORD = 0.4, DEPTH = 1.9, KNEE = 31; // top chord under the roof, depth of the truss, and where its foot turns down to the wall
const truss = (u: number): PlanBeam[] => ([[WEST + FACE, 8.6], [COLUMN_W, 8.6]] as const).flatMap(([foot, footY]) => {
  const side = Math.sign(foot - RIDGE_W), panels = 10;
  const top = (d: number): PlanPoint3 => at3(u, RIDGE_W + side * d, RIDGE - d * PITCH - CHORD);
  const low = (d: number): PlanPoint3 => at3(u, RIDGE_W + side * d, RIDGE - d * PITCH - CHORD - DEPTH);
  return [
    beam(top(0), top(Math.abs(foot - RIDGE_W)), [0.3, 0.3], STEEL), beam(low(0), low(KNEE), [0.24, 0.24], STEEL), beam(low(KNEE), at3(u, foot, footY), [0.24, 0.24], STEEL),
    ...count(panels).flatMap((i) => {
      const a = i * KNEE / panels, b = (i + 1) * KNEE / panels, m = (a + b) / 2;
      return [beam(low(a), top(m), [0.13, 0.13], STEEL), beam(top(m), low(b), [0.13, 0.13], STEEL)];
    }),
  ];
});
const roof: PlanBeam[] = [
  // The two slopes. They run on a little past the walls and close the hall.
  ...[WEST - 0.6, EAST + 0.6].map((w) => beam(at3(MID_U, w, roofAt(w) + 0.1), at3(MID_U, RIDGE_W, RIDGE + 0.1), [NORTH - SOUTH + 1, 0.2], ROOF)),
  ...count(15).map((i) => (i - 7) * 5).map((d) => beam(at3(SOUTH, RIDGE_W + d, roofAt(RIDGE_W + d) - 0.14), at3(NORTH, RIDGE_W + d, roofAt(RIDGE_W + d) - 0.14), [0.16, 0.26], STEEL)),
  ...FRAMES.flatMap(truss),
];
/** Bright pairs in two long rows under the middle of each slope, and single fixtures nearer the walls. They only glow: `lights` does the lighting. */
const lamps: PlanFixture[] = count(BAYS).flatMap((i) => {
  const start = MID_U + (i - 6) * BAY;
  return [
    ...[-22, 22].flatMap((d) => [1, 2, 3].flatMap((k) => [-0.45, 0.45].map((s) => {
      const u = start + k * BAY / 4, w = RIDGE_W + d + s;
      return box([u - 0.75, u + 0.75], [w - 0.3, w + 0.3], [14.75, 14.85], LAMP, "glow");
    }))),
    ...[-35, -29, 30, 34].flatMap((d) => [0.3, 0.7].map((k) => {
      const u = start + k * BAY, w = RIDGE_W + d, y = roofAt(w) - 0.75;
      return box([u - 0.6, u + 0.6], [w - 0.25, w + 0.25], [y, y + 0.08], LAMP, "glow");
    })),
  ];
});

// End walls: glass over a cream wall with pilasters and a ledge ----------------------------------------------------------------------
const PILASTERS = count(9).map((i) => RIDGE_W + (i - 4.5) * 8.1);
const STRIPS = count(30).map((i): Span => [RIDGE_W + (i - 16) * PANE, RIDGE_W + (i - 15) * PANE]).map(([a, b]): Span => [Math.max(a, WEST), Math.min(b, STORE_W + FACE)]).filter(([a, b]) => b - a > 0.01);
const gableGlass = (u: number): PlanFixture[] => STRIPS.map(([a, b]) =>
  box([u - 0.03, u + 0.03], [a, b], [sillAt(a), Math.max(roofAt(a), roofAt(b), a < RIDGE_W && b > RIDGE_W ? RIDGE : 0)], [1, 1, 1, 1], "glass"));
/** `into` points from the wall into the hall along u. */
const gableTrim = (u: number, into: 1 | -1): PlanFixture[] => {
  const proud = (d: number): Span => into > 0 ? [u + FACE, u + FACE + d] : [u - FACE - d, u - FACE];
  return [
    ...PILASTERS.map((w) => box(proud(0.3), [w - 0.3, w + 0.3], [0, sillAt(w)], TRIM)),
    box(proud(0.35), [WEST + FACE, STORE_W], [5.7, 6.5], CREAM),
    ...SILLS.map(([from, y], i) => box(proud(0.12), [from, SILLS[i + 1]?.[0] ?? STORE_W], [y - 0.1, y + 0.03], TRIM)),
    box(proud(0.1), [WEST + FACE, RIDGE_W - 7 * PANE], [8.3, 8.4], TRIM),
  ];
};
const gableBars = (u: number): PlanBeam[] => [
  ...STRIPS.slice(1).map(([w]) => beam(at3(u, w, sillAt(w)), at3(u, w, roofAt(w)), [0.07, 0.12], METAL)),
  ...PILASTERS.map((w) => beam(at3(u, w, sillAt(w)), at3(u, w, roofAt(w)), [0.3, 0.3], TRIM)),
  ...count(10).map((i) => SILLS.at(-1)![1] + (i + 0.5) * ROW).flatMap((y) => {
    const half = (RIDGE - y) / PITCH, from = Math.max(RIDGE_W - half, SILLS.find(([, sill]) => sill < y)![0]), to = Math.min(RIDGE_W + half, STORE_W);
    return to > from ? [beam(at3(u, from, y), at3(u, to, y), [0.1, 0.08], METAL)] : [];
  }),
];

// Sides ---------------------------------------------------------------------------------------------------------------------------
const westFace = WEST + FACE, storeFace = STORE_W - FACE;
/** A shutter hung on the inside of a wall, with its slats. */
const shutter = (span: Span, height: number, face: (d: number) => { u?: Span; w?: Span }): PlanFixture[] => {
  const put = (d: number, y: Span, color: Color): PlanFixture => { const f = face(d); return box(f.u ?? span, f.w ?? span, y, color); };
  return [put(0.12, [0, height], SHUTTER), put(0.22, [height, height + 0.3], TRIM), ...count(8).map((i) => put(0.17, [(i + 1) * height / 9 - 0.015, (i + 1) * height / 9 + 0.015], JOINT))];
};
const louvre = (u: Span, y: Span, face: Span): PlanFixture[] => [box(u, face, y, METAL), ...count(4).map((i) => { const at = y[0] + (i + 0.5) * (y[1] - y[0]) / 4; return box(u, [face[0] - 0.05, face[1] + 0.05], [at - 0.08, at + 0.08], DARK); })];
const pane = (u: Span, y: Span, face: number, glass: Color, lights: number): PlanFixture[] => [
  box([u[0] - 0.08, u[1] + 0.08], [face, face + 0.05], [y[0] - 0.08, y[1] + 0.08], METAL), box(u, [face, face + 0.1], y, glass),
  ...count(lights - 1).map((i) => { const m = u[0] + (i + 1) * (u[1] - u[0]) / lights; return box([m - 0.03, m + 0.03], [face, face + 0.15], y, METAL); }),
];
const BELT = 0.3, DOOR_HEAD = 2.3;
/** White boards over a cream wall, cut round its doors. A coat of paint would flicker through the wall from across the hall. */
const clad = ([a, b]: Span, doors: readonly Span[], face: Span, height: number): PlanFixture[] => {
  const cuts = [a, ...doors.flat(), b];
  return [...count(cuts.length / 2).map((i) => box([cuts[2 * i]!, cuts[2 * i + 1]!], face, [0, height], WHITE)), ...doors.map((d) => box(d, face, [DOOR_HEAD, height], WHITE))];
};
const west: PlanFixture[] = [
  ...clad([SOUTH + FACE, NORTH - FACE], WEST_DOORS, [westFace, westFace + 0.07], 4.4),
  // The wall steps out at 4.4 m and carries a ledge, with a row of windows south of the gallery.
  box([SOUTH, GALLERY[0]], [westFace, westFace + BELT], [4.4, 7.6], CREAM), box([GALLERY[0], BOOTH[1]], [westFace, westFace + BELT], [4.4, DECK], WHITE),
  ...count(4).flatMap((i) => pane([FRAMES[i]! - 6.6, FRAMES[i]! + 4.4], [5.2, 7], westFace + BELT, DAYLIGHT, 6)),
  ...FRAMES.filter((u) => u < GALLERY[0]).map((u) => box([u - 0.3, u + 0.3], [westFace, westFace + 0.25], [7.6, SIDE], TRIM)),
  ...louvre([-950.2, -942.8], [9.2, 10.6], [westFace, westFace + 0.1]),
  ...pane([-950.3, -945.6], [1.05, 2.2], westFace, DARK, 3),
  ...shutter([-926.7, -923.3], 3, (d) => ({ w: [westFace, westFace + d] })),
  // Upper gallery: deck, back wall with dark windows, ceiling and fascia.
  box(GALLERY, [GALLERY_BACK, WEST - FACE], [DECK - 0.3, DECK], TRIM), box(GALLERY, [GALLERY_BACK - 0.2, GALLERY_BACK], [DECK, SOFFIT], CREAM),
  box(GALLERY, [GALLERY_BACK, WEST], [SOFFIT, SOFFIT + 0.2], CREAM), box(GALLERY, [WEST - FACE, WEST + FACE], [SOFFIT, SIDE], WHITE),
  box([GALLERY[0] - 0.2, GALLERY[0]], [GALLERY_BACK, WEST], [DECK, SOFFIT], CREAM), box([GALLERY[1], GALLERY[1] + 0.2], [GALLERY_BACK, WEST], [DECK, SOFFIT], CREAM),
  ...([[-920, -913], [-911, -905.5]] as const).flatMap((u) => pane(u, [DECK + 0.7, DECK + 2.2], GALLERY_BACK, DARK, 4)),
  ...([[-903.4, -901.6], [-896, -895]] as const).map((u) => box(u, [GALLERY_BACK, GALLERY_BACK + 0.06], [DECK, DECK + 2.2], DOOR)),
  ...count(16).map((i) => box([-937.6 + i * 3.1, -936.6 + i * 3.1], [-414.3, -413.9], [SOFFIT - 0.05, SOFFIT], LAMP, "glow")),
  ...FRAMES.filter((u) => u > GALLERY[0] && u < GALLERY[1]).map((u) => box([u - 0.25, u + 0.25], [WEST - FACE, WEST + FACE], [DECK, SOFFIT], TRIM)),
  // Booth hung over the hall at the end of the gallery.
  box(BOOTH, [WEST, -409.8], [5.7, SIDE], WHITE),
  ...pane([BOOTH[0] + 0.7, BOOTH[1] - 0.7], [7.1, 9], -409.8, DARK, 8), box([BOOTH[0] - 0.05, BOOTH[0]], [-411.6, -410.2], [7.1, 9], DARK),
];
const rail: PlanBeam[] = [
  ...[0.2, 0.4, 0.6, 0.8, 1.05].map((h) => beam(at3(GALLERY[0], WEST, DECK + h), at3(GALLERY[1], WEST, DECK + h), h > 1 ? [0.08, 0.06] : [0.02, 0.02], h > 1 ? DOOR : TRIM)),
  ...count(36).map((i) => GALLERY[0] + i * (GALLERY[1] - GALLERY[0]) / 35).map((u) => beam(at3(u, WEST, DECK), at3(u, WEST, DECK + 1.05), [0.05, 0.05], TRIM)),
];
const RISER = 0.22, TREAD = 0.62;
const bleachers = ([a, b]: Span): { rows: PlanPrism[]; seats: PlanFixture[] } => ({
  rows: count(3).map((r) => block([a, b], [-335.9 + r * TREAD, -335.9 + (r + 1) * TREAD], [0, 0.18 + (r + 1) * RISER], METAL)),
  seats: count(3).flatMap((r) => count(8).map((i): PlanFixture => {
    const pitch = (b - a) / 8, y = 0.18 + (r + 1) * RISER;
    return { ...box([a + i * pitch + 0.03, a + (i + 1) * pitch - 0.03], [-335.9 + r * TREAD, -335.55 + r * TREAD], [y, y + 0.05], STEEL), seat: { faces: "left", rise: r ? y - RISER : 0 } };
  })),
});
const STANDS = ([[-939, -930.4], [-950.4, -941.4], [-962.2, -953.2]] as const).map(bleachers);
const east: PlanFixture[] = [
  // Shut double doors under the windows, drawn on the wall: its openings are the windows over them.
  ...([[-925, -922.4], [-968.8, -966.2]] as const).flatMap(([a, b]) => [
    box([a - 0.1, b + 0.1], [EAST - FACE - 0.05, EAST - FACE], [0, 2.4], TRIM), box([a, b], [EAST - FACE - 0.1, EAST - FACE], [0, 2.3], DOOR),
    box([(a + b) / 2 - 0.02, (a + b) / 2 + 0.02], [EAST - FACE - 0.14, EAST - FACE], [0, 2.3], LANE), box([a + 0.2, b - 0.2], [EAST - FACE - 0.18, EAST - FACE], [1, 1.06], METAL),
  ]),
  box([FRAMES[2]!, FRAMES[8]!], [EAST - FACE - 0.25, EAST - FACE], [3.7, 4.1], CREAM), box([FRAMES[2]!, FRAMES[8]!], [EAST - FACE - 0.25, EAST - FACE], [9.1, 9.5], STEEL),
  box([-918, FRAMES[8]!], [EAST - FACE - 0.07, EAST - FACE], [0, 2], TAN),
  // The store rooms: white, with air grilles low down beside the columns and a louvre near the roof.
  ...STORES.flatMap((u, i) => {
    const part = (from: number, to: number): Span => i ? [u[0] + from, u[0] + to] : [u[1] - to, u[1] - from];
    return [
      ...clad([u[0] + (i ? 0 : FACE), u[1] - (i ? FACE : 0)], STORE_DOORS[i]!, [storeFace - 0.07, storeFace], roofAt(STORE_W)),
      ...[0.4, 5.7].flatMap((d) => [box(part(d, d + 2), [storeFace - 0.11, storeFace], [0.5, 2.6], METAL),
        ...count(8).map((k) => box(part(d, d + 2), [storeFace - 0.16, storeFace], [0.68 + k * 0.24, 0.74 + k * 0.24], JOINT))]),
      ...louvre(part(2.7, 5.6), [9.9, 10.9], [storeFace - 0.12, storeFace]),
    ];
  }),
];
const columns: PlanPrism[] = FRAMES.slice(2, 9).flatMap((u) => [
  block([u - 0.45, u + 0.45], [COLUMN_W - 0.45, COLUMN_W + 0.45], [0, 2], TAN), block([u - 0.45, u + 0.45], [COLUMN_W - 0.45, COLUMN_W + 0.45], [2, 6.4], CREAM),
  block([u - 0.25, u + 0.25], [COLUMN_W - 0.25, COLUMN_W + 0.25], [6.4, roofAt(COLUMN_W)], CREAM),
]);

// Field: football lines in yards from midfield, a north and b east -----------------------------------------------------------------------
const YARD = 0.9144, FIELD_W = -375.6, HALF_LONG = 60 * YARD, HALF_WIDE = 80 / 3 * YARD, GOAL = 50 * YARD;
const [fieldX, fieldZ] = gridPoint(GRID, MID_U, FIELD_W), FIELD = frame(GRID, fieldX, fieldZ, GRID);
/** Heights of the paint over the floor. At least a centimeter apart, or they flicker from across the hall. */
export const LAYERS = { turf: 0.015, paint: 0.027, veeEdge: 0.039, vee: 0.051 } as const;
const flat = (paint: { points: readonly Pt[] }, layer: keyof typeof LAYERS, color: Color): PlanPrism => ({ points: paint.points.map(([u, w]) => at(u, w)), y: LAYERS[layer], h: 0, color });
const area = (a: Pt, b: Pt, layer: keyof typeof LAYERS, color: Color): PlanPrism => flat(paintRect(FIELD, a, b, "recWhite", 0), layer, color);
const line = (p: Pt, q: Pt, width: number, layer: keyof typeof LAYERS = "paint", color = PAINT): PlanPrism => flat(paintLine(FIELD, p, q, width, "recWhite", 0), layer, color);

/** The V, its top to the east, cut into convex parts since prisms are convex. */
const VEE_HEIGHT = 6.2;
const VEE = VEE_OUTLINE.map(([x, y]): Pt => [(0.5 - x) * VEE_HEIGHT * VEE_ASPECT, (0.5 - y) * VEE_HEIGHT]);
const VEE_PARTS = [[0, 1, 2, 14], [7, 8, 9, 6], [13, 3, 4, 12], [12, 4, 11], [5, 10, 11, 4]];
const vee: PlanPrism[] = [
  ...VEE.map(([a, b], i) => {
    const [c, d] = VEE[(i + 1) % VEE.length]!, l = Math.hypot(c - a, d - b), da = (c - a) / l * 0.18, db = (d - b) / l * 0.18;
    return line([a - da, b - db], [c + da, d + db], 0.36, "veeEdge", hex(VEE_COLORS.outline));
  }),
  ...VEE_PARTS.map((part) => flat({ points: part.map((i) => FIELD.at(...VEE[i]!)) }, "vee", hex(VEE_COLORS.fill))),
];
const field: PlanPrism[] = [
  area([-GOAL, GOAL], [-HALF_WIDE, HALF_WIDE], "turf", TURF),
  ...[-1, 1].flatMap((s) => [
    area([Math.min(s * GOAL, s * HALF_LONG), Math.max(s * GOAL, s * HALF_LONG)], [-HALF_WIDE, HALF_WIDE], "turf", END_ZONE),
    line([-HALF_LONG, s * (HALF_WIDE - 0.3)], [HALF_LONG, s * (HALF_WIDE - 0.3)], 0.6), line([s * (HALF_LONG - 0.1), 0.6 - HALF_WIDE], [s * (HALF_LONG - 0.1), HALF_WIDE - 0.6], 0.2),
    ...count(5).map((i) => line([-HALF_LONG, s * (HALF_WIDE + 1.6 + i * 1.22)], [HALF_LONG, s * (HALF_WIDE + 1.6 + i * 1.22)], 0.06, "paint", LANE)),
  ]),
  ...count(21).map((i) => line([(i - 10) * 5 * YARD, 0.6 - HALF_WIDE], [(i - 10) * 5 * YARD, HALF_WIDE - 0.6], 0.2)),
  ...count(99).filter((i) => (i + 1) % 5).flatMap((i) => [-HALF_WIDE + 1, -6.1, 6.1, HALF_WIDE - 1].map((b) => line([(i - 49) * YARD, b - 0.3], [(i - 49) * YARD, b + 0.3], 0.15))),
  ...count(9).flatMap((i) => [-1, 1].flatMap((s) =>
    paintText(FIELD, (i - 4) * 10 * YARD, s * (HALF_WIDE - 9 * YARD), String(50 - Math.abs(i - 4) * 10), 2 * YARD, s < 0 ? "+b" : "-b", "recWhite", 0, 0.62, 0.4).map((p) => flat(p, "paint", PAINT)))),
  ...vee,
];

// Loose things --------------------------------------------------------------------------------------------------------------------
const GOAL_WIDE = 7.32, GOAL_HIGH = 2.44, GOAL_DEEP = 2, GOAL_W = -371.8, NET: Color = [0.8, 0.82, 0.82, 1];
/** A soccer goal on the field, open toward midfield. */
const goal = (u: number): { posts: PlanPrism[]; bars: PlanBeam[] } => {
  const back = u + Math.sign(u - MID_U) * GOAL_DEEP, ends = [GOAL_W - GOAL_WIDE / 2, GOAL_W + GOAL_WIDE / 2] as const, net: Span = [0.02, 0.02];
  return {
    posts: ends.map((w) => block([u - 0.06, u + 0.06], [w - 0.06, w + 0.06], [0, GOAL_HIGH], PAINT)),
    bars: [
      beam(at3(u, ends[0], GOAL_HIGH), at3(u, ends[1], GOAL_HIGH), [0.12, 0.12], PAINT), beam(at3(back, ends[0], 0.08), at3(back, ends[1], 0.08), [0.08, 0.08], PAINT),
      ...ends.flatMap((w) => [beam(at3(u, w, 0.08), at3(back, w, 0.08), [0.08, 0.08], PAINT), beam(at3(u, w, GOAL_HIGH), at3(back, w, 0.08), [0.05, 0.05], PAINT),
        ...[0.25, 0.5, 0.75].map((t) => beam(at3(u + (back - u) * t, w, 0.08), at3(u + (back - u) * t, w, GOAL_HIGH * (1 - t)), net, NET))]),
      ...count(17).map((i) => ends[0] + (i + 1) * GOAL_WIDE / 18).map((w) => beam(at3(u, w, GOAL_HIGH), at3(back, w, 0.08), net, NET)),
      ...count(6).map((i) => (i + 1) / 7).map((t) => beam(at3(u + (back - u) * t, ends[0], GOAL_HIGH * (1 - t)), at3(u + (back - u) * t, ends[1], GOAL_HIGH * (1 - t)), net, NET)),
    ],
  };
};
const GOALS = [MID_U - 41, MID_U + 41].map(goal);
/** Benches along the walls: middle, the way they run, and the way people on them face. */
const bench = (u: number, w: number, along: "u" | "w", faces: "right" | "top" | "bottom", color: Color): PlanFixture[] => {
  const span = (a: number, b: number, d: number): [Span, Span] => along === "u" ? [[u + a, u + b], [w - d, w + d]] : [[u - d, u + d], [w + a, w + b]];
  return [
    ...count(4).map((i): PlanFixture => ({ ...box(...span(-2 + i, -1.03 + i, 0.15), [0.4, 0.45], color), seat: { faces, rise: 0 } })),
    ...[-1.6, 1.5].map((a) => box(...span(a, a + 0.1, 0.13), [0, 0.4], METAL)),
  ];
};
const BOARD_U = -884;
const board: PlanFixture[] = [
  box([BOARD_U, BOARD_U + 0.4], [-346.4, -339.6], [5.9, 9.7], DARK), box([BOARD_U + 0.02, BOARD_U + 0.38], [-345.4, -340.6], [9.85, 10.4], DARK),
  ...[6.4, 9.2].map((y) => box([BOARD_U + 0.1, BOARD_U + 0.3], [-339.6, storeFace], [y, y + 0.2], CREAM)),
];

// Outside the glass: lawn, trees and sky --------------------------------------------------------------------------------------------
const SKY: Color = [0.78, 0.88, 0.98, 1], LAWN: Color = [0.42, 0.55, 0.26, 1], BARK: Color = [0.36, 0.3, 0.25, 1], FAR = 95, HIGH = 65;
const noise = (i: number, k: number): number => (Math.sin(i * 12.9898 + k * 78.233) * 43758.5453 % 1 + 1) % 1;
const scenery = (u: Span, w: Span, y: Span, color: Color): PlanBackdrop["boxes"][number] => ({ rect: rect(u, w), y: y[0], h: y[1] - y[0], color });
const ring = (u: number, w: number, r: number, turn: number): PlanPoint[] => count(8).map((k) => at(u + r * Math.cos(turn + k * Math.PI / 4), w + r * Math.sin(turn + k * Math.PI / 4)));
/** A trunk under a few overlapping crowns. */
const tree = (u: number, w: number, i: number): NonNullable<PlanBackdrop["prisms"]> => {
  const high = 12 + noise(i, 1) * 7, wide = 3 + noise(i, 2) * 1.6;
  return [
    { points: ring(u, w, 0.3, 0), y: -0.5, h: high * 0.5, color: BARK },
    ...count(6).map((k) => {
      const t = k / 5, r = wide * Math.sin(Math.PI * (0.25 + t * 0.62)), k2 = 0.8 + t * 0.28 + noise(i, k + 3) * 0.12;
      return { points: ring(u + (noise(i, k + 9) - 0.5) * 1.4, w + (noise(i, k + 15) - 0.5) * 1.4, r, noise(i, k) * 3), y: high * (0.36 + t * 0.52), h: high * 0.12, color: [0.36 * k2, 0.5 * k2, 0.24 * k2, 1] as Color };
    }),
  ];
};
const ALL_U: Span = [SOUTH - FAR, NORTH + FAR], ALL_W: Span = [WEST - FAR, EAST + FAR];
const backdrop: PlanBackdrop = {
  boxes: [
    scenery([ALL_U[0], SOUTH - 0.5], ALL_W, [-0.8, -0.5], LAWN), scenery([NORTH + 0.5, ALL_U[1]], ALL_W, [-0.8, -0.5], LAWN), scenery([SOUTH, NORTH], [EAST + 0.5, ALL_W[1]], [-0.8, -0.5], LAWN),
    scenery([ALL_U[0] - 1, ALL_U[0]], ALL_W, [-1, HIGH], SKY), scenery([ALL_U[1], ALL_U[1] + 1], ALL_W, [-1, HIGH], SKY),
    scenery(ALL_U, [ALL_W[0] - 1, ALL_W[0]], [-1, HIGH], SKY), scenery(ALL_U, [ALL_W[1], ALL_W[1] + 1], [-1, HIGH], SKY), scenery(ALL_U, ALL_W, [HIGH, HIGH + 1], SKY),
  ],
  prisms: [
    ...count(12).flatMap((i) => tree(SOUTH - 16 - noise(i, 20) * 42, WEST - 6 + i * 8.2 + noise(i, 21) * 4, i)),
    ...count(12).flatMap((i) => tree(NORTH + 16 + noise(i, 22) * 42, WEST - 6 + i * 8.2 + noise(i, 23) * 4, i + 20)),
    ...count(9).flatMap((i) => tree(FRAMES[1]! + i * 11 + noise(i, 24) * 5, EAST + 20 + noise(i, 25) * 30, i + 40)),
  ],
  sun: [0.3, 0.3, 0.9], shade: 0.92,
};

const slab = rect([SOUTH, NORTH], [WEST, EAST]);
export const REC_FIELD_HOUSE: InteriorPlan = {
  slug: "recFieldHouse", buildingId: "way/544597213", landmark: "Vanderbilt Recreation and Wellness Center",
  // Only the south doors open into this hall. The others lead to parts of the building that are not modelled.
  entranceNames: ["south-storefront"],
  grid: GRID, elevation: 4500, storey: 22.6, lightRange: 40,
  frame: { px: [ORIGIN, ORIGIN], uw: [MID_U, RIDGE_W], pxPerM: SCALE, top: "+u" },
  dimensions: { windowSill: 4.3, windowHead: 5.8 }, windowPanelsByWidth: true,
  finish: { floor: TRACK, wall: CREAM, door: DOOR, rail: TRIM, stair: METAL },
  glass: { tint: [0.86, 0.94, 1], alpha: 0.1 }, lightColor: [1, 0.98, 0.93],
  backdrop,
  floors: [{
    id: "1", y: 0, slabs: [slab], openAbove: [slab], walls,
    prisms: [...field, ...columns, ...STANDS.flatMap((s) => s.rows), ...GOALS.flatMap((g) => g.posts)],
    beams: [...roof, ...gableBars(SOUTH), ...gableBars(NORTH), ...rail, ...GOALS.flatMap((g) => g.bars)],
    fixtures: [
      ...gableGlass(SOUTH), ...gableGlass(NORTH), ...gableTrim(SOUTH, 1), ...gableTrim(NORTH, -1), ...shutter([-387.7, -384.4], 3, (d) => ({ u: [SOUTH + FACE, SOUTH + FACE + d] })),
      ...west, ...east, ...lamps, ...board, ...STANDS.flatMap((s) => s.seats),
      ...bench(-986, -410.6, "u", "right", BLUE), ...bench(-991.5, -410.6, "u", "right", BLUE), ...bench(NORTH - 1.2, -369.6, "w", "bottom", TAN), ...bench(SOUTH + 1.2, -379, "w", "top", TAN),
    ],
    furniture: ([[-938.3, -410.9, METAL], [-934, -410.9, [0.13, 0.22, 0.4, 1]], [-932.4, -410.9, METAL], [NORTH - 0.9, -376.2, DARK]] as const).map(([u, w, color]) => ({ kind: "bin", at: at(u, w), color } as const)),
    rooms: [
      { name: "midfield", at: at(MID_U, FIELD_W) }, { name: "south track", at: at(SOUTH + 6, FIELD_W) }, { name: "north track", at: at(NORTH - 6, FIELD_W) },
      { name: "west track", at: at(MID_U, WEST + 5) }, { name: "east track", at: at(MID_U + 5, -343) },
    ],
    signs: [{ at: at(SOUTH + FACE, -365.4), faces: "top", y: 2.45, width: 0.6, height: 0.24, text: "EXIT", style: "exit" }],
    lights: count(6).flatMap((i) => [-30, -10, 10, 30].map((d) => at3(MID_U + (i - 2.5) * 23.2, RIDGE_W + d, 11.5))),
    hideLamps: true,
  }],
};
