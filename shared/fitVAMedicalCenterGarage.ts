import type { FittedSign, GroundPaint, Massing, Ramp, Slab, Volume } from "./buildingSpecs";
import {
  GARAGE_LOOK, barrierArm, curtainWall, faceBox, garageBox, gateBooth, grade, groupedOpenings, punchedFacade, roofStripes, roofStripesAcross,
  type GarageMouth, type GarageRun, type PunchedRow, type Span,
} from "./garageKit";

// VA Medical Center Garage (Patient and Visitor Parking), OpenStreetMap way/499161824, on the 6.3 degree lidar grid
// (u about north, w about east). Footprint from OSM, small jogs under 1 m dropped. The base sits at the south-west
// corner of the south stair tower; the south side is at grade (about 0.1 m up), the ground rises about 2 m to the
// north face and 3.2 m to the east face, so level 1 is blank on those sides.
// References: data/reference/va-garage (Earth 2025, Street View sv-s 2025-01 and sv-n 2021-01). No plans: deck layout,
// opening sizes and spacing are estimates read from the photos.
//
// Height: lidar puts the roof deck at 18.7 to 19.4 m over the base (OSM height 17.4 m from the street). The 2025 south
// Street View (the newest photo) shows five rows of punched openings under the roof deck, the top row taller and set in a
// grey band; the 2021 north view agrees (four rows over a one storey blank base). No added decks since the lidar flight,
// so: five levels plus the roof deck, roof deck 18.4 m from lidar, pitch 3.68 m (lidar height / five), parapet 1.1 m.
// Opening sill and head heights are estimates from the photos.

const S0 = -881.1; // south face (surface lot, Pierce Ave beyond)
const N0 = -822.4; // north face (painted brick, VA hospital side); OSM jogs -822.2 to -823.1 averaged
const W0 = -60.9; // west face
const E0 = 49.6; // east face

const P = 3.68; // level pitch (lidar)
const LEVELS = 5;
const level = (k: number) => k * P;
const roof = level(LEVELS); // 18.4, lidar roof deck
const parapet = roof + 1.1; // 19.5

// Ground above the base along each face (baked terrain).
const southGrade = grade([[-62, 0.91], [-50, 0.24], [-30, 0.12], [-10, 0.06], [10, 0.12], [40, 0.25], [50, 0.73]]);
const northGrade = grade([[-62, 2.13], [-50, 2.62], [-40, 2.14], [-20, 1.93], [0, 1.99], [20, 2.15], [40, 2.63], [50, 3.0]]);
const westGrade = grade([[-882, 0.16], [-870, 0.61], [-860, 1.03], [-850, 1.72], [-840, 2.17], [-830, 2.4], [-820, 2.19]]);
const eastGrade = grade([[-882, 1.1], [-870, 3.12], [-850, 3.33], [-820, 3.26]]);
const lotGround = -0.35; // surface lot, terrain bins

// Rows of punched openings: levels 1 to 4 have 1.5 m openings over a 1.05 m spandrel (sv-n, sv-s); level 5 has taller
// openings with grey framed glazing or screens in the grey top band (sv-n, sv-s, Earth).
const rows: PunchedRow[] = [
  ...[0, 1, 2, 3].map((k): PunchedRow => ({ sill: level(k) + 1.05, head: level(k) + 2.55 })),
  { sill: level(4) + 0.85, head: level(4) + 3.0, pane: "stadiumGlass" },
];
const topBand = level(4) + 0.4; // grey metal panel band from just under the level 5 openings to the parapet (Earth, sv-s)
const joints = { at: [1, 2, 3, 4].map(level), tone: "towerConcrete" as const }; // precast panel joints at the floor lines

const run = (axis: "u" | "w", face: number, outer: -1 | 1, along: Span): GarageRun => ({ axis, face, outer, along, knee: () => 0, bays: 1 });
const south = run("u", S0, -1, [W0, E0]);
const north = run("u", N0, 1, [W0, E0]);
const west = run("w", W0, -1, [S0, N0]);
const east = run("w", E0, 1, [S0, N0]);

