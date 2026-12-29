import type { ArchHood, FeatureWindow, Massing, ParapetGable, Slab, Volume } from "./buildingSpecs";
import { GARLAND_ADDITION } from "./garlandAddition";
import { GARLAND_SITE } from "./garlandGarden";
import { addOpening, carvedBlock, onWall, type Wall, type WindowCuts } from "./garlandKit";

// Garland Hall, grid 6.6 deg. u runs north-ish, w runs east-ish. Plan from the OSM ring.
// Historic brick wings use USGS lidar eaves and rises. The east addition (opened 2025) postdates the lidar, so its
// heights are estimates read from the October 2025 Google Earth obliques against the historic eave.
const flat = (u: Volume["u"], w: Volume["w"], eave: number, extra: Partial<Volume> = {}): Volume =>
  ({ u, w, eave, roof: "flat", ...extra });

// The 2025 addition lives in shared/garlandAddition.
const details: Slab[] = [];
const box = (u: [number, number], w: [number, number], y0: number, h: number, tone: Slab["tone"]): Slab => ({ u, w, y0, h, tone });

const windows: FeatureWindow[] = [];
// Windows of the historic wings (f40/009, 109, 116; Library Lawn archive view): dark metal frames set into the brick, a narrow light at
// the head and foot, pale shades drawn over most of them, stone sills. In the ashlar ground storey they stand on the stone face.
const cuts: WindowCuts = [];
const BASE_H = 4.75; // limestone ground storey: the brick starts at the sills of the first brick floor (f40/109)
const ASHLAR_OUT = 0.13;
let blind = 0;
const sash = (wall: Wall, c: number, y: number, width: number, height: number): void => {
  const low = y < BASE_H - 0.5, drawn = [0.2, 0.55, 0.2, 0.2, 0.2, 0.2][blind++ % 6]!; // shades stop at uneven heights
  addOpening(details, cuts, wall, { c, y, width, height, depth: 0.14, reveal: "garlandRedBrick", ...(low ? { proud: ASHLAR_OUT } : {}),
    frame: 0.055, bar: 0.05, bars: [0.18, 0.55, 0.84], glass: "garlandDarkGlass", shade: [drawn, 1], clear: 0.45, calm: 0.35,
    sill: { tone: "garlandCarved", over: 0.07, out: 0.08, h: 0.13 } });
};
const triple = (wall: Wall, c: number, y: number, width: number, height: number, pitch: number): void => {
  for (const d of [-pitch, 0, pitch]) sash(wall, c + d, y, width, height);
};
const FLOORS = [5.2, 9.1, 13.05];
const westWall = (at: number): Wall => ({ axis: "w", at, out: -1 }), eastWall = (at: number): Wall => ({ axis: "w", at, out: 1 });
const southWall: Wall = { axis: "u", at: -200, out: -1 }, northWall: Wall = { axis: "u", at: -141, out: 1 };
// West side: three tall sashes per bay. The end blocks project past the central wall, so each row has its own wall plane.
for (const [w, bays] of [
  [124.8, [-187.4, -182.8, -178.2, -165, -160.4, -155.8]],
  [119.6, [-149.8, -144.1]],
  [120.5, [-197.5, -192.8]],
] as const) for (const y of [4.95, 8.95, 13.05]) for (const u of bays) triple(westWall(w), u, y, 0.85, 2.38, 1.09);
// South wing, south face: two groups of three each side of the oak doors, and one window per floor on its short east return.
const SOUTH_C = 131.55; // middle of the face, and of its portal
for (const y of FLOORS) {
  for (const d of [-8.35, -4.35, 4.35, 8.35]) triple(southWall, SOUTH_C + d, y, 0.8, 2.38, 1.06);
  sash(eastWall(142.6), -198.3, y, 0.9, 2.38);
}
for (const d of [-6.3, 6.3]) details.push(box([-200.12, -200], [SOUTH_C + d - 0.05, SOUTH_C + d + 0.05], 4.3, 13.2, "garlandBlack")); // downpipes
// Oak double doors under a pointed limestone arch, with the stone bay of two three-light windows over it (f40/009).
{
  const s = southWall, y = 4.3;
  details.push(onWall(s, [SOUTH_C - 2.35, SOUTH_C + 2.35], [0, 0.3], 0, 8.6, { tone: "garlandCarved" }));
  details.push(onWall(s, [SOUTH_C - 2.5, SOUTH_C + 2.5], [0, 0.42], 8.6, 0.22, { tone: "garlandCarved" }));
  details.push(onWall(s, [SOUTH_C - 1.85, SOUTH_C + 1.85], [0, 0.2], 8.82, 7.35, { tone: "garlandCarved" }));
  details.push(onWall(s, [SOUTH_C - 1.95, SOUTH_C + 1.95], [0, 0.28], 16.1, 0.2, { tone: "garlandCarved" }));
  for (const [y0, h] of [[9.3, 2.35], [13.2, 2.35]] as const) for (const d of [-1.06, 0, 1.06]) {
    addOpening(details, cuts, s, { c: SOUTH_C + d, y: y0, width: 0.84, height: h, depth: 0, proud: 0.24, reveal: "garlandCarved", bars: [0.55, 0.84], glass: "garlandDarkGlass", shade: [0.55, 1], clear: 0.45, calm: 0.35 });
  }
  details.push(onWall(s, [SOUTH_C - 1.2, SOUTH_C + 1.2], [0.3, 1.4], y - 0.25, 0.22, { tone: "limestone" })); // landing
  for (const side of [-1, 1]) for (const k of [0.24, 0.5, 0.76]) { // glazed slots in the two leaves
    details.push(onWall(s, [SOUTH_C + side * k * 1.3 - 0.045, SOUTH_C + side * k * 1.3 + 0.045], [0.5, 0.53], y + 1.15, 0.95, { tone: "garlandDarkGlass" }));
  }
  details.push(onWall(s, [SOUTH_C - 0.015, SOUTH_C + 0.015], [0.5, 0.53], y, 3.1, { tone: "garlandBlack" }));
}
// Carved stone block on the pier at the south-east corner, level with the top floor windows.
details.push(...carvedBlock(southWall, [141.25, 142.62], 0.12, 14.7, 0.95));

