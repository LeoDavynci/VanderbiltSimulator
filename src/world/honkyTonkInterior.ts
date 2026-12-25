// The inside of Honky Tonk Central at 4th and Broadway: three floors, a stage and a long bar on each, balconies you can lean on, one mechanical bull.
// It is run like a railway station, because of the name. This file says what stands where; the plan is shared/honkyTonkPlan.ts, the walls and stairs
// src/world/honkyTonk/shell.ts, and the things themselves are in the files beside it.
import { ANNEX_LOT, AVENUE, BARS, BAYS, CEILING, CENTRAL_LOT, EXITS, LEVEL, STAGES, toWorld, WELL, type ExitId, type FloorId } from "../../shared/honkyTonkPlan";
import { LOTS } from "../../shared/broadway/lots";
import type { BuildingEntrance } from "./buildingEntrances";
import { emptyMesh, tri, vert, type MeshData, type V } from "./buildingGeometry";
import { buildBar, stool, type BarSpec } from "./honkyTonk/bar";
import { bench, fan, fourTop, framed, hayBale, highTable, shadeLamp, stringLights, television, trunk, wagonWheel, windowCounter, windowNeon } from "./honkyTonk/furniture";
import { AHEAD, Kit, R, range, spread, T, WHITE } from "./honkyTonk/kit";
import { paintDepartures, paintKick, paintTrain } from "./honkyTonk/live";
import { NEONS, paintHonkyTonk, POSTERS, SHEET } from "./honkyTonk/print";
import { buildShell } from "./honkyTonk/shell";
import { bullRing, cornhole, coveredWagon, diningCar, greenRoom, jukebox, kitchen, lostLuggage, luggageCart, poolTable, restroom, ticketBooth } from "./honkyTonk/showpieces";
import { buildStage } from "./honkyTonk/stage";
import { buildStreetView } from "./honkyTonk/streetView";
import type { PlanInteriorBuild } from "./planInterior";

/** The two lots with doors into the bar, and the names of those doors. */
export const HONKY_TONK_DOORS: Readonly<Record<string, readonly string[]>> = Object.fromEntries([CENTRAL_LOT, ANNEX_LOT].map((id) => { const l = LOTS.find((q) => q.id === id)!; return [id, l.doors.map((d) => d.name ?? l.name)]; }));
/** Which inside door belongs to an outside one. */
export const exitFor = (door: Pick<BuildingEntrance, "building">): ExitId => (door.building === ANNEX_LOT ? "side" : "front");

const BAR_LOOKS: Readonly<Record<string, Omit<BarSpec, "floor" | "x" | "b" | "face" | "length">>> = {
  main: { front: "planks", sign: "track1", signSize: [2.7, 0.9], signUp: 3.05, neons: ["pickup", "regret", "howdy", "cold", "banjo", "gravy"], tone: T.oxblood, glow: [1, 0.55, 0.2], top: T.oak, seat: T.red },
  diner: { front: "carriage", sign: "track2", signSize: [2.4, 0.8], signUp: 2.96, neons: ["mule", "bootwater", "open", "pickup", "cold"], tone: T.teal, glow: [0.3, 0.8, 1], top: T.cream, seat: T.teal },
  loft: { front: "barn", sign: "track3", signSize: [2.4, 0.8], signUp: 2.98, neons: ["gravy", "banjo", "music", "mule"], tone: T.walnut, glow: [0.72, 0.4, 1], top: T.pine, seat: T.leather },
};
const clear = (f: FloorId): number => CEILING[f] - LEVEL[f];

/** Posters pasted along a wall, a little crooked in their order if not in their frames. */
function posters(kit: Kit, floor: FloorId, x: number, b: number, face: "front" | "back" | "left" | "right", n: number, from: number, y = 1.25, w = 0.62): void { const s = kit.at(floor, x, b, face); for (const [i, dx] of spread([(-n * (w + 0.16)) / 2, (n * (w + 0.16)) / 2], n).entries()) framed(kit, s, POSTERS[(from + i) % POSTERS.length]!, dx, y + (i % 2) * 0.05, w, w * 1.43); }
/** Neon in the windows of 4th Avenue and the front, one to a window. */
function windows(kit: Kit, floor: FloorId, avenue: readonly number[], front: readonly number[], from: number, y: number): void { for (const [i, b] of avenue.entries()) windowNeon(kit, kit.at(floor, 21.05, b, "left"), NEONS[(from + i) % NEONS.length]!, (i % 2 ? -1 : 1) * 0.62, y); for (const [i, x] of front.entries()) windowNeon(kit, kit.at(floor, x, 0.3, "back"), NEONS[(from + 5 + i) % NEONS.length]!, 0.45, y); }

