// Sutherland House, floor 1, traced from the Ready drawing in the shared frame (20 px per meter).
// People walk the lobby, corridor, study space, stair halls, community rooms and restroom 107. Every other room is a shut door.
import type { FinishArea } from "../interiorFinishes";
import type { PlanFurniture } from "../interiorFurniture";
import type { PlanBeam, PlanFixture, PlanFloor, PlanOpening, PlanRect, PlanTube, PlanWall } from "../interiorPlan";
import { FINISH, FLOOR1_STAIRS, WEST_DOOR_RISE } from "./sutherlandStairs";

type Color = PlanFixture["color"];
const CREAM: Color = FINISH.wall, TRIM: Color = [0.47, 0.28, 0.14, 1], CHERRY: Color = [0.4, 0.18, 0.1, 1], MAPLE: Color = [0.72, 0.52, 0.31, 1];
const SLATE: Color = [0.2, 0.27, 0.4, 1], SAGE: Color = [0.4, 0.46, 0.36, 1], IRON: Color = [0.1, 0.1, 0.11, 1], LAMINATE: Color = [0.8, 0.69, 0.58, 1];
const TAN: Color = [0.77, 0.61, 0.4, 1], BROWN: Color = [0.27, 0.19, 0.16, 1], TAUPE: Color = [0.36, 0.29, 0.25, 1], COPPER: Color = [0.45, 0.22, 0.09, 1];
const WHITE: Color = [0.9, 0.9, 0.88, 1], STEEL: Color = [0.62, 0.63, 0.64, 1], DARK: Color = [0.05, 0.05, 0.06, 1], CORK: Color = [0.62, 0.43, 0.27, 1], STONE: Color = [0.4, 0.38, 0.36, 1];
const GREEN: Color = [0.12, 0.42, 0.24, 1], EXIT_RED: Color = [0.95, 0.12, 0.08, 1], GLOW: Color = [1, 0.96, 0.86, 1];

/** A wall between its two faces, as drawn: `row` runs left to right, `column` top to bottom. */
const row = (y0: number, y1: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "x", at: (y0 + y1) / 2, t: y1 - y0, from, to, openings });
const column = (x0: number, x1: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "y", at: (x0 + x1) / 2, t: x1 - x0, from, to, openings });
const pane = (a: number, b: number): PlanOpening => ({ kind: "window", a, b });
const outside = (a: number, b: number): PlanOpening => ({ kind: "exteriorWindow", a, b });
const shut = (text: string, on: "top" | "right" | "bottom" | "left", a: number, b: number): PlanOpening => ({ kind: "shut", a, b, sign: { text, on } });

