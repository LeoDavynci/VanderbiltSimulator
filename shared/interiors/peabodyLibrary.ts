// Peabody Library, main floor and the gallery over its octagon hall. Everything above head height in the hall (capitals, arches,
// vault, stained glass, chandeliers) is added by src/world/peabodyLibraryRotunda.ts.
// Measured from a 2013 virtual tour view of the hall. Rooms it does not show are left shut.
import type { InteriorPlan, PlanFixture, PlanFloor, PlanOpening, PlanPoint, PlanPoint3, PlanPrism, PlanRect, PlanTube, PlanWall } from "../interiorPlan";
import type { PlanFurniture } from "../interiorFurniture";

type Color = readonly [number, number, number, number];
type Spot = readonly [number, number];

// Local meters from the middle of the hall: `a` runs north, `b` east, toward the mall doors.
const PX = 40, ORIGIN = [600, 900] as const;
const X = (b: number): number => ORIGIN[0] + PX * b;
const Y = (a: number): number => ORIGIN[1] - PX * a;
const at = (a: number, b: number): PlanPoint => [X(b), Y(a)];
const at3 = (a: number, b: number, y: number): PlanPoint3 => [X(b), Y(a), y];
const rect = (a0: number, a1: number, b0: number, b1: number): PlanRect => [X(b0), X(b1), Y(a1), Y(a0)];

const OCHRE: Color = [0.8, 0.6, 0.33, 1], GREEN: Color = [0.42, 0.66, 0.4, 1], CREAM: Color = [0.9, 0.87, 0.76, 1], PLASTER: Color = [1.16, 1.13, 1.05, 1];
const MARBLE: Color = [0.66, 0.585, 0.45, 1], PLINTH: Color = [0.42, 0.38, 0.32, 1], DARK: Color = [0.12, 0.075, 0.05, 1], IRON: Color = [0.16, 0.07, 0.06, 1];
const CHERRY: Color = [0.52, 0.24, 0.11, 1], MAHOGANY: Color = [0.3, 0.11, 0.07, 1], NAVY: Color = [0.1, 0.13, 0.2, 1], BRASS: Color = [0.68, 0.53, 0.24, 1];
const RED: Color = [0.36, 0.08, 0.09, 1], OAK: Color = [0.55, 0.31, 0.15, 1], PATTERNED: Color = [0.33, 0.38, 0.35, 1], CLOSET: Color = [0.72, 0.62, 0.52, 1];
const SHADE: Color = [1, 0.9, 0.68, 1], LEAF: Color = [0.13, 0.28, 0.11, 1], PANE: Color = [0.16, 0.17, 0.17, 1], WHITE: Color = [0.93, 0.92, 0.87, 1];

/** Corners of the octagon hall, which are the middles of its eight columns. Sides alternate: flat beam, arched diagonal. */
export const HALL_CORNERS: readonly Spot[] = [
  [-1.65, 4.8], [1.65, 4.8], [4.28, 2.05], [4.28, -2.05], [1.65, -4.85], [-1.65, -4.85], [-4.28, -2.05], [-4.28, 2.05],
];
/** Two more columns on the line between the hall and the reading room. */
export const ARCADE: readonly Spot[] = [[4.9, -4.85], [-4.9, -4.85]];
/** Square piers behind the hall columns beside the stair and the south bay. */
export const PIERS: readonly Spot[] = [[4.9, 2.05], [4.9, -2.05], [-4.9, 2.05], [-4.9, -2.05]];
/** Piers against the ends of the walls between the hall and the reading room. */
export const WALL_PIERS: readonly Spot[] = [[7.8, -4.85], [-7.7, -4.85]];
export const COLUMN = { shaft: 0.49, pier: 0.44, plinth: 0.71, height: 3.85 } as const;
/** Radius and corners of the round opening in the gallery floor. */
export const OPENING = { radius: 2.65, sides: 24 } as const;
/** Faces of the walls that carry arched windows, and the windows on them: middles along the wall, width and head. */
export const ARCHED = {
  west: { face: -13.55, depth: 0.5, width: 1.4, head: 3.87, at: Array.from({ length: 11 }, (_, i) => (i - 5) * 2.9) },
  south: { face: -18.2, depth: 0.5, width: 1.4, head: 3.87, at: [-11.9] },
  north: { face: 18.7, depth: 0.5, width: 1.4, head: 3.87, at: [-11.9] },
  east: { face: 6, depth: 0.6, width: 1.7, head: 4.45, at: [-4.49, 4.49] },
} as const;
/** Finished ceilings above the main floor, meters. */
export const CEILING = { hall: 5.1, reading: 4.3 } as const;
/** Where the hall ends and the reading room begins, and the reading room's end walls. */
export const READING = { east: -4.85, west: ARCHED.west.face, south: ARCHED.south.face, north: ARCHED.north.face } as const;
export const SOUTH_WALL = -7.8, NORTH_WALL = 7.9;

