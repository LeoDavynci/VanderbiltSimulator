import { box, row, sills, type Door, type Lot, type Op, type Side, type Sign, type Tone, type Wall, type Win } from "../broadway/kit";
import type { CarRow, Ground, Strip } from "./index";

// The blocks just east of the Ingram Commons, along 18th and 17th Avenue South. Sources: Google Earth of October 2025, the architect's drawing and
// site plan of the Roberts Academy on Vanderbilt's project page, and the mapped outlines. Frames: u runs north, w is east of the middle of the street.
type P2 = readonly [number, number];
type Extra = NonNullable<Lot["extra"]>;
type Spot = NonNullable<Extra["windows"]>[number];

/** One wall of a building that is more than a plain front: p runs along it, a board fills from (the wall itself when left out) to out. Walls that look along the street are drawn on the left flank. */
export interface Wallside { win: (p: number, y: number, w: number, h: number, more?: Partial<Win>) => void; door: (p: number, w: number, h: number, name: string, y?: number) => void; op: (p: number, y: number, w: number, h: number, out: number, tone: Tone, from?: number) => void }
export interface Shell { front: (back?: number) => Wallside; back: (at: number) => Wallside; left: (x?: number) => Wallside; right: (x: number) => Wallside; ops: Op[]; side: Op[]; windows: Spot[]; doors: NonNullable<Extra["doors"]>[number][] }
/** Lets every wall of a lot be written in lot coordinates: x from the left edge, back from the front wall (less than 0 is toward the street). */
export function shell(side: Side, u: P2, front: number): Shell {
  const s = side === "S" ? 1 : -1, ops: Op[] = [], flank: Op[] = [], windows: Spot[] = [], doors: Shell["doors"] = [];
  const at = (x: number, back: number): { u: number; at: number } => ({ u: +(side === "S" ? u[1] - x : u[0] + x).toFixed(3), at: +(front + s * back).toFixed(3) });
  // A board between two planes, near and far, measured toward the viewer from the wall the list belongs to.
  const slab = (p: number, y: number, w: number, h: number, near: number, far: number, tone: Tone): Op => box(p, y, w, h, near, tone, -far - 0.06);
  const face = { front: s > 0 ? "N" : "S", back: s > 0 ? "S" : "N", left: s > 0 ? "E" : "W", right: s > 0 ? "W" : "E" } as const;
  const make = (f: keyof typeof face, spot: (p: number) => { u: number; at: number }, list: Op[], plane: number, out: 1 | -1): Wallside => ({
    win: (p, y, w, h, more = {}) => void windows.push({ x: 0, y, w, h, cols: Math.max(1, Math.round(w / 1)), panes: "pane", frame: "iron", trim: 0.08, ...more, ...spot(p), face: face[f] }),
    door: (p, w, h, name, y = 0) => void doors.push({ x: 0, w, h, y, name, ...spot(p), face: face[f] }),
    op: (p, y, w, h, o, tone, from = -0.08) => void list.push(out > 0 ? slab(p, y, w, h, plane + o, plane + from, tone) : slab(p, y, w, h, plane - from, plane - o, tone)),
  });
  return {
    ops, side: flank, windows, doors,
    front: (back = 0) => make("front", (x) => at(x, back), ops, -back, 1), back: (b) => make("back", (x) => at(x, b), ops, -b, -1),
    left: (x = 0) => make("left", (b) => at(x, b), flank, -x, 1), right: (x) => make("right", (b) => at(x, b), flank, -x, -1),
  };
}
/** A flat roof with a raised edge, for lots that carry their own outline. e: which edges, front back left right. */
export function flatRoof(x0: number, x1: number, b0: number, b1: number, y: number, edge: Tone, e = "fblr", h = 0.55, cover: Tone = "concrete"): Op[] {
  const u = (xa: number, xb: number, a: number, b: number, y0: number, up: number, tone: Tone): Op => ({ k: "unit", x: (xa + xb) / 2, y: y0, back: (a + b) / 2, w: xb - xa, h: up, d: b - a, tone }), t = 0.4, o = 0.1;
  return [u(x0 + 0.1, x1 - 0.1, b0 + 0.1, b1 - 0.1, y, 0.08, cover),
    ...(e.includes("f") ? [u(x0 - o, x1 + o, b0 - o, b0 + t, y, h, edge)] : []), ...(e.includes("b") ? [u(x0 - o, x1 + o, b1 - t, b1 + o, y, h, edge)] : []),
    ...(e.includes("l") ? [u(x0 - o, x0 + t, b0 - o, b1 + o, y, h, edge)] : []), ...(e.includes("r") ? [u(x1 - t, x1 + o, b0 - o, b1 + o, y, h, edge)] : [])];
}
const plant = (x: number, y: number, back: number, w = 2.2, h = 1.2, d = 1.8): Op => ({ k: "unit", x, y, back, w, h, d, tone: "roofTin" });
export const noRoofKit: Op = { k: "ridge", x0: 1, x1: 1.1, y: 0.6, from: 1, to: 1.1, h: 0.05, tone: "ink" }; // tells the trim that this roof is drawn here

