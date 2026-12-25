// What stands in a honky tonk: the long bar, stools, tall tables, booths, the little stage, neon, fans and lamps. Pure. Built with the kit of
// Casa Rosa (src/world/casaRosa/kit.ts), in the frame of a piece: +z out into the room, x along the wall.
import type { Face, FloorId, Span } from "../../../shared/barPlan";
import type { V } from "../buildingGeometry";
import { bottle } from "../casaRosa/bar";
import { bar, bead, range, spread, WHITE, type Kit } from "../casaRosa/kit";
import { amp, can, drums, guitar, mic } from "../casaRosa/showpieces";
import { shade, type Rgb, type Sculpt } from "../sculptKit";
import { C } from "./shell";

const TAU = Math.PI * 2;
export const hash = (i: number): number => { const v = Math.sin(i * 91.7 + 3.1) * 43758.5453; return v - Math.floor(v); };

/** A picture on the wall in a real frame. lit: glows on its own. */
export function hang(kit: Kit, s: Sculpt, art: string, x: number, y: number, w: number, h: number, frame: Rgb = C.walnut, lit = false, z = 0): void {
  s.box(x, y - 0.045, z + 0.02, w + 0.09, h + 0.09, 0.05, frame); kit.card(s, art, x, y, z + 0.063, w, h, lit ? WHITE : C.lamplit, lit ? kit.bright : s.mesh);
}
/** Neon on a black panel a hand off the wall, with its cable. */
export function neonBoard(kit: Kit, s: Sculpt, art: string, x: number, y: number, w: number, h: number, z = 0.04): void {
  s.box(x, y - 0.03, z, w + 0.06, h + 0.06, 0.07, C.ink); kit.card(s, art, x, y, z + 0.055, w, h); s.limb([[x + w / 2 - 0.05, y, z, 0.01], [x + w / 2 + 0.02, y - 0.35, 0.02, 0.01]], 4, C.ink);
}
/** A chrome bar stool with a round vinyl seat. */
export function stool(s: Sculpt, x: number, z: number, h: number, seat: Rgb): void {
  s.lathe(x, 0, z, [[0.19, 0], [0.19, 0.015], [0.05, 0.04], [0.028, 0.06], [0.028, h - 0.1]], 10, C.steel); s.lathe(x, h * 0.34, z, [[0.16, 0.012], [0.178, 0], [0.178, 0.022], [0.16, 0.012]], 8, C.chrome);
  s.lathe(x, h - 0.1, z, [[0.17, 0], [0.18, 0.02], [0.18, 0.035]], 10, C.chrome); s.lathe(x, h - 0.065, z, [[0.175, 0], [0.185, 0.03], [0.15, 0.065], [0, 0.07]], 10, seat);
}
/** A long neck or a mug, by number. */
export function drink(s: Sculpt, x: number, y: number, z: number, i: number): void {
  if (i % 3) { s.lathe(x, y, z, [[0.031, 0], [0.031, 0.13], [0.013, 0.18], [0.013, 0.235]], 6, i % 2 ? [0.42, 0.22, 0.08] : [0.2, 0.42, 0.24]); bar(s, x, y + 0.04, z, 0.056, 0.06, 0.056, [C.cream, C.red, C.mustard][i % 3]!); }
  else { s.lathe(x, y, z, [[0.042, 0], [0.045, 0.12]], 8, C.beer); s.lathe(x, y + 0.12, z, [[0.047, 0], [0.04, 0.025], [0, 0.03]], 8, C.foam); s.limb([[x + 0.045, y + 0.1, z, 0.009], [x + 0.085, y + 0.08, z, 0.009], [x + 0.08, y + 0.04, z, 0.009], [x + 0.045, y + 0.025, z, 0.009]], 4, C.glass); }
}
/** Christmas lights that stay up all year, along a line in the frame of a piece. */
export function fairy(kit: Kit, s: Sculpt, a: V, b: V, tones: readonly Rgb[], sag = 0.05): void {
  const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.16)), out = kit.neon(s), p = (t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * Math.abs(Math.sin(t * Math.PI * Math.max(1, Math.round(n / 7)))), a[2] + (b[2] - a[2]) * t];
  for (const i of range(n)) { const q = p((i + 0.5) / n); bead(out, q[0], q[1], q[2], 0.017, 0.028, tones[i % tones.length]!); }
  for (const i of range(Math.ceil(n / 3))) s.limb([[...p(i / Math.ceil(n / 3)), 0.005], [...p((i + 1) / Math.ceil(n / 3)), 0.005]], 3, C.ink);
}