const GALLERY = 5.6, WALL = 0.2;
const STAIR = { half: 1.75, foot: 4.65, turn: 8.55, back: 10.2, top: 4.42 } as const;

const wallY = (b: number, a0: number, a1: number, t: number, openings: readonly PlanOpening[] = []): PlanWall => ({ dir: "y", at: X(b), from: Y(a1), to: Y(a0), t: t * PX, openings });
const wallX = (a: number, b0: number, b1: number, t: number, openings: readonly PlanOpening[] = []): PlanWall => ({ dir: "x", at: Y(a), from: X(b0), to: X(b1), t: t * PX, openings });
const alongA = (middle: number, width: number, rest: Omit<PlanOpening, "a" | "b">): PlanOpening => ({ ...rest, a: Y(middle + width / 2), b: Y(middle - width / 2) });
const alongB = (middle: number, width: number, rest: Omit<PlanOpening, "a" | "b">): PlanOpening => ({ ...rest, a: X(middle - width / 2), b: X(middle + width / 2) });
const box = (a0: number, a1: number, b0: number, b1: number, y: number, h: number, color: Color, surface: PlanFixture["surface"] = "detail"): PlanFixture => ({ rect: rect(a0, a1, b0, b1), y, h, color, surface });

const windows = (wall: { width: number; head: number; at: readonly number[] }, along: typeof alongA): PlanOpening[] =>
  wall.at.map((middle) => along(middle, wall.width, { kind: "exteriorWindow", head: wall.head }));

const ring = (a: number, b: number, radius: number, sides: number, turn = 0): PlanPoint[] =>
  Array.from({ length: sides }, (_, i) => at(a + radius * Math.cos((i + turn) / sides * 2 * Math.PI), b + radius * Math.sin((i + turn) / sides * 2 * Math.PI)));

/** Stone plinth, moulded base and shaft. The capital on top belongs to the rotunda module. */
const roundColumn = ([a, b]: Spot): PlanPrism[] => [
  { points: ring(a, b, COLUMN.plinth / 2 / Math.cos(Math.PI / 8), 8, 0.5), y: 0, h: 0.1, color: PLINTH },
  { points: ring(a, b, 0.33, 20), y: 0.1, h: 0.1, color: CREAM },
  { points: ring(a, b, 0.29, 20), y: 0.2, h: 0.06, color: CREAM },
  { points: ring(a, b, COLUMN.shaft / 2, 20), y: 0, h: COLUMN.height, color: CREAM, solid: true },
];
const pier = ([a, b]: Spot): PlanPrism[] => ([[0.31, 0, 0.1, PLINTH], [0.28, 0.1, 0.16, CREAM], [COLUMN.pier / 2, 0, COLUMN.height, CREAM]] as const).map(([half, y, h, color]) =>
  ({ points: [at(a - half, b - half), at(a + half, b - half), at(a + half, b + half), at(a - half, b + half)], y, h, color, solid: half === COLUMN.pier / 2 }));

