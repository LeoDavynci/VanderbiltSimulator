// The inside of Casa Rosa at 308 Broadway: three floors, five bars, two stages and one very large cactus. This file says what stands where; the
// plan is shared/casaRosaPlan.ts, the walls and stairs src/world/casaRosa/shell.ts, and the things themselves are in the files beside it.
import { BARS, CEILING, EXITS, LEVEL, STAGES, toWorld, type ExitId, type FloorId } from "../../shared/casaRosaPlan";
import { CASA_DECK_DOOR } from "../../shared/broadway/north";
import { LOTS } from "../../shared/broadway/lots";
import type { BuildingEntrance } from "./buildingEntrances";
import { emptyMesh, tri, vert, type V } from "./buildingGeometry";
import { buildBar, fringeLamp, type BarSpec } from "./casaRosa/bar";
import { backStool, banquette, barrel, boothRow, chair, fourTop, framed, papelLine, potted, stringLights, tileTable, wagonWheel } from "./casaRosa/furniture";
import { AHEAD, Kit, R, range, spread, T } from "./casaRosa/kit";
import { paintBall, paintDanceFloor, paintTicker } from "./casaRosa/live";
import { paintCasaRosa, SHEET } from "./casaRosa/print";
import { buildShell } from "./casaRosa/shell";
import { bigCactus, birdcage, buildStage, jukebox, kitchen, mirrorSaddle, museum, poolTable, restroom, roseWall, shop, sinks } from "./casaRosa/showpieces";
import { buildStreetView } from "./casaRosa/streetView";
import type { PlanInteriorBuild } from "./planInterior";

/** The two lots with doors into the bar, and the names of those doors. */
export const CASA_LOT = "way/465276092", CANDY_LOT = "way/465276098";
const casaDoors = (id: string): string[] => { const l = LOTS.find((q) => q.id === id)!; return [...l.doors, ...(l.extra?.doors ?? [])].map((d) => d.name ?? l.name).filter((n) => n.includes("Casa Rosa")); };
export const CASA_ROSA_DOORS: Readonly<Record<string, readonly string[]>> = { [CASA_LOT]: casaDoors(CASA_LOT), [CANDY_LOT]: casaDoors(CANDY_LOT) };
/** Which inside door belongs to an outside one. */
export const exitFor = (door: Pick<BuildingEntrance, "building" | "name">): ExitId => (door.name === CASA_DECK_DOOR ? "deck" : door.building === CANDY_LOT ? "side" : "front");

const SIGNS: Readonly<Record<string, Pick<BarSpec, "sign" | "signSize" | "tone" | "glow">>> = {
  rosa: { sign: "rosa", signSize: [3.6, 1.16], tone: T.rose, glow: [1, 0.36, 0.66] }, comedor: { sign: "comedor", signSize: [3.0, 0.9], tone: T.teal, glow: [1, 0.66, 0.36] },
  disco: { sign: "disco", signSize: [1.3, 0.9], tone: T.hot, glow: [0.72, 0.4, 1] }, nest: { sign: "nest", signSize: [1.6, 0.96], tone: T.velvet, glow: [0.4, 0.68, 1] },
};

