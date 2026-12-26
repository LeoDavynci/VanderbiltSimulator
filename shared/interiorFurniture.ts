// Furniture any plan interior can use: name a piece, where it stands and which way it faces (PlanFloor.furniture).
// Every piece is built in meters round its own middle: x to its right, y the way it faces. The guide with sizes and
// how to read them off photos: .claude/skills/interior-fit/furniture.md
import type { PlanPoint } from "./interiorPlan";

type Color = readonly [number, number, number, number];
type Span = readonly [number, number];

/** One solid shape of a piece: a convex outline standing `y` meters above the floor. */
export interface FurniturePart {
  points: readonly PlanPoint[];
  y: number;
  h: number;
  color: Color;
  /** People cannot walk through it. */
  solid?: boolean;
  /** Its top is a seat. `table`: how far ahead a desk is, and how high its top. */
  seat?: { facing: PlanPoint; table?: { ahead: number; top: number } };
}

export interface FurnitureStyle {
  /** Width across its front, depth from front to back, and height, in meters. Leave out what a photo does not show. */
  size?: readonly [width?: number, depth?: number, height?: number];
  /** The part you notice first: cushions, or a table top. */
  color?: Color;
  /** Legs, frame or shell. */
  trim?: Color;
  /** Places to sit on a sofa, chairs round a table (split between the long sides of a square one), drawers in a chest, shelves in a case. */
  count?: number;
}

const IRON: Color = [0.09, 0.09, 0.1, 1], BLACK: Color = [0.045, 0.045, 0.05, 1], WHITE: Color = [0.9, 0.9, 0.88, 1], STEEL: Color = [0.66, 0.67, 0.68, 1];
const WOOD: Color = [0.64, 0.38, 0.24, 1], MAPLE: Color = [0.74, 0.5, 0.29, 1], CLOTH: Color = [0.33, 0.36, 0.42, 1], SHELL: Color = [0.1, 0.15, 0.16, 1];

const SEAT = 0.45, TABLE_TOP = 0.74;
const ROUND_SIDES = 20;

const darker = (color: Color, by: number): Color => [color[0] * by, color[1] * by, color[2] * by, color[3]];
const times = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));
const box = (x: Span, y: Span, z: number, h: number, color: Color, extra: Pick<FurniturePart, "solid" | "seat"> = {}): FurniturePart =>
  ({ points: [[x[0], y[0]], [x[1], y[0]], [x[1], y[1]], [x[0], y[1]]], y: z, h, color, ...extra });
const disc = (x: number, y: number, radius: number, z: number, h: number, color: Color, extra: Pick<FurniturePart, "solid" | "seat"> = {}): FurniturePart =>
  ({ points: times(ROUND_SIDES, (i): PlanPoint => [x + radius * Math.cos(i / ROUND_SIDES * 2 * Math.PI), y + radius * Math.sin(i / ROUND_SIDES * 2 * Math.PI)]), y: z, h, color, ...extra });
const solid = { solid: true }, FRONT: PlanPoint = [0, 1];

/** Moves parts so that their middle is at (x, y), facing `turn` degrees clockwise from where they faced. */
export function placed(parts: readonly FurniturePart[], x: number, y: number, turn: number): FurniturePart[] {
  const sin = Math.sin(turn * Math.PI / 180), cos = Math.cos(turn * Math.PI / 180);
  const spin = ([a, b]: PlanPoint): PlanPoint => [a * cos + b * sin, b * cos - a * sin];
  return parts.map((p) => ({
    ...p, points: p.points.map((point): PlanPoint => { const [a, b] = spin(point); return [x + a, y + b]; }),
    ...(p.seat ? { seat: { ...p.seat, facing: spin(p.seat.facing) } } : {}),
  }));
}
const withTable = (parts: readonly FurniturePart[], ahead: number, top: number): FurniturePart[] =>
  parts.map((p) => (p.seat ? { ...p, seat: { ...p.seat, table: { ahead, top } } } : p));

/** Upholstered seat for one or more, with arms. */
export function sofa(width: number, depth: number, places: number, color: Color, shell: Color): FurniturePart[] {
  const arm = 0.15, half = width / 2, back = -depth / 2, wide = (width - 2 * arm) / places;
  const at = (from: number, to: number): Span => [back + from, back + to];
  return [
    box([-half, half], at(0, 0.2), 0.08, 0.74, shell, solid),
    ...[-half, half - arm].map((x) => box([x, x + arm], at(0.2, depth), 0.08, 0.5, shell, solid)),
    box([arm - half, half - arm], at(0.2, depth - 0.02), 0.08, 0.2, shell, solid),
    ...times(places, (i): FurniturePart[] => {
      const x: Span = [arm - half + i * wide + 0.01, arm - half + (i + 1) * wide - 0.01];
      return [box(x, at(0.32, depth), 0.28, 0.16, color, { seat: { facing: FRONT } }), box(x, at(0.18, 0.34), 0.42, 0.42, color)];
    }).flat(),
  ];
}

