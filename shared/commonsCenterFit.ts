import type { FeatureWindow, FittedDoor, GardenWall, Massing, Pavement, Slab, Stair, Volume } from "./buildingSpecs";
import type { GardenItem } from "./gardenKit";

const TERRACE = 5.35;

// South dining front, from the October 2025 Google Earth view and the 2026 aerial: a shallow concave bow of pale stone with five tall glass
// bays, brick panels in its two square ends, and a terrace level with the lawn walks behind a curved seat wall.
export const SOUTH_TERRACE = 4.56;
export const CENTER_GRID = 5.3;
const SOUTH = SOUTH_TERRACE;
const BOW = { from: 564.3, to: 585.1, end: -691.55, sag: 2.0, bays: 5, top: 12.55 };
const bowU = (w: number): number => {
  const t = (w - (BOW.from + BOW.to) / 2) / ((BOW.to - BOW.from) / 2);
  return BOW.end + BOW.sag * (1 - t * t);
};
const DINING_FACE: [number, number][] = Array.from({ length: BOW.bays + 1 }, (_, i) => {
  const w = BOW.from + (BOW.to - BOW.from) * i / BOW.bays;
  return [bowU(w), w];
});
const bays = DINING_FACE.slice(1).map(([u, w], i) => {
  const [u0, w0] = DINING_FACE[i]!, rise = u - u0, run = w - w0;
  return { u: (u + u0) / 2, w: (w + w0) / 2, turn: Math.atan2(-rise, run) * 180 / Math.PI, length: Math.hypot(rise, run) };
});
const DOOR_BAYS = [1, 3];
const diningWindows: FeatureWindow[] = [
  ...bays.map(({ u, w, turn, length }, i): FeatureWindow => {
    const sill = DOOR_BAYS.includes(i) ? SOUTH + 3.2 : SOUTH + 0.2;
    return { u, w, turn, flip: true, y: sill, width: length - 1.0, height: SOUTH + 7.1 - sill, columns: 4, profile: "sash", depth: 0.16, trimTone: "white" };
  }),
  // One window over another in each brick panel of the square ends.
  ...[561.55, 587.75].flatMap((w) => [[SOUTH + 0.75, 1.75], [SOUTH + 3.6, 2.5]].map(([y, height]): FeatureWindow =>
    ({ u: BOW.end - 0.1, w, flip: true, y: y!, width: 1.75, height: height!, columns: 2, profile: "sash", trimTone: "white" }))),
];
const diningDoors: FittedDoor[] = DOOR_BAYS.map((i) => {
  const { u, w, turn } = bays[i]!;
  return { u, w, y: SOUTH, width: 1.9, height: 2.6, flip: true, turn, glazed: true, storefront: "double" };
});
/** Thin boxes along the dining front, standing out from the wall. */
function alongFront(out: number, y0: number, h: number, tone: Slab["tone"]): Slab[] {
  const line: [number, number][] = [[BOW.end, 558.75], ...DINING_FACE, [BOW.end, 590.5]];
  return line.slice(1).map(([u, w], i): Slab => {
    const [u0, w0] = line[i]!, cu = (u + u0) / 2, cw = (w + w0) / 2, half = Math.hypot(u - u0, w - w0) / 2 + out * 0.3;
    return { u: [cu - out, cu + 0.2], w: [cw - half, cw + half], turn: Math.atan2(-(u - u0), w - w0) * 180 / Math.PI, y0, h, tone };
  });
}
const southFront: Slab[] = [
  ...alongFront(0.12, SOUTH + 7.3, 0.9, "commonsTrim"), ...alongFront(0.42, SOUTH + 8.2, 0.26, "commonsTrim"), ...alongFront(0.26, SOUTH + 9.45, 0.22, "commonsTrim"),
  ...DINING_FACE.map(([u, w]): Slab => ({ u: [u - 0.2, u + 0.1], w: [w - 0.42, w + 0.42], y0: SOUTH, h: 7.3, tone: "commonsTrim" })),
  ...[561.55, 587.75].map((w): Slab => ({ u: [BOW.end - 0.09, BOW.end + 0.05], w: [w - 1.5, w + 1.5], y0: SOUTH + 0.5, h: 6.4, tone: "commonsBrick" })),
];
// Terrace edge in this grid, measured from the aerial. The seat wall is broken on each side where the lawn walks come up.
const SEAT_ARC: [number, number][] = [[-701.5, 562.3], [-704.1, 565.6], [-706, 570.2], [-706.7, 575.2], [-705.9, 580.8], [-704.1, 585], [-702, 587.8]];
const WEST_BED: [number, number][] = [[-699.3, 560.2], [-696.4, 558.8], [-697.9, 552.4], [-709.2, 549.9]];
const EAST_BED: [number, number][] = [[-699.4, 589.8], [-696.9, 590.4], [-696.7, 594.4], [-706.6, 598.1]];
const seat = (line: readonly [number, number][], h: number, level: boolean): GardenWall =>
  ({ points: line.map(([u, w]) => [u, w, level ? SOUTH + h : h] as [number, number, number]), side: 1, width: 0.42, kind: "commons", ...(level ? { level: true as const } : {}) });
