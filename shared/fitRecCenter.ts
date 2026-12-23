import { REC_FIELD_PAINT, REC_FIELD_PAVEMENTS, REC_FIELD_SIGNS, REC_FIELD_SLABS } from "./fitRecFields";
import type { CurtainGable, FittedDoor, Massing, Pavement, RoofStrip, Slab, Stair, Volume } from "./buildingSpecs";

// Vanderbilt Recreation and Wellness Center, OSM way/544597213. References: data/reference/recreation-wellness-center (Google Earth 3D
// 10/2025, Street View 01/2025). Grid 6.1 degrees like the lidar fit: u runs north (a little east), w runs east. Plan from the OSM
// footprint; heights from the lidar canopy grid (data/lidar/out/building-chm.json, read in 2 m steps): field house eaves 12.5 to 13.5
// and ridge 24.2 over w -373, the west wing, core and north strip 13, gym 15, west wing raised blocks 15.6 and 18, core plant
// enclosure 17 to 18, the strip beside the field house 8 to 9, the pool bay roof falling from 10.5 at the core to 7 at its edge.
// Values marked "estimate" are read from the photos. No logos or lettering are modelled (the gold V on the south gable is left out).
const GRID = 6.1;
// The building base is the lowest ground under the footprint (the track side), so ground-level parts on the higher
// sides are lifted by the measured terrain difference: north and south-west, and the south-east corner.
const LIFT = 2.25, LIFT_SE = 1.8;

// Field house: OSM east face w -332, west wall at the lidar step w -413.6, south u -1009 and north gable u -869.6.
const FH_S = -1009.0, FH_N = -869.6, FH_W = -413.6, FH_E = -332.0;
const FH_EAVE = 12.6, FH_RIDGE = 11.6;
const FH_BAYS = 12; // equal bays down the east side (Earth east, Street View SE count 12)
const FH_BRICK = 4.6; // brick ground storey (Street View SE), estimate
const FH_GLASS = 7.4; // curtain glass starts over the brick base and stone band on the gable ends (Street View S gable), estimate
const FH_OVER = 0.3; // CONFIG.massing.gable.sideOver: the roof plane reaches the eave height this far out from the wall
const FH_HALF = (FH_E - FH_W) / 2 + FH_OVER, FH_MID = (FH_E + FH_W) / 2;

// Core, gym and west wing. Core west face at the OSM notch line w -462; east face w -424.5 (lidar step).
const CORE_S = -1004.0, CORE_W = -462.0, CORE_E = -424.5, GYM_S = -938.5, GYM_N = -877.5, NORTH = -864.2;
const SPINE_W = -467.2, SPINE_E = -460.8, SPINE_S = -966.5, SPINE_N = -861.0; // the gabled front stands 3 m proud of the north face (lidar)
const WW_E = -467.2, SPLIT = 9.7; // west wing: two window storeys under the upper stone band, a brick top storey (Street View SW)
const BANDS: [number, number][] = [[4.7, 0.6], [SPLIT, 0.7]]; // two cream stone bands on the west wing (Street View SW), estimate

// Pool bay: circle through the OSM arc (centre u -994.3, w -444.5, radius 16.6, residual under 0.1 m).
const BAY_U = -994.3, BAY_W = -444.5, BAY_R = 16.6;
const BAY_GLASS = 6.0, BAY_LINTEL = 7.2, BAY_EDGE = 7.5, BAY_TOP = 10.8; // glass storey, cream lintel, teal roof edge and top (lidar 7 to 10.5)

const rect = (u: [number, number], w: [number, number], eave: number, o: Partial<Volume> = {}): Volume => ({ u, w, eave, roof: "flat", ...o });

/** Two-tier west wing block: grouped windows below the upper band, plain brick above. */
function westBlock(u: [number, number], w: [number, number], roofColor: Volume["roofColor"], o: Partial<Volume> = {}, lower = "brick_rec_group"): Volume[] {
  return [
    { ...rect(u, w, SPLIT, { facade: lower, floors: 2, bayWidth: 4.4, roofColor }), ...o },
    { ...rect(u, w, 13.2, { y0: SPLIT, facade: "brick_rec", floors: 1, roofColor }), ...(o.outline ? { outline: o.outline } : {}) },
  ];
}

