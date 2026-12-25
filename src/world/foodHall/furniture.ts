// Everything to sit on, lean on and walk round in the food hall: long tables, yellow metal stools, sofas, planters, the two long bars, tray stands,
// signs overhead, and the restrooms.
import { BAR_DEPTH, BARS, CEILING, HIGH_TABLES, LEVEL, LONG_TABLE, LONG_TABLES, LOUNGE, REST, STALLS, type Face, type FloorId } from "../../../shared/foodHallPlan";
import { bottle } from "../casaRosa/bar";
import { bar, bead, range, spread } from "../casaRosa/kit";
import { mixRgb, shade, type Rgb, type Sculpt } from "../sculptKit";
import { item } from "./food";
import { F, roll, T, WHITE, type Kit } from "./kit";

const FOODS = STALLS.map((s) => s.food), SEAT_TONES: readonly Rgb[] = [T.yellow, T.yellow, T.steel, T.teal];
/** A tray with lunch on it, and a cup. */
function tray(s: Sculpt, x: number, y: number, z: number, i: number): void {
  const p = s.part([x, y, z], roll(i) * 0.5 - 0.25); p.box(0, 0, 0, 0.4, 0.012, 0.28, [T.red, T.teal, T.mustard, T.navy][i % 4]!); for (const [e, f] of [[0, 0.135], [0, -0.135]] as const) p.box(e, 0.012, f, 0.4, 0.01, 0.01, T.night); p.box(-0.05, 0.013, 0, 0.24, 0.002, 0.2, T.paper); item(p.part([-0.05, 0.015, 0], roll(i, 2) * 3), FOODS[(i * 7) % FOODS.length]!);
  p.lathe(0.14, 0.012, 0.05, [[0.03, 0], [0.038, 0.11], [0, 0.112]], 9, i % 2 ? T.white : T.red); p.box(0.14, 0.02, -0.07, 0.07, 0.004, 0.1, T.white, 0.3);
}
/** The pressed steel stool from the terrace: four splayed legs, a square seat. */
export function stool(kit: Kit, floor: FloorId, s: Sculpt, x: number, z: number, h: number, tone: Rgb, turn: number, seat = true): void {
  const p = s.part([x, 0, z], turn); p.taper(0, h - 0.045, 0, [0.34, 0.34], [0.3, 0.3], 0.045, tone); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) p.limb([[a * 0.2, 0, b * 0.2, 0.017], [a * 0.13, h - 0.04, b * 0.13, 0.02]], 4, tone);
  if (h > 0.6) for (const e of [-1, 1]) { p.box(e * 0.175, h * 0.34, 0, 0.015, 0.03, 0.34, shade(tone, 0.8)); p.box(0, h * 0.34, e * 0.175, 0.34, 0.03, 0.015, shade(tone, 0.8)); } if (seat) kit.seat(floor, s, x, z, h, "chair", turn);
}