// ---- Roberts Academy and Dyslexia Center: the new building behind the Commons, between 18th, 17th and Edgehill. Two storeys of red brick round a
// court that opens to Peabody. Opened July 27, 2026, so the 2025 pictures show only its steel; walls from the architect's drawing, outline from the plan.
const RA = { u: [-117.4, -42] as P2, front: 48.6, h: 10.3, back: 33.7, wing: -21.2, end: -24.6 };
function robertsAcademy(): Lot {
  const k = shell("S", RA.u, RA.front), H = RA.h, ext: Partial<Win> = { trim: 0.1, frame: "iron" };
  /** A window on each floor with the dark panel between them, and the square lamp over it. */
  const pair = (w: Wallside, p: number, wide = 1.4): void => { w.win(p, 0.95, wide, 2.55, { ...ext, cols: 2, bar: 0.3 }); w.win(p, 5.3, wide, 2.55, { ...ext, cols: 2, bar: 0.3 }); w.op(p, 3.62, wide + 0.1, 1.56, 0.03, "dark"); };
  const lamp = (w: Wallside, p: number): void => w.op(p, 8.35, 0.4, 0.45, 0.2, "dark");
  /** The dark brick course and the pale stone edge along a wall. */
  const trim = (w: Wallside, p: number, len: number, top = H): void => { w.op(p, top - 1.75, len, 0.34, 0.07, "brown"); w.op(p, top - 1.3, len, 0.16, 0.12, "brown"); w.op(p, top, len + 0.1, 0.34, 0.14, "trimCream"); w.op(p, top + 0.34, len + 0.2, 0.22, 0.24, "trimCream"); };
  /** The tall bay in a stone frame that breaks each long wall: two strips of glass, dark metal over and between. */
  const bay = (w: Wallside, p: number): void => {
    for (const e of [-1, 1]) { w.op(p + e * 3.05, 0, 1.0, H + 0.9, 0.42, "red"); w.op(p + e * 2.4, 0.5, 0.34, 9.1, 0.5, "trimCream"); w.op(p + e * 2.15, 0.6, 0.14, 8.7, 0.3, "dark"); w.win(p + e * 1.08, 0.7, 1.75, 2.9, { ...ext, cols: 2 }); w.win(p + e * 1.08, 4.75, 1.75, 3.1, { ...ext, cols: 2 }); }
    w.op(p, 0, 5.1, 0.6, 0.44, "trimCream"); w.op(p, 9.3, 5.2, 0.36, 0.5, "trimCream"); w.op(p, 9.66, 5.2, H - 8.76, 0.42, "red"); w.op(p, 3.66, 4.3, 1.05, 0.06, "dark"); w.op(p, 7.9, 4.3, 1.4, 0.06, "dark"); w.op(p, 0.6, 0.3, 8.7, 0.22, "dark"); w.op(p, H + 0.9, 7.2, 0.4, 0.52, "trimCream");
  };
  /** Raised brick pattern on the blind ends. */
  const weave = (w: Wallside, p: number): void => { for (const e of [-1.9, 0, 1.9]) for (let i = 0; i < 9; i++) w.op(p + e + (i % 2 ? 0.16 : -0.16), 1.5 + i * 0.68, 1.0, 0.3, 0.07, "brown"); };

  // Court: the two wings face each other, the glass entrance looks out between them.
  for (const w of [k.right(22.6), k.left(45.3)]) { for (const p of [-19.3, -17.3, -15.3, -5.4, -3.5, -1.6]) pair(w, p, 1.15); for (const p of [-17.3, -3.5]) lamp(w, p); bay(w, -10.4); trim(w, -10.6, 21.2); }
  const main = k.front();
  for (const p of [24.0, 26.2, 41.6, 43.8]) pair(main, p);
  for (const p of [25.1, 42.7]) lamp(main, p);
  trim(main, 25.2, 5.2); trim(main, 42.7, 5.2);
  const hall = k.front(-2.7), mid = 33.9; // the entrance bay
  for (const e of [-1, 1]) {
    hall.op(mid + e * 5.55, 0, 1.1, 12.2, 0.12, "red"); hall.op(mid + e * 4.85, 0, 0.4, 9.9, 0.32, "trimCream");
    for (const p of [1.2, 3.45]) { hall.win(mid + e * p, 4.85, 1.95, 2.9, { ...ext, cols: 2, bar: 0.3 }); hall.op(mid + e * p, 7.9, 2.0, 1.7, 0.05, "wood"); hall.win(mid + e * p, 2.95, 1.95, 0.6, { ...ext, cols: 2 }); }
    hall.door(mid + e * 1.2, 1.9, 2.75, "Roberts Academy and Dyslexia Center"); hall.win(mid + e * 3.45, 0.3, 1.95, 2.5, { ...ext, cols: 2 }); hall.op(mid + e * 2.32, 0, 0.22, 9.6, 0.24, "dark");
  }
  hall.op(mid, 0, 0.2, 9.6, 0.24, "dark"); hall.op(mid, 9.6, 10.1, 0.42, 0.34, "trimCream"); hall.op(mid, 10.02, 12.2, 2.18, 0.12, "red"); hall.op(mid, 3.62, 9.4, 0.3, 1.8, "dark"); hall.op(mid, 3.92, 9.3, 0.78, 0.3, "dark"); hall.op(mid, 12.2, 12.4, 0.34, 0.2, "trimCream"); hall.op(mid, 12.54, 12.6, 0.24, 0.34, "trimCream");
  // Wing ends toward 18th: a blind wall with patterned brick, then the stair that stands forward, a little taller.
  for (const [p, stair, inner, sgn] of [[18.05, 6.75, 13.5, 1], [49.9, 61.15, 54.6, -1]] as const) {
    const step = k.front(RA.wing), end = k.front(RA.end), way = sgn > 0 ? k.right(inner) : k.left(inner);
    weave(step, p); trim(step, p, 9.0); trim(end, stair, 13.1, H + 0.7);
    for (const e of [-2.6, 2.6]) for (let i = 0; i < 9; i++) end.op(stair + e + (i % 2 ? 0.16 : -0.16), 1.5 + i * 0.68, 1.0, 0.3, 0.07, "brown");
    end.win(stair, 1.0, 1.7, 2.6, { ...ext, cols: 2 }); end.win(stair, 5.1, 1.7, 3.2, { ...ext, cols: 2 }); end.op(stair, 3.7, 1.8, 1.32, 0.05, "dark");
    const gy = sgn > 0 ? -0.3 : 0.65; way.door(-22.9, 1.9, 2.5, "Roberts Academy, side door", gy); way.op(-22.9, gy + 2.95, 3.0, 0.34, 1.6, "dark"); trim(way, -22.9, 3.4, H + 0.7);
  }
  // North wall to Edgehill, with a way in from the round forecourt.
  const north = k.left(), tail = k.right(75.4), out = k.right(67.7), rear = k.back(RA.back);
  for (const p of [-19.6, -17.6, -4.6, -2.6, 7.0, 9.0, 11.0, 25.6, 27.6, 29.6]) pair(north, p);
  for (const p of [-18.6, -3.6, 9, 27.6]) lamp(north, p);
  bay(north, -11); bay(north, 18.4); trim(north, 4.55, 58.3); north.door(2.2, 2.0, 2.6, "Roberts Academy, Edgehill side", -0.15); north.op(2.2, 3.05, 3.4, 0.34, 1.7, "dark"); north.win(2.2, 5.3, 1.7, 2.55, { ...ext, cols: 2, bar: 0.3 });
  for (const p of [-18, -15.6, -4.6, -2.2]) pair(out, p);
  bay(out, -10); trim(out, -12.3, 24.6);
  for (const p of [6, 8, 10, 21, 23, 25, 29, 31]) { tail.win(p, 5.3, 1.4, 2.55, { ...ext, cols: 2, bar: 0.3 }); tail.win(p, 1.6, 1.4, 1.9, { ...ext, cols: 2 }); }
  bay(tail, 15.6); trim(tail, 16.85, 33.7);
  // Back to 17th: classrooms, and the gym and cafeteria glass under a long canopy by the turf field.
  for (const p of [2.6, 4.6, 6.6, 14.6, 16.6, 18.6, 50.4, 52.4, 54.4, 64.4, 66.4, 68.4]) pair(rear, p);
  bay(rear, 10.6); bay(rear, 59.4); trim(rear, 37.7, 75.4);
  for (let i = 0; i < 8; i++) { const p = 24.4 + i * 2.8; rear.win(p, 0.25, 2.5, 3.0, { ...ext, cols: 2 }); rear.win(p, 6.2, 2.0, 1.9, { ...ext, cols: 2 }); rear.op(p - 1.4, 0, 0.2, 3.5, 2.6, "dark"); }
  rear.op(34.2, 3.5, 23.6, 0.36, 3.0, "dark"); rear.door(46.9, 1.9, 2.5, "Roberts Academy, field door", 0.4); rear.door(74.0, 1.2, 2.4, "Roberts Academy, 17th Avenue", 0.5);
  const x = 71.55;
  return {
    id: "strip/roberts-academy", name: "Roberts Academy and Dyslexia Center", side: "S", u: RA.u, front: RA.front, depth: RA.back, height: H, wall: "red",
    blocks: [{ x: [0, 22.6], back: [RA.wing, 0], top: H, wall: "red" }, { x: [0, 13.5], back: [RA.end, RA.wing], top: H + 0.7, wall: "red" }, { x: [45.3, 67.7], back: [RA.wing, 0], top: H, wall: "red" }, { x: [54.6, 67.7], back: [RA.end, RA.wing], top: H + 0.7, wall: "red" }, { x: [27.8, 40], back: [-2.7, 0], top: 12.2, wall: "red" }, { x: [22.6, 45.6], back: [9, 31.6], y0: H, top: 12.6, wall: "red" }],
    outline: ([[0, RA.end], [13.5, RA.end], [13.5, RA.wing], [22.6, RA.wing], [22.6, 0], [27.8, 0], [27.8, -2.7], [40, -2.7], [40, 0], [45.3, 0], [45.3, RA.wing], [54.6, RA.wing], [54.6, RA.end], [67.7, RA.end], [67.7, 0], [75.4, 0], [75.4, RA.back], [0, RA.back]] as const).map(([p, b]): P2 => [RA.u[1] - p, RA.front + b]),
    windows: [{ x: 69.6, y: 5.3, w: 1.4, h: 2.55, cols: 2, panes: "pane", frame: "iron", bar: 0.3 }, { x: 73.5, y: 5.3, w: 1.4, h: 2.55, cols: 2, panes: "pane", frame: "iron", bar: 0.3 }], doors: [{ x, w: 1.9, h: 2.5, name: "Roberts Academy, south door" }],
    ops: [...k.ops, box(x, 3.6, 7.2, 0.34, 1.4, "dark"), box(x, H - 1.75, 7.6, 0.34, 0.07, "brown"), box(x, H, 7.7, 0.56, 0.2, "trimCream"),
      ...flatRoof(0, 22.6, RA.wing, RA.back, H, "red", "", 0.55), ...flatRoof(0, 13.5, RA.end, RA.wing, H + 0.7, "red", "b"), ...flatRoof(45.3, 67.7, RA.wing, 0, H, "red", ""), ...flatRoof(54.6, 67.7, RA.end, RA.wing, H + 0.7, "red", "b"), ...flatRoof(27.8, 40, -2.7, 1.2, 12.2, "red", "blr", 0.5), ...flatRoof(22.6, 75.4, 0, RA.back, H, "red", ""), ...flatRoof(22.6, 45.6, 9, 31.6, 12.6, "trimCream"),
      ...([[6, H, -8], [16, H, -12], [52, H, -9], [61, H, -14], [8, H, 14], [16, H, 24], [55, H, 12], [66, H, 22], [30, 12.6, 16], [39, 12.6, 25]] as const).map(([p, y, b], i) => plant(p, y + 0.1, b, 2.4 + (i % 3) * 0.9, 1.3, 2.0)),
      // The flag, the low stage in the court, and the turf field with its rail toward 17th.
      { k: "tank", x: 47.6, y: -0.3, back: -31.5, r: 0.08, h: 9.4, tone: "trimWhite", top: 0.05 }, { k: "tank", x: 47.6, y: 9.1, back: -31.5, r: 0.13, h: 0.24, tone: "gold" }, ...[0, 1, 2, 3, 4].map((i): Op => ({ k: "unit", x: 48.65, y: 7.3 + i * 0.25, back: -31.5, w: 2.0, h: 0.25, d: 0.05, tone: i % 2 ? "trimWhite" : "awningRed" })), { k: "unit", x: 48.1, y: 8.05, back: -31.5, w: 0.9, h: 0.5, d: 0.07, tone: "navy" },
      { k: "unit", x: mid, y: -0.6, back: -12.5, w: 3.4, h: 0.95, d: 5.2, tone: "stone" }, { k: "unit", x: 34, y: -0.7, back: 45.6, w: 40, h: 1.24, d: 15, tone: "turf" }, { k: "deck", x0: 14, x1: 54, from: 38.1, to: 53.1, y: 0.42, tone: "turf", rail: "ink" }],
    flank: { at: "left", windows: [], ops: k.side }, extra: { windows: k.windows, doors: k.doors },
    signs: [{ x: mid, y: 3.98, w: 7.4, h: 0.66, lines: ["ROBERTS ACADEMY"], bg: "#33291f", ink: "#f4f1ea", out: 3.06, neon: 0.5 }, { x: 58.4, y: 1.2, w: 3.0, h: 0.7, lines: ["READING IS A", "TEAM SPORT"], bg: "#6e3b2e", ink: "#f0e4c8", out: 24.7, neon: 0 }],
    note: "The new development behind the Commons. Field size and the back wall are guesses: no picture of the finished 17th Avenue side was found.",
  };
}