/** Pure: polygon offset outward by d, for a ring of right-angle corners (no repeated or collinear points). */
export function offsetRing(ring: readonly [number, number][], d: number): [number, number][] {
  let area = 0;
  for (let i = 0; i < ring.length; i++) { const a = ring[i]!, b = ring[(i + 1) % ring.length]!; area += a[0] * b[1] - b[0] * a[1]; }
  const s = area > 0 ? 1 : -1, n = ring.length;
  const normal = (a: [number, number], b: [number, number]): [number, number] => {
    const du = b[0] - a[0], dw = b[1] - a[1], l = Math.hypot(du, dw);
    return [(s * dw) / l, (-s * du) / l];
  };
  return ring.map((p, i) => {
    const prev = ring[(i - 1 + n) % n]!, next = ring[(i + 1) % n]!;
    const n1 = normal(prev, p), n2 = normal(p, next);
    return [p[0] + d * (n1[0] + n2[0]), p[1] + d * (n1[1] + n2[1])];
  });
}

// West wing outline (OSM west face steps), north strip to the spine, south block to the notch.
const WEST: [number, number][] = [
  [-997.4, -501.6], [-966.5, -501.6], [-966.5, -498.4], [-957.6, -498.4], [-957.6, -494.6], [-924.5, -494.6], [-924.5, -498.3],
  [-889.6, -498.3], [-889.6, -495.2], [-869.2, -495.2], [-869.2, -481.2], [-864.2, -481.2], [-864.2, WW_E], [-966.5, WW_E],
  [-966.5, -466.3], [-997.4, -466.3],
];
const NORTH_WING: [number, number][] = [[-889.6, -495.2], [-869.2, -495.2], [-869.2, -481.2], [-864.2, -481.2], [-864.2, WW_E], [-889.6, WW_E]];

const bandVolume = (ring: [number, number][], y0: number, h: number, out = 0.1): Volume => {
  const outline = offsetRing(ring, out);
  const us = outline.map((p) => p[0]), ws = outline.map((p) => p[1]);
  return { u: [Math.min(...us), Math.max(...us)], w: [Math.min(...ws), Math.max(...ws)], outline, y0, eave: y0 + h, roof: "flat", solidWall: "stone", roofColor: "recWhite" };
};

/** Pure: ring of n + 1 points on the pool bay circle of radius r, both ends on grid line u = at, closed back through u = close. */
export function bayRing(r: number, at: number, close: number, n = 28): [number, number][] {
  const a = Math.acos(Math.min(1, (BAY_U - at) / r));
  const arc = Array.from({ length: n + 1 }, (_, i): [number, number] => {
    const phi = -a + (2 * a * i) / n;
    return [BAY_U - r * Math.cos(phi), BAY_W + r * Math.sin(phi)];
  });
  return [...arc, [close, arc[n]![1]], [close, arc[0]![1]]];
}
const bayVolume = (r: number, eave: number, o: Partial<Volume>): Volume => {
  const outline = bayRing(r, CORE_S, CORE_S + 1);
  const ws = outline.map((p) => p[1]);
  return { u: [BAY_U - r, CORE_S + 1], w: [Math.min(...ws), Math.max(...ws)], outline, eave, roof: "flat", ...o };
};
const bayU0 = BAY_U - (BAY_R + 0.35);
const BAY_SLOPE = (BAY_TOP - BAY_EDGE) * (CORE_S + 1 - bayU0) / (CORE_S - bayU0); // teal plane reaches BAY_TOP on the core face

