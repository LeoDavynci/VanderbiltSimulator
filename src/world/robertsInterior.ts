// The inside of Robert's: a stage in the front window, a long bar with a griddle at the end of it, and three hundred and some boots watching from
// the other wall. A balcony looks down on the dance floor. The plan is shared/robertsPlan.ts, the parts are in src/world/bars.
import { LOTS } from "../../shared/broadway/lots";
import type { Face, FloorId } from "../../shared/barPlan";
import { ROBERTS, ROBERTS_LOT, ROBERTS_WELL } from "../../shared/robertsPlan";
import { CONFIG } from "../core/config";
import { booths, drinkRail, fairy, fan, hang, hash, highTable, honkyStage, neonBoard, pendant, saloonBar, stool, type BarLook } from "./bars/fittings";
import { barBuild } from "./bars/house";
import { ROBERTS_SHEET } from "./bars/robertsArt";
import { barKit, C, type Look } from "./bars/shell";
import type { V } from "./buildingGeometry";
import { bead, range, spread, WHITE, type Kit } from "./casaRosa/kit";
import { cowboyBoot, cowboyHat, guitar, jukebox, restroom, sinks } from "./casaRosa/showpieces";
import { buildStreet } from "./casaRosa/streetView";
import type { PlanInteriorBuild } from "./planInterior";
import { shade, type Rgb, type Sculpt } from "./sculptKit";

const B = CONFIG.barInteriors, lot = LOTS.find((l) => l.id === ROBERTS_LOT)!;
export const ROBERTS_DOORS: readonly string[] = [...new Set(lot.doors.map((d) => d.name ?? lot.name))];

const PINE = { art: "wall", size: 2.4, tint: [0.92, 0.78, 0.7] as Rgb }, LOOK: Look = {
  trim: C.oxblood, door: C.red, tread: C.oak, rail: C.oak, post: C.walnut, skirt: { art: "wall", size: 2.4, tint: [0.86, 0.72, 0.62] }, joist: { tone: [0.2, 0.12, 0.08], every: 1.1 },
  papers: {
    brick: { art: "brick", size: 2.6, tint: [0.98, 0.9, 0.86], dado: PINE }, planks: { art: "wall", size: 2.4, tint: WHITE, dado: { ...PINE, tint: [0.78, 0.5, 0.42] } }, photos: { art: "photos", size: 2.2, tint: [0.98, 0.94, 0.9], dado: PINE }, tile: { size: 1, tint: [0.9, 0.84, 0.72], dado: { art: "checks", size: 0.9, tint: WHITE } },
    boards: { art: "boards", size: 2.6, tint: WHITE }, checks: { art: "checks", size: 1.3, tint: WHITE }, under: { art: "under", size: 2.6, tint: [0.9, 0.84, 0.8] }, tin: { art: "tin", size: 1.2, tint: [0.92, 0.84, 0.72] },
  },
};
const BULBS: readonly Rgb[] = [C.red, C.bulb, C.green, C.bulb], LAMPS: readonly Rgb[] = [C.amber, [1, 0.3, 0.2], C.amber, C.blue];
const BAR: Omit<BarLook, "sign" | "signSize"> = { wood: C.oak, panel: C.oxblood, top: C.walnut, seat: [C.red, C.ink], glow: [1, 0.62, 0.28], bulbs: BULBS };
const LEATHER: readonly Rgb[] = [C.tan, C.oak, C.ink, C.oxblood, C.cream, C.red, C.teal, C.sand, C.walnut, C.denim, C.mustard, C.green], TRIM: readonly Rgb[] = [C.cream, C.ink, C.mustard, C.red, C.tan];

