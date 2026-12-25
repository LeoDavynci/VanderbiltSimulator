import type { FeatureWindow, Fence, GroundPaint, Massing, Override, Slab, Tube, Volume } from "../buildingSpecs";
import { body, dormer, fitted, foot, gableRoof, hipRoof, houseDoor, levelRail, onWall, outBox, panes, sash, slab, steps, unit, wallBox, type Face, type HouseWall, type Span } from "../houseKit";
import { downpipe, paved } from "../scarrittKit";

// Keyed by OSM id. Type imports only from buildingSpecs, a value import would be a cycle.
// Universal Music Publishing, 1904 Adelicia Street: a cream painted brick house in two wings under red clay tile, porch and terrace between
// them. Roof plan from the 2026 aerial, heights from the lidar, the front measured on Street View (January 2025). The base is the low ground
// on the north side, the street front stands 2 m higher (data/reference/universal-music/parts.md).
const CREAM: HouseWall = "brick_house_cream", EAVE = 9.6, PORCH = 2.9, YARD = 2;
const WU: Span = [72.3, 92.1], WW: Span = [535.2, 545.5], EU: Span = [78.6, 92.1], EW: Span = [550, 559.8], LU: Span = [80.6, 89.1], WC = 540.4, EC = 554.9;
const tiled = (v: Volume): Volume => ({ ...v, roofColor: "terracotta", ...(v.roof === "hip" ? { seamedHip: true as const, annex24Tiles: true as const } : {}) });
/** Tile hip set back behind a wide white box gutter. */
const roofOver = (u: Span, w: Span, rise: number, over = 0.85, gutter = 0.42): Partial<Massing> => ({
  volumes: [tiled(hipRoof(u, w, EAVE + 0.06, rise, "terracotta", { over: over - gutter, drop: 0.1 }))],
  slabs: [slab([u[0] - over, u[1] + over], [w[0] - over, w[1] + over], EAVE - 0.14, 0.17, "white"), slab([u[0] - over + 0.1, u[1] + over - 0.1], [w[0] - over + 0.1, w[1] + over - 0.1], EAVE - 0.4, 0.26, "white")],
});
/** Window too low for the kit's painted sash profile. */
const low = (face: Face, at: number, centers: readonly number[], y: number, height: number, width: number, lights = 1) => sash(face, at, centers, y, height, width, lights, { sill: "white", profile: undefined });
const cooler = (u: number, w: number, y: number): Slab[] => [unit(u, w, y, 0.85, 0.85, 0.95, "recPole"), unit(u, w, y + 0.95, 0.62, 0.62, 0.05, "slate")];
const pairs = (face: Face, at: number, centers: readonly number[], y: number, height: number, width: number) => sash(face, at, centers, y, height, width, 2, { sill: "white" });
const single = (face: Face, at: number, centers: readonly number[], y: number, height = 1.95, width = 0.95) => sash(face, at, centers, y, height, width, 1, { sill: "white" });

/** Hip dormer with sided cheeks, a boxed cornice and two leaded sashes. */
function tileDormer(face: "N" | "S", at: number, c: number): Partial<Massing> {
  const { volumes = [], slabs = [] } = dormer({ face, at, c, y: 9.9, width: 1.75, height: 1.4, depth: 3.6, rise: 0.75, hip: true, roof: "terracotta", glass: { y: 0.35, height: 0.95, width: 1.25 } });
  return { volumes: volumes.map((v) => tiled({ ...v, solidWall: undefined, facade: "siding_house_white" })), slabs: [...slabs, outBox(face, at, [c - 1.13, c + 1.13], [-1.2, 0.26], 10.98, 0.24, "white")] };
}
/** Square porch pier with the dark strip let into it. */
const PIER_U = 76, inlaid = (face: Face, at: number, c: number, deep: Span, y: number, top: number, width: number): Slab[] => [
  wallBox(face, at, [c - width / 2, c + width / 2], deep, y, top - y - 0.24, CREAM), wallBox(face, at, [c - width / 2 - 0.05, c + width / 2 + 0.05], [deep[0], deep[1] + 0.05], y, 0.42, CREAM),
  outBox(face, at, [c - 0.17, c + 0.17], [deep[0] + 0.08, deep[1] - 0.06], top - 0.24, 0.24, "aertsonDark"), outBox(face, at, [c - 0.05, c + 0.05], [deep[1], deep[1] + 0.02], y + 0.8, top - y - 1, "aertsonDark"),
];

