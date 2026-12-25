// What fills the rooms of Casa Rosa more than once: tufted booths, tile topped tables, barrels, heart back chairs, chandeliers, string lights, cut
// paper banners and potted cactus.
import type { FloorId, Span } from "../../../shared/casaRosaPlan";
import { shade, type Rgb, type Sculpt } from "../sculptKit";
import type { V } from "../buildingGeometry";
import { channels, margarita, stool } from "./bar";
import { bar, bead, range, spread, T, WHITE, type Face, type Kit } from "./kit";
import { papel } from "./print";

/** A sofa along a wall with a high ribbed back. x across the seat, z out from the wall. */
export function banquette(kit: Kit, floor: FloorId, s: Sculpt, len: number, tone: Rgb = T.hot, high = 1.2, seats = true, block = true): void {
  const h = len / 2;
  s.box(0, 0, 0.36, len, 0.1, 0.5, T.plum); s.box(0, 0.1, 0.36, len, 0.26, 0.58, shade(tone, 0.72)); s.box(0, 0.36, 0.38, len, 0.11, 0.62, tone);
  for (const x of spread([-h, h], Math.max(1, Math.round(len / 0.62)))) s.box(x, 0.468, 0.38, 0.57, 0.02, 0.56, shade(tone, 1.08));
  s.box(0, 0.36, 0.05, len, high - 0.36, 0.1, shade(tone, 0.7)); channels(s, -h, h, 0.46, high - 0.46, 0.1, tone);
  const caps = Math.max(1, Math.round(len / 0.55)), w = len / caps; // a scalloped crest
  for (const i of range(caps)) { const x = -h + (i + 0.5) * w, ring = (z: number): V[] => range(9).map((k) => [x - (Math.cos((k / 8) * Math.PI) * w) / 2, high + Math.sin((k / 8) * Math.PI) * 0.16, z]); s.prism(ring(0), ring(0.14), tone); bead(s, x, high + 0.06, 0.15, 0.03, 0.03, T.gold); }
  if (block) kit.block(s, [-h, h], [0, 0.66], 0, 0.47); if (block) kit.block(s, [-h, h], [0, 0.14], 0.4, high + 0.1);
  if (seats) for (const x of spread([-h, h], Math.max(1, Math.round(len / 0.75)))) kit.seat(floor, s, x, 0.42, 0.48, "bench");
}

/** A table with a painted tile top. */
export function tileTable(kit: Kit, s: Sculpt, w: number, d: number, h = 0.76, dressed = 0): void {
  s.box(0, h - 0.06, 0, w, 0.055, d, T.gold); kit.sheet(s, "talavera", [[w / 2 - 0.03, h + 0.002, -d / 2 + 0.03], [-w / 2 + 0.03, h + 0.002, -d / 2 + 0.03], [-w / 2 + 0.03, h + 0.002, d / 2 - 0.03], [w / 2 - 0.03, h + 0.002, d / 2 - 0.03]], [0, 1, 0], WHITE, s.mesh, [0, 0, Math.min(1, w / 1.2), Math.min(1, d / 1.2)]);
  s.lathe(0, 0, 0, [[0.27, 0], [0.27, 0.02], [0.05, 0.06], [0.04, h - 0.12], [0.16, h - 0.06]], 10, T.iron);
  if (dressed) dress(kit, s, h, dressed);
  kit.block(s, [-w / 2 + 0.05, w / 2 - 0.05], [-d / 2 + 0.05, d / 2 - 0.05], 0, h);
}
/** Dinner: chips, salsa, a drink, and a candle in a jar. */
function dress(kit: Kit, s: Sculpt, h: number, k: number): void {
  const lit = kit.neon(s);
  s.lathe(0.12, h, 0.08, [[0.08, 0], [0.14, 0.06], [0.13, 0.06], [0.07, 0.015]], 9, T.rose); for (const i of range(7)) s.box(0.12 + Math.sin(i * 2.4) * 0.05, h + 0.03 + (i % 3) * 0.012, 0.08 + Math.cos(i * 2.4) * 0.05, 0.07, 0.008, 0.06, T.chip, i);
  s.lathe(-0.08, h, 0.12, [[0.05, 0], [0.06, 0.035], [0, 0.03]], 8, T.salsa); s.lathe(0, h, -0.12, [[0.035, 0], [0.04, 0.09], [0.034, 0.09]], 8, T.frost); bead(lit, 0, h + 0.06, -0.12, 0.022, 0.04, T.bulb);
  if (k > 1) margarita(s, lit, -0.24, h, -0.08, k); if (k > 2) margarita(s, lit, 0.26, h, -0.14, k + 1);
}

