// The bones of Honky Tonk Central: walls in brick, barn board and carriage steel, floors, ceilings, the three stairs, the rails, and the two balconies
// over Broadway on each upper floor with their glass folded back.
import { BALCONY, BAYS, CEILING, FLIGHTS, FLOORS, HOLES, LEVEL, ROOFS, PLATES, RAILS, RUGS, SLAB, toWorld, WALLS, type Finish, type FloorId, type FloorFinish, type Opening, type Rect, type Span, type Wall } from "../../../shared/honkyTonkPlan";
import { tri, vert, type MeshData, type V } from "../buildingGeometry";
import { cutRect } from "../casaRosa/shell";
import { Sculpt, shade, type Rgb } from "../sculptKit";
import { bar, R, range, T, WHITE, type Kit } from "./kit";
import type { ArtName } from "./print";

interface Paper { art?: ArtName; size: number; tint: Rgb; dado?: true }
const PAPERS: Readonly<Record<Finish, Paper>> = {
  brick: { art: "brick", size: R.repeat.brick, tint: T.oldBrick }, barn: { art: "barn", size: R.repeat.barn, tint: WHITE }, steel: { size: 1, tint: T.railcar, dado: true }, dark: { size: 1, tint: T.dark }, tile: { art: "subway", size: R.repeat.subway, tint: WHITE }, plaster: { size: 1, tint: T.plaster },
};
const BOARDS: Readonly<Record<FloorFinish, { art: ArtName; size: number; tint: Rgb }>> = {
  wood: { art: "wood", size: R.repeat.wood, tint: R.floors.woodFloor }, checker: { art: "checker", size: R.repeat.checker, tint: R.floors.tileFloor }, hex: { art: "hex", size: R.repeat.hex, tint: R.floors.hexTile }, barnFloor: { art: "wood", size: R.repeat.wood, tint: R.floors.barnBoardFloor },
};

/** One straight piece of wall. Both faces carry their own finish. */
function piece(kit: Kit, w: Wall, from: number, to: number, y0: number, y1: number): void {
  if (to - from < 0.01 || y1 - y0 < 0.01) return;
  const mid = (from + to) / 2, along = w.dir === "x", mesh = kit.floors[w.floor].solid, half = w.t / 2, len = to - from;
  const s = along ? kit.at(w.floor, mid, w.at, "back", 0, mesh) : kit.at(w.floor, w.at, mid, "right", 0, mesh);
  for (const [side, finish] of [[0, w.high], [Math.PI, w.low]] as const) {
    const f = s.part([0, 0, 0], side), p = PAPERS[finish], flip = side ? -1 : 1, sign = along ? flip : -flip; // which way +x of the face runs along the wall
    const shift = mid * sign, g = f.part([-shift, 0, 0]);
    if (p.art) kit.tiled(g, p.art, [-len / 2 + shift, len / 2 + shift], [y0, y1], half, p.size, p.tint, mesh);
    else f.face([[-len / 2, y0, half], [len / 2, y0, half], [len / 2, y1, half], [-len / 2, y1, half]], [0, y0, 0], p.tint);
    if (p.dado) { const d = kit.into(kit.floors[w.floor].detail, f); for (const [y, h, tone] of [[0, 0.7, T.teal], [0.78, 0.05, T.red], [2.62, 0.05, T.red]] as const) if (y >= y0 - 0.01 && y + h <= y1 + 0.01) d.box(0, y, half + 0.012, len, h, 0.024, tone); const n = Math.max(1, Math.round(len / 0.5)); for (const i of range(n)) for (const y of [0.9, 2.5]) if (y > y0 && y < y1) d.box(-len / 2 + ((i + 0.5) * len) / n, y, half + 0.006, 0.03, 0.03, 0.012, T.chrome); }
  }
  const edge = w.high === "dark" || w.low === "dark" ? T.walnut : T.oak;
  for (const x of [-1, 1]) s.face([[(x * len) / 2, y0, -half], [(x * len) / 2, y0, half], [(x * len) / 2, y1, half], [(x * len) / 2, y1, -half]], [0, y0, 0], edge);
  s.face([[-len / 2, y1, -half], [len / 2, y1, -half], [len / 2, y1, half], [-len / 2, y1, half]], [0, y0, 0], edge);
  if (y0 > 0.01) s.face([[-len / 2, y0, -half], [len / 2, y0, -half], [len / 2, y0, half], [-len / 2, y0, half]], [0, y1, 0], edge);
  const at: Span = [w.at - half, w.at + half], run: Span = [from, to];
  kit.blockers.push({ x: along ? run : at, b: along ? at : run, y0: LEVEL[w.floor] + y0, y1: LEVEL[w.floor] + y1 });
}