/** Low armless seat with a wide cushion, on short legs. */
function loungeChair(width: number, depth: number, height: number, color: Color, legs: Color): FurniturePart[] {
  const x = width / 2, y = depth / 2;
  return [
    box([-x, x], [-y, y], 0.14, 0.26, color, { ...solid, seat: { facing: FRONT } }),
    box([-x, x], [-y, 0.2 - y], 0.4, height - 0.4, color, solid),
    ...[-x + 0.04, x - 0.08].flatMap((a) => [-y + 0.04, y - 0.08].map((b) => box([a, a + 0.04], [b, b + 0.04], 0, 0.14, legs))),
  ];
}

export function diningChair(cushion: Color, frame: Color, height = 0.88): FurniturePart[] {
  return [
    box([-0.2, 0.2], [-0.2, 0.2], 0.4, 0.07, cushion, { seat: { facing: FRONT } }),
    ...[-0.2, 0.17].flatMap((x) => [box([x, x + 0.03], [-0.2, -0.17], 0, height - 0.02, frame), box([x, x + 0.03], [0.17, 0.2], 0, 0.4, frame)]),
    box([-0.22, 0.22], [-0.205, -0.165], height - 0.04, 0.04, frame),
    ...times(5, (i) => box([-0.12 + i * 0.055, -0.11 + i * 0.055], [-0.19, -0.18], 0.47, height - 0.5, frame)),
  ];
}

/** Molded seat on a sled base. */
export function deskChair(color: Color, frame: Color): FurniturePart[] {
  return [
    box([-0.24, 0.24], [-0.22, 0.22], 0.4, 0.07, color, { seat: { facing: FRONT } }), box([-0.24, 0.24], [-0.25, -0.2], 0.58, 0.26, color),
    ...[-0.24, 0.215].flatMap((x) => [box([x, x + 0.025], [-0.22, 0.22], 0, 0.025, frame), box([x, x + 0.025], [-0.22, -0.195], 0, 0.6, frame), box([x, x + 0.025], [0.195, 0.22], 0, 0.42, frame)]),
  ];
}

/** Padded chair on a five star base with casters. */
function officeChair(color: Color, frame: Color): FurniturePart[] {
  return [
    box([-0.25, 0.25], [-0.24, 0.24], 0.42, 0.08, color, { seat: { facing: FRONT } }), box([-0.23, 0.23], [-0.27, -0.21], 0.58, 0.5, color), box([-0.03, 0.03], [-0.27, -0.23], 0.44, 0.16, frame),
    ...[-0.3, 0.26].map((x) => box([x, x + 0.04], [-0.14, 0.12], 0.62, 0.03, frame)), ...[-0.29, 0.26].map((x) => box([x, x + 0.03], [-0.03, 0.01], 0.44, 0.18, frame)),
    disc(0, 0, 0.03, 0.08, 0.34, frame), ...times(5, (i) => placed([box([-0.02, 0.02], [0, 0.3], 0.05, 0.03, frame), disc(0, 0.28, 0.025, 0, 0.05, frame)], 0, 0, i * 72)).flat(),
  ];
}

function stool(width: number, height: number, color: Color, frame: Color): FurniturePart[] {
  const r = width / 2;
  return [disc(0, 0, r, height - 0.05, 0.05, color, { seat: { facing: FRONT } }), disc(0, 0, 0.025, 0.02, height - 0.07, frame), disc(0, 0, r * 1.1, 0, 0.025, frame),
    ...(height > 0.6 ? [disc(0, 0, r * 0.85, 0.24, 0.025, frame)] : [])];
}

/** Four legs under a flat top: coffee tables, dining tables, work tables. */
export function table(width: number, depth: number, height: number, top: Color, legs: Color): FurniturePart[] {
  const x = width / 2, y = depth / 2;
  return [
    box([-x, x], [-y, y], height - 0.04, 0.04, top, solid),
    ...[-x + 0.03, x - 0.07].flatMap((a) => [-y + 0.03, y - 0.07].map((b) => box([a, a + 0.04], [b, b + 0.04], 0, height - 0.04, legs))),
  ];
}