/** A bent iron chair with a heart for a back. */
export function chair(kit: Kit, floor: FloorId, s: Sculpt, tone: Rgb = T.rose): void {
  s.box(0, 0.42, 0, 0.4, 0.06, 0.4, tone); for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]] as const) bar(s, x, 0, z, 0.025, 0.42, 0.025, T.gold);
  const heart = range(15).map((i): [number, number, number, number] => { const a = (i / 14) * Math.PI * 2; return [0.0125 * 16 * Math.sin(a) ** 3, 0.74 + 0.0125 * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)), -0.2, 0.012]; });
  s.limb(heart, 4, T.gold); for (const x of [-0.17, 0.17]) s.box(x, 0.42, -0.19, 0.022, 0.36, 0.022, T.gold);
  kit.seat(floor, s, 0, 0, 0.48);
}

/** A table for four with its chairs. */
export function fourTop(kit: Kit, floor: FloorId, x: number, b: number, k: number, tone: Rgb = T.rose): void {
  const s = kit.at(floor, x, b, "front"); tileTable(kit, s, 0.85, 0.85, 0.76, 1 + (k % 3));
  for (const [i, dx, dz] of [[0, 0, 0.7], [1, 0.7, 0], [2, 0, -0.7], [3, -0.7, 0]] as const) chair(kit, floor, s.part([dx, 0, dz], Math.PI + (i * Math.PI) / 2), tone);
}

/** A tall black bar chair on four legs with a curved back, facing +z. */
export function backStool(s: Sculpt): void {
  for (const x of [-1, 1]) for (const z of [-1, 1]) s.limb([[x * 0.21, 0, z * 0.2, 0.013], [x * 0.16, 0.7, z * 0.15, 0.013]], 5, T.ink);
  s.limb([[-0.19, 0.28, 0.18, 0.011], [0.19, 0.28, 0.18, 0.011], [0.19, 0.28, -0.18, 0.011], [-0.19, 0.28, -0.18, 0.011], [-0.19, 0.28, 0.18, 0.011]], 5, T.frost);
  s.taper(0, 0.69, 0, [0.36, 0.34], [0.42, 0.4], 0.07, T.ink); for (const x of [-0.17, 0, 0.17]) s.box(x, 0.76, -0.18 - (x ? 0 : 0.03), x ? 0.03 : 0.16, 0.36, 0.025, T.ink); s.limb([[-0.19, 1.12, -0.17, 0.028], [0, 1.13, -0.215, 0.03], [0.19, 1.12, -0.17, 0.028]], 6, T.ink);
}

/** An oil drum with a plank top, and stools round it. */
export function barrel(kit: Kit, floor: FloorId, x: number, b: number, k: number, stools = 3, plain = false): void { // plain: a black drum and black stools with backs, as on the street floor
  const s = kit.at(floor, x, b, "front"), lit = kit.neon(s), tone = plain ? T.ink : [T.hot, T.teal, T.plum, T.gold][k % 4]!;
  s.lathe(0, 0, 0, [[0.29, 0], [0.3, 0.02], [0.3, 0.3], [0.315, 0.32], [0.3, 0.34], [0.3, 0.62], [0.315, 0.64], [0.3, 0.66], [0.3, 0.98]], 16, tone); s.lathe(0, 0.98, 0, [[0.38, 0], [0.38, 0.05], [0, 0.052]], 18, T.wood);
  s.ball(0, 0.5, 0.29, 0.13, 0.13, 0.03, T.cream, 10); s.ball(0, 0.5, 0.31, 0.08, 0.08, 0.025, T.rose, 8);
  for (const i of range(stools)) { const a = (i / stools) * Math.PI * 2 + k, px = Math.sin(a) * 0.72, pz = Math.cos(a) * 0.72; if (plain) backStool(s.part([px, 0, pz], a + Math.PI)); else stool(s, px, pz, 0.76, i % 2 ? T.hot : T.ink); kit.seat(floor, s, px, pz, 0.77, "chair", a + Math.PI); }
  margarita(s, lit, 0.14, 1.03, 0.1, k); if (k % 2) margarita(s, lit, -0.16, 1.03, -0.06, k + 2);
  kit.block(s, [-0.3, 0.3], [-0.3, 0.3], 0, 1.03);
}

