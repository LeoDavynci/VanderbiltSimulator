// The bones of the food hall: walls and windows, both floors, the seats that climb to the upper one, three stairs, rails with planting, columns, the
// roof with its pipes, and what the windows look out on.
import {
  CEILING, COLUMN, COLUMNS, FLIGHTS, HALL, HOLES, LEVEL, PASSAGE, RAILS, RECESS, REST, SEATS, toWorld, WALLS, WELL, type Finish, type Flight, type FloorId, type Opening, type Rect, type Span, type Wall,
} from "../../../shared/foodHallPlan";
import { tri, vert, type MeshData, type V } from "../buildingGeometry";
import { bar, bead, range, spread } from "../casaRosa/kit";
import { cutRect } from "../casaRosa/shell";
import { mixRgb, Sculpt, shade, type Rgb } from "../sculptKit";
import { F, roll, T, WHITE, type Kit } from "./kit";

const FACES: Readonly<Record<Finish, { art?: string; size: number; tint: Rgb }>> = {
  brick: { art: "brick", size: F.repeat.brick, tint: WHITE }, tile: { art: "subway", size: F.repeat.subway, tint: WHITE }, wood: { art: "wood", size: F.repeat.wood, tint: [0.86, 0.8, 0.76] }, green: { art: "green", size: F.repeat.green, tint: [0.9, 0.95, 0.88] },
  dark: { size: 1, tint: T.night }, plaster: { size: 1, tint: T.plaster },
};

function piece(kit: Kit, w: Wall, from: number, to: number, y0: number, y1: number): void {
  if (to - from < 0.01 || y1 - y0 < 0.01) return;
  const mid = (from + to) / 2, along = w.dir === "x", mesh = kit.floors[w.floor].solid, half = w.t / 2, len = to - from, s = along ? kit.at(w.floor, mid, w.at, "back", 0, mesh) : kit.at(w.floor, w.at, mid, "right", 0, mesh);
  for (const [side, finish] of [[0, w.high], [Math.PI, w.low]] as const) {
    const f = s.part([0, 0, 0], side), p = FACES[finish], flip = side ? -1 : 1, shift = mid * (along ? flip : -flip);
    if (p.art) kit.tiled(f.part([-shift, 0, 0]), p.art, [-len / 2 + shift, len / 2 + shift], [y0, y1], half, p.size, p.tint); else f.face([[-len / 2, y0, half], [len / 2, y0, half], [len / 2, y1, half], [-len / 2, y1, half]], [0, y0, 0], p.tint);
  }
  for (const x of [-1, 1]) s.face([[(x * len) / 2, y0, -half], [(x * len) / 2, y0, half], [(x * len) / 2, y1, half], [(x * len) / 2, y1, -half]], [0, y0, 0], T.bronze);
  s.face([[-len / 2, y1, -half], [len / 2, y1, -half], [len / 2, y1, half], [-len / 2, y1, half]], [0, y0, 0], T.bronze); if (y0 > 0.01) s.face([[-len / 2, y0, -half], [len / 2, y0, -half], [len / 2, y0, half], [-len / 2, y0, half]], [0, y1, 0], T.bronze);
  const at: Span = [w.at - half, w.at + half], run: Span = [from, to]; kit.blockers.push({ x: along ? run : at, b: along ? at : run, y0: LEVEL[w.floor] + y0, y1: LEVEL[w.floor] + y1 });
}