// Circulation desk: two wings with a high ledge, and a lower counter across the one chamfered corner between them.
const DESK_FRONT: readonly Spot[] = [[-6.2, -0.25], [-2.95, -0.27], [-1.9, -1.8], [-1.38, -4.4]];
/** The desk's front line moved `d` meters toward the staff side, with mitred corners. */
function deskLine(d: number): Spot[] {
  const normals = DESK_FRONT.slice(1).map(([a, b], i): Spot => {
    const [p, q] = DESK_FRONT[i]!, length = Math.hypot(a - p, b - q);
    return [(b - q) / length, -(a - p) / length];
  });
  return DESK_FRONT.map(([a, b], i): Spot => {
    const n = normals[Math.max(0, i - 1)]!, m = normals[Math.min(normals.length - 1, i)]!, by = d / (1 + n[0] * m[0] + n[1] * m[1]);
    return [a + (n[0] + m[0]) * by, b + (n[1] + m[1]) * by];
  });
}
const deskPart = (side: number, from: number, to: number, y: number, h: number, color: Color, solid = false): PlanPrism => {
  const near = deskLine(from), far = deskLine(to);
  return { points: [near[side]!, near[side + 1]!, far[side + 1]!, far[side]!].map(([a, b]) => at(a, b)), y, h, color, solid };
};
const desk: PlanPrism[] = [
  ...[0, 1, 2].flatMap((side) => [
    deskPart(side, 0, 0.75, 0, 0.72, CHERRY, true), deskPart(side, -0.025, 0.02, 0, 0.1, MAHOGANY),
    deskPart(side, -0.015, 0.77, 0.72, 0.06, side === 1 ? NAVY : MAHOGANY, true),
  ]),
  deskPart(1, -0.03, 0, 0.74, 0.045, BRASS),
  ...[0, 2].flatMap((side) => [deskPart(side, 0, 0.3, 0.78, 0.33, MAHOGANY, true), deskPart(side, -0.03, 0.34, 1.11, 0.04, CHERRY, true)]),
];

const floorLamp = (a: number, b: number, foot = 0): PlanTube[] => [
  { from: at3(a, b, foot), to: at3(a, b, foot + 0.03), radius: foot ? 0.09 : 0.15, color: DARK },
  { from: at3(a, b, foot), to: at3(a, b, foot ? foot + 0.45 : 1.4), radius: 0.018, color: BRASS },
  { from: at3(a, b, foot ? foot + 0.4 : 1.3), to: at3(a, b, foot ? foot + 0.62 : 1.58), radius: foot ? 0.2 : 0.23, endRadius: 0.1, color: SHADE, glow: true },
];
const plant = (a: number, b: number): Pick<PlanFloor, "tubes" | "beams"> => ({
  tubes: [{ from: at3(a, b, 0), to: at3(a, b, 0.36), radius: 0.16, endRadius: 0.21, color: DARK }, { from: at3(a, b, 0.3), to: at3(a, b, 1.35), radius: 0.03, color: OAK }],
  beams: Array.from({ length: 22 }, (_, i) => {
    const turn = i * 2.4, base = 0.75 + (i % 6) * 0.14, reach = 0.34 + (i % 3) * 0.07;
    return { from: at3(a, b, base), to: at3(a + reach * Math.cos(turn), b + reach * Math.sin(turn), base + 0.28 - (i % 2) * 0.24), size: [0.06, 0.015] as const, color: LEAF };
  }),
});

const seat = (kind: PlanFurniture["kind"], a: number, b: number, turn: number, style: Partial<PlanFurniture> = {}): PlanFurniture => ({ kind, at: at(a, b), turn, ...style });
const armchair = (a: number, b: number, turn: number, color: Color = RED): PlanFurniture => seat("armchair", a, b, turn, { color, trim: color === RED ? [0.25, 0.05, 0.06, 1] : undefined });
/** An oak table, `long` meters across, with chairs on both long sides. */
const readingTable = (a: number, b: number, long = 1.8): PlanFurniture[] => [
  seat("table", a, b, 0, { size: [long, 1], color: OAK, trim: OAK }),
  ...[-long / 4, long / 4].flatMap((d) => [seat("diningChair", a + 0.68, b + d, 180, { color: NAVY, trim: OAK }), seat("diningChair", a - 0.68, b + d, 0, { color: NAVY, trim: OAK })]),
];
/** Study desks back to back without the computers the tour shows. */
const carrels = (a: number): PlanFurniture[] => [-7.6, -8.55, -9.5, -10.45].flatMap((b) => ([[a + 0.32, 0], [a - 0.32, 180]] as const).map(([row, turn]) =>
  seat("studyDesk", row, b, turn, { size: [0.93, 0.62, 1.15], color: [0.7, 0.68, 0.58, 1], count: 1 })));

// Cases stand between the west windows, except beside the middle one.
const westCases = Array.from({ length: 10 }, (_, i) => (i - 4.5) * 2.9).filter((a) => Math.abs(a) > 2)
  .map((a) => seat("bookcase", a, -13.36, 90, { size: [1.15, 0.33, 1.7], color: MAHOGANY, count: 4 }));
