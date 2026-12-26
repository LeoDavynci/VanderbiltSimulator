// The inside of Tootsies: a stage the size of a door mat by the front door, a bar as long as the room, walls nobody has seen since 1961, two more
// stages upstairs and a flight of stairs between each. The plan is shared/tootsiesPlan.ts, the parts are in src/world/bars.
import { LOTS } from "../../shared/broadway/lots";
import { TOOTSIES_DECK_DOOR, TOOTSIES_LOT, TOOTSIES_SPLIT, tootsiesPlan } from "../../shared/tootsiesPlan";
import { CONFIG } from "../core/config";
import { booths, drinkRail, fairy, fan, hang, hash, highTable, honkyStage, neonBoard, pendant, saloonBar, stool, type BarLook } from "./bars/fittings";
import { barBuild } from "./bars/house";
import { barKit, C, type Look } from "./bars/shell";
import { TOOTSIES_SHEET } from "./bars/tootsiesArt";
import { buildStreet } from "./casaRosa/streetView";
import { range, spread, WHITE, type Kit } from "./casaRosa/kit";
import { cowboyHat, guitar, jukebox, outfit, poolTable, restroom, sinks } from "./casaRosa/showpieces";
import type { PlanInteriorBuild } from "./planInterior";
import { shade, type Rgb } from "./sculptKit";

const B = CONFIG.barInteriors, lot = LOTS.find((l) => l.id === TOOTSIES_LOT)!;
export const hasDeckDoor = (lot.extra?.doors ?? []).some((d) => d.name === TOOTSIES_DECK_DOOR);
export const TOOTSIES = tootsiesPlan(hasDeckDoor);
export const TOOTSIES_DOORS: readonly string[] = [...new Set([...lot.doors.map((d) => d.name ?? lot.name), ...(hasDeckDoor ? [TOOTSIES_DECK_DOOR] : [])])];

const ORCHID = { art: "bead", size: 2, tint: WHITE }, LOOK: Look = {
  trim: C.orchidDeep, door: C.orchid, tread: C.oak, rail: C.orchidPale, post: C.orchidDeep, skirt: { art: "bead", size: 2, tint: [0.9, 0.86, 0.94] }, joist: { tone: [0.13, 0.08, 0.17], every: 1.2 },
  papers: {
    photos: { art: "photos", size: 2.3, tint: [0.96, 0.92, 0.94], dado: ORCHID }, photos2: { art: "photos2", size: 2.3, tint: [0.96, 0.92, 0.94], dado: ORCHID }, panel: { art: "bead", size: 2, tint: [0.92, 0.9, 0.96] }, orchid: { size: 1, tint: [0.6, 0.42, 0.74], dado: ORCHID },
    brick: { art: "brick", size: 2.8, tint: [0.92, 0.86, 0.9] }, tile: { size: 1, tint: [0.88, 0.82, 0.92], dado: { art: "checks", size: 0.9, tint: WHITE } }, boards: { art: "boards", size: 2.8, tint: [0.96, 0.92, 0.92] }, checks: { art: "checks", size: 1.4, tint: WHITE }, carpet: { art: "carpet", size: 1.6, tint: WHITE },
    scribbles: { art: "scribbles", size: 3, tint: WHITE }, dark: { art: "tin", size: 1.4, tint: [0.72, 0.66, 0.8] },
  },
};
const BULBS: readonly Rgb[] = [C.pink, C.violet, C.bulb, C.blue], LAMPS: readonly Rgb[] = [C.violet, C.pink, C.amber, C.violet];
const BAR: Omit<BarLook, "sign" | "signSize"> = { wood: C.walnut, panel: C.orchidDeep, top: C.oak, seat: [C.orchid, C.oxblood], glow: [0.78, 0.42, 1], bulbs: BULBS };