function streetFloor(kit: Kit): void {
  const top = CEILING[1];
  buildStage(kit, { ...STAGES[0]!, ceiling: top, glow: [0.86, 0.3, 1], rustic: true });
  // The name of the show hangs behind the band, over the back wall.
  const back = kit.at(1, 11.2, 21.0, "front"); kit.card(back, "live", 0.1, 2.62, 0.2, 2.35, 1.61);
  framed(kit, kit.at(1, 8.8, 16.0, "right"), "honky", 0, 1.75, 3.2, 1.71, true, T.cream);
  // Down the brick from there: a plank rail to lean on, with black stools at it, and two dented steel lamps over the floor.
  const lean = kit.at(1, 8.8, 15.0, "right"); lean.box(0, 1.06, 0.16, 4.2, 0.06, 0.32, T.wood); for (const x of [-2, -0.7, 0.7, 2]) lean.limb([[x, 1.05, 0.28, 0.015], [x, 0.82, 0.02, 0.015]], 5, T.iron); kit.block(lean, [-2.1, 2.1], [0, 0.32], 0, 1.12);
  for (const x of [-1.6, -0.6, 0.6, 1.6]) { backStool(lean.part([x, 0, 0.62], Math.PI)); kit.seat(1, lean, x, 0.62, 0.77, "chair", Math.PI); }
  for (const [x, b] of [[10.0, 14.2], [13.2, 15.6]] as const) { const lamp = kit.at(1, x, b, "front", 2.95); lamp.lathe(0, 0, 0, [[0.42, 0], [0.4, 0.05], [0.24, 0.2], [0.11, 0.26], [0.1, 0.36], [0, 0.37]], 18, T.aluminum); lamp.lathe(0, 0.36, 0, [[0.012, 0], [0.012, top - 3.3]], 5, T.iron); kit.neon(lamp).lathe(0, 0.03, 0, [[0, -0.05], [0.09, 0], [0.09, 0.05]], 10, T.bulb); }
  // Front of house.
  const host = kit.at(1, 14.9, 2.9, "front"); host.taper(0, 0, 0, [0.6, 0.42], [0.8, 0.55], 1.08, T.hot); host.box(0, 1.08, 0, 0.86, 0.05, 0.6, T.gold); host.box(0, 1.13, 0.02, 0.5, 0.02, 0.36, T.cream); kit.block(host, [-0.42, 0.42], [-0.3, 0.3], 0, 1.13); framed(kit, host.part([0, 0, 0.235]), "serenade", 0, 0.42, 0.62, 0.39, true);
  banquette(kit, 1, kit.at(1, 8.8, 4.15, "right"), 3.2); for (const b of [3.35, 4.95]) tileTable(kit, kit.at(1, 10.0, b, "right"), 0.8, 0.7, 0.76, 2); framed(kit, kit.at(1, 8.8, 4.15, "right"), "garden", 0, 1.62, 2.1, 2.1);
  potted(kit, 1, 16.3, 0.85, 1, 1.25); potted(kit, 1, 9.3, 0.8, 3, 1.3); potted(kit, 1, 16.2, 17.0, 2, 1.5);
  for (const [i, [x, b, n]] of ([[12.35, 5.6, 3], [11.9, 8.3, 3], [15.4, 18.7, 2], [11.2, 14.6, 3]] as const).entries()) barrel(kit, 1, x, b, i, n, i > 1);
  // The wall beside the stair: posters, and the tile that says what goes on here.
  const under = kit.at(1, 10.6, 8.3, "right"); framed(kit, under, "tequila", 0.4, 1.15, 1.6, 1.6, true, T.hot); for (const [i, p] of (["bingo", "race"] as const).entries()) framed(kit, under, p, -1.15 + i * 0.001, 0.75 + i * 1.2, 0.62, 0.88);
  framed(kit, kit.at(1, 16.85, 18.6, "left"), "menu", 0, 0.95, 1.75, 2.5, true); framed(kit, kit.at(1, 16.85, 3.2, "left"), "capacity", 0, 1.5, 0.7, 0.43, true);
  const end = kit.at(1, 9.75, 6.3, "front"); end.box(0, 0.86, 0.02, 1.4, 2.9, 0.045, T.gold); kit.card(end, "desert", 0, 0.91, 0.047, 1.3, 2.8, T.lamplit, end.mesh, [0, 0, 0.235, 1]); // painted on the end of the stair
  // Overhead: joists, a duct, cut paper and bulbs.
  for (const b of range(23)) kit.at(1, 15.35, 0.9 + b * 0.92, "front", top - 0.17).box(0, 0, 0, 3.0, 0.17, 0.07, T.iron); for (const b of [...range(9).map((i) => 0.9 + i * 0.62), ...range(7).map((i) => 17.3 + i * 0.6)]) kit.at(1, 11.2, b, "front", top - 0.17).box(0, 0, 0, 5.2, 0.17, 0.07, T.iron);
  kit.at(1, 14.35, 0, "back").limb([[0, top - 0.42, 0.4, 0.2], [0, top - 0.42, 20.9, 0.2]], 14, T.plum); for (const b of range(10)) kit.at(1, 14.35, 0.8 + b * 2.1, "back", top - 0.42).limb([[0, 0, 0, 0.215], [0, 0, 0.05, 0.215]], 14, T.iron);
  for (const [i, b] of [1.3, 3.0, 4.7].entries()) papelLine(kit, 1, [8.85, b], [16.8, b], top - 0.25, i * 2, 0.44, 0.35);
  for (const b of [2.2, 5.8, 9.3]) wagonWheel(kit, 1, 11.9, b, 3.35, top, 0.62);
  // The ways to the rest of the house.
  framed(kit, kit.at(1, 13.75, 21.0, "front"), "boot", 0.02, 1.35, 0.26, 0.37, false, T.ink);
  fringeLamp(kit, kit.at(1, 7.65, 1.7, "back"), 0, 2.9, 0, top, 0.3); framed(kit, kit.at(1, 6.95, 1.7, "right"), "boot", 0, 1.3, 0.8, 1.14); framed(kit, kit.at(1, 6.95, 4.2, "right"), "school", 0, 2.6, 0.8, 1.14); framed(kit, kit.at(1, 6.95, 6.4, "right"), "bingo", 0, 3.0, 0.62, 0.88);
}

