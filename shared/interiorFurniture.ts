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
  seat?: { facing: PlanPoint; table?: { ahead: number; top: number }; toilet?: true; /** Height of the floor under its feet, for a piece on a tier. */ rise?: number };
  /** A door, drawn shut, that opens with E. It hangs from the first point of its outline and swings the way of `into`. */
  door?: { into: PlanPoint };
  /** Faces inside another part of the piece, which need no drawing: UNDER, OVER, or the side from that point of the outline to the next. */
  unseen?: readonly number[];
}
export const UNDER = -2, OVER = -1;

export interface FurnitureStyle {
  /** Width across its front, depth from front to back, and height, in meters. Leave out what a photo does not show. */
  size?: readonly [width?: number, depth?: number, height?: number];
  /** The part you notice first: cushions, or a table top. */
  color?: Color;
  /** Legs, frame or shell. */
  trim?: Color;
  /** Places to sit on a sofa, chairs round a table (split between the long sides of a square one), drawers in a chest, shelves in a case, basins in a counter, stalls or showers in a row. */
  count?: number;
}

const IRON: Color = [0.09, 0.09, 0.1, 1], BLACK: Color = [0.045, 0.045, 0.05, 1], WHITE: Color = [0.9, 0.9, 0.88, 1], STEEL: Color = [0.66, 0.67, 0.68, 1];
const WOOD: Color = [0.64, 0.38, 0.24, 1], MAPLE: Color = [0.74, 0.5, 0.29, 1], CLOTH: Color = [0.33, 0.36, 0.42, 1], SHELL: Color = [0.1, 0.15, 0.16, 1];

const SEAT = 0.45, TABLE_TOP = 0.74;
const ROUND_SIDES = 20;

const darker = (color: Color, by: number): Color => [color[0] * by, color[1] * by, color[2] * by, color[3]];
const times = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i));
const box = (x: Span, y: Span, z: number, h: number, color: Color, extra: Pick<FurniturePart, "solid" | "seat" | "door"> = {}): FurniturePart =>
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
    ...(p.seat ? { seat: { ...p.seat, facing: spin(p.seat.facing) } } : {}), ...(p.door ? { door: { into: spin(p.door.into) } } : {}),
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