function streetFloor(kit: Kit): void {
  const top = TOOTSIES.ceiling[1];
  honkyStage(kit, { floor: 1, x: [0.25, 2.85], b: [0.32, 3.5], h: 0.45, face: "back", boards: "stage", rug: "rug", skirt: C.orchid, glow: C.violet, ceiling: top - 0.2, lamps: LAMPS, small: true });
  neonBoard(kit, kit.at(1, 1.55, 0.3, "back"), "live", 0, 2.35, 1.35, 0.96, 0.05);
  saloonBar(kit, 1, kit.at(1, 0.25, 10.9, "right"), 11.4, { ...BAR, sign: "tootsies", signSize: [2.7, 0.93] }, top);
  // Across from the bar: tall tables as far as the stair, then booths.
  for (const [i, b] of [4.2, 6.3, 8.4].entries()) highTable(kit, 1, 5.55, b, i, 2, C.oak, C.orchid);
  booths(kit, 1, kit.at(1, 8.05, 14.5, "left"), 3, 2.2, C.oxblood);
  const side = kit.at(1, 6.42, 6.4, "left"); hang(kit, side, "busPrint", 0.4, 1.7, 1.5, 0.95, C.brass); hang(kit, side, "bootPrint", -1.1, 1.65, 0.7, 0.86); hang(kit, side, "rules", 2.0, 1.45, 0.8, 1.16, C.brass); hang(kit, kit.at(1, 6.42, 9.7, "left"), "prices", 0, 1.35, 0.86, 1.02, C.walnut, true);
  const end = kit.at(1, 7.3, 10.68, "back"); neonBoard(kit, end, "cold", 0, 1.9, 0.9, 0.59); for (const [i, b] of [12.4, 14.5, 16.7].entries()) { const w = kit.at(1, 8.05, b, "left"); hang(kit, w, (["hatPrint", "guitarPrint", "oval"] as const)[i]!, 0, 1.6, i ? 0.72 : 1.1, i ? 0.95 : 0.82, C.brass); pendant(kit, w, 0, 1.95, 0.62, top, C.orchid); }
  for (const b of [3.9, 7.6, 11.3, 15.0]) fan(kit, 1, 4.2, b, 3.25, top, C.walnut, b);
  // Arch to the back room, and lights along the beams.
  const arch = kit.at(1, 4.9, 18.83, "front"); neonBoard(kit, arch, "backroom", 0, 3.08, 2.0, 0.76); for (const e of [-2.4]) hang(kit, arch, "oval", e, 1.5, 0.8, 1.0, C.brass);
  for (const b of [2.4, 4.8, 7.2, 9.6, 12, 14.4, 16.8]) { const s = kit.at(1, 3.4, b, "front"); fairy(kit, s, [-3.1, top - 0.2, 0.05], [3.0, top - 0.2, 0.05], BULBS, 0.1); }
  // The stair hall.
  const hall = kit.at(1, 7.3, 0.3, "back"); hang(kit, hall, "capacity", 0, 2.85, 0.75, 0.46, C.red, true); pendant(kit, kit.at(1, 7.3, 1.5, "back"), 0, 2.9, 0, top, C.pink); neonBoard(kit, kit.at(1, 8.05, 1.5, "left"), "upstairs", 0, 1.6, 1.9, 0.72);
}