const FRAME = 0.1;
function opening(kit: Kit, w: Wall, o: Opening): void {
  const mid = (o.from + o.to) / 2, along = w.dir === "x", wide = o.to - o.from, sill = o.sill ?? 0, d = w.t / 2;
  const s = along ? kit.at(w.floor, mid, w.at, "back") : kit.at(w.floor, w.at, mid, "right"), glass = kit.into(kit.clear, s);
  const trim = o.kind === "door" ? T.oxblood : o.kind === "arch" || o.kind === "gap" ? (w.floor === 2 ? T.brass : T.walnut) : T.iron;
  if (o.kind === "arch") { // a low round head made of thin slices
    const rise = Math.min(R.arch, wide / 2), n = 12, y = (k: number): number => o.head - rise + rise * Math.sqrt(Math.max(0, 1 - (2 * k - 1) ** 2));
    for (const i of range(n)) { const a = -wide / 2 + (wide * i) / n, b = a + wide / n, ya = y(i / n), yb = y((i + 1) / n); for (const z of [-d - 0.02, d + 0.02]) s.face([[a, ya, z], [b, yb, z], [b, o.head + 0.001, z], [a, o.head + 0.001, z]], [a, ya, 0], trim); s.face([[a, ya, -d - 0.02], [b, yb, -d - 0.02], [b, yb, d + 0.02], [a, ya, d + 0.02]], [a, o.head + 1, 0], shade(trim, 0.86)); }
  }
  for (const x of [-1, 1]) s.box(x * (wide / 2 + FRAME / 2 - 0.02), sill, 0, FRAME, o.head - sill, w.t + 0.07, trim);
  s.box(0, o.head, 0, wide + 2 * FRAME, FRAME, w.t + 0.07, trim);
  if (sill) s.box(0, sill - 0.06, 0, wide + 0.2, 0.08, w.t + 0.18, o.kind === "gap" ? T.oak : trim);
  if (o.kind === "window") {
    const bars = Math.max(2, Math.round(wide / 1.3)); for (const i of range(bars - 1)) s.box(-wide / 2 + ((i + 1) * wide) / bars, sill, 0, 0.06, o.head - sill, 0.07, trim); s.box(0, sill + (o.head - sill) * 0.66, 0, wide, 0.06, 0.07, trim);
    glass.face([[-wide / 2, sill, 0], [wide / 2, sill, 0], [wide / 2, o.head, 0], [-wide / 2, o.head, 0]], [0, sill, -1], WHITE);
    kit.blockers.push({ x: along ? [o.from, o.to] : [w.at - d, w.at + d], b: along ? [w.at - d, w.at + d] : [o.from, o.to], y0: LEVEL[w.floor] + sill, y1: LEVEL[w.floor] + o.head });
  }
  if (o.kind === "balcony") { // glass leaves folded flat against each other at both ends, standing into the room
    s.box(0, 0.001, 0, wide, 0.012, w.t + 0.05, T.steel);
    for (const e of [-1, 1]) { for (const k of range(2)) { const x = e * (wide / 2 - 0.06 - k * 0.1), leaf = s.part([x, 0, d + 0.42]); for (const z of [-0.37, 0.37]) leaf.box(0, 0.03, z, 0.05, o.head - 0.05, 0.06, trim); for (const y of [0.03, 1.0, o.head - 0.1]) leaf.box(0, y, 0, 0.05, 0.08, 0.72, trim); kit.into(kit.clear, leaf).face([[0, 0.1, -0.35], [0, 0.1, 0.35], [0, o.head - 0.1, 0.35], [0, o.head - 0.1, -0.35]], [e, 1, 0], WHITE); } kit.block(s, e < 0 ? [-wide / 2, -wide / 2 + 0.2] : [wide / 2 - 0.2, wide / 2], [d, d + 0.84], 0, o.head); }
  }
  if (o.kind === "exit") { // a pair of glazed doors, shut
    for (const i of range(2)) { const c = -wide / 2 + ((i + 0.5) * wide) / 2, lw = wide / 2 - 0.02; for (const x of [-1, 1]) s.box(c + (x * (lw - 0.1)) / 2, 0, 0, 0.1, o.head, 0.06, T.oak); for (const [y, h] of [[0, 0.32], [1.0, 0.1], [o.head - 0.12, 0.12]] as const) s.box(c, y, 0, lw, h, 0.06, T.oak); s.limb([[c + (i ? -1 : 1) * (lw / 2 - 0.17), 0.95, 0.09, 0.018], [c + (i ? -1 : 1) * (lw / 2 - 0.17), 1.45, 0.09, 0.018]], 6, T.brass); }
    glass.face([[-wide / 2, 0.02, 0], [wide / 2, 0.02, 0], [wide / 2, o.head, 0], [-wide / 2, o.head, 0]], [0, 1, -1], WHITE); kit.block(s, [-wide / 2, wide / 2], [-0.1, 0.1], 0, o.head);
    const over = o.transom?.[1] ?? o.head; kit.neon(s).box(0, over + 0.17, d + 0.05, 0.56, 0.28, 0.06, T.ink); kit.card(s, "exit", 0, over + 0.19, d + 0.1, 0.48, 0.24);
    if (o.transom) { const [t0, t1] = o.transom; glass.face([[-wide / 2, t0, 0], [wide / 2, t0, 0], [wide / 2, t1, 0], [-wide / 2, t1, 0]], [0, t0, -1], WHITE); for (const y of [t0, t1]) s.box(0, y - 0.03, 0, wide, 0.06, w.t + 0.05, trim); s.box(0, t0, 0, 0.06, t1 - t0, 0.07, trim); kit.block(s, [-wide / 2, wide / 2], [-0.1, 0.1], t0, t1); }
  }
}