const walls: PlanWall[] = [
  // Front of the building, from the lobby to 106, with the piers that stand out from it.
  row(58, 67, 436.5, 707, { kind: "exit", a: 488.5, b: 523.8, name: "Front doors", glazed: true, out: "top" }, outside(652.2, 676.2)),
  row(62.5, 75, 466.2, 478.4), row(62.5, 75, 533.3, 545.5),
  // Lobby and study space, with the half columns where the corridor crosses.
  column(433, 440.1, 62.5, 206.9),
  row(197, 209.1, 436.5, 447.6), row(197, 209.1, 565.9, 572.9),
  row(243.7, 255.9, 437.7, 445.8), row(243.7, 255.9, 565.9, 572.9),
  column(435.5, 440, 247, 388),
  row(383.1, 393, 437.7, 572.9),
  row(377.8, 388, 466.2, 478.4), row(377.8, 388, 533.3, 545.5),
  // Elevator shaft.
  column(571.6, 577.7, 62.5, 122.5), column(612.5, 616.6, 62.5, 122.5), row(120.2, 124.8, 574.6, 639.6),
  // Offices 110 and 108.
  column(571.8, 574.2, 122.5, 206.9, pane(130.8, 143.3), { ...shut("110", "left", 145.5, 163.8), hinge: "a" /* keeps the plaque off the window */ }),
  // Corridor, north side.
  row(205.6, 208.1, 166.2, 436.5),
  row(205.6, 208.1, 572.9, 824.1, shut("108", "bottom", 582.5, 600.7), pane(650.1, 661.4),
    { kind: "door", a: 662.8, b: 681.1, hinge: "b", into: "bottom", sign: { text: "106", on: "bottom" } }, pane(681.8, 692.8)),
  row(196.7, 208.1, 824.1, 846.5),
  // Corridor, south side.
  row(244.7, 249.3, 167.3, 437.7, shut("119", "top", 391, 428)),
  row(244.7, 247.2, 572.9, 663, { kind: "door", a: 582.4, b: 600.7, hinge: "a", into: "bottom", sign: { text: "117", on: "top" } }, pane(601.3, 613.7)),
  row(244.7, 251.4, 663, 845.2, shut("115", "top", 671.7, 690), shut("115", "top", 791.3, 809.5)),
  // West end of the corridor and the west stair hall.
  row(190.4, 192.9, 133.3, 166.2, shut("111", "bottom", 139.4, 157.6)), column(165, 167.5, 191.6, 206.9),
  column(165, 169.6, 247, 262.7), row(260.4, 265, 133.3, 167.3),
  column(131, 135.6, 189, 263.1, { kind: "door", a: 216.2, b: 236.5, hinge: "a", into: "left" }),
  row(186.2, 191.8, 24.1, 133.3), row(261.2, 265, 24.1, 133.3),
  column(20, 28.2, 189, 263.1, { kind: "exit", a: 216.2, b: 236.5, name: "West stair door", out: "left", rise: WEST_DOOR_RISE }),
  // East stair hall.
  column(874.2, 878.8, 189, 263, { kind: "door", a: 193.2, b: 212.3, hinge: "a", into: "right" }),
  row(186.5, 191.6, 876.5, 987), row(261, 265.1, 876.5, 987), column(983.1, 991.3, 189, 263),
  // Seminar room 106.
  column(637.5, 641.2, 62.5, 206.9, shut("106A", "right", 84.4, 102.7)),
  column(701.7, 712.4, 62.5, 87.2), row(73, 79.9, 707, 824.1, outside(731.6, 755.6), outside(796.4, 820.8)),
  column(822.8, 825.4, 76.5, 206.9),
  // Music room 105.
  row(20, 27.1, 835.4, 967.6, outside(871.5, 883.7), outside(889.9, 914.3), outside(920.4, 932.6)),
  column(831.8, 838.9, 23.5, 100.8), column(837, 845.2, 76.6, 100.8), column(963.1, 972, 23.5, 102.6),
  row(97.5, 104.1, 824.1, 877.7, { kind: "door", a: 851.3, b: 869.6, hinge: "a", into: "top", sign: { text: "105", on: "bottom" } }),
  // Restroom 107 and kitchen 102.
  row(97.5, 107.7, 877.7, 980),
  column(876.4, 879, 102.6, 149.2), row(147.9, 150.5, 877.7, 917.3, { kind: "door", a: 883, b: 902.2, hinge: "a", into: "bottom", sign: { text: "107", on: "bottom" } }),
  column(916.1, 918.6, 102.6, 189, { kind: "door", a: 165.8, b: 184, hinge: "b", into: "right", sign: { text: "102", on: "left" } }),
  column(975.3, 984.7, 102.6, 189),
  // Laundry room 117.
  column(571.6, 574.2, 247, 388, pane(298.7, 316.7), pane(317.3, 335.4)),
  column(658.2, 667.7, 247, 272.2), row(270.4, 274, 640.1, 662), column(654.5, 667.7, 272.2, 347.5),
  row(345.7, 349.3, 636, 661.1), column(634.1, 637.8, 347.5, 363.7), row(361.9, 365.6, 572.9, 636),
  // Storage 104 and 103, and study room 101.
  column(843.9, 846.5, 248, 298.5, shut("104", "right", 259.2, 278.1)),
  row(297.1, 299.9, 845.2, 877.7, shut("103", "top", 849.1, 873.4)),
  column(876.4, 879, 263, 374.1, { kind: "door", a: 272.3, b: 290.4, hinge: "b", into: "left", sign: { text: "101", on: "left" } }),
  row(372.7, 375.5, 836, 877.7), column(831.8, 840.1, 374.1, 428.6), row(424.5, 432.8, 836, 968),
  column(963.8, 972, 375.5, 428.6), row(371.5, 379.5, 968, 980.3), column(976, 984.7, 263, 375.5),
];

