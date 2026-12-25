// The bones of Casa Rosa: walls with their paper, tile and brick, floors, ceilings, the three stairs and the rails round the openings.
import {
  CEILING, curvePoint, CURVE, CURVE_LENGTH, DECK_BACK, FLIGHTS, HOLES, LEVEL, PLATES, RAILS, RUGS, SLAB, toWorld, WALLS, type Finish, type FloorId, type FloorFinish, type Opening, type Rect, type Span, type Wall,
} from "../../../shared/casaRosaPlan";
import { tri, vert, type MeshData, type V } from "../buildingGeometry";
import { Sculpt, shade, type Rgb } from "../sculptKit";
import { bar, R, range, T, WHITE, type Kit } from "./kit";
import type { ArtName } from "./print";

/** What is left of a rectangle after cutting others out of it. */
export function cutRect(r: Rect, holes: readonly Rect[]): Rect[] {
  let parts: Rect[] = [r];
  for (const h of holes) parts = parts.flatMap((p) => {
    const x0 = Math.max(p.x[0], h.x[0]), x1 = Math.min(p.x[1], h.x[1]), b0 = Math.max(p.b[0], h.b[0]), b1 = Math.min(p.b[1], h.b[1]);
    if (x0 >= x1 || b0 >= b1) return [p];
    return ([{ x: [p.x[0], x0], b: p.b }, { x: [x1, p.x[1]], b: p.b }, { x: [x0, x1], b: [p.b[0], b0] }, { x: [x0, x1], b: [b1, p.b[1]] }] as Rect[]).filter((q) => q.x[1] - q.x[0] > 0.01 && q.b[1] - q.b[0] > 0.01);
  });
  return parts;
}

interface Paper { art?: ArtName; size: number; tint: Rgb; dado?: ArtName }
const PAPERS: Readonly<Record<Finish, Paper>> = {
  brick: { art: "brick", size: R.repeat.brick, tint: T.oldBrick }, roses: { art: "roses", size: R.repeat.roses, tint: WHITE, dado: "talavera" }, damask: { art: "damask", size: R.repeat.damask, tint: WHITE },
  plaster: { size: 1, tint: T.blush, dado: "talavera" }, dark: { size: 1, tint: T.plum }, tile: { size: 1, tint: T.cream, dado: "talavera" },
};
const FLOORS: Readonly<Record<FloorFinish, { art: ArtName; size: number; tint: Rgb }>> = {
  wood: { art: "wood", size: R.repeat.wood, tint: R.floors.woodFloor }, talavera: { art: "talavera", size: R.repeat.talavera, tint: R.floors.tileFloor },
  harlequin: { art: "harlequin", size: R.repeat.harlequin, tint: R.floors.harlequinTile }, velvet: { art: "damask", size: R.repeat.damask, tint: R.floors.velvetCarpet },
};

/** One straight piece of wall. Both faces carry their own finish. */
function piece(kit: Kit, w: Wall, from: number, to: number, y0: number, y1: number): void {
  if (to - from < 0.01 || y1 - y0 < 0.01) return;
  const mid = (from + to) / 2, along = w.dir === "x", mesh = kit.floors[w.floor].solid, half = w.t / 2, len = to - from;
  const s = along ? kit.at(w.floor, mid, w.at, "back", 0, mesh) : kit.at(w.floor, w.at, mid, "right", 0, mesh);
  // The two big faces, each from its own side. Ends, head and foot are plain.
  for (const [side, finish] of [[0, w.high], [Math.PI, w.low]] as const) {
    const f = s.part([0, 0, 0], side), p = PAPERS[finish], flip = side ? -1 : 1, sign = along ? flip : -flip; // which way +x of the face runs along the wall
    const shift = mid * sign, span: Span = [-len / 2 + shift, len / 2 + shift], g = f.part([-shift, 0, 0]);
    let y = y0;
    if (p.dado) { const top = Math.min(y1, R.dado); if (top > y0) { kit.tiled(g, p.dado, span, [y0, top], half, R.repeat.talavera, T.tileShade, mesh); y = top; } }
    if (y < y1) { if (p.art) kit.tiled(g, p.art, span, [y, y1], half, p.size, finish === "brick" && w.floor === 1 ? T.violetBrick : p.tint, mesh); else f.face([[-len / 2, y, half], [len / 2, y, half], [len / 2, y1, half], [-len / 2, y1, half]], [0, y, 0], p.tint); }
    if (p.dado && y0 < R.dado && y1 >= R.dado) kit.into(kit.floors[w.floor].detail, f).box(0, R.dado - 0.03, half + 0.02, len, 0.07, 0.05, T.rose);
  }
  const edge = w.high === "dark" || w.low === "dark" ? T.plum : T.trim;
  for (const x of [-1, 1]) s.face([[(x * len) / 2, y0, -half], [(x * len) / 2, y0, half], [(x * len) / 2, y1, half], [(x * len) / 2, y1, -half]], [0, y0, 0], edge);
  s.face([[-len / 2, y1, -half], [len / 2, y1, -half], [len / 2, y1, half], [-len / 2, y1, half]], [0, y0, 0], edge);
  if (y0 > 0.01) s.face([[-len / 2, y0, -half], [len / 2, y0, -half], [len / 2, y0, half], [-len / 2, y0, half]], [0, y1, 0], edge);
  const at: Span = [w.at - half, w.at + half], run: Span = [from, to];
  kit.blockers.push({ x: along ? run : at, b: along ? at : run, y0: LEVEL[w.floor] + y0, y1: LEVEL[w.floor] + y1 });
}