/** Boots in pairs on shelves, toes out, no two pairs alike if you do not look too long. x runs along the wall. */
function bootShelves(s: Sculpt, L: number, rows: readonly number[], seed: number): void {
  const n = Math.floor(L / 0.33);
  for (const [k, y] of rows.entries()) {
    s.box(0, y - 0.035, 0.17, L, 0.035, 0.34, C.oak); s.box(0, y - 0.05, 0.335, L, 0.055, 0.02, C.walnut); for (const x of spread([-L / 2, L / 2], Math.round(L / 1.6))) s.box(x, y - 0.2, 0.12, 0.04, 0.17, 0.2, C.walnut);
    for (const i of range(n)) {
      const h = hash(seed + i * 13 + k * 57); if (h > 0.94) continue; // sold, or out dancing
      const x = -L / 2 + 0.16 + i * (L / n), tone = LEATHER[Math.floor(h * 997) % LEATHER.length]!, trim = TRIM[Math.floor(h * 641) % TRIM.length]!, size = 0.92 + hash(i + k * 9 + seed) * 0.14;
      if (h > 0.9) cowboyHat(s.part([x, y, 0.19], h * 9), tone, trim); else for (const e of [-0.072, 0.072]) cowboyBoot(s.part([x + e, y + 0.012, 0.17], (h - 0.45) * 0.5 + e * 1.2, size), tone, trim);
    }
  }
}
/** The flat top at the end of the bar, with a hood, onions and the reason people come. */
function griddle(kit: Kit, s: Sculpt, x: number): void {
  const w = 2.1, lit = kit.neon(s); s.box(x, 0.94, 0.3, w, 0.2, 0.56, C.steel); s.box(x, 1.14, 0.3, w - 0.08, 0.02, 0.5, [0.15, 0.13, 0.12]); s.box(x, 1.14, 0.03, w, 0.36, 0.04, C.steel); for (const i of range(5)) s.lathe(x - w / 2 + 0.25 + i * 0.4, 1.03, 0.585, [[0.028, 0], [0.028, 0.012], [0, 0.014]], 8, C.ink); s.box(x, 0.985, 0.6, w, 0.02, 0.03, C.chrome);
  for (const [i, [px, pz]] of ([[-0.8, 0.2], [-0.52, 0.38], [-0.5, 0.14], [-0.22, 0.3], [0.06, 0.16], [0.1, 0.42]] as const).entries()) { s.lathe(x + px, 1.16, pz, [[0.085, 0], [0.088, 0.01], [0.07, 0.016], [0, i % 2 ? 0.012 : 0.03]], 12, i % 3 ? C.bologna : shade(C.bologna, 0.8)); if (i % 2) s.box(x + px, 1.177, pz, 0.12, 0.007, 0.12, C.cheese, i); }
  for (const [px, pz] of [[0.42, 0.2], [0.44, 0.4], [0.68, 0.28]] as const) { s.stack([[1.16, 0.09, 0.08, x + px, pz], [1.19, 0.095, 0.085, x + px, pz], [1.21, 0.07, 0.065, x + px, pz]], 10, C.bread); } for (const i of range(14)) s.box(x + 0.82 + hash(i) * 0.16, 1.162, 0.12 + hash(i + 40) * 0.36, 0.05, 0.008, 0.012, C.cream, i);
  s.limb([[x + 0.24, 1.18, 0.5, 0.008], [x + 0.3, 1.24, 0.72, 0.012]], 5, C.chrome); s.box(x + 0.22, 1.165, 0.42, 0.09, 0.006, 0.1, C.chrome);
  s.prism([[x - w / 2 - 0.04, 1.86, 0.02], [x + w / 2 + 0.04, 1.86, 0.02], [x + w / 2 + 0.04, 1.86, 0.74], [x - w / 2 - 0.04, 1.86, 0.74]], [[x - w / 2 + 0.3, 2.44, 0.02], [x + w / 2 - 0.3, 2.44, 0.02], [x + w / 2 - 0.3, 2.44, 0.42], [x - w / 2 + 0.3, 2.44, 0.42]], C.steel); s.box(x, 1.78, 0.38, w + 0.08, 0.09, 0.74, shade(C.steel, 0.84)); lit.box(x, 1.775, 0.38, w - 0.3, 0.01, 0.3, C.bulb);
  for (const i of range(4)) { const q = s.part([x - 0.6 + i * 0.16, 1.7, 0.76]); q.box(0, -0.2, 0, 0.012, 0.28, 0.008, C.chrome); q.box(0, -0.32, 0, 0.07, 0.12, 0.01, i % 2 ? C.chrome : C.iron); }
}
/** Chrome legs, a red top, and somebody's shuffleboard argument still on it. */
function shuffleboard(kit: Kit, floor: FloorId, x: number, b: number, L: number): void {
  const s = kit.at(floor, x, b, "right"); s.box(0, 0.62, 0, L, 0.2, 0.72, C.walnut); s.box(0, 0.8, 0, L - 0.16, 0.025, 0.5, [0.86, 0.68, 0.44]); for (const e of [-1, 1]) { s.box(0, 0.8, e * 0.31, L, 0.07, 0.09, C.oak); s.box(e * (L / 2 - 0.04), 0.8, 0, 0.08, 0.07, 0.7, C.oak); for (const z of [-0.24, 0.24]) s.box(e * (L / 2 - 0.5), 0, z, 0.12, 0.62, 0.12, C.walnut); for (const k of [0.4, 0.62, 0.84]) s.box(e * (L / 2 - k), 0.8255, 0, 0.012, 0.002, 0.5, C.ink); }
  for (const [i, [px, pz]] of ([[-1.5, 0.1], [-1.3, -0.12], [-0.9, 0.04], [1.1, 0.14], [1.4, -0.06], [0.2, 0]] as const).entries()) s.lathe((px / 2.4) * (L / 2), 0.826, pz, [[0.03, 0], [0.032, 0.018], [0.02, 0.022], [0, 0.03]], 10, i % 2 ? C.red : C.blue); kit.block(s, [-L / 2, L / 2], [-0.38, 0.38], 0, 0.9);
}
/** Beer signs on a wall in a row, higher and lower. */
function beers(kit: Kit, floor: FloorId, x: number, bs: readonly number[], face: Face, y: number, first: number): void {
  const art = ["pickup", "twodog", "mule", "tuesday", "creek"]; for (const [i, b] of bs.entries()) neonBoard(kit, kit.at(floor, x, b, face), art[(i + first) % art.length]!, 0, y + (i % 2) * 0.28, 0.98, 0.565);
}