const volumes: Volume[] = [
  // Field house: brick base, pale metal panels with a ribbon and fins per bay, light standing seam gable roof.
  rect([FH_S, FH_N], [FH_W, FH_E], FH_EAVE, { roof: "gable", ridge: FH_RIDGE, ridgeAlong: "u", roofColor: "recWhite", plainRoof: true, facade: "rec_fieldhouse", floors: 1, bayWidth: (FH_N - FH_S) / FH_BAYS }),
  // Strip between the core and the field house: low brick blocks round a narrow open court (lidar nodata), white roofs.
  rect([CORE_S, -968], [CORE_E, -418.5], 8.6, { facade: "brick_rec", floors: 2, roofColor: "recWhite" }),
  rect([-953, GYM_S], [-419.5, FH_W], 8.2, { facade: "brick_rec", floors: 2, roofColor: "recWhite" }),
  rect([GYM_S, -884], [CORE_E, FH_W], 13.2, { facade: "brick_rec", floors: 3, roofColor: "recWhite" }),
  rect([-884, FH_N], [CORE_E, FH_W], 15.4, { facade: "brick_rec", floors: 3, roofColor: "recWhite" }),
  rect([FH_N, NORTH], [CORE_E, -399.3], 8.5, { facade: "brick_rec", floors: 2, roofColor: "recWhite" }), // low north range along the gable, estimate
  rect([-1010.2, CORE_S + 0.5], [-426.4, FH_W], 3.6, { facade: "brick_rec", floors: 1, roofColor: "recWhite" }), // low south vestibule (OSM, lidar near ground), estimate
  // Core: brown membrane roof, four skylight strips, a brick plant enclosure; its east part runs to the court at u -968.
  rect([CORE_S, GYM_S], [CORE_W, CORE_E], 13.3, { facade: "brick_rec", floors: 3, roofColor: "recBrown" }),
  rect([-968, GYM_S], [CORE_E - 0.1, -419.5], 13.3, { facade: "brick_rec", floors: 3, roofColor: "recBrown" }),
  rect([-960, -944], [-442.5, -424.8], 16.8, { y0: 13.0, facade: "brick_rec", floors: 1, roofColor: "slate" }),
  bandVolume([[CORE_S, CORE_W], [GYM_S, CORE_W], [GYM_S, CORE_E], [CORE_S, CORE_E]], 10.5, 0.7),
  // Gym: grey ribbed roof, a shallow gable a little above the core (lidar 15).
  rect([GYM_S, GYM_N], [SPINE_E, CORE_E], 14.4, { roof: "gable", ridge: 0.8, ridgeAlong: "u", roofColor: "slate", plainRoof: true, facade: "brick_rec", floors: 3 }),
  rect([GYM_N, NORTH], [SPINE_E, CORE_E], 13.2, { facade: "brick_rec", floors: 3, roofColor: "recWhite" }),
  // Skylight spine: a narrow glazed gable between the west wing and the core, its gabled front proud of the north face.
  rect([SPINE_S, SPINE_N], [SPINE_W, SPINE_E], 13.2, { roof: "gable", ridge: 2.8, ridgeAlong: "u", roofColor: "slate", fineSeams: true, facade: "rec_glass", floors: 3, bayWidth: 2.4 }),
  // West wing: grouped windows on two storeys, two stone bands, brown and white flat roofs (Earth top, west).
  ...westBlock([-889.6, NORTH], [-495.2, WW_E], "recBrown", { outline: NORTH_WING }),
  ...westBlock([-924.5, -889.6], [-498.3, -481], "recWhite"),
  ...westBlock([-924.5, -889.6], [-481, WW_E], "recBrown"),
  ...westBlock([-940, -924.5], [-494.6, -481], "recWhite"),
  ...westBlock([-940, -924.5], [-481, WW_E], "recBrown"),
  ...westBlock([-957.6, -940], [-494.6, WW_E], "recBrown"),
  ...westBlock([-966.5, -957.6], [-498.4, WW_E], "recBrown"),
  // South block: blank brick ground storey and one long ribbon under the upper band on its south face (Street View SW).
  ...westBlock([-997.4, -966.5], [-501.6, -466.3], "recWhite", { groundFacade: "brick_rec" }, "brick_rec_ribbon"),
  rect([-918, -891.5], [-481, WW_E - 0.2], 15.6, { y0: 13.0, facade: "brick_rec", floors: 1, roofColor: "recBrown" }), // raised blocks (lidar 15.6, 18)
  rect([-891.5, -883.5], [-482, WW_E - 0.2], 18.2, { y0: 13.0, facade: "brick_rec", floors: 1, roofColor: "recBrown" }),
  ...BANDS.map(([y, h]) => bandVolume(WEST, y, h)),
  // Pool bay: glass storey behind cream piers, cream lintel, teal standing seam roof falling from the core to a curved edge.
  bayVolume(BAY_R - 0.7, LIFT, { solidWall: "brick", roofColor: "recWhite" }),
  // Solid glass: a windowed storey with ground at its foot would be drawn as brick foundation. A cream transom at door head.
  bayVolume(BAY_R - 0.7, BAY_GLASS, { y0: LIFT, solidWall: "recGlass", roofColor: "recWhite" }),
  bayVolume(BAY_R - 0.62, LIFT + 2.65, { y0: LIFT + 2.5, solidWall: "stone", roofColor: "recWhite" }),
  bayVolume(BAY_R + 0.1, BAY_LINTEL, { y0: BAY_GLASS, solidWall: "stone", roofColor: "recWhite" }),
  bayVolume(BAY_R + 0.35, BAY_EDGE, { y0: BAY_LINTEL - 0.1, slopeU: BAY_SLOPE, solidWall: "brick", roofColor: "recTeal", smoothRoof: false }),
];