function streetFloor(kit: Kit): void {
  const top = clear(1);
  buildStage(kit, { ...STAGES[0]!, ceiling: 4.95, glow: T.amber, drum: T.red, front: "planks", lamps: [T.hot, T.amber, T.ice, T.amber] });
  // The name in lights hangs in the well over the band, on chains from the ceiling two floors up.
  const sign = kit.at(1, 17.7, 12.35, "left", 5.35); sign.box(0, -0.06, -0.06, 4.8, 2.0, 0.12, T.ink); sign.box(0, -0.1, -0.06, 4.9, 0.05, 0.16, T.brass); sign.box(0, 1.93, -0.06, 4.9, 0.05, 0.16, T.brass); kit.card(sign, "central", 0, 0, 0.005, 4.7, 1.88); for (const e of [-1.9, 1.9]) sign.box(e, 1.95, -0.06, 0.03, CEILING[2] - 7.3, 0.03, T.iron); const truss = kit.at(1, 17.5, 12.35, "left"); for (const e of [-2.7, 2.7]) truss.box(e, 4.65, 0, 0.03, CEILING[2] - 4.65, 0.03, T.iron);
  ticketBooth(kit, 1, 16.7, 4.7, "left"); luggageCart(kit, 1, 11.1, 4.9, "right");
  windowCounter(kit, 1, kit.at(1, 9.5, 0.3, "back"), 2.9, 0, T.red); windowCounter(kit, 1, kit.at(1, 17.7, 0.3, "back"), 6.1, 1, T.red); windowCounter(kit, 1, kit.at(1, 21.05, 6.6, "left"), 2.6, 3, T.red); windowCounter(kit, 1, kit.at(1, 21.05, 18.3, "left"), 2.8, 0, T.red); windowCounter(kit, 1, kit.at(1, 21.05, 22.1, "left"), 2.6, 1, T.red);
  windows(kit, 1, AVENUE, [9.5, 16.0, 19.7, 1.25, 6.25], 0, 2.35);
  for (const [i, [x, b, n]] of ([[14.6, 7.0, 3], [12.3, 18.3, 4], [15.1, 18.2, 3], [17.9, 18.9, 4], [12.0, 21.6, 3], [15.4, 21.6, 4], [18.4, 21.9, 3]] as const).entries()) highTable(kit, 1, x, b, i, n, i % 2 ? T.red : T.leather);
  lostLuggage(kit, 1, 7.7, 25.6, "right");
  const doors = kit.at(1, 12.2, 27.92, "front"); for (const [x, art] of [[10.75, "boots"], [13.55, "hats"]] as const) framed(kit, kit.at(1, x, 27.92, "front"), art, 0, 2.42, 1.2, 0.63, true); framed(kit, doors, "capacity", 0, 1.4, 0.8, 0.4, true); posters(kit, 1, 15.4, 27.92, "front", 2, 4, 1.3, 0.72);
  restroom(kit, 1, { x: [7.7, 12.08], b: [28.08, 34.7] }, 4, T.oxblood, "right"); restroom(kit, 1, { x: [12.22, 16.52], b: [28.08, 34.7] }, 4, T.teal, "left");
  const hall = kit.at(1, 16.68, 30.9, "right"); framed(kit, hall, "map", 0, 1.0, 3.6, 1.8, false, T.brass); jukebox(kit, 1, 18.2, 34.7, "front"); posters(kit, 1, 17.35, 34.7, "front", 1, 7); trunk(kit, 1, 17.2, 28.7, "right", 1);
  // The narrow building: Kevin in his ring under the painted train, then the way to the kitchen hatch.
  bullRing(kit, 1, 3.75, 9.1, 2.15); const mural = kit.at(1, 0.25, 6.6, "right"); framed(kit, mural, "loco", 0, 1.05, 6.2, 3.1, false, T.brass); framed(kit, kit.at(1, 7.3, 8.4, "left"), "bull", 0, 1.05, 1.0, 1.4, true, T.oxblood); posters(kit, 1, 7.3, 11.6, "left", 3, 0, 1.3, 0.72);
  for (const [i, b] of [2.0, 3.3, 4.6].entries()) trunk(kit, 1, 0.65, b, "right", i); trunk(kit, 1, 6.9, 13.7, "left", 3); trunk(kit, 1, 6.9, 14.9, "left", 2);
  for (const [i, [x, b, n]] of ([[4.4, 14.4, 3], [4.8, 17.4, 3], [4.6, 20.4, 3]] as const).entries()) highTable(kit, 1, x, b, i + 3, n, T.leather, T.pine);
  television(kit, kit.at(1, 7.3, 17.6, "left"), 2.35, "map", 1.4); posters(kit, 1, 7.3, 17.6, "left", 3, 8, 1.2, 0.62);
  kitchen(kit, 1, { x: [0.25, 7.3], b: [23.48, 27.7] }); const hatch = kit.at(1, 2.6, 23.32, "front"); framed(kit, hatch, "kitchen", 0, 2.72, 1.9, 0.86, true, T.oxblood); framed(kit, kit.at(1, 4.95, 23.32, "front"), "menu2", 0, 1.0, 0.72, 1.01); hatch.box(0, 1.0, 0.25, 3.7, 0.06, 0.5, T.oak); kit.block(hatch, [-1.85, 1.85], [0, 0.5], 0, 1.1); for (const x of [-1.2, 0, 1.2]) shadeLamp(kit, hatch, x, 2.52, 0.55, top, T.oxblood, 0.17);
  // Overhead and on the walls.
  for (const b of [5.6, 19.75]) framed(kit, kit.at(1, 7.7, b, "right"), b < 10 ? "band1" : "band2", 0, 1.5, 0.58, 0.83);
  for (const [x, b] of [[14.6, 6.9], [13.6, 21.4], [17.6, 20.4]] as const) wagonWheel(kit, 1, x, b, 3.25, top, 0.78); for (const [i, [x, b]] of ([[10.4, 2.9], [3.75, 3.4], [4.7, 16.2], [4.7, 20.6], [10.6, 25.6], [14.6, 25.8]] as const).entries()) fan(kit, 1, x, b, 3.55, top, i * 0.5);
  for (const [i, b] of [6.2, 9.1, 12].entries()) stringLights(kit, 1, [0.3, b, top - 0.25], [7.25, b + (i % 2 ? -1 : 1), top - 0.25], 0.4, [T.bulb, T.hot, T.bulb, T.ice]); stringLights(kit, 1, [13.4, 9, 4.2], [17.3, 15.8, 4.25], 0.3); stringLights(kit, 1, [13.4, 15.8, 4.2], [17.3, 9, 4.25], 0.3); for (const b of [17.4, 19.8, 22.6, 25]) stringLights(kit, 1, [11.8, b, top - 0.2], [21, b + 0.6, top - 0.2], 0.45, [T.bulb]);
  for (const b of range(12)) kit.at(1, 3.75, 1.4 + b * 1.9, "front", top - 0.2).box(0, 0, 0, 7.0, 0.2, 0.09, T.walnut); for (const b of range(9)) kit.at(1, 16.4, 17.1 + b * 1.9, "front", top - 0.2).box(0, 0, 0, 9.2, 0.2, 0.09, T.walnut); // joists
}