const COLUMNS = [546.4, 548.8, 551.4, 553.8, 556.1, 558.4], S = WU[0], BAY_Y = 2.95;
const light = (c: number, y: number, height: number, width: number): FeatureWindow => ({ ...onWall("S", S, c), y, height, width, columns: 1, glazing: "pane", trimTone: "white", trim: 0.07 });
const topiary = (u: number, w: number): Partial<Massing> => ({
  slabs: [unit(u, w, PORCH, 0.62, 0.62, 0.6, "ribConcrete"), unit(u, w, PORCH + 0.6, 0.06, 0.06, 0.8, "deck")],
  tubes: [0.85, 1.3].flatMap((y): Tube[] => [{ from: [u, w, PORCH + y], to: [u, w, PORCH + y + 0.16], radius: 0.13, endRadius: 0.24, tone: "divinityBrick" }, { from: [u, w, PORCH + y + 0.16], to: [u, w, PORCH + y + 0.34], radius: 0.24, endRadius: 0.1, tone: "divinityBrick" }]),
});
const front: Partial<Massing>[] = [
  single("S", S, [537], 7.25, 1.85), single("S", S, [543.5], 7.25, 1.95), single("S", S, [537, 543.5], 3.7, 2.1), low("S", S, [540.15], 7.95, 1.15, 1.3, 2),
  { // Bay window: two inlaid piers under a deep cornice, nine lights between them
    slabs: [...inlaid("S", S, 538.8, [0, 0.5], BAY_Y, 6, 0.75), ...inlaid("S", S, 541.5, [0, 0.5], BAY_Y, 6, 0.75), outBox("S", S, [538.25, 542.05], [0, 0.62], BAY_Y - 0.42, 0.42, "white"), wallBox("S", S, [538.45, 541.85], [0, 0.5], 1.2, 1.4, "stone_house_pale"),
      outBox("S", S, [538.3, 542], [0, 0.6], 6, 0.36, "white"), outBox("S", S, [538.05, 542.25], [0, 0.85], 6.36, 0.14, "white"), outBox("S", S, [537.9, 542.4], [0, 1.02], 6.5, 0.12, "white"), outBox("S", S, [539.15, 541.15], [0, 0.03], BAY_Y, 3.05, "white")],
    featureWindows: [[539.38, 0.38], [540.15, 1], [540.92, 0.38]].flatMap(([c, width]) => [light(c!, 3.05, 0.55, width!), light(c!, 3.72, 1.55, width!), light(c!, 5.39, 0.52, width!)]),
  },
  pairs("S", EU[0], [552.4, 557], 7.2, 1.7, 1.9), single("S", EU[0], [552, 553.3, 556.4, 557.7], 3.7, 2),
];
const porch: Partial<Massing>[] = [
  { slabs: [
    slab([75.75, LU[0]], [545.45, 550.05], 0.4, PORCH - 0.4, "patio"), slab([75.6, EU[0]], [549.6, 560.4], PORCH - 0.36, 0.36, "patio"), slab([75.9, EU[0]], [549.7, 560.2], 0.4, PORCH - 0.76, "stone", { facade: "stone_house_pale" }), slab([74.8, 75.75], [549.6, 551.6], 1.2, PORCH - 1.2, "patio"),
    ...COLUMNS.flatMap((c) => inlaid("S", PIER_U, c, [-0.42, 0], PORCH, 6, 0.42)),
    // Entablature, the open slats behind it and the terrace over the entry
    slab([75.95, 76.45], [546.05, 559], 6, 0.38, "white"), slab([75.82, 76.6], [545.95, 559.15], 6.38, 0.12, "white"), slab([75.7, 76.7], [545.9, 559.3], 6.5, 0.12, "white"),
    slab([76.6, LU[0]], [545.5, 549.35], 6.05, 0.4, "wesleyCream"), slab([76.7, LU[0]], [545.55, 549.25], 6.45, 0.06, "stripDeck"),
    ...[549.35, 551.6, 553.9, 556.2, 558.6].map((w) => slab([76.6, EU[0]], [w, w + 0.14], 6.2, 0.3, "white")), ...[77, 77.4, 77.8, 78.2].map((u) => slab([u, u + 0.07], [549.4, 558.7], 6.42, 0.12, "white")),
    // Mat, plaque, hanging awning with its stripes
    unit(80, 547.7, PORCH, 0.8, 1.7, 0.03, "slate"), unit(74, 547.5, YARD - 0.03, 1, 1.7, 0.05, "slate"), outBox("S", EU[0], [550.1, 551], [0, 0.05], 4.2, 0.62, "aertsonDark"),
    outBox("S", LU[0], [545.7, 549.8], [0, 1.1], 9, 0.06, "stripAwning"), ...Array.from({ length: 14 }, (_, i) => outBox("S", LU[0], [545.7 + i * 0.293, 545.7 + (i + 1) * 0.293], [1.08, 1.13], 8.78, 0.28, i % 2 ? "white" : "iron")),
  ], signs: [{ ...onWall("S", 75.93, 547.2), y0: 6.1, width: 0.7, height: 0.2, text: "1904", bg: "transparent", fg: "#4a4742", fontScale: 1.7 }, { ...onWall("S", EU[0] - 0.06, 550.55), y0: 4.24, width: 0.84, height: 0.54, text: "UNIVERSAL MUSIC", subtitle: "PUBLISHING", bg: "#17130f", fg: "#b89a63", border: "#b89a63" }] },
  // Entry: glazed door between tall sidelights, a row of transoms over them
  { slabs: [outBox("S", LU[0], [545.55, 549.95], [0, 0.05], PORCH, 3.15, "white"), ...panes("S", LU[0] - 0.04, [547.15, 548.15], PORCH + 0.05, 2.1, 1, "white", { rail: 0.12, glass: "aertsonDark" }), ...[[545.7, 546.3], [546.42, 547], [548.3, 548.8], [548.95, 549.75]].flatMap((c) => panes("S", LU[0] - 0.04, c as Span, PORCH + 0.1, 2, 1, "white", { rail: 0.06 })), ...[[545.7, 546.9], [547.05, 548.4], [548.55, 549.75]].flatMap((c) => panes("S", LU[0] - 0.04, c as Span, PORCH + 2.4, 0.5, 1, "white", { rail: 0 }))],
    doors: [houseDoor("S", LU[0] - 0.05, 547.65, PORCH, 1, 2.1, { visual: false })] },
  { slabs: [outBox("S", LU[0], [545.6, 549.9], [0, 0.04], 6.5, 2.4, "white"), ...[[545.8, 546.6], [546.75, 547.55], [547.7, 548.5], [548.65, 549.7]].flatMap((c) => panes("S", LU[0] - 0.03, c as Span, 6.6, 2.05, 1, "white", { rail: 0.1 }))] },
  steps({ face: "S", at: 75.75, c: 547.6, width: 4, top: PORCH, foot: YARD, risers: 5, tone: "patio", rails: "iron", railAt: [546.4, 548.8] }),
  ...[[75.85, 550.4], [76.35, 552.7], [76.35, 555]].map(([u, w]) => topiary(u!, w!)),
  { fences: [levelRail([[76.75, 545.6], [76.75, 549.25], [EU[0], 549.25]], 6.5, "iron", 1)], patioTables: [{ u: 78.5, w: 547.5, y: 6.51, tone: "iron", cafe: true }],
    slabs: [[77.3, 546.4], [77.2, 547.6], [77.5, 548.7], [79.6, 547.1], [79.4, 548.6]].flatMap(([u, w]) => [unit(u!, w!, 6.92, 0.5, 0.5, 0.06, "stripBlue"), unit(u! + (u! < 78.5 ? -0.24 : 0.24), w!, 6.95, 0.06, 0.5, 0.42, "stripBlue"), unit(u!, w!, 6.51, 0.4, 0.4, 0.41, "deck")]) },
];

