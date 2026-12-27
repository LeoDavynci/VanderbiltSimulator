// Sutherland House, floors 2 to 5, traced from the Ready drawings in the shared frame (20 px per meter).
// The four floors are one drawing with other room numbers. Only floor 2 differs, at the east stair and in a few doors.
import type { FinishArea, RoomFinish } from "../interiorFinishes";
import type { PlanFurniture } from "../interiorFurniture";
import type { PlanBeam, PlanElevator, PlanFixture, PlanFloor, PlanOpening, PlanPoint, PlanRect, PlanTube, PlanWall, Side } from "../interiorPlan";
import { HALL_EXTRA, LEVELS } from "./sutherlandFrame";
import { bathrooms } from "./sutherlandBaths";
import { joinRooms, studentRooms } from "./sutherlandRooms";
import { EAST, elevatorTrim, FINISH, landingFascia, stairFeet, stairGuards, VOID, voids, wallJoints, WEST } from "./sutherlandStairs";

export { FINISH, FLOOR1_STAIRS, STAIRS, WEST_DOOR_RISE } from "./sutherlandStairs";

type Color = readonly [number, number, number, number];
type UpperId = "2" | "3" | "4" | "5";
const WOOD: Color = [0.47, 0.28, 0.14, 1], CARPET: Color = [0.42, 0.36, 0.27, 1], PLANK: Color = [0.42, 0.27, 0.15, 1], TILE: Color = [0.5, 0.47, 0.41, 1];
const CORK: Color = [0.5, 0.33, 0.2, 1], WHITE: Color = [0.9, 0.9, 0.87, 1], YELLOW: Color = [0.88, 0.74, 0.16, 1], GREEN: Color = [0.1, 0.45, 0.33, 1], COPPER: Color = [0.45, 0.22, 0.09, 1];
const TAUPE: Color = [0.34, 0.27, 0.23, 1], CREAM: Color = [0.8, 0.7, 0.5, 1], TAN: Color = [0.75, 0.62, 0.42, 1], LAMINATE: Color = [0.8, 0.7, 0.6, 1], BLACK: Color = [0.07, 0.07, 0.08, 1];
/** Heights in meters: ceilings of the corridor and the study space, and the opening between them. */
const HALL = 2.6, STUDY = 2.75, HEADER = 2.35;
/** Inside walls, pixels. */
const T = 2.5;

/** The faces of the narrow stretches of the corridor, drawn at 208.1 and 244.7. */
const NORTH = 208.1 - HALL_EXTRA, SOUTH = 244.7 + HALL_EXTRA;

/** Doors that open off the corridor: the side of the corridor they are on, the wall face, where they start and end, and the room on floors 3 to 5 and on floor 2.
 * The closets stay shut. */
type Door = readonly [on: Side, face: number, a: number, b: number, room: string, second?: string];
const DOORS: readonly Door[] = [
  ["top", 193.4, 215, 235.3, "22"], ["top", 193.4, 239.9, 260.2, "20"], ["top", 193.4, 349.1, 369.4, "18"], ["top", 193.4, 374, 394.3, "16"],
  ["top", 193.4, 617.3, 637.7, "12"], ["top", 193.4, 642.2, 662.5, "10", "08"], ["top", 193.4, 750.5, 770.7, "08", ""], ["top", 193.4, 776.3, 796.7, "06"],
  ["bottom", 259.5, 215, 235.3, "23", "21"], ["bottom", 259.5, 239.9, 260.2, "21", "19"], ["bottom", 259.5, 349.1, 369.4, "19", "17"], ["bottom", 259.5, 374, 394.3, "17", "15"],
  ["bottom", 259.5, 483.2, 503.5, "15", "14"], ["bottom", 259.5, 508.1, 528.4, "14", "13"], ["bottom", 259.5, 617.3, 637.7, "11"], ["bottom", 259.5, 642.2, 662.5, "09"],
  ["bottom", 259.5, 751.5, 771.8, "07"], ["bottom", 259.5, 776.3, 796.7, "05"],
  // The two ends of the corridor.
  ["left", 122.5, 165.2, 185.5, "26"], ["left", 122.5, 267.4, 287.7, "27", "25"], ["top", 153.3, 123.6, 143.9, "24"], ["bottom", 299.5, 123.6, 143.9, "25", "23"],
  ["right", 889.1, 165.2, 185.5, "02"], ["right", 889.1, 267.4, 287.7, "01"], ["top", 153.3, 867.8, 888.1, "04"], ["bottom", 299.5, 867.8, 888.1, "03"],
  // Janitor and utility closets, all with a pair of leaves.
  ["top", NORTH, 405.4, 418.2, "0D"], ["top", NORTH, 418.2, 431, ""], ["top", NORTH, 579.7, 592.2, "0B"], ["top", NORTH, 592.2, 604.6, ""],
  ["bottom", SOUTH, 407, 419.5, "0E"], ["bottom", SOUTH, 419.5, 431.9, ""], ["bottom", SOUTH, 578.5, 611, "0A"],
];
/** The one door floor 2 does not have. */
const NOT_ON_2 = 750.5;
const OPPOSITE: Record<Side, Side> = { top: "bottom", bottom: "top", left: "right", right: "left" };