function longTables(kit: Kit): void {
  const { length: L, width: W, bench, gap } = LONG_TABLE;
  LONG_TABLES.forEach(([x, b], i) => {
    const s = kit.at(1, x, b, "back"), z = W / 2 + gap + bench / 2; s.box(0, 0.7, 0, L, 0.055, W, T.oak); for (const e of [-0.225, 0.225]) s.box(0, 0.756, e, L, 0.002, 0.01, T.walnut);
    for (const e of [-1, 1]) { s.box(e * (L / 2 - 0.3), 0, 0, 0.08, 0.7, W - 0.24, T.bronze); s.box(0, 0.42, e * z, L - 0.1, 0.045, bench, T.oak); for (const f of [-1, 1]) s.box(f * (L / 2 - 0.35), 0, e * z, 0.06, 0.42, bench - 0.08, T.bronze); for (const k of range(4)) kit.seat(1, s, -L / 2 + 0.35 + k * 0.57, e * z, 0.47, "bench", e > 0 ? Math.PI : 0); }
    s.box(0, 0.3, 0, L - 0.6, 0.06, 0.06, T.bronze);
    for (const k of range(4)) if (roll(i, k) > 0.3) tray(s, -0.85 + k * 0.57, 0.758, (k % 2 ? 1 : -1) * 0.22, i * 4 + k); s.lathe(0, 0.756, 0, [[0.06, 0], [0.07, 0.13]], 8, T.steel); for (const k of range(4)) s.limb([[0, 0.8, 0, 0.004], [Math.sin(k * 1.6) * 0.05, 1.0, Math.cos(k * 1.6) * 0.05, 0.005]], 4, T.steel); s.box(0.13, 0.756, 0.02, 0.1, 0.11, 0.07, T.white);
    kit.block(s, [-L / 2, L / 2], [-W / 2, W / 2], 0, 0.76); for (const e of [-1, 1]) kit.block(s, [-L / 2 + 0.05, L / 2 - 0.05], [e * z - bench / 2, e * z + bench / 2], 0, 0.46);
  });
}
function highTables(kit: Kit): void {
  HIGH_TABLES.forEach(([floor, x, b], i) => {
    const s = kit.at(floor, x, b, "back"); s.lathe(0, 0, 0, [[0.26, 0], [0.26, 0.025], [0.045, 0.05], [0.045, 1.0], [0.2, 1.03]], 12, T.iron); s.lathe(0, 1.03, 0, [[0.42, 0], [0.42, 0.045], [0, 0.046]], 20, i % 2 ? T.marble : T.oak);
    for (const k of range(4)) { const a = (k / 4) * Math.PI * 2 + 0.5 + i * 0.3; stool(kit, floor, s, Math.sin(a) * 0.68, Math.cos(a) * 0.68, 0.74, SEAT_TONES[(i + k) % 4]!, a + Math.PI); } tray(s, 0.02, 1.077, 0.1, i * 3 + 1); if (i % 2) s.lathe(-0.22, 1.077, -0.18, [[0.03, 0], [0.036, 0.14], [0, 0.142]], 9, T.mustard);
    kit.block(s, [-0.36, 0.36], [-0.36, 0.36], 0, 1.07);
  });
}
/** Stools along the rails upstairs, with a shelf to lean on and a view of everyone else's lunch. */
function rails(kit: Kit): void {
  for (const [b, face, seed] of [[34, "back", 1], [50, "front", 2]] as const) for (const i of range(10)) { const x = 11.6 + i * 3.6 + (seed - 1) * 0.8; if (x > 46) continue; const s = kit.at(2, x, b, face); s.box(0, 1.02, -0.2, 2.3, 0.04, 0.3, T.oak); for (const e of [-0.7, 0, 0.7]) stool(kit, 2, s, e, -0.62, 0.74, SEAT_TONES[(i + seed) % 4]!, 0); if (i % 2) tray(s, 0.3, 1.062, -0.2, i + seed * 20); }
}