function rearHall(kit: Kit): void {
  restroom(kit, 1, { x: [8.8, 13.53], b: [21.5, 26.8] }, 4, T.teal); restroom(kit, 1, { x: [8.8, 13.53], b: [27, 32.7] }, 5, T.hot);
  sinks(kit, 1, 11.6, 26.83, "front", 2.7, "boots"); sinks(kit, 1, 11.6, 32.7, "front", 3.2, "boots");
  framed(kit, kit.at(1, 13.67, 25.4, "right"), "vaqueros", 0, 1.75, 0.95, 0.45, true); framed(kit, kit.at(1, 13.67, 30.6, "right"), "vaqueras", 0, 1.75, 0.95, 0.45, true);
  jukebox(kit, 1, 16.85, 23.2, "left"); framed(kit, kit.at(1, 16.85, 25.2, "left"), "warning", 0, 1.3, 0.75, 1.07); shop(kit, 1);
  for (const b of [23, 25.5, 28, 30.5]) fringeLamp(kit, kit.at(1, 15.1, b, "front"), 0, 3.15, 0, CEILING[1], 0.24, T.rose);
  for (const [i, b] of [22.4, 24.6, 26.8].entries()) papelLine(kit, 1, [13.7, b], [16.8, b], 4.1, i * 3, 0.4, 0.12);
  for (const [x, b] of [[11.2, 24], [11.2, 29.8]] as const) wagonWheel(kit, 1, x, b, 3.3, CEILING[1], 0.45, T.gold);
}