function backRoom(kit: Kit): void {
  const top = TOOTSIES.ceiling[1];
  honkyStage(kit, { floor: 1, x: [5.3, 8.05], b: [20.4, 25.2], h: 0.5, face: "left", boards: "stage", rug: "rug", skirt: C.oxblood, glow: C.pink, ceiling: top - 0.2, lamps: [C.pink, C.amber, C.violet, C.pink] });
  neonBoard(kit, kit.at(1, 8.05, 22.8, "left"), "backroom", 0, 2.3, 2.6, 0.98);
  saloonBar(kit, 1, kit.at(1, 0.25, 24.2, "right"), 7.4, { ...BAR, top: C.pine, seat: [C.mustard, C.orchid], glow: [1, 0.5, 0.7], sign: "tootsies", signSize: [2.2, 0.76] }, top);
  for (const [i, [x, b]] of ([[4.4, 28.2], [6.9, 27.2], [6.6, 30.2], [4.3, 31.6], [7.1, 33.0]] as const).entries()) highTable(kit, 1, x, b, i, 3, C.oak, i % 2 ? C.orchid : C.oxblood);
  jukebox(kit, 1, 0.25, 30.2, "right"); photoBooth(kit, 0.25, 32.6); for (const b of [22.6, 27.2, 31.4]) fan(kit, 1, 4.6, b, 3.25, top, C.walnut, b * 2);
  for (const b of [20.4, 22.8, 25.2, 27.6, 30, 32.4]) fairy(kit, kit.at(1, 4.15, b, "front"), [-3.8, top - 0.2, 0.05], [3.8, top - 0.2, 0.05], BULBS, 0.1);
  // To the alley, and the restrooms.
  const back = kit.at(1, 2.15, 39.7, "front"); hang(kit, back, "alley", 0, 2.45, 1.0, 0.66, C.brass, true); const w = kit.at(1, 4.52, 36.85, "left"); hang(kit, w, "orchids", 1.4, 2.32, 0.62, 0.27, C.brass, true); hang(kit, w, "onions", -1.4, 2.32, 0.62, 0.27, C.brass, true); pendant(kit, kit.at(1, 2.4, 36.6, "front"), 0, 2.8, 0, top, C.orchid);
  for (const [b0, b1, tone] of [[34.5, 37.0, C.orchid], [37.2, 39.7, C.mustard]] as const) { restroom(kit, 1, { x: [4.68, 8.05], b: [b0, b1] }, 2, tone, "left"); sinks(kit, 1, 5.4, b1, "front", 1.1, "boots"); pendant(kit, kit.at(1, 6.0, (b0 + b1) / 2, "front"), 0, 2.7, 0, top, C.cream); }
}
/** Four pictures for five dollars, none of them of you. */
function photoBooth(kit: Kit, x: number, b: number): void {
  const s = kit.at(1, x, b, "right"), lit = kit.neon(s); s.box(-0.75, 0, 0.55, 0.06, 2.05, 1.1, C.orchidDeep); s.box(0.78, 0, 0.55, 0.62, 2.05, 1.1, C.orchidDeep); s.box(0.17, 2.0, 0.55, 1.95, 0.32, 1.12, C.orchid); s.box(0.17, 0, 0.03, 1.9, 2.05, 0.06, C.oxblood); lit.box(0.17, 2.06, 1.12, 1.7, 0.2, 0.02, C.bulb); stool(s, -0.3, 0.6, 0.55, C.red); kit.seat(1, s, -0.3, 0.6, 0.56);
  for (const i of range(9)) s.box(-0.7 + i * 0.105, 0.5, 1.06 + (i % 2) * 0.03, 0.1, 1.5, 0.03, i % 2 ? C.oxblood : shade(C.oxblood, 1.25)); kit.card(s, "strip", 0.78, 0.75, 1.105, 0.3, 0.93, WHITE); s.box(0.47, 1.0, 0.6, 0.02, 0.5, 0.6, C.ink); lit.box(0.462, 1.1, 0.6, 0.01, 0.3, 0.4, C.cream);
  kit.block(s, [-0.8, 1.1], [0, 0.35], 0, 2.05); kit.block(s, [0.46, 1.1], [0, 1.1], 0, 2.05); kit.block(s, [-0.8, -0.72], [0, 1.1], 0, 2.05);
}

