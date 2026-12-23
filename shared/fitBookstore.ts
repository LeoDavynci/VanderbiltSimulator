import type { FeatureWindow, GroundPaint, Massing, Override, Slab, SlabTone, Volume } from "./buildingSpecs";
import { arc, box, frame, letters, pane, prism, type Pt } from "./sportsKit";

// Vanderbilt Bookstore (way/1053160442) and the 2525 West End tower it is joined to (way/1053160441), from Google Earth 3D of
// October 2025 (north, corner and street obliques) and 2022 lidar heights. Grid 58.7: +u runs to 25th Avenue, -w faces West End Avenue.
const G = 58.7;
const F = frame(G, 0, 0, G); // a = u, b = w
const b = (u: Pt, w: Pt, y0: number, y1: number, tone: SlabTone, extra: Partial<Slab> = {}) => box(F, u, w, y0, y1, tone, extra);

// ---------------------------------------------------------------------------------------------------------------- the bookstore
const W0 = -559.4, W1 = -517.3, FRONT = -103.9, REAR = -73.4; // west end at the tower, 25th Avenue end, street face, rear
const ARCADE = 4.6, SILL = 6.0, HEAD = 8.7, TOP = 11.2;
const store: Volume[] = [
  // shop floor set back behind the arcade, then the full width above it
  prism([[W0, FRONT + 3.6], [W1, FRONT + 3.6], [W1, REAR], [W0, REAR]], -0.3, ARCADE + 0.4, { solidWall: "stadiumGlass", roofColor: "slate" }),
  prism([[W0, FRONT + 0.7], [W1 - 3.2, FRONT + 0.7], [W1 - 3.2, FRONT + 4], [W1, FRONT + 4], [W1, REAR], [W0, REAR]], ARCADE + 0.4, TOP, { solidWall: "towerConcrete", roofColor: "slate" }),
];
const cols = Array.from({ length: 8 }, (_, i) => W0 + 0.6 + i * (W1 - W0 - 4.4) / 7);
const storeSlabs: Slab[] = [
  // arcade: round shouldered concrete piers under the first eyebrow
  ...cols.flatMap((u) => [
    b([u - 0.32, u + 0.32], [FRONT + 0.2, FRONT + 0.95], 0, ARCADE - 1.1, "towerConcrete"),
    b([u - 0.62, u + 0.62], [FRONT + 0.2, FRONT + 0.95], ARCADE - 1.1, ARCADE - 0.6, "towerConcrete"),
    b([u - 1.05, u + 1.05], [FRONT + 0.2, FRONT + 0.95], ARCADE - 0.6, ARCADE, "towerConcrete"),
  ]),
  // the two eyebrows with the dark glass sign band between them
  b([W0, W1 - 0.4], [FRONT - 1.3, FRONT + 1.4], ARCADE, ARCADE + 0.4, "rowConcrete"),
  b([W0, W1 - 0.4], [FRONT + 0.4, FRONT + 0.9], ARCADE + 0.4, SILL, "towerConcrete"),
  b([W0, W1 - 2.6], [FRONT + 0.35, FRONT + 0.72], SILL, HEAD, "glass"),
  b([W0, W1 - 0.4], [FRONT - 1.0, FRONT + 1.4], HEAD, HEAD + 0.35, "rowConcrete"),
  b([W1 - 3.4, W1 - 2.9], [FRONT + 0.4, FRONT + 4.2], SILL, HEAD, "glass"),
  // roof edge, and the pale seam that crosses the dark roof corner to corner
  b([W0, W1 - 3.0], [FRONT + 0.4, FRONT + 0.9], TOP - 1.0, TOP + 0.35, "rowConcrete"),
  b([W1 - 3.4, W1 + 0.15], [FRONT + 3.8, FRONT + 4.2], TOP - 1.0, TOP + 0.35, "rowConcrete"),
  b([W1 - 0.3, W1 + 0.15], [FRONT + 4, REAR], TOP - 1.0, TOP + 0.35, "rowConcrete"),
  b([W0, W1 + 0.15], [REAR - 0.3, REAR + 0.15], TOP - 1.0, TOP + 0.35, "rowConcrete"),
  (() => { const p: Pt = [-552, -100.4], q: Pt = [-519.4, -77.6], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI;
    const c: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    return { u: [c[0] - l / 2, c[0] + l / 2], w: [c[1] - 0.2, c[1] + 0.2], turn: t, y0: TOP, h: 0.2, tone: "recStone" } satisfies Slab; })(),
  b([-522.5, -520.5], [-78.6, -76.8], TOP, TOP + 1.0, "recUnit"),
  // 25th Avenue side: brick panels between concrete pilasters, the tilted entrance canopy and a poster case
  ...[-98.6, -93.6, -88.6, -83.6, -78.6].map((w) => b([W1 - 0.05, W1 + 0.12], [w - 1.95, w + 1.95], 0.6, TOP - 1.1, "brick")),
  ...[-99.9, -96.1, -91.1, -86.1, -81.1, -76.1, -73.8].map((w) => b([W1, W1 + 0.35], [w - 0.42, w + 0.42], 0, TOP - 1.0, "rowConcrete")),
  b([W1 - 0.05, W1 + 0.14], [-94.8, -92.4], 3.0, 6.6, "stadiumWhite"),
  b([W1, W1 + 3.2], [-90.6, -86.6], 3.3, 3.5, "stadiumWhite"), b([W1 + 2.9, W1 + 3.05], [-90.4, -90.25], 0, 3.3, "recIron"), b([W1 + 2.9, W1 + 3.05], [-86.95, -86.8], 0, 3.3, "recIron"),
  // rear: grey service wall
  b([W0, W1], [REAR, REAR + 0.1], 0, TOP - 1.0, "rowConcrete"),
  // raised walk under the arcade with a step along the drive, planters and benches at the corner
  b([W0, W1 + 0.2], [FRONT - 0.9, FRONT + 3.7], -0.3, 0.16, "patio"),
  b([W0, W1 + 0.2], [FRONT - 1.4, FRONT - 0.9], -0.3, 0.06, "rowConcrete"),
  ...[-548, -536, -524].flatMap((u) => [b([u - 0.9, u + 0.9], [FRONT + 1.6, FRONT + 2.1], 0.5, 0.6, "woodOrange", { sit: { face: "-w", height: 0.45 } }), b([u - 0.7, u + 0.7], [FRONT + 1.7, FRONT + 2.0], 0.1, 0.5, "recIron")]),
];
const storeWindows: FeatureWindow[] = [
  ...cols.slice(0, -1).filter((_, i) => i !== 4).map((u) => pane(F, u + 2.9, FRONT + 3.6, "-b", 0.35, 4.6, 3.7, { columns: 4, trim: 0.12, trimTone: "zerfossBronze", glassTone: "stadiumGlass" })),
];