/** The same top on one or two posts with feet running front to back, as in dining halls. */
function pedestalTable(width: number, depth: number, height: number, top: Color, post: Color): FurniturePart[] {
  const x = width / 2, y = depth / 2, posts = width > 1 ? [-x / 2, x / 2] : [0];
  return [
    box([-x, x], [-y, y], height - 0.04, 0.04, top, solid),
    ...posts.flatMap((at) => [box([at - 0.04, at + 0.04], [-0.04, 0.04], 0.04, height - 0.08, post), box([at - 0.04, at + 0.04], [0.06 - y, y - 0.06], 0, 0.04, post), box([at - 0.15, at + 0.15], [-0.15, 0.15], height - 0.06, 0.02, post)]),
  ];
}

function roundTable(width: number, height: number, top: Color, post: Color): FurniturePart[] {
  const r = width / 2;
  return [disc(0, 0, r, height - 0.03, 0.03, top, solid), disc(0, 0, 0.04, 0.03, height - 0.06, post), disc(0, 0, Math.min(0.3, r * 0.6), 0, 0.03, post)];
}

const CHAIR_GAP = 0.12; // a chair's middle stands this far outside the edge of the table it is pushed up to
function chairsRound(width: number, height: number, count: number, chair: readonly FurniturePart[]): FurniturePart[] {
  const away = width / 2 + CHAIR_GAP, seat = withTable(chair, away - width / 4, height);
  return times(count, (i) => {
    const turn = i * 360 / count, a = turn * Math.PI / 180;
    return placed(seat, Math.sin(a) * away, Math.cos(a) * away, turn + 180);
  }).flat();
}
function chairsAlong(width: number, depth: number, height: number, count: number, chair: readonly FurniturePart[]): FurniturePart[] {
  const away = depth / 2 + CHAIR_GAP, seat = withTable(chair, away - depth / 4, height), front = Math.ceil(count / 2);
  return times(count, (i) => {
    const side = i < front ? 1 : -1, there = side > 0 ? front : count - front, k = side > 0 ? i : i - front;
    return placed(seat, width * ((k + 0.5) / there - 0.5), side * away, side > 0 ? 180 : 0);
  }).flat();
}

/** Desk with a low screen on three sides, faced by whoever sits at it: its open side is the front. */
function studyDesk(width: number, depth: number, height: number, top: Color, panel: Color): FurniturePart[] {
  const x = width / 2, y = depth / 2, side = 0.03;
  return [
    box([-x, x], [-y, y], TABLE_TOP - 0.03, 0.03, top, solid), box([-x, x], [-y, side - y], 0.1, height - 0.1, panel, solid),
    ...[-x, x - side].map((a) => box([a, a + side], [-y, y], 0, height, panel, solid)),
  ];
}

/** Two padded benches facing each other across a table, their backs to the left and right. */
function booth(width: number, depth: number, height: number, color: Color, top: Color): FurniturePart[] {
  const x = width / 2, y = depth / 2, places = Math.max(1, Math.round(depth / 0.6)), wide = depth / places, inner = x - 0.55;
  return [
    ...[-1, 1].flatMap((s): FurniturePart[] => {
      const across = (from: number, to: number): Span => (s < 0 ? [from - x, to - x] : [x - to, x - from]);
      return [
        box(across(0, 0.12), [-y, y], 0, height, color, solid), box(across(0.12, 0.55), [-y, y], 0, SEAT - 0.1, darker(color, 0.6), solid),
        ...times(places, (i) => box(across(0.12, 0.57), [-y + i * wide + 0.005, -y + (i + 1) * wide - 0.005], SEAT - 0.1, 0.1, color, { seat: { facing: [-s, 0], table: { ahead: x - 0.345, top: TABLE_TOP } } })),
      ];
    }),
    box([-inner - 0.06, inner + 0.06], [-y + 0.02, y - 0.02], TABLE_TOP - 0.04, 0.04, top, solid), box([-0.04, 0.04], [-0.04, 0.04], 0, TABLE_TOP - 0.04, IRON), box([-0.25, 0.25], [-0.25, 0.25], 0, 0.02, IRON),
  ];
}

/** Chest with drawers, or a filing cabinet. */
export function drawers(width: number, depth: number, height: number, rows: number, columns: number, color: Color): FurniturePart[] {
  const x = width / 2, front = depth / 2, wide = width / columns, tall = (height - 0.08) / rows;
  return [
    box([-x, x], [-front, front], 0, height, color, solid),
    ...times(columns * rows, (k) => {
      const from = (k % columns) * wide - x, z = 0.06 + Math.floor(k / columns) * tall;
      return [box([from + 0.02, from + wide - 0.02], [front, front + 0.012], z, tall - 0.02, darker(color, 0.92)), box([from + wide / 2 - 0.06, from + wide / 2 + 0.06], [front, front + 0.03], z + tall * 0.55, 0.03, IRON)];
    }).flat(),
  ];
}

