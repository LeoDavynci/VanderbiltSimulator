import type { FeatureWindow, FittedDoor, Massing, Slab } from "./buildingSpecs";

const TERRACE = 5.35;

// Stations follow the recessed south dining wall and run from west to east.
const DINING_FACE: [number, number][] = [
  [-691.55, 564.42], [-690.29, 567.35], [-689.56, 571.62], [-689.56, 578.26],
  [-690.22, 581.38], [-691.42, 584.91],
];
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
function deckRail(a: number, b: number): Slab[] {
  const postCount = Math.ceil((b - a) / 0.75);
  return [
    { u: [-695.41, -695.33], w: [a, b], y0: TERRACE + 0.99, h: 0.06, tone: "iron" },
    ...Array.from({ length: postCount + 1 }, (_, i): Slab => {
      const w = a + (b - a) * i / postCount;
      return { u: [-695.40, -695.34], w: [w - 0.03, w + 0.03], y0: TERRACE + 0.34, h: 0.66, tone: "iron" };
    }),
  ];
}
const diningWindows = DINING_FACE.slice(1).flatMap(([u, w], i): FeatureWindow[] => {
  const [startU, startW] = DINING_FACE[i]!;
  const rise = u - startU, run = w - startW;
  const turn = Math.atan2(-rise, run) * 180 / Math.PI;
  const window = { turn, flip: true, columns: 2, profile: "sash" as const, depth: 0.23 };
  if (i === 2) return [573.34, 576.53].map((station) => ({
    ...window, u, w: station, y: 8.46, width: 2.64, height: 3.87,
  }));
  return [{ ...window, u: (u + startU) / 2, w: (w + startW) / 2,
    y: TERRACE + 0.18, width: Math.hypot(rise, run) - 0.62, height: 6.79 }];
});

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
        u: [-691.55, -686.48], w: [558.85, 590.4], eave: 14.3, roof: "flat", roofColor: "membrane",
        outline: [[-686.48, 558.85], [-691.55, 558.85], ...DINING_FACE, [-691.42, 590.4], [-686.48, 590.4]],
        bands: [12.45, 13.9],
      },
      // The west wing and the three pitched corner roofs have distinct slopes.
      { u: [-671.3, -642.9], w: [541.15, 556], eave: 13.6, plainBase: 13.6, roof: "gable", ridge: 1.8, ridgeAlong: "u", roofColor: "teal", smoothRoof: true },
      { u: [-685.45, -675.1], w: [546.65, 557.45], eave: 19.5, roof: "gable", ridge: 2, ridgeAlong: "u", roofColor: "teal", smoothRoof: true },
      { u: [-675.1, -671.3], w: [548.2, 556], eave: 17.7, roof: "flat" },
      { u: [-642.9, -640.7], w: [548, 556], eave: 17.7, roof: "flat" },
      { u: [-640.7, -628.75], w: [548, 557.3], eave: 19.5, roof: "hip", ridge: 2, ridgeAlong: "u", roofColor: "teal" },
      { u: [-685.25, -675.25], w: [592.1, 602.2], eave: 19.6, roof: "gable", ridge: 1.9, ridgeAlong: "u", roofColor: "teal", smoothRoof: true },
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
    featureWindows: [...diningWindows, ...westWindows, ...lanternGlazing],
    doors: [
      ...[573.34, 576.53].map((w) => ({ u: -689.56, w, y: TERRACE, width: 1.78, height: 2.64, flip: true, glazed: true, storefront: "double" as const })),
      WEST_DOOR,
    ],
    slabs: [
      ...westPatio,
      { u: [-691.84, -689.48], w: [564.3, 585], y0: 12.41, h: 0.45, tone: "stone" },
      { u: [-695.4, -689.51], w: [558.5, 590.7], y0: TERRACE - 0.3, h: 0.3, tone: "patio", facadeGrade: true, foundation: true },
      ...DINING_FACE.map(([u, w], i): Slab => {
        const angle = i === 0 || i === DINING_FACE.length - 1 ? 0 : (diningWindows[i - 1]!.turn ?? 0);
        return { u: [u - 0.24, u - 0.06], w: [w - 0.32, w + 0.32], y0: TERRACE, h: 7.13, tone: "stone", turn: angle };
      }),
      // Stone coping on the low brick terrace, interrupted at the two flights and the central walk.
      ...[ [558.5, 562.0], [566.8, 572.2], [577.8, 582.95], [587.3, 590.7] ].flatMap(([a, b]): Slab[] => [
        { u: [-695.52, -695.15], w: [a!, b!], y0: 3.3, h: TERRACE - 3.07, tone: "brick" },
        { u: [-695.59, -695.08], w: [a! - 0.04, b! + 0.04], y0: TERRACE + 0.23, h: 0.14, tone: "stone" },
        ...deckRail(a!, b!),
      ]),
    ],
    stairs: [
      { u: WEST_STAIRS, w: WEST_EDGE, axis: "w", y0: 2.86, rise: TERRACE - 2.86, flip: true, width: 4.18,
        light: true, rails: true, brickCheeks: true, slopedCheeks: true, tread: 0.28, cheekWidth: 0.26, cheekHeight: 0.22 },
      { u: -695.38, w: 564.4, y0: 4.56, rise: 0.79, flip: true, width: 4.25, light: true, rails: true, brickCheeks: true },
      { u: -695.38, w: 585.12, y0: 4.56, rise: 0.79, flip: true, width: 3.75, light: true, rails: true, brickCheeks: true },
    ],
    ramps: [
      { u: [-701.25, -695.36], w: [572.25, 577.75], y: [4.56, TERRACE], tone: "patio", foundation: true },
    ],
    // 25-27: pale lintel above the glazing and cafe tables at the curved plaza.
    patioTables: [
      ...[567.4, 571, 579, 582.6].map(w => ({ u: -701.14, w, y: 4.56, tone: "iron" as const, cafe: true })),
      ...WEST_TABLES.map((table) => ({ ...table, y: TERRACE, tone: "iron" as const })),
      { u: -693.55, w: 569.0, y: TERRACE, tone: "iron" },
      { u: -693.55, w: 581.0, y: TERRACE, tone: "iron" },
    ],
    umbrellas: [...WEST_TABLES, { u: -693.55, w: 569.0 }, { u: -693.55, w: 581.0 }],
    umbrellaY: TERRACE, umbrellaTone: "teal",
    pavements: [{
      tone: "patio", points: [[-670.39, 537.0], [-665.83, 537.0], [-665.83, 528.45], [-670.39, 528.45]],
    }, {
      tone: "patio",
      points: [[-692.25, 556.3], [-695.9, 557.6], [-700.15, 561.6], [-703.0, 566.2], [-704.29, 570.5],
        [-704.75, 574.9], [-704.24, 579.7], [-702.8, 583.9], [-700, 588.15], [-695.9, 591.9],
        [-692.25, 593.3], [-692.25, 590.1], [-695.38, 587.8], [-695.38, 562.1], [-692.25, 559.8]],
    }],
  },

};
