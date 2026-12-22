// The lower quad of The Ingram Commons, between the Commons Center drive and Hank Ingram House: the upper walk's junction plaza, the
// curved stair on each side of the bank, the switchback ramp, the straight stairs by Hank Ingram and Memorial, the statue terrace and
// Hank Ingram's walled brick patio. Traced from 2025 and 2026 aerials scaled to the building footprints (docs/fit-reports/ingram-commons.md).
// Everything is in Hank Ingram's grid and stands on its base, so it is part of that building's massing. Heights of steps and walls are
// estimates between the lidar levels at the foot and the head of the bank.
import type { GardenItem } from "./gardenKit";
import type { Massing, Pavement, PathRamp, Slab, Stair } from "./buildingSpecs";
import { toGrid } from "./grid";

type Point = [number, number];
type Grounds = Required<Pick<Massing, "pavements" | "pavingCourses" | "slabs" | "stairs" | "pathRamps" | "gardenWalls" | "gardenKit" | "shrubs">>;

export const HANK_GRID = 7.3;
/** Finished level of the upper walk above Hank Ingram's base. */
export const UPPER_WALK = 2.76;
/** Finished level of Hank Ingram's patio, one step under its door sill. */
export const HANK_PATIO = 2.94;
/** Centre of the bronze in world x, z. It faces south, with its back to the Commons Center. */
export const STATUE: Readonly<{ x: number; z: number }> = { x: 500.1, z: -814.5 };
export const STATUE_PLINTH = 0.44;

const at = (x: number, z: number): Point => toGrid(HANK_GRID, x, z);

/** A flight set at an angle: bearing is the compass direction from its head to its foot. */
function flight(x: number, z: number, bearing: number, y0: number, rise: number, risers: number, tread: number, landing: number, width: number): Stair {
  const [u, w] = at(x, z);
  return { u, w, turn: bearing - HANK_GRID, width, minW: width, y0, rise, risers, tread, landing, tone: "commonsWalk",
    rails: true, brickCheeks: true, slopedCheeks: true, cheekTone: "limestone", cheekWidth: 0.24, cheekHeight: 0.12 };
}

const CURVED = { risers: 10, tread: 0.52, landing: 1, width: 2.6 };
const curved = (x: number, z: number, bearing: number): Stair =>
  flight(x, z, bearing, 1.5, UPPER_WALK - 1.5, CURVED.risers, CURVED.tread, CURVED.landing, CURVED.width);

/** Head and compass bearing of the curved flights, west then east, shared with the terrain cuts under them. */
export const CURVED_STAIRS = [
  { x: 487.94, z: -812.02, bearing: -43.8 },
  { x: 512.74, z: -814.79, bearing: 42.7 },
] as const;

const MAIN_W = 629.15, MAIN_HEAD = -745.7;
const mainStair: Stair[] = [
  { u: MAIN_HEAD, w: MAIN_W, width: 2.2, minW: 2.2, y0: 1.86, rise: UPPER_WALK - 1.86, risers: 6, tread: 0.4, landing: 0.6 },
  { u: MAIN_HEAD + 2.6, w: MAIN_W, width: 2.2, minW: 2.2, y0: 0.96, rise: 0.9, risers: 6, tread: 0.4, landing: 1.5 },
].map((s): Stair => ({ ...s, tone: "commonsWalk", rails: true, brickCheeks: true, slopedCheeks: true, cheekWidth: 0.3, cheekHeight: 0.3 }));

const memorialHead = at(475.25, -812.7);
const memorialStair: Stair = { u: memorialHead[0], w: memorialHead[1], width: 2.1, minW: 2.1, y0: 0.78, rise: 1.82, risers: 12, tread: 0.4, landing: 0.8,
  tone: "commonsWalk", rails: true, brickCheeks: true, slopedCheeks: true, cheekWidth: 0.3, cheekHeight: 0.3 };

