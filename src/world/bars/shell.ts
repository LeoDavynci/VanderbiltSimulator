// The bones of a bar on Broadway from its plan (shared/barPlan.ts): walls with what hangs on them, floors, ceilings, wooden stairs and rails. Pure.
import { SLAB, planToWorld, worldToPlan, type BarOpening, type BarPlan, type BarWall, type FloorId, type Rect, type Span } from "../../../shared/barPlan";
import { CONFIG } from "../../core/config";
import { tri, vert, type MeshData, type V } from "../buildingGeometry";
import { bar, cuts, Kit, range, WHITE } from "../casaRosa/kit";
import { cutRect } from "../casaRosa/shell";
import { Sculpt, shade, type Rgb } from "../sculptKit";
import type { Sheet } from "./print";

export const B = CONFIG.barInteriors;
export const C = B.tones;
export interface Paper { art?: string; size: number; tint: Rgb; /** A second covering below the rail. */ dado?: { art?: string; size: number; tint: Rgb } }
export interface Look { papers: Readonly<Record<string, Paper>>; trim: Rgb; door: Rgb; tread: Rgb; rail: Rgb; post: Rgb; /** What closes the sides of a stair. */ skirt: Paper; joist?: { tone: Rgb; every: number } }

export const barKit = (plan: BarPlan, sheet: Sheet, elevation: number): Kit => new Kit({ level: plan.level, elevation, art: sheet.art, sheet: sheet.size, toWorld: planToWorld(plan), fromWorld: worldToPlan(plan) });
const at3 = (kit: Kit, x: number, b: number, y: number): V => { const [wx, wz] = kit.place.toWorld(x, b); return [wx, y, wz]; };

function piece(kit: Kit, look: Look, w: BarWall, from: number, to: number, y0: number, y1: number): void {
  if (to - from < 0.01 || y1 - y0 < 0.01) return;
  const mid = (from + to) / 2, along = w.dir === "x", mesh = kit.floors[w.floor].solid, half = w.t / 2, len = to - from, level = kit.place.level[w.floor];
  const s = along ? kit.at(w.floor, mid, w.at, "back", 0, mesh) : kit.at(w.floor, w.at, mid, "right", 0, mesh);
  for (const [side, finish] of [[0, w.high], [Math.PI, w.low]] as const) {
    const p = look.papers[finish];
    if (!p) continue; // never seen from there
    const f = s.part([0, 0, 0], side), flip = side ? -1 : 1, sign = along ? flip : -flip, shift = mid * sign, span: Span = [-len / 2 + shift, len / 2 + shift], g = f.part([-shift, 0, 0]);
    const cover = (q: { art?: string; size: number; tint: Rgb }, a: number, b: number): void => {
      if (b - a < 0.01) return;
      if (q.art) kit.tiled(g, q.art, span, [a, b], half, q.size, q.tint, mesh); else f.face([[-len / 2, a, half], [len / 2, a, half], [len / 2, b, half], [-len / 2, b, half]], [0, a, 0], q.tint);
    };
    if (p.dado) { cover(p.dado, y0, Math.min(y1, B.dado)); cover(p, Math.max(y0, B.dado), y1); if (y0 < B.dado && y1 >= B.dado) kit.into(kit.floors[w.floor].detail, f).box(0, B.dado - 0.03, half + 0.02, len, 0.07, 0.05, look.trim); if (y0 < 0.01) kit.into(kit.floors[w.floor].detail, f).box(0, 0, half + 0.012, len, 0.13, 0.03, shade(look.trim, 0.7)); }
    else cover(p, y0, y1);
  }
  for (const x of [-1, 1]) s.face([[(x * len) / 2, y0, -half], [(x * len) / 2, y0, half], [(x * len) / 2, y1, half], [(x * len) / 2, y1, -half]], [0, y0, 0], look.trim);
  s.face([[-len / 2, y1, -half], [len / 2, y1, -half], [len / 2, y1, half], [-len / 2, y1, half]], [0, y0, 0], look.trim);
  if (y0 > 0.01) s.face([[-len / 2, y0, -half], [len / 2, y0, -half], [len / 2, y0, half], [-len / 2, y0, half]], [0, y1, 0], look.trim);
  const at: Span = [w.at - half, w.at + half], run: Span = [from, to];
  kit.blockers.push({ x: along ? run : at, b: along ? at : run, y0: level + y0, y1: level + y1 });
}