const N = WU[1], sides: Partial<Massing>[] = [
  // North: paired sashes with the dark company sign between them, basement lights under the ground floor
  pairs("N", N, [537.6, 543.2], 7.2, 1.7, 1.75), pairs("N", N, [537.4, 543], 3.9, 1.6, 1.7), low("N", N, [537, 540.2, 543.4], 1.35, 0.95, 0.75),
  { signs: [{ ...onWall("N", N + 0.07, 540.25), y0: 3.55, width: 2.1, height: 2.3, text: "UNIVERSAL MUSIC", subtitle: "PUBLISHING", bg: "#17181c", fg: "#e8e6e0", border: "#17181c", fontScale: 1.1 }], slabs: [outBox("N", N, [539.15, 541.35], [0, 0.05], 3.5, 2.4, "aertsonDark")] },
  single("N", N, [551.8], 7.3, 1.6, 0.9), low("N", N, [555.4, 556.6, 557.8], 8.1, 0.85, 0.85), low("N", N, [551.6], 3.9, 1.3, 0.85), pairs("N", N, [557.2], 3.5, 2.2, 2.6), low("N", N, [555], 3.9, 1.2, 0.8),
  { doors: [houseDoor("N", N + 0.02, 551.4, 0.75, 0.95, 2.05), houseDoor("N", LU[1] + 0.02, 547.7, 0.75, 1.1, 2.1, { glazed: true })] },
  pairs("N", LU[1], [547.75], 6.9, 1.7, 1.6), pairs("N", LU[1], [547.75], 3.9, 1.6, 1.6),
  single("E", EW[1], [80.6, 83.4, 87.2, 90.2], 7.25, 1.75), single("E", EW[1], [80.6, 83.4, 87.2, 90.2], 3.7, 2), single("E", WW[1], [74.4], 7.25, 1.85), single("E", WW[1], [74.4], 3.7, 2.1),
  single("W", WW[0], [74.6, 77.8, 81.2, 90.4], 7.25, 1.85), single("W", WW[0], [74.6, 77.8, 81.2, 90.4], 3.7, 2.1), pairs("W", 533.3, [86.35], 7.3, 1.6, 1.7), pairs("W", 533.3, [86.35], 3.7, 2, 1.7), single("W", EW[0], [79.6], 7.25, 1.7, 0.8),
  { slabs: [...downpipe("S", S, 545.3, 9.2, "white"), ...downpipe("E", WW[1], 72.6, 9.2, "white"), ...downpipe("W", WW[0], 72.7, 9.2, "white"), ...downpipe("E", EW[1], 85.4, 9.2, "white"), ...downpipe("N", N, 545.2, 9.2, "white"), ...downpipe("N", N, 550.3, 9.2, "white")] },
];