export interface BarLook { wood: Rgb; panel: Rgb; top: Rgb; seat: readonly Rgb[]; glow: Rgb; bulbs: readonly Rgb[]; sign: string; signSize: readonly [number, number]; /** Part of the back bar left free of bottles, along the bar. */ clear?: Span }
/** The long bar. The point it stands at is on the wall behind it. */
export function saloonBar(kit: Kit, floor: FloorId, s: Sculpt, L: number, look: BarLook, ceiling: number): void {
  const half = L / 2, lit = kit.neon(s), { wood, panel, top } = look, free = (x: number): boolean => !look.clear || x < look.clear[0] || x > look.clear[1];
  // Back bar: coolers and cupboards, a mirror full of bottles, posts, a cornice with the name over it.
  s.box(0, 0, 0.25, L, 0.94, 0.5, shade(wood, 0.8)); s.box(0, 0.94, 0.27, L, 0.05, 0.56, top);
  for (const [i, x] of spread([-half, half], Math.round(L / 0.72)).entries()) {
    if (i % 3 === 1) { s.box(x, 0.1, 0.505, 0.64, 0.76, 0.02, C.steel); lit.box(x, 0.16, 0.518, 0.54, 0.6, 0.006, shade(look.glow, 0.42)); for (const k of range(5)) for (const q of [0.18, 0.48]) s.lathe(x - 0.2 + k * 0.1, q, 0.53, [[0.028, 0], [0.028, 0.13], [0.012, 0.18], [0.012, 0.22]], 5, k % 2 ? [0.42, 0.22, 0.08] : [0.2, 0.42, 0.24]); s.box(x + 0.29, 0.4, 0.53, 0.02, 0.24, 0.02, C.chrome); }
    else { s.box(x, 0.1, 0.505, 0.62, 0.76, 0.02, panel); s.box(x, 0.16, 0.518, 0.48, 0.62, 0.014, shade(panel, 1.14)); s.ball(x + 0.25, 0.52, 0.53, 0.018, 0.018, 0.018, C.brass, 6); }
  }
  const spans: Span[] = look.clear ? [[-half, look.clear[0]], [look.clear[1], half]] : [[-half, half]];
  for (const [a, b] of spans.filter(([a, b]) => b - a > 0.3)) {
    lit.face([[a, 0.99, 0.02], [b, 0.99, 0.02], [b, 2.46, 0.02], [a, 2.46, 0.02]], [0, 1, -1], shade(look.glow, 0.36));
    for (const [k, y] of [1.28, 1.66, 2.04].entries()) { const w = b - a, m = (a + b) / 2, n = Math.floor(w / 0.15); s.box(m, y, 0.17, w, 0.025, 0.28, C.glass); lit.box(m, y - 0.016, 0.3, w, 0.014, 0.016, look.glow); for (const i of range(n)) if ((i + k * 4) % 11) bottle(s, a + 0.08 + i * (w / n) + hash(i + k * 71) * 0.03, y + 0.025, 0.1 + ((i * 7 + k) % 3) * 0.055, i + k * 100 + Math.round(a * 9 + 40)); }
    for (const i of range(Math.round((b - a) / 0.42))) { const x = a + 0.24 + i * 0.42; if (x < b - 0.1) { if (i % 3 === 1) for (const k of range(3)) s.lathe(x + k * 0.075, 0.99, 0.34, [[0.03, 0], [0.034, 0.12], [0.03, 0.12], [0.028, 0.01]], 7, C.glass); else bottle(s, x, 0.99, 0.3, i * 3 + 7); } }
  }
  const posts = Math.max(2, Math.round(L / 2.3));
  for (const i of range(posts + 1)) { const x = -half + 0.07 + (i * (L - 0.14)) / posts; if (!free(x)) continue; s.lathe(x, 0.99, 0.42, [[0.07, 0], [0.07, 0.12], [0.045, 0.18], [0.055, 0.7], [0.045, 1.2], [0.07, 1.3], [0.07, 1.47]], 8, wood); s.box(x, 0, 0.27, 0.12, 0.94, 0.52, wood); }
  s.box(0, 2.46, 0.27, L + 0.04, 0.24, 0.5, wood); s.box(0, 2.7, 0.29, L + 0.14, 0.06, 0.58, shade(wood, 1.2)); s.box(0, 2.5, 0.525, L - 0.2, 0.14, 0.012, panel); fairy(kit, s, [-half, 2.44, 0.56], [half, 2.44, 0.56], look.bulbs);
  const [sw, sh] = look.signSize, sy = Math.min(2.8, ceiling - sh - 0.1); neonBoard(kit, s, look.sign, 0, sy, sw, sh, 0.34);
  for (const [i, x] of [-half + 0.5, -half + 0.95, half - 0.95, half - 0.5].entries()) if (ceiling > 3.2) { if (i % 2) s.lathe(x, 2.76, 0.28, [[0.1, 0], [0.12, 0.1], [0.05, 0.24], [0.05, 0.3]], 9, [C.mustard, C.teal, C.red, C.cream][i]!); else s.box(x, 2.76, 0.26, 0.26, 0.2, 0.2, [C.red, C.denim, C.mustard, C.green][i]!); }
  // Counter: planked front, padded rail, brass foot rail, stools.
  const front = 2.0, back = 1.46; s.box(0, 0, (front + back) / 2, L, 1.05, front - back, shade(wood, 0.72)); for (const x of spread([-half, half], Math.round(L / 0.5))) { s.box(x, 0.16, front + 0.01, 0.44, 0.76, 0.03, panel); s.box(x, 0.24, front + 0.03, 0.3, 0.6, 0.012, shade(panel, 0.86)); }
  s.box(0, 0, front + 0.02, L, 0.14, 0.07, shade(wood, 0.6)); s.box(0, 1.05, (front + back) / 2 + 0.04, L + 0.06, 0.06, 0.78, top); s.limb([[-half - 0.02, 1.07, front + 0.17, 0.05], [half + 0.02, 1.07, front + 0.17, 0.05]], 8, shade(wood, 0.9)); lit.box(0, 1.0, front + 0.06, L, 0.02, 0.02, look.glow);
  s.limb([[-half, 0.2, front + 0.2, 0.026], [half, 0.2, front + 0.2, 0.026]], 8, C.brass); for (const x of spread([-half, half], Math.round(L / 1.5))) s.limb([[x, 0.2, front + 0.2, 0.013], [x, 0.2, front, 0.013]], 5, C.brass);
  for (const e of [-1, 1]) { s.box(e * (half - 0.04), 0, 1.0, 0.08, 1.05, 1.0, wood); kit.block(s, e < 0 ? [-half, -half + 0.1] : [half - 0.1, half], [0.4, 1.6], 0, 1.05); }
  kit.block(s, [-half, half], [0, 0.54], 0, 2.6); kit.block(s, [-half - 0.05, half + 0.05], [back - 0.05, front + 0.2], 0, 1.12);
  const n = Math.floor(L / 0.72);
  for (const [i, x] of spread([-half + 0.1, half - 0.1], n).entries()) {
    stool(s, x, front + 0.55, 0.78, look.seat[i % look.seat.length]!); kit.seat(floor, s, x, front + 0.55, 0.79, "chair", Math.PI);
    if (i % 2 === 0) { s.lathe(x + 0.1, 1.112, front - 0.02, [[0.055, 0], [0.055, 0.005], [0, 0.006]], 8, C.cream); drink(s, x + 0.1, 1.116, front - 0.02, i); } if (i % 4 === 1) { s.box(x, 1.11, front - 0.22, 0.17, 0.09, 0.12, C.ink); s.box(x, 1.13, front - 0.22, 0.13, 0.13, 0.05, WHITE); } if (i % 5 === 3) s.lathe(x, 1.11, front - 0.14, [[0.06, 0], [0.085, 0.05], [0.08, 0.05], [0, 0.03]], 9, C.tan);
  }
  for (const x of spread([-half, half], Math.max(1, Math.round(L / 4.5)))) { s.box(x, 1.11, back + 0.1, 0.5, 0.06, 0.16, C.chrome); s.lathe(x, 1.17, back + 0.1, [[0.05, 0], [0.04, 0.26]], 8, C.chrome); s.box(x, 1.42, back + 0.1, 0.62, 0.09, 0.09, C.chrome); for (const [i, dx] of [-0.24, -0.08, 0.08, 0.24].entries()) { s.box(x + dx, 1.36, back + 0.17, 0.025, 0.06, 0.07, C.chrome); s.box(x + dx, 1.5, back + 0.13, 0.035, 0.18, 0.03, look.bulbs[i % look.bulbs.length]!); } }
}