/** Centre line of the switchback ramp in world x, z with its walking height above the base. */
export const RAMP: readonly (readonly [number, number, number])[] = [
  [518.9, -808.3, 1.4], [518.9, -809.9, 1.46], [526.4, -811.6, 1.86], [526.4, -814.0, 1.9], [516.9, -815.0, 2.32], [516.9, -817.5, 2.36], [526.4, -818.8, UPPER_WALK],
];
/** Legs of one straight run cut into short pieces, so the slope stays even along them. */
const ramp: PathRamp = { points: RAMP.map(([x, z, y]) => [...at(x, z), y] as [number, number, number]), width: 1.8, rails: true, tone: "commonsWalk", curbTone: "limestone" };

// Outline of the upper walk where the stairs, the ramp and the two lawn arcs meet, world x, z.
const JUNCTION: readonly Point[] = [
  [484, -815.1], [489.6, -815.7], [487.05, -812.85], [488.85, -811.1], [491.2, -813.4], [494, -815.4], [497.5, -816.5],
  [502.7, -816.5], [505.8, -816], [508.8, -815], [511.8, -813.9], [513.7, -815.65], [510.6, -818], [517, -818.95],
  [525.6, -819.8], [525.6, -817.75], [530.55, -818.45], [530.9, -820], [530.3, -823.2], [527.3, -822.5], [517, -821.3], [508.9, -820.4],
  [507.6, -822.4], [503.2, -820.9], [499.5, -820.3], [496, -820.6], [492.3, -822.1], [490.7, -820.3], [493.4, -818.5], [484, -817.4],
];
export const JUNCTION_RING: readonly Point[] = JUNCTION;

const TERRACE = { x0: 497.5, x1: 502.7, front: -816.6, back: -814.6 };
const apse = Array.from({ length: 11 }, (_, i): Point => {
  const a = Math.PI * i / 10, r = (TERRACE.x1 - TERRACE.x0) / 2;
  return [STATUE.x + r * Math.cos(a), TERRACE.back + r * 0.86 * Math.sin(a)];
});
export const TERRACE_RING: readonly Point[] = [[TERRACE.x0, TERRACE.front], [TERRACE.x1, TERRACE.front], ...apse];

/** A run of thin boxes along a line in world x, z (granite edging). */
function edging(line: readonly Point[], width: number, y0: number, h: number, tone: Slab["tone"]): Slab[] {
  return line.slice(1).map((b, i): Slab => {
    const a = line[i]!, [u0, w0] = at(...a), [u1, w1] = at(...b);
    const u = (u0 + u1) / 2, w = (w0 + w1) / 2, half = Math.hypot(u1 - u0, w1 - w0) / 2 + 0.05;
    return { u: [u - half, u + half], w: [w - width / 2, w + width / 2], turn: Math.atan2(w1 - w0, u1 - u0) * 180 / Math.PI, y0, h, tone };
  });
}
function block(x: number, z: number, across: number, deep: number, y0: number, h: number, turn = 0, tone: Slab["tone"] = "commonsGranite"): Slab {
  const [u, w] = at(x, z);
  return { u: [u - deep / 2, u + deep / 2], w: [w - across / 2, w + across / 2], turn: turn - HANK_GRID, y0, h, tone };
}

const deck = (ring: readonly Point[], y: number, tone: "commonsWalk" | "plaza"): Pavement =>
  ({ points: ring.map(([x, z]) => at(x, z)), y, tone, foundation: true });
const surface = (ring: readonly Point[], y: number): Pavement => ({ points: ring.map(([x, z]) => at(x, z)), y, tone: "redBrick" });

