// The Wond'ry lounge 200 on floor 2 of the Science and Engineering Building, and lab 212 behind its glass, from a 360 degree tour photo taken
// at [1084, 186]. Pixels of the level 2 sheet, 20 to a meter, and meters above that floor.
import type { FinishArea, PlanColumn } from "../interiorFinishes";
import type { PlanFurniture } from "../interiorFurniture";
import type { PlanFixture, PlanPoint, PlanPrism, PlanRect, PlanWall } from "../interiorPlan";

type Color = readonly [number, number, number, number];
const OAK: Color = [0.6, 0.38, 0.2, 1], OAK_TOP: Color = [0.72, 0.5, 0.3, 1], WHITE: Color = [0.92, 0.92, 0.9, 1], FRAME: Color = [0.75, 0.76, 0.77, 1], PANE: Color = [0.75, 0.85, 0.9, 0.35];
const CHARCOAL: Color = [0.17, 0.17, 0.19, 1], MESH: Color = [0.2, 0.2, 0.22, 1], RED: Color = [0.74, 0.16, 0.1, 1], BASE: Color = [0.36, 0.36, 0.35, 1], SCREEN: Color = [0.03, 0.03, 0.05, 1];
const LIME: Color = [0.55, 0.6, 0.12, 1], OLIVE: Color = [0.38, 0.4, 0.18, 1], GREEN: Color = [0.42, 0.68, 0.08, 1], YELLOW: Color = [0.85, 0.68, 0.12, 1], STONE: Color = [0.6, 0.57, 0.53, 1], STEEL: Color = [0.55, 0.57, 0.6, 1];

// Walls. The glass runs on one line in front of the maker rooms, and the west partition is oak panels up to a clerestory.
const FRONT = 133.6, WEST = 748, GLASS_HEAD = 3.25, DOOR_HEAD = 2.3, STRUCTURE = 4.2;
const FRONT_DOORS: readonly (readonly [number, number, "a" | "b"])[] = [[843, 861, "a"], [963, 981, "b"], [1002, 1020, "a"], [1193, 1212, "b"]];
const WEST_DOOR = [276, 293] as const;
const glass = (dir: PlanWall["dir"], at: number, from: number, to: number, doors: readonly (readonly [number, number, ...unknown[]])[] = []): PlanWall =>
  ({ dir, at, from, to, t: 0.4, style: "glass", openings: doors.map(([a, b]) => ({ kind: "open", a, b })) });
const wall = (dir: PlanWall["dir"], at: number, from: number, to: number): PlanWall => ({ dir, at, from, to, t: 1.8 });

/** Level 2's walls with the lounge as photographed: the glass front with its doors, the west partition, the closet closed off and the kitchenette niche. */
export function loungeWalls(walls: readonly PlanWall[]): PlanWall[] {
  const kept = walls.flatMap((w): PlanWall[] => {
    const is = (dir: PlanWall["dir"], at: number, from: number): boolean => w.dir === dir && Math.abs(w.at - at) < 1 && Math.abs(Math.min(w.from, w.to) - from) < 2;
    if (is("x", FRONT, 810)) return [];
    // The rooms start right behind the glass, so the solid walls drawn there go and their doors move onto it.
    if (is("x", 120.8, 947) || is("x", 102.8, 992)) return [];
    if (is("y", 988.8, 28)) return [{ ...w, from: 28, to: FRONT }];
    if (is("y", WEST, 103)) return [{ ...w, from: 103, to: 151.2 }];
    if (is("y", 753.2, 245)) return [];
    if (is("x", 146.8, 1233)) return [{ ...w, at: FRONT, to: 1262, from: 1233 }]; // the back of the kitchenette, drawn along its counter
    if (is("x", 135.6, 1263) || is("x", 148.8, 1260)) return [{ ...w, from: 1270, to: Math.max(w.from, w.to) }]; // they start inside the red wall
    if (is("y", 1186.4, 266)) return [{ ...w, openings: [{ kind: "shut", a: 289, b: 307 }] }];
    if (is("y", 1211.2, 287)) return [{ ...w, from: 266, to: 334 }];
    return [w];
  });
  return [
    ...kept, wall("x", 266, 1186.4, 1211.2),
    glass("x", FRONT, 810, 920, FRONT_DOORS.slice(0, 1)), glass("x", FRONT, 920, 1020, FRONT_DOORS.slice(1, 3)), glass("x", FRONT, 1020, 1073.2),
    glass("x", FRONT, 1073.2, 1133), glass("x", FRONT, 1133, 1233, FRONT_DOORS.slice(3)), glass("y", 1073.2, 106, FRONT),
    glass("y", WEST, 151.2, 223), glass("y", WEST, 223, 295, [WEST_DOOR]),
  ];
}