// North pavilion east gable beside the glass end: a single, a group of three and a single on every floor, the stone one included.
const NP_EAST_C = -145.35; // centre of the exposed east gable face
for (const [y, height] of [[1.45, 2.2], ...FLOORS.map((f) => [f, 2.38])] as [number, number][]) {
  for (const d of [-3.05, -1.0, 0, 1.0, 3.05]) sash(eastWall(141), NP_EAST_C + d, y, 0.78, height);
}
for (const [y0, h, out] of [[4.2, 0.16, 0.24], [4.36, 0.22, 0.34], [4.62, 0.12, 0.26]] as const) { // moulded course over the ground floor group (f40/116)
  details.push(onWall(eastWall(141), [NP_EAST_C - 1.85, NP_EAST_C + 1.85], [0, out], y0, h, { tone: "garlandCarved" }));
}
for (const u of [-174.25, -168.75]) {
  details.push({ u: [u - 0.68, u + 0.68], w: [121.87, 122.04], y0: 4.85, h: 4.8, tone: "limestone" });
}
// Refinished wood leaves, each with three glazed lights above three inset panels.
for (const u of [-172.1, -170.9]) {
  details.push({ u: [u - 0.57, u + 0.57], w: [124.54, 124.61], y0: 4.88, h: 2.67, tone: "door" });
  for (const d of [-0.33, 0, 0.33]) {
    details.push({ u: [u + d - 0.125, u + d + 0.125], w: [124.50, 124.54], y0: 6.35, h: 0.94, tone: "glass" });
  }
}