function streetFloor(kit: Kit): void {
  const top = ROBERTS.ceiling[1];
  honkyStage(kit, { floor: 1, x: [0.25, 4.15], b: [0.42, 3.8], h: 0.5, face: "back", boards: "stage", rug: "rug", skirt: C.oxblood, glow: C.amber, ceiling: top - 0.45, lamps: LAMPS, shells: C.red });
  neonBoard(kit, kit.at(1, 2.45, 0.3, "back"), "western", 0, 2.62, 3.1, 1.13, 0.05);
  // The bar on the left, its griddle toward the dance floor.
  const bar = kit.at(1, 0.25, 11.9, "right"), L = 12, end = bar.point([L / 2, 0, 0]), far = kit.place.fromWorld(end[0], end[2])[1] > 11.9 ? 1 : -1, gx = far * (L / 2 - 1.25);
  saloonBar(kit, 1, bar, L, { ...BAR, sign: "western", signSize: [2.6, 0.95], clear: [gx - 1.12, gx + 1.12] }, top); griddle(kit, bar, gx); neonBoard(kit, bar, "bologna", gx, 2.82, 1.5, 0.83, 0.34);
  hang(kit, kit.at(1, 0.25, 18.75, "right"), "menu", 0, 1.35, 1.1, 1.22, C.oak, true); beers(kit, 1, 0.25, [6.7, 8.5], "right", 3.3, 0);
  // The boots, over a rail to lean on.
  const wall = kit.at(1, 6.25, 12.2, "left"); drinkRail(kit, 1, wall, 14.6, 0.16, C.red); bootShelves(wall, 15.2, [1.62, 2.18, 2.74, 3.3], 3); hang(kit, wall, "notsale", 0, 3.86, 2.6, 0.67, C.oak, true); for (const e of [-7.68, 7.68]) wall.box(e, 1.5, 0.17, 0.05, 2.35, 0.34, C.walnut);
  fairy(kit, wall, [-7.6, 3.84, 0.36], [7.6, 3.84, 0.36], BULBS, 0.06); for (const x of spread([-7.4, 7.4], 8)) { const lit = kit.neon(wall); wall.box(x, 3.9, 0.3, 0.5, 0.05, 0.1, C.walnut); lit.box(x, 3.888, 0.3, 0.44, 0.012, 0.06, C.bulb); }
  const door = kit.at(1, 5.55, 0.3, "back"); hang(kit, door, "tips", 0, 2.95, 0.9, 0.45, C.oak, true); hang(kit, kit.at(1, 6.25, 2.6, "left"), "truckPrint", 0, 1.5, 1.3, 0.82, C.walnut); hang(kit, kit.at(1, 6.25, 3.9, "left"), "hatPrint", 0, 2.5, 0.9, 0.67, C.brass);
  for (const b of [5.4, 8.9, 12.4, 15.9]) fan(kit, 1, 4.1, b, 3.45, top, C.walnut, b); for (const b of range(8)) fairy(kit, kit.at(1, 3.25, 4.6 + b * 2, "front"), [-2.9, top - 0.2, 0.05], [2.9, top - 0.2, 0.05], BULBS, 0.1);
}