// East side: a pale fin at each bay line over a brick pier, a dark roof slot above each inner fin (Earth east walk, top).
const bayLines = Array.from({ length: FH_BAYS + 1 }, (_, i) => FH_S + (i * (FH_N - FH_S)) / FH_BAYS);
const SLOT_REACH = 0.6; // slots run about 60% of the way from the eave to the ridge (Earth east walk), estimate
const roofStrips: RoofStrip[] = bayLines.slice(1, -1).map((u) => ({
  u, width: 0.9, w: [FH_MID + FH_HALF, FH_MID + FH_HALF * (1 - SLOT_REACH)], y: [FH_EAVE, FH_EAVE + FH_RIDGE * SLOT_REACH],
}));

const slabs: Slab[] = [
  ...bayLines.flatMap((u): Slab[] => [
    { u: [u - 0.3, u + 0.3], w: [FH_E, FH_E + 0.9], y0: FH_BRICK, h: FH_EAVE - FH_BRICK, tone: "recMullion" },
    { u: [u - 0.55, u + 0.55], w: [FH_E, FH_E + 0.45], y0: 0, h: FH_BRICK, tone: "recBrick", foundation: true },
  ]),
  // Gable ends: brick base with a cream stone band under the curtain glass (Street View S gable, Earth NE entry).
  ...[FH_S, FH_N].flatMap((u): Slab[] => {
    const s = u === FH_S ? -1 : 1;
    const span = (a: number, b: number): [number, number] => [Math.min(u + s * a, u + s * b), Math.max(u + s * a, u + s * b)];
    return [
      { u: span(0, 0.22), w: [FH_W, FH_E], y0: 0, h: FH_GLASS, facade: "brick_rec" },
      { u: span(0, 0.4), w: [FH_W - 0.1, FH_E + 0.1], y0: 5.0, h: 1.2, tone: "recStone" },
    ];
  }),
  // Core skylight strips (four across, Earth top south) and two plant units in the enclosure.
  ...[-1000.8, -988, -975.5, -963].map((u): Slab => ({ u: [u - 1.3, u + 1.3], w: [-455, -434], y0: 13.3, h: 0.8, tone: "recWhite" })),
  ...[-457.5, -440.5].map((w): Slab => ({ u: [-962.5, -960.4], w: [w - 6.5, w + 6.5], y0: 13.3, h: 0.25, tone: "recMullion" })), // light ridge caps, estimate
  { u: [-957, -951], w: [-439, -433], y0: 16.8, h: 1.2, tone: "recUnit" },
  { u: [-952, -947], w: [-432, -427], y0: 16.8, h: 1.0, tone: "recUnit" },
  { u: [-980, -973], w: [-482, -471], y0: 13.2, h: 1.8, tone: "recUnit" }, // south block rooftop unit (lidar 15)
  // Stone blocks at the core's south corners at the band (Street View S).
  { u: [CORE_S - 0.25, CORE_S + 2], w: [CORE_W - 0.25, CORE_W + 2], y0: 9.8, h: 1.8, tone: "recStone" },
  { u: [CORE_S - 0.25, CORE_S + 2], w: [CORE_E - 2, CORE_E + 0.25], y0: 9.8, h: 1.8, tone: "recStone" },
  // Tall narrow window at the south block's east end, between the bands (Street View SW).
  { u: [-997.6, -997.35], w: [-471.4, -469.9], y0: 5.4, h: 4.2, tone: "recGlass" },
  // South storefront: teal-framed glass beside the door under a stone lintel (Street View S gable), estimate.
  { u: [FH_S - 0.3, FH_S - 0.2], w: [-375, -367.3], y0: LIFT_SE + 0.15, h: 3.0, tone: "recGlass" },
  ...[-375, -372.4, -369.9, -367.3].map((w): Slab => ({ u: [FH_S - 0.36, FH_S - 0.2], w: [w - 0.08, w + 0.08], y0: LIFT_SE + 0.15, h: 3.0, tone: "copperGreen" })),
  ...[0.15, 2.3, 3.05].map((y): Slab => ({ u: [FH_S - 0.36, FH_S - 0.2], w: [-375, -363.5], y0: LIFT_SE + y, h: 0.1, tone: "copperGreen" })),
  { u: [FH_S - 0.5, FH_S - 0.2], w: [-376, -362.5], y0: LIFT_SE + 3.15, h: 0.55, tone: "recStone" },
  // North front of the spine: a flat entrance canopy, inferred (no photo of the north face).
  { u: [SPINE_N, SPINE_N + 2.5], w: [SPINE_W - 1.2, SPINE_E + 1.2], y0: LIFT + 3.2, h: 0.3, tone: "recStone" },
];

