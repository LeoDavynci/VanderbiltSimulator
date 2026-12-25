// One long pink bar: a lit back bar full of bottles, a tufted counter with a brass foot rail, stools, and fringed lamps in a row above it.
import type { FloorId } from "../../../shared/casaRosaPlan";
import { shade, type Rgb, type Sculpt } from "../sculptKit";
import { bar, bead, range, spread, T, WHITE, type Face, type Kit } from "./kit";
import type { ArtName } from "./print";

export interface BarSpec { floor: FloorId; x: number; b: number; face: Face; length: number; fringe: boolean; sign: ArtName; signSize: readonly [number, number]; tone: Rgb; glow: Rgb; top?: Rgb }

const GLASS: readonly Rgb[] = [[0.78, 0.42, 0.12], [0.9, 0.83, 0.7], [0.92, 0.3, 0.55], [0.24, 0.55, 0.36], [0.55, 0.2, 0.12], [0.95, 0.72, 0.3], [0.3, 0.55, 0.72], [0.85, 0.85, 0.82]];
const pick = (i: number): number => { const v = Math.sin(i * 127.1) * 43758.5453; return v - Math.floor(v); };

export function bottle(s: Sculpt, x: number, y: number, z: number, i: number): void {
  const h = 0.2 + pick(i) * 0.1, r = 0.032 + pick(i + 9) * 0.012, tone = GLASS[Math.floor(pick(i + 31) * GLASS.length)]!;
  s.lathe(x, y, z, [[r, 0], [r, h * 0.62], [r * 0.36, h * 0.78], [r * 0.36, h * 0.93]], 6, tone);
  if (i % 2) bar(s, x, y + h * 0.16, z, r * 1.8, h * 0.28, r * 1.8, i % 3 ? T.cream : T.gold);
  bar(s, x, y + h * 0.92, z, r * 0.8, h * 0.1, r * 0.8, i % 4 ? T.ink : T.rose);
}
/** A stool with a button seat on a gold post. */
export function stool(s: Sculpt, x: number, z: number, h: number, seat: Rgb): void {
  s.lathe(x, 0, z, [[0.2, 0], [0.2, 0.02], [0.05, 0.05], [0.03, 0.08], [0.03, h - 0.1], [0.12, h - 0.08]], 8, T.gold);
  s.lathe(x, h - 0.09, z, [[0.17, 0], [0.19, 0.03], [0.19, 0.07], [0.15, 0.1], [0, 0.105]], 10, seat);
  s.lathe(x, h * 0.34, z, [[0.15, 0.012], [0.168, 0], [0.168, 0.024], [0.15, 0.012]], 8, T.gold);
}
/** A drink with its own opinion of you. */
export function margarita(s: Sculpt, bright: Sculpt, x: number, y: number, z: number, i: number): void {
  s.lathe(x, y, z, [[0.04, 0], [0.008, 0.012], [0.008, 0.08], [0.03, 0.1], [0.062, 0.14], [0.066, 0.16]], 8, T.frost);
  bright.lathe(x, y + 0.13, z, [[0.054, 0], [0.056, 0.012], [0, 0.014]], 8, ([[0.95, 0.3, 0.5], [0.55, 0.85, 0.35], [1, 0.6, 0.2]] as const)[i % 3]!);
  s.box(x + 0.05, y + 0.14, z, 0.012, 0.05, 0.05, T.lime);
}
/** Ribbed upholstery over a flat front, x from a to b, its face at z. */
export function channels(s: Sculpt, a: number, b: number, y: number, h: number, z: number, tone: Rgb, width = 0.13, bulge = 0.05): void {
  const n = Math.max(1, Math.round((b - a) / width)), w = (b - a) / n;
  for (const i of range(n)) {
    const x = a + i * w, ring = [0, 0.18, 0.5, 0.82, 1].map((t) => [x + t * w, z + bulge * Math.sqrt(Math.max(0, 1 - (2 * t - 1) ** 2))] as const);
    for (let k = 1; k < ring.length; k++) { const [x0, z0] = ring[k - 1]!, [x1, z1] = ring[k]!; s.face([[x0, y, z0], [x1, y, z1], [x1, y + h, z1], [x0, y + h, z0]], [(x0 + x1) / 2, y, z - 1], shade(tone, [0.72, 1, 1.04, 0.8][k - 1]!)); }
    s.face([ring[0]!, ring[1]!, ring[2]!, ring[3]!, ring[4]!].map(([px, pz]) => [px, y + h, pz]), [x, y, z], shade(tone, 1.05));
  }
}
/** A hanging lamp with a skirt of pink fringe. */
export function fringeLamp(kit: Kit, s: Sculpt, x: number, y: number, z: number, ceiling: number, r = 0.27, tone: Rgb = T.hot): void {
  s.box(x, y + 0.2, z, 0.012, ceiling - y - 0.2, 0.012, T.ink);
  s.lathe(x, y, z, [[r, 0], [r * 0.86, 0.1], [r * 0.3, 0.2], [0, 0.21]], 16, shade(tone, 1.05));
  s.lathe(x, y - 0.015, z, [[r + 0.008, 0], [r + 0.008, 0.03]], 16, T.gold);
  for (const i of range(34)) for (const side of [0, 2]) { // each strand is two flat faces, seen from in and out
    const a = (i / 34) * Math.PI * 2, c = a + 0.12, foot = y - 0.2 - (i % 2) * 0.03, at = (t: number, h: number): [number, number, number] => [x + Math.sin(t) * r, h, z + Math.cos(t) * r];
    s.face([at(a, foot), at(c, foot), at(c, y), at(a, y)], [x + Math.sin(a) * r * side, y, z + Math.cos(a) * r * side], i % 2 ? tone : shade(tone, 0.8));
  }
  bead(kit.neon(s), x, y - 0.03, z, 0.06, 0.09, T.bulb);
}