const HOOD = { u: 86.35, y: 11.25, r: 1.05 } as const;
const roofTop: Partial<Massing> = {
  slabs: [
    slab([85.2, 85.34], [542.8, 553], 11.3, 0.3, "white"), ...[542.7, 552.95].map((w) => slab([85.32, 87.38], [w, w + 0.06], 10.6, 0.68, "slate")),
    slab([89.25, 90.05], [550.7, 551.3], 9.6, 2.5, "white"), slab([89.1, 90.2], [550.6, 551.4], 12.1, 0.14, "white"), unit(87.85, 547.85, 10, 0.95, 1.4, 1.75, "patio"), unit(87.85, 547.85, 11.75, 0.75, 1.2, 0.05, "deck"),
    unit(83.25, 553.2, 11.6, 0.6, 0.6, 0.55, "white"), unit(81.2, 559.5, 10, 0.6, 0.45, 0.6, "white"),
  ],
  tubes: [
    { from: [HOOD.u, 542.7, HOOD.y], to: [HOOD.u, 553, HOOD.y], radius: HOOD.r, tone: "slate" }, ...Array.from({ length: 12 }, (_, i) => ({ from: [HOOD.u, 543.55 + i * 0.8, HOOD.y] as [number, number, number], to: [HOOD.u, 543.59 + i * 0.8, HOOD.y] as [number, number, number], radius: HOOD.r + 0.025, tone: "medSilver" as const })),
    { from: [80, 544.6, 10], to: [80, 544.6, 11.05], radius: 0.2, tone: "white" }, { from: [80, 544.6, 11.05], to: [80, 544.6, 11.3], radius: 0.3, endRadius: 0.16, tone: "white" }, { from: [87.8, 553.1, 11.4], to: [87.8, 553.1, 12.3], radius: 0.14, tone: "white" },
    ...[85.9, 86.4, 86.9].map((u) => ({ from: [u, 554.4, 12.3] as [number, number, number], to: [u, 554.4, 12.95] as [number, number, number], radius: 0.06, tone: "white" as const })),
  ],
};