function diningFloor(kit: Kit): void {
  const top = CEILING[2] - LEVEL[2], H = 3.35;
  bigCactus(kit, 2, 4.35, 14.4);
  boothRow(kit, 2, 0.25, 1.0, "right", 5, 2.1); boothRow(kit, 2, 0.25, 18.0, "right", 5, 2.1);
  const mural = kit.at(2, 0.25, 14.75, "right"); kit.card(mural, "desert", 0, 1.1, 0.03, 6.2, 3.1, T.lamplit, mural.mesh); mural.box(0, 1.02, 0.03, 6.36, 0.08, 0.08, T.gold); mural.box(0, 4.2, 0.03, 6.36, 0.08, 0.08, T.gold); for (const e of [-3.14, 3.14]) mural.box(e, 1.02, 0.03, 0.08, 3.26, 0.08, T.gold);
  banquette(kit, 2, kit.at(2, 0.25, 14.75, "right"), 5.2); for (const [i, b] of [13.0, 14.75, 16.5].entries()) tileTable(kit, kit.at(2, 1.3, b, "right"), 0.8, 0.66, 0.76, i + 1);
  for (const [i, [x, b]] of ([[4.4, 2.6], [4.4, 5.6], [4.4, 8.6], [4.4, 20.4], [4.4, 23.4], [4.4, 26.4], [7.2, 12.6], [7.2, 16.2], [7.2, 19.4]] as const).entries()) fourTop(kit, 2, x, b, i, [T.rose, T.hot, T.teal][i % 3]!);
  for (const [b, a, w2, h2] of [[6.6, "skull", 1.7, 1.73], [8.9, "honky", 2.0, 1.06], [10.6, "saddle", 0.7, 1.0]] as const) framed(kit, kit.at(2, 8.4, b, "left"), a, 0, 1.55, w2, h2, a === "honky", a === "honky" ? T.cream : T.gold); for (const [b, a] of [[29.0, "tequila"]] as const) framed(kit, kit.at(2, 8.4, b - 0.75, "left"), a, 0, 1.6, 0.55, 0.55, true, T.hot);
  for (const [b, r] of [[4.2, 1.1], [9.0, 0.85], [20.6, 1.1], [25.4, 0.95]] as const) wagonWheel(kit, 2, 4.4, b, H, top, r);
  for (const [i, b] of [2.0, 6.6, 11.0, 18.0, 22.8, 27.4].entries()) papelLine(kit, 2, [0.3, b], [8.35, b], top - 0.35, i, 0.52, 0.4);
  // Street end of 308: the bar, and tall tables at the windows.
  for (const [i, x] of [9.7, 12.3].entries()) barrel(kit, 2, x, 1.5, i + 1, 2); barrel(kit, 2, 12.4, 8.8, 3, 3); fourTop(kit, 2, 12.4, 5.2, 4, T.hot); framed(kit, kit.at(2, 8.8, 5.6, "right"), "bingo", 0.1, 1.5, 0.7, 1.0);
  for (const [i, b] of [2.4, 6.6, 9.6].entries()) papelLine(kit, 2, [8.85, b], [16.8, b], top - 0.35, i + 2, 0.52, 0.42);
  wagonWheel(kit, 2, 12.2, 5.0, H, top, 0.95, T.gold);
  // The balcony, with the garden mural behind it and the saddle out over the well.
  const wall = kit.at(2, 16.85, 16, "left"); banquette(kit, 2, wall, 7.6, T.hot, 1.25); for (const [i, x] of [-2.8, -0.95, 0.95, 2.8].entries()) tileTable(kit, wall.part([x, 0, 1.05]), 0.75, 0.6, 0.76, (i % 3) + 1); framed(kit, wall, "garden", -2.3, 1.75, 2.3, 2.3); framed(kit, wall, "skull", 2.3, 1.75, 2.3, 2.3); framed(kit, wall, "honky", 0, 2.1, 1.7, 0.9, true, T.cream);
  mirrorSaddle(kit, 2, 11.4, 15.0, 1.7, top); stringLights(kit, 2, [8.9, 11.2, 3.9], [13.8, 16.8, 3.9], 0.6, [T.bulb, T.hot]); stringLights(kit, 2, [13.8, 11.2, 3.9], [8.9, 16.8, 3.9], 0.6, [T.bulb, T.gold]);
  for (const [i, x] of spread([8.9, 13.7], 5).entries()) potted(kit, 2, x, 17.45, i, 0.8); for (const [i, x] of [10.4, 12.6].entries()) fourTop(kit, 2, x, 19.7, i + 3, T.teal);
  // Rose wall, and the foot of the next stair.
  roseWall(kit, 2, 11.6, 32.7, "front", 4.4, 2.75, top); potted(kit, 2, 14.7, 32.2, 1, 1.4); potted(kit, 2, 9.1, 29.4, 0, 1.3); banquette(kit, 2, kit.at(2, 8.8, 28.6, "right"), 0.9, T.rose, 1.1); wagonWheel(kit, 2, 11.7, 26.2, H, top, 0.9);
  for (const [i, x] of [10.4, 12.9].entries()) fourTop(kit, 2, x, 24.4, i + 6, T.rose);
  framed(kit, kit.at(2, 15.35, 27.5, "left"), "saddle", 0, 0.55, 0.75, 1.07); framed(kit, kit.at(2, 15.35, 29.2, "left"), "race", 0, 1.3, 0.8, 1.14);
  // Kitchen and restroom.
  kitchen(kit, 2, { x: [0.25, 4.23], b: [28.8, 32.7] }); framed(kit, kit.at(2, 1.7, 28.62, "front"), "cocina", 0, 2.45, 1.7, 0.95, true); for (const x of [1.0, 1.7, 2.4]) fringeLamp(kit, kit.at(2, x, 28.5, "front"), 0, 2.28, 0.02, 2.5, 0.1, T.gold);
  restroom(kit, 2, { x: [4.37, 8.4], b: [30.2, 32.7] }, 2, T.teal); sinks(kit, 2, 7.6, 32.7, "front", 1.4, "boots"); framed(kit, kit.at(2, 5.1, 28.62, "front"), "bano", 0, 1.7, 0.8, 0.42, true); fringeLamp(kit, kit.at(2, 6.3, 30.6, "front"), 0, 3.0, 0, top, 0.24, T.rose);
}