const box = (rect: PlanRect, y: number, h: number, color: Color, surface: PlanFixture["surface"] = "detail"): PlanFixture => ({ rect, y, h, color, surface });
/** A glazed leaf standing open, square to its wall. Swinging room doors are drawn solid. */
function openLeaf([x0, x1, y0, y1]: PlanRect): PlanFixture[] {
  const ends: PlanRect[] = x1 - x0 > y1 - y0 ? [[x0, x0 + 2, y0, y1], [x1 - 2, x1, y0, y1]] : [[x0, x1, y0, y0 + 2], [x0, x1, y1 - 2, y1]];
  const height = DOOR_HEAD - 0.04;
  return [...ends.map((r) => box(r, 0.01, height, FRAME)), box([x0, x1, y0, y1], 0.01, 0.25, FRAME), box([x0, x1, y0, y1], height - 0.1, 0.1, FRAME), box([x0 + 0.3, x1 - 0.3, y0 + 0.3, y1 - 0.3], 0.26, height - 0.36, PANE, "glass")];
}
const GLAZING: PlanFixture[] = [
  ...FRONT_DOORS.flatMap(([a, b, hinge]) => [
    box([a, b, FRONT - 0.5, FRONT + 0.5], DOOR_HEAD, GLASS_HEAD - DOOR_HEAD, PANE, "glass"), box([a, b, FRONT - 1.5, FRONT + 1.5], DOOR_HEAD, 0.09, FRAME),
    ...openLeaf(hinge === "a" ? [a - 1.2, a, FRONT - 18, FRONT - 2] : [b, b + 1.2, FRONT - 18, FRONT - 2]),
  ]),
  box([WEST - 0.5, WEST + 0.5, ...WEST_DOOR], DOOR_HEAD, GLASS_HEAD - DOOR_HEAD, PANE, "glass"), box([WEST - 1.5, WEST + 1.5, ...WEST_DOOR], DOOR_HEAD, 0.09, FRAME),
  ...openLeaf([WEST - 18, WEST - 2, WEST_DOOR[0] - 1.2, WEST_DOOR[0]]),
  // Plaster from the head of the glass to the structure.
  box([810, 1262, FRONT - 2.4, FRONT + 2.4], GLASS_HEAD, STRUCTURE - GLASS_HEAD, WHITE), box([WEST - 2.4, WEST + 2.4, 152, 295], GLASS_HEAD, STRUCTURE - GLASS_HEAD, WHITE),
  // Oak panels in front of the glass, one with a whiteboard.
  box([864, 920, FRONT + 1.8, FRONT + 4.6], 0, 2.6, OAK, "solid"), box([869, 915, FRONT + 4.6, FRONT + 5.4], 0.85, 1.4, WHITE), box([868, 916, FRONT + 4.6, FRONT + 6.2], 0.8, 0.05, OAK_TOP),
  box([WEST + 1.8, WEST + 4, 152, 273], 0, 2.6, OAK, "solid"), ...[176, 200, 224, 248].map((y) => box([WEST + 4, WEST + 4.1, y - 0.2, y + 0.2], 0, 2.6, [0.4, 0.24, 0.12, 1])),
];

// Ceiling: straight grey baffles running north to south in three staggered rows, with a light tube in place of every sixth of the middle row.
const PITCH = 8.6, LED_EVERY = 6, BAFFLE_FOOT = 3.5;
const ROWS: readonly { y: readonly [number, number]; shift: number }[] = [{ y: [137, 163], shift: 0.5 }, { y: [159, 221], shift: 0 }, { y: [217, 244], shift: 0.5 }];
const LED_SPAN = [146, 234] as const;
/** Baffles and light tubes from x0 to x1. The tubes only glow: the floor's lamps light the room. */
export function baffles(x0: number, x1: number): PlanFixture[] {
  const count = Math.floor((x1 - x0) / PITCH);
  return ROWS.flatMap(({ y, shift }) => Array.from({ length: count }, (_, i): PlanFixture => {
    const x = x0 + (i + 0.25 + shift) * PITCH;
    return !shift && i % LED_EVERY === LED_EVERY / 2 ? box([x - 1.2, x + 1.2, ...LED_SPAN], BAFFLE_FOOT, 0.06, [1, 0.98, 0.94, 1], "glow") : box([x - 0.6, x + 0.6, ...y], BAFFLE_FOOT, 0.32, [0.6, 0.62, 0.63, 1]);
  }));
}