const line = (a: [number, number], b: [number, number]): GroundPaint => { const along = a[0] === b[0], t = 0.06; return { tone: "white", layer: 2, points: along ? [[a[0] - t, a[1]], [a[0] + t, a[1]], [a[0] + t, b[1]], [a[0] - t, b[1]]] : [[a[0], a[1] - t], [b[0], b[1] - t], [b[0], b[1] + t], [a[0], a[1] + t]] }; };
const iron = (points: [number, number][], height = 0.95, pitch = 0.14): Fence => ({ points, height, pitch, tone: "iron" });
/** Clipped arborvitae: a slim cone, fullest at a quarter of its height. */
const cone = (u: number, w: number, h: number, r: number): Tube[] => ([[0, 0.7, 0.22, 1], [0.22, 1, 0.6, 0.72], [0.6, 0.72, 1, 0.04]] as const).map(([a, ra, b, rb]) => ({ from: [u, w, YARD + a * h - 0.1], to: [u, w, YARD + b * h], radius: r * ra, endRadius: r * rb, tone: "ivy" }));
const site: Partial<Massing> = {
  pavements: [...Array.from({ length: 6 }, (_, i) => paved([94.8 + i * 3.9, 98.7 + i * 3.9], [533.8, 562.6], "patio")), paved([68.7, 75], [546.4, 549], "commonsWalk"), paved([66.8, 68.7], [529.4, 563], "commonsWalk"), paved([69, 72.2], [534.6, 546.3], "mulch"), paved([69, 75.5], [549.2, 562], "mulch"), paved([93.3, 94.7], [535.3, 547], "mulch"), paved([93.3, 94.7], [548.4, 551.8], "mulch"), paved([93, 94.7], [552.6, 561.5], "mulch"), paved([89.2, 95], [547, 548.3], "commonsWalk"), paved([92.8, 95], [534, 535.2], "commonsWalk")],
  groundPaint: [
    ...[537.4, 539.75, 542.2, 544.65, 547.1, 549.65, 552.3, 554.85, 557.45, 560.05].map((w) => line([95.9, w], [100.6, w])), line([100.65, 533.9], [100.65, 537.4]), ...Array.from({ length: 6 }, (_, i): GroundPaint => ({ tone: "white", layer: 2, points: [[95.9 + i * 0.8, 535.4], [96.05 + i * 0.8, 535.4], [96.05 + i * 0.8 + 0.9, 537.3], [95.9 + i * 0.8 + 0.9, 537.3]] })),
    ...[103.2, 105.8, 108.4].map((u) => line([u, 533.9], [u, 537.4])), { tone: "signBlue", layer: 2, points: [[99.2, 538], [99.2, 539.1], [100.5, 539.1], [100.5, 538]] }, { tone: "white", layer: 3, points: [[99.45, 538.35], [99.45, 538.8], [100.2, 538.7], [100.2, 538.5]] },
  ],
  slabs: [
    ...[538.6, 541, 543.4, 545.9, 548.4, 551, 553.6, 556.1, 558.7].map((w): Slab => ({ u: [95.6, 95.8], w: [w - 0.85, w + 0.85], onGround: true, h: 0.14, tone: "commonsWalk" })), ...[102, 104.6].map((u): Slab => ({ u: [u - 0.85, u + 0.85], w: [533.9, 534.1], onGround: true, h: 0.14, tone: "commonsWalk" })),
    // Ivy at the foot of the walls
    ...[[535.3, 538.2], [542.1, 545.4]].map((w) => outBox("S", S, w as Span, [0, 0.35], YARD - 0.4, 0.95, "ivy")), outBox("S", 75.6, [551.8, 555.2], [0, 0.4], YARD - 0.6, 1.05, "ivy"), outBox("E", WW[1], [72.4, 75], [0, 0.35], YARD - 0.5, 0.75, "ivy"),
    ...[83, 84.4, 85.9, 87.3].flatMap((u) => cooler(u, 561, 1)), ...[81.1, 82.5, 83.9].flatMap((u) => cooler(u, 534.1, 1.7)), slab([69, 69.12], [562.1, 562.22], 0.6, 1.5, "iron"),
  ],
  fences: [iron([[74.5, 532.6], [68.85, 532.4], [68.85, 546.2]]), iron([[68.85, 549.1], [68.85, 562.4]]), iron([[69, 562.6], [92, 562.6]], 1.7, 0.16), iron([[92, 562.9], [118, 562.9]], 1.6, 0.16), iron([[69, 562.6], [69, 565.6]], 1.6, 0.16)],
  tubes: [...cone(71.1, 535.3, 3.3, 0.55), ...cone(71.3, 536.2, 2.7, 0.45), ...cone(71, 544.4, 3.7, 0.58), ...[68.85].flatMap((u) => [532.4, 536.9, 541.5, 546.2, 549.1, 553.5, 558, 562.4].map((w) => ({ from: [u, w, 0.3] as [number, number, number], to: [u, w, 2.85] as [number, number, number], radius: 0.05, tone: "iron" as const })))],
  plants: [
    { kind: "yellowShrub", u: 69.9, w: 544.9, h: 1.5, r: 1, seed: 4 }, { kind: "evergreen", u: 72.6, w: 533.8, h: 1.1, r: 0.75, seed: 5 },
    ...[538.6, 539.6, 540.6, 541.6].flatMap((w, i) => [{ kind: "liriope" as const, u: 69.6, w, h: 0.4, r: 0.55, seed: 10 + i }, { kind: "liriope" as const, u: 70.3, w: w + 0.4, h: 0.4, r: 0.5, seed: 20 + i }]),
    { kind: "brownMound", u: 70.2, w: 559.6, h: 1.3, r: 1.1, seed: 30 }, { kind: "brownMound", u: 71.6, w: 561, h: 1.5, r: 1.2, seed: 31 }, { kind: "evergreen", u: 70, w: 557.4, h: 0.9, r: 0.8, seed: 32 },
    ...[536, 538, 540, 542, 544, 546].map((w, i) => ({ kind: "evergreen" as const, u: 94, w, h: 0.7, r: 0.6, seed: 40 + i })), ...[553.5, 556, 558.5].map((w, i) => ({ kind: "juniper" as const, u: 93.9, w, h: 0.9, r: 0.8, seed: 50 + i })),
  ],
};