// ---- 1400 18th Avenue South: four storeys of orange brick with a slate roof, copper ridges and pointed dormers. Sony Music's until 2014, now Vanderbilt offices.
function sonyBuilding(): Lot {
  const u: P2 = [-338, -312.6], front = 28.5, k = shell("S", u, front), E = 13.6, soft: Partial<Win> = { panes: "sash", frame: "white", trim: 0.1, cols: 1 };
  const rows = (w: Wallside, ps: readonly number[], skipLow = false): void => { for (const p of ps) { if (!skipLow) w.win(p, 0.7, 1.2, 1.1, soft); w.win(p, 3.1, 1.25, 2.3, { ...soft, arch: 0.62, round: true }); w.win(p, 6.8, 1.25, 2.1, soft); w.win(p, 10.2, 1.25, 2.1, soft); for (const y of [6.68, 10.08]) w.op(p, y, 1.6, 0.12, 0.14, "trimCream"); } };
  const belt = (w: Wallside, p: number, len: number): void => { w.op(p, 2.35, len, 0.28, 0.12, "stone"); w.op(p, E - 0.45, len, 0.5, 0.24, "trimWhite"); };
  const front0 = k.front(), left = k.left(), right = k.right(25.4), backN = k.left(-0.4), end = k.back(69.4);
  rows(front0, [2.7, 6.4, 9.1, 12.5, 20.5, 23.2]); belt(front0, 12.7, 25.6); belt(left, 12.2, 24.6); belt(right, 12.2, 24.6);
  rows(left, [2.8, 6.4, 10, 13.6, 17.2, 21]); rows(right, [4.5, 8.5, 12.5, 16.5, 20.5]); rows(backN, [51, 54.6, 58.2], true); rows(end, [9, 13, 17, 21], true);
  for (const p of [28.4, 32.8, 37.2, 41.2, 44.6, 49]) for (const y of [0.9, 4.3, 7.7, 11.1]) end.win(p, y, p === 41.2 ? 1.0 : 2.0, 1.8, { cols: p === 41.2 ? 1 : 2, trim: 0.08 }); // the plain wing of the 1980s toward 17th
  end.op(39, 0, 27.2, 3.0, 0.05, "maroon");
  // The arms round the paved court: arched windows in the old hall, plain ones in the south wing.
  const court = k.front(24.4), southEnd = k.right(46), hall2 = k.front(54.6), inner = k.right(25.4);
  for (const p of [34.6, 38.2, 41.4, 44.4]) for (const y of [3.1, 6.8, 10.2]) court.win(p, y, 1.25, 2.1, y === 3.1 ? { ...soft, arch: 0.62, round: true } : soft);
  for (const p of [27.4, 30.6]) { court.win(p, 6.9, 1.7, 4.2, { ...soft, cols: 2, arch: 0.85, round: true }); k.front(18.5).win(p, 2.2, 1.0, 1.7, { ...soft, arch: 0.5, round: true }); }
  belt(court, 39.6, 12.8); belt(southEnd, 30.7, 12.6); rows(southEnd, [27, 30.7, 34.4]); rows(inner, [40, 44, 48, 51.6]);
  for (const p of [29, 33.4, 37.8, 42.2, 46.6, 50.6]) for (const y of [4.3, 7.7, 11.1]) hall2.win(p, y, 1.8, 1.8, { cols: 2 });
  const slate = (x: number, back: number, w: number, d: number, h: number, y = E): Op[] => [{ k: "unit", x, y: y - 0.06, back, w: w + 1, h: 0.16, d: d + 1, tone: "trimWhite" }, { k: "gable", x, y: y + 0.08, back: back - d / 2 - 0.3, w: w + 0.9, h, depth: d + 0.9, tone: "slate" }, { k: "tank", x, y: y + h - 0.5, back, r: 0.22, h: 0.9, tone: "copperRed", top: 0.05 }];
  const dormer = (x: number, back: number, y = E): Op[] => [{ k: "unit", x, y, back, w: 1.7, h: 2.1, d: 2.6, tone: "slate" }, { k: "gable", x, y: y + 2.1, back: back - 1.2, w: 2.3, h: 2.0, depth: 2.8, tone: "copperRed" }, box(x, y + 0.5, 1.1, 1.3, -back + 1.36, "ink", back - 1.2)];
  const doors: Door[] = [{ x: 24.0, w: 1.4, h: 2.3, name: "1400 18th Avenue South" }];
  return {
    id: "way/544662596", name: "1400 18th Avenue South", side: "S", u, front, depth: 24.4, height: E, wall: "orange",
    blocks: [{ x: [4.4, 46], back: [24.4, 37], top: E, wall: "orange" }, { x: [-0.6, 14], back: [47.6, 60], top: E, wall: "orange" }, { x: [6.5, 25.4], back: [37, 69.4], top: E, wall: "orange" }, { x: [25.4, 52.6], back: [54.6, 69.4], top: 14.4, wall: "tan" }, { x: [25.4, 33], back: [18.5, 24.4], top: 5.4, wall: "orange" }],
    outline: ([[0, 0], [25.4, 0], [25.4, 24.4], [46, 24.4], [46, 37], [25.4, 37], [25.4, 54.6], [52.6, 54.6], [52.6, 69.4], [6.5, 69.4], [6.5, 60], [-0.6, 60], [-0.6, 47.6], [6.5, 47.6], [6.5, 37], [4.4, 37], [4.4, 24.4], [0, 24.4]] as const).map(([p, b]): P2 => [u[1] - p, front + b]),
    windows: [], doors,
    ops: [...k.ops, ...[14.7, 17.7].map((x) => box(x, 0, 0.5, E, 0.75, "orange")), box(16.2, 0, 2.5, E, 1.35, "orange"), box(16.2, 2.35, 2.7, 0.28, 1.45, "stone"), box(16.2, E - 0.45, 3.4, 0.4, 1.5, "trimWhite"), ...[3.1, 6.8, 10.2].map((y) => box(16.2, y, 1.2, 2.1, 1.4, "ink")), { k: "gable", x: 16.2, y: E, back: -1.6, w: 3.8, h: 3.4, depth: 3.6, tone: "copperRed" },
      ...slate(12.7, 12.2, 25.4, 24.4, 6.2), ...slate(14.6, 30.7, 20.4, 12.6, 4.4), ...slate(39.2, 30.7, 13.6, 12.6, 4.6), ...flatRoof(24.8, 32.4, 24.4, 37, E, "trimWhite"), ...slate(16, 53.2, 18.9, 32.4, 5.6), ...flatRoof(25.4, 52.6, 54.6, 69.4, 14.4, "tan"), { k: "unit", x: 34, y: 14.5, back: 60, w: 6.5, h: 2.0, d: 2.2, tone: "steel" }, { k: "unit", x: 28.6, y: 14.4, back: 57, w: 4.6, h: 3.4, d: 4.4, tone: "tan" }, ...slate(6.7, 53.8, 14.6, 12.4, 3.8), ...dormer(6.6, 3.2), ...dormer(20.8, 3.2), ...dormer(39.2, 25.6),
      { k: "unit", x: 29.2, y: 5.4, back: 21.4, w: 7.8, h: 0.22, d: 6.1, tone: "mint" }, { k: "unit", x: 22, y: E + 2, back: 21.5, w: 1.3, h: 5.2, d: 1.1, tone: "orange" }],
    flank: { at: "left", windows: [], ops: k.side }, extra: { windows: k.windows, doors: k.doors },
    signs: [{ x: 20.4, y: 2.42, w: 3.6, h: 0.5, lines: ["1400 18TH AVE S"], bg: "#3a2a22", ink: "#eee3cc", out: 0.2, neon: 0.2 }],
    note: "Mapped as RCA Label Group. Vanderbilt bought it in 2014; which offices are in it today could not be confirmed, so the sign gives the address.",
  };
}