function opening(kit: Kit, w: Wall, o: Opening): void {
  const mid = (o.from + o.to) / 2, along = w.dir === "x", wide = o.to - o.from, h = o.head - o.sill, s = along ? kit.at(w.floor, mid, w.at, "back") : kit.at(w.floor, w.at, mid, "right"), t = w.t + 0.1;
  for (const x of [-1, 1]) s.box((x * wide) / 2, o.sill, 0, 0.12, h, t, T.bronze); s.box(0, o.head - 0.02, 0, wide + 0.12, 0.14, t, T.bronze); if (o.sill) s.box(0, o.sill - 0.08, 0, wide + 0.12, 0.1, t + 0.1, T.bronze);
  if (o.kind === "window") {
    const n = Math.max(1, Math.round(wide / 1.2)); for (const i of range(n - 1)) s.box(-wide / 2 + ((i + 1) * wide) / n, o.sill, 0, 0.06, h, 0.09, T.iron); for (const k of [0.36, 0.72]) s.box(0, o.sill + h * k, 0, wide, 0.05, 0.08, T.iron);
    kit.into(kit.clear, s).face([[-wide / 2, o.sill, 0], [wide / 2, o.sill, 0], [wide / 2, o.head, 0], [-wide / 2, o.head, 0]], [0, o.sill, -1], WHITE);
    kit.blockers.push({ x: along ? [o.from, o.to] : [w.at - w.t / 2, w.at + w.t / 2], b: along ? [w.at - w.t / 2, w.at + w.t / 2] : [o.from, o.to], y0: LEVEL[w.floor] + o.sill, y1: LEVEL[w.floor] + o.head });
  }
  if (o.kind === "exit") {
    const side = o.from < 40 && w.at > 60 ? Math.PI : 0, d = s.part([0, 0, 0], side), leaves = wide > 2.4 ? 4 : 2, lw = wide / leaves;
    for (const i of range(leaves)) { const c = -wide / 2 + (i + 0.5) * lw; for (const x of [-1, 1]) d.box(c + x * (lw / 2 - 0.05), 0, 0, 0.08, o.head, 0.07, T.iron); for (const [y, k] of [[0, 0.24], [o.head - 0.14, 0.12]] as const) d.box(c, y, 0, lw, k, 0.07, T.iron); d.box(c + (i % 2 ? -1 : 1) * (lw / 2 - 0.16), 0.85, 0.09, 0.035, 0.6, 0.035, T.steel); }
    kit.into(kit.clear, d).face([[-wide / 2, 0.02, 0], [wide / 2, 0.02, 0], [wide / 2, o.head, 0], [-wide / 2, o.head, 0]], [0, 1, -1], WHITE); kit.block(d, [-wide / 2, wide / 2], [-0.12, 0.12], 0, o.head);
    d.box(0, o.head + 0.2, w.t / 2 + 0.05, 0.66, 0.32, 0.08, T.iron); kit.card(d, "exit", 0, o.head + 0.22, w.t / 2 + 0.095, 0.6, 0.28);
  }
}

function walls(kit: Kit): void {
  for (const w of WALLS) {
    const top = w.top ?? CEILING[w.floor] - LEVEL[w.floor]; let at = w.from;
    for (const o of [...(w.openings ?? [])].sort((p, q) => p.from - q.from)) { piece(kit, w, at, o.from, 0, top); piece(kit, w, o.from, o.to, 0, o.sill); piece(kit, w, o.from, o.to, o.head, top); opening(kit, w, o); at = o.to; }
    piece(kit, w, at, w.to, 0, top);
  }
}

const slab = (kit: Kit, floor: FloorId, r: Rect, y0: number, y1: number, tone: Rgb, mesh: MeshData = kit.floors[floor].solid): void => { const [x, z] = toWorld((r.x[0] + r.x[1]) / 2, (r.b[0] + r.b[1]) / 2); new Sculpt(mesh, [x, y0, z], kit.at(floor, 0, 0, "front").yaw).box(0, 0, 0, r.x[1] - r.x[0], y1 - y0, r.b[1] - r.b[0], tone); };