/** A pot with something leafy in it. */
export function plant(kit: Kit, floor: FloorId, x: number, b: number, h: number, seed: number, block = true): void {
  const s = kit.at(floor, x, b, "back"); s.lathe(0, 0, 0, [[0.24, 0], [0.33, 0.5], [0.3, 0.52], [0, 0.48]], 14, [T.bronze, T.teal, T.cream][seed % 3]!); s.limb([[0, 0.45, 0, 0.035], [0.03, h * 0.6, 0.02, 0.025]], 5, T.walnut);
  for (const i of range(13)) { const a = i * 2.4 + seed, up = 0.62 + (i / 13) * (h - 0.7), out = 0.24 + roll(i, seed) * 0.26; s.limb([[0.02, up - 0.12, 0.01, 0.012], [Math.sin(a) * out * 0.6, up + 0.12, Math.cos(a) * out * 0.6, 0.055], [Math.sin(a) * out * 1.15, up - 0.02, Math.cos(a) * out * 1.15, 0.008]], 5, mixRgb(T.leaf, T.leafPale, roll(i, seed + 1)), 0.35); } if (block) kit.block(s, [-0.28, 0.28], [-0.28, 0.28], 0, 0.9);
}
/** Counters under the lane's windows, for eating alone and looking busy. */
function windowBar(kit: Kit): void {
  for (const b of [36.5, 41.5, 46.5]) { const s = kit.at(1, 0.3, b, "right"); s.box(0, 1.02, 0.3, 3.9, 0.05, 0.56, T.oak); for (const e of [-1.7, 0, 1.7]) s.box(e, 0, 0.3, 0.06, 1.02, 0.4, T.bronze); for (const k of range(5)) { const x = -1.5 + k * 0.75; stool(kit, 1, s, x, 0.86, 0.74, SEAT_TONES[k % 4]!, Math.PI); if (roll(k, b) > 0.45) tray(s, x, 1.072, 0.32, k + Math.round(b)); } kit.block(s, [-1.95, 1.95], [0, 0.58], 0, 1.07); }
}
function lounge(kit: Kit): void {
  LOUNGE.forEach((b, i) => {
    const s = kit.at(2, 0.35, b, "right"), tone = [T.teal, T.orange, T.navy, T.mustard, T.green][i % 5]!, L = 3; s.box(0, 0.08, 0.48, L, 0.2, 0.86, T.walnut); s.box(0, 0.28, 0.12, L, 0.6, 0.2, tone); for (const e of [-1, 1]) s.box(e * (L / 2 - 0.1), 0.28, 0.5, 0.2, 0.36, 0.86, tone); for (const x of [-0.93, 0, 0.93]) { s.box(x, 0.28, 0.56, 0.9, 0.16, 0.7, shade(tone, 1.1)); s.box(x, 0.46, 0.3, 0.8, 0.36, 0.16, shade(tone, 1.05)); kit.seat(2, s, x, 0.62, 0.46, "bench"); } s.box(-1.05, 0.5, 0.42, 0.36, 0.34, 0.12, T.yellow, 0.3);
    kit.block(s, [-L / 2, L / 2], [0, 0.94], 0, 0.5); s.lathe(0, 0, 1.62, [[0.22, 0], [0.22, 0.02], [0.04, 0.05], [0.04, 0.38]], 10, T.iron); s.lathe(0, 0.38, 1.62, [[0.46, 0], [0.46, 0.04], [0, 0.041]], 20, T.walnut); tray(s, 0, 0.422, 1.6, i + 60); kit.block(s, [-0.38, 0.38], [1.24, 2.0], 0, 0.42); s.box(0, 0.002, 1.3, 3.2, 0.012, 2.3, shade(tone, 0.6));
    plant(kit, 2, 0.8, b + 2.35, 1.9, i);
  });
}

function longBar(kit: Kit, spec: (typeof BARS)[number]): void {
  const s = kit.at(spec.floor, spec.x, spec.b, spec.face), lit = kit.neon(s), L = spec.length, h = L / 2, low = spec.floor === 1, glow: Rgb = low ? T.hot : [0.36, 0.58, 1], high = low ? 3.1 : 4.2, z = BAR_DEPTH;
  s.box(0, 0, 0.25, L, 0.94, 0.5, T.walnut); s.box(0, 0.94, 0.27, L, 0.05, 0.56, T.marble); lit.face([[-h, 1.0, 0.03], [h, 1.0, 0.03], [h, high - 0.5, 0.03], [-h, high - 0.5, 0.03]], [0, 1, -1], shade(glow, 0.55));
  const rows = low ? 3 : 5; for (const k of range(rows)) { const y = 1.28 + k * 0.4; s.box(0, y, 0.18, L, 0.028, 0.3, T.glass); lit.box(0, y - 0.02, 0.32, L, 0.018, 0.02, glow); const n = Math.floor(L / 0.24); for (const i of range(n)) if (roll(i, k + 5) > 0.1) bottle(s, -h + 0.12 + (i * L) / n, y + 0.028, 0.13 + (i % 3) * 0.05, i + k * 91); }
  for (const x of spread([-h, h], Math.round(L / 2) + 1).concat([-h, h])) bar(s, x, 0.94, 0.3, 0.09, high - 0.94, 0.1, T.bronze); s.box(0, high, 0.3, L + 0.1, 0.12, 0.6, T.bronze); const sw = low ? 7.2 : 8.6; s.box(0, high + 0.12, 0.3, sw + 0.2, sw * 0.17 + 0.12, 0.12, T.iron); kit.card(s, spec.id, 0, high + 0.18, 0.4, sw, sw * 0.17);
  // Counter: ribs, a brass rail, taps, glasses
  s.box(0, 0, z - 0.34, L, 1.04, 0.52, low ? T.walnut : T.navy); for (const x of spread([-h, h], Math.round(L / 0.28))) bar(s, x, 0.12, z - 0.07, 0.17, 0.88, 0.05, low ? T.oak : shade(T.navy, 1.5)); s.box(0, 1.04, z - 0.3, L + 0.08, 0.06, 0.7, T.marble); lit.box(0, 1.01, z + 0.02, L, 0.02, 0.02, glow); s.limb([[-h, 0.2, z + 0.12, 0.022], [h, 0.2, z + 0.12, 0.022]], 6, T.mustard); for (const e of [-1, 1]) { s.box(e * h, 0, z / 2, 0.12, 1.1, z, T.bronze); }
  for (const x of spread([-h + 2, h - 2], 3)) { s.box(x, 1.1, z - 0.4, 0.9, 0.34, 0.12, T.steel); for (const i of range(5)) { const px = x - 0.34 + i * 0.17; s.limb([[px, 1.36, z - 0.33, 0.012], [px, 1.36, z - 0.26, 0.012], [px, 1.29, z - 0.24, 0.01]], 5, T.mustard); bar(s, px, 1.4, z - 0.34, 0.035, 0.18, 0.03, [T.red, T.teal, T.yellow, T.green, T.orange][i]!); } }
  for (const i of range(Math.round(L / 1.1))) { const x = -h + 0.7 + i * 1.1; s.lathe(x, 1.1, z - 0.2, [[0.034, 0], [0.042, 0.15], [0.036, 0.15]], 9, i % 3 ? T.glass : T.mustard); if (i % 3 === 0) s.lathe(x, 1.24, z - 0.2, [[0.042, 0], [0.036, 0.02], [0, 0.024]], 9, T.white); }
  for (const x of spread([-h + 0.4, h - 0.4], Math.round(L / 0.85))) stool(kit, spec.floor, s, x, z + 0.42, 0.74, low ? T.yellow : T.orange, Math.PI);
  for (const x of spread([-h, h], Math.round(L / 2))) { s.box(x, 2.5, z - 0.2, 0.014, (low ? CEILING[1] : 5.6) - 2.5, 0.014, T.iron); s.ball(x, 2.36, z - 0.2, 0.15, 0.17, 0.15, low ? T.mustard : T.teal, 12); bead(lit, x, 2.17, z - 0.2, 0.05, 0.04, T.bulb); }
  kit.block(s, [-h - 0.06, h + 0.06], [0, z + 0.05], 0, 1.12); kit.block(s, [-h, h], [0, 0.5], 1, 3);
}