// Planting beds on the bank, world x, z: mulch under the trees between the stairs, the beds inside the ramp and by Memorial's steps.
const BEDS: readonly (readonly Point[])[] = [
  [[489.4, -810.4], [491.6, -812.7], [494.2, -814.7], [497.2, -815.9], [497.3, -812.4], [502.9, -812.4], [503, -815.9], [505.6, -815.4], [508.5, -814.4], [511.1, -813.2],
    [514.6, -809.6], [511, -808.4], [506, -809], [500, -809.4], [494, -809], [490.4, -807.6]],
  [[520.5, -811.7], [525, -813.1], [517.8, -814.1], [516.6, -811.9]],
  [[518, -816.1], [525.4, -815.1], [525.4, -817.4], [518, -816.9]],
  [[477.2, -807], [482.3, -806.6], [486.4, -812.4], [488.6, -815.2], [477, -813.9]],
];
const SHRUBS: readonly (readonly [number, number, number])[] = [
  [492.2, -811.4, 0.8], [494.4, -812.8, 0.7], [496.2, -811.2, 0.9], [495.9, -814.2, 0.6], [504.2, -811.3, 0.9], [504.3, -814, 0.6], [506.4, -812.6, 0.8], [508.8, -811.4, 0.7],
  [510.7, -810.4, 0.8], [498.4, -810.9, 0.7], [501.8, -810.8, 0.7], [519.4, -812.6, 0.6], [521.6, -813, 0.6], [520.2, -816.4, 0.6], [523, -816.2, 0.6],
  [479, -809, 0.8], [480.8, -811.4, 0.7], [483, -810.6, 0.9], [484.6, -813, 0.7], [479.6, -812.6, 0.8], [481.6, -808.2, 0.7],
];

// Hank Ingram's patio runs along the west front behind a low brick wall. The wall breaks once for the walk to the door.
const PATIO_WEST = 629.85, PATIO: Point = [-772.2, -748.6], FRONT = 639.05;
const patioWall = (a: number, b: number): Point[] => [[a, PATIO_WEST], [b, PATIO_WEST]];
const seatWall = (line: readonly Point[], y = HANK_PATIO, h = 0.5): NonNullable<Massing["gardenWalls"]>[number] =>
  ({ points: line.map(([u, w]) => [u, w, y + h] as [number, number, number]), side: 1, width: 0.38, kind: "commons", level: true });

export const HANK_TABLES: readonly Point[] = [[-751.6, 633.2], [-760.6, 632.8], [-764.8, 634.6], [-769.2, 632.9]];

const lawnChair = (x: number, z: number, facing: number): GardenItem => {
  const [u, w] = at(x, z);
  return { kind: "chair", tone: "lawn", u, w, facing };
};
/** Black slatted bench, long side across the way it faces (compass degrees). */
function bench(x: number, z: number, facing: number): Slab[] {
  const s = Math.sin(facing * Math.PI / 180), c = Math.cos(facing * Math.PI / 180);
  const part = (out: number, side: number, across: number, deep: number, rise: number, h: number): Slab => {
    const { y0: _, ...rest } = block(x + s * out + c * side, z + c * out - s * side, across, deep, 0, h, facing, "iron");
    return { ...rest, onGround: true, rise };
  };
  return [
    { ...part(0, 0, 1.8, 0.44, 0.41, 0.05), sit: { face: "+u" } },
    ...[0.52, 0.66, 0.8].map((y) => part(-0.24, 0, 1.8, 0.035, y, 0.09)),
    ...[-0.82, 0.82].flatMap((side) => [part(0.17, side, 0.05, 0.05, 0, 0.62), part(-0.24, side, 0.05, 0.05, 0, 0.88), part(-0.03, side, 0.06, 0.46, 0.6, 0.035)]),
  ];
}

const [plaqueU, plaqueW] = at(STATUE.x - 0.1, STATUE.z - 1.3 - 0.26);

/** Lampposts seen in the aerials, at the points of the beds where the walks part, and one behind the statue terrace. World x, z. */
export const COMMONS_LAMPS: readonly Point[] = [[486.6, -818.9], [511.3, -821.7], [496.4, -812.8]];