const house: Massing = fitted(6.5,
  { volumes: [
    body(WU, WW, EAVE, CREAM, { floors: 2 }), body(EU, EW, EAVE, CREAM, { floors: 2 }), body(LU, [WW[1] - 0.1, EW[0] + 0.1], EAVE, CREAM, { floors: 2 }), body([84.6, 88.2], [533.3, WW[0] + 0.1], EAVE, CREAM, { floors: 2 }),
    tiled(gableRoof([80.3, 89.4], [541.6, 554], EAVE, 2.55, "w", "terracotta", { gableTrim: undefined })),
  ], slabs: [slab([79.8, 89.9], [546, 549.4], EAVE - 0.4, 0.43, "white")] },
  roofOver(WU, WW, 2.95), roofOver(EU, EW, 3.2, 0.75, 0.2), roofOver([84.6, 88.2], [533.3, 538.6], 1.35, 0.75),
  tileDormer("S", 73.1, WC), tileDormer("N", 91.3, WC), tileDormer("S", 79.4, EC), tileDormer("N", 91.3, EC),
  { slabs: [...foot(WU, WW, 1.2, CREAM), ...foot(EU, EW, 1.2, CREAM)] }, ...front, ...porch, ...sides, roofTop, site,
);

export const UNIVERSAL_MUSIC: Record<string, Override> = {
  "way/450607590": { family: "F7", recipe: "universal-music-house", levels: 2, floorHeight: 3.5, wall: CREAM, roof: "hip", parts: [], confidence: "medium", needsPhoto: false, massing: house },
};