const TERRACE_DECK: [number, number][] = [[-685.6, 558], [-685.6, 591.6], [-695.4, 594.6], [-696.9, 590.4], [-700.8, 588.9], ...[...SEAT_ARC].reverse(), [-700.6, 561], [-696.4, 558.8], [-695.6, 556.2], [-687, 556.2]];
export const COMMONS_TERRACE: readonly (readonly [number, number])[] = TERRACE_DECK;
const terracePaving: Pavement[] = [
  { points: TERRACE_DECK, y: SOUTH, tone: "commonsWalk", foundation: true },
  // The lower walk past the south west tower, a few steps down, and the walk between the south east tower and Hill Center.
  { points: [[-686.2, 547.2], [-686.2, 554.4], [-697, 554.4], [-697.9, 551.8], [-697.9, 547.2]], tone: "commonsWalk" },
  { points: [[-685.9, 593], [-685.9, 604.5], [-696.5, 603], [-697, 594.4]], tone: "commonsWalk" },
];
const terraceSteps: Stair = { u: -691.9, w: 556.2, axis: "w", flip: true, width: 4.4, minW: 4.4, y0: 3.78, rise: SOUTH - 3.78, risers: 6, tread: 0.36, landing: 0.5, tone: "commonsWalk", rails: true, brickCheeks: true, slopedCheeks: true, cheekWidth: 0.3, cheekHeight: 0.3 };
const terraceSeats: GardenItem[] = [[-701.8, 567.4], [-703.3, 571.6], [-703.7, 576.2], [-702.9, 580.8], [-701.2, 584.6]].flatMap(([u, w], i): GardenItem[] => [
  { kind: "table", tone: "cafe", u: u!, w: w! },
  ...[20, 110, 200, 290].map((a): GardenItem => {
    const t = (a + i * 23) * Math.PI / 180;
    return { kind: "chair", tone: "silver", u: u! + 0.85 * Math.cos(t), w: w! + 0.85 * Math.sin(t), facing: a + i * 23 + 180 };
  }),
]);
const LANTERN = Array.from({ length: 20 }, (_, i): [number, number] => {
  const theta = i * 2 * Math.PI / 20;
  return [-658.55 + 5.92 * Math.cos(theta), 575.25 + 5.92 * Math.sin(theta)];
});
const lanternGlazing = LANTERN.map(([a, b], i): FeatureWindow => {
  const [c, d] = LANTERN[(i + 1) % LANTERN.length]!;
  return {
    u: (a + c) / 2, w: (b + d) / 2, turn: Math.atan2(d - b, c - a) * 180 / Math.PI - 90,
    y: 18.12, width: 1.45, height: 2.67, columns: 1, profile: "sash", depth: 0.08,
  };
});