/** The faces of the walls people see, clockwise, so that the room is on the right hand. */
const WALLED: readonly (readonly PlanPoint[])[] = [
  // North side of the corridor, west and east of the study space.
  [[122.5, 186], [122.5, 153.3], [160.6, 153.3], [160.6, NORTH], [209.9, NORTH], [209.9, 193.4], [265.3, 193.4], [265.3, NORTH], [344, NORTH], [344, 193.4], [399.4, 193.4], [399.4, NORTH], [444, NORTH], [444, 201.5]],
  [[568.1, 201.5], [568.1, NORTH], [612.3, NORTH], [612.3, 193.4], [667.6, 193.4], [667.6, NORTH], [746.7, NORTH], [746.7, 193.4], [801.7, 193.4], [801.7, NORTH], [851, NORTH], [851, 153.3], [889.1, 153.3], [889.1, 186.3]],
  // South side, from east to west.
  [[889.1, 266.6], [889.1, 299.5], [851, 299.5], [851, SOUTH], [801.7, SOUTH], [801.7, 259.5], [746.4, 259.5], [746.4, SOUTH], [667.6, SOUTH], [667.6, 259.5], [615.3, 259.5], [615.3, SOUTH], [533.3, SOUTH], [533.3, 259.5],
    [478.4, 259.5], [478.4, SOUTH], [399.4, SOUTH], [399.4, 259.5], [344, 259.5], [344, SOUTH], [265.3, SOUTH], [265.3, 259.5], [209.9, 259.5], [209.9, SOUTH], [160.6, SOUTH], [160.6, 299.5], [122.5, 299.5], [122.5, 266.8]],
  // Study space, with the piers beside its window bay.
  [[440, 199], [440, 67.7], [466.2, 67.7], [466.2, 75], [478.4, 75], [478.4, 62.7], [533.3, 62.7], [533.3, 75], [545.5, 75], [545.5, 67.7], [571.5, 67.7], [571.5, 199]],
];
const WINDOW: PlanOpening = { kind: "exteriorWindow", a: 481.2, b: 530 };

/** The way a stretch of face looks out of the room. */
const outside = ([x0, y0]: PlanPoint, [x1, y1]: PlanPoint): Side => (x1 > x0 ? "top" : x1 < x0 ? "bottom" : y1 > y0 ? "right" : "left");
const PUSH: Record<Side, PlanPoint> = { top: [0, -1], bottom: [0, 1], left: [-1, 0], right: [1, 0] };