export function buildBar(kit: Kit, spec: BarSpec, ceiling: number): void {
  const s = kit.at(spec.floor, spec.x, spec.b, spec.face), lit = kit.neon(s), L = spec.length, half = L / 2, tone = spec.tone, top = spec.top ?? T.marble;
  // Back bar: cupboards, a glowing panel, three glass shelves of bottles between posts, a crown with the name on it.
  s.box(0, 0, 0.25, L, 0.92, 0.5, shade(tone, 0.8)); s.box(0, 0.92, 0.27, L + 0.04, 0.05, 0.56, top);
  for (const x of spread([-half, half], Math.round(L / 0.65))) { s.box(x, 0.12, 0.505, 0.54, 0.68, 0.02, tone); s.ball(x + 0.2, 0.5, 0.53, 0.018, 0.018, 0.018, T.gold, 6); }
  lit.face([[-half, 0.97, 0.02], [half, 0.97, 0.02], [half, 2.5, 0.02], [-half, 2.5, 0.02]], [0, 1, -1], shade(spec.glow, 0.62));
  for (const [k, y] of [1.24, 1.64, 2.04].entries()) {
    s.box(0, y, 0.17, L, 0.025, 0.28, T.frost); lit.box(0, y - 0.018, 0.29, L, 0.016, 0.02, spec.glow);
    const n = Math.floor(L / 0.168); for (const i of range(n)) if ((i + k * 5) % 13) bottle(s, -half + 0.08 + i * (L / n) + pick(i + k * 77) * 0.03, y + 0.025, 0.1 + ((i * 7 + k) % 3) * 0.055, i + k * 100 + Math.round(spec.b * 7));
  }
  for (const i of range(Math.round(L / 0.5))) { const x = -half + 0.25 + i * 0.5; if (i % 3 === 1) for (const k of range(3)) s.lathe(x + k * 0.075, 0.97, 0.36, [[0.03, 0], [0.034, 0.13], [0.03, 0.13], [0.028, 0.01]], 7, T.frost); else if (i % 3 === 2) bottle(s, x, 0.97, 0.3, i * 3 + 7); }
  const posts = Math.max(2, Math.round(L / 2.6));
  for (const i of range(posts + 1)) { const x = -half + (i * L) / posts; s.box(x, 0, 0.27, 0.14, 2.62, 0.42, tone); s.box(x, 0, 0.27, 0.19, 0.2, 0.48, T.gold); s.ball(x, 2.75, 0.3, 0.09, 0.09, 0.09, T.gold, 10); }
  s.box(0, 2.5, 0.27, L + 0.1, 0.22, 0.5, tone); s.box(0, 2.72, 0.27, L + 0.2, 0.05, 0.56, T.gold); lit.box(0, 2.485, 0.42, L, 0.015, 0.03, spec.glow);
  const [sw, sh] = spec.signSize; s.box(0, 2.8, 0.16, sw + 0.1, sh + 0.08, 0.08, T.ink); kit.card(s, spec.sign, 0, 2.84, 0.21, sw, sh);
  // Counter.
  const front = 2.0, back = 1.5; s.box(0, 0, (front + back) / 2, L, 1.04, front - back, shade(tone, 0.7)); channels(s, -half, half, 0.14, 0.8, front, tone);
  s.box(0, 0, front + 0.03, L, 0.12, 0.1, T.gold); s.box(0, 1.04, (front + back) / 2 + 0.05, L + 0.1, 0.07, 0.74, top); s.box(0, 1.045, front + 0.18, L + 0.1, 0.05, 0.02, T.gold);
  lit.box(0, 1.0, front + 0.08, L, 0.025, 0.025, spec.glow);
  s.limb([[-half, 0.2, front + 0.2, 0.025], [half, 0.2, front + 0.2, 0.025]], 8, T.gold); for (const x of spread([-half, half], Math.round(L / 1.4))) s.limb([[x, 0.2, front + 0.2, 0.014], [x, 0.2, front, 0.014]], 5, T.gold);
  for (const e of [-1, 1]) { s.box(e * (half - 0.04), 0, 1.0, 0.08, 1.0, 1.02, tone); s.box(e * (half - 0.04), 1.0, 1.0, 0.12, 0.05, 1.02, T.gold); kit.block(s, e < 0 ? [-half, -half + 0.1] : [half - 0.1, half], [0.4, 1.6], 0, 1.05); }
  kit.block(s, [-half, half], [0, 0.52], 0, 2.6); kit.block(s, [-half - 0.05, half + 0.05], [back - 0.05, front + 0.18], 0, 1.11);
  const seats = Math.floor(L / 0.78);
  for (const [i, x] of spread([-half + 0.1, half - 0.1], seats).entries()) {
    stool(s, x, front + 0.55, 0.78, i % 2 ? T.hot : T.rose); kit.seat(spec.floor, s, x, front + 0.55, 0.79, "chair", Math.PI);
    if (i % 3 === 0) margarita(s, lit, x + 0.1, 1.11, front - 0.02, i); if (i % 4 === 2) { s.box(x, 1.11, front - 0.2, 0.16, 0.1, 0.12, T.gold); s.box(x, 1.13, front - 0.2, 0.12, 0.14, 0.05, WHITE); }
  }
  for (const x of [-L / 4, L / 4]) { s.lathe(x, 1.11, back + 0.12, [[0.07, 0], [0.04, 0.03], [0.04, 0.32], [0.09, 0.34], [0.09, 0.4], [0, 0.42]], 10, T.gold); for (const [i, dx] of [-0.09, 0, 0.09].entries()) { s.box(x + dx, 1.38, back + 0.24, 0.022, 0.05, 0.1, T.gold); s.box(x + dx, 1.42, back + 0.28, 0.035, 0.17, 0.035, [T.hot, T.teal, T.gold][i]!); } } // three taps, one opinion
  if (spec.fringe) for (const x of spread([-half, half], Math.round(L / 1.45))) fringeLamp(kit, s, x, 2.35, 1.86, ceiling);
}
