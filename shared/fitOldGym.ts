import type { FeatureWindow, Massing, TurretRoof, Volume } from "./buildingSpecs";

// OSM long walls set the grid. Heights reference the lowest baked footprint vertex.
// HABS TN-11 sheets 3, 5 and 6 set the bay and cornice proportions. LiDAR sets the roof envelope.
const GRID = 58.5;
const NORTHWEST = -109.48;
const SOUTHEAST = -95.29;
const NORTHEAST = -114.68;
const SOUTHWEST = -141.28;
const ENTRY_U = -112.88;
const ENTRY_W = -102.19;
const THRESHOLD = 1.78;
const WALL_EAVE = 7.68;
const ROOF_DECK = 11.90;
const LOW_TOWER_EAVE = 8.98;
const EAST_TOWER_EAVE = 13.54;
const BRICK = "brick_benson_plain";

const lowRoof: TurretRoof = [
  [0.16, 1.13, "bensonTrim"], [0.36, 1.17, "bensonTrim"],
  [1.45, 0.87, "bensonSpire"], [2.54, 0.67, "bensonSpire"],
  [3.78, 0.53, "bensonSpire"], [3.86, 0.58, "slate"],
  [4.74, 0.14, "slate"], [5.05, 0.06, "iron"],
  [5.41, 0.13, "iron"], [5.77, 0.04, "iron"], [6.12, 0, "iron"],
];
const eastRoof: TurretRoof = [
  [0.18, 1.12, "bensonTrim"], [0.40, 1.17, "bensonTrim"],
  [1.66, 0.92, "bensonSpire"], [3.36, 0.70, "bensonSpire"],
  [5.61, 0.56, "bensonSpire"], [5.74, 0.62, "slate"],
  [7.32, 0.11, "slate"], [7.72, 0.04, "iron"],
  [8.32, 0.03, "iron"], [8.66, 0, "iron"],
];

const squareTowers = [
  { u: -116.21, w: -107.88, normal: -45 },
  { u: -139.73, w: -108.01, normal: -135 },
  { u: -139.70, w: -96.83, normal: 135 },
];
const towerHalf = 2.54;
const eastU = -115.49;
const eastW = -95.66;
const eastHalf = 3.13;
const eastChamfer = 1.53;
const eastDoorOffset = eastHalf - eastChamfer / 2;
const eastDoorU = eastU + eastDoorOffset;
const eastDoorW = eastW + eastDoorOffset;
// The lawn stair is on the adjacent facet, not under the gable's tall sash.
// Slide along the exposed diagonal so the jamb and both rails clear the long wall.
const lawnTower = squareTowers[2]!;
const lawnOffset = 0.96;
const lawnDoor = {
  u: lawnTower.u + (towerHalf - lawnOffset) / Math.SQRT2,
  w: lawnTower.w + (towerHalf + lawnOffset) / Math.SQRT2,
  turn: 45,
};
const lawnStair = { ...lawnDoor, width: 1.68, minW: 1.68, y0: 1.14, rise: THRESHOLD - 1.14,
  landing: 2, risers: 4, tread: 0.30, tone: "limestone", bare: true, rails: true } as const;
const lawnRun = (lawnStair.landing + (lawnStair.risers - 1) * lawnStair.tread) / Math.SQRT2;
const lawnFoot: [number, number] = [lawnDoor.u + lawnRun, lawnDoor.w + lawnRun];

const squareVolume = ({ u, w }: typeof squareTowers[number]): Volume => ({
  u: [u - towerHalf, u + towerHalf], w: [w - towerHalf, w + towerHalf], turn: 45,
  eave: LOW_TOWER_EAVE, roof: "flat", turretRoof: lowRoof, bands: [],
});

const squareGable = ({ u, w, normal }: typeof squareTowers[number]): Volume => {
  const angle = normal * Math.PI / 180;
  const cu = u + (towerHalf - 0.16) * Math.cos(angle), cw = w + (towerHalf - 0.16) * Math.sin(angle);
  return { u: [cu - 0.70, cu + 0.70], w: [cw - 1.12, cw + 1.12], turn: normal, y0: 8.52, eave: 8.93,
    roof: "gable", ridgeAlong: "u", ridge: 1.02, roofColor: "slate", gableTone: "divinityBrick", gableTrim: 0.13, bands: [] };
};

const tallSash = { width: 1.13, height: 3.18, arch: 0.16, columns: 2, depth: 0.065, trimTone: "bensonTrim", glassTone: "glass" } as const;
const oculus = { width: 0.69, height: 0.69, round: true, depth: 0.07, trimTone: "bensonTrim", glassTone: "glass" } as const;
const longBays = [-134.67, -130.19, -125.70, -121.23];
const pilasters = [-136.91, -132.43, -127.95, -123.46, -118.99];

const squareWindows = squareTowers.flatMap(({ u, w, normal }): FeatureWindow[] => {
  const radians = normal * Math.PI / 180;
  const at = { u: u + towerHalf * Math.cos(radians), w: w + towerHalf * Math.sin(radians), turn: normal };
  return [{ ...tallSash, ...at, y: 2.35 }, { ...oculus, ...at, y: 6.78 }];
});