// Towers, positions and heights from lidar (the OSM footprint jogs match).
const southTowerW: Span = [-9.4, -2.2]; // glass curtain wall stair (sv-s, Earth), lidar 23.7 m
const westTowerU: Span = [-841.6, -827.6]; // elevator tower, lidar 27.9 m, dark glass strips (Earth)
const northStairW: Span = [-40, -32.5]; // stair with a brown roof and glass north face (Earth top and nw)
const northBumpW: Span = [-46.2, -40]; // the rest of the OSM bump, a plain wall to the parapet
const northTowerW: Span = [27.4, 33.8]; // stair tower, lidar 23.7 m

// Vehicle mouth at the west end of the south face, off the surface lot (sv-s: dark opening with yellow signs at the
// far end). Position and size are estimates.
const mouth: GarageMouth = { span: [-58.6, -52.2], floor: 0, head: 2.9 };

const clearOf = (cuts: Span[]) => (o: Span) => cuts.every((c) => o[1] <= c[0] - 0.3 || o[0] >= c[1] + 0.3);
// Openings in groups of three split by thin piers, wide piers between groups (sv-n, sv-s). Width 2.7 m (estimate).
const longOpenings = groupedOpenings([W0, E0], 10, 3, 2.7, 0.4);
const endOpenings = groupedOpenings([S0, N0], 5, 3, 2.7, 0.4);

function facades(): Slab[] {
  const look = { tone: "stadiumWhite" as const, upper: { from: topBand, tone: "ingramMetal" as const }, joints };
  return [
    ...punchedFacade(south, rows, longOpenings.filter(clearOf([southTowerW, mouth.span])), parapet, { ...look, ground: southGrade, mouths: [mouth] }),
    ...punchedFacade(west, rows, endOpenings.filter(clearOf([westTowerU])), parapet, { ...look, ground: westGrade }),
    ...punchedFacade(east, rows, endOpenings, parapet, { ...look, ground: eastGrade }),
    // North: white painted brick, no panel joints, blank base where the lawn is about 2 m up (sv-n).
    ...punchedFacade(north, rows, longOpenings.filter(clearOf([[northBumpW[0], northStairW[1]], northTowerW])), parapet,
      { tone: "stadiumWhite", facade: "brick_garage_paint", upper: { from: topBand, tone: "ingramMetal" }, ground: northGrade }),
  ];
}

// Decks: a plate per level behind the openings, and a dark core 3 m in so the openings read as a deep deck.
// The roof deck has two long light wells either side of a central ramp band (Earth top: two dark slots, the band
// between them a little lower toward the west, lidar 18.7 m west against 19.1 to 19.4 m east). Ramp drop is an estimate.
const wellW: Span = [-40, 29];
const wellSouth: Span = [-863.5, -861.1];
const wellNorth: Span = [-842.4, -840];
const rampLow = roof - 1.2;
const coreTop = rampLow - 0.8;