function diningFloor(kit: Kit): void {
  const top = clear(2);
  buildStage(kit, { ...STAGES[1]!, ceiling: top + 0.1, glow: T.ice, drum: T.teal, front: "steel", lamps: [T.ice, T.violet, T.amber, T.ice] });
  const back = kit.at(2, 11.2, 34.7, "front"); for (const i of range(33)) back.box(-3.1 + i * 0.194, 0.5, 0.07 + (i % 2) * 0.05, 0.13, 2.9, 0.07, i % 2 ? T.oxblood : [0.36, 0.08, 0.08]); back.box(0, 3.4, 0.12, 6.4, 0.1, 0.16, T.brass); back.box(0, 1.98, 0.2, 2.1, 1.08, 0.06, T.ink); kit.card(back, "music", 0, 2.02, 0.235, 2.0, 0.98);
  diningCar(kit, 2, 21.05, 0.75, 3, 2.45); diningCar(kit, 2, 21.05, 16.55, 3, 2.4);
  for (const b of [AVENUE[2], AVENUE[3]]) windowNeon(kit, kit.at(2, 21.05, b, "left"), b === AVENUE[2] ? "howdy" : "regret", 0.5, 2.1); for (const [i, x] of [2.05, 5.45].entries()) windowNeon(kit, kit.at(2, x, 0.3, "back"), i ? "bootwater" : "mule", 0.3, 2.0, 0.95);
  windowCounter(kit, 2, kit.at(2, 13.2, 12.35, "left"), 6.2, 1, T.teal); // a ledge along the rail, for watching the band from above
  for (const [i, [x, b]] of ([[9.8, 6.5], [15.9, 6.3], [10.1, 18.2], [13.0, 20.3], [16.4, 18.4], [16.2, 21.9], [10.0, 24.6], [15.4, 25.2]] as const).entries()) fourTop(kit, 2, x, b, i, i % 2 ? T.teal : T.oak);
  for (const [i, [x, b, n]] of ([[5.4, 5.7, 3], [5.5, 11.0, 2], [5.2, 16.2, 3], [4.6, 19.4, 3], [12.9, 23.4, 3], [9.0, 27.6, 3], [15.9, 28.0, 3], [18.4, 23.6, 2]] as const).entries()) highTable(kit, 2, x, b, i + 2, n, T.teal, T.chrome);
  for (const [i, [x, b]] of ([[12.2, 2.0], [13.3, 2.0]] as const).entries()) trunk(kit, 2, x, b, "front", i); framed(kit, kit.at(2, 13.05, 0.3, "back"), "menu2", 0, 0.9, 1.0, 1.4);
  for (const x of BAYS) { const s = kit.at(2, x, -0.42, "front"); for (const e of [-1.3, 1.3]) { stool(s, e, 0, 0.76, T.teal); kit.seat(2, s, e, 0, 0.77, "chair"); } }
  restroom(kit, 2, { x: [0.25, 3.73], b: [23.48, 27.7] }, 3, T.teal, "right"); restroom(kit, 2, { x: [3.87, 7.3], b: [23.48, 27.7] }, 3, T.oxblood, "left"); for (const [x, a] of [[2.75, "windowSeat"], [4.85, "aisleSeat"]] as const) framed(kit, kit.at(2, x, 23.32, "front"), a, 0, 2.42, 1.0, 0.6, true, T.chrome); posters(kit, 2, 6.4, 23.32, "front", 1, 3, 1.3); posters(kit, 2, 1.2, 23.32, "front", 1, 10, 1.3);
  posters(kit, 2, 7.7, 25.6, "right", 4, 5, 1.3, 0.72); framed(kit, kit.at(2, 7.7, 28.9, "right"), "loco", 0, 1.2, 2.2, 1.1); framed(kit, kit.at(2, 17.6, 34.7, "front"), "map", 0, 1.1, 2.4, 1.2, false, T.brass); posters(kit, 2, 15.4, 34.7, "front", 2, 1, 1.2);
  television(kit, kit.at(2, 7.3, 6.1, "left"), 2.2, "moon", 1.3); television(kit, kit.at(2, 7.3, 17.6, "left"), 2.2, "map", 1.3); posters(kit, 2, 7.3, 17.4, "left", 3, 6, 1.0, 0.62);
  for (const [i, [x, b]] of ([[10.2, 3.4], [15.4, 3.6], [10.4, 11.2], [11.4, 19.2], [15.6, 20.2], [12.4, 26.6], [4.9, 8.5], [4.9, 13.4], [4.6, 20]] as const).entries()) fan(kit, 2, x, b, 3.0, top, i * 0.7);
  for (const [i, b] of [17.2, 19.6, 22, 24.4, 27].entries()) stringLights(kit, 2, [7.8, b, top - 0.2], [i < 3 ? 18.6 : 20.9, b, top - 0.2], 0.35, [T.bulb, T.ice]);
  luggageCart(kit, 2, 16.0, 31.6, "right"); for (const [i, [x, b]] of ([[8.2, 26.9], [20.5, 25.6]] as const).entries()) trunk(kit, 2, x, b, i ? "left" : "right", i + 1);
  // Iron beams and a duct over the main room, for the bulbs to hang from.
  for (const b of spread([0.6, 34.4], 11)) if (b < 8.6 || b > 16.1) kit.at(2, 14.35, b, "front", top - 0.24).box(0, 0, 0, 13.3, 0.24, 0.12, T.iron); const duct = kit.at(2, 9.0, 0, "back"); duct.limb([[0, top - 0.52, 1, 0.23], [0, top - 0.52, 30, 0.23]], 14, T.steel); for (const b of range(13)) duct.limb([[0, top - 0.52, 1.6 + b * 2.3, 0.245], [0, top - 0.52, 1.66 + b * 2.3, 0.245]], 14, T.iron);
  // A roof of carriage ribs over the bar side.
  for (const b of spread([0.4, 23.2], 12)) { const s = kit.at(2, 3.78, b, "front"); s.limb(range(11).map((i): [number, number, number, number] => { const a = (i / 10) * Math.PI; return [-Math.cos(a) * 3.5, 2.85 + Math.sin(a) * 0.98, 0, 0.045]; }), 5, T.railcar); } for (const x of [1.9, 3.78, 5.65]) kit.at(2, x, 11.8, "front").box(0, x === 3.78 ? 3.8 : 3.62, 0, 0.05, 0.05, 22.8, T.brass);
}