const octagonWindows = [0, 45, 90, 135, 225, 315].flatMap((turn): FeatureWindow[] => {
  const theta = turn * Math.PI / 180;
  const apothem = turn % 90 ? (2 * eastHalf - eastChamfer) / Math.SQRT2 : eastHalf;
  const at = { u: eastU + apothem * Math.cos(theta), w: eastW + apothem * Math.sin(theta), turn };
  const upper = { ...tallSash, ...at, y: 9.1, width: 0.70, height: 3.32, columns: 1 };
  if (turn > 90 && turn < 315) return [upper];
  const lower: FeatureWindow[] = [{ ...oculus, ...at, y: 5.92 }];
  if (turn !== 45) lower.push({ ...tallSash, ...at, y: 2.35, width: 0.84, columns: 1 });
  return [upper, ...lower];
});

const dormer = { y: 8.07, width: 1.22, height: 1.15, depth: 2.45, rise: 0.48, tone: "bensonTrim", roofTone: "bensonSpire" } as const;
const rearTerrace: [number, number][] = [
  [SOUTHWEST + 0.05, -105.85], [-145.75, -105.85], [-147.49, -105.10],
  [-148.67, -103.70], [-149.03, ENTRY_W], [-148.67, -100.68], [-147.49, -99.30],
  [-145.75, -98.54], [SOUTHWEST + 0.05, -98.54],
];
const terraceInset: [number, number][] = Array.from({ length: 20 }, (_, i) => {
  const angle = 2 * Math.PI * i / 20;
  return [-145.28 + 2.58 * Math.cos(angle), ENTRY_W + 2.58 * Math.sin(angle)];
});