// The old north pavilion's north face: groups of three close-set sashes, the nearest about 2.9 m and 7.1 m in from each
// corner (web img0897, scaled against the window width; estimates).
for (const y of [1.15, ...FLOORS]) for (const c of [122.5, 126.7, 133.9, 138.1]) triple(northWall, c, y, 0.84, 2.38, 1.0);
// Brick corbel table under the north cornice (img0897): a small round brick arch over each top-floor sash, springing from
// little stone corbels. Arch row from about 16.45 to 17.3 m, scaled from the top window head (estimates).
const CORBEL_Y = 16.45, CORBEL_H = 0.85, CORBEL_W = 0.84;
const corbelArches: ArchHood[] = [];
for (const d of [-8.35, -4.35, 4.35, 8.35]) for (const k of [-1.06, 0, 1.06]) { // the same row on the south face (f40/021)
  corbelArches.push({ u: -200, w: SOUTH_C + d + k, flip: true, y: 16.45, width: 0.84, height: 0.85, rise: 0.42, frame: 0.12, frameTone: "garlandRedBrick" });
  details.push(onWall(southWall, [SOUTH_C + d + k - 0.63, SOUTH_C + d + k - 0.43], [0, 0.14], 16.6, 0.26, { tone: "garlandCarved" }));
}
for (const c of [122.5, 126.7, 133.9, 138.1]) {
  for (const d of [-1.0, 0, 1.0]) {
    corbelArches.push({ u: -141, w: c + d, y: CORBEL_Y, width: CORBEL_W, height: CORBEL_H, rise: CORBEL_W / 2, frame: 0.12, frameTone: "garlandRedBrick" });
  }
  for (const d of [-1.5, -0.5, 0.5, 1.5]) {
    details.push({ u: [-141, -140.86], w: [c + d - 0.1, c + d + 0.1], y0: CORBEL_Y + CORBEL_H - CORBEL_W / 2 - 0.26, h: 0.26, tone: "limestone" });
  }
}
// Brick corner pier at the north-east corner of the north pavilion, under the gable kneeler, with two stone set-offs (img0897).
details.push({ u: [-141, -140.75], w: [140.15, 141.05], y0: 4.2, h: 13.4, facade: "brick_garland_hall" });
for (const y of [11.2, 15.1]) details.push({ u: [-141, -140.65], w: [140.1, 141.1], y0: y, h: 0.32, tone: "limestone" });
// Three tall separate windows over the portal with stone mullions between them (web img0872-west-entrance), estimates.
for (const d of [-1.4, 0, 1.4]) windows.push({ u: -171.5 + d, w: 123.2, axis: "w", flip: true, y: 10.25, width: 1.05, height: 3.05, columns: 1 });

// Small triangular vents on the east slope of the slate hip (earth-topdown, h180, h315), stepped boxes in a pale grey
// to read as about 1.6 m triangles. The slope surface height at w comes from the lidar eave 17.1 and rise 3.1.
const hipVents: Slab[] = [-181, -160.2].flatMap((u): Slab[] => {
  const w = 137.5, roof = 17.1 + 3.1 * (141 - w) / 8.1 - 0.25;
  return [[0.8, 0, 0.45], [0.5, 0.45, 0.35], [0.2, 0.8, 0.3]].map(([half, lift, h]): Slab =>
    ({ u: [u - half!, u + half!], w: [w - 0.5, w + 0.6], y0: roof + lift!, h: h!, tone: "patio" }));
});