function danceFloor(kit: Kit): void {
  const top = ROBERTS.ceiling[1], left = kit.at(1, 0.25, 22.5, "right"), rug = kit.at(1, 2.35, 22.6, "back");
  neonBoard(kit, left, "bigBoot", 0, 2.7, 2.9, 3.48, 0.05); hang(kit, left, "rules", 2.5, 1.35, 0.72, 0.95, C.oak); hang(kit, left, "guitarPrint", -2.4, 1.35, 0.72, 0.97); neonBoard(kit, left, "hillbilly", 0, 1.55, 1.9, 0.65);
  // Sawdust, and a painted star nobody dances on for luck.
  rug.lathe(0, 0.004, 0, [[1.55, 0], [1.5, 0.004], [0, 0.0045]], 28, [0.62, 0.44, 0.26]); rug.lathe(0, 0.009, 0, [[1.36, 0], [0, 0.0005]], 28, [0.46, 0.2, 0.13]); const star = range(10).map((i): V => { const r = i % 2 ? 0.46 : 1.2, a = (i / 10) * Math.PI * 2; return [Math.sin(a) * r, 0.014, Math.cos(a) * r]; }); for (const i of range(10)) rug.face([star[i]!, star[(i + 1) % 10]!, [0, 0.014, 0]], [0, -1, 0], i % 2 ? C.mustard : shade(C.mustard, 0.82));
  for (const [i, [x, b]] of ([[0.95, 26.6], [3.0, 27.4], [1.1, 28.7]] as const).entries()) highTable(kit, 1, x, b, i, i === 1 ? 2 : 3, C.oak, C.red); jukebox(kit, 1, 0.25, 19.75, "right");
  const back = kit.at(1, 3.25, 30.12, "front"); hang(kit, back, "lefts", 2.0, 2.35, 0.74, 0.32, C.oak, true); hang(kit, back, "rights", -0.25, 2.35, 0.74, 0.32, C.oak, true); hang(kit, back, "alley", -2.27, 2.45, 1.05, 0.46, C.oak, true); beers(kit, 1, 2.45, [30.12], "front", 2.9, 3); pendant(kit, kit.at(1, 3.4, 28.9, "front"), 0, 2.75, 0, top, C.red);
  for (const [i, x] of [0.25, 2.52].entries()) { restroom(kit, 1, { x: [x + (i ? 0.0 : 0), x + 2.1], b: [32.3, 34.6] }, 2, i ? C.denim : C.oxblood); sinks(kit, 1, x + (i ? 1.5 : 1.45), 34.7, "front", 0.0001 + 0.8, "boots"); pendant(kit, kit.at(1, x + 1.1, 31.4, "front"), 0, 2.7, 0, top, C.cream); }
  // Under the stair.
  const under = kit.at(1, 4.85, 27.6, "left"); hang(kit, under, "fiddlePrint", 0, 0.7, 0.72, 0.96, C.brass); for (const [i, x] of [-1.0, 1.0].entries()) hang(kit, under, i ? "hatPrint" : "truckPrint", x, i ? 0.75 : 1.2, 0.8, i ? 0.6 : 0.5, C.walnut);
}