// ---- 1101 18th: six storeys of white stucco with a stack of balconies down each side, from 2007.
function condo1101(): Lot {
  const u: P2 = [84.4, 109.6], front = -16.6, W = 25.2, D = 64.2, k = shell("N", u, front), F = 3.05, L = 18.4, T = 21.3;
  const stack = (w: Wallside, p: number, n: number, out = 1.3, wide = 3.0): void => { for (let i = 0; i < n; i++) { const y = 0.5 + i * F; if (i === 0) { w.op(p, 0, wide + 0.6, 1.25, out + 1.2, "trimWhite"); w.win(p, y, 2.0, 2.2, { cols: 2 }); continue; } w.win(p, y, 2.2, 2.2, { cols: 2 }); w.op(p, y - 0.22, wide, 0.18, out, "concrete"); for (const r of [0.35, 0.65, 0.98]) w.op(p, y + r, wide, 0.05, out, "ink", out - 0.05); for (const e of [-1, 1]) for (const r of [0.35, 0.98]) w.op(p + e * (wide / 2 - 0.03), y + r, 0.05, 0.05, out, "ink"); } };
  const front0 = k.front(), left = k.left(), right = k.right(W), back = k.back(D);
  for (const w of [left, right]) {
    for (let i = 0; i < 6; i++) { const p = 12.6 + i * 7.6; stack(w, p, 6); w.op(p, 18.0, 3.2, 3.0, 0.1, "gray"); for (let f = 0; f < 6; f++) w.win(p + 3.8, 0.9 + f * F + (f === 5 ? 0.2 : 0), 1.9, f === 5 ? 2.4 : 1.4, { cols: 2 }); for (const e of [-1.95, 1.95]) w.op(p + e, 0, 0.3, T - 0.3, 0.22, "trimWhite"); }
    for (const p of [2.6, 6.6, 60.6]) for (let f = 0; f < 6; f++) w.win(p, 1.0 + f * F, p === 6.6 ? 0.7 : 1.7, p === 6.6 ? 1.0 : 1.3, { cols: p === 6.6 ? 1 : 2 });
    w.op(4.8, L, 9.6, 0.4, 0.14, "trimWhite"); w.op(59.8, L, 8.8, 0.4, 0.14, "trimWhite"); w.op(32.4, T, 45.6, 0.35, 0.3, "trimWhite");
  }
  stack(front0, 7.0, 6, 1.4, 3.6); stack(front0, 18.2, 6, 1.4, 3.6);
  for (const x of [3.0, 22.2]) { front0.op(x, 0, 2.9, 16.2, 0.3, "gray"); for (let f = 0; f < 6; f++) if (f < 5) front0.win(x, 1.0 + f * F, 1.9, 1.7, { cols: 2 }); }
  for (let f = 1; f < 6; f++) front0.win(12.6, 1.0 + f * F, 2.2, 1.7, { cols: 2 });
  for (let f = 0; f < 6; f++) for (const x of [4.6, 12.6, 20.6]) back.win(x, 1.0 + f * F, 2.0, 1.6, { cols: 2 });
  // Boards are cut round the windows that stand in them: the gray panels at the corners are drawn as frames.
  const ops = k.ops.flatMap((o): Op[] => (o.k === "box" && o.tone === "gray" && o.h > 10 ? [box(o.x - 1.24, 0, 0.4, 16.2, 0.3, "gray"), box(o.x + 1.24, 0, 0.4, 16.2, 0.3, "gray"), ...[0, 1, 2, 3, 4].map((f) => box(o.x, 2.78 + f * F, 2.1, 1.2, 0.2, "gray"))] : [o]));
  return {
    id: "way/837307988", name: "1101 Condominium", side: "N", u, front, depth: D, frontDepth: 9.6, height: L, wall: "white",
    blocks: [{ x: [0, W], back: [9.6, 55.2], top: T, wall: "white" }, { x: [0, W], back: [55.2, D], top: L, wall: "white" }],
    windows: [], doors: [{ x: 12.6, w: 1.9, h: 2.5, name: "1101 Condominium" }],
    ops: [...ops, box(12.6, 2.9, 5.4, 0.3, 1.9, "steel"), ...[10.2, 15].map((x): Op => ({ k: "tank", x, y: 0, back: -1.75, r: 0.09, h: 2.9, tone: "steel" })), { k: "unit", x: 6.1, y: T + 0.06, back: 32.4, w: 11.2, h: 0.1, d: 44.8, tone: "trimWhite" }, { k: "unit", x: 19.1, y: T + 0.06, back: 32.4, w: 11.2, h: 0.1, d: 44.8, tone: "trimWhite" }, { k: "unit", x: 12.6, y: T + 0.06, back: 32.4, w: 1.6, h: 0.06, d: 45, tone: "slate" }, { k: "unit", x: W / 2, y: L + 0.06, back: 4.9, w: 24.4, h: 0.1, d: 8.6, tone: "trimWhite" }, { k: "unit", x: W / 2, y: L + 0.06, back: 59.8, w: 24.4, h: 0.1, d: 8, tone: "trimWhite" }, ...Array.from({ length: 15 }, (_, i): Op => ({ k: "unit", x: 7.4 + (i % 5) * 2.4, y: L + 0.15, back: 2.6 + Math.floor(i / 5) * 2.1, w: 0.95, h: 0.95, d: 0.95, tone: "roofTin" }))],
    flank: { at: "left", windows: [], ops: k.side }, extra: { windows: k.windows, doors: k.doors },
    signs: [{ x: 12.6, y: 3.22, w: 1.9, h: 0.6, lines: ["1101"], bg: "#5d6468", ink: "#ffffff", out: 1.95, neon: 0.6 }],
  };
}

// ---- The white brick court on 18th: two storeys round a garden, a flat white roof, metal awnings over the doors.
function whiteCourt(): Lot {
  const u: P2 = [-518.3, -478.1], front = 39.6, W = 40.2, H = 6.5, k = shell("S", u, front), sash: Partial<Win> = { panes: "sash", frame: "iron", trim: 0.08 };
  const two = (w: Wallside, ps: readonly number[], wide = 1.3): void => { for (const p of ps) for (const y of [0.9, 3.9]) w.win(p, y, wide, 1.45, { ...sash, cols: wide > 1.2 ? 2 : 1 }); };
  const main = k.front(), inN = k.right(9.8), inS = k.left(30.4), ends = k.front(-19.8), outN = k.left(), outS = k.right(W), rear = k.back(8.2);
  two(ends, [3.4, 6.6, 33.6, 36.8]); two(inN, [-17.5, -13, -3.4]); two(inS, [-17.5, -13, -3.4]); two(outN, [-17, -12.6, -8.2, -3.8, 4]); two(outS, [-17, -12.6, -8.2, -3.8, 4]); two(rear, [3, 7.6, 12.2, 16.8, 23.4, 28, 32.6, 37.2]);
  for (const w of [inN, inS]) { w.door(-8.2, 1.1, 2.2, "The courtyard apartments"); w.op(-8.2, 2.55, 1.9, 0.14, 1.0, "trimWhite"); w.op(-10.5, H, 19, 0.3, 0.16, "trimWhite"); }
  for (const w of [ends]) for (const p of [4.9, 35.3]) w.op(p, H, 9.9, 0.3, 0.16, "trimWhite");
  main.op(20.1, H, 20.6, 0.3, 0.16, "trimWhite");
  return {
    id: "way/674081609", name: "The courtyard apartments", side: "S", u, front, depth: 8.2, height: H, wall: "white",
    blocks: [{ x: [0, 9.8], back: [-19.8, 0], top: H, wall: "white" }, { x: [30.4, W], back: [-19.8, 0], top: H, wall: "white" }],
    outline: ([[0, -19.8], [9.8, -19.8], [9.8, 0], [30.4, 0], [30.4, -19.8], [W, -19.8], [W, 8.2], [0, 8.2]] as const).map(([p, b]): P2 => [u[1] - p, front + b]),
    windows: [...[12.4, 16, 24.2, 27.8].flatMap((x): Win[] => [{ x, y: 3.9, w: 1.7, h: 1.45, cols: 2, ...sash }]), { x: 20.1, y: 3.9, w: 1.7, h: 1.45, cols: 2, ...sash }, { x: 12.4, y: 0.9, w: 1.3, h: 1.45, cols: 2, ...sash }, { x: 27.8, y: 0.9, w: 1.3, h: 1.45, cols: 2, ...sash }, { x: 20.1, y: 0.9, w: 1.7, h: 1.45, cols: 2, ...sash }], doors: [{ x: 16, w: 1.1, h: 2.2, name: "The courtyard apartments" }, { x: 24.2, w: 1.1, h: 2.2, name: "The courtyard apartments" }],
    ops: [...k.ops, awning2(16, "blue"), awning2(24.2, "blue"), ...flatRoof(0, 9.8, -19.8, 8.2, H, "trimWhite", "lbr", 0.3, "trimWhite"), ...flatRoof(30.4, W, -19.8, 8.2, H, "trimWhite", "lbr", 0.3, "trimWhite"), ...flatRoof(9.8, 30.4, 0, 8.2, H, "trimWhite", "b", 0.3, "trimWhite")],
    flank: { at: "left", windows: [], ops: k.side }, extra: { windows: k.windows, doors: k.doors },
    signs: [{ x: 20.1, y: 2.75, w: 2.6, h: 0.5, lines: ["COURT APARTMENTS"], bg: "#e8e6e0", ink: "#33506e", neon: 0.2 }],
    note: "The name and street number of this court could not be confirmed.",
  };
}
function awning2(x: number, tone: Tone): Op { return { k: "awning", x, y: 2.4, w: 2.0, h: 0.5, out: 1.1, tone, stripe: "trimWhite" }; }