function opening(kit: Kit, look: Look, w: BarWall, o: BarOpening): void {
  const mid = (o.from + o.to) / 2, along = w.dir === "x", wide = o.to - o.from, sill = o.sill ?? 0, d = w.t / 2, level = kit.place.level[w.floor];
  const s = along ? kit.at(w.floor, mid, w.at, "back") : kit.at(w.floor, w.at, mid, "right"), F = 0.1;
  if (o.kind === "arch") { // a flat arch of boards with braced corners
    for (const e of [-1, 1]) s.prism([[e * (wide / 2 - 0.42), o.head, -d - 0.03], [e * (wide / 2), o.head - 0.42, -d - 0.03], [e * (wide / 2), o.head, -d - 0.03]], [[e * (wide / 2 - 0.42), o.head, d + 0.03], [e * (wide / 2), o.head - 0.42, d + 0.03], [e * (wide / 2), o.head, d + 0.03]], look.trim);
  }
  for (const x of [-1, 1]) s.box(x * (wide / 2 + F / 2 - 0.02), sill, 0, F, o.head - sill, w.t + 0.07, look.trim);
  s.box(0, o.head, 0, wide + 2 * F, F + 0.03, w.t + 0.09, look.trim);
  if (sill) s.box(0, sill - 0.06, 0, wide + 0.2, 0.08, w.t + 0.18, look.trim);
  const shut = (): void => { kit.blockers.push({ x: along ? [o.from, o.to] : [w.at - d, w.at + d], b: along ? [w.at - d, w.at + d] : [o.from, o.to], y0: level + sill, y1: level + o.head }); };
  if (o.kind === "window") {
    const bars = Math.max(1, Math.round(wide / 0.9));
    for (const i of range(bars - 1)) s.box(-wide / 2 + ((i + 1) * wide) / bars, sill, 0, 0.05, o.head - sill, 0.06, look.trim);
    s.box(0, sill + (o.head - sill) * 0.52, 0, wide, 0.05, 0.06, look.trim);
    kit.into(kit.clear, s).face([[-wide / 2, sill, 0], [wide / 2, sill, 0], [wide / 2, o.head, 0], [-wide / 2, o.head, 0]], [0, sill, -1], WHITE); shut();
  }
  if (o.kind === "exit" || o.kind === "shut") {
    const leaf = wide > 1.15 ? 2 : 1, glass = o.kind === "exit";
    for (const i of range(leaf)) {
      const c = -wide / 2 + ((i + 0.5) * wide) / leaf, lw = wide / leaf - 0.02;
      if (glass) { for (const x of [-1, 1]) s.box(c + (x * (lw - 0.1)) / 2, 0, 0, 0.1, o.head, 0.06, look.door); for (const [y, h] of [[0, 0.7], [1.45, 0.08], [o.head - 0.12, 0.12]] as const) s.box(c, y, 0, lw, h, 0.06, look.door); }
      else { s.box(c, 0, 0, lw, o.head, 0.07, look.door); for (const z of [-1, 1]) for (const [y, h] of [[0.15, 0.75], [1.1, 0.9]] as const) s.box(c, y, z * 0.04, lw - 0.24, h, 0.02, shade(look.door, 0.82)); }
      for (const z of [-1, 1]) s.limb([[c + (leaf > 1 ? (i ? -1 : 1) : 1) * (lw / 2 - 0.1), 0.95, z * 0.09, 0.016], [c + (leaf > 1 ? (i ? -1 : 1) : 1) * (lw / 2 - 0.1), 1.3, z * 0.09, 0.016]], 6, C.brass);
    }
    if (glass) { kit.into(kit.clear, s).face([[-wide / 2, 0.7, 0], [wide / 2, 0.7, 0], [wide / 2, o.head, 0], [-wide / 2, o.head, 0]], [0, 1, -1], WHITE); kit.neon(s).box(0, o.head + 0.2, d + 0.05, 0.52, 0.24, 0.05, C.ink); kit.card(s, "exit", 0, o.head + 0.21, d + 0.08, 0.5, 0.22); }
    kit.block(s, [-wide / 2, wide / 2], [-0.1, 0.1], 0, o.head);
  }
}