function walls(kit: Kit): void {
  for (const w of WALLS) {
    const top = w.top ?? CEILING[w.floor] - LEVEL[w.floor]; let at = w.from;
    for (const o of [...(w.openings ?? [])].sort((p, q) => p.from - q.from)) { piece(kit, w, at, o.from, 0, top); piece(kit, w, o.from, o.to, 0, o.sill ?? 0); piece(kit, w, o.from, o.to, o.head, o.transom?.[0] ?? top); if (o.transom) piece(kit, w, o.from, o.to, o.transom[1], top); opening(kit, w, o); at = o.to; }
    piece(kit, w, at, w.to, 0, top);
  }
}

function plates(kit: Kit): void {
  for (const { floor, rect, finish } of PLATES) {
    const y = LEVEL[floor], holes = HOLES.filter((h) => h.floor === floor).map((h) => h.rect), solid = kit.floors[floor].solid, rugs = RUGS.filter((q) => q.floor === floor), out = rect.b[0] < 0;
    for (const r of cutRect(rect, holes)) {
      const [x, z] = toWorld((r.x[0] + r.x[1]) / 2, (r.b[0] + r.b[1]) / 2), s = new Sculpt(floor === 1 || out ? solid : kit.floors[(floor - 1) as FloorId].solid, [x, y, z], kit.at(floor, 0, 0, "front").yaw);
      s.box(0, out ? -0.14 : -SLAB, 0, r.x[1] - r.x[0], out ? 0.12 : SLAB - 0.02, r.b[1] - r.b[0], floor === 1 || out ? T.iron : R.ceilings[(floor - 1) as 1 | 2]); // its underside is the ceiling below, and belongs to the lights there
      const b = BOARDS[finish]; for (const bare of cutRect(r, rugs.map((q) => q.rect))) kit.laid(bare, y, b.art, b.size, b.tint, solid);
      for (const q of rugs) { const u: Rect = { x: [Math.max(r.x[0], q.rect.x[0]), Math.min(r.x[1], q.rect.x[1])], b: [Math.max(r.b[0], q.rect.b[0]), Math.min(r.b[1], q.rect.b[1])] }, f = BOARDS[q.finish]; if (u.x[1] - u.x[0] > 0.01 && u.b[1] - u.b[0] > 0.01) kit.laid(u, y, f.art, f.size, f.tint, solid); }
    }
  }
  for (const r of ROOFS) { const [x, z] = toWorld((r.x[0] + r.x[1]) / 2, (r.b[0] + r.b[1]) / 2); new Sculpt(kit.floors[3].solid, [x, CEILING[3], z], kit.at(3, 0, 0, "front").yaw).box(0, 0, 0, r.x[1] - r.x[0], 0.1, r.b[1] - r.b[0], T.walnut); }
  for (const x of BAYS) for (const f of BALCONY.floors) if (f < 3) { const s = kit.at(f, x, -BALCONY.out / 2, "front"); s.box(0, LEVEL[3] - LEVEL[2] - 0.15, 0, 2 * BALCONY.half, 0.02, BALCONY.out, T.dark); } // the balcony above is the lower one's roof
}

