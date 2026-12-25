// A long bar with everything on it: lit bottles, beer coolers with glass doors, taps, a till, a bucket or two, stools, and glasses hung overhead.
import type { FloorId, StageFace } from "../../../shared/honkyTonkPlan";
import { bottle } from "../casaRosa/bar";
import { shade, type Rgb, type Sculpt } from "../sculptKit";
import { bar, bead, R, range, spread, T, WHITE, type Kit } from "./kit";
import type { ArtName, NeonName } from "./print";

export type BarFront = "planks" | "carriage" | "barn";
export interface BarSpec { floor: FloorId; x: number; b: number; face: StageFace; length: number; front: BarFront; sign: ArtName; signSize: readonly [number, number]; signUp: number; neons: readonly NeonName[]; tone: Rgb; glow: Rgb; top: Rgb; seat: Rgb }

const TAPS: readonly Rgb[] = [T.hot, T.amber, T.ice, T.cream, T.green, T.violet, T.brass, T.denim];
/** A swivel stool: a round seat on a chrome post with a ring for your boots. */
export function stool(s: Sculpt, x: number, z: number, h: number, seat: Rgb): void {
  s.lathe(x, 0, z, [[0.2, 0], [0.2, 0.018], [0.05, 0.05], [0.028, 0.08], [0.028, h - 0.1]], 8, T.chrome); s.lathe(x, h - 0.1, z, [[0.17, 0], [0.185, 0.02], [0.185, 0.075], [0.15, 0.1], [0, 0.104]], 10, seat); s.lathe(x, h - 0.065, z, [[0.189, 0], [0.189, 0.02]], 10, T.chrome); s.lathe(x, h * 0.34, z, [[0.15, 0.012], [0.168, 0], [0.168, 0.024], [0.15, 0.012]], 8, T.chrome);
}
/** A pint. kind 0 lager, 1 stout, 2 a beer still in its bottle, 3 water, which nobody ordered. */
export function drink(s: Sculpt, x: number, y: number, z: number, k: number): void {
  if (k % 4 === 2) { s.lathe(x, y, z, [[0.032, 0], [0.032, 0.13], [0.013, 0.18], [0.013, 0.23]], 7, [0.36, 0.19, 0.07]); bar(s, x, y + 0.04, z, 0.056, 0.06, 0.056, [T.red, T.cream, T.denim][k % 3]!); return; }
  const beer = ([T.beer, [0.14, 0.07, 0.04], T.beer, [0.75, 0.86, 0.9]] as const)[k % 4]!; s.lathe(x, y, z, [[0.03, 0], [0.04, 0.115]], 9, beer); s.lathe(x, y + 0.115, z, [[0.04, 0], [0.041, 0.02], [0, 0.026]], 9, k % 4 === 3 ? T.frost : T.cream);
}
/** A steel bucket of ice with five necks sticking out. */
export function bucket(s: Sculpt, x: number, y: number, z: number): void { s.lathe(x, y, z, [[0.09, 0], [0.12, 0.16], [0.125, 0.165], [0.11, 0.16], [0, 0.13]], 12, T.steel); for (const i of range(5)) { const a = i * 1.26; s.lathe(x + Math.sin(a) * 0.055, y + 0.1, z + Math.cos(a) * 0.055, [[0.03, 0], [0.014, 0.08], [0.014, 0.15]], 6, i % 2 ? [0.36, 0.19, 0.07] : [0.2, 0.42, 0.2]); } }