/** Fixed auditorium chair: padded seat and back, wooden arms, and dark standards bolted to the floor. A hall has hundreds, so it is seven boxes. */
function theaterSeat(width: number, depth: number, height: number, cushion: Color, arms: Color): FurniturePart[] {
  const x = width / 2, back = -depth / 2, pad = x - 0.04;
  return [
    box([-pad, pad], [back + 0.13, depth / 2], 0.32, 0.13, cushion, { seat: { facing: FRONT } }),
    box([-pad, pad], [back + 0.03, back + 0.13], 0.42, height - 0.42, cushion),
    box([-pad, pad], [back, back + 0.03], 0.3, height - 0.34, BLACK),
    ...[-1, 1].flatMap((side) => {
      const across = (a: number, b: number): Span => (side < 0 ? [-b, -a] : [a, b]);
      return [box(across(pad, x), [back + 0.08, depth / 2 - 0.1], 0.58, 0.05, arms), box(across(pad + 0.01, x - 0.01), [-0.12, 0.1], 0, 0.58, BLACK)];
    }),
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

const PORCELAIN: Color = [0.93, 0.93, 0.92, 1], BASIN: Color = [0.72, 0.76, 0.78, 1], CHROME: Color = [0.74, 0.76, 0.78, 1], PARTITION: Color = [0.8, 0.79, 0.75, 1];
const OVAL_SIDES = 14;
const oval = (x: number, y: number, rx: number, ry: number, z: number, h: number, color: Color, extra: Pick<FurniturePart, "solid" | "seat"> = {}): FurniturePart =>
  ({ points: times(OVAL_SIDES, (i): PlanPoint => [x + rx * Math.cos(i / OVAL_SIDES * 2 * Math.PI), y + ry * Math.sin(i / OVAL_SIDES * 2 * Math.PI)]), y: z, h, color, ...extra });

/** Its back to the wall. Not solid, like a chair, or people climb on it instead of sitting down. With a flush valve on the wall, or a tank as high as `tank`. */
function toilet(width: number, depth: number, tank: number | undefined, color: Color): FurniturePart[] {
  const y = depth / 2, long = depth - (tank ? 0.2 : 0.16), middle = y - long / 2, r = width / 2;
  return [
    box([-0.1, 0.1], [0.08 - y, y - 0.2], 0, 0.28, color), oval(0, middle, r, long / 2, 0.26, 0.13, color), box([-0.14, 0.14], [0.02 - y, middle], 0.26, 0.13, color),
    oval(0, middle, r, long / 2, 0.395, 0.022, darker(color, 0.88), { seat: { facing: FRONT, toilet: true } }), oval(0, middle + 0.01, r * 0.62, long * 0.33, 0.417, 0.003, BASIN),
    ...(tank ? [box([-r, r], [-y, 0.19 - y], 0.39, tank - 0.42, color), box([-r - 0.01, r + 0.01], [-y, 0.2 - y], tank - 0.03, 0.03, color)]
      : [box([-0.02, 0.02], [0.05 - y, 0.09 - y], 0.39, 0.3, CHROME), box([-0.035, 0.035], [-y, 0.1 - y], 0.62, 0.08, CHROME), box([0.035, 0.1], [0.06 - y, 0.08 - y], 0.65, 0.02, CHROME)]),
  ];
}

/** Hung on the wall, its lip 0.5 m above the floor. */
function urinal(width: number, depth: number, height: number, color: Color): FurniturePart[] {
  const x = width / 2, y = depth / 2, lip = 0.5, top = lip + height - 0.12;
  return [
    box([-x, x], [-y, 0.07 - y], lip - 0.1, height, color, solid), oval(0, 0, x, y, lip - 0.12, 0.12, color, solid), oval(0, 0.02, x * 0.72, y * 0.66, lip, 0.003, BASIN),
    ...[-x, x - 0.045].map((a) => box([a, a + 0.045], [0.07 - y, 0.18 - y], lip - 0.02, height - 0.16, color)),
    box([-0.015, 0.015], [0.01 - y, 0.04 - y], top, 0.24, CHROME), box([-0.035, 0.035], [-y, 0.09 - y], top + 0.17, 0.08, CHROME),
  ];
}

const faucet = (x: number, back: number, z: number): FurniturePart[] => [box([x - 0.02, x + 0.02], [back, back + 0.04], z, 0.13, CHROME), box([x - 0.015, x + 0.015], [back, back + 0.15], z + 0.12, 0.025, CHROME)];

/** Basin on the wall, with its drain showing under it. */
function sink(width: number, depth: number, height: number, color: Color): FurniturePart[] {
  const x = width / 2, y = depth / 2;
  return [
    box([-x, x], [-y, y], height - 0.14, 0.14, color, solid), oval(0, 0.05, x * 0.74, y * 0.66, height, 0.003, BASIN), ...faucet(0, 0.04 - y, height),
    box([-0.02, 0.02], [0.02, 0.06], height - 0.34, 0.2, CHROME), box([-0.02, 0.02], [-y, 0.06], height - 0.36, 0.04, CHROME),
  ];
}

/** One counter with `count` basins in a row. */
function sinkCounter(width: number, depth: number, height: number, count: number, top: Color, base: Color): FurniturePart[] {
  const x = width / 2, y = depth / 2, pitch = width / count;
  return [
    box([-x, x], [-y, y], height - 0.04, 0.04, top, solid), box([-x, x], [y - 0.05, y - 0.02], height - 0.2, 0.16, base, solid), box([-x, x], [-y, 0.02 - y], height, 0.1, top),
    ...[-x, x - 0.03].map((a) => box([a, a + 0.03], [-y, y - 0.02], 0, height - 0.04, base, solid)),
    ...times(count, (i) => { const at = (i + 0.5) * pitch - x; return [oval(at, 0.03, Math.min(0.22, pitch * 0.4), Math.min(0.17, depth * 0.33), height, 0.003, PORCELAIN), oval(at, 0.03, Math.min(0.19, pitch * 0.35), Math.min(0.14, depth * 0.27), height + 0.003, 0.002, BASIN), ...faucet(at, 0.05 - y, height)]; }).flat(),
  ];
}

/** `count` toilet stalls side by side, open to the wall behind, each with a door that swings in. The panels stop short of the floor. */
function stalls(width: number, depth: number, height: number, count: number, color: Color, metal: Color): FurniturePart[] {
  const x = width / 2, y = depth / 2, pitch = width / count, t = 0.025, low = 0.3, post = Math.max(0.1, (pitch - 0.8) / 2);
  const wall = post > 0.2 ? solid : {}; // the narrow strips beside a door would leave too little room to walk in
  return [
    ...times(count + 1, (i) => { const at = Math.min(x - t, Math.max(-x, i * pitch - x - t / 2)); return box([at, at + t], [-y, y], low, height - low, color, solid); }),
    ...times(count, (i) => {
      const from = i * pitch - x;
      return [
        ...[from, from + pitch - post].flatMap((a) => [box([a, a + post], [y - t, y], low, height - low, color, wall), box([a + post / 2 - 0.02, a + post / 2 + 0.02], [y - t, y], 0, low, metal)]),
        box([from + post, from + pitch - post], [y - t, y], low, height - low - 0.02, color, { door: { into: [0, -1] } }),
      ];
    }).flat(),
    box([-x, x], [y - t - 0.005, y + 0.005], height, 0.03, metal),
  ];
}

/** `count` showers side by side, open to the wall behind: a low pan each, panels between them, and the curtain pushed to one side. */
function showers(width: number, depth: number, height: number, count: number, curtain: Color, panel: Color): FurniturePart[] {
  const x = width / 2, y = depth / 2, pitch = width / count, t = 0.03, fold = 0.075;
  return [
    ...times(count + 1, (i) => { const at = Math.min(x - t, Math.max(-x, i * pitch - x - t / 2)); return box([at, at + t], [-y, y], 0, height, panel, solid); }),
    ...times(count, (i) => {
      const from = i * pitch - x + t / 2, to = from + pitch - t, at = (from + to) / 2;
      return [
        box([from, to], [-y, y], 0, 0.03, PORCELAIN), box([from, to], [y - 0.08, y], 0.03, 0.06, PORCELAIN), box([at - 0.05, at + 0.05], [-0.05, 0.05], 0.03, 0.004, CHROME),
        box([at - 0.012, at + 0.012], [-y, 0.03 - y], 1.05, 0.95, CHROME), box([at - 0.07, at + 0.07], [-y, 0.035 - y], 1.05, 0.14, CHROME), box([at - 0.012, at + 0.012], [-y, 0.18 - y], 2, 0.024, CHROME), box([at - 0.06, at + 0.06], [0.1 - y, 0.22 - y], 1.97, 0.03, CHROME),
        ...times(4, (n) => box([from + n * fold, from + (n + 1) * fold], [y - 0.05 - (n % 2) * 0.03, y - 0.035 - (n % 2) * 0.03], 0.12, height - 0.17, n % 2 ? darker(curtain, 0.9) : curtain)),
      ];
    }).flat(),
    box([-x, x], [y - 0.06, y - 0.035], height - 0.05, 0.025, CHROME),
  ];
}

function mirror(width: number, depth: number, height: number, frame: Color): FurniturePart[] {
  const x = width / 2, y = depth / 2, low = 1;
  return [box([-x, x], [-y, y], low, height, frame), box([0.015 - x, x - 0.015], [y, y + 0.004], low + 0.015, height - 0.03, [0.76, 0.84, 0.88, 1])];
}

function handDryer(width: number, depth: number, height: number, color: Color): FurniturePart[] {
  const x = width / 2, y = depth / 2, low = 1.05;
  return [box([-x, x], [-y, y - 0.03], low, height, color), box([0.03 - x, x - 0.03], [y - 0.03, y], low + 0.04, height - 0.08, color), box([-0.06, 0.06], [-0.05, 0.05], low - 0.04, 0.04, IRON)];
}

/** Paper towels over a waste bin, in one steel cabinet on the wall. */
function towels(width: number, depth: number, height: number, color: Color): FurniturePart[] {
  const x = width / 2, y = depth / 2, low = 0.35;
  return [box([-x, x], [-y, y], low, height, color), box([0.05 - x, x - 0.05], [y, y + 0.004], low + height * 0.62, 0.05, BLACK), box([-0.08, 0.08], [y - 0.02, y + 0.01], low + height * 0.56, 0.07, WHITE), box([0.03 - x, x - 0.03], [y, y + 0.004], low + height * 0.36, 0.13, BLACK)];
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
  theaterSeat: ({ size: [w = 0.54, d = 0.6, h = 0.86] = [], color = CLOTH, trim = WOOD }) => theaterSeat(w, d, h, color, trim),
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
  // Restrooms. All stand or hang with their back to a wall. The middle is that of the piece, not of the wall.
  toilet: ({ size, color = PORCELAIN }) => toilet(size?.[0] ?? 0.38, size?.[1] ?? 0.72, size?.[2], color), // a height asks for a tank
  urinal: ({ size: [w = 0.36, d = 0.36, h = 0.72] = [], color = PORCELAIN }) => urinal(w, d, h, color),
  sink: ({ size: [w = 0.5, d = 0.45, h = 0.85] = [], color = PORCELAIN }) => sink(w, d, h, color),
  sinkCounter: ({ count = 2, size: [w = count * 0.75, d = 0.56, h = 0.86] = [], color = [0.6, 0.58, 0.55, 1], trim = darker(color, 0.8) }) => sinkCounter(w, d, h, count, color, trim),
  stalls: ({ count = 2, size: [w = count * 0.92, d = 1.5, h = 1.8] = [], color = PARTITION, trim = STEEL }) => stalls(w, d, h, count, color, trim),
  showers: ({ count = 1, size: [w = count * 0.95, d = 0.95, h = 2.1] = [], color = [0.86, 0.88, 0.88, 1], trim = PARTITION }) => showers(w, d, h, count, color, trim), // color is the curtain
  mirror: ({ size: [w = 0.6, d = 0.02, h = 0.9] = [], trim = STEEL }) => mirror(w, d, h, trim),
  handDryer: ({ size: [w = 0.28, d = 0.2, h = 0.32] = [], color = STEEL }) => handDryer(w, d, h, color),
  towels: ({ size: [w = 0.36, d = 0.12, h = 1.1] = [], color = STEEL }) => towels(w, d, h, color),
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
  /** Meters its feet stand above the floor, for a piece on a tier or stage. Not for stalls or showers, whose doors hang from the floor. */
  rise?: number;
}

/** The parts of a piece round its own middle, in meters. */
export const furnitureParts = (piece: FurnitureStyle & { kind: FurnitureKind }): FurniturePart[] => withUnseen((KIT[piece.kind] as (style: FurnitureStyle) => FurniturePart[])(piece));

/** Marks the faces of every part that lie inside another one, or flat in the skin of an earlier one of the same color. */
function withUnseen(parts: readonly FurniturePart[]): FurniturePart[] {
  type Corner = readonly [number, number, number];
  const solids = parts.map((p) => {
    const n = p.points.length, area = p.points.reduce((sum, [x, y], i) => { const [u, v] = p.points[(i + 1) % n]!; return sum + x * v - u * y; }, 0);
    return { ...p, sides: p.points.map(([x, y], i) => { // outward direction of each side, and how far out it lies
      const [u, v] = p.points[(i + 1) % n]!, long = Math.hypot(u - x, v - y) * Math.sign(area), a = (v - y) / long, b = (x - u) / long;
      return [a, b, a * x + b * y] as const;
    }) };
  });
  const holds = (s: (typeof solids)[number], [x, y, z]: Corner): boolean => z > s.y - 1e-5 && z < s.y + s.h + 1e-5 && s.sides.every(([a, b, far]) => a * x + b * y < far + 1e-5);
  return solids.map(({ sides, ...p }, i) => {
    const flat = (z: number): Corner[] => p.points.map(([x, y]) => [x, y, z]);
    const hidden = (face: readonly Corner[], [dx, dy, dz]: Corner): boolean => solids.some((s, j) => j !== i && !s.door && (s.solid || !p.solid) // what people bump into stays whole
      && (face.every(([x, y, z]) => holds(s, [x + dx * 1e-3, y + dy * 1e-3, z + dz * 1e-3])) || (j < i && s.color.join() === p.color.join() && face.every((c) => holds(s, c)))));
    const unseen = sides.flatMap(([a, b], k) => {
      const [x, y] = p.points[k]!, [u, v] = p.points[(k + 1) % p.points.length]!, top = p.y + p.h;
      return hidden([[x, y, p.y], [u, v, p.y], [u, v, top], [x, y, top]], [a, b, 0]) ? [k] : [];
    });
    if (hidden(flat(p.y), [0, 0, -1])) unseen.push(UNDER);
    if (hidden(flat(p.y + p.h), [0, 0, 1])) unseen.push(OVER);
    return unseen.length ? { ...p, unseen } : p;
  });
}

/** The same on a plan: outlines in pixels, seats facing a direction on the plan (x right, y down). */
export function furnitureOnPlan(piece: PlanFurniture, pxPerM: number): FurniturePart[] {
  const { rise = 0 } = piece;
  return placed(furnitureParts(piece), 0, 0, piece.turn ?? 0).map((p) => ({
    ...p, points: p.points.map(([x, y]): PlanPoint => [piece.at[0] + x * pxPerM, piece.at[1] - y * pxPerM]), y: p.y + rise,
    ...(p.seat ? { seat: { ...p.seat, facing: [p.seat.facing[0], -p.seat.facing[1]] as const, ...(rise ? { rise } : {}) } } : {}), ...(p.door ? { door: { into: [p.door.into[0], -p.door.into[1]] as const } } : {}),
  }));
}