const FRAME = 0.09;
function opening(kit: Kit, w: Wall, o: Opening): void {
  const mid = (o.from + o.to) / 2, along = w.dir === "x", wide = o.to - o.from, sill = o.sill ?? 0, d = w.t / 2;
  const s = along ? kit.at(w.floor, mid, w.at, "back") : kit.at(w.floor, w.at, mid, "right");
  const trim = o.kind === "door" ? T.teal : o.kind === "arch" ? (w.floor === 1 && along ? T.whitewash : T.rose) : o.kind === "gap" ? T.gold : T.trim;
  if (o.kind === "arch" || o.kind === "gap") { // a round head made of thin slices, faced with tile
    const rise = Math.min(R.arch, wide / 2), n = 10, y = (k: number): number => o.head - rise + rise * Math.sqrt(Math.max(0, 1 - (2 * k - 1) ** 2));
    for (const i of range(n)) {
      const a = -wide / 2 + (wide * i) / n, b = a + wide / n, ya = y(i / n), yb = y((i + 1) / n);
for (const z of [-d - 0.02, d + 0.02]) s.face([[a, ya, z], [b, yb, z], [b, o.head + 0.001, z], [a, o.head + 0.001, z]], [a, ya, 0], trim);
      s.face([[a, ya, -d - 0.02], [b, yb, -d - 0.02], [b, yb, d + 0.02], [a, ya, d + 0.02]], [a, o.head + 1, 0], shade(trim, 0.86));
    }
  }
  if (o.kind === "arch" && w.floor === 1 && along) { // the arch beside the stage: a ring of old brick on edge round whitewashed plaster, no trim
    const rise = Math.min(R.arch, wide / 2), n = 19;
    const ring = (k: number, out: number, z: number): V => { const a = (Math.PI * k) / n; return [-Math.cos(a) * (wide / 2 + out), o.head - rise + Math.sin(a) * (rise + out), z]; };
    for (const i of range(n)) for (const z of [-d - 0.03, d + 0.03]) s.face([ring(i + 0.06, 0, z), ring(i + 0.94, 0, z), ring(i + 0.94, 0.24, z), ring(i + 0.06, 0.24, z)], [0, o.head - rise, 0], i % 3 === 1 ? T.whitewash : T.brickRed);
    for (const e of [-1, 1]) for (const i of range(Math.floor((o.head - rise) / 0.2))) for (const z of [-d - 0.03, d + 0.03]) s.box(e * (wide / 2 + (i % 2 ? 0.12 : 0.08)), i * 0.2 + 0.01, z, i % 2 ? 0.24 : 0.16, 0.18, 0.015, (i * 7) % 5 < 2 ? T.brickRed : T.whitewash);
    return;
  }
  for (const x of [-1, 1]) s.box(x * (wide / 2 + FRAME / 2 - 0.02), sill, 0, FRAME, o.head - sill, w.t + 0.07, trim);
  s.box(0, o.head, 0, wide + 2 * FRAME, FRAME, w.t + 0.07, trim);
  if (sill) s.box(0, sill - 0.06, 0, wide + 0.2, 0.08, w.t + 0.16, trim);
  if (o.kind === "window") {
    const bars = Math.max(1, Math.round(wide / 0.95));
    for (const i of range(bars - 1)) s.box(-wide / 2 + ((i + 1) * wide) / bars, sill, 0, 0.05, o.head - sill, 0.06, T.trim);
    s.box(0, sill + (o.head - sill) * 0.62, 0, wide, 0.05, 0.06, T.trim);
    kit.into(kit.clear, s).face([[-wide / 2, sill, 0], [wide / 2, sill, 0], [wide / 2, o.head, 0], [-wide / 2, o.head, 0]], [0, sill, -1], WHITE);
    kit.blockers.push({ x: along ? [o.from, o.to] : [w.at - d, w.at + d], b: along ? [w.at - d, w.at + d] : [o.from, o.to], y0: LEVEL[w.floor] + sill, y1: LEVEL[w.floor] + o.head });
  }
  if (o.kind === "gap" && w.dir === "b") for (const i of range(8)) s.box(-wide / 2 + ((i + 0.5) * wide) / 8, 0.12, 0, 0.03, sill - 0.14, 0.03, T.gold);
  if (o.kind === "exit") { // a pair of glazed doors, shut
    const leaf = wide / 2 > 0.8 ? 2 : 1;
    for (const i of range(leaf)) { const c = -wide / 2 + ((i + 0.5) * wide) / leaf, lw = wide / leaf - 0.02; for (const x of [-1, 1]) s.box(c + (x * (lw - 0.1)) / 2, 0, 0, 0.1, o.head, 0.06, T.rose); for (const [y, h] of [[0, 0.28], [1.0, 0.09], [o.head - 0.12, 0.12]] as const) s.box(c, y, 0, lw, h, 0.06, T.rose); s.limb([[c + (leaf > 1 ? (i ? -1 : 1) : 1) * (lw / 2 - 0.17), 0.95, 0.09, 0.018], [c + (leaf > 1 ? (i ? -1 : 1) : 1) * (lw / 2 - 0.17), 1.45, 0.09, 0.018]], 6, T.gold); }
    kit.into(kit.clear, s).face([[-wide / 2, 0.02, 0], [wide / 2, 0.02, 0], [wide / 2, o.head, 0], [-wide / 2, o.head, 0]], [0, 1, -1], WHITE);
    kit.block(s, [-wide / 2, wide / 2], [-0.1, 0.1], 0, o.head);
    kit.neon(s).box(0, o.head + 0.17, d + 0.05, 0.56, 0.28, 0.06, T.ink); kit.card(s, "exit", 0, o.head + 0.19, d + 0.085, 0.52, 0.24);
  }
}