function loftFloor(kit: Kit): void {
  const top = clear(3);
  buildStage(kit, { ...STAGES[2]!, ceiling: top - 0.35, glow: T.violet, drum: T.plum, front: "hay", lamps: [T.violet, T.hot, T.amber, T.violet] });
  windows(kit, 3, AVENUE, [2.05, 5.45], 3, 2.15);
  const steps = kit.at(3, 13.2, 11.1, "right"); kit.sheet(steps, "steps", [[-3.2, 0.006, 0], [3.2, 0.006, 0], [3.2, 0.006, 3.56], [-3.2, 0.006, 3.56]], [0, 1, 0], WHITE, kit.floors[3].detail);
  // Bales in two steps under the painted night, facing the band.
  for (const i of range(9)) { const b = 7.0 + i * 1.06; hayBale(kit, 3, 8.05, b, "right", i, 0, false); hayBale(kit, 3, 8.05, b + 0.05, "right", i + 20, 0.44); hayBale(kit, 3, 8.95, b + 0.1, "right", i + 9); }
  framed(kit, kit.at(3, 7.7, 11.3, "right"), "moon", 0, 1.42, 5.0, 2.48, false, T.walnut);
  for (const [i, [x, b, n]] of ([[11.4, 6.9, 3], [11.3, 11.0, 2], [11.4, 15.6, 3], [9.8, 26.2, 4], [12.4, 27.6, 3], [15.2, 26.4, 3], [15.3, 29.6, 3], [9.4, 30.0, 3], [16.2, 4.4, 4], [19.4, 4.8, 3], [19.4, 17.4, 3], [19.6, 20.6, 3]] as const).entries()) highTable(kit, 3, x, b, i, n, i % 2 ? T.leather : T.plum, T.pine);
  coveredWagon(kit, 3, 14.2, 20.4, "front"); hayBale(kit, 3, 11.4, 21.0, "right", 40); hayBale(kit, 3, 16.9, 22.6, "front", 41);
  windowCounter(kit, 3, kit.at(3, 21.05, 22.1, "left"), 2.6, 2, T.plum); for (const [i, b] of [28.4, 29.6, 30.8].entries()) trunk(kit, 3, 20.6, b, "left", i); posters(kit, 3, 21.05, 29.6, "left", 4, 2, 1.25, 0.72);
  for (const x of BAYS) { const s = kit.at(3, x, -0.42, "front"); for (const e of [-1.4, 0, 1.4]) { stool(s, e, 0, 0.76, T.plum); kit.seat(3, s, e, 0, 0.77, "chair"); } } framed(kit, kit.at(3, 13.05, 0.3, "back"), "menu", 0, 0.9, 1.0, 1.41);
  // Games in the narrow building, and the green room behind them.
  poolTable(kit, 3, 3.75, 5.4, "front"); for (const e of [-0.55, 0.55]) shadeLamp(kit, kit.at(3, 3.75 + e, 5.4, "front"), 0, 2.15, 0, top, T.green, 0.28); cornhole(kit, 3, 2.3, 10.8, 18.8); cornhole(kit, 3, 4.1, 10.8, 18.8);
  bench(kit, 3, kit.at(3, 7.3, 11.6, "left"), 4.6, T.plum, 1.05); posters(kit, 3, 7.3, 11.6, "left", 5, 5, 1.35, 0.7); framed(kit, kit.at(3, 0.25, 14.8, "right"), "quilt", 0, 0.95, 2.3, 2.3, false, T.pine); framed(kit, kit.at(3, 0.25, 11.6, "right"), "band3", 0, 1.3, 0.9, 1.29); framed(kit, kit.at(3, 0.25, 18.0, "right"), "band4", 0, 1.3, 0.9, 1.29); jukebox(kit, 3, 7.3, 17.4, "left"); jukebox(kit, 3, 16.0, 24.7, "front"); for (const i of range(5)) { const s = kit.at(3, 0.25, 4.4 + i * 0.12, "right"); s.limb([[0, 0.5, 0.06, 0.014], [0, 1.95, 0.05, 0.006]], 5, T.pine); } kit.at(3, 0.25, 4.65, "right").box(0, 0.9, 0.06, 0.8, 0.08, 0.1, T.walnut); // cues
  greenRoom(kit, 3, { x: [0.25, 7.3], b: [23.48, 27.7] }); framed(kit, kit.at(3, 3.8, 23.32, "front"), "green", 0, 2.4, 1.0, 0.71, true, T.green); posters(kit, 3, 1.6, 23.32, "front", 2, 9, 1.25); posters(kit, 3, 6.0, 23.32, "front", 2, 0, 1.25);
  // Rafters: a truss every few meters, bulbs slung between them, wheels of lamps.
  for (const [x, w, from, to] of [[3.78, 7.0, 1.6, 27], [14.38, 13.3, 1.6, 34]] as const) for (const b of spread([from, to], Math.round((to - from) / 3.3))) { const s = kit.at(3, x, b, "front"), y = 3.25, h = top - y - 0.02; s.box(0, y, 0, w, 0.2, 0.18, T.pine); for (const k of [0.25, 0.5, 0.75]) s.box(-w / 2 + w * k, y + 0.2, 0, 0.14, h - 0.2, 0.14, T.pine); for (const e of [-1, 1]) for (const [a, c] of [[0.02, 0.25], [0.5, 0.25]] as const) s.limb([[e * w * (0.5 - a), y + (a === 0.02 ? 0.14 : 0.2), 0, 0.06], [e * w * (0.5 - c), y + h, 0, 0.06]], 4, T.pine); }
  for (const [i, b] of [6, 9, 12, 15, 18.4, 22, 26, 30].entries()) stringLights(kit, 3, [7.8, b, 3.7], [21, b + (i % 2 ? 1 : -1), 3.7], 0.5, [T.bulb, T.bulb, T.violet]); for (const b of [9.6, 13, 16.6, 20]) stringLights(kit, 3, [0.3, b, 3.6], [7.25, b, 3.6], 0.35); for (const [x, b, r] of [[14.6, 11, 1.05], [13.4, 27.6, 0.85], [16.6, 4.6, 0.8]] as const) wagonWheel(kit, 3, x, b, 2.95, top, r); for (const [i, b] of [14.6, 20.6].entries()) fan(kit, 3, 3.8, b, 2.95, top, i);
}

