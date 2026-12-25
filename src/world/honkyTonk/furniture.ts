// What fills the rooms of Honky Tonk Central more than once: tall tables, four tops, carriage booths, trunk seats, hay bales, window counters, frames,
// neon in the windows, televisions, strings of bulbs, fans and lamps.
import type { FloorId, Span } from "../../../shared/honkyTonkPlan";
import type { V } from "../buildingGeometry";
import { shade, type Rgb, type Sculpt } from "../sculptKit";
import { bucket, drink, stool } from "./bar";
import { bar, bead, R, range, spread, T, WHITE, type Face, type Kit } from "./kit";
import type { ArtName, NeonName } from "./print";

const TAU = Math.PI * 2;
/** Drinks, a basket of tots and a bottle of hot sauce, more of them the higher k is. */
function dressed(s: Sculpt, h: number, k: number): void {
  drink(s, 0.12, h, 0.1, k); if (k % 2) drink(s, -0.14, h, 0.06, k + 1); if (k % 3 === 0) bucket(s, 0.02, h, -0.12); if (k % 3 === 1) { s.box(-0.02, h, -0.12, 0.22, 0.05, 0.15, T.red); s.box(-0.02, h + 0.03, -0.12, 0.2, 0.025, 0.13, T.cream); for (const i of range(9)) s.box(-0.09 + (i % 5) * 0.036, h + 0.05 + (i % 2) * 0.02, -0.15 + (i % 3) * 0.03, 0.03, 0.03, 0.03, T.hay, i); } if (k % 4 === 2) { s.lathe(0.2, h, -0.16, [[0.022, 0], [0.022, 0.1], [0.009, 0.13], [0.009, 0.17]], 6, T.red); s.box(0.12, h, -0.2, 0.07, 0.12, 0.05, T.ink); }
}
/** A barrel head on a post with stools round it. */
export function highTable(kit: Kit, floor: FloorId, x: number, b: number, k: number, stools = 3, seat: Rgb = T.leather, top: Rgb = T.oak): void {
  const s = kit.at(floor, x, b, "front"); s.lathe(0, 0, 0, [[0.28, 0], [0.28, 0.02], [0.06, 0.06], [0.045, 0.1], [0.045, 0.98], [0.2, 1.02]], 12, T.iron); s.lathe(0, 1.02, 0, [[0.36, 0], [0.36, 0.05], [0, 0.052]], 20, top); s.lathe(0, 1.025, 0, [[0.366, 0], [0.366, 0.035]], 20, T.iron); dressed(s, 1.072, k); kit.block(s, [-0.24, 0.24], [-0.24, 0.24], 0, 1.07);
  for (const i of range(stools)) { const a = (i / stools) * TAU + k, px = Math.sin(a) * 0.72, pz = Math.cos(a) * 0.72; stool(s, px, pz, 0.76, seat); kit.seat(floor, s, px, pz, 0.77, "chair", a + Math.PI); }
}
/** A plain wooden chair with a slatted back. */
export function chair(kit: Kit, floor: FloorId, s: Sculpt, tone: Rgb = T.oak): void { s.box(0, 0.43, 0, 0.42, 0.045, 0.4, tone); for (const [x, z, h] of [[-0.18, -0.17, 0.92], [0.18, -0.17, 0.92], [-0.18, 0.17, 0.43], [0.18, 0.17, 0.43]] as const) bar(s, x, 0, z, 0.036, h, 0.036, tone); for (const y of [0.6, 0.72, 0.84]) s.box(0, y, -0.175, 0.34, 0.06, 0.018, tone); for (const e of [-1, 1]) s.box(e * 0.18, 0.18, 0, 0.022, 0.025, 0.34, tone); kit.seat(floor, s, 0, 0, 0.47); }
export function fourTop(kit: Kit, floor: FloorId, x: number, b: number, k: number, tone: Rgb = T.oak): void {
  const s = kit.at(floor, x, b, "front"); s.box(0, 0.7, 0, 0.9, 0.055, 0.9, T.walnut); s.box(0, 0.755, 0, 0.86, 0.01, 0.86, T.pine); for (const e of [-1, 1]) for (const z of [-0.36, 0.36]) s.box(e * 0.36, 0, z, 0.07, 0.7, 0.07, T.walnut); dressed(s, 0.766, k); kit.block(s, [-0.38, 0.38], [-0.38, 0.38], 0, 0.76);
  for (const [i, dx, dz] of [[0, 0, 0.72], [1, 0.72, 0], [2, 0, -0.72], [3, -0.72, 0]] as const) chair(kit, floor, s.part([dx, 0, dz], Math.PI + (i * Math.PI) / 2), tone);
}
/** An upholstered bench with a rolled top, x across, z out from its back. */
export function bench(kit: Kit, floor: FloorId, s: Sculpt, len: number, tone: Rgb = T.oxblood, high = 1.1, seats = true, block = true): void {
  const h = len / 2; s.box(0, 0, 0.36, len, 0.12, 0.5, T.ink); s.box(0, 0.12, 0.36, len, 0.24, 0.58, shade(tone, 0.68)); s.box(0, 0.05, 0.64, len, 0.03, 0.02, T.chrome); const n = Math.max(1, Math.round(len / 0.6)), w = len / n;
  for (const x of spread([-h, h], n)) { s.box(x, 0.36, 0.38, w - 0.02, 0.115, 0.6, tone); s.box(x, 0.47, 0.12, w - 0.02, high - 0.47, 0.13, shade(tone, 0.94)); for (const y of [0.62, 0.82]) bead(s, x, y + 0.02, 0.19, 0.016, 0.016, shade(tone, 0.6)); } s.limb([[-h, high, 0.09, 0.075], [h, high, 0.09, 0.075]], 10, shade(tone, 1.1)); s.box(0, 0, 0.04, len, high, 0.06, T.walnut);
  if (block) { kit.block(s, [-h, h], [0, 0.66], 0, 0.47); kit.block(s, [-h, h], [0, 0.2], 0.4, high + 0.06); } if (seats) for (const x of spread([-h, h], Math.max(1, Math.round(len / 0.75)))) kit.seat(floor, s, x, 0.44, 0.48, "bench");
}
/** A steamer trunk to sit on, straps and all. */
export function trunk(kit: Kit, floor: FloorId, x: number, b: number, face: Face, k: number, seated = true): void {
  const s = kit.at(floor, x, b, face), tone = [T.leather, T.teal, T.oxblood, T.denim][k % 4]!; s.box(0, 0.04, 0, 0.95, 0.38, 0.52, tone); s.taper(0, 0.42, 0, [0.95, 0.52], [0.9, 0.44], 0.05, shade(tone, 1.12)); for (const e of [-0.28, 0.28]) { s.box(e, 0.03, 0, 0.06, 0.4, 0.54, T.pine); s.box(e, 0.42, 0, 0.06, 0.06, 0.5, T.pine); } for (const e of [-1, 1]) for (const z of [-0.25, 0.25]) s.box(e * 0.455, 0.04, z, 0.07, 0.38, 0.05, T.brass); s.box(0, 0.32, 0.265, 0.12, 0.1, 0.02, T.brass); for (const [i, dx] of [-0.12, 0.1].entries()) s.box(dx, 0.14 + i * 0.05, 0.263, 0.14, 0.09, 0.006, ([T.cream, T.red, T.hay] as const)[(k + i) % 3]!, 0.0); kit.block(s, [-0.48, 0.48], [-0.26, 0.26], 0, 0.47); if (seated) kit.seat(floor, s, 0, 0.02, 0.48, "bench");
}
/** A bale of hay with a blanket on it. */
export function hayBale(kit: Kit, floor: FloorId, x: number, b: number, face: Face, k: number, up = 0, seated = true): void {
  const s = kit.at(floor, x, b, face, up); s.box(0, 0, 0, 0.99, 0.43, 0.49, T.straw); for (const [len, turn, off] of [[1, 0, 0.25], [1, Math.PI, 0.25], [0.5, Math.PI / 2, 0.5], [0.5, -Math.PI / 2, 0.5]] as const) kit.card(s.part([0, 0, 0], turn), "hay", 0, 0, off, len, 0.44, WHITE, s.mesh, len < 1 ? [0.3, 0, 0.7, 1] : [0, 0, 1, 1]); kit.sheet(s, "hay", [[0.5, 0.44, -0.25], [-0.5, 0.44, -0.25], [-0.5, 0.44, 0.25], [0.5, 0.44, 0.25]], [0, 1, 0], WHITE, s.mesh); for (const i of range(26)) { const a = Math.sin(i * 12.9 + k) * 43758.5, r = a - Math.floor(a), e = Math.sin(i * 7.7 + k * 3); s.box(e * 0.47, 0.06 + r * 0.34, (i % 2 ? 1 : -1) * 0.255, 0.012, 0.09, 0.012, i % 3 ? T.straw : T.hay, 0); }
  if (seated) { kit.sheet(s, "quilt", [[0.32, 0.455, -0.24], [-0.32, 0.455, -0.24], [-0.32, 0.455, 0.262], [0.32, 0.455, 0.262]], [0, 1, 0], WHITE, s.mesh, [0, 0, 0.5, 0.5]); kit.sheet(s, "quilt", [[0.32, 0.16, 0.262], [-0.32, 0.16, 0.262], [-0.32, 0.455, 0.262], [0.32, 0.455, 0.262]], [0, 0, 1], WHITE, s.mesh, [0, 0.5, 0.5, 0.75]); kit.seat(floor, s, 0, 0.03, 0.46 + up, "bench"); } kit.block(s, [-0.5, 0.5], [-0.25, 0.25], 0, 0.45);
}
/** A shelf along a window with stools at it, for people who came to watch the street. */
export function windowCounter(kit: Kit, floor: FloorId, s: Sculpt, len: number, k: number, seat: Rgb = T.leather, seats = true): void {
  const h = len / 2; s.box(0, 1.0, 0.2, len, 0.06, 0.38, T.oak); s.box(0, 1.0, 0.395, len, 0.06, 0.02, T.brass); for (const e of [-h + 0.12, h - 0.12]) s.limb([[e, 1.0, 0.36, 0.02], [e, 0.66, 0.02, 0.02]], 5, T.iron); kit.block(s, [-h, h], [0, 0.4], 0.6, 1.06); if (!seats) return;
  for (const [i, x] of spread([-h, h], Math.max(1, Math.round(len / 0.8))).entries()) { stool(s, x, 0.72, 0.76, seat); kit.seat(floor, s, x, 0.72, 0.77, "chair", Math.PI); if ((i + k) % 2) drink(s, x + 0.12, 1.06, 0.2, i + k); }
}
/** A frame with a picture in it, on the wall behind the piece. */
export function framed(kit: Kit, s: Sculpt, art: ArtName, x: number, y: number, w: number, h: number, lit = false, frame: Rgb = T.walnut): void { s.box(x, y - 0.05, 0.02, w + 0.1, h + 0.1, 0.045, frame); kit.card(s, art, x, y, R.proud + 0.0425, w, h, lit ? WHITE : T.lamplit, lit ? kit.bright : s.mesh); }
/** Neon hung in a window, read from the room; its back is a black can with a transformer. */
export function windowNeon(kit: Kit, s: Sculpt, name: NeonName, x: number, y: number, w = 1.05): void { const h = w * 0.487; s.box(x, y - 0.02, 0.02, w + 0.05, h + 0.04, 0.05, T.ink); kit.card(s, name, x, y, R.proud + 0.045, w, h); for (const e of [-1, 1]) s.box(x + e * w * 0.36, y + h, 0.02, 0.006, 0.5, 0.006, T.ink); }
/** A television nobody can hear, on an arm. */
export function television(kit: Kit, s: Sculpt, y: number, art: ArtName, w = 1.15): void { const h = w * 0.56, t = s.part([0, y, 0.16]); s.box(0, y + h / 2, 0.06, 0.08, 0.08, 0.14, T.iron); t.box(0, 0, 0, w + 0.05, h + 0.05, 0.05, T.ink); kit.card(t, art, 0, 0.025, R.proud + 0.025, w, h); }
/** A string of bulbs that sags between two plan points. */
export function stringLights(kit: Kit, floor: FloorId, from: readonly [number, number, number], to: readonly [number, number, number], sag = 0.3, tones: readonly Rgb[] = [T.bulb], step = 0.45): void {
  const a = kit.at(floor, from[0], from[1], "front").at, b = kit.at(floor, to[0], to[1], "front").at, s = kit.at(floor, from[0], from[1], "front"), len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(3, Math.round(len / step)), out = kit.neon(s);
  const p = (t: number): V => s.local([a[0] + (b[0] - a[0]) * t, a[1] + from[2] + (to[2] - from[2]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]); for (const i of range(n)) { const q = p(i / n), r = p((i + 1) / n), m = p((i + 0.5) / n); s.limb([[...q, 0.006], [...r, 0.006]], 3, T.ink); bead(out, m[0], m[1] - 0.05, m[2], 0.034, 0.048, tones[i % tones.length]!); }
}
/** An enamel shade on a rod. */
export function shadeLamp(kit: Kit, s: Sculpt, x: number, y: number, z: number, ceiling: number, tone: Rgb, r = 0.24): void { s.box(x, y + 0.2, z, 0.014, ceiling - y - 0.2, 0.014, T.ink); s.lathe(x, y, z, [[r, 0], [r * 0.94, 0.05], [r * 0.4, 0.14], [r * 0.24, 0.22], [0, 0.23]], 16, tone); s.lathe(x, y - 0.008, z, [[r + 0.008, 0], [r + 0.008, 0.02]], 16, T.cream); bead(kit.neon(s), x, y - 0.01, z, 0.06, 0.08, T.bulb); }
/** A slow ceiling fan with a wagon wheel's sense of urgency: standing still. */
export function fan(kit: Kit, floor: FloorId, x: number, b: number, up: number, ceiling: number, turn = 0): void { const s = kit.at(floor, x, b, "front", up).part([0, 0, 0], turn); s.box(0, 0.1, 0, 0.03, ceiling - up - 0.1, 0.03, T.brass); s.lathe(0, -0.06, 0, [[0.07, 0], [0.12, 0.04], [0.12, 0.14], [0.05, 0.18]], 12, T.brass); for (const i of range(5)) { const q = s.part([0, 0, 0], (i / 5) * TAU); q.box(0, 0.02, 0.24, 0.05, 0.012, 0.3, T.brass); q.taper(0, 0.0, 0.72, [0.13, 0.72], [0.13, 0.72], 0.016, T.oak); } bead(kit.neon(s), 0, -0.1, 0, 0.09, 0.07, T.bulb); }
/** A wagon wheel of lamps on chains. */
export function wagonWheel(kit: Kit, floor: FloorId, x: number, b: number, up: number, ceiling: number, r: number): void {
  const s = kit.at(floor, x, b, "front", up), lit = kit.neon(s), n = 22, ring = (rad: number, t: number, tone: Rgb): void => s.limb(range(n + 1).map((i): [number, number, number, number] => [Math.sin((i / n) * TAU) * rad, 0, Math.cos((i / n) * TAU) * rad, t]), 5, tone); ring(r, 0.05, T.walnut); ring(r + 0.045, 0.02, T.iron); s.lathe(0, -0.09, 0, [[0.1, 0], [0.13, 0.05], [0.13, 0.13], [0.08, 0.18]], 12, T.walnut);
  for (const i of range(10)) { const a = (i / 10) * TAU, c = Math.sin(a), d = Math.cos(a); s.limb([[c * 0.1, 0, d * 0.1, 0.024], [c * r, 0, d * r, 0.024]], 4, T.oak); s.box(c * r, -0.2, d * r, 0.012, 0.2, 0.012, T.ink); s.lathe(c * r, -0.3, d * r, [[0.05, 0], [0.055, 0.03], [0.045, 0.1], [0.02, 0.13]], 7, T.frost); bead(lit, c * r, -0.26, d * r, 0.038, 0.05, T.bulb); } for (const i of range(4)) { const a = ((i + 0.5) / 4) * TAU; s.limb([[Math.sin(a) * r, 0, Math.cos(a) * r, 0.008], [0, Math.min(0.9, ceiling - up), 0, 0.008]], 3, T.iron); } if (ceiling - up > 0.9) s.box(0, 0.9, 0, 0.012, ceiling - up - 0.9, 0.012, T.iron);
}
export const along = ([a, b]: Span, step: number): number[] => spread([a, b], Math.max(1, Math.round((b - a) / step)));