/** Open shelves, with books on every other board. */
function bookcase(width: number, depth: number, height: number, shelves: number, color: Color): FurniturePart[] {
  const x = width / 2, y = depth / 2, tall = (height - 0.03) / shelves;
  const spines: Color[] = [[0.35, 0.12, 0.1, 1], [0.12, 0.2, 0.34, 1], [0.16, 0.28, 0.18, 1], [0.55, 0.47, 0.32, 1]];
  return [
    box([-x, x], [-y, 0.02 - y], 0, height, darker(color, 0.8), solid), ...[-x, x - 0.03].map((a) => box([a, a + 0.03], [-y, y], 0, height, color, solid)),
    ...times(shelves + 1, (i) => box([-x, x], [-y, y], i * tall, 0.03, color, solid)),
    ...times(shelves, (i) => times(4, (k) => {
      const wide = (width - 0.1) / 4, from = -x + 0.05 + k * wide;
      return box([from, from + wide * (0.55 + ((i + k * 2) % 3) * 0.2)], [0.03 - y, y - 0.06], i * tall + 0.03, tall * (0.6 + ((i * 2 + k) % 3) * 0.08), spines[(i + k) % spines.length]!);
    })).flat(),
  ];
}

/** A metal bed, its foot at the front. `deck` is the height the mattress lies at, `posts` of its corners. The side rail is on one hand. */
export function bed(width: number, length: number, deck: number, posts: number, rail: "left" | "right" | undefined, mattress: Color, frame: Color): FurniturePart[] {
  const p = 0.07, x = width / 2, y = length / 2, ends: Span[] = [[-y, p - y], [y - p, y]], sides: Span[] = [[-x, p - x], [x - p, x]];
  return [
    ...ends.flatMap((e) => {
      const thin: Span = [e[0] + 0.02, e[1] - 0.02];
      return [
        ...sides.map((s) => box(s, e, 0, posts, frame)), ...[0.3, 0.62, 0.94, 1.26].filter((z) => z < deck - 0.1).map((z) => box([-x, x], thin, z, 0.06, frame)),
        ...(posts > deck + 0.3 ? [box([-x, x], thin, posts - 0.12, 0.06, frame)] : []),
      ];
    }),
    ...sides.map((s) => box([s[0] + 0.015, s[1] - 0.015], [-y, y], deck - 0.09, 0.09, frame)),
    box([0.03 - x, x - 0.03], [0.05 - y, y - 0.05], deck, 0.19, mattress, solid),
    ...(rail ? [
      ...[0.12, 0.24, 0.36].map((z) => box(sides[rail === "left" ? 0 : 1]!, [0.55 - y, 1.6 - y], deck + z, 0.035, frame)),
      ...[0.55, 1.565].map((at) => box(sides[rail === "left" ? 0 : 1]!, [at - y, at + 0.035 - y], deck - 0.06, 0.455, frame)),
    ] : []),
  ];
}

export function bin(width: number, depth: number, color: Color): FurniturePart[] {
  const x = width / 2, y = depth / 2;
  return [box([-x, x], [-y, y], 0, 0.38, color), box([0.02 - x, x - 0.02], [0.02 - y, y - 0.02], 0.375, 0.008, BLACK)];
}

/** Two door refrigerator with its handles on one hand. */
export function fridge(width: number, depth: number, handles: "left" | "right", color: Color, doors: Color): FurniturePart[] {
  const x = width / 2, y = depth / 2, grip: Span = handles === "left" ? [0.05 - x, 0.08 - x] : [x - 0.08, x - 0.05];
  return [
    box([-x, x], [-y, y], 0.03, 1.62, color, solid), ...[[0.08, 1.03], [1.13, 0.51]].map(([z, h]) => box([0.01 - x, x - 0.01], [y, y + 0.05], z!, h!, doors)),
    ...[[0.6, 0.48], [1.16, 0.3]].map(([z, h]) => box(grip, [y + 0.05, y + 0.09], z!, h!, color)),
  ];
}