// From photos of this house: the lobby's tile floor, white rails and drywall ceiling, and the corridors' woven carpet, stained wood trim and strip lights.
// The study space and the community rooms take after the lounge on floor 4. Kitchen, laundry, seminar and music room fittings are chosen to match.
const TILE = { kind: "tile" } as const;
const PANELS = { kind: "panel", every: [2.44, 2.44] } as const;
const VINYL = { kind: "tile", size: 0.3, color: [0.68, 0.63, 0.54, 1] } as const, STAIR_FLOOR = { kind: "tile", size: 0.46, color: [0.5, 0.47, 0.41, 1] } as const;
const WOOD_RAILS = [{ color: TRIM, from: 0.86, to: 0.92 }], WHITE_RAILS = [{ color: WHITE, from: 0.86, to: 0.92 }];
const LOBBY_END = 249;
const areas: FinishArea[] = [
  { rect: [438, 572.8, 62, LOBBY_END], floor: { kind: "tile", size: 0.61, color: [0.72, 0.65, 0.52, 1] }, ceiling: { kind: "plain", height: 3, lights: { kind: "can", every: [2.2, 2.2] } }, base: { color: WHITE, height: 0.15 }, bands: WHITE_RAILS },
  { rect: [568, 572.8, 91, 117], base: false, bands: [] }, // the elevator frame
  { rect: [438, 572.8, LOBBY_END, 388], ceiling: { ...TILE, height: 3, lights: PANELS }, bands: WOOD_RAILS },
  { rect: [486.3, 526, 62, 72], base: false, bands: [] }, // the front door frame
  { rect: [438, 572.8, 208.5, 255.5], bands: [] }, // rails stop at the corners where the corridor crosses
  { rect: [639, 824, 62, 206.8], ceiling: { ...TILE, height: 2.9, lights: PANELS }, bands: WOOD_RAILS },
  { rect: [835, 968, 23, 100.8], ceiling: { ...TILE, height: 2.9, lights: PANELS } },
  { rect: [917.5, 980, 102, 189], floor: VINYL, ceiling: { ...TILE, height: 2.7, lights: PANELS } },
  { rect: [879, 916.1, 107.7, 147.9], floor: { kind: "tile", size: 0.3, color: [0.55, 0.55, 0.52, 1] }, ceiling: { ...TILE, height: 2.45 }, wall: { kind: "tile", size: 0.4, color: [0.86, 0.85, 0.8, 1] }, base: { color: [0.42, 0.42, 0.4, 1] } },
  { rect: [877.8, 980, 263, 376], ceiling: { ...TILE, long: true, height: 2.7, lights: PANELS }, bands: WOOD_RAILS },
  { rect: [836, 968, 374, 429], ceiling: { ...TILE, height: 2.7, lights: PANELS }, bands: WOOD_RAILS },
  // Rails and baseboard of 106 and 101 stop behind the door frames.
  { rect: [661.8, 682.1, 200, 206.8], base: false, bands: [] }, { rect: [877.8, 884, 271.3, 291.4], base: false, bands: [] },
  { rect: [573, 661, 246, 364], floor: VINYL, ceiling: { ...TILE, height: 2.7, lights: PANELS } },
  { rect: [24, 133.2, 189, 263], floor: STAIR_FLOOR, ceiling: false, base: { color: FINISH.rail } }, { rect: [876.6, 987, 189, 263], floor: STAIR_FLOOR, ceiling: false, base: { color: FINISH.rail } },
];

const box = (rect: PlanRect, y: number, top: number, color: Color, surface: PlanFixture["surface"] = "detail"): PlanFixture => ({ rect, y, h: top - y, color, surface });
type Facing = 1 | -1;
/** Layers of a thing hung on a wall, each a bit prouder than the last: [inset in pixels, color]. `out` is the way it faces from the wall face at `at`. */
function hung(along: "x" | "y", at: number, out: Facing, a: number, b: number, y: number, top: number, ...layers: (readonly [number, Color])[]): PlanFixture[] {
  return layers.map(([inset, color], i) => {
    const depth = 0.9 + i * 0.25, [c, d] = out > 0 ? [at, at + depth] : [at - depth, at];
    return box(along === "x" ? [a + inset, b - inset, c, d] : [c, d, a + inset, b - inset], y + inset / 20, top - inset / 20, color);
  });
}
/** The picture rail of the lobby, half round. The dark underside of a square one breaks up into dashes when seen from below. */
const pictureRails: PlanTube[] = ([
  [440, 67, 440, 197], [571.7, 67, 571.7, 91], [571.7, 117, 571.7, 197], [440, 66.9, 466.2, 66.9], [478.4, 66.9, 486, 66.9], [526.3, 66.9, 533.3, 66.9], [545.5, 66.9, 571.7, 66.9],
  ...[[466.3, 478.3], [533.4, 545.4]].flatMap(([a, b]) => [[a, 74.9, b, 74.9], [a, 67, a, 74.9], [b, 67, b, 74.9]]),
  [440, 197.1, 447.5, 197.1], [447.5, 197.1, 447.5, 209], [566, 197.1, 571.7, 197.1], [566, 197.1, 566, 209],
] as [number, number, number, number][]).map(([x0, y0, x1, y1]) => ({ from: [x0, y0, 2.45], to: [x1, y1, 2.45], radius: 0.035, color: WHITE }));