function topFloor(kit: Kit): void {
  const top = CEILING[3] - LEVEL[3];
  buildStage(kit, { ...STAGES[1]!, ceiling: top, glow: [1, 0.3, 0.6] });
  boothRow(kit, 3, 8.8, 4.2, "right", 3, 2.1, T.hot, -1);
  for (const [i, [x, b]] of ([[12.0, 11.9], [13.0, 15.2]] as const).entries()) barrel(kit, 3, x, b, i, 3);
  const club = kit.at(3, 8.8, 17.4, "right"); banquette(kit, 3, club, 5.2, T.hot, 1.35); for (const x of [-1.7, 0, 1.7]) tileTable(kit, club.part([x, 0, 1.15]), 0.8, 0.7, 0.62, 2); framed(kit, club, "desert", 0, 1.75, 2.6, 1.3, false, T.hot);
  const club2 = kit.at(3, 16.85, 19.2, "left"); banquette(kit, 3, club2, 5.6, T.violet, 1.35); for (const x of [-1.9, 0, 1.9]) tileTable(kit, club2.part([x, 0, 1.15]), 0.8, 0.7, 0.62, 3); framed(kit, club2, "tequila", 0, 1.7, 1.55, 1.55, true, T.hot);
  banquette(kit, 3, kit.at(3, 11.7, 32.7, "front"), 4.6, T.hot, 1.35); for (const x of [-1.3, 1.3]) tileTable(kit, kit.at(3, 11.7 + x, 31.6, "front"), 0.8, 0.7, 0.62, 1); framed(kit, kit.at(3, 11.7, 32.7, "front"), "garden", 0, 1.7, 1.75, 1.75); jukebox(kit, 3, 8.8, 30.6, "right"); poolTable(kit, 3, 12.5, 27.2); for (const x of [11.8, 13.2]) fringeLamp(kit, kit.at(3, x, 27.2, "front"), 0, 2.2, 0, top, 0.3); potted(kit, 3, 14.7, 24.6, 2, 1.7); potted(kit, 3, 9.2, 24.9, 0, 1.4);
  for (const [i, b] of [11, 14, 17, 20, 23, 26, 29].entries()) papelLine(kit, 3, [8.85, b], [16.8, b], top - 0.2, i, 0.5, 0.35); for (const [b, r] of [[17.6, 0.9], [22.8, 0.9]] as const) wagonWheel(kit, 3, 12.6, b, 2.95, top, r, T.hot);
  for (const [i, a] of [[8.9, 4.2, 16.8, 9.6], [16.8, 4.2, 8.9, 9.6], [8.9, 10.2, 16.8, 10.2]].entries()) stringLights(kit, 3, [a[0]!, a[1]!, top - 0.25], [a[2]!, a[3]!, top - 0.25], 0.35, [T.hot, T.violet, T.bulb].slice(i % 2));
  // Behind the deck: the museum, then the blue room.
  museum(kit, 3, { x: [0.25, 8.4], b: [9.8, 20.3] }); for (const [b, r] of [[12.6, 0.7], [17.4, 0.7]] as const) wagonWheel(kit, 3, 4.6, b, 2.95, top, r, T.gold); for (const [x, b, a] of [[8.4, 10.7, "boot"], [8.4, 19.4, "school"]] as const) framed(kit, kit.at(3, x, b, "left"), a, 0, 1.3, 0.8, 1.14);
  birdcage(kit, 3, 4.35, 26.4, top); for (const e of [2.55, 6.05]) { const drape = kit.at(3, e, 20.55, "back"); for (const i of range(7)) drape.box((e < 4 ? -1 : 1) * (0.06 * i), 0, 0.05 + (i % 2) * 0.04, 0.07, 3.0, 0.06, T.velvet); } kit.at(3, 4.3, 20.58, "back").box(0, 3.0, 0.06, 5.0, 0.08, 0.1, T.gold);
  for (const [i, [x, b]] of ([[1.3, 22.6], [7.2, 22.6]] as const).entries()) { tileTable(kit, kit.at(3, x, b, "front"), 0.8, 0.8, 0.76, i + 2); for (const [k, d] of [[0, 0.72], [2, -0.72]] as const) chair(kit, 3, kit.at(3, x, b + d, k ? "back" : "front"), T.velvet); }
  for (const [x, b] of [[1.5, 24.4], [7.2, 24.4], [1.5, 28.4], [7.2, 28.4]] as const) fringeLamp(kit, kit.at(3, x, b, "front"), 0, 2.55, 0, top, 0.3, T.velvet);
  potted(kit, 3, 0.8, 21.2, 3, 1.4); potted(kit, 3, 7.9, 21.2, 1, 1.4);
}

