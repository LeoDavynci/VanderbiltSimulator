import { WEST_END_TOWER, WEST_END_TOWER_ACCESS, WEST_END_TOWER_SHOULDERS } from "./westEndTower";
import type { Arcade, CoveredPassage, FeatureWindow, FittedDoor, Massing, Pavement, PavementTone, Slab, Volume } from "./buildingSpecs";

// The first-floor plot registers to the 25th Avenue wall, both courts and
// the tower. Upper sheets locate the raised pavilion and the stepped bays.
// +u runs toward Rothschild, +w toward the campus. Heights use the 158.12 m datum.
type Span = [number, number];
const grid = 58.9;
const wingBands = [4.15, 8.12, 12.12, 16.2];
const wingSills = [1.62, 5.05, 9.0, 13.0, 16.83];
const courtSills = [2.05, 5.27, 9.15, 13.0, 16.72];
const stairGate: CoveredPassage = {
  u: [-486.57, -472.75], w: [-96.55, -91.93], floor: [1.68, 1.69], top: 5.85,
  mouth: { width: 3.45, spring: 2.13, height: 3.46 },
  vault: { width: 3.76, spring: 2.26, height: 3.65 },
  bands: [], foundation: true, lanterns: [0.25, 0.60, 0.85], recesses: [],
};
// The plan shows a covered strip along the east court and a continuation
// below its south wing. In the rotated passage grid, u runs toward campus.
const courtGate: CoveredPassage = {
  bearingOffset: 90, u: [-82.75, -68.15], w: [433.14, 437.78], floor: [1.83, 1.64], top: 6.3,
  mouth: { width: 3.44, spring: 2.65, height: 3.91 },
  vault: { width: 3.64, spring: 2.72, height: 4.05 },
  bands: [], foundation: true, lanterns: [0.20, 0.54, 0.83], recesses: [],
};
const pavilion = { u: [-486.36, -472.3] as Span, w: [-68.0, -56.48] as Span, top: 7.48, floor: 0.91 };
const westDoorY = 1.72;
const campusDoorY = 1.58;
const diningFoot = 1.60;
const diningLanding = 5.55;
const diningMid = 3.60;
const diningStairW = -85.5;
const diningStair = { w: diningStairW, width: 2.1, minW: 2.1, tread: 0.25, brickCheeks: true,
  slopedCheeks: true, cheekWidth: 0.23, cheekHeight: 0.12, rails: true };
const canopyW: Span = [-86.86, -84.12];
const canopySections: { u: Span; y: Span }[] = [
  { u: [-427.15, -425.15], y: [8.28, 8.28] },
  { u: [-425.15, -422.4], y: [8.28, 6.33] },
  { u: [-422.4, -420.4], y: [6.33, 6.33] },
  { u: [-420.4, -417.4], y: [6.33, 4.33] },
];

const wing = (u: Span, w: Span, ridgeAlong: "u" | "w", eave: number, ridge: number, dormers?: number): Volume =>
  ({ u, w, eave, ridge, ridgeAlong, roof: "gable", roofColor: "slate", ridgeColor: "slate", smoothRoof: true,
    bands: wingBands.filter((band) => band < eave), dormers });

const flat = (u: Span, w: Span, eave: number, bands: number[] = []): Volume =>
  ({ u, w, eave, bands, roof: "flat", roofColor: "membrane" });

const row = (axis: "u" | "w", face: number, flip: boolean, stations: readonly number[], sills: readonly number[],
  grouped: readonly number[] = []): FeatureWindow[] => stations.flatMap((at) => sills.map((y) => ({
    u: axis === "u" ? face : at, w: axis === "w" ? face : at, axis, flip, y,
    profile: "sash", width: grouped.includes(at) ? 2.3 : 1.26, columns: grouped.includes(at) ? 2 : 1,
    height: y < 4 ? 1.95 : 2.17, arch: y >= 16.7 && grouped.includes(at) ? 0.35 : undefined,
  })));

const light = (u: number, w: number, y: number, width: number, height: number,
  style: Pick<FeatureWindow, "axis" | "flip" | "arch" | "depth" | "columns" | "profile" | "lancets">): FeatureWindow =>
  ({ u, w, y, width, height, ...style });