// Pool bay piers: eight cream piers round the glass storey (Street View S shows seven bays between them).
const BAY_A = Math.acos((BAY_U - CORE_S) / BAY_R);
const PIERS = 8;
const pierAngle = (i: number) => -BAY_A * 0.93 + (1.86 * BAY_A * i) / (PIERS - 1);
for (let i = 0; i < PIERS; i++) {
  const phi = pierAngle(i), r = BAY_R - 0.35;
  const u = BAY_U - r * Math.cos(phi), w = BAY_W + r * Math.sin(phi);
  slabs.push({ u: [u - 0.4, u + 0.4], w: [w - 0.45, w + 0.45], turn: (-phi * 180) / Math.PI, y0: 0, h: BAY_GLASS, tone: "recStone", foundation: true });
}

/** Door on the pool bay glass between piers i and i + 1, facing out. */
function bayDoor(name: string, i: number): FittedDoor {
  const phi = (pierAngle(i) + pierAngle(i + 1)) / 2, r = BAY_R - 0.7;
  return { name, u: BAY_U - r * Math.cos(phi), w: BAY_W + r * Math.sin(phi), y: LIFT, width: 1.8, height: 2.4, turn: 180 - (phi * 180) / Math.PI, glazed: true };
}

const doors: FittedDoor[] = [
  // Main entrance at the north end of the skylight spine: inferred from the Maps pin at the north end, not seen (trees hide the face).
  { name: "north-main", u: SPINE_N, w: (SPINE_W + SPINE_E) / 2, y: LIFT, width: 2.4, height: 2.9, storefront: true },
  { name: "south-storefront", u: FH_S - 0.22, w: -365.4, y: LIFT_SE, width: 2.0, height: 2.6, flip: true, storefront: "green" },
  bayDoor("pool-west", 1),
  bayDoor("pool-east", 4),
  { name: "south-block", u: -997.4, w: -491.5, y: LIFT, width: 2.2, height: 2.6, flip: true, painted: true }, // red double door (Street View SW)
];

const curtainGables: CurtainGable[] = [
  { u: FH_S, w: FH_MID, flip: true, width: FH_E - FH_W, y0: FH_GLASS, eave: FH_EAVE, ridge: FH_RIDGE, col: 2.45, row: 1.55 },
  { u: FH_N, w: FH_MID, width: FH_E - FH_W, y0: FH_GLASS, eave: FH_EAVE, ridge: FH_RIDGE, col: 2.45, row: 1.55 },
  { u: SPINE_N, w: (SPINE_W + SPINE_E) / 2, width: SPINE_E - SPINE_W, y0: LIFT + 3.5, eave: 13.2, ridge: 2.8, col: 1.6, row: 1.6 },
  { u: SPINE_S, w: (SPINE_W + SPINE_E) / 2, flip: true, width: SPINE_E - SPINE_W, y0: 13.2, eave: 13.2, ridge: 2.8, col: 1.6, row: 1.4 },
];

// South patio (Earth top south, patio SW, Street View S and SW): paving round the pool bay, a round medallion, a half court, a 1.9 m
// brick wall with stone coping on the street side, black iron fence and lamp posts at the south-west corner. Positions estimate.
const WALL_U = -1019.8, WALL_W0 = -486.0, WALL_W1 = -426.6;
const patio: Pavement = {
  tone: "paving",
  points: [[CORE_S + 0.5, -468], [CORE_S + 0.5, -426.6], [-1016.6, -427.2], [-1017.2, -433], [-1015.2, -440], [-1013.6, -447], [-1014.6, -454],
    [-1016.4, -460], [-1015.6, -465.5], [-1012, -468.5]],
};