/** Every piece by name, with the sizes used where a plan gives none: common catalog sizes, in meters. */
const KIT = {
  sofa: ({ size: [w = 1.95, d = 0.85] = [], color = CLOTH, trim = darker(color, 0.7), count = Math.max(1, Math.round((w - 0.3) / 0.6)) }) => sofa(w, d, count, color, trim),
  armchair: ({ size: [w = 0.85, d = 0.85] = [], color = CLOTH, trim = darker(color, 0.7) }) => sofa(w, d, 1, color, trim),
  loungeChair: ({ size: [w = 0.7, d = 0.75, h = 0.8] = [], color = CLOTH, trim = STEEL }) => loungeChair(w, d, h, color, trim),
  chair: ({ color = SHELL, trim = STEEL }) => deskChair(color, trim),
  diningChair: ({ size: [_width = 0, _depth = 0, h = 0.88] = [], color = CLOTH, trim = BLACK }) => diningChair(color, trim, h),
  officeChair: ({ color = SHELL, trim = BLACK }) => officeChair(color, trim),
  stool: ({ size: [w = 0.36, _depth = 0, h = 0.75] = [], color = BLACK, trim = STEEL }) => stool(w, h, color, trim),
  table: ({ size: [w = 1.5, d = 0.75, h = TABLE_TOP] = [], color = WOOD, trim = BLACK, count = 0 }) => [...table(w, d, h, color, trim), ...chairsAlong(w, d, h, count, deskChair(SHELL, STEEL))],
  pedestalTable: ({ size: [w = 1.2, d = 0.75, h = TABLE_TOP] = [], color = WHITE, trim = STEEL, count = 0 }) => [...pedestalTable(w, d, h, color, trim), ...chairsAlong(w, d, h, count, diningChair(MAPLE, MAPLE))],
  coffeeTable: ({ size: [w = 1.1, d = 0.55, h = 0.42] = [], color = WOOD, trim = BLACK }) => table(w, d, h, color, trim),
  roundTable: ({ size: [w = 1.05, _depth = 0, h = TABLE_TOP] = [], color = WHITE, trim = STEEL, count = 0 }) => [...roundTable(w, h, color, trim), ...chairsRound(w, h, count, deskChair(SHELL, STEEL))],
  studyDesk: ({ size: [w = 0.9, d = 0.6, h = 1.2] = [], color = MAPLE, trim = darker(color, 0.8), count = 0 }) =>
    [...studyDesk(w, d, h, color, trim), ...(count ? placed(withTable(deskChair(SHELL, STEEL), d / 2 + CHAIR_GAP, TABLE_TOP), 0, d / 2 + CHAIR_GAP, 180) : [])],
  booth: ({ size: [w = 1.75, d = 1.2, h = 1.05] = [], color = CLOTH, trim = WOOD }) => booth(w, d, h, color, trim),
  drawers: ({ size: [w = 0.75, d = 0.5, h = 0.78] = [], color = MAPLE, count = 3 }) => drawers(w, d, h, count, 1, color),
  bookcase: ({ size: [w = 0.9, d = 0.32, h = 1.8] = [], color = MAPLE, count = 5 }) => bookcase(w, d, h, count, color),
  bed: ({ size: [w = 0.95, d = 2.06, h = 0.45] = [], color = [0.07, 0.09, 0.2, 1], trim = IRON }) => bed(w, d, h, Math.max(0.8, h + 0.35), undefined, color, trim),
  bin: ({ size: [w = 0.3, d = 0.3] = [], color = IRON }) => bin(w, d, color),
  fridge: ({ size: [w = 0.76, d = 0.75] = [], color = WHITE, trim = [0.93, 0.93, 0.9, 1] }) => fridge(w, d, "left", color, trim),
} satisfies Record<string, (style: FurnitureStyle) => FurniturePart[]>;

export type FurnitureKind = keyof typeof KIT;
export const FURNITURE_KINDS = Object.keys(KIT) as FurnitureKind[];

/** A piece standing on a floor. */
export interface PlanFurniture extends FurnitureStyle {
  kind: FurnitureKind;
  /** Its middle, in plan pixels. */
  at: PlanPoint;
  /** The way it faces, in degrees clockwise from the top of the plan: 90 is right. */
  turn?: number;
}

/** The parts of a piece round its own middle, in meters. */
export const furnitureParts = (piece: FurnitureStyle & { kind: FurnitureKind }): FurniturePart[] => (KIT[piece.kind] as (style: FurnitureStyle) => FurniturePart[])(piece);

/** The same on a plan: outlines in pixels, seats facing a direction on the plan (x right, y down). */
export function furnitureOnPlan(piece: PlanFurniture, pxPerM: number): FurniturePart[] {
  return placed(furnitureParts(piece), 0, 0, piece.turn ?? 0).map((p) => ({
    ...p, points: p.points.map(([x, y]): PlanPoint => [piece.at[0] + x * pxPerM, piece.at[1] - y * pxPerM]),
    ...(p.seat ? { seat: { ...p.seat, facing: [p.seat.facing[0], -p.seat.facing[1]] as const } } : {}),
  }));
}