function upstairs(kit: Kit): void {
  const top = TOOTSIES.ceiling[2] - TOOTSIES.level[2];
  honkyStage(kit, { floor: 2, x: [1.7, 5.4], b: [0.4, 3.4], h: 0.4, face: "back", boards: "stage", rug: "rug", skirt: C.orchid, glow: C.blue, ceiling: 3.7, lamps: [C.blue, C.violet, C.amber] });
  saloonBar(kit, 2, kit.at(2, 0.25, 9.8, "right"), 7.8, { ...BAR, top: C.oak, glow: [0.5, 0.6, 1], sign: "upstairs", signSize: [2.3, 0.87] }, top);
  booths(kit, 2, kit.at(2, 8.05, 14.9, "left"), 3, 2.2, C.orchid); for (const [i, [x, b]] of ([[4.9, 6.6], [5.0, 9.0], [4.4, 15.6], [2.0, 16.6]] as const).entries()) highTable(kit, 2, x, b, i + 1, 3, C.oak, C.orchid);
  for (const [i, b] of [12.7, 14.9, 17.1].entries()) { const w = kit.at(2, 8.05, b, "left"); hang(kit, w, (["busPrint", "bootPrint", "hatPrint"] as const)[i]!, 0, 1.6, i % 2 ? 0.7 : 1.15, i % 2 ? 0.88 : 0.76, C.brass); pendant(kit, w, 0, 1.95, 0.62, top, C.pink); }
  for (const b of [5.6, 9.6, 13.6, 17.2]) fan(kit, 2, 4.1, b, 3.3, top, C.walnut, b); const arch = kit.at(2, 3.8, 18.83, "front"); hang(kit, arch, "famous", 0, 3.2, 2.7, 0.54, C.brass, true); neonBoard(kit, kit.at(2, 7.2, 18.83, "front"), "arrow", 0, 2.2, 1.15, 0.53);
  // The hall of the almost famous: guitars and hats between the frames, and a rail to lean on.
  const wall = kit.at(2, 0.25, 22.6, "right"); drinkRail(kit, 2, wall, 5.6, 0.16, C.orchid); for (const [i, x] of spread([-3.2, 3.2], 6).entries()) { if (i % 2) guitar(wall.part([x, 1.55, 0.1]), [C.oak, C.red, C.teal][i >> 1]!); else { const p = wall.part([x, 1.75, 0.14]); p.box(0, -0.06, 0, 0.36, 0.03, 0.26, C.walnut); cowboyHat(p.part([0, -0.02, 0]), [C.cream, C.tan, C.ink][i >> 1]!, C.oxblood); } }
  poolTable(kit, 2, 3.4, 28.4); for (const b of [27.8, 29.0]) pendant(kit, kit.at(2, 3.4, b, "front"), 0, 2.0, 0, top, C.orchid, 0.27); neonBoard(kit, kit.at(2, 0.25, 28.4, "right"), "cold", 0, 1.7, 1.1, 0.72); jukebox(kit, 2, 0.25, 31.4, "right"); booths(kit, 2, kit.at(2, 8.05, 32.9, "left"), 1, 2.3, C.oxblood); highTable(kit, 2, 3.2, 32.8, 2, 3, C.oak, C.mustard);
  for (const b of [2.4, 4.8, 7.2, 9.6, 12, 14.4, 16.8, 21.6, 24, 26.4, 28.8, 31.2, 33.6]) fairy(kit, kit.at(2, b > 5 && b < 11 ? 3.3 : 4.15, b, "front"), [b > 5 && b < 11 ? -3 : -3.8, top - 0.2, 0.05], [b > 5 && b < 11 ? 3.1 : b > 25 && b < 31 ? 2.3 : 3.8, top - 0.2, 0.05], BULBS, 0.1);
  const stair = kit.at(2, 6.6, 28.2, "left"); hang(kit, stair, "hatPrint", 1.3, 1.2, 0.95, 0.7, C.brass); hang(kit, stair, "guitarPrint", 0.3, 1.0, 0.68, 0.92); hang(kit, stair, "oval", -0.6, 1.3, 0.6, 0.75, C.brass); hang(kit, stair, "busPrint", -1.6, 1.5, 1.0, 0.63);
  // Restroom, and where the talent gets ready.
  restroom(kit, 2, { x: [0.25, 3.63], b: [37.7, 39.7] }, 2, C.orchid); sinks(kit, 2, 2.9, 39.7, "front", 1.1, "boots"); const doors = kit.at(2, 0, 35.12, "front"); hang(kit, doors, "anybody", -1.72, 2.32, 0.62, 0.27, C.brass, true); hang(kit, doors, "talent", -6.12, 2.32, 0.78, 0.3, C.brass, true); pendant(kit, kit.at(2, 1.9, 37, "front"), 0, 2.7, 0, top, C.cream);
  const mirror = kit.at(2, 5.9, 39.7, "front"), lit = kit.neon(mirror); mirror.box(0, 0.72, 0.28, 3.0, 0.06, 0.56, C.oak); for (const e of [-1.42, 1.42]) mirror.box(e, 0, 0.28, 0.08, 0.72, 0.5, C.walnut); mirror.box(0, 0.95, 0.03, 2.7, 1.1, 0.03, shade(C.glass, 0.62)); mirror.box(0.3, 0.97, 0.047, 0.5, 1.06, 0.002, shade(C.glass, 0.74)); for (const x of spread([-1.35, 1.35], 11)) for (const y of [0.92, 2.08]) lit.ball(x, y, 0.06, 0.035, 0.035, 0.035, C.bulb, 6); kit.block(mirror, [-1.5, 1.5], [0, 0.56], 0, 0.78); for (const x of [-0.8, 0.7]) { stool(mirror, x, 0.95, 0.5, C.pink); kit.seat(2, mirror, x, 0.95, 0.5, "chair", Math.PI); }
  const rack = kit.at(2, 8.05, 36.9, "left"); rack.limb([[-1.1, 1.75, 0.35, 0.02], [1.1, 1.75, 0.35, 0.02]], 6, C.chrome); for (const e of [-1.1, 1.1]) rack.box(e, 0, 0.35, 0.05, 1.75, 0.4, C.chrome); for (const i of range(3)) outfit(rack.part([-0.75 + i * 0.75, 0, 0.4]), i + 1); kit.block(rack, [-1.15, 1.15], [0, 0.7], 0, 1.7); pendant(kit, kit.at(2, 5.9, 37.4, "front"), 0, 2.7, 0, top, C.pink);
}