const add = (p: V, up: number): V => [p[0], p[1] + up, p[2]];
/** A flat sloped piece to walk on. */
function slope(m: MeshData, q: readonly [V, V, V, V]): void {
  const e = [0, 1, 2].map((i) => q[1][i]! - q[0][i]!), f = [0, 1, 2].map((i) => q[3][i]! - q[0][i]!), n: V = [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!], k = (n[1] < 0 ? -1 : 1) / Math.hypot(...n), up: V = [n[0] * k, n[1] * k, n[2] * k], ids = q.map((p) => vert(m, p, up, [0, 0], [1, 1, 1, 1]));
  tri(m, ids[0]!, ids[1]!, ids[2]!, up); tri(m, ids[0]!, ids[2]!, ids[3]!, up);
}
type Line = (t: number) => { x: number; b: number; y: number };
/** A rail like a station platform's: steel posts, wire between them, an oak handrail, and an invisible wall to lean on. */
export function rail(kit: Kit, floor: FloorId, line: Line, length: number, pieces: number, tone: Rgb = T.iron): void {
  const s = new Sculpt(kit.floors[floor].detail, [0, 0, 0]), wall = new Sculpt(kit.walk, [0, 0, 0]), n = Math.max(1, Math.round(length / 1.1)), H = R.rail, P = (t: number, up: number): V => { const p = line(t); return kit.point(p.x, p.b, p.y + up); };
  for (const i of range(n + 1)) { const p = P(i / n, 0); bar(s, p[0], p[1], p[2], 0.05, H, 0.05, tone); }
  for (const i of range(pieces)) {
    const a = i / pieces, b = (i + 1) / pieces, p = P(a, 0), q = P(b, 0), dx = q[0] - p[0], dz = q[2] - p[2], len = Math.hypot(dx, dz) || 1, nx = (-dz / len) * 0.05, nz = (dx / len) * 0.05;
    for (const [up, r, c] of [[H, 0.04, T.oak], [0.86, 0.008, T.steel], [0.68, 0.008, T.steel], [0.5, 0.008, T.steel], [0.32, 0.008, T.steel], [0.14, 0.016, tone]] as const) s.limb([[...add(p, up), r], [...add(q, up), r]] as const, r > 0.02 ? 6 : 3, c);
    const ring = (up: number): V[] => [[p[0] + nx, p[1] + up, p[2] + nz], [q[0] + nx, q[1] + up, q[2] + nz], [q[0] - nx, q[1] + up, q[2] - nz], [p[0] - nx, p[1] + up, p[2] - nz]]; wall.prism(ring(-0.1), ring(H), WHITE);
  }
}