/** Bulletin board with the paper border they have here. */
const bulletin = (at: number, out: Facing, a: number, b: number): PlanFixture[] => hung("x", at, out, a, b, 1.05, 1.95, [0, TRIM], [1, GREEN], [2, CORK]);
const picture = (a: number, b: number, y: number, top: number, print: Color): PlanFixture[] => hung("y", 440.1, 1, a, b, y, top, [0, DARK], [0.9, WHITE], [3.2, print]);
const whiteboard = (along: "x" | "y", at: number, out: Facing, a: number, b: number): PlanFixture[] => hung(along, at, out, a, b, 0.98, 2.1, [0, STEEL], [1, [0.94, 0.95, 0.95, 1]]);

/** Glass block beside the stair doors, seen from both sides of the wall. */
function glassBlock(x0: number, x1: number, a: number, b: number): PlanFixture[] {
  const low = 0.25, high = 2.5, columns = 4, rows = 11, joint: Color = [0.72, 0.78, 0.8, 1];
  return ([[x0, -1], [x1, 1]] as const).flatMap(([at, out]) => {
    const slab = (depth: number): readonly [number, number] => (out > 0 ? [at, at + depth] : [at - depth, at]);
    return [
      box([...slab(0.9), a, b], low - 0.03, low, TRIM),
      box([...slab(0.5), a, b], low, high, [0.6, 0.7, 0.78, 1]),
      ...Array.from({ length: columns + 1 }, (_, i) => a + i * (b - a) / columns).map((y) => box([...slab(0.65), y - 0.2, y + 0.2], low, high, joint)),
      ...Array.from({ length: rows + 1 }, (_, i) => low + i * (high - low) / rows).map((y) => box([...slab(0.7), a - 0.2, b + 0.2], y - 0.01, y + 0.01, joint)),
    ];
  });
}

/** White muntins and rails over the glass of the front doors, on the room side. */
const FRONT = { a: 488.5, b: 523.8, sill: 0.35, transom: 2.2, top: 2.6 } as const;
const frontDoors = (): PlanFixture[] => {
  const { a, b, sill, transom, top } = FRONT, leaf = (b - a) / 2, near = 63.9;
  return [
    box([a, b, near, near + 1.2], 0, sill, WHITE), box([a, b, near, near + 1.4], transom, transom + 0.12, WHITE),
    ...[a, a + leaf - 2, a + leaf + 0.2, b - 1.8].map((x) => box([x, x + 1.8, near, near + 1.2], 0, transom, WHITE)),
    ...[1, 2, 4, 5].map((i) => box([a + i * leaf / 3 - 0.3, a + i * leaf / 3 + 0.3, near, near + 0.8], sill, top, WHITE)),
    ...[1, 2, 3, 4].map((i) => sill + i * (transom - sill) / 5).map((y) => box([a, b, near, near + 0.7], y - 0.015, y + 0.015, WHITE)),
    ...[a + leaf - 2.6, a + leaf + 1.6].map((x) => box([x, x + 1, near + 1.2, near + 2.2], 0.95, 1.2, STEEL)),
    box([a, b, near, 66.6], top, 3.05, CREAM), // hides the end of the ceiling behind the glass
    ...[a - 2.4, b - 0.4].map((x) => box([x, x + 2.8, 66.5, 69], 0, top + 0.15, WHITE)), box([a - 2.4, b + 2.4, 66.5, 69.2], top, top + 0.15, WHITE),
  ];
};
const strip = (x: number, y: number, along: "x" | "y"): PlanFixture => box(along === "x" ? [x - 12, x + 12, y - 1, y + 1] : [x - 1, x + 1, y - 12, y + 12], 2.665, 2.69, GLOW, "glow");
const exitSign = (rect: PlanRect, y = 2.42): PlanFixture[] => [box(rect, y, y + 0.17, EXIT_RED, "glow")];
const PLANTS = [[563, 189], [445.6, 191]] as const;

/** Front loading machine with its back to a wall: `back` is the wall face, `out` the way the door faces. */
interface Machine { back: number; out: Facing; y: number; dryer: boolean }
const DRUM = 13.8, DRUM_DEPTH = 15;
const MACHINES: Machine[] = [0, 1, 2, 3, 4].flatMap((i) => [
  { back: 574.4, out: 1 as Facing, y: 283.5 + i * 14, dryer: false }, { back: 654.3, out: -1 as Facing, y: 281.5 + i * 14, dryer: true },
]);
const machineBoxes = ({ back, out, y, dryer }: Machine): PlanFixture[] => {
  const front = back + out * DRUM_DEPTH, top = dryer ? 1.12 : 0.96, sorted = (a: number, b: number): PlanRect => [Math.min(a, b), Math.max(a, b), y - DRUM / 2 + 0.6, y + DRUM / 2 - 0.6];
  return [
    { ...box(sorted(back, front), 0, top, dryer ? [0.8, 0.81, 0.82, 1] : WHITE, "solid"), rect: [Math.min(back, front), Math.max(back, front), y - DRUM / 2, y + DRUM / 2] },
    box(sorted(front, front + out * 0.4), top - 0.15, top - 0.03, DARK), // controls
  ];
};
const machineDoors = ({ back, out, y, dryer }: Machine): PlanTube[] => {
  const front = back + out * DRUM_DEPTH, middle = dryer ? 0.55 : 0.46;
  return [
    { from: [front, y, middle], to: [front + out * 0.6, y, middle], radius: 0.23, color: dryer ? WHITE : STEEL },
    { from: [front, y, middle], to: [front + out * 0.9, y, middle], radius: 0.17, color: dryer ? STEEL : DARK },
  ];
};