function floors(kit: Kit): void {
  const ground = kit.floors[1].solid, up = kit.floors[2].solid, tables: Rect = { x: [17.4, 39.6], b: [34.6, 49.4] };
  for (const r of cutRect(HALL, [tables])) kit.laid(r, 0, "concrete", F.repeat.concrete, [1, 0.98, 0.95], ground); kit.laid(tables, 0, "wood", F.repeat.wood, [0.96, 0.9, 0.84], ground);
  kit.laid({ x: [39.2, 51.3], b: [64.3, 70.3] }, 0, "checks", F.repeat.checks, WHITE, ground); slab(kit, 1, { x: [39, 51.5], b: [64, 70.6] }, 3, 3.1, T.plaster); for (const r of REST.rooms) slab(kit, 1, { x: [r.door - 0.5, r.door + 0.5], b: [64, 64.3] }, -0.1, 0, T.concrete);
  slab(kit, 1, { x: [0, 51.6], b: [21.7, 70.6] }, -0.3, -0.03, T.concrete);
  for (const r of cutRect({ x: [0, 50.3], b: [21.7, 64.3] }, HOLES)) slab(kit, 1, r, CEILING[1], LEVEL[2] - 0.02, T.soffit);
  for (const r of cutRect(HALL, HOLES)) kit.laid(r, LEVEL[2], "wood", F.repeat.wood, [0.9, 0.84, 0.8], up);
  slab(kit, 2, { x: [0, 50.3], b: [21.7, 64.3] }, CEILING[2], CEILING[2] + 0.2, T.roof);
  const p = kit.floors[3].solid; kit.laid(PASSAGE, 0, "concrete", F.repeat.concrete, WHITE, p); kit.laid(RECESS, 0, "checks", F.repeat.checks, WHITE, p); kit.laid({ x: [50, 50.3], b: [28, 33.6] }, 0, "concrete", F.repeat.concrete, WHITE, p);
  slab(kit, 3, { x: [50, 77.6], b: [27.5, 37.7] }, -0.3, -0.03, T.concrete); slab(kit, 3, { x: [50, 77.6], b: [27.5, 37.7] }, CEILING[3], CEILING[3] + 0.2, T.roof);
}

const at3 = (x: number, b: number, y: number): V => { const [wx, wz] = toWorld(x, b); return [wx, y, wz]; };
function slope(m: MeshData, q: readonly [V, V, V, V]): void {
  const e = [0, 1, 2].map((i) => q[1][i]! - q[0][i]!), f = [0, 1, 2].map((i) => q[3][i]! - q[0][i]!), n: V = [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!];
  const k = (n[1] < 0 ? -1 : 1) / Math.hypot(...n), up: V = [n[0] * k, n[1] * k, n[2] * k], ids = q.map((p) => vert(m, p, up, [0, 0], [1, 1, 1, 1])); tri(m, ids[0]!, ids[1]!, ids[2]!, up); tri(m, ids[0]!, ids[2]!, ids[3]!, up);
}

/** Glass and cable rail between two points, with an invisible wall to lean on. */
function rail(kit: Kit, floor: FloorId, a: V, c: V): void {
  const s = new Sculpt(kit.floors[floor].detail, [0, 0, 0]), dx = c[0] - a[0], dz = c[2] - a[2], len = Math.hypot(dx, dz), n = Math.max(1, Math.round(len / 1.5)), nx = (-dz / len) * 0.05, nz = (dx / len) * 0.05, P = (t: number, up: number): V => [a[0] + dx * t, a[1] + (c[1] - a[1]) * t + up, a[2] + dz * t];
  for (const i of range(n + 1)) { const p = P(i / n, 0); bar(s, p[0], p[1], p[2], 0.05, F.rail, 0.05, T.bronze); }
  for (const [up, r, tone] of [[F.rail, 0.04, T.oak], [0.86, 0.009, T.steel], [0.66, 0.009, T.steel], [0.46, 0.009, T.steel], [0.26, 0.009, T.steel], [0.1, 0.02, T.bronze]] as const) s.limb([[...P(0, up), r], [...P(1, up), r]], r > 0.03 ? 6 : 4, tone);
  const ring = (up: number): V[] => ([[0, 1], [1, 1], [1, -1], [0, -1]] as const).map(([t, k]) => { const p = P(t, up); return [p[0] + nx * k, p[1], p[2] + nz * k]; }); new Sculpt(kit.walk, [0, 0, 0]).prism(ring(-0.1), ring(F.rail), WHITE);
}
/** Greenery in a trough, hung on the outside of a rail. s stands on the rail line at its middle and looks out over the drop. */
export function trough(s: Sculpt, len: number, seed: number, y = 0.02, z = 0.24): void {
  s.box(0, y, z, len, 0.32, 0.36, T.bronze); s.box(0, y + 0.3, z, len - 0.06, 0.03, 0.3, T.soil);
  const n = Math.round(len / 0.3); for (const i of range(n)) { const x = -len / 2 + ((i + 0.5) * len) / n, k = roll(i, seed), r = 0.15 + k * 0.08, tone = k > 0.86 ? T.orange : mixRgb(T.leaf, T.leafPale, roll(i, seed + 3)); bead(s, x, y + 0.42 + k * 0.08, z + (k - 0.5) * 0.12, r, r * 0.95, tone); if (i % 3 === 0) s.box(x, y - 0.16 - k * 0.2, z + 0.2, 0.12, 0.4, 0.05, shade(tone, 0.85)); }
}