function lights(kit: Kit): void {
  const warm = [1, 0.82, 0.62] as const, amber = [1, 0.62, 0.3] as const, red = [1, 0.4, 0.28] as const, ice = [0.55, 0.82, 1] as const, violet = [0.74, 0.45, 1] as const;
  for (const [f, x, b, up, c, r, i] of [
    [1, 16.0, 12.4, 4.0, amber, 10, 1.25], [1, 11.2, 9.0, 3.5, warm, 10, 0.85], [1, 11.2, 16.6, 3.5, amber, 10, 0.85], [1, 14.6, 3.6, 3.6, warm, 11, 0.95], [1, 15.6, 20.6, 3.5, warm, 11, 0.9], [1, 14.2, 26.4, 3.4, warm, 10, 0.8], [1, 3.75, 8.2, 3.6, red, 11, 1.05], [1, 4.4, 19.4, 3.5, warm, 11, 0.95], [1, 12.1, 31.0, 3.8, warm, 10, 0.9],
    [2, 15.0, 4.2, 3.2, warm, 11, 0.95], [2, 11.0, 11.8, 3.2, warm, 10, 0.85], [2, 18.4, 12.4, 2.9, amber, 9, 0.8], [2, 4.4, 6.4, 3.0, ice, 11, 0.95], [2, 4.6, 14.6, 3.0, warm, 10, 0.85], [2, 12.4, 20.2, 3.2, warm, 11, 0.95], [2, 17.4, 23.4, 3.0, warm, 10, 0.8], [2, 11.2, 29.6, 2.9, ice, 9, 1.1], [2, 3.8, 24.6, 3.3, warm, 8, 0.9],
    [3, 15.4, 11.0, 2.9, violet, 10, 1.15], [3, 10.4, 11.0, 3.0, warm, 10, 0.85], [3, 14.6, 3.8, 3.0, warm, 11, 0.9], [3, 14.0, 18.6, 3.0, warm, 10, 0.85], [3, 12.4, 28.6, 3.0, violet, 11, 1.0], [3, 18.8, 27.0, 3.0, warm, 10, 0.85], [3, 3.8, 5.6, 2.9, warm, 10, 0.95], [3, 3.8, 15.4, 3.0, warm, 11, 0.9], [3, 3.8, 25.4, 3.0, warm, 8, 0.9],
  ] as const) kit.light(f as FloorId, x, b, up, c, r, i);
}