const eastCases = [-16.6, -14.9, -13.2, -11.5, 11.7, 13.4, 15.1, 16.8]
  .map((a) => seat("bookcase", a, -5.04, 270, { size: [1.5, 0.33, 2.05], color: MAHOGANY, count: 5 }));

const EXIT_HALF = 0.94;
/** Daylight panes and brass on the inside of the two mall door leaves. */
const mallDoor: PlanFixture[] = [-1, 1].flatMap((side) => {
  const leaf = side * EXIT_HALF / 2, face = 6.19;
  return [
    ...[-0.17, 0.17].flatMap((d) => Array.from({ length: 5 }, (_, row) => box(leaf + d - 0.13, leaf + d + 0.13, face - 0.02, face, 0.42 + row * 0.34, 0.3, WHITE, "exteriorWindow"))),
    box(leaf - 0.4, leaf + 0.4, face - 0.025, face, 0.04, 0.22, BRASS), box(leaf - 0.4, leaf + 0.4, face - 0.09, face - 0.05, 1, 0.04, BRASS),
    box(side * 0.02, side * 0.05, face - 0.025, face, 0, 2.28, DARK),
  ];
});
/** White surround of the opening into the vestibule, with five dark transom lights. */
const surround: PlanFixture[] = [
  ...[-1, 1].flatMap((side) => [box(side * 0.95, side * 1.33, 5.03, 5.1, 0, 3.2, WHITE), box(side * 0.91, side * 0.95, 5.04, 5.32, 0, 3.15, WHITE)]),
  box(-1.33, 1.33, 5.03, 5.1, 3.13, 0.43, WHITE), box(-1.4, 1.4, 4.96, 5.1, 3.56, 0.08, WHITE), box(-1.48, 1.48, 4.88, 5.1, 3.64, 0.1, WHITE),
  box(-0.94, 0.94, 5.13, 5.27, 2.42, 0.14, WHITE), box(-0.94, 0.94, 5.13, 5.27, 3.08, 0.07, WHITE), box(-0.94, 0.94, 5.19, 5.21, 2.56, 0.52, PANE),
  ...[-0.94, -0.564, -0.188, 0.188, 0.564, 0.94].map((a) => box(a - 0.03, a + 0.03, 5.13, 5.27, 2.56, 0.52, WHITE)),
];
const dark = (a0: number, a1: number, b0: number, b1: number, y: number, h: number): PlanFixture => box(a0, a1, b0, b1, y, h, DARK);
/** Dark casing round a shut door, on the face of a wall that runs along b. */
const casing = (face: number, out: number, middle: number, width: number): PlanFixture[] => {
  const [a0, a1] = [Math.min(face, face + out * 0.05), Math.max(face, face + out * 0.05)], half = width / 2;
  return [dark(a0, a1, middle - half - 0.12, middle - half, 0, 2.3), dark(a0, a1, middle + half, middle + half + 0.12, 0, 2.3), dark(a0, a1, middle - half - 0.12, middle + half + 0.12, 2.3, 0.14)];
};
const closet: PlanFixture[] = [
  box(5.65, 5.69, 4.4, 5.75, 0, 2.05, CLOSET), box(5.64, 5.69, 5.065, 5.085, 0, 2.05, PLINTH), box(5.62, 5.69, 4.32, 4.4, 0, 2.13, CLOSET), box(5.62, 5.69, 5.75, 5.83, 0, 2.13, CLOSET),
  box(5.62, 5.69, 4.32, 5.83, 2.05, 0.08, CLOSET), box(5.66, 5.69, 4.45, 5.7, 3.55, 0.32, PLINTH),
];
/** The flight down to the basement, railed off. */
const basement: PlanFixture[] = [
  ...Array.from({ length: 10 }, (_, i) => box(4.95 + i * 0.3, 5.25 + i * 0.3, 0, STAIR.half, -0.187 * (i + 1), 0.187, MARBLE)),
  box(7.95, 8.9, 0, STAIR.half, -2.02, 0.15, MARBLE), box(8.9, 9, -0.05, STAIR.half, -2.02, 4.1, OCHRE), box(4.95, 9, STAIR.half, 1.95, -2.02, 2.02, OCHRE),
  box(8.86, 8.9, 0.35, 1.25, -1.87, 2, DARK),
  // The space under the first flight, closed step by step along its slope.
  ...Array.from({ length: 13 }, (_, i) => box(STAIR.foot + 0.15 + i * 0.3, STAIR.foot + 0.45 + i * 0.3, -0.06, -0.01, -2.02, 2.02 + Math.max(0.02, i * 0.1867 - 0.2), OCHRE)),
];
/** Dark boards on the window sills. */
const sills: PlanFixture[] = [
  ...ARCHED.west.at.map((a) => dark(a - 0.7, a + 0.7, READING.west - 0.18, READING.west + 0.04, 0.88, 0.035)),
  ...ARCHED.east.at.map((a) => dark(a - 0.85, a + 0.85, 5.96, 6.21, 0.88, 0.035)),
  dark(READING.south - 0.18, READING.south + 0.04, -12.6, -11.2, 0.88, 0.035), dark(READING.north - 0.04, READING.north + 0.18, -12.6, -11.2, 0.88, 0.035),
];
const plinthCase: PlanFixture[] = [
  box(-7.7, -7.15, 1.35, 2.2, 0, 0.12, WHITE, "solid"), box(-7.65, -7.2, 1.4, 2.15, 0.12, 0.6, WHITE, "solid"), box(-7.72, -7.13, 1.33, 2.22, 0.72, 0.07, WHITE, "solid"),
  box(-7.2, -7.185, 1.52, 2.03, 0.22, 0.4, CREAM),
];
const wallClock: Pick<PlanFloor, "tubes" | "beams"> = {
  tubes: [{ from: at3(SOUTH_WALL, 0.1, 3.2), to: at3(SOUTH_WALL + 0.05, 0.1, 3.2), radius: 0.36, color: CHERRY }, { from: at3(SOUTH_WALL, 0.1, 3.2), to: at3(SOUTH_WALL + 0.06, 0.1, 3.2), radius: 0.29, color: WHITE }],
  beams: [{ from: at3(SOUTH_WALL + 0.07, 0.1, 3.2), to: at3(SOUTH_WALL + 0.07, -0.14, 3.17), size: [0.012, 0.02], color: DARK }, { from: at3(SOUTH_WALL + 0.07, 0.1, 3.2), to: at3(SOUTH_WALL + 0.07, 0.25, 3.16), size: [0.012, 0.03], color: DARK }],
};