function orchidRoom(kit: Kit): void {
  const top = TOOTSIES.ceiling[3] - TOOTSIES.level[3];
  const door = kit.at(3, 4.15, TOOTSIES_SPLIT + 0.3, "back"); hang(kit, door, hasDeckDoor ? "deck" : "deckShut", 0, 2.72, hasDeckDoor ? 1.5 : 1.35, hasDeckDoor ? 0.58 : 0.65, C.brass, true); for (const e of [-2.6, 2.6]) hang(kit, door, e < 0 ? "guitarPrint" : "bootPrint", e, 1.5, 0.85, 1.1, C.brass);
  // Leave the central approach to the roof door clear between the tables.
  for (const [i, x] of [1.6, 6.7].entries()) highTable(kit, 3, x, TOOTSIES_SPLIT + 3.5, i, 3, C.oak, C.pink);
  for (const b of [14.1, 16.2, 18.3]) fairy(kit, kit.at(3, 4.15, b, "front"), [-3.8, top - 0.2, 0.05], [3.8, top - 0.2, 0.05], BULBS, 0.1);
  saloonBar(kit, 3, kit.at(3, 0.25, 26.4, "right"), 8.6, { ...BAR, top: C.oak, seat: [C.pink, C.orchid], glow: [1, 0.45, 0.85], sign: "orchidRoom", signSize: [2.6, 0.78] }, top);
  honkyStage(kit, { floor: 3, x: [2.1, 6.7], b: [36.4, 39.6], h: 0.45, face: "front", boards: "stage", rug: "rug", skirt: C.orchidDeep, glow: C.violet, ceiling: top - 0.15, lamps: LAMPS }); neonBoard(kit, kit.at(3, 4.4, 39.7, "front"), "orchid", 0, 1.35, 2.3, 2.3, 0.05);
  booths(kit, 3, kit.at(3, 8.05, 22.3, "left"), 2, 2.3, C.orchid); for (const [i, [x, b]] of ([[4.3, 22.6], [2.0, 33.2], [4.4, 33.0], [5.2, 29.6]] as const).entries()) highTable(kit, 3, x, b, i, 3, C.oak, C.pink); booths(kit, 3, kit.at(3, 0.25, 35.8, "right"), 1, 2.2, C.oxblood);
  for (const b of [22, 26, 30, 34]) fan(kit, 3, 4.4, b, 3.1, top, C.orchidDeep, b); for (const b of range(9)) fairy(kit, kit.at(3, 4.15, 20.4 + b * 2.1, "front"), [-3.8, top - 0.2, 0.05], [b > 1 && b < 5 ? 2.3 : 3.8, top - 0.2, 0.05], BULBS, 0.1);
  for (const [i, b] of [21.2, 23.4].entries()) pendant(kit, kit.at(3, 8.05, b, "left"), 0, 1.95, 0.62, top, i ? C.pink : C.orchid); hang(kit, kit.at(3, 8.05, 33.4, "left"), "busPrint", 0, 1.5, 1.6, 1.0, C.brass); void hash;
}