/** A board hung over an aisle, seen from both ends. */
function overheadSign(kit: Kit, floor: FloorId, x: number, b: number, face: Face, y: number, front: string, back: string, w = 2.7): void {
  const s = kit.at(floor, x, b, face), h = w * 0.177; s.box(0, y - 0.03, 0, w + 0.08, h + 0.06, 0.07, T.iron); kit.card(s, front, 0, y, 0.06, w, h); kit.card(s.part([0, 0, 0], Math.PI), back, 0, y, 0.06, w, h); for (const e of [-1, 1]) s.box(e * w * 0.4, y + h, 0, 0.02, CEILING[floor] - LEVEL[floor] - y - h - (floor === 2 ? 1.1 : 0), 0.02, T.iron);
}
function signs(kit: Kit): void {
  overheadSign(kit, 1, 13, 30.2, "left", 3.1, "toFifth", "toLane"); overheadSign(kit, 1, 43, 30.2, "left", 3.1, "toFifth", "toLane"); overheadSign(kit, 1, 41.6, 57.6, "left", 3.1, "toRest", "toLane", 2.4); overheadSign(kit, 3, 51.6, 30.8, "left", 3.2, "toFifth", "toLane");
  overheadSign(kit, 1, 17.6, 37, "right", 2.7, "stairs", "stairs", 1.9); overheadSign(kit, 1, 17.6, 47, "right", 2.7, "stairs", "stairs", 1.9); overheadSign(kit, 1, 48.8, 52.2, "front", 2.8, "toUp", "toUp", 2.1);
  const mural = kit.at(1, 7.96, 42, "left"); mural.box(0, 0.62, 0.03, 10.2, 3.86, 0.05, T.bronze); kit.card(mural, "greetings", 0, 0.7, 0.085, 9.98, 3.7, [0.86, 0.82, 0.76]); for (const e of [-3.6, -1.2, 1.2, 3.6]) { mural.limb([[e, 4.5, 0.02, 0.02], [e, 4.58, 0.5, 0.02]], 5, T.iron); mural.limb([[e - 0.3, 4.56, 0.52, 0.045], [e + 0.3, 4.56, 0.52, 0.045]], 7, T.iron); kit.neon(mural).box(e, 4.5, 0.52, 0.5, 0.02, 0.05, T.bulb); }
  for (const [i, b] of [38, 42, 46].entries()) { const s = kit.at(1, 7.9, b, "left"); s.box(0, 0.4, 0.3, 2.6, 0.08, 0.44, T.oak); for (const e of [-1, 1]) s.box(e, 0, 0.3, 0.08, 0.4, 0.4, T.bronze); for (const x of [-0.8, 0, 0.8]) kit.seat(1, s, x, 0.3, 0.48, "bench"); kit.block(s, [-1.3, 1.3], [0.06, 0.52], 0, 0.46); if (i < 2) plant(kit, 1, 7.5, b + 2, 1.7, i + 7); }
  const map = kit.at(1, 6.4, 34.6, "front"); map.box(0, 0, 0, 1.3, 2.2, 0.16, T.bronze); kit.card(map, "map", 0, 0.92, 0.105, 1.2, 1.12); kit.card(map.part([0, 0, 0], Math.PI), "hours", 0, 1.0, 0.105, 1.16, 0.83); kit.block(map, [-0.65, 0.65], [-0.1, 0.1], 0, 2.2);
  // Trays, condiments
  for (const [x, b, face] of [[12.6, 50.7, "back"], [38, 51.0, "back"], [27.6, 33.2, "front"]] as const) { const s = kit.at(1, x, b, face); s.box(0, 0, 0, 1.5, 1.15, 0.6, T.green); s.box(0, 1.15, 0, 1.56, 0.05, 0.66, T.oak); for (const e of [-0.36, 0.36]) s.box(e, 0.72, 0.305, 0.5, 0.26, 0.012, T.night); kit.card(s, "trays", 0, 0.1, 0.325, 1.06, 0.55); for (const k of range(9)) s.box(-0.3, 1.2 + k * 0.022, 0, 0.42, 0.014, 0.3, [T.red, T.teal, T.mustard][k % 3]!, roll(k) * 0.12); s.lathe(0.42, 1.2, 0, [[0.14, 0], [0.1, 0.05], [0.14, 0.12], [0, 0.13]], 10, T.white); kit.block(s, [-0.76, 0.76], [-0.32, 0.32], 0, 1.2); }
  const c = kit.at(1, 43.6, 53.4, "back"); c.box(0, 0, 0, 2.6, 0.95, 0.8, T.red); c.box(0, 0.95, 0, 2.7, 0.05, 0.9, T.marble); for (const e of [-1, 1]) { const p = c.part([0, 0, 0], e > 0 ? 0 : Math.PI); kit.card(p, "bone", 0, 0.4, 0.425, 2.5, 0.306); } for (const i of range(12)) for (const e of [-0.2, 0.2]) c.lathe(-1.1 + i * 0.2, 1.0, e, [[0.045, 0], [0.045, 0.17], [0.014, 0.23], [0.01, 0.27]], 7, [T.red, T.yellow, T.lettuce, T.toast, T.orange][(i + (e > 0 ? 2 : 0)) % 5]!); kit.block(c, [-1.35, 1.35], [-0.45, 0.45], 0, 1.05);
  // The elevator that is also waiting
  for (const f of [1, 2] as const) { const s = kit.at(f, 1.6, 64, "front"); s.box(0, 0, 0.04, 1.7, 2.4, 0.08, T.bronze); for (const e of [-0.36, 0.36]) s.box(e, 0.02, 0.07, 0.7, 2.24, 0.06, T.steel); kit.card(s, "elevator", 0, 1.05, 0.125, 0.6, 0.72); s.box(1.05, 1.05, 0.04, 0.1, 0.2, 0.05, T.steel); kit.neon(s).box(1.05, 1.12, 0.07, 0.03, 0.03, 0.02, T.hot); }
  // Posters on the columns and along the passage
  for (const [i, x] of [17.4, 24.8, 32.2, 39.6].entries()) { for (const [b, face] of [[33.45, "front"], [50.55, "back"]] as const) { const s = kit.at(1, x, b, face); s.box(0, 1.2, 0.005, 0.46, 0.66, 0.015, T.iron); kit.card(s, `poster${(i + (face === "back" ? 3 : 0)) % 6}`, 0, 1.22, 0.035, 0.43, 0.62); } }
  for (const [i, x] of [56, 61, 66, 71].entries()) { const s = kit.at(3, x, 27.8, "back"); s.box(0, 0.95, 0.03, 1.36, 1.92, 0.04, T.bronze); kit.card(s, `poster${(i * 2 + 1) % 6}`, 0, 1.0, 0.075, 1.26, 1.8); s.box(0, 2.95, 0.12, 1.2, 0.05, 0.12, T.iron); }
  for (const x of [58.5, 63.5, 68.5]) { const s = kit.at(3, x, 27.8, "back"); s.box(0, 0.42, 0.32, 1.9, 0.08, 0.42, T.oak); for (const e of [-0.75, 0.75]) s.box(e, 0, 0.32, 0.08, 0.42, 0.38, T.bronze); for (const e of [-0.5, 0.5]) kit.seat(3, s, e, 0.32, 0.5, "bench"); kit.block(s, [-0.95, 0.95], [0.1, 0.54], 0, 0.5); } for (const [i, x] of [51.6, 73.4, 76.2].entries()) plant(kit, 3, x, 28.4, 1.9, i); plant(kit, 3, 76.2, 33.2, 1.9, 5);
}