// The atrium edge: a white half wall from the closet west to where the bar rail starts, with an oak ledge and a work counter on brackets.
const EDGE: PlanPoint[] = [[944, 322.9], [1020.9, 319], [1112.3, 320.8], [1185.4, 329]], COUNTER: PlanPoint[] = [[944, 322.9], [1020.9, 319], [1112.3, 320.8], [1124, 322.1]];
/** Pieces along a line, from `near` to `far` pixels to its left. */
function along(line: readonly PlanPoint[], near: number, far: number, y: number, h: number, color: Color, solid = true): PlanPrism[] {
  const off = (i: number, by: number): PlanPoint => {
    const [ax, ay] = line[Math.max(0, i - 1)]!, [bx, by1] = line[Math.min(line.length - 1, i + 1)]!, long = Math.hypot(bx - ax, by1 - ay);
    return [line[i]![0] + (by1 - ay) / long * by, line[i]![1] - (bx - ax) / long * by];
  };
  return line.slice(1).map((_, i) => ({ points: [off(i, near), off(i + 1, near), off(i + 1, far), off(i, far)], y, h, color, solid }));
}
/** The ends of the rail that the half wall replaces. */
export const LOUNGE_EDGE = { west: EDGE[0]!, east: EDGE[EDGE.length - 1]! };
const ATRIUM_COUNTER: PlanPrism[] = [
  // Thick enough to cover the steps of the slab, which stops up to 4 pixels short of the edge.
  ...along(EDGE, 0, 4.5, 0, 1, WHITE), ...along(EDGE, -0.4, 5, 1, 0.14, OAK_TOP), ...along(EDGE, 4.5, 5, 0, 0.1, BASE, false), ...along(COUNTER, 4.5, 14, 0.9, 0.05, OAK_TOP),
];
const BRACKETS: PlanFixture[] = Array.from({ length: 8 }, (_, i) => 956 + i * 22).map((x) => box([x - 0.4, x + 0.4, 309, 311], 0.62, 0.28, STEEL));

/** A soft seat without a back: a flat oval. */
function pouf([x, y]: PlanPoint, width: number, depth: number, h: number, color: Color): PlanPrism {
  // Rounder than a box and squarer than an ellipse.
  const bulge = (v: number): number => Math.sign(v) * Math.abs(v) ** 0.7;
  return { points: Array.from({ length: 16 }, (_, i): PlanPoint => { const a = (i + 0.5) / 16 * 2 * Math.PI; return [x + bulge(Math.cos(a)) * width * 10, y + bulge(Math.sin(a)) * depth * 10]; }), y: 0.04, h, color, solid: true };
}
const block = ([x0, x1, y0, y1]: PlanRect, y: number, h: number, color: Color): PlanPrism => ({ points: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], y, h, color, solid: true });

// The red wall at the east end, angled toward the lounge, with two dark screens on its slant and a white panel facing west.
const SLANT: PlanPoint[] = [[1262, 166], [1285, 187]];
const onSlant = (from: number, to: number, y: number, h: number): PlanPrism => {
  const at = (t: number, out: number): PlanPoint => [1262 + 23 * t - 0.675 * out, 166 + 21 * t + 0.739 * out];
  return { points: [at(from, 0), at(to, 0), at(to, 1.4), at(from, 1.4)], y, h, color: SCREEN };
};
const RED_WALL: PlanPrism[] = [{ points: [[1262, 134.8], SLANT[0]!, SLANT[1]!, [1285, 134.8]], y: 0, h: STRUCTURE + 0.05, color: RED, solid: true }, onSlant(0.17, 0.83, 1.15, 0.6), onSlant(0.17, 0.83, 1.95, 0.6)];
// Beside it a niche with a small kitchen. The cupboards are oak, the splash back red.
const KITCHENETTE: PlanFixture[] = [
  box([1261, 1262, 140, 163], 0.75, 1.5, WHITE),
  box([1234, 1261, 135, 146], 0, 0.88, OAK, "solid"), box([1234, 1261, 135, 146.6], 0.88, 0.04, WHITE), box([1234, 1261, 134.6, 135], 0.92, 0.5, RED), box([1234, 1261, 134.6, 141], 1.42, 0.85, OAK),
  ...[1240.8, 1247.5, 1254.2].flatMap((x) => [box([x - 0.15, x + 0.15, 146, 146.1], 0.08, 0.76, CHARCOAL), box([x - 0.15, x + 0.15, 141, 141.1], 1.45, 0.79, CHARCOAL)]),
];