function faceWalls(id: UpperId): PlanWall[] {
  return WALLED.flatMap((points) => points.slice(1).map((q, i): PlanWall => {
    const p = points[i]!, side = outside(p, q), level = side === "top" || side === "bottom", [from, to] = level ? [p[0], q[0]].sort((a, b) => a - b) : [p[1], q[1]].sort((a, b) => a - b);
    const face = level ? p[1] : p[0], at = face + (PUSH[side][0] + PUSH[side][1]) * T / 2;
    const openings = DOORS.filter(([on, line, a, b]) => on === side && line === face && a > from! && b < to! && !(id === "2" && a === NOT_ON_2)).map(([, , a, b, room, second]): PlanOpening => {
      const text = id === "2" ? second ?? room : room, sign = text ? { sign: { text: id + text, on: OPPOSITE[side] } } : {};
      if (!/^\d\d$/.test(room)) return { kind: "shut", a, b, ...sign };
      // Doors come in pairs, back to back, but for those at the ends of the corridor, which hang on its far corner or beside the stairs.
      const hinge = side === "left" || side === "right" ? (a < 226 ? "b" : "a") : a < 200 ? "a" : b > 850 ? "b" : DOORS.some(([on2, line2, a2]) => on2 === side && line2 === face && a2 > b && a2 - b < 8) ? "b" : "a";
      return { kind: "door", a, b, hinge, into: side, ...sign };
    });
    return { dir: level ? "x" : "y", at, from: from!, to: to!, t: T, openings: face === 62.7 ? [WINDOW] : openings };
  }));
}

/** Wooden strips on the corners that stand out into the room. */
function cornerTrims(): PlanFixture[] {
  return WALLED.flatMap((points, n) => points.slice(1, -1).flatMap((p, i): PlanFixture[] => {
    const a = PUSH[outside(points[i]!, p)], b = PUSH[outside(p, points[i + 2]!)];
    if (a[0] * b[1] - a[1] * b[0] > 0) return [];
    const x = p[0] + (a[0] + b[0]) * 0.5, y = p[1] + (a[1] + b[1]) * 0.5;
    return [{ rect: [x - 1.05, x + 1.05, y - 1.05, y + 1.05], y: 0, h: n === WALLED.length - 1 ? STUDY : HALL, color: WOOD }];
  }));
}

const row = (y0: number, y1: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "x", at: (y0 + y1) / 2, t: y1 - y0, from, to, openings });
const column = (x0: number, x1: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "y", at: (x0 + x1) / 2, t: x1 - x0, from, to, openings });
/** The glass block panels beside the stair doors, and the way through beside each column of the study space. */
const BLOCKS_WEST = [[197.6, 213.8], [241.7, 257.9]] as const;
const blocksEast = (id: UpperId): readonly (readonly [number, number])[] => (id === "2" ? [[217.3, 233.6], [241.7, 257.9]] : BLOCKS_WEST);
const HATCHES = [[448, 465.4], [543.2, 564]] as const;
const open = ([a, b]: readonly [number, number]): PlanOpening => ({ kind: "open", a, b });

/** Stair halls, the wall to the study space and the elevator shaft. */
function hallWalls(id: UpperId): PlanWall[] {
  const landingWindow: PlanOpening[] = id === "2" ? [] : [{ kind: "exteriorWindow", a: 215.2, b: 237.8 }];
  const eastDoor: PlanOpening = id === "2" ? { kind: "door", a: 192.6, b: 211.8, hinge: "a", into: "right" } : { kind: "door", a: 217.3, b: 237.6, hinge: "b", into: "right" };
  return [
    row(186, WEST.back[0], 22, 138.1), row(WEST.up[0], 266.8, 22, 138.1), column(20.1, WEST.wall, 187, 266, ...landingWindow),
    column(133, 138.1, 187, 266, ...BLOCKS_WEST.map(open), { kind: "door", a: 216.3, b: 236.6, hinge: "b", into: "left" }),
    row(186.3, EAST.back[0], 873.8, 990), row(EAST.up[0], 266.6, 873.8, 990),
    column(982.9, 991.5, 187, 266, ...(id === "2" ? [{ kind: "exit", a: 192.4, b: 213, name: "East stair door", out: "right" } as const] : landingWindow)),
    column(873.8, 879.4, 187, 266, ...blocksEast(id).map(open), eastDoor),
    row(199, 201.5, 438.7, 572.8, ...HATCHES.map(open), { kind: "door", a: 478.8, b: 533, head: HEADER }),
    ...HATCHES.map(([a, b]): PlanWall => ({ dir: "x", at: 200.25, t: T, from: a - 0.4, to: b + 0.4, style: "half" })),
    // Elevator shaft.
    row(61, 69, 572.8, 614.5), row(120, 126.6, 572.8, 614.5), column(612.5, 616.5, 65, 123.3),
  ];
}