const bayLamps = [floorLamp(-2.55, 5.65), floorLamp(-6.55, 5.6), floorLamp(3.3, 5.35, 0.74)].flat();
const greenery = plant(-7.15, 5.3);

const main: PlanFloor = {
  id: "1", y: 0, hideLamps: true,
  slabs: [
    rect(-18.7, 19.2, -14.05, READING.east),
    rect(-8, 4.95, READING.east, 6.6), rect(4.95, 8.1, READING.east, 0), rect(4.95, 8.1, STAIR.half, 6.6), rect(8.1, 10.4, -1.95, 0),
  ],
  openAbove: [rect(-OPENING.radius, OPENING.radius, -OPENING.radius, OPENING.radius)],
  walls: [
    wallY(READING.west - 0.25, -18.7, 19.2, 0.5, windows(ARCHED.west, alongA)),
    wallX(READING.south - 0.25, -14.05, -4.65, 0.5, windows(ARCHED.south, alongB)),
    wallX(READING.north + 0.25, -14.05, -4.65, 0.5, windows(ARCHED.north, alongB)),
    wallY(READING.east + WALL / 2, -18.7, SOUTH_WALL, WALL), wallY(READING.east + WALL / 2, NORTH_WALL, 19.2, WALL),
    wallX(SOUTH_WALL - WALL / 2, READING.east, 6.6, WALL, [alongB(-0.12, 1, { kind: "shut" })]),
    wallX(NORTH_WALL + WALL / 2, READING.east, -1.85, WALL), wallX(NORTH_WALL + WALL / 2, 1.85, 6.6, WALL, [alongB(2.9, 0.95, { kind: "shut" })]),
    wallY(-1.85, 4.85, 10.4, WALL), wallY(1.85, 4.85, 10.4, WALL), wallX(10.3, -1.95, 1.95, WALL),
    wallY(ARCHED.east.face + 0.3, -8, 8.1, 0.6, [...windows(ARCHED.east, alongA), alongA(0, 2 * EXIT_HALF, { kind: "exit", name: "Mall doors" })]),
    wallY(5.2, -1.7, 1.7, WALL, [alongA(0, 2 * EXIT_HALF, { kind: "door", head: 3.15 })]),
    wallX(1.32, 5.2, 6.3, 0.74), wallX(-1.32, 5.2, 6.3, 0.74),
    wallX(5.75, 4.1, 6.3, 0.12), wallY(4.1, 5.75, 8, 0.12),
  ],
  prisms: [
    ...[...HALL_CORNERS, ...ARCADE].flatMap(roundColumn), ...[...PIERS, ...WALL_PIERS].flatMap(pier), ...desk,
  ],
  fixtures: [
    ...mallDoor, ...surround, ...closet, ...basement, ...plinthCase, ...casing(SOUTH_WALL, 1, -0.12, 1), ...casing(NORTH_WALL, -1, 2.9, 0.95),
    // Bars that split the wide front windows into small panes.
    ...ARCHED.east.at.flatMap((middle) => [-0.43, 0.43].map((d) => box(middle + d - 0.012, middle + d + 0.012, 6.17, 6.2, 0.9, 3.4, DARK))),
    ...sills,
    // The small door and sconce on the half landing, and the painted underside of the landing.
    box(STAIR.turn, STAIR.back, -STAIR.half, STAIR.half, 2.1, 0.01, OCHRE),
    dark(10.15, 10.2, -0.75, 0.25, 2.43, 2.1), box(10.05, 10.2, -1.1, -1.02, 4.05, 0.06, BRASS), box(10.02, 10.12, -1.12, -1, 4.11, 0.2, SHADE, "glow"),
    // Display counter in the middle of the reading room, radiators under two windows and one painting.
    box(-0.65, 0.65, -7.95, -7.4, 0, 0.95, OAK, "solid"), box(-0.7, 0.7, -8, -7.35, 0.95, 0.04, MAHOGANY, "solid"),
    ...[-2.9, 2.9].map((a) => box(a - 0.6, a + 0.6, -13.53, -13.35, 0.1, 0.65, [0.34, 0.42, 0.33, 1])),
    box(1.1, 1.75, -13.54, -13.49, 1.6, 0.55, DARK), box(1.17, 1.68, -13.49, -13.485, 1.67, 0.41, [0.3, 0.3, 0.2, 1]),
  ],
  tubes: [...bayLamps, ...greenery.tubes!, ...wallClock.tubes!],
  // The last one is the painted underside of the upper flight.
  beams: [...greenery.beams!, ...wallClock.beams!, { from: at3(STAIR.turn, 0.9, 2.1), to: at3(STAIR.top, 0.9, 5.27), size: [1.7, 0.01], color: OCHRE }],
  guards: [{ points: [at(4.98, -0.02), at(4.98, STAIR.half)], y: 0, cap: DARK, post: IRON, band: MARBLE }],
  furniture: [
    // South bay: red armchairs round a low table on the blue rug.
    armchair(-3.35, 5.05, 270), armchair(-5.7, 5.05, 270), armchair(-4.5, 2.75, 90), seat("armchair", -6.9, 3.7, 0, { color: PATTERNED }),
    seat("coffeeTable", -4.5, 4.05, 0, { size: [0.6, 1.1], color: OAK, trim: OAK }),
    // North bay: study table under the window.
    seat("table", 3.95, 4.85, 0, { size: [0.95, 1.7], color: OAK, trim: OAK }),
    seat("officeChair", 3.95, 4.05, 90, { color: MAHOGANY }), seat("officeChair", 2.75, 4.85, 0, { color: [0.45, 0.42, 0.38, 1] }), seat("officeChair", 5.1, 4.7, 180, { color: MAHOGANY }),
    seat("bookcase", -7.6, -1.95, 0, { size: [1.7, 0.36, 2.05], color: MAHOGANY, count: 6 }),
    seat("officeChair", -5.5, -1.45, 90), seat("officeChair", -2.95, -3.3, 0),
    // The two-sided book tower beside the hall columns.
    seat("bookcase", 3.2, -4.69, 90, { size: [0.85, 0.32, 1.2], color: MAHOGANY, count: 3 }), seat("bookcase", 3.2, -5.01, 270, { size: [0.85, 0.32, 1.2], color: MAHOGANY, count: 3 }),
    // Reading room.
    armchair(-0.45, -8.75, 270, PATTERNED), armchair(0.55, -8.75, 270, PATTERNED),
    armchair(-2.4, -9.2, 180), armchair(-2.4, -11.4, 180), seat("coffeeTable", -3.6, -10.3, 0, { size: [0.6, 1.2], color: OAK, trim: OAK }),
    armchair(2.5, -9.2, 0), armchair(2.5, -11.4, 0), seat("coffeeTable", 3.7, -10.3, 0, { size: [0.6, 1.2], color: OAK, trim: OAK }),
    ...[7.2, 10.4].flatMap((a) => [...readingTable(a, -8.2), ...readingTable(a, -11.2)]),
    ...[-7.4, -10.6, -13.8].flatMap(carrels), ...readingTable(-16.6, -8.8, 2.2),
    ...[-7.6, -9.1, -10.6].flatMap((b) => [seat("bookcase", 14.17, b, 0, { size: [1.5, 0.33, 1.1], color: MAHOGANY, count: 3 }), seat("bookcase", 13.83, b, 180, { size: [1.5, 0.33, 1.1], color: MAHOGANY, count: 3 })]),
    ...readingTable(16.6, -8.8, 2.2), ...westCases, ...eastCases,
  ],
  finish: {
    floor: { kind: "tile", size: 1.22, color: MARBLE }, ceiling: { kind: "plain", height: CEILING.hall, color: PLASTER },
    wall: { kind: "paint", color: OCHRE }, base: { color: DARK, height: 0.16 },
  },
  areas: [
    // The octagon has its own vault, corner ceilings and beams.
    { rect: rect(-4.28, 4.28, READING.east, 4.8), ceiling: false },
    { rect: rect(-0.95, 0.95, 5.3, 6.02), ceiling: { kind: "plain", height: 2.5, color: PLASTER }, wall: { kind: "paint", color: WHITE } },
    // Reading room: brown carpet with a green edge along the hall and a blue field in the middle.
    { rect: rect(-18.7, 19.2, -14.05, READING.east), floor: { kind: "carpet", color: [0.3, 0.2, 0.13, 1] }, ceiling: { kind: "plain", height: CEILING.reading, color: [0.98, 1.02, 1.1, 1] }, wall: { kind: "paint", color: GREEN } },
    { rect: rect(-18.7, 19.2, -6.15, READING.east), floor: { kind: "carpet", color: [0.4, 0.46, 0.25, 1] } },
    { rect: rect(-4.6, 4.6, -13.55, -7.75), floor: { kind: "carpet", color: [0.13, 0.17, 0.27, 1] } },
    // Rug in the south bay, with its pale stripe, and the mat inside the mall doors.
    { rect: rect(-6.4, -2.3, 2.5, 5.75), floor: { kind: "carpet", color: [0.28, 0.33, 0.29, 1] } },
    { rect: rect(-6.05, -2.65, 2.85, 5.4), floor: { kind: "carpet", color: [0.1, 0.16, 0.36, 1] } },
    { rect: rect(-4.55, -4.2, 2.85, 5.4), floor: { kind: "carpet", color: [0.48, 0.53, 0.5, 1] } },
    { rect: rect(-1, 1, 2.35, 4.45), floor: { kind: "carpet", color: [0.09, 0.09, 0.1, 1] } },
  ],
  rooms: [
    { name: "Octagon hall", at: at(0, 1) }, { name: "South bay", at: at(-3.5, 3.4) }, { name: "North bay", at: at(2.4, 3.3) },
    { name: "Circulation desk", at: at(-3.6, -2.6) }, { name: "Stack doors", at: at(-6.95, 0) }, { name: "Stair foot", at: at(3.9, -0.9) }, { name: "Reading room", at: at(0, -6.4) },
    { name: "Reading room north", at: at(12.3, -7.2) }, { name: "Reading room south", at: at(-12.2, -6.4) },
  ],
  lights: [
    [...at(0, 0), 5], ...([[0, 3.75], [0, -3.75], [3.3, 0], [-3.3, 0]] as const).map(([a, b]) => at3(a, b, 4.4)),
    at3(-4.6, 4.2, 4.6), at3(4.6, 4.2, 4.6), at3(-6.2, -0.8, 4.6), at3(6.4, -3.4, 4.6), at3(7.6, 0, 4.6), at3(8, 0.9, 2),
    ...[-15.5, -9.3, -3.1, 3.1, 9.3, 15.5].flatMap((a) => [at3(a, -7.3, 4.1), at3(a, -11.3, 4.1)]),
  ],
};