function walls(kit: Kit): void {
  for (const w of WALLS) {
    const top = w.top ?? CEILING[w.floor] - LEVEL[w.floor];
    let at = w.from;
    for (const o of [...(w.openings ?? [])].sort((p, q) => p.from - q.from)) {
      piece(kit, w, at, o.from, 0, top); piece(kit, w, o.from, o.to, 0, o.sill ?? 0); piece(kit, w, o.from, o.to, o.head, top); opening(kit, w, o);
      at = o.to;
    }
    piece(kit, w, at, w.to, 0, top);
  }
}

function plates(kit: Kit): void {
  for (const { floor, rect } of PLATES) {
    const y = LEVEL[floor], holes = HOLES.filter((h) => h.floor === floor).map((h) => h.rect), solid = kit.floors[floor].solid, rugs = RUGS.filter((q) => q.floor === floor);
    for (const r of cutRect(rect, holes)) {
      const [x, z] = [(r.x[0] + r.x[1]) / 2, (r.b[0] + r.b[1]) / 2], s = new Sculpt(floor === 1 ? solid : kit.floors[(floor - 1) as FloorId].solid, [toWorld(x, z)[0], y, toWorld(x, z)[1]], kit.at(floor, 0, 0, "front").yaw);
      s.box(0, -SLAB, 0, r.x[1] - r.x[0], SLAB - 0.02, r.b[1] - r.b[0], floor === 1 ? T.plum : R.ceilings[(floor - 1) as 1 | 2]); // its underside is the ceiling below, and belongs to the lights there
      for (const bare of cutRect(r, rugs.map((q) => q.rect))) kit.laid(bare, y, "wood", FLOORS.wood.size, FLOORS.wood.tint, solid);
      for (const q of rugs) { const u: Rect = { x: [Math.max(r.x[0], q.rect.x[0]), Math.min(r.x[1], q.rect.x[1])], b: [Math.max(r.b[0], q.rect.b[0]), Math.min(r.b[1], q.rect.b[1])] }; if (u.x[1] - u.x[0] > 0.01 && u.b[1] - u.b[0] > 0.01) kit.laid(u, y, FLOORS[q.finish].art, FLOORS[q.finish].size, FLOORS[q.finish].tint, solid); }
    }
  }
  // Under the roof deck, and the roof.
  const top = (floor: FloorId, r: Rect, art: ArtName | undefined, tint: Rgb): void => {
    if (art) kit.laid(r, CEILING[floor], art, R.repeat.tin, tint, kit.floors[floor].solid, false);
    else { const [x, z] = toWorld((r.x[0] + r.x[1]) / 2, (r.b[0] + r.b[1]) / 2); new Sculpt(kit.floors[floor].solid, [x, CEILING[floor], z], kit.at(floor, 0, 0, "front").yaw).box(0, 0, 0, r.x[1] - r.x[0], 0.1, r.b[1] - r.b[0], tint); }
  };
  top(2, { x: [0, 8.6], b: [0, DECK_BACK] }, undefined, R.ceilings[2]); top(3, { x: [8.6, 17.1], b: [0, 33] }, undefined, T.plum); top(3, { x: [0, 8.6], b: [DECK_BACK, 33] }, undefined, T.navy);
  // Pressed tin over the dining rooms, hung a hand below the boards.
  for (const r of cutRect({ x: [0.25, 16.85], b: [0.3, 32.7] }, [{ x: [8.4, 8.8], b: [0, 33] }, { x: [15.35, 16.85], b: [25.2, 30.4] }])) kit.laid(r, CEILING[2] - 0.01, "tin", R.repeat.tin, WHITE, kit.floors[2].detail, false);
}