// ---- Houses, most of them offices of songwriters, publishers and the university now. Written from their mapped outline, roof and color.
export interface House { /** The front wall gets no windows of its own. */ ownFront?: true; /** No attic vents in the end gables. */ plainGables?: true;
  id: string; name: string; /** What the plate says: the street number where the tenant is not known. */ plate: string | readonly string[]; side: Side; u: P2; /** Street edge and back edge, meters from the middle of the street. */ w: P2;
  eave: number; rise: number; roof: "hip" | "side" | "front" | "flat"; wall: Wall; tone: Tone; trim?: Tone; porch?: Tone; dormers?: number; dormerTone?: Tone; door?: number; chimney?: number; rear?: { x: P2; depth: number; top: number; roof?: Tone }; more?: readonly Op[]; note?: string;
}
export function house(h: House): Lot {
  const W = h.u[1] - h.u[0], P = h.porch ? 2.2 : 0, D = h.w[1] - h.w[0] - P, s = h.side === "S" ? 1 : -1, front = s * (h.w[0] + P), k = shell(h.side, h.u, front), trim: Tone = h.trim ?? "trimWhite", E = h.eave, floors = Math.max(1, Math.round(E / 3)), F = E / floors;
  const sash: Partial<Win> = { panes: "sash", frame: "white", trim: 0.11, cols: 1 }, dx = +(W * (h.door ?? 0.5)).toFixed(2), sill = Math.min(1.0, F - 2.0), n = Math.max(2, Math.round((W - 1) / 2.9)), base = h.porch ? 0.3 : 0;
  const rows = Array.from({ length: floors }, (_, f) => row(0.5, W - 0.5, n, f * F + sill, Math.min(1.15, W / n - 0.7), Math.min(1.6, F - sill - 0.45), sash)), up = h.ownFront ? [] : rows.slice(1).flat(), low = h.ownFront ? [] : rows[0]!;
  const sides = Math.max(2, Math.round(D / 4.2));
  for (const w of [k.left(), k.right(W)]) for (let f = 0; f < floors; f++) for (let i = 0; i < sides; i++) w.win(+(((i + 0.5) * D) / sides).toFixed(2), f * F + sill, 1.0, Math.min(1.5, F - sill - 0.45), sash);
  for (let f = 0; f < floors; f++) for (const p of [W * 0.25, W * 0.72]) k.back(D).win(+p.toFixed(2), f * F + sill, 1.0, 1.4, sash);
  const roof: Op[] = [], ends: Op[] = [...k.side], R = h.rise, vent = (out: number, x: number, y: number): Op[] => [box(x, y, 1.25, 1.35, out + 0.05, trim, 0.1 - out), box(x, y + 0.14, 0.97, 1.07, out + 0.09, "ink", 0.1 - out)];
  if (h.roof === "side") {
    roof.push({ k: "ridge", x0: -0.4, x1: W + 0.4, y: E + 0.12, from: -0.55, to: D + 0.55, h: R, tone: h.tone });
    const tri = (o: number): Op => ({ k: "poly", pts: [[0, E - 0.05], [D, E - 0.05], [D / 2, E + R - 0.3]], out: o, thick: 0.2, tone: h.wall });
    ends.push(tri(0.02), tri(0.18 - W), ...(h.plainGables ? [] : vent(0, D / 2, E + 0.4)));
  } else if (h.roof === "front") {
    roof.push(noRoofKit, { k: "poly", pts: [[-0.5, E - 0.2], [W + 0.5, E - 0.2], [W / 2, E + R]], out: 0.45, thick: D + 0.9, tone: h.tone }, { k: "poly", pts: [[0.1, E - 0.06], [W - 0.1, E - 0.06], [W / 2, E + R - 0.42]], out: 0.5, thick: 0.1, tone: h.wall }, box(W / 2, E - 0.24, W + 0.9, 0.2, 0.54, trim), ...vent(0.5, W / 2, E + 0.35));
  } else if (h.roof === "hip") roof.push(noRoofKit, { k: "unit", x: W / 2, y: E - 0.1, back: D / 2, w: W + 1.0, h: 0.22, d: D + 1.0, tone: trim }, { k: "gable", x: W / 2, y: E + 0.12, back: -0.3, w: W + 1.0, h: R, depth: D + 1.0, tone: h.tone });
  else roof.push(box(W / 2, E - 0.1, W + 0.2, 0.45, 0.16, trim));
  const nd = h.dormers ?? 0, sit = h.roof === "side" ? D * 0.16 : D * 0.2, dy = h.roof === "side" ? E + R * 0.3 : E + R * 0.34;
  for (let i = 0; i < nd; i++) { const x = (W * (i + 0.5)) / nd, w = Math.min(2.0, W / nd - 0.6), z = sit, deep = Math.min(D * 0.3, 2.8); roof.push({ k: "unit", x, y: dy - 0.8, back: z + deep / 2, w, h: 2.1, d: deep, tone: h.wall }, { k: "poly", pts: [[x - w / 2 - 0.22, dy + 1.2], [x + w / 2 + 0.22, dy + 1.2], [x, dy + 2.15]], out: 0.25 - z, thick: deep + 0.3, tone: h.dormerTone ?? h.tone }, box(x, dy - 0.05, w * 0.66, 1.15, 0.06 - z, trim, z), box(x, dy + 0.06, w * 0.66 - 0.24, 0.93, 0.1 - z, "ink", z)); }
  if (h.chimney !== undefined) roof.push({ k: "unit", x: W * h.chimney, y: E - 0.5, back: D * 0.62, w: 0.8, h: R + 1.3, d: 0.7, tone: "brown" }, { k: "unit", x: W * h.chimney, y: E + R + 0.75, back: D * 0.62, w: 0.96, h: 0.14, d: 0.86, tone: "concrete" });
  const posts = W > 11 ? 5 : 4, porch: Op[] = h.porch ? [{ k: "unit", x: W / 2, y: -0.9, back: -P / 2, w: W - 0.3, h: 1.2, d: P, tone: "concrete" }, { k: "unit", x: dx, y: -0.9, back: -P - 0.35, w: 1.9, h: 1.05, d: 0.7, tone: "concrete" }, { k: "awning", x: W / 2, y: 2.72, w: W, h: Math.min(1.0, F * 0.36), out: P + 0.35, tone: h.porch },
    box(W / 2, 2.5, W - 0.2, 0.24, P - 0.1, trim, -P + 0.36), ...Array.from({ length: posts }, (_, i): Op => ({ k: "tank", x: 0.4 + (i * (W - 0.8)) / (posts - 1), y: 0.28, back: -P + 0.24, r: 0.12, h: 2.24, tone: trim })), ...[[0.4, dx - 1.0], [dx + 1.0, W - 0.4]].filter(([a, b]) => b! - a! > 0.6).flatMap(([a, b]): Op[] => [0.55, 1.05].map((y) => ({ k: "unit", x: (a! + b!) / 2, y, back: -P + 0.24, w: b! - a!, h: 0.07, d: 0.07, tone: trim })))] : [{ k: "unit", x: dx, y: 2.36, back: -0.45, w: 1.9, h: 0.14, d: 0.9, tone: trim }];
  const lines = typeof h.plate === "string" ? [h.plate] : h.plate, wide = Math.min(W - 1, Math.max(0.9, 0.26 * Math.max(...lines.map((l) => l.length)) + 0.4));
  const signs: Sign[] = [{ x: h.porch ? dx : dx, y: h.porch ? 2.08 : 2.56, w: wide, h: lines.length > 1 ? 0.62 : 0.4, lines, bg: "#22282c", ink: "#f3ead6", out: h.porch ? P + 0.02 : 0.16, neon: 0.2 }];
  const doors: Door[] = [{ x: dx, w: 1.1, h: 2.1, name: h.name, y: base }], r = h.rear;
  const roofTop: Op[] = r ? [{ k: "unit", x: (r.x[0] + r.x[1]) / 2, y: r.top, back: D + r.depth / 2, w: r.x[1] - r.x[0] + 0.5, h: 0.24, d: r.depth + 0.4, tone: r.roof ?? h.tone }] : [];
  return {
    id: h.id, name: h.name, side: h.side, u: h.u, front, depth: D, height: E, wall: h.wall, ...(r ? { blocks: [{ x: r.x, back: [D, D + r.depth] as const, top: r.top, wall: h.wall }] } : {}),
    windows: [...low, ...up], doors, ops: [...sills(up, trim, 0.1, 0.1), box(W / 2, 0, W, 0.35, 0.06, "stone"), ...roof, ...porch, ...roofTop, ...(h.more ?? [])],
    flank: { at: "left", windows: [], ops: ends }, extra: { windows: k.windows }, signs, ...(h.note ? { note: h.note } : {}),
  };
}