/** Glass block: a pane with a grid of joints, over a low wall and under a header. */
function glassBlock(x0: number, x1: number, [a, b]: readonly [number, number]): { fixtures: PlanFixture[]; beams: PlanBeam[] } {
  const x = (x0 + x1) / 2, low = 0.25, high = 2.5, joint: Color = [0.72, 0.78, 0.8, 1], size = [0.12, 0.012] as const;
  const line = (n: number, of: number, from: number, to: number): number => from + (to - from) * n / of;
  return {
    fixtures: [
      { rect: [x0, x1, a, b], y: 0, h: low, color: FINISH.wall, surface: "solid" }, { rect: [x0 - 0.5, x1 + 0.5, a, b], y: low, h: 0.03, color: WOOD }, { rect: [x0 - 0.5, x1 + 0.5, a, b], y: 0, h: 0.13, color: WOOD },
      { rect: [x0, x1, a, b], y: high, h: 0.95, color: FINISH.wall, surface: "solid" }, { rect: [x - 0.8, x + 0.8, a, b], y: low, h: high - low, color: WHITE, surface: "glass" },
    ],
    beams: [
      ...Array.from({ length: 5 }, (_, n): PlanBeam => { const y = line(n, 4, a, b); return { from: [x, y, low], to: [x, y, high], size: [0.012, 0.12], color: joint }; }),
      ...Array.from({ length: 10 }, (_, n): PlanBeam => { const h = line(n + 1, 11, low, high); return { from: [x, a, h], to: [x, b, h], size, color: joint }; }),
    ],
  };
}

/** A framed board on a wall that runs along x (facing down or up the plan) or along y (facing right), with plain sheets of paper. */
function board(dir: "x" | "y", face: number, toRoom: 1 | -1, from: number, to: number, field: Color, papers: readonly PlanPoint[], y = 1, h = 1.1): PlanFixture[] {
  const flat = (a: number, b: number, depth: number, low: number, tall: number, color: Color): PlanFixture => {
    const [c0, c1] = [face, face + toRoom * depth].sort((p, q) => p - q) as [number, number];
    return { rect: dir === "x" ? [a, b, c0, c1] : [c0, c1, a, b], y: low, h: tall, color };
  };
  return [
    flat(from, to, 0.7, y, h, WOOD), flat(from + 1, to - 1, 0.8, y + 0.05, h - 0.1, YELLOW), flat(from + 1, to - 1, 0.9, y + 0.13, h - 0.26, GREEN), flat(from + 2.6, to - 2.6, 1, y + 0.13, h - 0.26, field),
    ...papers.map(([along, up], i) => flat(from + along, from + along + 4.2, 1.1, y + up, 0.26, i % 3 === 1 ? [0.75, 0.84, 0.9, 1] : i % 3 === 2 ? [0.95, 0.88, 0.62, 1] : WHITE)),
  ];
}