const spoke = (i: number): Spot => [OPENING.radius * Math.cos(i / OPENING.sides * 2 * Math.PI), OPENING.radius * Math.sin(i / OPENING.sides * 2 * Math.PI)];
/** Triangles that fill the square cut in the gallery slab up to the round opening. */
const roundOff: PlanPrism[] = Array.from({ length: OPENING.sides }, (_, i) => {
  const [p, q] = [spoke(i), spoke(i + 1)], corner = (k: 0 | 1): number => Math.sign(p[k] + q[k]) * OPENING.radius;
  return { points: [at(...p), at(...q), at(corner(0), corner(1))], y: -0.15, h: 0.15, color: MARBLE, solid: true, walkable: true };
});
const railing = { cap: DARK, post: IRON, band: CREAM };
const G = 4.6, R = OPENING.radius;

const gallery: PlanFloor = {
  id: "2", y: GALLERY, hideLamps: true,
  slabs: [rect(-4.8, -R, -4.8, 4.8), rect(-R, R, -4.8, -R), rect(-R, R, R, 4.8), rect(R, STAIR.top + 0.2, -4.8, 4.8), rect(STAIR.top + 0.2, 10.4, -1.95, 1.95)],
  prisms: roundOff,
  canopy: [rect(-R, R, -R, R)],
  walls: [
    wallX(-G - WALL / 2, -4.8, 4.8, WALL, [-2.4, 2.4].map((b) => alongB(b, 0.95, { kind: "shut" }))),
    wallY(-G - WALL / 2, -4.8, STAIR.top + 0.2, WALL, [alongA(0, 0.95, { kind: "shut" })]), wallY(G + WALL / 2, -4.8, STAIR.top + 0.2, WALL, [alongA(0, 0.95, { kind: "shut" })]),
    wallX(STAIR.top + WALL / 2, -4.8, -1.85, WALL), wallX(STAIR.top + WALL / 2, 1.85, 4.8, WALL),
    wallY(-1.85, STAIR.top, 10.4, WALL), wallY(1.85, STAIR.top, 10.4, WALL), wallX(10.3, -1.95, 1.95, WALL),
  ],
  guards: [
    { ...railing, points: Array.from({ length: OPENING.sides + 1 }, (_, i) => at(...spoke(i))), y: 0 },
    { ...railing, points: [at(STAIR.top, -STAIR.half), at(STAIR.top, 0)], y: 0 },
  ],
  finish: { floor: { kind: "tile", size: 1.22, color: MARBLE }, wall: { kind: "paint", color: OCHRE }, base: { color: DARK, height: 0.16 } },
  rooms: [{ name: "Gallery east", at: at(0, 3.6) }, { name: "Gallery south", at: at(-3.6, 0) }, { name: "Gallery west", at: at(0, -3.6) }],
  lights: [...[[2.9, 2.9], [2.9, -2.9], [-2.9, 2.9], [-2.9, -2.9]].map(([a, b]) => at(a!, b!)), at(8, 0)],
};