const NUMBER = "Tenant not confirmed: the plate gives the likely street number, counted from numbered neighbours.";
const on18: readonly House[] = [
  { id: "strip/1028-18th", name: "1028 18th Avenue South", plate: "1028", side: "S", u: [148.8, 161], w: [13.2, 37], eave: 8.4, rise: 2.6, roof: "side", wall: "red", tone: "copperRed", porch: "copperRed", door: 0.7, note: `Red brick, three floors, seen at the edge of a picture and not on the map; its far end is a guess. ${NUMBER}` },
  { id: "way/1073611432", name: "1030 18th Avenue South", plate: ["MUSERK"], side: "S", u: [133, 146.5], w: [14.1, 37.6], eave: 4.4, rise: 3.6, roof: "front", wall: "slate", tone: "slate", porch: "slate", door: 0.34 },
  { id: "way/1073611431", name: "1032 18th Avenue South", plate: "1032", side: "S", u: [118.1, 130.4], w: [14.6, 31.5], eave: 5.2, rise: 3.0, roof: "side", wall: "slate", tone: "steel", porch: "steel", dormers: 1, chimney: 0.2 },
  { id: "way/1073611430", name: "1100 18th Avenue South", plate: "1100", side: "S", u: [103.1, 115.6], w: [16.3, 29.3], eave: 6.4, rise: 3.8, roof: "hip", wall: "tan", tone: "brown", dormers: 1, chimney: 0.86, door: 0.7, note: NUMBER },
  { id: "way/1073611429", name: "1102 18th Avenue South", plate: "1102", side: "S", u: [86.7, 99.9], w: [14.8, 31.2], eave: 6.8, rise: 4.4, roof: "hip", wall: "white", tone: "black", porch: "trimWhite", dormers: 1, note: NUMBER },
  { id: "way/1073611428", name: "1104 18th Avenue South", plate: ["1104", "OFFICES"], side: "S", u: [70.6, 80.8], w: [16.2, 39.2], eave: 8.3, rise: 2.3, roof: "front", wall: "white", tone: "copperRed", door: 0.5, note: NUMBER },
  { id: "way/1073611427", name: "1106 18th Avenue South", plate: "1106", side: "S", u: [57.3, 68], w: [16.8, 35.1], eave: 3.3, rise: 3.2, roof: "front", wall: "white", tone: "brown", porch: "brown", chimney: 0.8, door: 0.4, note: NUMBER },
  { id: "way/792243682", name: "1207 18th Avenue South", plate: "VU REAL ESTATE", side: "N", u: [41, 53.4], w: [17.6, 31.7], eave: 6.4, rise: 3.6, roof: "hip", wall: "white", tone: "dark", dormers: 1, note: "The street number is a guess; the name is on the map." },
  { id: "way/674123039", name: "1420 18th Avenue South", plate: "1420", side: "S", u: [-433.4, -420.1], w: [16.6, 31.1], eave: 6.2, rise: 4.2, roof: "hip", wall: "orange", tone: "steel", porch: "steel", dormers: 1, dormerTone: "teal", note: NUMBER },
  { id: "way/674123040", name: "1418 18th Avenue South", plate: "1418", side: "S", u: [-417.5, -404.9], w: [17.3, 30.5], eave: 6.2, rise: 4.2, roof: "hip", wall: "orange", tone: "steel", porch: "steel", dormers: 1, dormerTone: "teal", door: 0.62, more: [{ k: "unit", x: -2, y: 0, back: 3.5, w: 4, h: 5.6, d: 5.5, tone: "orange" }, { k: "gable", x: -2, y: 5.6, back: 0.3, w: 4.8, h: 2.4, depth: 6.4, tone: "steel" }], note: NUMBER },
  { id: "way/674081608", name: "1602 18th Avenue South", plate: "1602", side: "S", u: [-537.4, -524.9], w: [19.4, 33.3], eave: 5.4, rise: 3.4, roof: "side", wall: "cream", tone: "gray", porch: "gray", dormers: 2 },
  { id: "way/674081607", name: "1604 18th Avenue South", plate: "1604", side: "S", u: [-553.6, -540.4], w: [18.1, 33.1], eave: 5.6, rise: 3.6, roof: "side", wall: "red", tone: "tan", porch: "tan", dormers: 2, chimney: 0.86, rear: { x: [1.6, 13.2], depth: 13, top: 5.4, roof: "copperRed" } },
  { id: "way/674081606", name: "1606 18th Avenue South", plate: ["1606", "APARTMENTS"], side: "S", u: [-586.9, -556.7], w: [18.1, 30.1], eave: 8.9, rise: 3.4, roof: "side", wall: "dark", tone: "tan", dormers: 1, chimney: 0.42 },
  { id: "way/674080373", name: "1601 18th Avenue South", plate: "1601", side: "N", u: [-536.8, -522.2], w: [17.4, 35], eave: 6.6, rise: 4.0, roof: "hip", wall: "red", tone: "slate", porch: "slate", dormers: 1, note: "Hidden by trees: roof and color are guesses." },
  { id: "way/674080374", name: "1603 18th Avenue South", plate: "1603", side: "N", u: [-553.2, -537.7], w: [17.8, 34], eave: 6.0, rise: 4.0, roof: "side", wall: "red", tone: "slate", porch: "trimWhite", dormers: 1, note: "Hidden by trees: roof and color are guesses." },
  { id: "way/674080375", name: "Foxden", plate: "FOXDEN", side: "N", u: [-576, -558.2], w: [17.8, 33.8], eave: 6.3, rise: 3.6, roof: "side", wall: "brown", tone: "gray", porch: "trimWhite", rear: { x: [0, 5], depth: 9, top: 6 }, note: "Hidden by trees: roof and color are guesses." },
];
const on17: readonly House[] = [
  // West side, north of Edgehill, from 1029 down to the corner.
  { id: "way/1073611416", name: "1029 17th Avenue South", plate: ["INTERIOR", "ANTHOLOGY"], side: "N", u: [129.1, 141.1], w: [15.1, 36.9], eave: 5.8, rise: 2.0, roof: "front", wall: "gray", tone: "steel", porch: "trimWhite", note: "Tenant from a leasing flyer; which house is 1029 is counted from numbered neighbours." },
  { id: "way/1073611417", name: "1031 17th Avenue South", plate: ["REAL MUSIC WORKS"], side: "N", u: [114.7, 127.9], w: [13.5, 39.4], eave: 4.6, rise: 4.0, roof: "side", wall: "red", tone: "copperRed", porch: "copperRed", dormers: 1, note: "Tenant from a leasing flyer; which house is 1031 is counted from numbered neighbours." },
  { id: "way/1073611418", name: "1101 17th Avenue South", plate: "1101", side: "N", u: [100.1, 113.6], w: [14, 33.1], eave: 5.4, rise: 3.6, roof: "side", wall: "white", tone: "green", porch: "green", dormers: 1, note: NUMBER },
  { id: "way/1073611419", name: "1103 17th Avenue South", plate: "1103", side: "N", u: [86.3, 98.7], w: [13.9, 34.9], eave: 6.0, rise: 2.8, roof: "hip", wall: "white", tone: "orange", porch: "copperRed", note: NUMBER },
  { id: "way/1073611420", name: "1105 17th Avenue South", plate: "1105", side: "N", u: [70.5, 83.4], w: [14.4, 32.9], eave: 6.6, rise: 4.2, roof: "hip", wall: "gray", tone: "slate", porch: "slate", dormers: 1, note: NUMBER },
  { id: "way/1073611421", name: "1107 17th Avenue South", plate: ["SONG SPOT"], side: "N", u: [54.7, 66.9], w: [14.1, 30.6], eave: 6.0, rise: 3.6, roof: "side", wall: "cream", tone: "slate", porch: "slate", dormers: 1, chimney: 0.2, note: "Under a tree in every picture: color and roof are guesses. Tenant from a leasing flyer." },
  { id: "way/1073611425", name: "1109 17th Avenue South", plate: "1109", side: "N", u: [39.4, 52.3], w: [16.6, 34], eave: 5.8, rise: 4.0, roof: "side", wall: "slate", tone: "tan", porch: "tan", chimney: 0.9, more: [{ k: "poly", pts: [[1.6, 5.2], [11.4, 5.2], [6.5, 9.0]], out: -17.2, thick: 15.8, tone: "tan" }, { k: "unit", x: 6.5, y: 0, back: 24.6, w: 9, h: 5.3, d: 14.6, tone: "slate" }], note: NUMBER },
  { id: "way/1073611426", name: "1111 17th Avenue South", plate: "1111", side: "N", u: [9.4, 22.8], w: [14.1, 36.6], eave: 6.2, rise: 3.6, roof: "hip", wall: "gray", tone: "copperRed", porch: "copperRed", dormers: 1, chimney: 0.7, door: 0.35, note: NUMBER },
  // West side, from the academy to Horton.
  { id: "way/1073611438", name: "1219 17th Avenue South", plate: "1219", side: "N", u: [-168, -156.4], w: [16.4, 32], eave: 5.6, rise: 2.8, roof: "front", wall: "black", tone: "slate", door: 0.3, more: [box(5.8, 0.35, 11.6, 5.1, 0.07, "navy")], rear: { x: [0, 11], depth: 8.6, top: 5.6, roof: "black" }, note: NUMBER },
  { id: "way/1073612090", name: "1221 17th Avenue South", plate: "1221", side: "N", u: [-189.3, -177.1], w: [16.4, 33.8], eave: 3.7, rise: 3.8, roof: "side", wall: "gray", tone: "tan", porch: "tan", dormers: 1, rear: { x: [3.4, 8.6], depth: 2.6, top: 1.2, roof: "maroon" }, note: NUMBER },
  { id: "way/1073612091", name: "1223 17th Avenue South", plate: "1223", side: "N", u: [-203.3, -190.7], w: [14.3, 33.3], eave: 6.6, rise: 0, roof: "flat", wall: "cream", tone: "gray", trim: "maroon", porch: "maroon" },
  { id: "way/1073612092", name: "1225 17th Avenue South", plate: ["1225", "PARDON OUR DUST"], side: "N", u: [-217.7, -207.2], w: [14.7, 25], eave: 6.4, rise: 3.6, roof: "hip", wall: "slate", tone: "steel", porch: "steel", more: [box(8.4, 1.0, 1.3, 1.7, 0.07, "deckWood"), box(2.0, 4.1, 1.3, 1.7, 0.07, "deckWood")], note: `Boarded up and under repair in October 2025. ${NUMBER}` },
  { id: "way/1073612093", name: "1227 17th Avenue South", plate: "1227", side: "N", u: [-235.6, -222], w: [18.6, 37.6], eave: 6.5, rise: 2.9, roof: "side", wall: "brown", tone: "brown", dormers: 3, dormerTone: "steel", more: [{ k: "deck", x0: 0.4, x1: 13.2, from: 19.2, to: 22.2, y: 3.1, tone: "deckWood", rail: "deckWood" }], note: NUMBER },
  { id: "way/1073612094", name: "1229 17th Avenue South", plate: "1229", side: "N", u: [-251.9, -237.3], w: [17.5, 39.4], eave: 4.8, rise: 4.4, roof: "side", wall: "white", tone: "slate", porch: "slate", dormers: 1, chimney: 0.15, note: "A music publisher bought it in 2022; its present tenant could not be confirmed." },
  { id: "way/1073612095", name: "1231 17th Avenue South", plate: ["MUSICROW MAGAZINE"], side: "N", u: [-268.8, -253.6], w: [30.8, 55], eave: 4.2, rise: 3.6, roof: "side", wall: "wood", tone: "maroon", porch: "maroon", chimney: 0.8, note: "The address is the magazine's; which house carries it is counted from 1223." },
  { id: "strip/1233-17th", name: "1233 17th Avenue South", plate: "1233", side: "N", u: [-284, -270.4], w: [14.8, 27.4], eave: 5.2, rise: 3.6, roof: "side", wall: "slate", tone: "gray", porch: "trimWhite", dormers: 2, note: `Not on the map; placed from the picture. ${NUMBER}` },
  { id: "way/674123041", name: "Offices at 17th and 18th", plate: ["OFFICE SUITES"], side: "N", u: [-441.5, -419.9], w: [24.4, 32.4], eave: 6.2, rise: 2.4, roof: "side", wall: "brown", tone: "brown", more: [{ k: "unit", x: 26.4, y: 0, back: 4, w: 9.4, h: 6.2, d: 24, tone: "brown" }, { k: "gable", x: 26.4, y: 6.2, back: -8.2, w: 10.4, h: 2.6, depth: 25, tone: "brown" }, { k: "unit", x: 25, y: 6.2, back: -4, w: 1.6, h: 4.2, d: 1.2, tone: "red" }], note: "Its name could not be confirmed." },
  { id: "way/674123079", name: "1505 17th Avenue South", plate: "1505", side: "N", u: [-474.2, -459], w: [18.4, 36], eave: 3.4, rise: 3.4, roof: "side", wall: "white", tone: "gray", porch: "trimWhite", note: `Under trees: a guess in color. ${NUMBER}` },
  { id: "way/674123078", name: "1507 17th Avenue South", plate: "1507", side: "N", u: [-490.2, -474.6], w: [18.6, 31.7], eave: 3.8, rise: 3.4, roof: "side", wall: "white", tone: "slate", porch: "slate", note: NUMBER },
  { id: "way/674123077", name: "1509 17th Avenue South", plate: "1509", side: "N", u: [-505.2, -491.8], w: [18.7, 36.5], eave: 4.8, rise: 4.4, roof: "front", wall: "slate", tone: "steel", porch: "steel" },
  { id: "way/674123076", name: "1511 17th Avenue South", plate: "1511", side: "N", u: [-522.7, -510.7], w: [17.8, 34.1], eave: 4.2, rise: 3.2, roof: "hip", wall: "cream", tone: "brown", porch: "brown", note: NUMBER },
  { id: "way/674123075", name: "1513 17th Avenue South", plate: "1513", side: "N", u: [-539.5, -525.3], w: [18, 32.5], eave: 3.8, rise: 3.2, roof: "side", wall: "red", tone: "gray", porch: "gray", dormers: 1, note: `No clear picture: a guess in roof and color. ${NUMBER}` },
  // East side, as far as the map goes.
  { id: "way/1073611436", name: "1212 17th Avenue South", plate: "1212", side: "S", u: [-115.3, -103], w: [12.6, 26.6], eave: 3.3, rise: 3.0, roof: "side", wall: "red", tone: "gray", porch: "gray", dormers: 1, note: NUMBER },
  { id: "way/1073611440", name: "1216 17th Avenue South", plate: "1216", side: "S", u: [-146.7, -135.5], w: [13.4, 26.3], eave: 6.8, rise: 3.8, roof: "hip", wall: "cream", tone: "gray", porch: "gray", dormers: 1, note: `Under trees: a guess in roof and color. ${NUMBER}` },
  { id: "way/1073611439", name: "1218 17th Avenue South", plate: "1218", side: "S", u: [-167.1, -154.7], w: [13.1, 26.6], eave: 6.4, rise: 3.6, roof: "side", wall: "red", tone: "slate", porch: "trimWhite", note: `Under trees: a guess in roof and color. ${NUMBER}` },
  { id: "way/1073611441", name: "1220 17th Avenue South", plate: "1220", side: "S", u: [-183.6, -169], w: [13.9, 29.9], eave: 10.4, rise: 0, roof: "flat", wall: "white", tone: "white", door: 0.7, more: [box(4.2, 0.2, 5.4, 2.4, 0.08, "ink"), { k: "deck", x0: 7.4, x1: 14.2, from: 0.4, to: 5, y: 10.4, tone: "deckWood", rail: "ink" }, box(4.2, 6.6, 5.6, 0.16, 1.2, "steel"), box(4.2, 7.6, 5.6, 0.06, 1.2, "ink")], note: `The narrow white modern house. ${NUMBER}` },
  { id: "way/1073611443", name: "1222 17th Avenue South", plate: "1222", side: "S", u: [-200.6, -185.4], w: [14.9, 28.5], eave: 3.6, rise: 4.0, roof: "side", wall: "tan", tone: "brown", porch: "brown", dormers: 2, note: NUMBER },
  { id: "way/1073611444", name: "1224 17th Avenue South", plate: "1224", side: "S", u: [-218.3, -205.2], w: [13, 33.2], eave: 4.8, rise: 3.6, roof: "front", wall: "cream", tone: "gray", porch: "gray", note: `Under trees: a guess in roof and color. ${NUMBER}` },
  { id: "way/1073612096", name: "1228 17th Avenue South", plate: "1228", side: "S", u: [-252.3, -241.7], w: [14.2, 34], eave: 3.3, rise: 3.4, roof: "front", wall: "white", tone: "tan", porch: "tan", note: NUMBER },
  { id: "way/1073612097", name: "1230 17th Avenue South", plate: "1230", side: "S", u: [-269.2, -254.4], w: [15.2, 29.5], eave: 5.2, rise: 2.6, roof: "hip", wall: "slate", tone: "tan", porch: "tan", note: NUMBER },
  { id: "way/1073612098", name: "1232 17th Avenue South", plate: "1232", side: "S", u: [-285.5, -274.9], w: [14, 31.9], eave: 3.7, rise: 3.0, roof: "front", wall: "slate", tone: "roofTin", porch: "roofTin", note: `The cottage with solar panels at Horton. ${NUMBER}` },
  { id: "way/674123048", name: "1420 17th Avenue South", plate: "1420", side: "S", u: [-422, -407.6], w: [17, 34.9], eave: 4.0, rise: 4.0, roof: "side", wall: "red", tone: "steel", porch: "copperRed", dormers: 2, note: NUMBER },
  { id: "way/674123049", name: "1422 17th Avenue South", plate: "1422", side: "S", u: [-440.4, -424.5], w: [17.8, 33.8], eave: 3.6, rise: 2.9, roof: "hip", wall: "red", tone: "copperRed", note: NUMBER },
  { id: "way/674123050", name: "1500 17th Avenue South", plate: "1500", side: "S", u: [-455.4, -443.2], w: [15.7, 32.2], eave: 3.9, rise: 3.7, roof: "front", wall: "white", tone: "slate", porch: "slate" },
  { id: "way/674123051", name: "1502 17th Avenue South", plate: "1502", side: "S", u: [-472, -459.6], w: [16.1, 30.3], eave: 4.0, rise: 3.8, roof: "side", wall: "slate", tone: "slate", porch: "slate", dormers: 1, note: NUMBER },
  { id: "way/674123052", name: "1504 17th Avenue South", plate: "1504", side: "S", u: [-485.8, -473.1], w: [14.4, 34.5], eave: 3.8, rise: 3.0, roof: "front", wall: "gray", tone: "roofTin", porch: "roofTin", note: NUMBER },
  { id: "way/674123053", name: "1506 17th Avenue South", plate: "1506", side: "S", u: [-501.2, -489.7], w: [13.7, 31.4], eave: 3.8, rise: 3.6, roof: "front", wall: "stone", tone: "steel", porch: "steel", chimney: 0.8, note: NUMBER },
  { id: "way/674123054", name: "1508 17th Avenue South", plate: "1508", side: "S", u: [-515.8, -507.9], w: [16.5, 29], eave: 4.6, rise: 3.3, roof: "front", wall: "cream", tone: "steel", note: `Under trees: a guess in color. ${NUMBER}` },
];