const door = (u: number, w: number, y: number, axis: "u" | "w", flip = false, width = 2.05): FittedDoor =>
  ({ u, w, y, axis, flip, width, height: 3.05, arch: 0.66, pointed: true, glazed: true, hood: true });

const serveryDoor = { u: -415.75, y: 1.65, axis: "u" as const, flip: true, width: 2.05, height: 3.05, arch: 0.66, pointed: true, glazed: true };

const paving = (points: Pavement["points"], tone: PavementTone = "flagstone"): Pavement => ({ points, tone });
const deck = (u: Span, w: Span, top: number): Slab =>
  ({ u, w, y0: top - 0.15, h: 0.15, tone: "patio", facadeGrade: true });

const shortTower = { u: [-486.50, -475.86] as Span, w: [-121.23, -110.58] as Span };
// The shallow arches connect four projecting turrets above a recessed roof.
const crownDeck = 24.42;
const crownSill = 25.33;
const crownRim = 30.92;
const crownPierU = [-484.62, -477.66] as const;
const crownPierW = [-119.44, -112.38] as const;
const crownScreens: { u: Span; w: Span; bearingOffset?: 90 }[] = [
  { u: [-483.97, -478.31], w: [-120.69, -120.10] },
  { u: [-483.97, -478.31], w: [-111.72, -111.13] },
  { u: [-118.79, -113.03], w: [485.28, 485.87], bearingOffset: 90 },
  { u: [-118.79, -113.03], w: [476.41, 477.0], bearingOffset: 90 },
];
const crownArcades: Arcade[] = crownScreens.map((screen) => ({ ...screen, y: crownSill, top: crownRim, bays: 3, trim: 0.20, stone: true }));
const crownScreenMasonry: Slab[] = crownScreens.flatMap(({ u, w, bearingOffset }) => {
  const spans = bearingOffset ? { u: [-w[1], -w[0]] as Span, w: u } : { u, w };
  return [
    { ...spans, y0: crownDeck, h: crownSill - crownDeck, tone: "stone" },
    { ...spans, y0: crownRim, h: 0.24, tone: "stone" },
  ];
});
const centered = (coordinate: number, halfWidth: number): Span => [coordinate - halfWidth, coordinate + halfWidth];
const crownPiers = crownPierU.flatMap((u) => crownPierW.flatMap((w): Volume[] => [
  { ...flat(centered(u, 1.47), centered(w, 1.47), 31.38, [25.12, 30.91]), y0: crownDeck - 0.04,
    chamfer: 0.64, roofColor: "slate", quoins: true },
  { ...flat(centered(u, 1.52), centered(w, 1.52), 31.92), y0: 31.38,
    chamfer: 0.65, solidWall: "stone", roofColor: "slate" },
]));
const [cupolaU] = crownPierU;
const [cupolaW] = crownPierW;
const cupola = { u: centered(cupolaU, 1.18), w: centered(cupolaW, 1.18), chamfer: 0.59 };

// Flat stair and access roofs visible inside the west court and beside its dividing wing.
const roofHeads = [
  { u: [-477.35, -469.03] as Span, w: [-87.6, -80.95] as Span, bottom: 8.52, top: 22.15, chamfer: 0.72 },
  { u: [-481.2, -473.1] as Span, w: [-111.25, -103.48] as Span, bottom: 15.9, top: 26.50, chamfer: 0.50 },
  { u: [-454.65, -449.05] as Span, w: [-111.5, -104.18] as Span, bottom: 16.8, top: 26.72, chamfer: 0.24 },
  { u: [-439.55, -434.5] as Span, w: [-111.38, -105.3] as Span, bottom: 17.3, top: 25.48, chamfer: 0.26 },
];
const tower = WEST_END_TOWER.shaft;
const towerFloors = [3.95, 7.95, 12.15, 16.35, 20.5, 24.72, 28.9, 33.05, 37.2, 41.4, 45.55, 49.73, 53.9, 58.05];
const towerWindows = [
  ...row("u", tower.u[0], true, [-92.1, -87.3, -82.5], towerFloors, [-87.3]),
  ...row("u", tower.u[1], false, [-92.1, -87.3, -82.5], towerFloors.slice(1), [-87.3]),
  ...row("w", tower.w[0], true, [-405.25, -401.05, -396.95], towerFloors, [-401.05]),
  ...row("w", tower.w[1], false, [-405.25, -401.05, -396.95], towerFloors, [-401.05]),
];