export const PEABODY_LIBRARY_INTERIOR: InteriorPlan = {
  slug: "peabodyLibrary", buildingId: "way/544597178", landmark: "Peabody Library",
  grid: 4.8, elevation: 3000, storey: 3.3, spawnStep: 1.9,
  frame: { px: ORIGIN, uw: [-603.1, 379.75], pxPerM: PX, top: "+u" },
  windowRows: 6, windowPanelsByWidth: true,
  floors: [main, gallery],
  stairs: [{
    from: "1", to: "2", rect: rect(STAIR.top, 10.3, -1.85, 1.85), shape: "turning",
    runs: [
      { start: [at(STAIR.foot, -STAIR.half), at(STAIR.foot, -0.04)], end: [at(STAIR.turn, -STAIR.half), at(STAIR.turn, -0.04)], steps: 13,
        landing: { outline: [at(STAIR.turn, -STAIR.half), at(STAIR.back, -STAIR.half), at(STAIR.back, STAIR.half), at(STAIR.turn, STAIR.half)], via: [at(9.35, -0.9), at(9.35, 0.9)] } },
      { start: [at(STAIR.turn, STAIR.half), at(STAIR.turn, 0.04)], end: [at(STAIR.top, STAIR.half), at(STAIR.top, 0.04)], steps: 17 },
    ],
  }],
  finish: { floor: MARBLE, ceiling: PLASTER, wall: OCHRE, door: [0.2, 0.09, 0.06, 1], stair: [0.6, 0.57, 0.49, 1], rail: DARK },
};