// 1105 18th: the long flat-roofed daycare next to the condominium.
const daycare: Lot = {
  id: "way/792244259", name: "18th Avenue Childcare", side: "N", u: [55.2, 82], front: -17.9, depth: 59.6, height: 3.9, wall: "brown",
  windows: row(1, 25.8, 6, 1.0, 2.2, 1.5, { cols: 2, panes: "pane", frame: "iron" }).filter((_, i) => i !== 2), doors: [{ x: 11.3, w: 1.8, h: 2.3, name: "18th Avenue Childcare" }],
  ops: [box(13.4, 3.4, 27, 0.7, 0.3, "trimWhite"), { k: "unit", x: 13.4, y: 3.96, back: 29.8, w: 26, h: 0.08, d: 58.8, tone: "black" }, { k: "awning", x: 11.3, y: 2.5, w: 3.4, h: 0.6, out: 1.5, tone: "blue" }, ...[5, 12, 19].flatMap((x) => [10, 22, 34, 46].map((b): Op => plant(x + (b % 3), 4, b, 1.5, 0.9, 1.0)))],
  signs: [{ x: 19.4, y: 2.68, w: 4.6, h: 0.55, lines: ["18TH AVE CHILDCARE"], bg: "#2f6fa8", ink: "#ffffff", neon: 0.3 }],
};