// Masonry parapet gables on both pavilions of the historic block (IMG_0901, img0897, earth2 corner-ne, corner-nw,
// face-east-1): the end wall rises above the slate with corner kneelers, stone-coped rakes and a short flat apex. Kneelers
// sit a little proud of the side walls to close the roof overhang. The exposed east gable of the north pavilion is centred
// on the face clear of the curtain wall. Heights are estimates: coping about 0.9 m over the lidar ridge.
const parapetGables: ParapetGable[] = [
  { u: NP_EAST_C, w: 141, axis: "w", width: 9.3, eave: 17.6, rise: 2.6, above: 0.9, apex: 1.6, kneeler: [1.0, 1.5], foot: 2.15, tone: "garlandRedBrick", facade: "brick_garland_hall" }, // face carries the arch from 15.45 m
  { u: -146.8, w: 119.6, axis: "w", flip: true, width: 12.2, eave: 17.6, rise: 2.6, above: 0.9, apex: 1.6, kneeler: [1.0, 1.1], tone: "garlandRedBrick", facade: "brick_garland_hall" },
  { u: -195.2, w: 142.6, axis: "w", width: 10.2, eave: 18.2, rise: 2.2, above: 0.9, apex: 1.6, kneeler: [1.0, 1.1], tone: "garlandRedBrick", facade: "brick_garland_hall" },
  { u: -195.2, w: 120.5, axis: "w", flip: true, width: 10.2, eave: 18.2, rise: 2.2, above: 0.9, apex: 1.6, kneeler: [1.0, 1.1], tone: "garlandRedBrick", facade: "brick_garland_hall" },
];
// Large pointed stone arch outlining the top windows on each exposed gable face (IMG_0901 east, corner-nw west). The hood
// sits on the parapet plane; below it limestone legs run down beside the top windows to about their mid height.
const GABLE_OUT = 0.14; // matches CONFIG.massing.parapetGable.out
const hoods: ArchHood[] = [
  { u: NP_EAST_C, w: 141 + GABLE_OUT, axis: "w", y: 15.55, width: 5.2, height: 3.6, rise: 3.3, frame: 0.42, pointed: true, panel: "garlandRedBrick" },
  { u: -146.95, w: 119.6 - GABLE_OUT, axis: "w", flip: true, y: 15.6, width: 5.0, height: 3.6, rise: 3.2, frame: 0.42, pointed: true, panel: "garlandRedBrick" },
  { u: -195.15, w: 120.5 - GABLE_OUT, axis: "w", flip: true, y: 15.6, width: 5.0, height: 3.8, rise: 3.2, frame: 0.42, pointed: true, panel: "garlandRedBrick" },
  ...corbelArches,
  // South doors of the old south wing: oak leaves in a pointed limestone arch (f40/009).
  { u: -200.3, w: SOUTH_C, flip: true, y: 4.3, width: 3.5, height: 4.0, rise: 1.6, frame: 0.42, pointed: true, panel: "garlandOak", frameTone: "garlandCarved" },
  // West portal (img0872-west-entrance): a deep limestone surround filling the bay, three pointed orders stepping out from the
  // vault mouth to about 4.8 m wide at the front (estimates).
  { u: -171.5, w: 122, axis: "w", flip: true, y: 4.85, width: 7.0, height: 4.8, pointed: true,
    opening: { width: 3.35, spring: 2.4, height: 3.95, orders: 3, step: 0.4, depthStep: 0.18 } },
];
// Portal piers and cap closing the sides and top of the projecting surround.
for (const u of [[-175.05, -174.0], [-169.0, -167.95]] as [number, number][]) {
  details.push({ u, w: [121.5, 122], y0: 4.85, h: 4.8, tone: "limestone" });
}
details.push({ u: [-175.2, -167.8], w: [121.4, 123.25], y0: 9.65, h: 0.28, tone: "limestone" });
for (const side of [-1, 1]) {
  const u = NP_EAST_C + side * 2.39;
  details.push({ u: [u - 0.21, u + 0.21], w: [141, 141 + GABLE_OUT + 0.12], y0: 14.2, h: 1.4, tone: "limestone" });
}