/** Two benches face to face across a table, their backs shared with the next booth along. */
export function boothRow(kit: Kit, floor: FloorId, x: number, from: number, face: Face, n: number, pitch: number, tone: Rgb = T.hot, sign: 1 | -1 = 1): void {
  for (const i of range(n)) {
    const b = from + (i + 0.5) * pitch, s = kit.at(floor, x, b, face), w = 1.25, table = s.part([0, 0, w / 2 + 0.02]);
    for (const e of [-1, 1]) banquette(kit, floor, s.part([(e * pitch) / 2 - e * 0.05, 0, w / 2 + 0.02], (-e * Math.PI) / 2), w, tone, 1.25);
    s.box(0, 0.74, w / 2, 0.62, 0.05, w - 0.1, T.gold); kit.sheet(table, "talavera", [[0.29, 0.793, -w / 2 + 0.08], [-0.29, 0.793, -w / 2 + 0.08], [-0.29, 0.793, w / 2 - 0.08], [0.29, 0.793, w / 2 - 0.08]], [0, 1, 0], WHITE, s.mesh, [0, 0, 0.5, 1]);
    s.lathe(0, 0, w / 2, [[0.22, 0], [0.22, 0.02], [0.045, 0.06], [0.04, 0.74]], 10, T.iron); dress(kit, table.part([0, 0.03, 0.1]), 0.765, 1 + ((i * sign + 9) % 3)); kit.block(s, [-0.28, 0.28], [0.05, w - 0.1], 0, 0.78);
  }
}

/** A wagon wheel of bulbs with glass drops. */
export function wagonWheel(kit: Kit, floor: FloorId, x: number, b: number, up: number, ceiling: number, r: number, tone: Rgb = T.rose): void {
  const s = kit.at(floor, x, b, "front", up), lit = kit.neon(s), ring = (rad: number, y: number, t: number): void => s.limb(range(19).map((i): [number, number, number, number] => [Math.sin((i / 18) * Math.PI * 2) * rad, y, Math.cos((i / 18) * Math.PI * 2) * rad, t]), 5, tone);
  ring(r, 0, 0.045); ring(r * 0.52, 0.22, 0.03); s.lathe(0, -0.09, 0, [[0, 0], [0.12, 0.05], [0.12, 0.17], [0.05, 0.36], [0, 0.4]], 12, T.gold); s.box(0, 0.3, 0, 0.02, ceiling - up - 0.3, 0.02, T.gold);
  const n = Math.max(8, Math.round(r * 12)); for (const i of range(8)) { const a = (i / 8) * Math.PI * 2; s.limb([[Math.sin(a) * 0.1, 0, Math.cos(a) * 0.1, 0.022], [Math.sin(a) * r, 0, Math.cos(a) * r, 0.022]], 4, tone); s.limb([[Math.sin(a) * r, 0, Math.cos(a) * r, 0.008], [0, 0.75, 0, 0.008]], 3, T.gold); }
  for (const i of range(n)) { const a = (i / n) * Math.PI * 2, px = Math.sin(a) * r, pz = Math.cos(a) * r; bar(s, px, 0.03, pz, 0.04, 0.09, 0.04, T.cream); bead(lit, px, 0.165, pz, 0.026, 0.05, T.bulb); for (const q of range(2)) { const rr = r - q * r * 0.2; bead(s, Math.sin(a) * rr, -0.12 - q * 0.05, Math.cos(a) * rr, 0.02, 0.05, q % 2 ? T.frost : T.crystal); } }
}

/** A string of bulbs that sags between two plan points. */
export function stringLights(kit: Kit, floor: FloorId, from: readonly [number, number, number], to: readonly [number, number, number], sag = 0.3, tones: readonly Rgb[] = [T.bulb]): void {
  const a = kit.at(floor, from[0], from[1], "front").at, b = kit.at(floor, to[0], to[1], "front").at, s = kit.at(floor, from[0], from[1], "front"), root = { x: a[0], z: a[2] }, len = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(3, Math.round(len / 0.42)), out = kit.neon(s);
  const p = (t: number): V => s.local([root.x + (b[0] - a[0]) * t, a[1] + from[2] + (to[2] - from[2]) * t - sag * 4 * t * (1 - t), root.z + (b[2] - a[2]) * t]);
  for (const i of range(n)) { const q = p(i / n), r = p((i + 1) / n), m = p((i + 0.5) / n); s.limb([[...q, 0.006], [...r, 0.006]], 3, T.ink); bead(out, m[0], m[1] - 0.05, m[2], 0.032, 0.045, tones[i % tones.length]!); }
}

/** Papel picado: a line of cut paper flags across a room, from one plan point to another. */
export function papelLine(kit: Kit, floor: FloorId, from: readonly [number, number], to: readonly [number, number], up: number, k: number, size = 0.46, sag = 0.22): void {
  const len = Math.hypot(to[0] - from[0], to[1] - from[1]), n = Math.max(2, Math.round(len / (size + 0.05))), across = Math.abs(to[0] - from[0]) > Math.abs(to[1] - from[1]);
  for (const i of range(n)) { const t = (i + 0.5) / n, s = kit.at(floor, from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, across ? "front" : "right", up - sag * 4 * t * (1 - t)); kit.banner(s, papel(i + k), 0, -size * 1.28, 0, size, size * 1.28, T.paper); s.box(0, 0, 0, len / n + 0.02, 0.01, 0.01, T.cream); }
}