function decks(): Slab[] {
  const out: Slab[] = [];
  // Plate edges sit just inside the facades to avoid z-fighting; the textured north wall does not grow like a slab, so it needs twice that.
  const i = GARAGE_LOOK.bandProud, s = S0 + i, n = N0 - 2 * i, w = W0 + i, e = E0 - i;
  for (let k = 1; k < LEVELS; k++) out.push(garageBox([s, n], [w, e], level(k) - 0.35, level(k), "deck"));
  const roofPlate = (u: Span, w: Span) => garageBox(u, w, roof - 0.35, roof, "patio");
  out.push(roofPlate([s, wellSouth[0]], [w, e]), roofPlate([wellNorth[1], n], [w, e]));
  out.push(roofPlate([wellSouth[0], wellNorth[1]], [w, wellW[0]]), roofPlate([wellSouth[0], wellNorth[1]], [wellW[1], e]));
  out.push(garageBox([S0 + 3, N0 - 3], [W0 + 3, E0 - 3], 0, coreTop, "iron"));
  // Light well walls: a 1 m parapet on the deck side, stepped walls on the ramp side that follow its slope.
  for (const u of [[wellSouth[0] - 0.25, wellSouth[0]], [wellNorth[1], wellNorth[1] + 0.25]] as Span[]) out.push(garageBox(u, wellW, coreTop, roof + 1.0, "towerConcrete"));
  const steps = 8, len = (wellW[1] - wellW[0]) / steps;
  for (let i = 0; i < steps; i++) {
    const w: Span = [wellW[0] + i * len, wellW[0] + (i + 1) * len];
    const y = rampLow + (roof - rampLow) * (i + 0.5) / steps;
    for (const u of [[wellSouth[1], wellSouth[1] + 0.25], [wellNorth[0] - 0.25, wellNorth[0]]] as Span[]) out.push(garageBox(u, w, coreTop, y + 1.0, "towerConcrete"));
  }
  return out;
}
const ramps: Ramp[] = [{ u: [wellSouth[1], wellNorth[0]], w: wellW, y: [rampLow, roof], axis: "w", tone: "patio" }];

// Roof stall rows: along the south and north parapets, both sides of each aisle, and across the two ends (Earth top).
function roofDressing(): Slab[] {
  const along: Span = [W0 + 6, E0 - 6];
  return [
    ...roofStripes([S0 + 0.4, S0 + 5.2], along, roof),
    ...roofStripes([wellSouth[0] - 5.2, wellSouth[0] - 0.4], along, roof),
    ...roofStripes([wellNorth[1] + 0.4, wellNorth[1] + 5.2], along, roof),
    ...roofStripes([N0 - 5.2, N0 - 0.4], along, roof),
    ...roofStripesAcross([S0 + 6, N0 - 6], [W0 + 0.4, W0 + 5.2], roof),
    ...roofStripesAcross([S0 + 6, N0 - 6], [E0 - 5.2, E0 - 0.4], roof),
  ];
}

const volumes: Volume[] = [
  { u: [-884.0, -880.0], w: southTowerW, eave: 23.7, roof: "flat", roofColor: "ingramMetal", solidWall: "ingramMetal" },
  { u: westTowerU, w: [-64.1, -59.5], eave: 27.9, roof: "flat", roofColor: "membrane", solidWall: "towerConcrete" },
  { u: [-839, -828], w: [-59.5, -55], eave: 22.2, roof: "flat", roofColor: "membrane", solidWall: "towerConcrete" }, // lift machine room (lidar)
  { u: [-828, -819.4], w: northStairW, eave: 21.8, roof: "flat", roofColor: "gravel", solidWall: "towerConcrete" }, // height estimate (Earth nw)
  { u: [N0, -819.4], w: northBumpW, eave: parapet, roof: "flat", roofColor: "membrane", solidWall: "stadiumWhite" },
  { u: [-825, -819.9], w: northTowerW, eave: 23.7, roof: "flat", roofColor: "membrane", solidWall: "towerConcrete" },
];

// Glass on the towers: the south stair's full height curtain wall in a grey metal frame (sv-s), dark glass strips on the
// west elevator tower (Earth sw, nw) and on the north faces of the two north stairs (Earth nw, ne). Grids are estimates.
function towerGlass(): Slab[] {
  const southStair = run("u", -884.0, -1, southTowerW);
  const westTower = run("w", -64.1, -1, westTowerU);
  const westTowerSouth = run("u", westTowerU[0], -1, [-64.1, -59.5]);
  return [
    ...curtainWall(southStair, [-8.8, -2.8], 0.25, 22.7, 4, 16),
    faceBox(southStair, [-6.6, -5.0], 0.12, 0.14, 0.25, 2.4, "ingramMetal"), // door pair mullion at the base
    ...curtainWall(westTower, [-836.4, -832.8], 1.0, 26.8, 2, 18),
    ...curtainWall(westTowerSouth, [-63.5, -61.6], 1.0, 26.8, 1, 18),
    ...curtainWall(run("u", -819.4, 1, northStairW), [-39.2, -33.3], northGrade(-36) + 0.3, 21.0, 3, 13),
    ...curtainWall(run("u", -819.9, 1, northTowerW), [28.4, 32.8], northGrade(30) + 3.0, 22.8, 2, 13),
  ];
}