export const GARLAND: Massing = {
  grid: 6.6,
  baseH: BASE_H,
  baseTone: "stone",
  baseWarm: true, // cream limestone ground storey in img0897, not grey
  featureWindows: windows,
  windowCuts: [...cuts, ...GARLAND_ADDITION.windowCuts],
  parapetGables,
  hoods,
  volumes: [
    // Main block with hipped roof between the two gabled end pavilions (lidar eave 17.1, rise 3.1).
    { u: [-190.4, -152.6], w: [124.8, 141], eave: 17.1, roof: "hip", ridge: 3.1, ridgeAlong: "u", facade: "brick_garland_hall", bands: [], roofColor: "garlandSlate" },
    // End pavilions, ridge across the building (lidar 17.6 and 18.2 eave).
    { u: [-152.6, -141], w: [119.6, 141], eave: 17.6, roof: "gable", ridge: 2.6, ridgeAlong: "w", facade: "brick_garland_hall", bands: [], roofColor: "garlandSlate" },
    { u: [-200, -190.4], w: [120.5, 142.6], eave: 18.2, roof: "gable", ridge: 2.2, ridgeAlong: "w", facade: "brick_garland_hall", bands: [], roofColor: "garlandSlate" },
    // Full-height stone entrance bay, 7 m wide, 1.6 m proud of the west wall, to about 18.2 m (estimate, just above the 17.1 m eave).
    flat([-175, -168], [123.2, 124.8], 18.2, { y0: 9.65, solidWall: "stone" }),
    ...GARLAND_ADDITION.volumes,
  ],
  passages: [{
    // The wooden doors sit against the main wall behind a projecting pointed stone vestibule.
    bearingOffset: 90, u: [122, 124.8], w: [168, 175], floor: [4.85, 4.85], top: 9.65,
    mouth: { width: 3.35, spring: 2.4, height: 3.95 },
    vault: { width: 3.52, spring: 2.48, height: 4.02 },
    foundation: true, bands: [], recesses: [],
  }],
  doors: [{ u: -171.5, w: 124.8, y: 4.85, width: 2.4, height: 3.45,
    axis: "w", flip: true, arch: 0.75, pointed: true },
    // The gable doors and all three glazed entrances already have modeled leaves.
    { u: -200.3, w: SOUTH_C, y: 4.3, width: 2.4, height: 3.1, flip: true, visual: false },
    { u: -194.8, w: 145.07, y: 3.72, width: 1.5, height: 2.28, flip: true, visual: false },
    { u: -150.9, w: 143.3, y: 0.85, width: 2.3, height: 2.25, visual: false },
    { u: -152.65, w: 156.55, y: 0.1, width: 1.1, height: 2.35, axis: "w", visual: false },
    { u: -190.1, w: 157.24, y: 2.39, width: 1.12, height: 2.28, axis: "w" },
  ],
  stairs: [
    { u: -171.5, w: 120.2, y0: 3.14, width: 5, axis: "w", flip: true, rise: 1.71, trim: true, light: true, rails: true },
    ...GARLAND_SITE.stairs,
  ],
  ramps: [
    ...GARLAND_SITE.ramps,
    { u: [-168, -153], w: [120.2, 122], y: [4.85, 2.10], axis: "u", rails: true, tone: "stone" },
  ],
  slabs: [
    ...details,
    ...GARLAND_ADDITION.slabs,
    ...hipVents,
    ...GARLAND_SITE.slabs, // planter walls, benches and other site pieces (shared/garlandGarden)
    { u: [-175.08, -167.92], w: [123.1, 124.9], y0: 18.2, h: 0.18, tone: "limestone" },
    { u: [-174.8, -168], w: [120.2, 122], y0: 4.55, h: 0.3, tone: "limestone", foundation: true, facadeGrade: true },
    // Forecourt planter and retaining wall west of the entrance, 1.5 m, straight approximation of the curve.
    { u: [-190.4, -174.8], w: [121.2, 123.4], h: 1.5, tone: "stone", cap: true },
    { u: [-168.2, -153], w: [118.3, 120.0], h: 1.5, tone: "stone", cap: true },
    // Stone courses above the vault and below the upper tripartite window.
    { u: [-174.85, -168.15], w: [122.88, 123.2], y0: 9.65, h: 0.26, tone: "limestone" },
    { u: [-174.85, -168.15], w: [122.98, 123.2], y0: 13.55, h: 0.24, tone: "limestone" },
  ],
  // Grounds: the rock garden walk, terraces and north plaza live in shared/garlandGarden.
  pavements: GARLAND_SITE.pavements,
  pavingCourses: GARLAND_SITE.pavingCourses,
  gardenWalls: GARLAND_SITE.gardenWalls,
  pathRamps: GARLAND_SITE.pathRamps,
  fences: GARLAND_SITE.fences,
  beams: GARLAND_SITE.beams,
  boulders: GARLAND_SITE.boulders,
  tufts: GARLAND_SITE.tufts,
  gardenKit: GARLAND_SITE.gardenKit,
  plants: GARLAND_SITE.plants,
  patioTables: GARLAND_SITE.patioTables,
  signs: GARLAND_SITE.signs,
  groundPaint: GARLAND_SITE.groundPaint,
  groundRails: GARLAND_SITE.groundRails,
};