/** Iron fence pickets every 0.3 m with a heavier post every 2.4 m; the rails are ground rails along the same line. */
const pickets = (a: [number, number], b: [number, number]): Slab[] => {
  const du = b[0] - a[0], dw = b[1] - a[1], n = Math.max(1, Math.round(Math.hypot(du, dw) / 0.3));
  return Array.from({ length: n + 1 }, (_, i): Slab => {
    const u = a[0] + (du * i) / n, w = a[1] + (dw * i) / n, half = i % 8 === 0 ? 0.07 : 0.025;
    return { u: [u - half, u + half], w: [w - half, w + half], h: i % 8 === 0 ? 1.75 : 1.6, tone: "recIron", onGround: true };
  });
};
const FENCE: [number, number][] = [[WALL_U, WALL_W0 - 0.7], [WALL_U, -504], [-999.5, -504], [-999.5, -501.6]];

const lamp = (u: number, w: number): Slab[] => [
  { u: [u - 0.08, u + 0.08], w: [w - 0.08, w + 0.08], h: 3.4, tone: "recIron", onGround: true },
  { u: [u - 0.2, u + 0.2], w: [w - 0.2, w + 0.2], h: 3.9, tone: "recWhite", onGround: true },
  { u: [u - 0.24, u + 0.24], w: [w - 0.24, w + 0.24], h: 4.0, tone: "recIron", onGround: true },
];

const site: Slab[] = [
  { u: [WALL_U - 0.25, WALL_U + 0.25], w: [WALL_W0, WALL_W1], h: 1.9, tone: "recBrick", cap: true, capTone: "recStone", onGround: true },
  { u: [WALL_U - 0.25, -1010.2], w: [WALL_W1 - 0.5, WALL_W1], h: 1.9, tone: "recBrick", cap: true, capTone: "recStone", onGround: true },
  { u: [WALL_U - 0.35, WALL_U + 0.35], w: [WALL_W0 - 0.7, WALL_W0], h: 2.1, tone: "recBrick", cap: true, capTone: "recStone", onGround: true }, // end pier
  ...FENCE.slice(1).flatMap((p, i) => pickets(FENCE[i]!, p)),
  ...lamp(-1016.5, -497), ...lamp(-1008, -499), ...lamp(-1016.8, -476), ...lamp(-1017.5, -455), ...lamp(-1017.8, -434),
  // Round paving medallion (two turned squares read as an octagon) west of the pool bay.
  { u: [-1012.1, -1008.7], w: [-463.6, -460.2], h: 0.2, tone: "recMedallion", onGround: true },
  { u: [-1012.1, -1008.7], w: [-463.6, -460.2], turn: 45, h: 0.2, tone: "recMedallion", onGround: true },
  // Red key on the west side of the OSM half court (way/724135900, drawn by the paths layer), where the aerial photo shows it, just above its plaza lift.
  // Its hoop is in shared/basketballHoops.ts.
  { u: [-1012.7, -1009.1], w: [-485.9, -480.1], h: 0.2, tone: "recKey", onGround: true },
  // South-east walk: bollards along the walk edge by the steps (Street View SE), estimate.
  ...[-352, -348.5, -345, -341.5, -334.5, -331].map((w): Slab => ({ u: [-1016.6, -1016.4], w: [w - 0.11, w + 0.11], h: 0.95, tone: "recIron", onGround: true })),
];

// Steps with handrails up to the field house south-east corner walk (Street View SE), estimate.
const stairs: Stair[] = [{ u: -1012.2, w: -338.0, width: 3.2, flip: true, rise: 0.85, rails: true, light: true }];

export const REC_CENTER: Massing = {
  grid: GRID, baseH: 0, closedEaves: true, volumes, slabs: [...slabs, ...site, ...REC_FIELD_SLABS], doors, curtainGables, roofStrips, stairs,
  pavements: [patio, ...REC_FIELD_PAVEMENTS], groundRails: [FENCE], groundPaint: REC_FIELD_PAINT, signs: REC_FIELD_SIGNS,
};

// Camera helpers for tests/e2e/views.ts.
export const REC_CENTER_GRID = GRID;
export const REC_CENTER_DOORS = doors.map((d) => ({ name: d.name ?? "", u: d.u, w: d.w, bearing: GRID + (d.turn ?? 0) + (d.flip ? 180 : 0) }));