/** Low hipped standing seam roof of the corner pavilions. */
const PAVILION: Pick<Volume, "roof" | "ridge" | "ridgeAlong" | "roofColor" | "seamedHip" | "roofSoffit"> = { roof: "hip", ridge: 2.1, ridgeAlong: "u", roofColor: "verdigris", seamedHip: true };
const WEST_WALL = 541.15;
const WEST_EDGE = 536.96;
const WEST_STAIRS = -668.1;
const WEST_PIERS = [-670.96, -666.32, -661.69, -657.06, -652.43, -647.8, -643.17];
const WEST_DOOR: FittedDoor = {
  u: -668.64, w: WEST_WALL, y: TERRACE, width: 1.78, height: 2.62, axis: "w", flip: true, glazed: true,
};
const westWindows = WEST_PIERS.slice(1).flatMap((right, i): FeatureWindow[] => {
  const left = WEST_PIERS[i]!, u = (left + right) / 2;
  const pane = { u, w: WEST_WALL, axis: "w" as const, flip: true, columns: 2, profile: "sash" as const, depth: 0.17 };
  if (i === 0) return [
    { ...pane, y: 8.48, height: 3.27, width: right - left - 0.72 },
    ...[-1.58, 1.58].map((offset) => ({ ...pane, u: u + offset, y: TERRACE + 0.06, height: 2.62, width: 0.86, columns: 1 })),
  ];
  return [{ ...pane, y: TERRACE + 0.13, height: 6.27, width: right - left - 0.72 }];
});

function westRail(a: number, b: number): Slab[] {
  const posts = Math.ceil((b - a) / 0.77);
  return [
    { u: [a, b], w: [WEST_EDGE + 0.12, WEST_EDGE + 0.18], y0: TERRACE + 0.95, h: 0.06, tone: "iron" },
    ...Array.from({ length: posts + 1 }, (_, i): Slab => {
      const u = a + (b - a) * i / posts;
      return { u: [u - 0.027, u + 0.027], w: [WEST_EDGE + 0.126, WEST_EDGE + 0.174],
        y0: TERRACE + 0.18, h: 0.78, tone: "iron" };
    }),
  ];
}
const westPatio: Slab[] = [
  { u: [-672.05, -642.85], w: [WEST_EDGE, WEST_WALL + 0.04], y0: TERRACE - 0.2, h: 0.2,
    tone: "patio", facadeGrade: true, foundation: true },
  { u: [-686.0, -671.98], w: [542.2, 546.64], y0: TERRACE - 0.2, h: 0.2,
    tone: "patio", facadeGrade: true, foundation: true },
  { u: [-674.87, -671.23], w: [539.3, 548.19], y0: TERRACE - 0.2, h: 0.2,
    tone: "patio", facadeGrade: true, foundation: true },
  { u: [-685.97, -674.78], w: [542.17, 542.52], y0: 2.7, h: TERRACE - 2.53, tone: "brick", foundation: true },
  { u: [-686.02, -674.73], w: [542.1, 542.56], y0: TERRACE + 0.12, h: 0.16, tone: "stone" },
  ...WEST_PIERS.map((u): Slab => ({
    u: [u - 0.33, u + 0.33], w: [WEST_WALL - 0.3, WEST_WALL], y0: TERRACE, h: 6.49, tone: "stone",
  })),
  { u: [-671.3, -642.9], w: [WEST_WALL - 0.28, WEST_WALL], y0: 11.8, h: 0.37, tone: "stone" },
  { u: [-671.39, -642.81], w: [WEST_WALL - 0.32, WEST_WALL], y0: 13.38, h: 0.25, tone: "stone" },
  ...[[-672.05, -670.49], [-665.71, -642.85]].flatMap(([a, b]): Slab[] => [
    { u: [a!, b!], w: [WEST_EDGE - 0.13, WEST_EDGE + 0.26], y0: 2.7, h: TERRACE - 2.58, tone: "brick", foundation: true },
    { u: [a!, b!], w: [WEST_EDGE - 0.17, WEST_EDGE + 0.29], y0: TERRACE + 0.12, h: 0.14, tone: "stone" },
    ...westRail(a!, b!),
  ]),
];
const WEST_TABLES = [-662.85, -656.4, -649.02].map((u) => ({ u, w: 538.9 }));