function lights(kit: Kit): void {
  const warm = [1, 0.82, 0.66] as const, pink = [1, 0.5, 0.78] as const, violet = [0.76, 0.46, 1] as const, blue = [0.55, 0.62, 1] as const;
  for (const [f, x, b, up, c, r, i] of [
    [1, 2.4, 3.6, 3.3, violet, 8, 1.1], [1, 4.4, 7.2, 3.3, warm, 9, 1.0], [1, 4.4, 12.4, 3.3, warm, 9, 1.0], [1, 5.0, 17, 3.3, warm, 8, 0.9], [1, 7.3, 2.6, 3.3, pink, 8, 0.9], [1, 4.6, 22.6, 3.3, pink, 9, 1.1], [1, 4.8, 28.6, 3.3, warm, 9, 1.05], [1, 2.6, 35.6, 3.2, warm, 8, 0.85], [1, 6.2, 36.9, 3.7, warm, 6, 0.95],
    [2, 3.6, 4.2, 3.3, blue, 9, 1.1], [2, 4.2, 9.4, 3.4, warm, 9, 1.0], [2, 5.0, 15.4, 3.4, warm, 9, 1.0], [2, 4.4, 22.4, 3.4, pink, 9, 1.05], [2, 3.8, 28.4, 3.2, warm, 9, 1.05], [2, 4.6, 33.4, 3.3, warm, 8, 0.9], [2, 1.9, 37.4, 3.2, warm, 6, 0.95], [2, 5.9, 37.4, 3.2, warm, 7, 0.95],
    [3, 4.4, 21.8, 3.1, warm, 9, 1.0], [3, 4.4, 26.4, 3.1, pink, 9, 1.1], [3, 5.6, 31, 3.1, warm, 9, 0.95], [3, 4.4, 35.4, 3.1, violet, 9, 1.2],
  ] as const) kit.light(f, x, b, up, c, r, i);
}

export function buildTootsies(): PlanInteriorBuild & { blockers: Kit["blockers"] } {
  const kit = barKit(TOOTSIES, TOOTSIES_SHEET, B.tootsies);
  streetFloor(kit); backRoom(kit); upstairs(kit); orchidRoom(kit); lights(kit); buildStreet(kit, kit.at(1, 4.15, 0, "front", 0, kit.street));
  // Two doors in front share a name: the one nearer the river goes to the stair.
  return barBuild(kit, TOOTSIES, LOOK, TOOTSIES_SHEET, (door) => (door.name === TOOTSIES_DECK_DOOR ? "deck" : kit.place.fromWorld(door.x, door.z)[0] > 5.5 ? "stairs" : "front"));
}
export const buildTootsiesInterior = (): PlanInteriorBuild => buildTootsies();