function restrooms(kit: Kit): void {
  REST.rooms.forEach((r, i) => {
    const out = kit.at(1, r.door, 64, "front"); kit.card(out, r.id, 0, 2.38, 0.05, 1.44, 0.4); const [x0, x1] = r.x, tone = i ? T.pink : T.teal, side = i ? x1 : x0, dir = i ? -1 : 1;
    for (const k of range(3)) { const s = kit.at(1, side + dir * (0.6 + k * 1.05), r.b[1], "front"); s.box(-0.5, 0.15, 0.75, 0.04, 1.9, 1.5, tone); s.box(0.5, 0.15, 0.75, 0.04, 1.9, 1.5, tone); s.box(0.06, 0.15, 1.5, 0.8, 1.85, 0.04, shade(tone, 1.1)); s.lathe(0, 0, 0.45, [[0.13, 0], [0.12, 0.2], [0.2, 0.38], [0.2, 0.41], [0.12, 0.41]], 12, T.white); s.box(0, 0.38, 0.14, 0.4, 0.42, 0.2, T.white); kit.block(s, [-0.52, 0.52], [0, 1.52], 0, 2.05); }
    const wash = kit.at(1, i ? x0 : x1, 67.1, i ? "right" : "left"); wash.box(0, 0.74, 0.27, 2.6, 0.1, 0.54, T.marble); kit.neon(wash).box(0, 2.2, 0.06, 2.6, 0.06, 0.06, T.tube); wash.box(0, 1.15, 0.02, 2.5, 0.98, 0.02, [0.74, 0.82, 0.86]); for (const x of [-0.8, 0, 0.8]) { wash.lathe(x, 0.8, 0.28, [[0.1, 0], [0.18, 0.09], [0.15, 0.09], [0.06, 0.02]], 12, T.white); wash.limb([[x, 0.84, 0.06, 0.015], [x, 1.04, 0.08, 0.015], [x, 1.02, 0.2, 0.012]], 5, T.mustard); } kit.block(wash, [-1.3, 1.3], [0, 0.55], 0, 0.86);
  });
}

export function furnish(kit: Kit): void {
  longTables(kit); highTables(kit); rails(kit); windowBar(kit); lounge(kit); for (const b of BARS) longBar(kit, b); signs(kit); restrooms(kit);
  for (const [i, [f, x, b]] of ([[1, 0.9, 26.6], [1, 0.9, 33.4], [1, 0.9, 49.6], [1, 0.9, 54.4], [1, 49.4, 26.6], [1, 46.6, 34.9], [1, 46.6, 49.2], [2, 29.4, 24.2], [2, 46.6, 26], [2, 49.3, 24], [2, 49.3, 30], [2, 12.9, 52.4], [2, 45.8, 62.8]] as const).entries()) plant(kit, f, x, b, 2 + (i % 3) * 0.3, i + 11);
  kit.tiled(kit.at(1, 49.98, 57.2, "left"), "subway", [-4.4, 4.4], [0, 1.2], 0.02, F.repeat.subway, WHITE);
}