/** Straight steps over the slope the player really walks on: oak treads, steel nosing, a painted riser. Nobody gets in under them. */
export function stair(kit: Kit, f: { floor: FloorId; x: Span; foot: number; head: number; from: number; to: number; risers: number; open: readonly (0 | 1)[] }): void {
  const at3 = kit.point.bind(kit);
  const detail = new Sculpt(kit.floors[f.floor].detail, [0, 0, 0]), solid = new Sculpt(kit.floors[f.floor].solid, [0, 0, 0]), rise = (f.to - f.from) / f.risers, run = (f.head - f.foot) / f.risers, tones = [T.red, T.cream] as const;
  for (const i of range(f.risers)) {
    const b0 = f.foot + i * run, b1 = b0 + run, y = f.from + rise * (i + 1), [x0, x1] = f.x, ring = (h: number): V[] => [at3(x0, b0, h), at3(x1, b0, h), at3(x1, b1, h), at3(x0, b1, h)];
    detail.prism(ring(y - rise - 0.02), ring(y - 0.045), tones[i % 2]!); detail.prism(ring(y - 0.045), ring(y), i % 2 ? T.oak : shade(T.oak, 1.08)); const e = Math.sign(run) * 0.02; detail.prism([at3(x0, b0 - e, y - 0.05), at3(x1, b0 - e, y - 0.05), at3(x1, b0 + e, y - 0.05), at3(x0, b0 + e, y - 0.05)], [at3(x0, b0 - e, y + 0.006), at3(x1, b0 - e, y + 0.006), at3(x1, b0 + e, y + 0.006), at3(x0, b0 + e, y + 0.006)], T.steel);
    slope(kit.walk, [at3(x0, b0, y - rise), at3(x1, b0, y - rise), at3(x1, b1, y), at3(x0, b1, y)]);
    kit.blockers.push({ x: [x0, x1], b: [Math.min(b0, b1), Math.max(b0, b1)], y0: f.from, y1: y });
    for (const [x, o] of [[x0, x1], [x1, x0]] as const) solid.face([at3(x, b0, f.from), at3(x, b1, f.from), at3(x, b1, y - 0.02), at3(x, b0, y - 0.02)], at3(o, b0, f.from + 0.1), i % 2 ? T.walnut : shade(T.walnut, 1.12)); // boxed in below
  }
  solid.face([at3(f.x[0], f.head, f.from), at3(f.x[1], f.head, f.from), at3(f.x[1], f.head, f.to - 0.02), at3(f.x[0], f.head, f.to - 0.02)], at3(f.x[0], f.head - run, f.from), T.walnut);
  const len = Math.abs(f.head - f.foot); for (const side of f.open) { const x = f.x[side] + (side ? -0.05 : 0.05); rail(kit, f.floor, (t) => ({ x, b: f.foot + (f.head - f.foot) * t, y: f.from + (f.to - f.from) * t }), len, Math.ceil(len / 1.2)); }
}

export function buildShell(kit: Kit): void {
  walls(kit); plates(kit); for (const f of FLIGHTS) stair(kit, f);
  for (const { floor, path } of RAILS) for (let i = 1; i < path.length; i++) {
    const [x0, b0] = path[i - 1]!, [x1, b1] = path[i]!, len = Math.hypot(x1 - x0, b1 - b0); rail(kit, floor, (t) => ({ x: x0 + (x1 - x0) * t, b: b0 + (b1 - b0) * t, y: LEVEL[floor] }), len, 1);
    kit.blockers.push({ x: [Math.min(x0, x1) - 0.05, Math.max(x0, x1) + 0.05], b: [Math.min(b0, b1) - 0.05, Math.max(b0, b1) + 0.05], y0: LEVEL[floor], y1: LEVEL[floor] + R.rail });
  }
  // Pressed tin over the street floor's bar and front, and steel posts down the middle of the big room on every floor.
  for (const r of [{ x: [7.7, 11.6], b: [5.4, 20] }, { x: [7.7, 21.05], b: [0.3, 5.4] }] as const) kit.laid(r as Rect, CEILING[1] - 0.025, "tin", R.repeat.tin, WHITE, kit.floors[1].detail, false);
  for (const floor of FLOORS) for (const [x, b] of [[13.05, 8.4], [13.05, 16.3], [13.05, 24.2]] as const) { const s = kit.at(floor, x, b, "front"), h = CEILING[floor] - LEVEL[floor]; s.lathe(0, 0, 0, [[0.16, 0], [0.16, 0.1], [0.1, 0.16], [0.085, 0.3], [0.085, h - 0.34], [0.12, h - 0.2], [0.2, h - 0.06], [0.2, h]], 12, floor === 2 ? T.teal : T.oxblood); kit.block(s, [-0.13, 0.13], [-0.13, 0.13], 0, h); }
}