function balcony(kit: Kit): void {
  const top = ROBERTS.ceiling[2] - ROBERTS.level[2];
  for (const [i, x] of [1.42, 3.25, 5.12].entries()) highTable(kit, 2, x, 1.5, i, 2, C.oak, C.red); booths(kit, 2, kit.at(2, 0.25, 4.9, "right"), 1, 2.2, C.red);
  saloonBar(kit, 2, kit.at(2, 0.25, 11.2, "right"), 7.6, { ...BAR, top: C.oak, sign: "balcony", signSize: [2.4, 0.8] }, top); beers(kit, 2, 0.25, [16.4, 18.2], "right", 1.7, 1);
  booths(kit, 2, kit.at(2, 6.25, 6.6, "left"), 3, 2.1, C.red); shuffleboard(kit, 2, 5.65, 13.8, 4.6); beers(kit, 2, 6.25, [12.6, 14.2, 15.8], "left", 1.7, 3); for (const b of [4.5, 6.6, 8.7]) { const w = kit.at(2, 6.25, b, "left"); pendant(kit, w, 0, 1.95, 0.6, top, C.red); }
  // The rail over the dance floor.
  highTable(kit, 2, 4.2, 18.2, 1, 3, C.oak, C.ink); for (const b of [20.4, 22.6]) { const w = kit.at(2, 6.25, b, "left"); hang(kit, w, b < 21 ? "guitarPrint" : "fiddlePrint", 0, 1.35, 0.8, 1.06, C.brass); } const chain = kit.at(2, (ROBERTS_WELL.x[0] + ROBERTS_WELL.x[1]) / 2, 22.55, "front"), lit = kit.neon(chain); // a wagon wheel of lamps down through the well
  chain.box(0, 1.3, 0, 0.02, top - 1.3, 0.02, C.iron); const ring = (r: number, y: number, t: number): [number, number, number, number][] => range(19).map((i) => [Math.sin((i / 18) * Math.PI * 2) * r, y, Math.cos((i / 18) * Math.PI * 2) * r, t]); chain.limb(ring(1.05, 0.7, 0.045), 6, C.oak); chain.lathe(0, 0.62, 0, [[0.12, 0], [0.12, 0.16], [0, 0.17]], 10, C.oak); for (const i of range(8)) { const a = (i / 8) * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); chain.limb([[x * 0.1, 0.7, z * 0.1, 0.025], [x * 1.03, 0.7, z * 1.03, 0.025]], 5, C.oak); chain.limb([[0, 1.3, 0, 0.007], [x * 1.0, 0.72, z * 1.0, 0.007]], 3, C.iron); chain.lathe(x * 1.05, 0.74, z * 1.05, [[0.05, 0], [0.07, 0.1], [0.065, 0.1]], 8, C.mustard); bead(lit, x * 1.05, 0.83, z * 1.05, 0.045, 0.07, C.bulb); }
  // Boot hospital.
  const back = kit.at(2, 3.25, 34.7, "front"); bootShelves(back, 5.4, [1.0, 1.52, 2.04], 91); hang(kit, back, "hospital", 0, 2.75, 3.2, 0.83, C.oak, true); const desk = kit.at(2, 1.95, 33.2, "front"); desk.box(0, 0, 0, 2.9, 0.92, 0.55, C.oak); desk.box(0, 0.92, 0, 3.0, 0.05, 0.66, C.walnut); for (const x of spread([-1.4, 1.4], 5)) desk.box(x, 0.12, 0.28, 0.48, 0.68, 0.02, C.oxblood); kit.block(desk, [-1.5, 1.5], [-0.33, 0.33], 0, 0.97); kit.block(back, [-2.7, 2.7], [0, 0.36], 0.9, 2.5);
  for (const [i, x] of [-0.9, -0.3, 0.4].entries()) { const q = desk.part([x, 0.97, 0.02], i * 0.7); q.box(0, 0, 0, 0.12, 0.16, 0.16, C.iron); cowboyBoot(q.part([0, 0.17, 0]), LEATHER[i * 3 + 1]!, TRIM[i]!); } desk.lathe(1.0, 0.97, 0, [[0.05, 0], [0.05, 0.12], [0.03, 0.14], [0, 0.14]], 9, C.red); desk.limb([[0.72, 0.985, 0.1, 0.014], [0.94, 0.985, 0.16, 0.014]], 5, C.oak); desk.box(0.7, 0.97, 0.09, 0.05, 0.05, 0.09, C.steel); stool(desk, 0.9, 0.7, 0.5, C.red); kit.seat(2, desk, 0.9, 0.7, 0.5, "chair", Math.PI); hang(kit, kit.at(2, 0.25, 31.0, "right"), "sale", 0, 1.5, 1.5, 0.7, C.oak);
  for (const [i, b] of [31.6, 33.4].entries()) { const w = kit.at(2, 6.25, b, "left"); if (i) guitar(w.part([0, 1.3, 0.1]), C.oak); else hang(kit, w, "hatPrint", 0, 1.5, 1.0, 0.75, C.walnut); } booths(kit, 2, kit.at(2, 0.25, 28.0, "right"), 1, 2.2, C.red);
  for (const b of [3.4, 8.0, 13.0, 17.4, 32.0]) fan(kit, 2, 3.4, b, 3.3, top, C.walnut, b); for (const b of [2, 4.4, 6.8, 9.2, 11.6, 14, 16.4, 18.6, 27, 29.6, 32]) fairy(kit, kit.at(2, 3.25, b, "front"), [-2.9, top - 0.2, 0.05], [2.9, top - 0.2, 0.05], BULBS, 0.1);
}