export interface HonkyTonkBuild extends PlanInteriorBuild { blockers: Kit["blockers"] }
export function buildHonkyTonk(): HonkyTonkBuild {
  const kit = new Kit(); buildShell(kit);
  for (const b of BARS) buildBar(kit, { ...b, ...BAR_LOOKS[b.id]! }, clear(b.floor));
  streetFloor(kit); diningFloor(kit); loftFloor(kit); lights(kit); buildStreetView(kit);
  const exits = EXITS.map((e): BuildingEntrance => { const [x, z] = toWorld(e.x, e.b), [x2, z2] = toWorld(e.x + AHEAD[e.face][0], e.b + AHEAD[e.face][1]); return { building: e.id === "side" ? ANNEX_LOT : CENTRAL_LOT, name: e.name, x, y: R.elevation, z, nx: x2 - x, nz: z2 - z, width: e.width, height: e.height }; });
  const inside = (id: ExitId): BuildingEntrance => exits[EXITS.findIndex((e) => e.id === id)]!, { 1: ground, 2: second, 3: third } = kit.floors;
  return {
    ...ground, walk: kit.walk, clear: kit.clear, backdrop: kit.street, blockers: kit.blockers, exits,
    storeys: [{ id: "2", y: LEVEL[2], ...second }, { id: "3", y: LEVEL[3], ...third }],
    isolateLights: true, // the well over the stage shows two floors at once
    decals: { mesh: kit.bright, size: SHEET, paint: paintHonkyTonk, surfaceFinish: "all" },
    screens: [departures(kit), train(kit), kick(kit)],
    outsideFor: (exit, doors) => { const id = EXITS[exits.indexOf(exit)]?.id; return doors.find((d) => exitFor(d) === id); },
    spawn: (outside) => { const e = inside(exitFor(outside)); return { x: e.x + e.nx * R.spawnStep, y: e.y, z: e.z + e.nz * R.spawnStep, yaw: Math.atan2(e.nx, e.nz) }; },
  };
}
export const buildHonkyTonkInterior = (): PlanInteriorBuild => buildHonkyTonk();