// Furniture of the lounge.
const LOUNGE_THINGS: PlanFixture[] = [
  box([964, 1014, 222, 255], 0.008, 0.03, [0.6, 0.56, 0.5, 1]), // shag rug
  box([1028, 1042, 228.5, 234], 0.62, 0.03, WHITE), box([1028, 1042, 228.5, 229.2], 0, 0.62, WHITE), // tablet table over an arm
];
const LOUNGE_BLOCKS: PlanPrism[] = [
  block([1018, 1044, 262, 263.2], 0, 1.35, MESH), block([942.5, 966, 264, 265.2], 0, 1.35, MESH),
  pouf([1030, 201], 1.5, 1.1, 0.4, YELLOW), pouf([784, 226], 1.2, 0.8, 0.4, STONE), pouf([786, 200], 1.2, 0.8, 0.4, YELLOW), pouf([765, 254], 0.65, 0.65, 0.4, GREEN), pouf([892, 149], 1.2, 0.75, 0.4, STONE),
];
const high = (x: number, y: number): PlanFurniture[] => [
  { kind: "roundTable", at: [x, y], size: [0.75, undefined, 1.05], color: WHITE },
  ...[0, 120, 240].map((a): PlanFurniture => ({ kind: "stool", at: [x + 13 * Math.sin(a * Math.PI / 180), y - 13 * Math.cos(a * Math.PI / 180)], turn: a + 180, size: [0.4, undefined, 0.75], color: STONE })),
];
const LOUNGE_FURNITURE: PlanFurniture[] = [
  { kind: "sofa", at: [990, 264], size: [1.9, 0.85], count: 2, color: LIME, trim: OLIVE },
  { kind: "armchair", at: [1034, 243], turn: 270, color: LIME, trim: OLIVE }, { kind: "armchair", at: [948, 249], turn: 90, color: LIME, trim: OLIVE },
  { kind: "roundTable", at: [966, 254], size: [0.5, undefined, 0.55], color: STEEL, trim: OAK },
  { kind: "sofa", at: [761, 215], turn: 90, size: [2, 0.85], count: 2, color: LIME, trim: OLIVE },
  ...high(815, 268), ...high(838, 302),
  ...[955, 1016, 1085].map((x): PlanFurniture => ({ kind: "officeChair", at: [x, 298], turn: 180, color: WHITE, trim: FRAME })),
];

// Lab 212: benches with a raised shelf along the north side and one in the middle, a cabinet by the glass, a tool chest and a whiteboard. Beside it a small meeting room.
const BENCHES: readonly PlanPoint[] = [[1122, 50], [1158, 50], [1194, 50], [1230, 50], [1146, 98]];
const LAB_FURNITURE: PlanFurniture[] = [
  ...BENCHES.flatMap((at): PlanFurniture[] => [
    { kind: "table", at, size: [1.5, 0.75, 0.9], color: OAK_TOP, trim: FRAME },
    { kind: "stool", at: [at[0], at[1] + 13], size: [0.4, undefined, 0.65], turn: 180, color: WHITE },
  ]),
  { kind: "table", at: [1108, 116], size: [1.3, 0.75, 0.8], color: CHARCOAL, trim: CHARCOAL },
  { kind: "drawers", at: [1246, 90], turn: 270, size: [0.8, 0.5, 0.95], count: 5, color: CHARCOAL }, { kind: "bin", at: [1172, 112] },
  { kind: "table", at: [1040, 84], size: [1.5, 0.8], count: 4, color: WHITE, trim: FRAME },
];
const LAB_FIXTURES: PlanFixture[] = [
  ...BENCHES.map(([x, y]) => box([x - 14, x + 14, y - 7, y - 2], 0.9, 0.3, STEEL)),
  box([1075, 1096, 101, 111], 0, 2.6, OAK, "solid"), box([1080, 1091, 113, 131], 0.05, 1.95, WHITE, "solid"),
  box([1252, 1253, 101, 130], 0.9, 1.2, WHITE), box([989.8, 990.6, 60, 110], 0.8, 1.4, WHITE),
];