function lights(kit: Kit): void {
  const warm = [1, 0.8, 0.62] as const, pink = [1, 0.42, 0.66] as const, violet = [0.72, 0.38, 1] as const, deep = [0.66, 0.22, 1] as const, blue = [0.45, 0.62, 1] as const;
  for (const [f, x, b, up, c, r, i] of [
    [1, 11.2, 18.6, 2.6, deep, 9, 2.3], [1, 11.4, 14.8, 3.4, deep, 12, 2.0], [1, 14.6, 7.6, 3.3, pink, 9, 0.75], [1, 14.9, 15.0, 3.3, deep, 8, 0.9], [1, 12.4, 2.8, 3.4, warm, 9, 0.9], [1, 15.2, 25.4, 3.3, warm, 9, 0.75], [1, 11.2, 26.9, 3.7, warm, 9, 0.8], [1, 14.9, 30.6, 3.4, pink, 7, 0.7], [1, 7.7, 3.4, 3.2, pink, 8, 0.8],
    [2, 4.4, 4.0, 3.3, warm, 11, 0.8], [2, 4.4, 11.6, 3.9, warm, 11, 0.7], [2, 4.6, 18.4, 3.9, pink, 11, 0.7], [2, 4.4, 25.2, 3.3, warm, 11, 0.8], [2, 13.2, 5.6, 3.4, pink, 11, 0.8], [2, 13.6, 16.0, 3.7, warm, 11, 0.8], [2, 12.0, 27.4, 3.4, warm, 11, 0.95], [2, 4.4, 30.8, 3.2, warm, 8, 0.8],
    [3, 11.4, 2.6, 2.9, pink, 9, 0.9], [3, 11.7, 7.2, 2.5, violet, 9, 1.0], [3, 15.0, 9.8, 2.8, pink, 8, 0.7], [3, 12.6, 17.6, 2.8, pink, 10, 0.75], [3, 12.6, 27.4, 2.8, warm, 11, 0.8], [3, 4.6, 14.6, 2.9, warm, 10, 0.95], [3, 4.4, 24.0, 1.9, blue, 10, 1.0], [3, 4.4, 30.2, 2.7, blue, 9, 1.0],
  ] as const) kit.light(f as FloorId, x, b, up, c, r, i);
}

export interface CasaRosaBuild extends PlanInteriorBuild { blockers: Kit["blockers"] }

export function buildCasaRosa(): CasaRosaBuild {
  const kit = new Kit();
  buildShell(kit);
  for (const b of BARS) buildBar(kit, { ...b, ...SIGNS[b.id]! }, CEILING[b.floor] - LEVEL[b.floor]);
  streetFloor(kit); rearHall(kit); diningFloor(kit); topFloor(kit); lights(kit);
  buildStreetView(kit);

  const building = (id: ExitId): string => (id === "front" ? CASA_LOT : CANDY_LOT);
  const exits = EXITS.map((e): BuildingEntrance => { const [x, z] = toWorld(e.x, e.b), [x2, z2] = toWorld(e.x + AHEAD[e.face][0], e.b + AHEAD[e.face][1]); return { building: building(e.id), name: e.name, x, y: R.elevation + LEVEL[e.floor], z, nx: x2 - x, nz: z2 - z, width: e.width, height: e.height }; });
  const inside = (id: ExitId): BuildingEntrance => exits[EXITS.findIndex((e) => e.id === id)]!;
  const { 1: ground, 2: second, 3: third } = kit.floors;
  return {
    ...ground, walk: kit.walk, clear: kit.clear, backdrop: kit.street, blockers: kit.blockers, exits,
    storeys: [{ id: "2", y: LEVEL[2], ...second }, { id: "3", y: LEVEL[3], ...third }],
    isolateLights: true, // the well over the stage shows two floors at once
    decals: { mesh: kit.bright, size: SHEET, paint: paintCasaRosa, surfaceFinish: "all" },
    screens: [ticker(kit), ball(kit), danceFloor()],
    outsideFor: (exit, doors) => { const id = EXITS[exits.indexOf(exit)]?.id; return doors.find((d) => exitFor(d) === id); },
    spawn: (outside) => { const e = inside(exitFor(outside)); return { x: e.x + e.nx * R.spawnStep, y: e.y, z: e.z + e.nz * R.spawnStep, yaw: Math.atan2(e.nx, e.nz) }; },
  };
}
export const buildCasaRosaInterior = (): PlanInteriorBuild => buildCasaRosa();