export const OLD_GYM_FIT: Massing = {
  grid: GRID,
  baseH: 1.53,
  baseTone: "stone",
  closedEaves: true,
  volumes: ([
    { u: [SOUTHWEST, NORTHEAST], w: [NORTHWEST, SOUTHEAST], eave: WALL_EAVE,
      roof: "hip", ridgeAlong: "u", ridge: ROOF_DECK - WALL_EAVE, roofColor: "bensonSlate",
      mansard: { run: 3.12, deck: "oldCentralTin" }, bands: [] },
    { u: [NORTHEAST - 0.65, ENTRY_U], w: [-104.49, -99.89], eave: WALL_EAVE,
      roof: "gable", ridgeAlong: "u", ridge: 2.21, roofColor: "slate", gableTone: "divinityBrick", gableTrim: 0.23, bands: [] },
    ...squareTowers.map(squareVolume),
    ...squareTowers.map(squareGable),
    { u: [eastU - eastHalf, eastU + eastHalf], w: [eastW - eastHalf, eastW + eastHalf], chamfer: eastChamfer,
      eave: EAST_TOWER_EAVE, roof: "flat", turretRoof: eastRoof, bands: [8.88] },
  ] satisfies Volume[]).map((volume) => ({ ...volume, facade: BRICK })),
  dormers: [
    ...longBays.flatMap((u) => [
      { ...dormer, u, w: NORTHWEST - 0.02, axis: "w" as const, flip: true },
      { ...dormer, u, w: SOUTHEAST + 0.02, axis: "w" as const },
    ]),
    ...[-104.55, -99.84].map((w) => ({ ...dormer, u: SOUTHWEST, w, flip: true })),
  ],
  featureWindows: [
    ...longBays.flatMap((u): FeatureWindow[] => [
      { ...tallSash, u, w: NORTHWEST, axis: "w", flip: true, y: 2.31 },
      { ...tallSash, u, w: SOUTHEAST, axis: "w", y: 2.21, width: .98, height: 3.86, arch: .07, columns: 1, transomFraction: .5 },
      { ...tallSash, u, w: NORTHWEST, axis: "w", flip: true, y: 0.46, height: 0.58, width: 0.91, depth: 0.135, arch: 0 },
    ]),
    ...[-105.11, -99.34].map((w): FeatureWindow => ({ ...tallSash, u: NORTHEAST, w, y: 2.32, width: 0.66, columns: 1 })),
    { ...oculus, u: ENTRY_U, w: ENTRY_W, y: 5.5, width: 1.64, height: 1.64, wheel: true },
    ...squareWindows,
    ...octagonWindows,
  ],
  doors: [
    { u: ENTRY_U, w: ENTRY_W, y: THRESHOLD, width: 1.82, height: 3.38, arch: 0.17, paint: "green", fanlight: true },
    { u: SOUTHWEST, w: ENTRY_W, y: THRESHOLD, width: 1.82, height: 3.1, arch: 0.12, flip: true, glazed: true, paint: "green" },
    { u: eastDoorU, w: eastDoorW, turn: 45, y: THRESHOLD, width: 0.91, height: 2.56, arch: 0.12, paint: "green" },
    { ...lawnDoor, y: THRESHOLD, width: 1.02, height: 2.45, arch: 0.12, paint: "green" },
  ],
  stairs: [
    lawnStair,
    { u: ENTRY_U, w: ENTRY_W, width: 2.36, minW: 2.36, y0: 0.80, rise: THRESHOLD - 0.80, tread: 0.30, risers: 6, light: true, bare: true, rails: true },
    { u: -143.63, w: -105.82, axis: "w", flip: true, width: 3.3, y0: 0.27, rise: THRESHOLD - 0.27, tread: 0.28, risers: 9,
      tone: "limestone", bare: true, rails: true },
  ],
  ramps: [
    { u: [-147.29, -144.98], w: [-98.61, -96.50], axis: "w", y: [THRESHOLD, 1.66], tone: "limestone", foundation: true },
    { u: [-112.39, -110.91], w: [-91.80, -88.26], axis: "w", y: [THRESHOLD, 1.38], tone: "limestone", foundation: true, rails: true },
    { u: [-142.72, -142.23], w: [-103.42, -100.96], y: [5.03, 5.39], tone: "teal", canopyThickness: 0.09 },
    { u: [-142.23, -141.74], w: [-103.42, -100.96], y: [5.39, 5.59], tone: "teal", canopyThickness: 0.09 },
    { u: [-141.74, -141.26], w: [-103.42, -100.96], y: [5.59, 5.65], tone: "teal", canopyThickness: 0.09 },
  ],
  pavements: [
    { points: rearTerrace, y: THRESHOLD, tone: "patio", foundation: true },
    { points: terraceInset, y: THRESHOLD, tone: "flagstone" },
    { points: [[-107.9, -102.12], [-103.6, -104.56], [-104.48, -98.43]], tone: "mulch" },
    { points: [[eastDoorU - 0.54, eastDoorW + 0.53], [eastDoorU + 0.54, eastDoorW - 0.54],
      [-110.91, -92.49], [-110.91, -91.79], [-112.39, -91.79], [-112.78, -92.20]],
      y: THRESHOLD, tone: "patio", foundation: true },
  ],
  slabs: [
    // IMG_5633. Keep the working lawn door on the adjacent tower facet.
    // Deep brick cornice and closely spaced corbels across the four garden bays.
    { u: [-136.91, -118.99], w: [SOUTHEAST - .06, SOUTHEAST + .19], y0: 7.21, h: .22, tone: "bensonBrick" },
    ...longBays.flatMap((u) => [-1.7, -1.26, -.85, .85, 1.26, 1.7].map((dx): NonNullable<Massing["slabs"]>[number] => ({
      u: [u + dx - .095, u + dx + .095], w: [SOUTHEAST - .02, SOUTHEAST + .16], y0: 6.84, h: .38, tone: "bensonBrick",
    }))),
    { u: [NORTHEAST, ENTRY_U + 1.69], w: [-100.96, -96.50], y0: 0, h: THRESHOLD, tone: "limestone", facadeGrade: true },
    { u: [-143.18, -141.29], w: [-105.61, -104.12], y0: THRESHOLD, h: 0.45, tone: "limestone", cap: true, capTone: "mulch" },
    { u: [-143.08, -141.29], w: [-100.25, -98.67], y0: THRESHOLD, h: 0.45, tone: "limestone", cap: true, capTone: "mulch" },
    ...[-135.0, -130.4, -125.8, -121.2].map((u): NonNullable<Massing["slabs"]>[number] => (
      { u: [u - 0.20, u + 0.20], w: [-102.62, -102.15], y0: ROOF_DECK, h: 0.23, tone: "oldCentralRidge" }
    )),
    ...pilasters.flatMap((u): NonNullable<Massing["slabs"]> => [
      { u: [u - 0.10, u + 0.10], w: [NORTHWEST - 0.08, NORTHWEST + 0.02], y0: 1.53, h: 5.69, tone: "bensonBrick" },
      { u: [u - 0.10, u + 0.10], w: [SOUTHEAST - 0.02, SOUTHEAST + 0.08], y0: 1.53, h: 5.69, tone: "bensonBrick" },
    ]),
    ...longBays.flatMap((u) => [-0.51, 0, 0.51].flatMap((offset): NonNullable<Massing["slabs"]> => {
      const x = u + offset;
      return [
        { u: [x - 0.11, x + 0.11], w: [NORTHWEST - 0.14, NORTHWEST + 0.03], y0: 6.94, h: 0.27, tone: "bensonBrick" },
        { u: [x - 0.11, x + 0.11], w: [SOUTHEAST - 0.03, SOUTHEAST + 0.14], y0: 6.94, h: 0.27, tone: "bensonBrick" },
      ];
    })),
  ],
  walks: [
    { points: [lawnFoot, [-135.55, -91.32], [-135.55, -86.87]], width: lawnStair.width, tone: "sidewalk" },
    { points: [[-109.56, ENTRY_W], [-107.72, ENTRY_W], [-105.6, -95.7], [-104.3, -87.2]], width: 1.9 },
    { points: [[-109.56, ENTRY_W], [-106.15, -106.6], [-100.1, -108.3]], width: 1.8 },
    { points: [[-111.65, -88.36], [-111.65, -87.18]], width: 1.48 },
    { points: [[-143.63, -109.79], [-145.8, -109.13], [-147.09, -109.15]], width: 1.8 },
  ],
};