const CARPET = { kind: "carpet", color: [0.27, 0.25, 0.235, 1] } as const, SOFFIT = { kind: "plain", height: 3.3, lights: { kind: "can", every: [2.2, 2] } } as const;
/** Everything the lounge and lab add to floor 2, except the walls. */
export const LOUNGE: { areas: FinishArea[]; columns: PlanColumn[]; fixtures: PlanFixture[]; prisms: PlanPrism[]; furniture: PlanFurniture[] } = {
  areas: [
    { rect: [WEST + 1, 1345, FRONT + 1, 345], floor: CARPET, base: { color: BASE } }, { rect: [1345, 1395, 165, 345], floor: CARPET },
    { rect: [WEST + 1, 1264, FRONT + 1, 246], ceiling: { kind: "plain", height: STRUCTURE, color: [0.02, 0.02, 0.022, 1] } }, // the open structure, painted black
    { rect: [WEST + 1, 1345, 246, 334], ceiling: SOFFIT }, { rect: [1264, 1345, 149.7, 246], ceiling: SOFFIT },
    { rect: [1074, 1253, 8, FRONT - 1], floor: { kind: "concrete", color: [0.5, 0.5, 0.49, 1] }, ceiling: { kind: "tile", height: 3.3, lights: { kind: "panel", every: [2.4, 2.4] } } },
    { rect: [905, 1073, 8, FRONT - 1], floor: CARPET, ceiling: { kind: "tile", height: 3.3, lights: { kind: "panel", every: [2.4, 2.4] } } },
  ],
  columns: [[1060, 264], [913, 280]].map(([x, y]) => ({ at: [x!, y!], size: 0.85, round: true, color: CHARCOAL })),
  fixtures: [...GLAZING, ...baffles(752, 1262), ...BRACKETS, ...KITCHENETTE, ...LOUNGE_THINGS, ...LAB_FIXTURES],
  prisms: [...ATRIUM_COUNTER, ...RED_WALL, ...LOUNGE_BLOCKS],
  furniture: [...LOUNGE_FURNITURE, ...LAB_FURNITURE],
};

/** The drum wall of the Clark stair on this floor: `inner` toward the stairs and white toward the lounge. The facets numbered in `panes` are
 * the four-pane window with an oak bench under it. A facet lists its inner edge, then its outer one; `centre` is the middle of the drum. */
export function loungeDrum(facets: readonly (readonly PlanPoint[])[], panes: readonly number[], centre: PlanPoint, inner: Color, top: number): PlanPrism[] {
  const sill = 1, head = 3.1;
  const out = ([x, y]: PlanPoint, by: number): PlanPoint => { const r = Math.hypot(x - centre[0], y - centre[1]); return [x + (x - centre[0]) / r * by, y + (y - centre[1]) / r * by]; };
  const post = ([x, y]: PlanPoint): PlanPrism => ({ points: [[x - 1.5, y - 1.5], [x + 1.5, y - 1.5], [x + 1.5, y + 1.5], [x - 1.5, y + 1.5]], y: sill, h: head - sill, color: FRAME });
  return facets.flatMap((points, i): PlanPrism[] => {
    const [, , far, near] = points as [PlanPoint, PlanPoint, PlanPoint, PlanPoint], ring = (a: number, b: number): PlanPoint[] => [out(near, a), out(far, a), out(far, b), out(near, b)];
    const solid = (y: number, h: number): PlanPrism[] => [{ points, y, h, color: inner, solid: true }, { points: ring(0, 0.6), y, h, color: WHITE }];
    if (!panes.includes(i)) return solid(0, top);
    return [
      ...solid(0, sill), { points, y: sill, h: head - sill, color: PANE, glass: true }, ...solid(head, top - head), post(out(near, -2)), post(out(far, -2)),
      { points: ring(0, 10), y: 0, h: 0.46, color: OAK, solid: true }, { points: ring(0, 2), y: 0.46, h: sill - 0.46, color: OAK_TOP, solid: true },
    ];
  });
}