// Asphalt lot between the arcade and the West End sidewalk: slanted bays on both sides of the drive and a planted strip at the street.
const slant = (u: number, w0: number, w1: number): Pt[] => [[u, w0], [u + 0.14, w0], [u + 0.14 + 2.2, w1], [u + 2.2, w1]];
const lot: GroundPaint[] = [
  { tone: "deck", layer: 0, paved: true, points: [[-640, -105.4], [-510.8, -105.4], [-510.8, -120.6], [-640, -120.6]] },
  ...Array.from({ length: 31 }, (_, i) => -606 + i * 2.95).filter((u) => u < -520).flatMap((u): GroundPaint[] => [
    { tone: "recLine", layer: 2, points: slant(u, -110.6, -105.9) }, { tone: "recLine", layer: 2, points: slant(u - 2.2, -120.2, -115.6) },
  ]),
  { tone: "recLine", layer: 2, points: [[-527.5, -113.0], [-524.5, -113.4], [-524.5, -112.6]] },
];

export const BOOKSTORE: Override = {
  family: "F9", recipe: "vanderbilt-bookstore", levels: 2, floorHeight: 5.4, wall: "concrete", trim: "glass", roof: "flat", parapet: false,
  parts: ["P30", "P31", "P32"], confidence: "medium", needsPhoto: false,
  massing: {
    grid: G, baseH: 0, volumes: store, slabs: storeSlabs, featureWindows: storeWindows,
    signs: [
      letters(F, -538.5, FRONT + 0.28, "-b", SILL + 0.2, 33, 2.35, "VANDERBILT BOOKSTORE"),
      letters(F, W1 + 0.2, -93.6, "+a", 3.2, 2.2, 3.2, "GO\nDORES", { bg: "#101113", fg: "#dccb93" }),
      letters(F, W1 + 3.24, -88.6, "+a", 3.52, 3.6, 0.5, "BOOKSTORE", { fg: "#1a1a1c", bg: "#e9e4d6" }),
    ],
    doors: [
      { name: "Vanderbilt Bookstore", u: cols[4]! + 2.9, w: FRONT + 3.55, axis: "w", flip: true, y: 0.16, width: 2.2, height: 2.9, storefront: "double" },
      { name: "Vanderbilt Bookstore", u: W1 + 0.14, w: -88.6, axis: "u", y: 0.1, width: 1.8, height: 2.6, storefront: true },
    ],
    pavements: [
      { tone: "patio", points: [[W1 + 0.2, FRONT - 1.4], [W1 + 6.5, FRONT - 1.4], [W1 + 6.5, REAR], [W1 + 0.2, REAR]] },
      { tone: "redBrick", points: [[-507.5, -119.5], [-500.5, -119], [-499, -112], [-503, -108.5], [-508.5, -112]] },
      { tone: "mulch", points: [[-606, -123.6], [-512, -123.6], [-512, -120.7], [-606, -120.7]] },
      { tone: "mulch", points: [[W1 + 6.6, -108], [W1 + 8.4, -108], [W1 + 8.4, -78], [W1 + 6.6, -78]] },
    ],
    groundPaint: lot,
    shrubs: Array.from({ length: 13 }, (_, i) => ({ u: W1 + 7.5, w: -106 + i * 2.2, size: [1.5, 0.95, 1.7] as [number, number, number] })),
  },
};