type Screens = NonNullable<PlanInteriorBuild["screens"]>[number];
function quad(m: MeshData, q: readonly V[], n: V, u: readonly [number, number]): void { const uv = [[u[0], 0], [u[1], 0], [u[1], 1], [u[0], 1]] as const, ids = q.map((p, i) => vert(m, p, n, [...uv[i]!], [1, 1, 1, 1])); tri(m, ids[0]!, ids[1]!, ids[2]!, n); tri(m, ids[0]!, ids[2]!, ids[3]!, n); }
/** A lit rectangle on a wall: foot at y, looking along +z of the piece. */
function panel(kit: Kit, floor: FloorId, x: number, b: number, face: "left" | "right" | "front", y: number, w: number, h: number): MeshData { const mesh = emptyMesh(), s = kit.at(floor, x, b, face), o = s.point([0, 0, 0]), t = s.point([0, 0, 1]); s.box(0, y - 0.08, 0.05, w + 0.16, h + 0.16, 0.1, T.ink); s.box(0, y + h + 0.08, 0.06, w + 0.26, 0.05, 0.16, T.brass); quad(mesh, ([[w / 2, y], [-w / 2, y], [-w / 2, y + h], [w / 2, y + h]] as const).map(([px, py]) => s.point([px, py, 0.106])), [t[0] - o[0], 0, t[2] - o[2]], [0, 1]); return mesh; }
const departures = (kit: Kit): Screens => ({ id: "Departures", mesh: panel(kit, 2, 7.7, 17.5, "right", 1.25, 3.9, 1.95), width: R.departures.size[0], height: R.departures.size[1], fps: R.departures.fps, paint: paintDepartures });
const kick = (kit: Kit): Screens => ({ id: "Kick", mesh: panel(kit, 3, 7.7, 25.4, "right", 1.15, 1.9, 1.9), width: R.kick.size[0], height: R.kick.size[1], fps: R.kick.fps, paint: paintKick });
/** The toy train: its strip runs along the edge of the well on three sides, and the picture slides round it. */
function train(kit: Kit): Screens {
  const mesh = emptyMesh(), { x: [x0, x1], b: [b0, b1] } = WELL, y0 = LEVEL[2] - 0.5, y1 = LEVEL[2] + 0.02, path = [[x1, b0], [x0, b0], [x0, b1], [x1, b1]] as const; let run = 0;
  for (let i = 1; i < path.length; i++) { const [ax, ab] = path[i - 1]!, [bx, bb] = path[i]!, len = Math.hypot(bx - ax, bb - ab), dx = i === 2 ? 1 : 0, db = i === 1 ? 1 : i === 3 ? -1 : 0, at = (x: number, b: number, y: number): V => { const [wx, wz] = toWorld(x + dx * 0.03, b + db * 0.03); return [wx, y, wz]; }, o = toWorld(0, 0), t = toWorld(dx, db), n: V = [t[0] - o[0], 0, t[1] - o[1]], cuts = Math.ceil(len / R.train.repeat);
    for (const k of range(cuts)) { const f = k / cuts, g = (k + 1) / cuts, p = (q: number): [number, number] => [ax + (bx - ax) * q, ab + (bb - ab) * q]; quad(mesh, [at(...p(f), y0), at(...p(g), y0), at(...p(g), y1), at(...p(f), y1)], n, [(run + len * f) / R.train.repeat, (run + len * g) / R.train.repeat]); }
    const beam = kit.at(1, (ax + bx) / 2, (ab + bb) / 2, i === 2 ? "right" : "back"); for (const y of [y0 - 0.05, y1 - 0.02]) beam.box(0, y, 0, len + 0.08, 0.05, 0.12, T.brass); beam.box(0, y0, -0.02, len + 0.04, y1 - y0, 0.06, T.ink); run += len; }
  return { id: "Train", mesh, width: R.train.size[0], height: R.train.size[1], scroll: R.train.scroll, paint: paintTrain };
}