const fixtures: PlanFixture[] = [
  ...FLOOR1_STAIRS.fixtures,
  // Lobby: front doors and mat, soffits on the columns, pictures with plain prints, and the pair of ottomans.
  ...frontDoors(), box([486, 526, 70, 97], 0, 0.014, [0.16, 0.16, 0.17, 1]),
  box([440, 571.7, 197.8, 208.2], 2.55, 3.05, CREAM), box([440, 571.7, 244.6, 255], 2.55, 3.05, CREAM),
  ...picture(156, 178, 1.1, 2.15, [0.5, 0.5, 0.49, 1]), ...picture(141.5, 151.5, 1.15, 2, [0.55, 0.44, 0.32, 1]), ...picture(182.5, 192.5, 1.15, 2, [0.55, 0.44, 0.32, 1]),
  ...[132, 151.4].flatMap((y) => [box([466, 479.5, y, y + 18.6], 0.06, 0.42, BROWN, "solid"), box([467, 478.5, y + 1, y + 17.6], 0, 0.06, DARK)]),
  // Corridor: lower ceiling than the lobby, strip lights, boards, wood on the outside corners and glass block beside the stairs.
  box([437.6, 440.6, 208.1, 244.7], 2.66, 3.05, CREAM), box([571.2, 574.2, 208.1, 244.7], 2.66, 3.05, CREAM),
  ...[190, 260, 330, 400, 610, 680, 750, 820].map((x) => strip(x, 226.4, "x")), strip(850, 128, "y"), strip(850, 172, "y"), strip(860, 278, "y"),
  ...bulletin(208.1, 1, 240, 276), ...bulletin(208.1, 1, 735, 771), ...bulletin(244.7, -1, 330, 366),
  ...[[164.5, 207], [164.5, 244.2], [845.7, 206.9], [845.7, 244.2], [873.7, 186]].map(([x, y]) => box([x!, x! + 1.4, y!, y! + 1.6], 0, 2.7, TRIM)),
  // The rails end on strips up the corners where the corridor crosses, white in the lobby and wood in the study space.
  ...[[446.6, 208.2], [565.4, 208.2], [444.9, 243.2], [565.4, 243.2]].map(([x, y]) => box([x!, x! + 1.5, y!, y! + 1.4], 0, 2.56, WHITE)), ...[444.9, 565.4].map((x) => box([x, x + 1.5, 255, 256.5], 0, 2.56, TRIM)),
  ...glassBlock(131, 135.6, 195.9, 212.1), ...glassBlock(131, 135.6, 240.6, 256.8), ...glassBlock(874.2, 878.8, 218.2, 233.1), ...glassBlock(874.2, 878.8, 241.6, 258),
  ...exitSign([135.6, 136.8, 223, 230]), ...exitSign([873, 874.2, 199, 206]), ...exitSign([502.6, 509.6, 66.6, 67.8], 2.77),
  box([574.8, 575.4, 129, 145], 0.8, 2.5, [0.86, 0.85, 0.8, 1]), // closed blind behind the window of office 110
  // Seminar room: screen in front, whiteboard behind.
  ...hung("y", 822.8, -1, 120, 166, 0.98, 2.3, [0, DARK], [1, WHITE]), ...whiteboard("y", 641.2, 1, 116, 180),
  // Kitchen, along the east wall from the top: refrigerator, dishwasher, sink, range, counter.
  box([963.2, 975.3, 124.2, 150], 0.1, 0.87, MAPLE, "solid"), box([963.2, 975.3, 165.4, 184], 0.1, 0.87, MAPLE, "solid"),
  box([964.2, 975.3, 124.2, 184], 0, 0.1, IRON),
  box([962.6, 975.3, 124.2, 150], 0.87, 0.91, STONE), box([962.6, 975.3, 165.4, 184], 0.87, 0.91, STONE),
  box([962.6, 963.2, 124.6, 136.2], 0.12, 0.84, STEEL), box([962, 962.6, 126, 134.8], 0.74, 0.77, IRON),
  box([965, 972.5, 138, 148.4], 0.905, 0.916, STEEL), box([966, 971.5, 139, 147.4], 0.91, 0.918, IRON),
  box([962.8, 963.2, 143, 143.3], 0.12, 0.84, IRON), box([962.8, 963.2, 174.5, 174.8], 0.12, 0.84, IRON),
  box([962.4, 975.3, 150.2, 165.2], 0, 0.91, STEEL, "solid"), box([973.6, 975.3, 150.2, 165.2], 0.91, 1.06, STEEL),
  box([962, 962.4, 152, 163.4], 0.3, 0.66, DARK), box([961.4, 962, 152, 163.4], 0.72, 0.75, IRON), box([962, 962.4, 150.6, 164.8], 0.79, 0.89, DARK),
  ...[153.8, 161.6].flatMap((y) => [966, 971].map((x) => box([x - 1.8, x + 1.8, y - 1.8, y + 1.8], 0.91, 0.925, DARK))),
  box([967, 975.3, 150.2, 165.2], 1.45, 1.87, IRON), box([966.7, 967, 151, 160.6], 1.5, 1.82, DARK),
  box([968.5, 975.3, 124.2, 150], 1.42, 2.15, MAPLE), box([968.5, 975.3, 165.4, 184], 1.42, 2.15, MAPLE), box([968.5, 975.3, 150.2, 165.2], 1.87, 2.15, MAPLE),
  ...[132.8, 141.4, 174.7].map((y) => box([968.1, 968.5, y, y + 0.3], 1.44, 2.13, IRON)),
  // Laundry room, with two baskets on the folding table.
  ...MACHINES.flatMap(machineBoxes),
  box([594, 602, 350, 359], 0.74, 0.98, SLATE), box([594.5, 601.5, 350.5, 358.5], 0.98, 1.03, WHITE), box([612, 620, 350, 359], 0.74, 0.98, WHITE),
  // Music room: upright piano on the east wall, and sound panels.
  box([952, 962.8, 40, 71], 0, 1.24, CHERRY, "solid"), box([951, 962.9, 39.6, 71.4], 1.24, 1.28, CHERRY),
  box([945.5, 952, 40, 71], 0.6, 0.7, CHERRY, "solid"), box([946, 950.5, 41.5, 69.5], 0.7, 0.73, WHITE),
  ...Array.from({ length: 13 }, (_, i) => box([948, 950.5, 43 + i * 2, 43.9 + i * 2], 0.73, 0.745, DARK)),
  box([945.8, 947.4, 40, 41.4], 0, 0.6, CHERRY), box([945.8, 947.4, 69.6, 71], 0, 0.6, CHERRY),
  box([951.4, 952, 47, 64], 0.88, 1.12, [0.93, 0.92, 0.88, 1]),
  ...[[40, 54], [57, 71]].map(([a, b]) => box([961.6, 963.1, a!, b!], 1.5, 2.3, SAGE)),
  ...[[882, 902], [906, 926], [930, 950]].map(([a, b]) => box([a!, b!, 96, 97.5], 0.9, 2.1, SAGE)),
  // Study room 101.
  ...whiteboard("y", 879, 1, 304, 350),
];