const chair = (x: number, y: number, turn: number): PlanFurniture => ({ kind: "chair", at: [x, y], turn, color: TAN, trim: BLACK });
const table = (x: number, y: number, sides: number): PlanFurniture[] => [
  { kind: "pedestalTable", at: [x, y], size: [0.92, 0.92], color: LAMINATE, trim: BLACK },
  ...([[0, -13, 180], [0, 13, 0], [13, 0, 270], [-13, 0, 90]] as const).slice(0, sides).map(([dx, dy, turn]) => chair(x + dx, y + dy, turn)),
];
/** The study space as photographed on floor 4. Every other floor has the sofa side the other way round and a table in place of the desks. */
function studyFurniture(other: boolean): PlanFurniture[] {
  const y = (at: number): number => (other ? 272 - at : at);
  return [
    { kind: "sofa", at: [450, y(154)], turn: 90, size: [2, 0.88], color: TAUPE, trim: CREAM, count: 3 }, { kind: "sofa", at: [450, y(113)], turn: 90, size: [1.5, 0.88], color: TAUPE, trim: CREAM, count: 2 },
    { kind: "bookcase", at: [456, 71.4], turn: 180, size: [0.9, 0.32, 2.05], color: WOOD },
    ...[488, 506, 524].map((x): PlanFurniture => ({ kind: "armchair", at: [x, 74], turn: 180, size: [0.8, 0.82], color: CREAM, trim: CREAM })),
    ...table(480, y(122), 3), ...table(476, y(164), 2),
    ...(other ? table(552, 158, 2) : [148, 170].flatMap((at): PlanFurniture[] => [{ kind: "studyDesk", at: [564.5, at], turn: 90, color: LAMINATE, trim: WOOD }, chair(553, at, 90)])),
  ];
}
/** Two by two flush panels over the study space, each in the place of two ceiling tiles, with a thin rim. */
const PANELS: PlanFixture[] = [469.15, 542.35].flatMap((x) => [100.3, 161.3].flatMap((y): PlanFixture[] => [
  { rect: [x - 6.1, x + 6.1, y - 12.2, y + 12.2], y: STUDY - 0.012, h: 0.012, color: [0.8, 0.79, 0.77, 1] }, { rect: [x - 5.4, x + 5.4, y - 11.5, y + 11.5], y: STUDY - 0.022, h: 0.012, color: [1, 0.97, 0.88, 1], surface: "glow" },
]));
/** The tall tapered copper bin beside the opening. */
const BIN: PlanTube[] = [
  { from: [484, 190, 0], to: [484, 190, 0.75], radius: 0.2, endRadius: 0.27, color: COPPER }, { from: [484, 190, 0.75], to: [484, 190, 0.92], radius: 0.27, endRadius: 0.12, color: COPPER },
];

const wall: RoomFinish["wall"] = { kind: "paint", color: FINISH.wall }, base = { color: WOOD, height: 0.13 };
const corridor: RoomFinish = { floor: { kind: "carpetTile", color: CARPET }, ceiling: { kind: "tile", height: HALL }, wall, base };
const areas = (id: UpperId): FinishArea[] => [
  ...([[160.6, 851, 192, 261], [121, 160.6, 152, 301], [851, 891, 152, 301]] as const).map((rect): FinishArea => ({ rect, ...corridor })),
  { rect: [438.7, 572.8, 61.4, 200.25], ...corridor, ceiling: { kind: "tile", height: STUDY }, bands: [{ color: WOOD, from: 0.86, to: 0.93 }, { color: WOOD, from: 2.2, to: 2.26 }] },
  // The rails stop at the elevator's frame.
  { rect: [566, 573, 86, 117.8], bands: [], base: false },
  { rect: [440, 571.5, 62, 84], floor: { kind: "wood", color: PLANK } }, { rect: [440, 571.5, 184, 201.5], floor: { kind: "wood", color: PLANK } },
  ...([[24, 135.5, 189, 264], [876.6, 987, 189, 264]] as const).map((rect): FinishArea => ({ rect, floor: { kind: "tile", size: 0.46, color: TILE }, ceiling: id === "5" ? { kind: "plain" } : false, wall: false /* bare, to stand in one plane with the walls round the openings */, base: { color: FINISH.rail } })),
];

const LAMPS: readonly PlanPoint[] = [[180, 226.4], [310, 226.4], [440, 226.4], [575, 226.4], [705, 226.4], [835, 226.4]];