/** A tall round table with stools and what is left on it. */
export function highTable(kit: Kit, floor: FloorId, x: number, b: number, k: number, stools = 3, top: Rgb = C.oak, seat: Rgb = C.red): void {
  const s = kit.at(floor, x, b, "back"); s.lathe(0, 0, 0, [[0.26, 0], [0.26, 0.025], [0.05, 0.06], [0.04, 0.09], [0.04, 1.0], [0.16, 1.03]], 10, C.iron); s.lathe(0, 1.03, 0, [[0.34, 0], [0.36, 0.02], [0.35, 0.05], [0, 0.052]], 16, top); kit.block(s, [-0.3, 0.3], [-0.3, 0.3], 0, 1.08);
  for (const i of range(stools)) { const a = (i / stools) * TAU + k * 0.8, q = s.part([Math.sin(a) * 0.58, 0, Math.cos(a) * 0.58], a + Math.PI); stool(q, 0, 0, 0.78, seat); kit.seat(floor, q, 0, 0, 0.79, "chair"); drink(s, Math.sin(a + 0.4) * 0.22, 1.082, Math.cos(a + 0.4) * 0.22, i + k); }
  if (k % 2) { s.box(0, 1.082, 0, 0.1, 0.16, 0.012, C.cream, 0.4); s.box(0, 1.082, 0.02, 0.1, 0.16, 0.012, C.cream, 0.4); } else { s.lathe(0, 1.082, 0, [[0.05, 0], [0.055, 0.07], [0.045, 0.07], [0, 0.01]], 8, C.red); bead(kit.neon(s), 0, 1.13, 0, 0.018, 0.03, C.amber); }
}
/** Booths against a wall: benches back to back with a table between. The point is on the wall at the middle of the row. */
export function booths(kit: Kit, floor: FloorId, s: Sculpt, n: number, pitch: number, vinyl: Rgb, table: Rgb = C.oak): void {
  const depth = 1.15, L = n * pitch;
  for (const i of range(n + 1)) {
    const x = -L / 2 + i * pitch, sides = [...(i > 0 ? [-1] : []), ...(i < n ? [1] : [])];
    s.box(x, 0, depth / 2 + 0.02, 0.1, 1.22, depth, C.walnut); s.box(x, 1.22, depth / 2 + 0.02, 0.16, 0.05, depth + 0.04, shade(C.walnut, 1.3));
    for (const e of sides) { s.box(x + e * 0.27, 0, depth / 2, 0.44, 0.38, depth, shade(C.walnut, 0.8)); s.box(x + e * 0.28, 0.38, depth / 2, 0.46, 0.1, depth - 0.02, vinyl); for (const z of spread([0.05, depth], 5)) s.box(x + e * 0.095, 0.48, z, 0.1, 0.64, 0.2, z * 10 % 2 < 1 ? vinyl : shade(vinyl, 0.92)); for (const z of [0.36, 0.84]) kit.seat(floor, s, x + e * 0.3, z, 0.49, "bench", (e * Math.PI) / 2); kit.block(s, [Math.min(x, x + e * 0.5), Math.max(x, x + e * 0.5)], [0, depth], 0, 0.48); }
    kit.block(s, [x - 0.06, x + 0.06], [0, depth], 0, 1.25);
    if (i === n) continue;
    const m = x + pitch / 2; s.box(m, 0.72, 0.56, pitch - 1.12, 0.05, 1.0, table); s.box(m, 0.72, 1.07, pitch - 1.1, 0.055, 0.03, C.chrome); s.box(m, 0, 0.9, 0.08, 0.72, 0.08, C.iron); s.box(m, 0, 0.9, 0.42, 0.03, 0.42, C.iron); kit.block(s, [m - (pitch - 1.12) / 2, m + (pitch - 1.12) / 2], [0, 1.06], 0, 0.77);
    drink(s, m - 0.12, 0.77, 0.42, i); drink(s, m + 0.12, 0.77, 0.72, i + 1); s.box(m, 0.77, 0.12, 0.2, 0.1, 0.1, C.chrome); for (const q of [0.05, -0.05]) s.lathe(m + q, 0.87, 0.12, [[0.02, 0], [0.024, 0.08], [0.008, 0.11]], 7, q > 0 ? C.red : C.mustard);
  }
}
/** A shelf at elbow height along a wall, with stools. */
export function drinkRail(kit: Kit, floor: FloorId, s: Sculpt, L: number, z: number, seat: Rgb): void {
  s.box(0, 1.04, z, L, 0.05, 0.3, C.oak); s.limb([[-L / 2, 1.055, z + 0.16, 0.03], [L / 2, 1.055, z + 0.16, 0.03]], 8, C.walnut); for (const x of spread([-L / 2, L / 2], Math.round(L / 1.1))) s.box(x, 0, z, 0.06, 1.04, 0.1, C.walnut); kit.block(s, [-L / 2, L / 2], [z - 0.16, z + 0.18], 0, 1.1);
  for (const [i, x] of spread([-L / 2, L / 2], Math.floor(L / 0.85)).entries()) { stool(s, x, z + 0.48, 0.78, seat); kit.seat(floor, s, x, z + 0.48, 0.79, "chair", Math.PI); if (i % 2) drink(s, x, 1.09, z + 0.02, i); }
}