/** Music stands: where they stand and which way the desk leans, as a unit step on the plan. */
const STANDS = [[886, 46, 1, 0], [886, 64, 1, 0], [902, 71, 0, -1], [920, 71, 0, -1]] as const;
/** The arched heads of the two corridors off the lobby, as short straight pieces. The rise is a guess from a photo. */
const ARCH = { middle: 226.4, half: 17.3, spring: 2.2, rise: 0.4, deep: 0.3, pieces: 14 } as const;
const arch = (x: number): PlanBeam[] => Array.from({ length: ARCH.pieces }, (_, i): PlanBeam => {
  const point = (n: number): [number, number] => { const t = n / ARCH.pieces * Math.PI; return [ARCH.half / 20 * Math.cos(t), ARCH.spring + ARCH.rise * Math.sin(t)]; };
  const [a, b] = [point(i), point(i + 1)], length = Math.hypot(b[0] - a[0], b[1] - a[1]), up = [(b[1] - a[1]) / length * ARCH.deep / 2, (a[0] - b[0]) / length * ARCH.deep / 2] as const;
  const end = ([along, h]: [number, number]): [number, number, number] => [x, ARCH.middle + (along + up[0]) * 20, h + up[1]];
  return { from: end(a), to: end(b), size: [0.15, ARCH.deep], color: CREAM };
});
const beams: PlanBeam[] = [...arch(439.1), ...arch(572.7), ...PLANTS.flatMap(([x, y]) => Array.from({ length: 14 }, (_, i): PlanBeam => {
  const turn = i * 2.4, out = 3 + (i % 4) * 1.6;
  return { from: [x + Math.cos(turn), y + Math.sin(turn), 0.45], to: [x + Math.cos(turn) * out, y + Math.sin(turn) * out, 1.25 - (i % 4) * 0.13], size: [0.06, 0.03], color: [0.13, 0.27 + (i % 3) * 0.04, 0.12, 1] };
})), ...STANDS.flatMap(([x, y, dx, dy]): PlanBeam[] => [
  { from: [x, y, 0.95], to: [x + dx * 3, y + dy * 3, 1.25], size: [0.48, 0.02], color: IRON },
  { from: [x - 5, y - 4, 0.02], to: [x + 5, y + 4, 0.02], size: [0.03, 0.03], color: IRON }, { from: [x - 5, y + 4, 0.02], to: [x + 5, y - 4, 0.02], size: [0.03, 0.03], color: IRON },
])];
const tubes: PlanTube[] = [
  ...pictureRails,
  ...PLANTS.map(([x, y]): PlanTube => ({ from: [x, y, 0], to: [x, y, 0.48], radius: 0.15, endRadius: 0.21, color: COPPER })),
  ...MACHINES.flatMap(machineDoors),
  ...STANDS.map(([x, y, dx, dy]): PlanTube => ({ from: [x, y, 0], to: [x + dx * 1.2, y + dy * 1.2, 1.05], radius: 0.015, color: IRON })),
  { from: [973.5, 143.2, 0.91], to: [973.5, 143.2, 1.15], radius: 0.015, color: STEEL }, { from: [973.5, 143.2, 1.15], to: [969.5, 143.2, 1.12], radius: 0.015, color: STEEL },
];