// Surface lot on the south side (Earth top, sv-s): asphalt, yellow stall lines in a row along the garage and a row along
// Pierce Ave, a pay booth on a curb island at the entrance lane with yellow bollards and two striped gate arms.
// Lot extent, lane and booth position are estimates.
const lotU: Span = [-897.5, -881.3];
const lotW: Span = [W0 - 0.5, E0 + 0.5];
const entryLane: Span = [-12, -2];
function lotPaint(): GroundPaint[] {
  const rect = (u: Span, w: Span): [number, number][] => [[u[0], w[0]], [u[0], w[1]], [u[1], w[1]], [u[1], w[0]]];
  const out: GroundPaint[] = [{ points: rect(lotU, lotW), tone: "deck", layer: 0, paved: true }];
  for (const rowU of [[-886.3, -881.6], [-897.0, -892.3]] as Span[]) {
    for (let w = W0 + 1.0; w <= E0 - 1.0; w += 2.7) {
      if (w > entryLane[0] - 10 && w < entryLane[1] + 1 && rowU[0] < -890) continue; // the entrance drive and booth island
      if (w > mouth.span[0] - 1 && w < mouth.span[1] + 1 && rowU[1] > -882) continue; // in front of the vehicle mouth
      out.push({ points: rect(rowU, [w, w + 0.12]), tone: "recYellow", layer: 1, paved: true });
    }
  }
  return out;
}
const booth = { u: -890.0, w: -14.0 };
const lotSlabs: Slab[] = [
  ...gateBooth(booth.u, booth.w, [2.2, 1.8], lotGround),
  ...barrierArm(-888.6, -12.4, "w", 1, 6.0, lotGround), // entry lane arm, east of the booth (sv-s)
  ...barrierArm(-891.4, -15.6, "w", -1, 6.0, lotGround), // exit lane arm, west of the booth
];

// Signs: a blue P and the PATIENT & VISITOR PARKING name on the grey top band near the south-west corner (Earth sw shows a
// blue panel there; wording from the map label), and a clearance bar over the vehicle mouth. Text and sizes are estimates.
const signs: FittedSign[] = [
  { u: S0 - 0.06, w: -44, y0: roof - 0.55, width: 15, height: 1.1, axis: "u", flip: true, text: "PATIENT & VISITOR PARKING", bg: "#1f4f8f", fg: "#ffffff" },
  { u: S0 - 0.06, w: -34.6, y0: roof - 0.55, width: 1.1, height: 1.1, axis: "u", flip: true, text: "P", bg: "#1f5fb8", fg: "#ffffff", fontScale: 1.4 },
  { u: S0 - 0.35, w: (mouth.span[0] + mouth.span[1]) / 2, y0: mouth.head + 0.15, width: 5.4, height: 0.5, axis: "u", flip: true, text: "CLEARANCE 7'-0\"", bg: "#f2c230", fg: "#1a1a1a" },
  { u: S0 - 0.06, w: -20, y0: 2.9, width: 2.4, height: 0.6, axis: "u", flip: true, text: "PAY AT BOOTH", bg: "#f4f1e8", fg: "#1d2a3a" },
];

export const VA_MEDICAL_CENTER_GARAGE: Massing = {
  // Way in for people on foot: the west stair tower.
  doors: [{ u: -831, w: -64.1, y: 2.6, width: 1.5, height: 2.4, axis: "w", flip: true, glazed: true }],
  grid: 6.3,
  volumes,
  ramps,
  signs,
  groundPaint: lotPaint(),
  slabs: [
    ...facades(),
    ...decks(),
    ...roofDressing(),
    ...towerGlass(),
    ...lotSlabs,
  ],
};