const edgeOf = (f: Flight, s: number, side: 0 | 1): { x: number; b: number; y: number } => { const len = Math.abs(f.head - f.foot), a = f.foot + ((f.head - f.foot) * s) / len, y = LEVEL[1] + (LEVEL[2] * s) / len; return f.axis === "x" ? { x: a, b: f.across[side], y } : { x: f.across[side], b: a, y }; };
function stair(kit: Kit, f: Flight, rails: readonly (0 | 1)[]): void {
  const len = Math.abs(f.head - f.foot), rise = LEVEL[2] / f.risers, run = len / f.risers, d = new Sculpt(kit.floors[1].detail, [0, 0, 0]), solid = new Sculpt(kit.floors[1].solid, [0, 0, 0]);
  for (const i of range(f.risers)) {
    const y = rise * (i + 1), [a0, b0, a1, b1] = [edgeOf(f, i * run, 0), edgeOf(f, i * run, 1), edgeOf(f, (i + 1) * run, 0), edgeOf(f, (i + 1) * run, 1)], top = [a0, b0, b1, a1].map((p) => at3(p.x, p.b, y));
    d.prism(top.map((p): V => [p[0], p[1] - rise - 0.02, p[2]]), top, i % 2 ? T.oak : T.tread);
    const nose = [a0, b0].map((p) => at3(p.x, p.b, y + 0.004)), back = [edgeOf(f, i * run + 0.04, 1), edgeOf(f, i * run + 0.04, 0)].map((p) => at3(p.x, p.b, y + 0.004)); d.face([...nose, ...back], at3(a0.x, a0.b, y - 1), T.yellow); // a bright edge to every step
    slope(kit.walk, [at3(a0.x, a0.b, y - rise), at3(b0.x, b0.b, y - rise), at3(b1.x, b1.b, y), at3(a1.x, a1.b, y)]);
    const xs = [a0, b0, a1, b1].map((p) => p.x), bs = [a0, b0, a1, b1].map((p) => p.b); kit.blockers.push({ x: [Math.min(...xs), Math.max(...xs)], b: [Math.min(...bs), Math.max(...bs)], y0: 0, y1: y });
  }
  for (const side of rails) {
    const a = edgeOf(f, 0, side), c = edgeOf(f, len, side), o = edgeOf(f, len / 2, side ? 0 : 1); rail(kit, 1, at3(a.x, a.b, 0), at3(c.x, c.b, LEVEL[2]));
    solid.face([at3(a.x, a.b, 0), at3(c.x, c.b, 0), at3(c.x, c.b, LEVEL[2] - 0.05)], at3(o.x, o.b, 0.1), shade(T.teal, 0.85));
  }
}

function climb(kit: Kit): void {
  stair(kit, FLIGHTS[0]!, [0]); stair(kit, FLIGHTS[1]!, [1]); stair(kit, FLIGHTS[2]!, [0]);
  // The seats between the two stairs: deep steps with cushions, sockets nobody can reach, and somebody's hat
  const { x, b, tiers } = SEATS, run = (x[1] - x[0]) / tiers, rise = LEVEL[2] / tiers, mid = (b[0] + b[1]) / 2, wide = b[1] - b[0];
  for (const i of range(tiers)) {
    const s = kit.at(1, x[1] - run * (i + 0.5), mid, "right", rise * i), solid = kit.into(kit.floors[1].solid, s); solid.box(0, -0.12, 0, wide, rise + 0.12, run, i % 2 ? T.oak : shade(T.oak, 0.94)); kit.neon(s).box(0, rise - 0.06, run / 2 + 0.005, wide - 0.1, 0.02, 0.01, T.bulb);
    kit.blockers.push({ x: [x[1] - run * (i + 1), x[1] - run * i], b, y0: 0, y1: rise * (i + 1) }); if (i === tiers - 1) continue;
    for (const k of range(7)) if (roll(i, k) > 0.24) { const px = -wide / 2 + 0.7 + k * 1.1; s.box(px, rise, 0.1, 0.56, 0.07, 0.5, [T.yellow, T.teal, T.orange, T.navy][(i + k * 3) % 4]!); kit.seat(1, s.part([0, 0, 0]), px, 0.16, rise + 0.07, "bench"); }
  }
  // Its back, seen from the lane doors
  const back = kit.at(1, 8, 42, "left", 0, kit.floors[1].solid); kit.tiled(back, "wood", [-6, 6], [0, CEILING[1]], 0, F.repeat.wood, [0.62, 0.52, 0.46]); kit.blockers.push({ x: [8, 8.1], b: [36, 48], y0: 0, y1: LEVEL[2] });
}