// ------------------------------------------------------------------------------------------------------------------- the tower
const T0 = -621.3, T1 = -555.6, TN = -97.9, TS = -65, PODIUM = 11.4, ROOF = 56.3, FLOORS = 13, FH = (ROOF - PODIUM) / FLOORS;
type Side = "n" | "e" | "s" | "w";
/** Raised grid of piers and spandrels on one face, over the glass core. */
function lattice(side: Side, from: number, to: number, columns: number, y0: number, floors: number, tone: SlabTone, line: number, pier: number, band: number, proud: number): Slab[] {
  const out = side === "n" || side === "w" ? -1 : 1;
  const at = (a: Pt, y: Pt, d: number): Slab => {
    const depth: Pt = out < 0 ? [line - d, line + 0.1] : [line - 0.1, line + d];
    return side === "n" || side === "s" ? b(a, depth, y[0], y[1], tone) : b(depth, a, y[0], y[1], tone);
  };
  const top = y0 + floors * FH;
  return [
    ...Array.from({ length: columns + 1 }, (_, i) => { const c = from + (to - from) * i / columns; return at([Math.max(from, c - pier / 2), Math.min(to, c + pier / 2)], [y0, top], proud); }),
    ...Array.from({ length: floors + 1 }, (_, i) => at([from, to], [Math.max(y0, y0 + i * FH - band * 0.6), Math.min(top, y0 + i * FH + band * 0.4)], proud * 0.75)),
  ];
}
const brick: SlabTone = "recBrick", pale: SlabTone = "rowConcrete";
const BAY = -101.4; // the pale bay that stands out toward West End Avenue
const pavilion = [[T0 + 0.5, -101.5] as Pt, ...arc(-624, -88.4, 14.6, 243, 117, 18), [T0 + 0.5, -75.4] as Pt];
const tower: Volume[] = [
  prism([[T0, TN], [T1, TN], [T1, TS], [T0, TS]], PODIUM, ROOF, { solidWall: "garlandGlass", roofColor: "membrane" }),
  prism([[-616.9, BAY], [-559.4, BAY], [-559.4, TN], [-616.9, TN]], PODIUM + 1.0, PODIUM + 1.0 + 11 * FH - 1.0, { solidWall: "garlandGlass", roofColor: "membrane" }),
  // podium: concrete with the arcade carried on from the bookstore, taller entrance bay marked 25
  prism([[T0, TN], [T1, TN], [T1, TS], [T0, TS]], -0.4, PODIUM, { solidWall: "towerConcrete", roofColor: "membrane" }),
  prism([[-602.8, -102.4], [-559.4, -102.4], [-559.4, TN], [-602.8, TN]], ARCADE + 0.4, TOP, { solidWall: "towerConcrete", roofColor: "membrane" }),
  prism([[-613.3, -103.7], [-602.8, -103.7], [-602.8, TN], [-613.3, TN]], -0.3, PODIUM + 0.5, { solidWall: "towerConcrete", roofColor: "membrane" }),
  // round restaurant pavilion at the west end
  prism(pavilion, -0.3, 8.4, { solidWall: "stadiumGlass", roofColor: "slate" }),
  // roof plant
  prism([[-605, -88], [-576, -88], [-576, -77], [-605, -77]], ROOF, 61.6, { solidWall: "white", roofColor: "membrane" }),
  prism([[-576, -88], [-564, -88], [-564, -77], [-576, -77]], ROOF, 62, { solidWall: "towerConcrete", roofColor: "stadiumCharcoal" }),
];
const ringSlabs = (points: readonly Pt[], y0: number, y1: number, width: number, tone: SlabTone): Slab[] => points.slice(1).map((q, i) => {
  const p = points[i]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]), c: Pt = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  return { u: [c[0] - l / 2 - 0.1, c[0] + l / 2 + 0.1], w: [c[1] - width / 2, c[1] + width / 2], turn: Math.atan2(q[1] - p[1], q[0] - p[0]) * 180 / Math.PI, y0, h: y1 - y0, tone };
});
const rim = pavilion.slice(1, -1);
const towerCols = Array.from({ length: 7 }, (_, i) => -601.6 + i * 6.9);
const towerSlabs: Slab[] = [
  ...lattice("e", TN, TS, 9, PODIUM, FLOORS, brick, T1, 0.85, 1.35, 0.3), ...lattice("w", TN, TS, 9, PODIUM, FLOORS, brick, T0, 0.85, 1.35, 0.3),
  // West End side: brick ends and top storeys round the pale bay
  ...lattice("n", T0, -616.9, 1, PODIUM, 11, brick, TN, 1.0, 1.35, 0.3), ...lattice("n", -559.4, T1, 1, PODIUM, 11, brick, TN, 1.0, 1.35, 0.3),
  ...lattice("n", T0, T1, 18, PODIUM + 11 * FH, 2, brick, TN, 0.85, 1.35, 0.3),
  ...lattice("n", -616.9, -559.4, 9, PODIUM + 1.0, 11, pale, BAY, 0.45, 1.05, 0.45).map((s) => s.y0! + s.h > PODIUM + 11 * FH + 0.4 ? { ...s, h: PODIUM + 11 * FH + 0.4 - s.y0! } : s),
  // Kensington side: pale bays set in the brick frame
  ...lattice("s", T0, -616.4, 1, PODIUM, 11, brick, TS, 1.0, 1.35, 0.3), ...lattice("s", -561, T1, 1, PODIUM, 11, brick, TS, 1.0, 1.35, 0.3),
  ...lattice("s", T0, T1, 18, PODIUM + 11 * FH, 2, brick, TS, 0.85, 1.35, 0.3),
  ...lattice("s", -616.4, -561, 7, PODIUM, 11, pale, TS, 0.6, 1.0, 0.35),
  b([T0 - 0.35, T1 + 0.35], [TN - 0.35, TN + 0.2], ROOF - 0.5, ROOF + 0.5, brick), b([T0 - 0.35, T1 + 0.35], [TS - 0.2, TS + 0.35], ROOF - 0.5, ROOF + 0.5, brick),
  b([T0 - 0.35, T0 + 0.2], [TN, TS], ROOF - 0.5, ROOF + 0.5, brick), b([T1 - 0.2, T1 + 0.35], [TN, TS], ROOF - 0.5, ROOF + 0.5, brick),
  // arcade along the drive
  ...towerCols.flatMap((u) => [
    b([u - 0.32, u + 0.32], [-103.4, -102.6], 0, ARCADE - 0.6, "towerConcrete"), b([u - 1.0, u + 1.0], [-103.4, -102.6], ARCADE - 0.6, ARCADE, "towerConcrete"),
  ]),
  b([-602.8, W0], [-105.2, -101.6], ARCADE, ARCADE + 0.4, "rowConcrete"), b([-602.8, W0], [-102.7, -102.35], SILL, HEAD, "glass"),
  b([-602.8, W0], [-104.9, -101.6], HEAD, HEAD + 0.35, "rowConcrete"), b([-602.8, W0], [-102.9, -102.3], TOP - 1.0, TOP + 0.35, "rowConcrete"),
  b([-602.8, W0], [-104.8, TN], -0.3, 0.16, "patio"),
  b([-613.6, -602.5], [-104.1, -103.6], PODIUM - 0.5, PODIUM + 0.9, "rowConcrete"), b([-613.6, -602.5], [-105.8, -103.6], 4.2, 4.5, "rowConcrete"),
  // pavilion: pale fascia rings, slim posts and the terrace with red umbrellas
  ...ringSlabs(rim, 4.0, 4.6, 0.7, "rowConcrete"), ...ringSlabs(rim, 7.8, 9.0, 0.8, "rowConcrete"), ...ringSlabs(rim, -0.3, 0.6, 0.5, "towerConcrete"),
  ...rim.filter((_, i) => i % 2 === 0).map(([u, w]) => b([u - 0.16, u + 0.16], [w - 0.16, w + 0.16], 0, 8, "rowConcrete")),
];
const terrace = arc(-624, -88.4, 18.2, 228, 122, 7);
export const WEST_END_2525: Massing = {
  grid: G, baseH: 0, volumes: tower, slabs: [
    ...towerSlabs,
    ...terrace.flatMap(([u, w]): Slab[] => [
      b([u - 0.04, u + 0.04], [w - 0.04, w + 0.04], 0, 2.6, "recIron"), b([u - 1.25, u + 1.25], [w - 1.25, w + 1.25], 2.35, 2.5, "cupRed"),
      b([u - 0.7, u + 0.7], [w - 0.7, w + 0.7], 2.5, 2.72, "cupRed"), b([u - 0.45, u + 0.45], [w - 0.45, w + 0.45], 0.68, 0.74, "recIron"),
    ]),
  ],
  featureWindows: [
    ...towerCols.slice(0, -1).map((u) => pane(F, u + 3.45, TN, "-b", 0.35, 5.0, 3.7, { columns: 4, trim: 0.12, trimTone: "zerfossBronze", glassTone: "stadiumGlass" })),
    pane(F, -567, TS, "+b", 0.3, 3, 2.6, { columns: 1, trimTone: "recIron", glassTone: "recIron" }),
  ],
  signs: [letters(F, -608, -103.86, "-b", 5.4, 6.4, 5.0, "25", { fg: "#d6dbe0" })],
  doors: [{ name: "2525 West End", u: -608, w: -103.72, axis: "w", flip: true, y: 0.16, width: 2.6, height: 2.9, storefront: "double" }],
  pavements: [
    { tone: "redBrick", points: [...arc(-624, -88.4, 21, 236, 118, 14), ...arc(-624, -88.4, 14.8, 118, 236, 14)] },
  ],
};