/** Three rows of two tables facing the screen, three seats at each. */
const chair = (x: number, y: number, turn: number): PlanFurniture => ({ kind: "chair", at: [x, y], turn, color: TAN, trim: IRON });
const seminar: PlanFurniture[] = [702, 733, 764].flatMap((x) => [112, 168].flatMap((y): PlanFurniture[] => [
  { kind: "table", at: [x, y], turn: 90, size: [1.8, 0.6], color: LAMINATE, trim: IRON }, ...[-12, 0, 12].map((d) => chair(x - 11, y + d, 90)),
]));
/** Square table on a black pedestal with four chairs, as on floor 4. */
const tableForFour = (x: number, y: number): PlanFurniture[] => [
  { kind: "pedestalTable", at: [x, y], size: [0.95, 0.95], color: LAMINATE, trim: IRON }, chair(x, y - 14, 180), chair(x, y + 14, 0), chair(x - 14, y, 90), chair(x + 14, y, 270),
];
const LOBBY_SEAT = { color: BROWN, trim: TAN } as const, LOUNGE_SEAT = { color: TAUPE, trim: TAN } as const;
const furniture: PlanFurniture[] = [
  // Lobby.
  { kind: "armchair", at: [449.6, 156], turn: 90, ...LOBBY_SEAT }, { kind: "armchair", at: [449.6, 175], turn: 90, ...LOBBY_SEAT }, { kind: "armchair", at: [476, 186], turn: 0, ...LOBBY_SEAT },
  { kind: "sofa", at: [472.7, 113.5], turn: 180, size: [1.8, 0.85], ...LOBBY_SEAT },
  { kind: "table", at: [447, 140], size: [0.5, 0.5, 0.55], color: CHERRY, trim: CHERRY }, { kind: "table", at: [456, 190], size: [0.5, 0.5, 0.55], color: CHERRY, trim: CHERRY }, { kind: "table", at: [565, 176], size: [0.55, 0.55, 0.55], color: CHERRY, trim: CHERRY },
  { kind: "bin", at: [566, 136], color: COPPER },
  // Study space 116.
  ...tableForFour(465, 288), ...tableForFour(465, 334),
  ...[487.6, 505.9, 524.2].map((x): PlanFurniture => ({ kind: "studyDesk", at: [x, 376.8], color: MAPLE })), ...[487.6, 505.9, 524.2].map((x) => chair(x, 365, 0)),
  { kind: "bookcase", at: [455, 379.6], color: CHERRY }, { kind: "bookcase", at: [558.5, 379.6], color: CHERRY },
  { kind: "sofa", at: [562.6, 317], turn: 270, size: [2.1, 0.85], ...LOUNGE_SEAT }, { kind: "coffeeTable", at: [541, 317], turn: 90, color: CHERRY },
  { kind: "armchair", at: [520, 306], turn: 90, color: TAN }, { kind: "armchair", at: [520, 328], turn: 90, color: TAN },
  { kind: "bin", at: [566, 268], color: COPPER },
  // Seminar room 106.
  ...seminar,
  { kind: "table", at: [797, 100], turn: 270, size: [1.4, 0.7], color: LAMINATE, trim: IRON }, chair(810, 100, 270),
  { kind: "bin", at: [647, 198], color: IRON },
  // Kitchen 102.
  { kind: "fridge", at: [967.6, 116], turn: 270 }, { kind: "table", at: [926, 133], turn: 90, size: [1.1, 0.7], color: MAPLE, trim: IRON },
  ...[127.5, 138.5].map((y): PlanFurniture => ({ kind: "diningChair", at: [938, y], turn: 270, color: SAGE, trim: IRON })), { kind: "diningChair", at: [926, 115.5], turn: 180, color: SAGE, trim: IRON },
  { kind: "bin", at: [923, 157], color: STEEL },
  // Restroom 107. The drawing shows no fixtures.
  { kind: "toilet", at: [906, 114.9], turn: 180 }, { kind: "sink", at: [888.5, 112.2], turn: 180 }, { kind: "mirror", at: [888.5, 107.9], turn: 180, size: [0.5] }, { kind: "towels", at: [914.9, 134], turn: 270 },
  // Laundry room 117.
  { kind: "table", at: [605, 354.6], size: [1.8, 0.65, 0.74], color: WHITE, trim: STEEL }, { kind: "bin", at: [646, 264], color: STEEL },
  // Music room 105.
  { kind: "stool", at: [937, 55.5], turn: 90, size: [0.42, 0, 0.5], color: DARK },
  ...[46, 64].map((y): PlanFurniture => ({ kind: "chair", at: [872, y], turn: 90, color: DARK })), ...[902, 920].map((x): PlanFurniture => ({ kind: "chair", at: [x, 85], turn: 0, color: DARK })),
  { kind: "bookcase", at: [842.4, 48], turn: 90, size: [0.9, 0.32, 1.2], count: 3, color: CHERRY },
  // Study room 101.
  { kind: "pedestalTable", at: [920, 326], turn: 90, size: [1.6, 0.85], color: LAMINATE, trim: IRON }, ...[318, 334].flatMap((y) => [chair(907, y, 90), chair(933, y, 270)]),
  { kind: "sofa", at: [966, 326], turn: 270, size: [1.95, 0.85], ...LOUNGE_SEAT },
  { kind: "bookcase", at: [972.2, 288], turn: 270, color: CHERRY }, { kind: "bin", at: [886, 360], color: COPPER },
  ...tableForFour(865, 400), ...tableForFour(915, 400),
];