function upperFloor(id: UpperId): PlanFloor {
  const inside = joinRooms([studentRooms(id), bathrooms(id)]);
  const blocks = [...BLOCKS_WEST.map((at) => glassBlock(133, 138.1, at)), ...blocksEast(id).map((at) => glassBlock(873.8, 879.4, at))];
  // Slabs run round the stair openings and out under the walls.
  const [y0, y1] = VOID.y, [[, westEdge], [eastEdge, , top]] = voids(id) as [PlanRect, PlanRect], walkway: PlanRect[] = top > y0 ? [[eastEdge, 991.5, y0, top]] : [];
  return {
    id, y: LEVELS[id],
    slabs: [
      [39.3, 179.6, 20, 73], [831.8, 972, 20, 73], [291.6, 720.2, 58, 73], [27.5, 984.7, 73, y0], [westEdge, eastEdge, y0, y1], ...walkway,
      [27.5, 984.7, y1, 379.5], [291.6, 720.2, 379.5, 396.8], [39.3, 179.6, 379.5, 432.8], [831.8, 972, 379.5, 432.8], [20, VOID.x[0], y0, y1], [VOID.x[1], 991.5, top, y1],
    ],
    // Over the walkway of floor 2 the stair hall is open up to floor 4.
    ...(id === "2" ? { openAbove: voids("3") } : id === "5" ? { canopy: voids("5") } : {}),
    walls: [...faceWalls(id), ...hallWalls(id), ...inside.walls],
    guards: stairGuards(id),
    columns: [470.75, 537.85].map((x) => ({ at: [x, 202.05], size: 0.457, color: FINISH.wall, base: WOOD })),
    finish: {}, areas: [...areas(id), ...inside.areas],
    fixtures: [
      ...inside.fixtures, ...cornerTrims(), ...stairFeet(id), ...wallJoints(id), ...landingFascia(id), ...elevatorTrim(id), ...PANELS, ...blocks.flatMap((b) => b.fixtures),
      ...HATCHES.flatMap(([a, b]): PlanFixture[] => [{ rect: [a, b, 198, 202.5], y: 1.1, h: 0.04, color: WOOD }, { rect: [a, b, 199, 201.5], y: HEADER, h: 0.95, color: FINISH.wall, surface: "solid" }]),
      ...board("x", SOUTH, -1, 453, 475, CORK, [[3.4, 0.45], [8.8, 0.5], [14.4, 0.44], [6, 0.15], [12.5, 0.16]], 1.15, 0.9), ...board("x", NORTH, 1, id === "3" || id === "5" ? 695 : 288, id === "3" || id === "5" ? 721 : 314, CORK, [[4, 0.6], [11, 0.45], [18, 0.6]]),
      ...board("y", 440, 1, 96, 128, WHITE, []),
      // Strip lights down the middle of the corridor, and one over each stair.
      ...[...LAMPS, [245, 226.4], [375, 226.4], [506, 226.4], [640, 226.4], [770, 226.4]].map(([x]): PlanFixture => ({ rect: [x! - 12, x! + 12, 225.3, 227.5], y: HALL - 0.02, h: 0.015, color: [1, 0.97, 0.88, 1], surface: "glow" })),
      ...[118, 893].map((x): PlanFixture => ({ rect: [x - 6, x + 6, 218, 235], y: LEVELS["3"] - LEVELS["2"] - 0.2, h: 0.03, color: [1, 0.97, 0.88, 1], surface: "glow" })),
    ],
    beams: [...blocks.flatMap((b) => b.beams), ...inside.beams],
    tubes: BIN,
    furniture: [...studyFurniture(id === "3" || id === "5"), ...inside.furniture],
    rooms: [
      { name: `corridor ${id}00C west`, at: [300, 226] }, { name: `corridor ${id}00C east`, at: [710, 226] }, { name: `study space ${id}${id === "2" ? "10" : "13"}`, at: [515, 140] },
      { name: `west stair hall ${id}00S2`, at: [119, 226] }, { name: `east stair hall ${id}00S1`, at: id === "2" ? [892, 203] : [892, 226] }, ...inside.rooms,
    ],
    lights: [...LAMPS, [475, 120], [540, 150], [115, 226, 3.1], [896, 226, 3.1]],
    hideLamps: true,
  };
}

export const UPPER_FLOORS: readonly PlanFloor[] = (["2", "3", "4", "5"] as const).map(upperFloor);

/** Its doors open to the left on every floor, into the lobby on floor 1 and the study spaces above. */
export const ELEVATORS: readonly PlanElevator[] = [{ car: "E1", at: [574.65, 104], faces: "left", floors: ["1", "2", "3", "4", "5"] }];