const at3 = (x: number, b: number, y: number): V => { const [wx, wz] = toWorld(x, b); return [wx, y, wz]; };
/** A flat sloped piece to walk on. */
function slope(m: MeshData, q: readonly [V, V, V, V]): void {
  const e = [0, 1, 2].map((i) => q[1][i]! - q[0][i]!), f = [0, 1, 2].map((i) => q[3][i]! - q[0][i]!), n: V = [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!];
  const k = (n[1] < 0 ? -1 : 1) / Math.hypot(...n), up: V = [n[0] * k, n[1] * k, n[2] * k], ids = q.map((p) => vert(m, p, up, [0, 0], [1, 1, 1, 1]));
  tri(m, ids[0]!, ids[1]!, ids[2]!, up); tri(m, ids[0]!, ids[2]!, ids[3]!, up);
}

type Line = (t: number) => { x: number; b: number; y: number };
/** Iron rail along a line: posts with a rose every so often, a gold handrail, and an invisible wall to lean on. */
function rail(kit: Kit, floor: FloorId, line: Line, length: number, pieces: number): void {
  const s = new Sculpt(kit.floors[floor].detail, [0, 0, 0]), wall = new Sculpt(kit.walk, [0, 0, 0]), n = Math.max(1, Math.round(length / 0.18)), H = R.rail;
  const P = (t: number, up: number): V => { const p = line(t); return at3(p.x, p.b, p.y + up); };
  for (const i of range(n + 1)) { const p = P(i / n, 0), post = i % 8 === 0; bar(s, p[0], p[1], p[2], post ? 0.05 : 0.018, H, post ? 0.05 : 0.018, post ? T.rose : T.iron); if (post) s.ball(p[0], p[1] + H + 0.06, p[2], 0.055, 0.055, 0.055, T.gold, 8); }
  for (const i of range(pieces)) {
    const a = i / pieces, b = (i + 1) / pieces, p = P(a, 0), q = P(b, 0), dx = q[0] - p[0], dz = q[2] - p[2], len = Math.hypot(dx, dz) || 1, nx = (-dz / len) * 0.05, nz = (dx / len) * 0.05;
    for (const [up, r, tone] of [[H, 0.035, T.gold], [H - 0.16, 0.014, T.rose], [0.12, 0.014, T.rose]] as const) s.limb([[...add(p, up), r], [...add(q, up), r]] as const, r > 0.02 ? 6 : 4, tone);
    const ring = (up: number): V[] => [[p[0] + nx, p[1] + up, p[2] + nz], [q[0] + nx, q[1] + up, q[2] + nz], [q[0] - nx, q[1] + up, q[2] - nz], [p[0] - nx, p[1] + up, p[2] - nz]];
    wall.prism(ring(-0.1), ring(H), WHITE);
  }
}
const add = (p: V, up: number): V => [p[0], p[1] + up, p[2]];