function railsAndColumns(kit: Kit): void {
  const y = LEVEL[2];
  for (const path of RAILS) for (let i = 1; i < path.length; i++) { const [x0, b0] = path[i - 1]!, [x1, b1] = path[i]!; rail(kit, 2, at3(x0, b0, y), at3(x1, b1, y)); kit.blockers.push({ x: [Math.min(x0, x1) - 0.05, Math.max(x0, x1) + 0.05], b: [Math.min(b0, b1) - 0.05, Math.max(b0, b1) + 0.05], y0: y, y1: y + F.rail }); }
  for (const [k, b, face] of [[1, WELL.b[0], "back"], [2, WELL.b[1], "front"]] as const) for (const i of range(9)) { const x = 10.4 + i * 4.3; if (x < 47) trough(kit.at(2, x, b, face), 3.9, k * 50 + i); }
  // The edge of the upper floor, with a line of light under it
  for (const [x, b, face, len] of [[27.6, WELL.b[0], "back", 39.2], [27.6, WELL.b[1], "front", 39.2], [WELL.x[1], 42, "left", 16]] as const) { const s = kit.at(1, x, b, face); s.box(0, CEILING[1] - 0.12, 0.03, len, 0.5, 0.06, T.bronze); kit.neon(s).box(0, CEILING[1] - 0.15, 0.05, len, 0.03, 0.05, T.bulb); }
  for (const [x, b] of COLUMNS) {
    const s = kit.at(1, x, b, "front", 0, kit.floors[1].solid), h = COLUMN / 2, u = kit.at(2, x, b, "front", 0, kit.floors[2].solid);
    for (const k of range(4)) kit.tiled(s.part([0, 0, 0], (k * Math.PI) / 2), "brick", [-h, h], [0, 2.6], h, F.repeat.brick, WHITE); s.box(0, 2.6, 0, COLUMN + 0.06, 0.1, COLUMN + 0.06, T.bronze); s.box(0, 2.7, 0, 0.3, CEILING[1] - 2.7, 0.3, T.bronze); kit.block(kit.at(1, x, b, "front"), [-h, h], [-h, h], 0, 2.7);
    u.box(0, 0, 0, 0.26, CEILING[2] - LEVEL[2], 0.26, T.bronze); kit.block(kit.at(2, x, b, "front"), [-0.13, 0.13], [-0.13, 0.13], 0, 3); for (const e of [-1, 1]) u.limb([[e * 0.13, 5.0, 0, 0.05], [e * 1.5, 6.3, 0, 0.05]], 5, T.bronze);
  }
}