function plates(kit: Kit, plan: BarPlan, look: Look): void {
  const flat = (r: Rect, y: number, finish: string, mesh: MeshData, up: boolean): void => { const p = look.papers[finish]!; if (p.art) kit.laid(r, y, p.art, p.size, p.tint, mesh, up); else { const n: V = [0, up ? 1 : -1, 0], ids = ([[r.x[0], r.b[0]], [r.x[1], r.b[0]], [r.x[1], r.b[1]], [r.x[0], r.b[1]]] as const).map(([x, b]) => vert(mesh, at3(kit, x, b, y), n, [0, 0], [...p.tint, 1])); tri(mesh, ids[0]!, ids[1]!, ids[2]!, n); tri(mesh, ids[0]!, ids[2]!, ids[3]!, n); } };
  const holesOf = (floor: FloorId): Rect[] => plan.holes.filter((h) => h.floor === floor).map((h) => h.rect);
  for (const { floor, rect, finish } of plan.plates) {
    const y = plan.level[floor], solid = kit.floors[floor].solid;
    for (const r of cutRect(rect, holesOf(floor))) {
      flat(r, y, finish, solid, true);
      const [x, z] = kit.place.toWorld((r.x[0] + r.x[1]) / 2, (r.b[0] + r.b[1]) / 2); new Sculpt(solid, [x, y, z], kit.at(floor, 0, 0, "front").yaw).box(0, -SLAB + 0.03, 0, r.x[1] - r.x[0], SLAB - 0.05, r.b[1] - r.b[0], look.trim); // the edge seen in a stair well
    }
  }
  for (const { floor, rect, finish } of plan.ceilings) {
    const y = plan.ceiling[floor], above = floor < 3 ? holesOf((floor + 1) as FloorId) : [];
    for (const r of cutRect(rect, above)) {
      flat(r, y, finish, kit.floors[floor].solid, false);
      if (look.joist) for (let b = Math.ceil(r.b[0] / look.joist.every) * look.joist.every; b < r.b[1] - 0.05; b += look.joist.every) if (r.x[1] - r.x[0] > 0.3) kit.at(floor, (r.x[0] + r.x[1]) / 2, b, "front", y - plan.level[floor] - 0.16).box(0, 0, 0, r.x[1] - r.x[0], 0.16, 0.07, look.joist.tone);
    }
  }
}

function slope(m: MeshData, q: readonly [V, V, V, V]): void {
  const e = [0, 1, 2].map((i) => q[1][i]! - q[0][i]!), f = [0, 1, 2].map((i) => q[3][i]! - q[0][i]!), n: V = [e[1]! * f[2]! - e[2]! * f[1]!, e[2]! * f[0]! - e[0]! * f[2]!, e[0]! * f[1]! - e[1]! * f[0]!];
  const k = (n[1] < 0 ? -1 : 1) / Math.hypot(...n), up: V = [n[0] * k, n[1] * k, n[2] * k], ids = q.map((p) => vert(m, p, up, [0, 0], [1, 1, 1, 1]));
  tri(m, ids[0]!, ids[1]!, ids[2]!, up); tri(m, ids[0]!, ids[2]!, ids[3]!, up);
}

/** A rail between two points of the plan: turned posts, a hand rail, thin balusters and an invisible wall to lean on. */
function rail(kit: Kit, look: Look, floor: FloorId, a: V, b: V, solid: boolean): void {
  const s = new Sculpt(kit.floors[floor].detail, [0, 0, 0]), dx = b[0] - a[0], dz = b[2] - a[2], len = Math.hypot(dx, dz), n = Math.max(1, Math.round(len / 0.16)), H = B.rail, p = (t: number, up: number): V => [a[0] + dx * t, a[1] + (b[1] - a[1]) * t + up, a[2] + dz * t];
  for (const i of range(n + 1)) { const q = p(i / n, 0), post = i % 9 === 0 || i === n; bar(s, q[0], q[1], q[2], post ? 0.09 : 0.028, post ? H + 0.08 : H, post ? 0.09 : 0.028, post ? look.post : look.rail); if (post) s.ball(q[0], q[1] + H + 0.12, q[2], 0.055, 0.055, 0.055, look.post, 8); }
  for (const [up, r] of [[H, 0.04], [0.12, 0.02]] as const) s.limb([[...p(0, up), r], [...p(1, up), r]] as const, r > 0.03 ? 6 : 4, look.post);
  if (!solid) return;
  const nx = (-dz / len) * 0.05, nz = (dx / len) * 0.05, ring = (up: number): V[] => { const q = p(0, up), r = p(1, up); return [[q[0] + nx, q[1], q[2] + nz], [r[0] + nx, r[1], r[2] + nz], [r[0] - nx, r[1], r[2] - nz], [q[0] - nx, q[1], q[2] - nz]]; };
  new Sculpt(kit.walk, [0, 0, 0]).prism(ring(-0.1), ring(H), WHITE);
}