export const LOWER_QUAD: Grounds & Required<Pick<Massing, "signs">> = {
  signs: [{ u: plaqueU, w: plaqueW, y0: UPPER_WALK + 0.03, width: 0.54, height: 0.2, flip: true, turn: -HANK_GRID, text: "MARTHA RIVERS INGRAM", bg: "#1d1a17", fg: "#c9a86a", border: "#c9a86a" }],
  pavements: [
    deck(JUNCTION, UPPER_WALK, "commonsWalk"),
    deck(TERRACE_RING, UPPER_WALK, "plaza"), surface(TERRACE_RING, UPPER_WALK + 0.01),
    ...BEDS.map((ring): Pavement => ({ points: ring.map(([x, z]) => at(x, z)), tone: "mulch" })),
    { points: [[PATIO[0], PATIO_WEST], [PATIO[1], PATIO_WEST], [PATIO[1] + 2.2, PATIO_WEST + 0.4], [PATIO[1] + 2.2, 633.9], [PATIO[1], 633.9], [PATIO[1], FRONT], [PATIO[0], FRONT]],
      y: HANK_PATIO, tone: "plaza", foundation: true },
    { points: [[PATIO[0], PATIO_WEST], [PATIO[1], PATIO_WEST], [PATIO[1] + 2.2, PATIO_WEST + 0.4], [PATIO[1] + 2.2, 633.9], [PATIO[1], 633.9], [PATIO[1], FRONT], [PATIO[0], FRONT]],
      y: HANK_PATIO + 0.01, tone: "redBrick" },
  ],
  // The terrace bricks lie in a herringbone, as in the 2026 photo.
  pavingCourses: [{ points: TERRACE_RING.map(([x, z]) => at(x, z)), bond: "commons", y: UPPER_WALK + 0.012 }],
  stairs: [...CURVED_STAIRS.map(({ x, z, bearing }) => curved(x, z, bearing)), ...mainStair, memorialStair],
  pathRamps: [ramp],
  slabs: [
    // Granite: the ring round the terrace, two seat blocks at its front, the plinth and the plaque stone.
    ...edging(TERRACE_RING.slice(1), 0.34, UPPER_WALK - 0.5, 0.56, "commonsGranite"),
    ...edging([TERRACE_RING.at(-1)!, TERRACE_RING[0]!], 0.34, UPPER_WALK - 0.5, 0.56, "commonsGranite"),
    { ...block(498.05, -815.75, 0.6, 1.5, UPPER_WALK, 0.47), sit: { face: "+w" } },
    { ...block(502.15, -815.75, 0.6, 1.5, UPPER_WALK, 0.47), sit: { face: "-w" } },
    block(STATUE.x, STATUE.z, 1.35, 1.6, UPPER_WALK, STATUE_PLINTH),
    block(STATUE.x - 0.1, STATUE.z - 1.3, 0.62, 0.42, UPPER_WALK, 0.26),
    ...bench(499, -821.3, 0), ...bench(481.2, -818.3, 0), ...bench(526.6, -824.2, 270),
  ],
  gardenWalls: [
    seatWall(patioWall(PATIO[0], -767.1)), seatWall(patioWall(-763.6, PATIO[1])),
    seatWall([[PATIO[0], 638.6], [PATIO[0], PATIO_WEST]].map(([u, w]): Point => [u! - 0.02, w!])),
  ],
  gardenKit: [
    // Groups of green lawn chairs, as scattered on the oval lawn.
    lawnChair(493.4, -826.3, 90), lawnChair(496.2, -825.6, 250), lawnChair(494.7, -828.5, 10),
    lawnChair(500.9, -825.2, 160), lawnChair(502.7, -826.6, 260), lawnChair(494.2, -834.4, 60), lawnChair(496.4, -835.4, 330), lawnChair(504.8, -838.3, 300),
  ],
  shrubs: [
    ...SHRUBS.map(([x, z, s]) => { const [u, w] = at(x, z); return { u, w, size: [s, s * 0.85, s] as [number, number, number] }; }),
    ...[-770.8, -767.6, -761.9, -759.4, -750.2].map((u) => ({ u, w: 638.2, y: HANK_PATIO, size: [0.7, 1.1, 0.7] as [number, number, number] })),
  ],
};