export function buildBar(kit: Kit, spec: BarSpec, ceiling: number): void {
  const s = kit.at(spec.floor, spec.x, spec.b, spec.face), lit = kit.neon(s), L = spec.length, half = L / 2, { tone, top, glow } = spec, wood = spec.front === "carriage" ? T.railcar : tone;
  // Back bar: coolers below, a mirror with a warm glow, three shelves of bottles between posts, a crown.
  s.box(0, 0, 0.3, L, 0.1, 0.56, T.ink); s.box(0, 0.94, 0.3, L + 0.04, 0.05, 0.62, top); const doors = Math.max(3, Math.round(L / 0.82));
  for (const [i, x] of spread([-half, half], doors).entries()) {
    const w = L / doors - 0.04; if (i % 3 === 2) { s.box(x, 0.1, 0.3, w, 0.84, 0.54, shade(tone, 0.8)); for (const y of [0.18, 0.46, 0.7]) { s.box(x, y, 0.575, w - 0.08, 0.2, 0.02, tone); s.box(x, y + 0.09, 0.59, 0.14, 0.02, 0.02, T.brass); } continue; }
    s.box(x, 0.1, 0.06, w, 0.84, 0.08, T.ink); for (const e of [-1, 1]) s.box(x + e * (w / 2 - 0.02), 0.1, 0.32, 0.04, 0.84, 0.5, T.steel); s.box(x, 0.1, 0.32, w, 0.05, 0.5, T.steel); s.box(x, 0.89, 0.32, w, 0.05, 0.5, T.steel); lit.box(x, 0.865, 0.5, w - 0.1, 0.02, 0.03, T.ice); // a cooler, cold light and rows of cans
    for (const [k, y] of [0.16, 0.51].entries()) { s.box(x, y - 0.012, 0.32, w - 0.08, 0.012, 0.44, T.steel); const n = Math.floor((w - 0.1) / 0.085); for (const q of range(n)) { const cx = x - ((n - 1) * 0.085) / 2 + q * 0.085, c = ([T.red, T.cream, T.denim, T.brass, T.green] as const)[(i + k + Math.floor(q / 3)) % 5]!; s.lathe(cx, y, 0.46, [[0.034, 0], [0.034, 0.16], [0.02, 0.19], [0.02, 0.24]], 6, k ? [0.34, 0.18, 0.07] : c); bar(s, cx, y + 0.05, 0.46, 0.07, 0.06, 0.07, c); } }
    kit.into(kit.clear, s).face([[x - w / 2 + 0.03, 0.14, 0.575], [x + w / 2 - 0.03, 0.14, 0.575], [x + w / 2 - 0.03, 0.89, 0.575], [x - w / 2 + 0.03, 0.89, 0.575]], [x, 0.5, 0], WHITE); s.box(x + w / 2 - 0.09, 0.4, 0.59, 0.02, 0.3, 0.02, T.chrome);
  }
  lit.face([[-half, 0.99, 0.02], [half, 0.99, 0.02], [half, 2.52, 0.02], [-half, 2.52, 0.02]], [0, 1, -1], shade(glow, 0.42));
  for (const [k, y] of [1.26, 1.66, 2.06].entries()) { s.box(0, y, 0.17, L, 0.03, 0.28, k === 1 ? wood : T.oak); lit.box(0, y - 0.016, 0.3, L, 0.014, 0.02, glow); const n = Math.floor(L / 0.165); for (const i of range(n)) if ((i + k * 5) % 14) bottle(s, -half + 0.08 + i * (L / n), y + 0.03, 0.1 + ((i * 7 + k) % 3) * 0.055, i + k * 100 + Math.round(spec.b * 7) + spec.floor * 31); }
  const posts = Math.max(2, Math.round(L / 2.7)); for (const i of range(posts + 1)) { const x = -half + (i * L) / posts; s.box(x, 0.94, 0.2, 0.15, 1.6, 0.34, wood); s.box(x, 2.34, 0.22, 0.22, 0.1, 0.4, T.brass); s.box(x, 0.99, 0.22, 0.22, 0.12, 0.4, T.brass); }
  s.box(0, 2.5, 0.27, L + 0.12, 0.26, 0.5, wood); s.box(0, 2.76, 0.28, L + 0.24, 0.05, 0.6, spec.front === "barn" ? T.walnut : T.brass); for (const x of spread([-half, half], Math.round(L / 0.24))) bead(lit, x, 2.63, 0.54, 0.028, 0.028, T.bulb); // a line of bulbs along the crown
  const [sw, sh] = spec.signSize; s.box(0, spec.signUp - 0.04, 0.24, sw + 0.1, sh + 0.08, 0.1, T.ink); kit.card(s, spec.sign, 0, spec.signUp, R.proud + 0.29, sw, sh);
  for (const [i, x] of spread([-half, half], spec.neons.length).entries()) if (Math.abs(x) > sw / 2 + 0.45) { s.box(x, spec.signUp + 0.03, 0.24, 0.86, 0.46, 0.06, T.ink); kit.card(s, spec.neons[i]!, x, spec.signUp + 0.05, R.proud + 0.27, 0.82, 0.4); }
  // Bottles on the back counter, tills with a screen each, a tower of glasses.
  for (const x of spread([-half, half], Math.max(2, Math.round(L / 4)))) { s.box(x, 0.99, 0.42, 0.3, 0.03, 0.24, T.ink); s.prism([[x - 0.18, 1.06, 0.46], [x + 0.18, 1.06, 0.46], [x + 0.18, 1.08, 0.48], [x - 0.18, 1.08, 0.48]], [[x - 0.18, 1.3, 0.36], [x + 0.18, 1.3, 0.36], [x + 0.18, 1.32, 0.38], [x - 0.18, 1.32, 0.38]], T.ink); lit.face([[x - 0.16, 1.085, 0.4805], [x + 0.16, 1.085, 0.4805], [x + 0.16, 1.305, 0.3885], [x - 0.16, 1.305, 0.3885]], [x, 1.1, 0], [0.3, 0.55, 0.62]); s.box(x, 0.99, 0.42, 0.05, 0.12, 0.05, T.ink); for (const k of range(9)) s.lathe(x + 0.45 + (k % 3) * 0.085, 0.99 + Math.floor(k / 3) * 0.12, 0.42, [[0.028, 0], [0.036, 0.115]], 7, T.frost); }
  // The counter.
  const front = 2.02, back = 1.45, f = s.part([0, 0, front]);
  s.box(0, 0, (front + back) / 2, L, 1.03, front - back, shade(wood, 0.62));
  if (spec.front === "carriage") { f.box(0, 0.16, 0.012, L, 0.36, 0.024, T.teal); f.box(0, 0.58, 0.012, L, 0.06, 0.024, T.red); for (const x of spread([-half, half], Math.round(L / 0.3))) for (const y of [0.7, 0.96]) f.box(x, y, 0.01, 0.026, 0.026, 0.02, T.chrome); for (const x of spread([-half, half], Math.round(L / 1.7))) { f.ball(x, 0.8, 0.01, 0.17, 0.17, 0.03, T.chrome, 14); kit.neon(f).ball(x, 0.8, 0.026, 0.125, 0.125, 0.026, shade(glow, 0.9), 12); } } // lit portholes
  else { const n = Math.round(L / 0.2); for (const i of range(n)) f.box(-half + ((i + 0.5) * L) / n, 0.14, 0.012, L / n - 0.012, 0.86, 0.024, shade(spec.front === "barn" ? T.pine : tone, 0.78 + ((i * 7) % 5) * 0.08)); if (spec.front === "planks") for (const x of spread([-half, half], Math.round(L / 2.2))) { f.box(x, 0.24, 0.035, 1.3, 0.62, 0.03, shade(tone, 0.6)); f.box(x, 0.3, 0.05, 1.18, 0.5, 0.02, T.brass); f.box(x, 0.33, 0.06, 1.12, 0.44, 0.015, shade(tone, 0.95)); } else for (const x of spread([-half, half], Math.round(L / 1.9))) f.limb(range(17).map((i): [number, number, number, number] => { const a = (i / 16) * Math.PI * 2; return [x + Math.sin(a) * 0.3, 0.56 + Math.cos(a) * 0.3, 0.05, 0.022]; }), 5, T.iron); } // wagon tires nailed on
  s.box(0, 0, front + 0.02, L, 0.13, 0.08, T.ink); s.box(0, 1.03, (front + back) / 2 + 0.06, L + 0.12, 0.08, 0.8, top); s.box(0, 1.035, front + 0.225, L + 0.12, 0.07, 0.03, spec.front === "barn" ? T.iron : T.brass); lit.box(0, 0.985, front + 0.12, L, 0.024, 0.024, glow);
  s.limb([[-half, 0.2, front + 0.22, 0.026], [half, 0.2, front + 0.22, 0.026]], 8, T.brass); for (const x of spread([-half, half], Math.round(L / 1.4))) s.limb([[x, 0.2, front + 0.22, 0.014], [x, 0.2, front, 0.014]], 5, T.brass);
  s.box(-half + 0.05, 0, 1.0, 0.1, 1.03, 0.9, shade(wood, 0.8)); s.box(-half + 0.05, 1.03, 1.0, 0.16, 0.08, 0.9, top); kit.block(s, [-half, -half + 0.12], [0.5, 1.5], 0, 1.1); // the far end is a flap that swings, for the staff
  s.box(half - 0.05, 0.75, 1.0, 0.08, 0.28, 0.86, shade(wood, 0.8)); s.box(half - 0.05, 1.03, 1.0, 0.12, 0.05, 0.9, top); kit.block(s, [half - 0.12, half], [0.5, 1.5], 0, 1.1);
  kit.block(s, [-half, half], [0, 0.6], 0, 2.6); kit.block(s, [-half - 0.05, half + 0.05], [back - 0.05, front + 0.22], 0, 1.11);
  // Taps in towers of eight, mats, drinks, napkins, a bucket.
  for (const x of spread([-half, half], Math.max(1, Math.round(L / 4.4)))) { s.box(x, 1.11, back + 0.18, 0.98, 0.012, 0.3, T.steel); for (const e of [-0.42, 0.42]) s.lathe(x + e, 1.11, back + 0.12, [[0.05, 0], [0.04, 0.02], [0.04, 0.3]], 10, T.chrome); s.limb([[x - 0.48, 1.44, back + 0.12, 0.055], [x + 0.48, 1.44, back + 0.12, 0.055]], 12, T.chrome); for (const i of range(8)) { const tx = x - 0.4 + i * 0.114; s.limb([[tx, 1.42, back + 0.15, 0.012], [tx, 1.41, back + 0.22, 0.012], [tx, 1.35, back + 0.23, 0.01]], 5, T.chrome); s.taper(tx, 1.47, back + 0.16, [0.03, 0.03], [0.05, 0.035], 0.2, TAPS[(i + spec.floor) % 8]!); } }
  const seats = Math.floor(L / 0.74);
  for (const [i, x] of spread([-half + 0.1, half - 0.1], seats).entries()) {
    stool(s, x, front + 0.6, 0.78, spec.seat); kit.seat(spec.floor, s, x, front + 0.6, 0.79, "chair", Math.PI);
    if (i % 2 === 0) { s.box(x + 0.1, 1.112, front - 0.04, 0.1, 0.004, 0.1, T.cream); drink(s, x + 0.1, 1.116, front - 0.04, i / 2 + spec.floor); } if (i % 5 === 3) { s.box(x - 0.1, 1.11, front - 0.2, 0.17, 0.1, 0.13, T.ink); s.box(x - 0.1, 1.13, front - 0.2, 0.13, 0.14, 0.06, WHITE); } if (i % 7 === 5) bucket(s, x + 0.12, 1.11, front - 0.12);
  }
  // Glasses hung by their feet from a rack over the counter, with a lamp every so often.
  const rack = Math.min(2.62, ceiling - 0.9), gap = sw / 2 + 0.55, arm = L * 0.44 - gap; // two racks, so the name of the bar shows between them
  for (const e of [-1, 1]) { s.box(e * (gap + arm / 2), rack, 1.62, arm, 0.05, 0.5, wood); for (const x of [gap + 0.1, gap + arm - 0.1]) for (const z of [1.42, 1.82]) s.box(e * x, rack, z, 0.03, ceiling - rack, 0.03, T.iron); }
  for (const e of [-1, 1]) for (const x of spread([gap + 0.05, gap + arm - 0.05], Math.round(arm / 0.17)).map((q) => q * e)) for (const z of [1.48, 1.7]) s.lathe(x, rack - 0.19, z, [[0.036, 0], [0.034, 0.07], [0.008, 0.1], [0.006, 0.17], [0.034, 0.19]], 6, T.frost);
  for (const x of spread([-L * 0.42, L * 0.42], Math.round(L / 1.6))) { s.lathe(x, rack - 0.36, 2.02, [[0.15, 0], [0.13, 0.06], [0.05, 0.15], [0.03, 0.2]], 12, spec.front === "carriage" ? T.teal : T.oxblood); bead(lit, x, rack - 0.33, 2.02, 0.06, 0.06, T.bulb); s.box(x, rack - 0.16, 2.02, 0.012, ceiling - rack + 0.16, 0.012, T.ink); }
}