export const FLOOR1: PlanFloor = {
  id: "1", y: 0,
  slabs: [
    [27.5, 984.7, 73, 379.5], [39.3, 179.6, 20, 73], [831.8, 972, 20, 73], [291.6, 720.2, 58, 73], [291.6, 720.2, 379.5, 396.8],
    [39.3, 179.6, 379.5, 432.8], [831.8, 972, 379.5, 432.8], [20, 27.5, 183.5, 269], [984.7, 991.3, 183.5, 269],
  ],
  walls,
  columns: [472.3, 539.4].flatMap((x) => [203, 249.7].map((y) => ({ at: [x, y] as const, size: 0.61, color: CREAM, base: WHITE }))),
  finish: {
    floor: { kind: "carpetTile", color: [0.42, 0.36, 0.27, 1] }, ceiling: { ...TILE, height: 2.7, lights: { kind: "can", every: [9.76, 1.83] } },
    wall: { kind: "paint", color: CREAM }, base: { color: TRIM, height: 0.13 },
  },
  openAbove: FLOOR1_STAIRS.openAbove, prisms: FLOOR1_STAIRS.prisms,
  areas, fixtures, beams, tubes, furniture,
  rooms: [
    { name: "lobby 100A", at: [506, 120] }, { name: "study space 116", at: [500, 268] }, { name: "corridor 100C", at: [300, 226] }, { name: "corridor 100C east", at: [760, 226] },
    { name: "seminar room 106", at: [668, 150] }, { name: "laundry room 117", at: [612, 285] }, { name: "music room 105", at: [866, 74] },
    { name: "restroom 107", at: [892, 138] }, { name: "kitchen 102", at: [944, 174] }, { name: "study room 101", at: [900, 288] }, { name: "east stair hall 100S1", at: [888, 203] }, { name: "west stair hall 100S2", at: [121, 226] },
  ],
  lights: [
    [506, 110], [506, 175], [506, 300], [506, 360], [200, 226], [320, 226], [620, 226], [760, 226], [860, 226], [850, 140],
    [680, 130], [775, 130], [612, 310], [900, 60], [947, 146], [928, 320], [900, 400], [886, 203], [121, 226],
  ],
};