/** Steps along a line, tiled on their faces, over the slope the player really walks on. Nobody gets in under them. */
function stair(kit: Kit, floor: FloorId, edge: (s: number, side: 0 | 1) => { x: number; b: number; y: number }, length: number, risers: number, from: number, to: number, open: readonly (0 | 1)[]): void {
  const detail = new Sculpt(kit.floors[floor].detail, [0, 0, 0]), solid = new Sculpt(kit.floors[floor].solid, [0, 0, 0]), rise = (to - from) / risers, run = length / risers;
  for (const i of range(risers)) {
    const s0 = i * run, s1 = s0 + run, y = from + rise * (i + 1), a0 = edge(s0, 0), b0 = edge(s0, 1), a1 = edge(s1, 0), b1 = edge(s1, 1);
    const top = [a0, b0, b1, a1].map((p) => at3(p.x, p.b, y)) as [V, V, V, V], foot = top.map((p) => add(p, -rise - 0.03));
    detail.prism(foot, top, i % 2 ? T.treadLight : T.tread);
    // The riser: a strip of painted tile.
    const back = [a1, b1].map((p) => at3(p.x, p.b, y)), n0: V = [top[0]![0] - back[0]![0], 0, top[0]![2] - back[0]![2]], nl = Math.hypot(n0[0], n0[2]) || 1, n: V = [n0[0] / nl, 0, n0[2] / nl], out = 0.004;
    const q = [foot[0]!, foot[1]!, top[1]!, top[0]!].map((p): V => [p[0] + n[0] * out, p[1], p[2] + n[2] * out]) as [V, V, V, V];
    for (const k of range(4)) { const f = (t: number, lo: V, hi: V): V => [lo[0] + (hi[0] - lo[0]) * t, lo[1] + (hi[1] - lo[1]) * t, lo[2] + (hi[2] - lo[2]) * t]; kit.sheet(detail, "talavera", [f(k / 4, q[0], q[1]), f((k + 1) / 4, q[0], q[1]), f((k + 1) / 4, q[3], q[2]), f(k / 4, q[3], q[2])], n, WHITE, kit.floors[floor].detail, [0, 0.25 * (i % 4), 1, 0.25 * (i % 4) + 0.25]); }
    slope(kit.walk, [at3(a0.x, a0.b, y - rise), at3(b0.x, b0.b, y - rise), at3(b1.x, b1.b, y), at3(a1.x, a1.b, y)]);
    const xs = [a0, b0, a1, b1].map((p) => p.x), bs = [a0, b0, a1, b1].map((p) => p.b);
    kit.blockers.push({ x: [Math.min(...xs), Math.max(...xs)], b: [Math.min(...bs), Math.max(...bs)], y0: from, y1: y });
    // Skirts from the floor up to the steps, on both sides.
    for (const side of [0, 1] as const) { const p = side ? b0 : a0, q2 = side ? b1 : a1, o = side ? a0 : b0; solid.face([at3(p.x, p.b, from), at3(q2.x, q2.b, from), at3(q2.x, q2.b, y - 0.02), at3(p.x, p.b, y - 0.02)], at3(o.x, o.b, from + 0.1), i % 2 ? T.blush : shade(T.blush, 0.97)); }
  }
  const a = edge(length, 0), b = edge(length, 1), inside = edge(length - run, 0);
  solid.face([at3(a.x, a.b, from), at3(b.x, b.b, from), at3(b.x, b.b, to - 0.02), at3(a.x, a.b, to - 0.02)], at3(inside.x, inside.b, from), T.blush);
  for (const side of open) rail(kit, floor, (t) => { const p = edge(t * length, side); return p; }, length, Math.ceil(length / 0.5));
}

function stairs(kit: Kit): void {
  // The curved one. Side 0 is the inside of the turn, side 1 the wall side.
  stair(kit, 1, (s, side) => curvePoint(s, side ? -CURVE.half : CURVE.half), CURVE_LENGTH, CURVE.risers, CURVE.from, CURVE.to, [0, 1]);
  for (const f of FLIGHTS) {
    const len = f.head - f.foot, open: (0 | 1)[] = f.id === "upper" ? [0] : [];
    stair(kit, f.floor, (s, side) => ({ x: f.x[side], b: f.foot + s, y: f.from + ((f.to - f.from) * s) / len }), len, f.risers, f.from, f.to, open);
  }
  for (const { floor, path } of RAILS) for (let i = 1; i < path.length; i++) {
    const [x0, b0] = path[i - 1]!, [x1, b1] = path[i]!, len = Math.hypot(x1 - x0, b1 - b0);
    rail(kit, floor, (t) => ({ x: x0 + (x1 - x0) * t, b: b0 + (b1 - b0) * t, y: LEVEL[floor] }), len, 1);
    kit.blockers.push({ x: [Math.min(x0, x1) - 0.05, Math.max(x0, x1) + 0.05], b: [Math.min(b0, b1) - 0.05, Math.max(b0, b1) + 0.05], y0: LEVEL[floor], y1: LEVEL[floor] + R.rail });
  }
}

export function buildShell(kit: Kit): void { walls(kit); plates(kit); stairs(kit); }