/** A cactus in a painted pot. kind 0 barrel, 1 paddles, 2 column, 3 agave. */
export function potted(kit: Kit, floor: FloorId, x: number, b: number, k: number, size = 1): void {
  const s = kit.at(floor, x, b, "front").part([0, 0, 0], k, size), pot = [T.rose, T.teal, T.gold, T.hot][k % 4]!;
  s.lathe(0, 0, 0, [[0.17, 0], [0.24, 0.3], [0.27, 0.31], [0.27, 0.37], [0.22, 0.37], [0, 0.34]], 14, pot); s.lathe(0, 0.12, 0, [[0.205, 0], [0.222, 0.08]], 14, T.cream);
  if (k % 4 === 0) { s.lathe(0, 0.35, 0, [[0.14, 0], [0.24, 0.13], [0.22, 0.28], [0.1, 0.38], [0, 0.4]], 18, T.cactus, 0.86); s.ball(0, 0.78, 0, 0.06, 0.05, 0.06, T.hot, 7); }
  else if (k % 4 === 1) for (const [px, py, pz, r] of [[0, 0.56, 0, 0.17], [0.15, 0.8, 0.02, 0.13], [-0.14, 0.82, 0, 0.14], [0.04, 0.98, 0.01, 0.12], [-0.22, 1.05, 0, 0.09]] as const) { s.ball(px, py, pz, r, r * 1.3, 0.045, T.cactus, 10); s.ball(px, py + r * 1.32, pz, 0.026, 0.03, 0.026, T.hot, 5); }
  else if (k % 4 === 2) for (const [px, pz, h] of [[0, 0, 1.15], [0.12, 0.06, 0.8], [-0.1, 0.08, 0.6]] as const) s.lathe(px, 0.34, pz, [[0.06, 0], [0.075, h * 0.3], [0.07, h * 0.9], [0.03, h], [0, h + 0.01]], 12, T.cactus, 0.84);
  else for (const i of range(16)) { const a = i * 2.4, out = 0.16 + (i % 4) * 0.1, h = 0.72 - (i % 4) * 0.13; s.limb([[0, 0.34, 0, 0.05], [Math.sin(a) * out * 0.6, 0.34 + h * 0.6, Math.cos(a) * out * 0.6, 0.045], [Math.sin(a) * out * 1.4, 0.34 + h, Math.cos(a) * out * 1.4, 0.004]], 4, i % 2 ? T.agave : T.cactus); }
  kit.block(s, [-0.2, 0.2], [-0.2, 0.2], 0, 0.7);
}

/** One open rose on a stem side, facing +z. */
export function bloom(s: Sculpt, x: number, y: number, z: number, r: number, tone: Rgb): void {
  for (const [k, n] of [[1, 5], [0.62, 4]] as const) for (const i of range(n)) { const a = (i / n) * Math.PI * 2 + k * 3, b = a + (Math.PI * 2) / n + 0.25, m = (a + b) / 2, rr = r * k, zz = z + (1 - k) * r * 0.9; s.face([[x, y, zz + 0.01], [x + Math.cos(a) * rr * 0.86, y + Math.sin(a) * rr * 0.86, zz + r * 0.22], [x + Math.cos(m) * rr * 1.08, y + Math.sin(m) * rr * 1.08, zz + r * 0.3], [x + Math.cos(b) * rr * 0.86, y + Math.sin(b) * rr * 0.86, zz + r * 0.22]], [x, y, zz - 1], shade(tone, 0.78 + 0.1 * (i % 3) + (1 - k) * 0.3)); }
  bead(s, x, y, z + r * 0.5, r * 0.2, r * 0.2, shade(tone, 0.78));
}
/** A frame with a picture in it, on the wall behind the piece. */
export function framed(kit: Kit, s: Sculpt, art: Parameters<Kit["card"]>[1], x: number, y: number, w: number, h: number, lit = false, frame: Rgb = T.gold): void {
  s.box(x, y - 0.05, 0.02, w + 0.1, h + 0.1, 0.045, frame); kit.card(s, art, x, y, 0.047, w, h, lit ? WHITE : T.lamplit, lit ? kit.bright : s.mesh);
}
export const along = ([a, b]: Span, step: number): number[] => spread([a, b], Math.max(1, Math.round((b - a) / step)));