export const ZEPPOS: Massing = {
  grid, westEndTower: true, baseH: 1.35, baseTone: "stone", closedEaves: true,
  volumes: [
    // The 25th Avenue wing bridges the stair passage at first-floor level.
    ...([[-121.0, stairGate.w[0]], [stairGate.w[1], -68.0]] satisfies Span[]).map((w) =>
      flat([-486.57, -472.75], w, stairGate.top, [4.15])),
    { ...wing([-486.57, -472.75], [-110.86, -68.0], "w", 19.28, 5.4, 8), y0: stairGate.top, ridgeFlat: 2.0 },
    { ...wing([-487.08, -479.3], [-82.25, -72.1], "u", 19.85, 6.45), quoins: true },
    { ...flat([-487.08, -481.9], [-100.0, -89.35], 20.7, [8.12, 12.12, 16.2, 20.15]),
      y0: stairGate.top, parapet: true, quoins: true },
    { ...wing(pavilion.u, pavilion.w, "w", 19.45, 6.2), y0: pavilion.top, quoins: true },
    { ...wing([-486.36, -476.6], [-67.7, -56.48], "u", 19.45, 7.65), y0: 16.0 },

    // West End presents staggered masonry bays. The spine closes the first court.
    { ...wing([-476.02, -449.9], [-118.05, -104.48], "u", 19.3, 7.02, 3), ridgeFlat: 3.9 },
    wing([-450.0, -436.86], [-120.0, -104.37], "w", 19.95, 6.35),
    flat([-437.0, -414.55], [-118.8, -109.02], 5.52, [4.15]),
    { ...wing([-437.0, -414.55], [-118.8, -105.54], "u", 19.33, 5.15, 3), y0: 5.52, ridgeFlat: 2.35 },
    { ...wing([-415.23, -403.96], [-120.0, -105.56], "w", 20.55, 6.2), quoins: true },
    { ...flat([-434.3, -428.15], [-119.22, -114.9], 20.35, [4.15, 8.12, 12.12, 16.2]),
      parapet: true },
    { ...wing([-449.8, -436.87], [-104.6, -81.9], "w", 18.68, 5.75, 4), ridgeFlat: 2.1 },
    wing([-415.75, -404.02], [-106.0, -81.9], "w", 19.6, 5.15, 3),
    flat([-473.0, -468.45], [-86.32, -81.8], 8.6, [5.18, 8.2]),

    // Campus side, including the two-storey great room and dining projections.
    { ...wing([-472.5, -449.8], [-82.1, -70.07], "u", 17.95, 5.75, 3), ridgeFlat: 1.7 },
    { ...wing([-450.45, -436.29], [-82.12, -65.61], "w", 19.85, 6.4), quoins: true, y0: 6.3 },
    flat([-450.45, -446.27], [-82.12, -65.61], 6.3, [4.15]),
    flat([-446.27, -440.65], [-82.12, -66.21], 6.3),
    flat([-440.65, -437.78], [-82.12, -65.61], 6.3, [4.15]),
    { ...wing([-437.78, -403.65], [-82.75, -68.15], "u", 18.2, 5.7, 5), y0: courtGate.top, ridgeFlat: 3.8 },
    flat([-433.14, -403.65], [-82.75, -68.15], courtGate.top, [4.15]),
    flat([-437.78, -436.29], [-68.15, -65.61], 6.3, [4.15]),
    { ...flat([-422.85, -409.45], [-70.9, -66.78], 10.55, [4.15, 9.7]), chamfer: 0.66, parapet: true },
    { ...flat([-461.0, -452.88], [-71.95, -68.48], 10.45, [4.15, 9.7]), chamfer: 0.54, parapet: true },

    ...roofHeads.map(({ u, w, bottom, top, chamfer }): Volume => ({
      ...flat(u, w, top, [12.12, 16.2, 20.3, top - 0.23].filter((band) => band < top)),
      y0: bottom, chamfer, roofColor: "slate", coping: true,
    })),
    { ...flat(shortTower.u, shortTower.w, crownDeck, [4.15, 8.12, 12.12, 16.2, 20.3, 24.19]),
      chamfer: 0.95, roofColor: "slate", quoins: true },
    ...crownPiers,
    { ...cupola, y0: 31.86, eave: 34.65, roof: "flat", openCrown: true },
    { ...cupola, y0: 34.58, eave: 34.74, roof: "hip", ridge: 1.73, roofColor: "slate", solidWall: "stone" },

    { ...flat(tower.u, tower.w, 62.0, [3.15, 8.0, 19.75, 26.9, 47.2, 55.9, 61.76]), chamfer: tower.chamfer },
    ...WEST_END_TOWER_SHOULDERS,
  ],
  gate: pavilion,
  passages: [stairGate, courtGate],
  arcade: [
    ...crownArcades,
    { u: [-433.42, -415.9], w: [-106.14, -105.54], y: 1.83, top: 5.52, bays: 6, trim: 0.24 },
    { u: [-105.57, -82.75], w: [433.18, 433.72], y: 1.83, top: 5.52, bays: 7, bearingOffset: 90, trim: 0.28 },
    { u: [-446.27, -440.65], w: [-65.89, -65.54], y: campusDoorY, top: 6.3, bays: 1, trim: 0.34 },
  ],
  featureWindows: [
    ...row("u", -486.57, true, [-108.6, -105.5, -102.2, -98.4, -89.24, -85.8, -82.95, -71.3], wingSills, [-105.5, -85.8]),
    ...row("u", -486.57, true, [-95.9, -92.9], [9.0, 13.0, 16.83]),
    ...row("u", -487.08, true, [-96.9, -91.5], wingSills.slice(2)),
    ...[8.96, 13.0].map((y) => light(-487.08, -94.65, y, 2.72, 3.08, { flip: true, columns: 3, depth: 0.62, profile: "oriel" })),
    ...row("u", -487.08, true, [-77.1], wingSills, [-77.1]),
    light(-487.08, -77.1, 20.24, 3.10, 2.9, { flip: true, arch: 0.5, columns: 2, profile: "sash" }),
    ...row("u", -486.36, true, [-65.9, -58.82], wingSills.slice(2)),
    ...[8.95, 13.05, 17.65].map((y) => light(-486.36, -62.24, y, 3.24, 3.13, { flip: true, columns: 3, depth: y > 17 ? 0.16 : 0.70, arch: y > 17 ? 0.53 : undefined, profile: "oriel" })),
    light(-481.29, -56.48, 16.65, 4.2, 2.73, { axis: "w", columns: 4, arch: 0.64, profile: "tracery", lancets: true }),
    ...row("w", -56.48, false, [-484.4, -481.3, -478.1, -474.6], [8.95, 13.05]),
    ...row("w", -118.05, true, [-471.25, -467.55, -463.45, -459.85, -456.3, -452.64], wingSills, [-467.55, -459.85]),
    ...row("w", -120, true, [-448.05, -443.42, -438.8, -413.15, -409.63, -406.18], wingSills, [-443.42, -409.63]),
    ...row("w", -118.8, true, [-435.7, -426.4, -423.25, -420.1, -417.02], wingSills, [-426.4, -420.1]),
    ...row("w", -119.22, true, [-431.16], wingSills, [-431.16]),
    ...row("u", -472.75, false, [-102.65, -98.25, -89.8, -87.55], courtSills.slice(1)),
    ...row("w", -104.48, false, [-470.25, -466.2, -462.24, -458.24, -454.25], courtSills, [-466.2]),
    ...row("u", -449.8, true, [-102.3, -99.3, -96.2, -93.05, -89.9, -86.65, -83.8], courtSills),
    ...row("w", -82.1, true, [-467.1, -463.75, -460.3, -456.85, -453.1], courtSills.slice(1), [-460.3]),
    ...row("u", -436.87, false, [-102.2, -98.8, -95.6, -92.4, -89.25, -85.9], courtSills, [-92.4]),
    ...row("w", -105.54, false, [-434.5, -431.0, -427.2, -423.5, -419.65, -417.0], courtSills.slice(1), [-423.5]),
    ...row("u", -415.75, true, [-103.3, -99.4, -95.55, -91.5, -87.6, -84.12], courtSills.slice(1), [-95.55]),
    // Servery windows on the court. The bays between them are its two doors.
    ...[-89.0, -92.0, -97.8].map((w) => light(-415.75, w, 2.12, 2.25, 2.72,
      { flip: true, columns: 3, arch: 0.84, profile: "tracery", lancets: true })),
    ...row("w", -82.75, true, [-434.4, -431.8, -423.55, -420.35, -417.2], courtSills.slice(1), [-423.55]),
    ...row("w", -70.07, false, [-470.4, -467.1, -463.8, -452.0], wingSills.slice(1), [-467.1]),
    ...[-459.43, -455.2].map((u) => light(u, -68.48, 2.15, 2.74, 6.8,
      { axis: "w", columns: 3, arch: 0.84, profile: "tracery", lancets: true })),
    ...row("w", -65.61, false, [-448.2, -438.7], wingSills),
    ...[6.52, 10.63, 15.25].map((y) => light(-443.46, -65.61, y, 3.8, 3.1,
      { axis: "w", depth: 0.75, columns: 3, profile: "oriel" })),
    light(-443.46, -66.21, 4.67, 2.82, 1.43, { axis: "w", arch: 0.28, columns: 4, profile: "sash" }),
    light(-443.46, -65.61, 20.25, 3.7, 2.70, { axis: "w", arch: 0.47, columns: 3, profile: "sash", lancets: true }),
    ...row("w", -68.15, false, [-433.85, -430.38, -426.46, -422.96, -419.57, -416.03, -412.62, -408.9, -405.7], [11.2, 14.3, 16.75], [-430.38, -416.03]),
    ...[-420.25, -416.1, -411.95].map((u) => light(u, -66.78, 2.12, 2.7, 6.76,
      { axis: "w", columns: 3, arch: 0.77, profile: "tracery", lancets: true })),
    ...row("u", shortTower.u[0], true, [-118.5, -113.2], [...wingSills, 20.75], [-118.5]),
    ...row("w", shortTower.w[0], true, [-483.4, -478.9], [...wingSills, 20.75], [-478.9]),
    ...row("u", -469.03, false, [-85.42, -83.05], [12.26, 16.02, 19.34]),
    ...row("w", -87.6, true, [-473.58, -471.23], [12.26, 16.02, 19.34]),
    ...towerWindows,
  ],
  doors: [
    door(-472.75, -100.23, westDoorY, "u"),
    door(-443.46, -66.21, campusDoorY, "w", false, 2.65),
    ...WEST_END_TOWER_ACCESS,
    door(-428.28, -82.75, diningLanding, "w", true, 1.88),
    { ...serveryDoor, name: "Zeppos dining", w: -94.9 },
    { ...serveryDoor, w: -86.1, openAir: true }, // drawn, but it stays shut until the stair beside it is confirmed
  ],
  stairs: [
    { u: -486.55, w: -94.24, width: 3.5, flip: true, y0: 0.50, rise: 1.18, tread: 0.31,
      light: true, minW: 3.5, brickCheeks: true, slopedCheeks: true, cheekWidth: 0.40, cheekHeight: 0.48, rails: true },
    { ...diningStair, u: -427.15, y0: diningMid, rise: diningLanding - diningMid },
    { ...diningStair, u: -422.4, y0: diningFoot, rise: diningMid - diningFoot },
  ],
  ramps: [
    { u: [-472.81, -469.75], w: [-101.45, -98.98], y: [westDoorY, 1.65], tone: "patio", foundation: true },
    { u: [-445.48, -441.44], w: [-66.28, -62.1], y: [campusDoorY, 1.52], axis: "w", tone: "patio", foundation: true },
    { u: [-437.36, -433.54], w: [-68.17, -62.1], y: [1.64, 1.60], axis: "w", tone: "patio", foundation: true },
    { u: [-392.21, -389.75], w: [-89.02, -85.48], y: [WEST_END_TOWER.groundDoor.y, 1.55], tone: "patio", foundation: true },
    ...canopySections.map((section) => ({ ...section, w: canopyW, tone: "iron" as const, canopyThickness: 0.18 })),
  ],
  pavements: [
    paving([[-491.55, -65.4], [-486.36, -65.1], [-472.3, -65.1], [-470.1, -64.65], [-465.0, -64.0], [-465.0, -60.65], [-474.7, -60.0], [-484.2, -60.0], [-484.1, -55.25], [-488.0, -55.25], [-487.4, -60.0], [-491.55, -60.0]], "promenade"),
    paving([[-491.05, -96.64], [-489.5, -96.64], [-489.5, -91.85], [-491.05, -91.85]], "patio"),
    paving([[-472.82, -95.98], [-467.45, -95.98], [-464.38, -97.47], [-460.55, -102.65], [-458.98, -104.5], [-456.7, -104.5], [-459.01, -101.48], [-463.2, -95.75], [-466.99, -93.95], [-469.53, -93.55], [-469.63, -85.55], [-471.61, -85.55], [-471.67, -92.64], [-472.82, -92.64]]),
    paving([[-471.8, -101.55], [-469.5, -101.55], [-467.98, -97.65], [-466.6, -95.77], [-468.58, -94.75], [-470.2, -97.03]]),
    paving([[-435.9, -105.65], [-433.65, -105.65], [-433.65, -86.8], [-418.4, -86.8], [-418.4, -105.65], [-415.76, -105.65], [-415.77, -83.75], [-435.94, -83.75]]),
    paving([[-448.72, -65.73], [-440.4, -65.73], [-439.6, -62.18], [-440.9, -61.23], [-448.7, -61.25]], "promenade"),
    paving([[-403.3, -77.45], [-392.8, -77.58], [-390.05, -80.67], [-389.3, -88.7], [-387.45, -88.7], [-387.0, -77.0], [-382.9, -63.0], [-386.75, -60.59], [-392.0, -73.18], [-397.8, -73.1], [-403.4, -73.22]], "promenade"),
  ],
  slabs: [
    ...crownScreenMasonry,
    ...roofHeads.flatMap(({ u: [u0, u1], w: [w0, w1], top }): Slab[] => [
      { u: [u0 + 1.0, u0 + 1.82], w: [w1 - 1.93, w1 - 0.90], y0: top, h: 0.28, tone: "brick" },
      { u: [u0 + 1.14, u0 + 1.66], w: [w1 - 1.76, w1 - 1.05], y0: top + 0.28, h: 0.10, tone: "slate" },
      { u: [u1 - 1.88, u1 - 1.49], w: [w0 + 0.94, w0 + 1.38], y0: top, h: 0.18, tone: "patio" },
    ]),
    // The arcaded walk is open between the recessed wall and the court piers.
    deck([-435.85, -415.9], [-109.02, -105.53], 1.83),
    deck([-437.06, -433.15], [-108.11, -82.72], 1.83),
    { u: [-437.06, -433.15], w: [-108.11, -82.75], y0: 5.52, h: 0.19, tone: "stone" },
    ...[-103.8, -97.3, -90.78, -84.26].flatMap((w): Slab[] => [
      { u: [-435.57, -435.45], w: [w - 0.06, w + 0.06], y0: 4.56, h: 0.96, tone: "iron" },
      { u: [-435.67, -435.35], w: [w - 0.16, w + 0.16], y0: 4.19, h: 0.40, tone: "patio" },
      { u: [-435.70, -435.32], w: [w - 0.19, w + 0.19], y0: 4.15, h: 0.06, tone: "iron" },
      { u: [-435.70, -435.32], w: [w - 0.19, w + 0.19], y0: 4.56, h: 0.07, tone: "iron" },
    ]),
    ...[-100.7, -94.18, -87.66].map((w): Slab =>
      ({ u: [-433.75, -433.06], w: [w - 1.02, w + 1.02], y0: 1.82, h: 0.48, tone: "stone" })),
    { u: [-435.85, -415.9], w: [-109.02, -105.52], y0: 5.52, h: 0.13, tone: "stone" },
    ...canopySections.flatMap(({ u: [lo, hi], y: [low, high] }, index): Slab[] => {
      const stations = index === 0 ? [lo, hi] : [hi];
      const middle = (lo + hi) / 2;
      return [...stations, middle].flatMap((u) => {
        const roof = low + (high - low) * (u - lo) / (hi - lo);
        return [-86.67, -84.31].flatMap((w): Slab[] => [
          { u: [u - 0.10, u + 0.10], w: [w - 0.10, w + 0.10], y0: roof - 2.74, h: 2.78, tone: "iron" },
          { u: [u - 0.16, u + 0.16], w: [w - 0.14, w + 0.14], y0: roof - 2.74, h: 0.17, tone: "stone" },
        ]);
      });
    }),
    // Limestone shelves and spandrels tie the projecting oriels into the pavilion.
    ...[8.77, 12.08, 12.91, 16.67].map((y): Slab =>
      ({ u: [-487.27, -486.36], w: [-63.94, -60.54], y0: y, h: 0.22, tone: "stone" })),
    { u: [-487.09, -486.36], w: [-63.83, -60.65], y0: 12.3, h: 0.61, tone: "patio" },
    { u: [-487.12, -486.36], w: [-63.85, -60.63], y0: 8.05, h: 0.72, tone: "patio" },
    ...[6.02, 9.42, 10.49, 13.97].map((y): Slab =>
      ({ u: [-445.45, -441.47], w: [-65.62, -64.80], y0: y, h: 0.16, tone: "stone" })),
    { u: [-446.30, -440.59], w: [-65.67, -65.32], y0: 6.12, h: 0.18, tone: "stone" },
    // Vertical brick piers between the shaft sash stacks.
    ...[-89.65, -84.9].flatMap((w): Slab[] => [
      { u: [-410.20, -409.92], w: [w - 0.23, w + 0.23], y0: 4.1, h: 57.83, tone: "brick" },
      { u: [-392.23, -391.93], w: [w - 0.23, w + 0.23], y0: 4.1, h: 57.83, tone: "brick" },
    ]),
    ...[-403.15, -398.99].flatMap((u): Slab[] => [
      { u: [u - 0.23, u + 0.23], w: [-97.2, -96.92], y0: 4.1, h: 57.83, tone: "brick" },
      { u: [u - 0.23, u + 0.23], w: [-77.68, -77.38], y0: 4.1, h: 57.83, tone: "brick" },
    ]),
    deck([-430.07, -427.03], [-86.65, -82.72], diningLanding),
    { u: [-430.07, -427.03], w: [-86.78, -86.60], y0: diningLanding, h: 0.73, tone: "brick" },
    { u: [-430.16, -430.01], w: [-86.65, -82.73], y0: diningLanding, h: 0.73, tone: "brick" },
    { u: [-430.16, -427.04], w: [-86.81, -86.57], y0: diningLanding + 0.73, h: 0.10, tone: "stone" },
    { u: [-430.19, -429.98], w: [-86.65, -82.73], y0: diningLanding + 0.73, h: 0.10, tone: "stone" },
    // Low limestone seat walls and planting edges shape the street approaches.
    { u: [-484.65, -483.19], w: [-56.38, -54.19], h: 0.39, cap: true, tone: "stone" },
    { u: [-475.49, -472.65], w: [-56.38, -54.19], h: 0.39, cap: true, tone: "stone" },
    { u: [-466.6, -452.2], w: [-120.65, -120.29], h: 0.55, cap: true, tone: "stone" },
    { u: [-438.0, -424.0], w: [-121.5, -121.12], h: 0.52, cap: true, tone: "stone" },
    { u: [-401.0, -393.85], w: [-75.25, -74.83], h: 0.46, cap: true, tone: "stone" },
    { u: [-390.22, -389.83], w: [-82.35, -79.15], h: 0.43, cap: true, tone: "stone" },
    // Stepped, capped brick chimneys break the main roof ridges.
    ...([[-466.65, -111.8], [-438.75, -113.35], [-479.65, -103.15], [-444.2, -74.42], [-411.0, -103.65]] satisfies Span[]).flatMap(([u, w]): Slab[] => [
      { u: [u - 0.69, u + 0.69], w: [w - 0.61, w + 0.61], y0: 22.25, h: 5.30, tone: "brick" },
      { u: [u - 0.79, u + 0.79], w: [w - 0.71, w + 0.71], y0: 27.55, h: 0.28, tone: "stone" },
    ]),
  ],
};