type Screens = NonNullable<PlanInteriorBuild["screens"]>[number];
/** The moving line of lights over the way out. */
function ticker(kit: Kit): Screens {
  const mesh = emptyMesh(), s = kit.at(1, 12.85, 0.42, "back"), w = 4.7, y = CEILING[1] - 0.32, n: V = [s.point([0, 0, 1])[0] - s.at[0], 0, s.point([0, 0, 1])[2] - s.at[2]];
  s.box(0, y - 0.03, -0.04, w + 0.08, 0.3, 0.07, T.ink); quad(mesh, ([[w / 2, y], [-w / 2, y], [-w / 2, y + 0.24], [w / 2, y + 0.24]] as const).map(([x, h]) => s.point([x, h, 0.01])), n, [0, 0.55]);
  return { id: "Ticker", mesh, width: R.ticker.size[0], height: R.ticker.size[1], scroll: R.ticker.scroll, paint: paintTicker };
}
function danceFloor(): Screens {
  const mesh = emptyMesh(); quad(mesh, ([[10.4, 4.1], [14.0, 4.1], [14.0, 9.9], [10.4, 9.9]] as const).map(([x, b]): V => { const [wx, wz] = toWorld(x, b); return [wx, LEVEL[3] + 0.012, wz]; }), [0, 1, 0], [0, 1]);
  return { id: "DanceFloor", mesh, width: R.danceFloor.px, height: R.danceFloor.px, fps: R.danceFloor.fps, paint: paintDanceFloor };
}
/** The mirror ball: its picture slides round it, which looks the same as turning. */
function ball(kit: Kit): Screens {
  const mesh = emptyMesh(), s = kit.at(3, 12.1, 7.0, "front", 2.75), r = R.ball.radius, N = 28, M = 16, top = CEILING[3] - LEVEL[3] - 2.75;
  s.box(0, r, 0, 0.015, top - r, 0.015, T.frost); s.lathe(0, r - 0.02, 0, [[0.06, 0], [0.05, 0.06], [0, 0.07]], 10, T.frost);
  const id = range(M + 1).map((j) => range(N + 1).map((i) => { const a = (i / N) * Math.PI * 2, t = (j / M) * Math.PI, n: V = [Math.sin(t) * Math.sin(a), -Math.cos(t), Math.sin(t) * Math.cos(a)]; return { n, v: vert(mesh, s.point([n[0] * r, n[1] * r, n[2] * r]), n, [(i / N) * 2, j / M], [1, 1, 1, 1]) }; }));
  for (const j of range(M)) for (const i of range(N)) { const [a, b, c, d] = [id[j]![i]!, id[j]![i + 1]!, id[j + 1]![i + 1]!, id[j + 1]![i]!], p = (k: number): V => [mesh.positions[k * 3]! - s.at[0], mesh.positions[k * 3 + 1]! - s.at[1], mesh.positions[k * 3 + 2]! - s.at[2]], n = p(c.v); if (j) tri(mesh, a.v, b.v, c.v, n); if (j < M - 1) tri(mesh, a.v, c.v, d.v, n); else tri(mesh, a.v, b.v, d.v, p(d.v)); }
  return { id: "MirrorBall", mesh, width: R.ball.size[0], height: R.ball.size[1], scroll: R.ball.scroll, paint: paintBall };
}
function quad(m: ReturnType<typeof emptyMesh>, q: readonly V[], n: V, u: readonly [number, number]): void {
  const uv = [[u[0], 0], [u[1], 0], [u[1], 1], [u[0], 1]] as const, ids = q.map((p, i) => vert(m, p, n, [...uv[i]!], [1, 1, 1, 1])); tri(m, ids[0]!, ids[1]!, ids[2]!, n); tri(m, ids[0]!, ids[2]!, ids[3]!, n);
}