function lights(kit: Kit): void {
  const warm = [1, 0.8, 0.58] as const, red = [1, 0.46, 0.34] as const, blue = [0.62, 0.7, 1] as const;
  for (const [f, x, b, up, c, r, i] of [
    [1, 2.4, 3.8, 3.4, warm, 8, 1.15], [1, 4.2, 7.4, 3.6, warm, 9, 1.05], [1, 4.2, 11.6, 3.6, warm, 9, 1.05], [1, 4.2, 15.8, 3.6, warm, 9, 1.05], [1, 2.6, 21.8, 4.4, red, 9, 1.15], [1, 2.8, 27.4, 3.4, warm, 8, 1.0], [1, 1.4, 31.8, 3.2, warm, 6, 0.95], [1, 3.6, 31.8, 3.2, warm, 6, 0.95],
    [2, 3.2, 3.4, 3.3, warm, 8, 1.05], [2, 3.8, 8.2, 3.3, warm, 8, 1.05], [2, 3.8, 13.2, 3.3, blue, 8, 1.0], [2, 3.4, 18.2, 3.3, warm, 8, 1.0], [2, 3.0, 23.4, 3.3, warm, 9, 1.05], [2, 3.0, 28.6, 3.3, warm, 8, 1.0], [2, 3.2, 32.4, 3.3, warm, 8, 1.1],
  ] as const) kit.light(f, x, b, up, c, r, i);
}

export function buildRoberts(): PlanInteriorBuild & { blockers: Kit["blockers"] } {
  const kit = barKit(ROBERTS, ROBERTS_SHEET, B.roberts);
  streetFloor(kit); danceFloor(kit); balcony(kit); lights(kit); buildStreet(kit, kit.at(1, 3.25, 0, "front", 0, kit.street));
  return barBuild(kit, ROBERTS, LOOK, ROBERTS_SHEET, () => "front");
}
export const buildRobertsInterior = (): PlanInteriorBuild => buildRoberts();