export interface StageLook { x: Span; b: Span; h: number; face: Face; floor: FloorId; boards: string; rug: string; skirt: Rgb; glow: Rgb; ceiling: number; lamps: readonly Rgb[]; shells?: Rgb; /** Little rooms get a kick drum's worth of band. */ small?: boolean }
/** A little stage with a band's worth of things on it, all of it borrowed. */
export function honkyStage(kit: Kit, p: StageLook): Sculpt {
  const w = p.x[1] - p.x[0], d = p.b[1] - p.b[0], s = kit.at(p.floor, (p.x[0] + p.x[1]) / 2, (p.b[0] + p.b[1]) / 2, p.face), side = p.face === "left" || p.face === "right", W = side ? d : w, D = side ? w : d, X = W / 2, Z = D / 2;
  s.box(0, 0, 0, W - 0.06, p.h - 0.06, D - 0.06, shade(p.skirt, 0.5)); kit.sheet(s, p.boards, [[X, p.h, -Z], [-X, p.h, -Z], [-X, p.h, Z], [X, p.h, Z]], [0, 1, 0], WHITE, s.mesh, [0, 0, Math.min(1, W / 2.8), Math.min(1, D / 2.8)]); s.box(0, p.h - 0.06, 0, W, 0.055, D, C.walnut); kit.block(s, [-X, X], [-Z, Z], 0, p.h);
  for (const x of spread([-X, X], Math.round(W / 0.24))) s.box(x, 0.03, Z - 0.02, 0.21, p.h - 0.1, 0.03, p.skirt); kit.neon(s).box(0, p.h - 0.075, Z + 0.004, W, 0.02, 0.014, p.glow);
  const up = s.part([0, p.h, 0]), k = p.small ? 0.92 : 1; drums(up.part([p.small ? X - 0.95 : 0.1, 0, -Z + 0.95], p.small ? -0.25 : 0, k), p.shells ?? C.orchid, C.mustard);
  amp(kit, up.part([-X + 0.5, 0, -Z + 0.3], 0.2), 0.66, 0.52, C.tan); amp(kit, up.part([-X + 0.5, 0.52, -Z + 0.3], 0.2), 0.66, 0.2, C.ink); if (!p.small) amp(kit, up.part([X - 0.5, 0, -Z + 0.3], -0.2), 0.6, 0.85, C.ink);
  for (const [i, x] of (p.small ? [-X + 0.45] : [-X + 0.5, X - 0.45]).entries()) { const g = up.part([x, 0.05, 0.15], i ? -0.5 : 0.45); guitar(g.part([0, 0.05, 0]), [C.oak, C.red][i]!); g.limb([[-0.13, -0.04, 0.12, 0.012], [0, 0.32, -0.1, 0.012], [0.13, -0.04, 0.12, 0.012]], 5, C.iron); }
  for (const x of p.small ? [-0.35, 0.55] : [-1.0, 0, 1.0]) mic(up, x * Math.min(1, X / 1.5), Z - 0.45, 1.5); for (const x of p.small ? [0.1] : [-0.55, 0.55]) up.prism([[x - 0.24, 0, Z - 0.34], [x + 0.24, 0, Z - 0.34], [x + 0.24, 0, Z - 0.06], [x - 0.24, 0, Z - 0.06]], [[x - 0.24, 0.27, Z - 0.26], [x + 0.24, 0.27, Z - 0.26], [x + 0.24, 0.05, Z - 0.05], [x - 0.24, 0.05, Z - 0.05]], C.ink);
  kit.sheet(up, p.rug, [[X * 0.62, 0.006, -Z * 0.35], [-X * 0.62, 0.006, -Z * 0.35], [-X * 0.62, 0.006, Z * 0.62], [X * 0.62, 0.006, Z * 0.62]], [0, 1, 0], C.lamplit, up.mesh);
  const jar = s.part([X - 0.3, 0, Z + 0.24]); jar.lathe(0, 0, 0, [[0.16, 0], [0.14, 0.62], [0.17, 0.66], [0, 0.67]], 10, C.walnut); jar.lathe(0, 0.67, 0, [[0.09, 0], [0.12, 0.2], [0.11, 0.2], [0.08, 0.02]], 10, C.glass); for (const i of range(5)) jar.box(Math.sin(i * 2) * 0.03, 0.69 + i * 0.026, Math.cos(i * 2) * 0.03, 0.12, 0.005, 0.055, C.money, i); kit.block(jar, [-0.16, 0.16], [-0.16, 0.16], 0, 0.9);
  const pipe = p.ceiling - 0.42; s.limb([[-X, pipe, Z - 0.02, 0.025], [X, pipe, Z - 0.02, 0.025]], 8, C.iron); for (const [i, x] of spread([-X, X], Math.max(3, Math.round(W / 0.75))).entries()) can(kit, s.part([x, pipe - 0.04, Z - 0.02], Math.PI + hash(i) * 0.5 - 0.25), 0, 0, 0, p.lamps[i % p.lamps.length]!);
  for (const e of [-1, 1]) { const q = s.part([e * (X - 0.26), p.ceiling - 0.86, Z - 0.3], e * -0.25); q.taper(0, 0, 0, [0.4, 0.3], [0.42, 0.34], 0.6, C.ink); q.box(0, 0.05, 0.165, 0.34, 0.5, 0.014, C.iron); }
  return s;
}