const box4 = (id: string, kind: Ground["kind"], u0: number, u1: number, w0: number, w1: number): Ground => ({ id, kind, ring: [[u0, w0], [u1, w0], [u1, w1], [u0, w1]] });
/** The front walk of a house, from the sidewalk to its steps. */
export const walk = (h: House): Ground => { const x = (h.u[1] - h.u[0]) * (h.door ?? 0.5), u = h.side === "S" ? h.u[1] - x : h.u[0] + x, s = h.side === "S" ? 1 : -1; return { id: `walk-${h.id.replace(/\W+/g, "-")}`, kind: "plaza", ring: [[u - 0.65, s * 6.6], [u + 0.65, s * 6.6], [u + 0.65, s * (h.w[0] - 0.4)], [u - 0.65, s * (h.w[0] - 0.4)]] }; };
const line = (u0: number, u1: number, w: number, skip: readonly number[] = []): CarRow => ({ from: [u0, w], to: [u1, w], turn: 90, skip });

const ground18: readonly Ground[] = [
  // Roberts Academy: brick walks round the oval lawn of the court, lawns to the streets.
  box4("ra-walk-n", "plaza", -71.9, -69.7, 20, 41.2), box4("ra-walk-s", "plaza", -82.1, -79.9, 20, 41.2), box4("ra-apron", "plaza", -82.1, -69.7, 41.2, 45.8), box4("ra-cross", "plaza", -84, -68, 16.4, 20), box4("ra-gate", "plaza", -77.4, -74.4, 6.4, 16.4), box4("ra-oval", "lawn", -79.9, -71.9, 20, 41.2),
  box4("ra-side-n", "lawn", -69.7, -64.8, 27.6, 48.4), box4("ra-side-s", "lawn", -87.1, -82.1, 27.6, 48.4), box4("ra-west-s", "lawn", -117.4, -84, 6.4, 23.9), box4("ra-west-n", "lawn", -68, -42, 6.4, 23.9), box4("ra-west-c", "lawn", -84, -77.4, 6.4, 16.4), box4("ra-west-d", "lawn", -74.4, -68, 6.4, 16.4),
  box4("ra-north-walk", "plaza", -41.8, -7, 49.6, 52), box4("ra-north-w", "lawn", -41.8, -7, 6.4, 49.6), box4("ra-north-e", "lawn", -41.8, -7, 52, 104), box4("ra-back", "lawn", -117.4, -42, 82.6, 104), box4("ra-south", "lawn", -117.3, -110, 24, 48.4),
  // The university's lots along 18th, the paved court of 1400, and the lots at Edgehill and in front of the apartments.
  { id: "lot-77", kind: "road", ring: [[-289, 8.4], [-123, 8.4], [-123, 70], [-248, 70], [-248, 60], [-289, 60]] }, box4("lot-hill", "road", -199, -148, -44, -9.4), box4("lot-corner", "road", 5, 37, -52, -12), box4("lot-edgehill", "road", 5, 54, 10, 63), box4("sony-court", "plaza", -372, -339, 8, 48), box4("lot-court", "road", -518, -478, 8.4, 18.4),
  box4("court-walk", "plaza", -499.4, -496.8, 18.4, 39.4), box4("court-lawn-n", "lawn", -496.8, -488, 19, 39.4), box4("court-lawn-s", "lawn", -508.6, -499.4, 19, 39.4), box4("condo-drive", "road", 110.4, 117, -78, -9), ...on18.map(walk),
];
const cars18: readonly CarRow[] = [
  line(-284, -207, 24, [3, 7, 8, 14, 19]), line(-200, -128, 24, [2, 6, 11, 12, 20]), line(-284, -207, 29.6, [1, 5, 13, 16, 22]), line(-200, -150, 29.6, [4, 9, 15]), line(-284, -207, 43, [0, 6, 7, 12, 21, 24]), line(-284, -224, 48.6, [2, 9, 10, 17]), line(-244, -130, 65, [1, 2, 3, 8, 13, 14, 20, 27, 28, 29, 36]),
  line(-194, -152, -18, [2, 7, 12]), line(-194, -152, -32, [1, 5, 6, 11]), line(-194, -152, -37.6, [3, 8]), line(10, 32, -19, [4]), line(12, 30, -34, [3]), line(12, 30, -39.6), line(10, 50, 22, [2, 5, 6, 11]), line(10, 50, 27.6, [1, 7, 8, 12]), line(12, 48, 44, [0, 3, 4, 9, 10]),
  { from: [-344, 31], to: [-344, 43], turn: 0, skip: [2] }, line(-513, -484, 14, [0, 1, 3, 4, 7, 8]),
];
const curb = (): number => 4.4;

/** One strip for each street. New development: strip/roberts-academy. */
export const COMMONS_EDGE: readonly Strip[] = [
  { id: "CommonsEdge18", name: "18th Avenue South", frame: { grid: 8.8, x: 641, z: -502, curb, paved: false }, lots: [robertsAcademy(), sonyBuilding(), condo1101(), whiteCourt(), daycare, ...on18.map(house)],
    replaces: ["way/704646226", "way/544597193", "way/544662589", "way/544662581", "way/544662587", "way/544662585", "way/1073611437"], ground: ground18, cars: cars18 },
  { id: "CommonsEdge17", name: "17th Avenue South", frame: { grid: 8.5, x: 755, z: -517, curb, paved: false }, lots: on17.map(house), replaces: [], ground: on17.map(walk) },
];