/** The roof: trusses, ducts, a web of painted pipes and a long skylight over the well. Under the upper floor: pipes and lamps. */
function overhead(kit: Kit): void {
  const top = CEILING[2] - LEVEL[2], roof = kit.at(2, 0, 0, "back"), along = (x0: number, x1: number, b: number, y: number, r: number, tone: Rgb, s = roof, sides = 8): void => s.limb([[x0, y, b, r], [x1, y, b, r]], sides, tone);
  for (const b of range(7)) { const w = 24.6 + b * 6.1; along(0.3, 50, w, top - 1.05, 0.07, T.bronze, roof, 5); along(0.3, 50, w, top - 0.12, 0.07, T.bronze, roof, 5); for (const i of range(20)) { const x = 0.3 + i * 2.485; roof.limb([[x, top - (i % 2 ? 0.12 : 1.05), w, 0.035], [x + 2.485, top - (i % 2 ? 1.05 : 0.12), w, 0.035]], 4, T.bronze); } }
  for (const b of [29.4, 56.4]) { along(1, 49, b, top - 1.75, 0.42, T.steel, roof, 14); for (const i of range(16)) along(2 + i * 3, 2.12 + i * 3, b, top - 1.75, 0.445, shade(T.steel, 0.85), roof, 14); for (const i of range(6)) { const x = 6 + i * 7.6; roof.box(x, top - 2.28, b, 0.9, 0.14, 0.5, T.iron); for (const e of [-0.42, 0.42]) roof.box(x, top - 1.4, b + e, 0.02, 1.3, 0.02, T.iron); } }
  for (const [i, b] of [24.4, 25.0, 32.2, 52.8, 60.4, 61.0].entries()) along(0.6, 49.6, b, top - 1.45 - (i % 2) * 0.25, 0.07 + (i % 3) * 0.02, [T.orange, T.teal, T.yellow][i % 3]!, roof, 7);
  for (const [i, x] of [3.2, 13.5, 33, 44.4].entries()) roof.limb([[x, top - 1.3, 22.2, 0.08], [x, top - 1.3, 63.8, 0.08]], 7, [T.red, T.steel, T.teal, T.orange][i]!);
  for (const i of range(3)) { const x = 14 + i * 13.5, q = ([[-4.75, -4], [4.75, -4], [4.75, 4], [-4.75, 4]] as const).map(([a, b]) => vert(kit.outside, at3(x + a, 42 + b, CEILING[2] - 0.05), [0, 1, 0], [0, 0], [0.62, 0.78, 0.96, 1])); // looks down, lit like the sky above it
    tri(kit.outside, q[0]!, q[1]!, q[2]!, [0, -1, 0]); tri(kit.outside, q[0]!, q[2]!, q[3]!, [0, -1, 0]); roof.box(x, top - 0.12, 42, 0.08, 0.08, 8, T.iron); for (const e of [-4.8, 4.8]) roof.box(x + e, top - 0.2, 42, 0.12, 0.2, 8.2, T.iron); for (const e of [-4.1, 4.1]) roof.box(x, top - 0.2, 42 + e, 9.7, 0.2, 0.12, T.iron); }
  const low = kit.at(1, 0, 0, "back"), h = CEILING[1]; for (const [i, b] of [23.4, 32.9, 51.2, 62.6].entries()) { low.limb([[0.5, h - 0.3, b, 0.09], [49.6, h - 0.3, b, 0.09]], 8, [T.teal, T.orange, T.yellow, T.red][i]!); low.limb([[0.5, h - 0.24, b + 0.35, 0.05], [49.6, h - 0.24, b + 0.35, 0.05]], 6, T.steel); }
  for (const x of range(8)) low.limb([[4.6 + x * 5.9, h - 0.2, 22.2, 0.045], [4.6 + x * 5.9, h - 0.2, x === 7 ? 33.8 : 33.8, 0.045]], 5, T.steel);
  // Enamel domes in two lines over the aisles
  const dome = (floor: FloorId, x: number, b: number, y: number, r: number, ceiling: number, tone: Rgb): void => { const s = kit.at(floor, x, b, "front"); s.box(0, y + r * 0.7, 0, 0.02, ceiling - y - r * 0.7, 0.02, T.iron); s.lathe(0, y, 0, [[r, 0], [r * 0.92, r * 0.24], [r * 0.4, r * 0.52], [r * 0.14, r * 0.74], [0, r * 0.76]], 14, tone); s.lathe(0, y + 0.005, 0, [[0, r * 0.4], [r * 0.96, 0]], 14, shade(T.cream, 1.02)); bead(kit.neon(s), 0, y + 0.04, 0, r * 0.26, r * 0.2, T.bulb); };
  for (const x of range(8)) for (const b of [30.2, 57.6]) dome(1, 4 + x * 6, b, 3.35, 0.34, h, x % 2 ? T.teal : T.red);
  for (const x of range(7)) for (const b of [28.2, 59]) dome(2, 5 + x * 6.4, b, 4.0, 0.5, top - 1.2, x % 2 ? T.mustard : T.teal); for (const b of [36, 42, 48]) dome(2, 4.4, b, 3.7, 0.55, top - 1.2, T.orange);
  for (const x of spread([51, 77], 6)) dome(3, x, 30.8, 3.1, 0.32, CEILING[3], T.mustard); const p = kit.at(3, 0, 0, "back"); for (const [i, b] of [28.6, 32.9].entries()) p.limb([[50.4, CEILING[3] - 0.25, b, 0.08], [77.2, CEILING[3] - 0.25, b, 0.08]], 7, [T.orange, T.teal][i]!);
}