/** A slow ceiling fan with a light under it. */
export function fan(kit: Kit, floor: FloorId, x: number, b: number, up: number, ceiling: number, blade: Rgb = C.walnut, turn = 0.4): void {
  const s = kit.at(floor, x, b, "front", up); s.lathe(0, 0.12, 0, [[0.02, 0], [0.02, Math.max(0.05, ceiling - up - 0.12)]], 6, C.brass); s.lathe(0, 0, 0, [[0.05, 0], [0.13, 0.03], [0.13, 0.12], [0.04, 0.16]], 12, C.brass);
  for (const i of range(5)) { const a = turn + (i / 5) * TAU, q = s.part([Math.sin(a) * 0.1, 0.07, Math.cos(a) * 0.1], a); q.box(0, 0, 0.36, 0.14, 0.012, 0.56, blade); q.box(0, 0, 0.05, 0.05, 0.014, 0.12, C.brass); }
  s.lathe(0, -0.13, 0, [[0.03, 0], [0.12, 0.05], [0.09, 0.13]], 12, C.cream); bead(kit.neon(s), 0, -0.1, 0, 0.075, 0.07, C.bulb);
}
/** An enamel shade on a cord. */
export function pendant(kit: Kit, s: Sculpt, x: number, y: number, z: number, ceiling: number, tone: Rgb, r = 0.2): void {
  s.box(x, y + 0.14, z, 0.012, Math.max(0.01, ceiling - y - 0.14), 0.012, C.ink); s.lathe(x, y, z, [[r, 0], [r * 0.82, 0.07], [r * 0.26, 0.13], [r * 0.2, 0.2], [0, 0.21]], 14, tone); s.lathe(x, y + 0.001, z, [[0, 0.09], [r * 0.95, 0.004]], 14, C.cream); bead(kit.neon(s), x, y + 0.02, z, 0.05, 0.05, C.bulb);
}