export const COMMONS_CENTER: Readonly<Partial<Record<string, Massing>>> = {
  // Commons Center
  "way/370608816": {
    grid: 5.3,
    volumes: [
      { u: [-684.1, -633], w: [556, 597.5], eave: 17.7, roof: "flat", roofColor: "membrane" },
      { u: [-686.5, -684.1], w: [559, 590.3], eave: 17.8, roof: "flat" },
      {
        u: [-691.55, -686.48], w: [558.75, 590.5], eave: 14.3, roof: "flat", roofColor: "membrane", solidWall: "stone", bands: [],
        outline: [[-686.48, 558.75], [BOW.end, 558.75], ...DINING_FACE, [BOW.end, 590.5], [-686.48, 590.5]],
      },
      // The west wing is flat with a row of skylights. Three corner pavilions carry low hipped metal roofs.
      { u: [-671.3, -642.9], w: [541.15, 556], eave: 13.7, plainBase: 13.6, roof: "flat", roofColor: "gravel" },
      { u: [-685.45, -675.1], w: [546.65, 557.45], eave: 19.5, ...PAVILION },
      { u: [-675.1, -671.3], w: [548.2, 556], eave: 17.7, roof: "flat" },
      { u: [-642.9, -640.7], w: [548, 556], eave: 17.7, roof: "flat" },
      { u: [-640.7, -628.75], w: [548, 557.3], eave: 19.5, ...PAVILION },
      { u: [-685.25, -675.25], w: [592.1, 602.2], eave: 19.5, ...PAVILION },
      { u: [-638.4, -628.6], w: [591.55, 602.5], eave: 20.5, roof: "flat" },
      // The east wing steps down. Leave the gap in the roof returns at the low transition.
      { u: [-675.25, -672.6], w: [597.5, 602.5], eave: 17.8, roof: "flat" },
      { u: [-675.25, -672.6], w: [602.5, 610.35], eave: 9, roof: "flat" },
      { u: [-672.6, -649.15], w: [597.5, 610.5], eave: 9, roof: "flat" },
      { u: [-649.15, -638.4], w: [597.5, 602.4], eave: 17.8, roof: "flat" },
      { u: [-649.15, -644.5], w: [606, 609.65], eave: 9, roof: "flat" },
      { u: [-644.5, -638.4], w: [602.4, 609.6], eave: 13.3, roof: "flat" },
      // Broad, nearly level returns support two raised sections on the main roof.
      { u: [-649.1, -635.3], w: [577.9, 598.2], y0: 17.7, eave: 22.7, roof: "flat", roofColor: "membrane", solidWall: "stone" },
      { u: [-664.8, -652.3], w: [567.5, 583], y0: 17.7, eave: 21.5, roof: "flat", roofColor: "membrane", outline: LANTERN, solidWall: "stone" },
    ],
    baseH: 1.9,
    bayWidth: 3.35,
    spires: [-667.4, -662.6, -657.3, -652, -647].map((u) => ({ u, w: 548.2, y: 13.72, half: 1.05, h: 0.75, tone: "commonsPane" as const })),
    featureWindows: [...diningWindows, ...westWindows, ...lanternGlazing],
    doors: [
      ...diningDoors,
      WEST_DOOR,
    ],
    slabs: [
      ...westPatio,
      ...southFront,
    ],
    stairs: [
      { u: WEST_STAIRS, w: WEST_EDGE, axis: "w", y0: 2.67, rise: TERRACE - 2.67, flip: true, width: 4.18,
        light: true, rails: true, brickCheeks: true, slopedCheeks: true, tread: 0.28, landing: 1, cheekWidth: 0.26, cheekHeight: 0.22 },
      terraceSteps,
    ],
    gardenWalls: [seat(SEAT_ARC, 0.5, true), seat(WEST_BED, 0.5, false), seat(EAST_BED, 0.5, false)],
    gardenKit: terraceSeats,
    patioTables: [
      ...WEST_TABLES.map((table) => ({ ...table, y: TERRACE, tone: "iron" as const })),
    ],
    umbrellas: WEST_TABLES,
    umbrellaY: TERRACE, umbrellaTone: "teal",
    pavements: [{
      tone: "patio", points: [[-670.39, 537.0], [-665.83, 537.0], [-665.83, 528.45], [-670.39, 528.45]],
    }, ...terracePaving],
  },

};