/** The lane through the windows: brick fronts across it, by day in flat color, dark at night. */
function lane(kit: Kit): void {
  const s = kit.at(1, 0, 43, "left", 0, kit.outside), lit = kit.neon(s), far = 15.5; s.face([[-60, 0, 40], [60, 0, 40], [60, 45, 40], [-60, 45, 40]], [0, 5, 90], [0.6, 0.78, 0.96]); s.face([[-60, 45, 0.1], [60, 45, 0.1], [60, 45, 40], [-60, 45, 40]], [0, 90, 20], [0.5, 0.72, 0.95]); for (const e of [-60, 60]) s.face([[e, 0, 0.1], [e, 0, 40], [e, 45, 40], [e, 45, 0.1]], [e * 2, 5, 20], [0.6, 0.78, 0.96]); s.face([[-60, -0.1, 0.05], [60, -0.1, 0.05], [60, -0.1, 40], [-60, -0.1, 40]], [0, -9, 0], [0.56, 0.32, 0.26]); s.face([[-60, -0.09, 6], [60, -0.09, 6], [60, -0.09, 10.2], [-60, -0.09, 10.2]], [0, -9, 0], [0.68, 0.66, 0.62]);
  s.box(0, -0.1, far + 5, 100, 22, 10, [0.56, 0.24, 0.18]); for (const i of range(12)) { const x = -42 + i * 7.6; s.box(x, 0.4, far - 0.05, 5.6, 3.2, 0.12, [0.24, 0.32, 0.38]); s.box(x, 4, far - 0.4, 6, 0.5, 0.8, T.iron); for (const k of range(4)) for (const e of [-1.7, 1.7]) s.box(x + e, 5.6 + k * 3.6, far - 0.05, 2.4, 2.3, 0.12, (i + k) % 5 ? [0.3, 0.38, 0.46] : [0.9, 0.78, 0.52]); if (i % 2) lit.box(x, 4.7, far - 0.6, 3.2, 0.5, 0.06, [T.neonRed, T.neonBlue, T.hot][i % 3]!); }
  for (const i of range(6)) { const x = -24 + i * 9.6; s.lathe(x, -0.1, 3.4, [[0.05, 0], [0.05, 2.3]], 6, T.steel); s.lathe(x, 2.1, 3.4, [[1.4, 0], [0.7, 0.3], [0, 0.5]], 8, i % 2 ? T.red : T.cream); s.box(x, 0.6, 3.4, 0.9, 0.06, 0.9, T.oak); }
  const a = kit.at(3, 77.6, 30.8, "right", 0, kit.outside); a.face([[-20, -2, 40], [20, -2, 40], [20, 30, 40], [-20, 30, 40]], [0, 5, 90], [0.6, 0.78, 0.96]); a.face([[-20, -1.7, 0.05], [20, -1.7, 0.05], [20, -1.7, 40], [-20, -1.7, 40]], [0, -9, 0], [0.36, 0.36, 0.38]); a.box(0, -1.7, 27, 34, 14, 4, [0.62, 0.32, 0.24]); for (const i of range(5)) a.box(-12 + i * 6, 1.4, 24.95, 2, 6, 0.1, [0.3, 0.38, 0.46]);
}

export function buildShell(kit: Kit): void { walls(kit); floors(kit); climb(kit); railsAndColumns(kit); overhead(kit); lane(kit); }