function stairs(kit: Kit, plan: BarPlan, look: Look): void {
  for (const f of plan.flights) {
    const run = (f.head - f.foot) / f.risers, rise = (f.to - f.from) / f.risers, wide = f.x[1] - f.x[0], mid = (f.x[0] + f.x[1]) / 2, detail = kit.floors[f.floor].detail, solid = kit.floors[f.floor].solid, sd = new Sculpt(solid, [0, 0, 0]);
    for (const i of range(f.risers)) {
      const b0 = f.foot + i * run, b1 = b0 + run, y = f.from + rise * (i + 1), s = kit.at(f.floor, mid, (b0 + b1) / 2, "front", y - plan.level[f.floor], detail);
      s.box(0, -0.045, 0.02, wide, 0.045, run + 0.04, i % 2 ? look.tread : shade(look.tread, 1.08)); s.box(0, -rise, -run / 2 + run - 0.02, wide, rise - 0.045, 0.02, shade(look.tread, 0.72)); s.box(0, -0.012, run / 2 + 0.02, wide * 0.94, 0.013, 0.03, C.brass);
      slope(kit.walk, [at3(kit, f.x[0], b0, y - rise), at3(kit, f.x[1], b0, y - rise), at3(kit, f.x[1], b1, y), at3(kit, f.x[0], b1, y)]);
      kit.blockers.push({ x: f.x, b: [b0, b1], y0: f.from, y1: y });
      const { art, size, tint } = look.skirt, up = y - 0.02 - f.from, u = (b0 % size) / size, du = Math.min(run / size, 1 - u);
      for (const side of [0, 1] as const) for (const [c0, c1, v0, v1] of cuts([0, up], size)) { const q = [[b0, c0], [b1, c0], [b1, c1], [b0, c1]].map(([b, h]) => at3(kit, f.x[side], b!, f.from + h!)) as [V, V, V, V], n: V = [q[0][0] - at3(kit, mid, b0, 0)[0], 0, q[0][2] - at3(kit, mid, b0, 0)[2]], k = Math.hypot(n[0], n[2]); if (art) kit.sheet(sd, art, q, [n[0] / k, 0, n[2] / k], tint, solid, side ? [u, v0, u + du, v1] : [1 - u, v0, 1 - u - du, v1]); else sd.face(q, at3(kit, mid, b0, f.from + c0), tint); }
    }
    sd.face([at3(kit, f.x[0], f.head, f.from), at3(kit, f.x[1], f.head, f.from), at3(kit, f.x[1], f.head, f.to - 0.02), at3(kit, f.x[0], f.head, f.to - 0.02)], at3(kit, mid, f.foot, f.from), look.trim);
    for (const side of f.open) rail(kit, look, f.floor, at3(kit, f.x[side], f.foot, f.from), at3(kit, f.x[side], f.head, f.to), true);
  }
  for (const { floor, path } of plan.rails) for (let i = 1; i < path.length; i++) {
    const [x0, b0] = path[i - 1]!, [x1, b1] = path[i]!, y = plan.level[floor];
    rail(kit, look, floor, at3(kit, x0, b0, y), at3(kit, x1, b1, y), true);
    kit.blockers.push({ x: [Math.min(x0, x1) - 0.05, Math.max(x0, x1) + 0.05], b: [Math.min(b0, b1) - 0.05, Math.max(b0, b1) + 0.05], y0: y, y1: y + B.rail });
  }
}

export function buildShell(kit: Kit, plan: BarPlan, look: Look): void {
  for (const w of plan.walls) {
    const top = w.top ?? plan.ceiling[w.floor] - plan.level[w.floor];
    let at = w.from;
    for (const o of [...(w.openings ?? [])].sort((p, q) => p.from - q.from)) {
      piece(kit, look, w, at, o.from, 0, top); piece(kit, look, w, o.from, o.to, 0, o.sill ?? 0); piece(kit, look, w, o.from, o.to, o.head, top); opening(kit, look, w, o);
      at = o.to;
    }
    piece(kit, look, w, at, w.to, 0, top);
  }
  plates(kit, plan, look); stairs(kit, plan, look);
}
