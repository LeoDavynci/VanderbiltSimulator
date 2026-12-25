import type { FeatureWindow, Fence, FittedBeam, FittedSign, GroundPaint, Massing, Slab, SlabTone, Tube, Volume } from "./buildingSpecs";
import { bankSteps, fitted, gableRoof, inFront, levelRail, outBox, wallBox } from "./houseKit";
import { board, course, downpipe, onFace, onWall, row, slab, unit, type Face, type Span } from "./scarrittKit";

// Wesley Place (way/544597194): shops in a brick base, four garage floors in precast, and four rows of apartments round a roof court.
// u runs north along 21st Avenue, w east along Scarritt Place. Plan from the 2026 aerial, heights from the lidar, openings measured by
// casting Street View (January and February 2025) and Google Earth pixels onto the walls (data/reference/wesley-place/parts.md).
const GRID = 7;
const N = -206.8, S = -245.2, W = 334.6, E = 467.3;
const DEEP = 1.2; // how far the garage openings are cut in
const BRICK = 6.5, DECK = 17, CURB = 17.35, LINTEL = 16.1;
const FLOORS = [2.2, 5.2, 8.1, 10.9, 13.75], EDGE = 0.5; // garage floors, the first only on the east half, and their slab edges
const EAVE = 22.5, RIDGE = 3.35;
const PRECAST: SlabTone = "wesleyPrecast", SLATE: SlabTone = "wesleyAwning", CONCRETE: SlabTone = "patio", FRAMES: SlabTone = "wesleyConcrete", SIDING = "siding_house_white";
const every = (from: number, pitch: number, count: number): number[] => Array.from({ length: count }, (_, i) => from + pitch * i);

const brick = (face: Face, at: number, c: Span, out: Span, y: number, h: number): Slab => outBox(face, at, c, out, y, h, "stone", { facade: "wesley_brick" });

// ---------------------------------------------------------------- Garage walls: a brick and a precast skin with openings cut out of them
interface Hole { c: Span; y: Span }
/** Openings of the garage: c along the wall, piers between, and the floor they start from. */
interface Bay { c: Span; piers?: readonly number[]; from?: number }
const pierced = ([a, b]: Span, [y0, y1]: Span, holes: readonly Hole[], piece: (c: Span, y: number, h: number) => Slab): Slab[] => {
  const cuts = [...new Set([a, b, ...holes.flatMap((h) => h.c)])].filter((c) => c >= a && c <= b).sort((p, q) => p - q);
  return cuts.slice(1).flatMap((d, i): Slab[] => {
    const c = cuts[i]!, open = holes.filter((h) => h.c[0] <= c && h.c[1] >= d).map((h) => h.y).sort((p, q) => p[0] - q[0]), out: Slab[] = [];
    let y = y0;
    for (const [low, high] of [...open, [y1, y1]]) {
      if (Math.min(low!, y1) - y > 0.02) out.push(piece([c, d], y, Math.min(low!, y1) - y));
      y = Math.max(y, high!);
    }
    return out;
  });
};
function garageWall(face: Face, at: number, span: Span, bays: readonly Bay[], cut: readonly Hole[]): { slabs: Slab[]; beams: FittedBeam[] } {
  const foot = (b: Bay): number => b.from ?? FLOORS[1]!, holes = [...cut, ...bays.map((b): Hole => ({ c: b.c, y: [foot(b), LINTEL] }))];
  const inset: Span = face === "N" || face === "S" ? [span[0] + DEEP, span[1] - DEEP] : span; // west and east walls turn the corners
  const levels = bays.flatMap((b) => FLOORS.filter((y) => y >= foot(b)).map((y) => ({ c: b.c, y, edge: y > foot(b) })));
  return {
    slabs: [
      ...pierced(inset, [-0.6, BRICK], holes, (c, y, h) => brick(face, at, c, [-DEEP, 0], y, h)),
      ...pierced(inset, [BRICK, DECK], holes, (c, y, h) => outBox(face, at, c, [-DEEP, 0], y, h, PRECAST)),
      outBox(face, at, inset, [-0.35, 0.03], DECK, CURB - DECK, PRECAST),
      // Joints of the precast panels
      ...[9.65, 12.85, LINTEL + 0.1].flatMap((y) => pierced(inset, [y, y + 0.05], holes, (c, y0, h) => outBox(face, at, c, [0, 0.03], y0, h, "stvAggregate"))),
      ...bays.flatMap((b) => [outBox(face, at, b.c, [-0.4, 0.06], foot(b) - 0.12, 0.14, SLATE), ...(b.piers ?? []).map((p) => outBox(face, at, [p - 0.27, p + 0.27], [-0.45, -0.08], foot(b), LINTEL - foot(b), FRAMES))]),
      ...levels.flatMap(({ c, y, edge }) => [...(edge ? [outBox(face, at, c, [-DEEP, -0.12], y - EDGE, EDGE, FRAMES)] : []), outBox(face, at, c, [-0.95, -0.8], y + 0.82, 0.14, SLATE), outBox(face, at, c, [-0.95, -0.85], y + 0.12, 0.1, SLATE)]),
    ],
    beams: levels.flatMap(({ c: [a, b], y }) => [0.38, 0.55, 0.7].map((d): FittedBeam => ({ from: [...inFront(face, at, -0.87, a), y + d], to: [...inFront(face, at, -0.87, b), y + d], width: 0.03, depth: 0.03, tone: SLATE }))),
  };
}
const LOW = FLOORS[0]!, BIG = [425.45, 430.1, 434.7, 439.35], SHOPS: Span = [-1, 2.5], SLIT: Hole = { c: [-244.7, -243.6], y: [0.6, 16] };
const WHITE_N: Span = [W, 357.8], BRICK_SHOPS: Span[] = [[357.8, 362.05], [362.9, 366.3], [367.2, 370.6], [371.9, 374.9]], DRIVES: Span[] = [[450, 452.8], [453.2, 457.5], [458, 461.9], [463.3, 466.6 - DEEP + 0.7]];
const APT_DOOR: Span = [383.4, 385], DRIVE_IN: Span = [396, 401.3], CVS: Span = [-238.7, -235], WHITE_W: Span = [-221.9, N];
const walls = [
  garageWall("N", N, [W, E], [
    { c: [340.85, 347], piers: [344] }, { c: [353.5, 371.45], piers: [357.9, 362.45, 367.05] }, { c: [377.9, 383.9], piers: [380.9] }, { c: [395.1, 401.9] },
    { c: [408.5, 414.6], piers: [411.6], from: LOW }, { c: [419.3, 441.6], piers: [420.9, ...BIG], from: LOW }, { c: [450, 460.7], piers: [453.1, 457.75] },
  ], [{ c: WHITE_N, y: SHOPS }, ...BRICK_SHOPS.map((c): Hole => ({ c, y: [0.15, 2.5] })), { c: APT_DOOR, y: [-1, 2.55] }, { c: DRIVE_IN, y: [-1, 4.2] }, ...DRIVES.map((c): Hole => ({ c, y: [1.05, 4.2] }))]),
  // The east half of the south wall stands behind trees in every picture: openings mirrored from the north wall (estimate).
  garageWall("S", S, [W, E], [
    { c: [341.4, 347.5], piers: [344.6] }, { c: [354, 372.1], piers: [358.6, 363.1, 367.7] }, { c: [383.2, 389.3], piers: [386.3] }, { c: [396.6, 401.9] },
    { c: [408.7, 414.8], piers: [411.8] }, { c: [419.5, 441.8], piers: BIG }, { c: [450, 460.7], piers: [453.6, 458] },
  ], []),
  garageWall("W", W, [S, N], [{ c: [-217.1, -213.7] }, { c: [-230.4, -221.6], piers: [-226] }, { c: [-238.9, -234.7] }], [SLIT, { c: WHITE_W, y: SHOPS }, { c: CVS, y: [-1, 2.6] }]),
  garageWall("E", E, [S, N], [{ c: [-229.8, -221.4], piers: [-225.5], from: LOW }], [{ ...SLIT, y: [2.4, 16] }]),
];

// ---------------------------------------------------------------- Roof: apartment wings, galleries, the cross block and the stair heads
const ROOF = "wesleyShingle" as const, plain: Partial<Volume> = { solidWall: undefined, facade: SIDING, smoothRoof: true };
const NORTH: Span = [-222.6, -209], SOUTH: Span = [-243.3, -230.2];
const pairs = (first: number, pitch: number, count: number): number[] => every(first, pitch, count).flatMap((w) => [w, w + 3.22]);
interface Wing { u: Span; w: Span; out: Face; court: Face; windows: number[]; caps: number[]; pipes: number[]; gallery: Span; posts: number[] }
const WINGS: Wing[] = [
  { u: NORTH, w: [339.4, 386.6], out: "N", court: "S", windows: pairs(342.55, 9.25, 5), caps: every(344.6, 9.2, 5), pipes: [342.8, 346.2, 354.3, 361.7, 364.7, 373.2, 380.6], gallery: [339.2, 386.5], posts: every(339.4, 4.62, 11) },
  { u: NORTH, w: [402.4, 463.4], out: "N", court: "S", windows: [403.75, ...pairs(409.9, 9.23, 6)], caps: every(412.1, 9.24, 6), pipes: [404.5, 413, 420.3, 431, 438.6, 441.5, 447.4, 450.8, 456.6, 460], gallery: [402, 461.3], posts: [402.2, ...every(407.05, 4.61, 12), 461.1] },
  { u: SOUTH, w: [339.4, 391.4], out: "S", court: "N", windows: [...pairs(342.8, 9.25, 5), 389.3], caps: every(344.6, 9.2, 5), pipes: [342.3, 346, 354.1, 361.5, 364, 372.5, 379.5, 383.1, 388.8], gallery: [339.4, 391.2], posts: [340.1, ...every(344.6, 4.65, 10), 390.8] },
  { u: SOUTH, w: [402.4, 463.4], out: "S", court: "N", windows: [404.7, ...pairs(410.9, 9.28, 6)], caps: every(412.1, 9.24, 6), pipes: [404, 410, 413.3, 419.3, 422.7, 428.5, 431.9, 437.8, 441.2, 447, 450.5, 456.2, 459.6], gallery: [402.4, 463.5], posts: [402.6, ...every(407.7, 4.65, 12), 463.2] },
];
const wall = (g: Wing, face: Face): number => (face === "N" ? g.u[1] : g.u[0]);
const sash2 = (face: Face, at: number, centers: readonly number[], y = 20.55, height = 1.6, width = 1.9): FeatureWindow[] => row(face, at, centers, y, height, width, 2, { trimTone: "stadiumCharcoal", trim: 0.09, transomFraction: 0.5 });
/** Stair head on the south wall, its gable to the street. */
const stairHead = (w: Span): Volume => gableRoof([S, -238.6], w, 19.5, 1.75, "w", ROOF, { y0: DECK, solidWall: "wesleyPrecast", gableTone: "wesleyPrecast", smoothRoof: true, eaveOver: 0.15 });
const TOWER: Span = [386.5, 395.9], GLASS: Span = [386.5, 392];
const volumes: Volume[] = [
  { u: [S + DEEP, N - DEEP], w: [W + DEEP, E - DEEP], y0: -0.5, eave: DECK - 0.3, roof: "flat", solidWall: "wesleyInside", bands: [] },
  ...WINGS.map((g) => gableRoof(g.u, g.w, EAVE, RIDGE, "w", ROOF, { ...plain, y0: DECK, eaveOver: 0.25 })),
  ...WINGS.map((g): Volume => g.out === "N" ? { u: [g.u[1], N + 0.3], w: g.gallery, y0: 19.3, eave: 20.3, slopeU: -0.85, roof: "flat", roofColor: ROOF, solidWall: "white", bands: [] }
    : { u: [S - 0.3, g.u[0]], w: g.gallery, y0: 19.3, eave: 19.45, slopeU: 0.85, roof: "flat", roofColor: ROOF, solidWall: "white", bands: [] }),
  // The tower is precast to the street and siding to the court, under one roof.
  gableRoof([-210.6, N], TOWER, 23.6, 1.8, "u", ROOF, { y0: DECK, solidWall: "wesleyPrecast", gableTone: "wesleyPrecast", smoothRoof: true, eaveOver: 0.2 }),
  gableRoof([-215, -210.6], TOWER, 23.6, 1.8, "u", ROOF, { ...plain, y0: DECK, eaveOver: 0.2 }),
  { u: [-220.2, -215], w: [386.6, 395.9], y0: DECK, eave: 20.3, slopeU: 1.7, roof: "flat", roofColor: ROOF, facade: SIDING, bands: [] },
  stairHead([W, 339.4]), stairHead([391.2, 395.9]), stairHead([463.4, E]),
];
const wings: Slab[] = WINGS.flatMap((g): Slab[] => {
  const eaveCap = 0.95, base = (d: number): number => EAVE + (d * RIDGE) / ((g.u[1] - g.u[0]) / 2), street = g.out === "N" ? N : S;
  return [
    ...g.caps.flatMap((w) => [g.u[0] + eaveCap, g.u[1] - eaveCap].map((u) => unit(u, w, base(eaveCap) - 0.15, 0.36, 0.36, 0.5, "limestone"))),
    ...g.pipes.map((w) => unit(g.out === "N" ? g.u[0] + 5.2 : g.u[1] - 5.2, w, base(5.2) - 0.1, 0.12, 0.12, 0.6, "iron")),
    // Terrace doors under the court windows
    ...g.windows.flatMap((w) => [onFace(g.court, wall(g, g.court), [w - 1, w + 1], DECK, 2.2, 0.05, "garlandPane"), onFace(g.court, wall(g, g.court), [w - 0.05, w + 0.05], DECK, 2.2, 0.1, "white"), onFace(g.court, wall(g, g.court), [w - 1.1, w + 1.1], DECK + 2.2, 0.12, 0.12, "white")]),
    onFace(g.court, wall(g, g.court), g.w, 19.75, 0.16, 0.08, "stadiumTan"),
    // Gallery: dark behind its posts, a boxed beam under the shed roof
    onFace(g.out, wall(g, g.out), [g.gallery[0] + 0.3, g.gallery[1] - 0.3], DECK, 2.35, 0.06, "stadiumCharcoal"),
    ...g.posts.map((w) => outBox(g.out, street, [w - 0.2, w + 0.2], [-0.45, -0.02], DECK, 2.35, PRECAST)), outBox(g.out, street, g.gallery, [-0.5, 0.06], 19.12, 0.3, PRECAST),
  ];
});
const windows: FeatureWindow[] = [
  ...WINGS.flatMap((g) => [...sash2(g.out, wall(g, g.out), g.windows), ...sash2(g.court, wall(g, g.court), g.windows)]),
  ...[NORTH, SOUTH].flatMap(([a, b]) => sash2("W", 339.4, [(a + b) / 2], 20.1, 1.4, 2)), ...sash2("S", -220.2, [388.4], 18.4, 1.2, 1),
];

// ---------------------------------------------------------------- Glass stair bay, doors and shops
/** Glass behind dark bars: posts across, rails up. */
const glazed = (face: Face, at: number, [a, b]: Span, y: number, h: number, posts: readonly number[], rails: readonly number[], tone: SlabTone = "garlandBronze"): Slab[] => [outBox(face, at, [a, b], [-0.06, 0.04], y, h, "garlandPane"),
  ...[a + 0.05, ...posts, b - 0.05].map((c) => outBox(face, at, [c - 0.05, c + 0.05], [0, 0.1], y, h, tone)), ...[0, ...rails, h - 0.1].map((d) => outBox(face, at, [a, b], [0, 0.09], y + d, 0.1, tone))];
const thirds = ([a, b]: Span, n = 3): number[] => Array.from({ length: n - 1 }, (_, i) => a + ((b - a) * (i + 1)) / n);
const shopfront = (face: Face, at: number, c: Span): Slab[] => glazed(face, face === "N" ? at - 0.4 : at + 0.4, c, 0.1, 2.5, thirds(c), [0.75, 2]);
const WHITE_GLASS_N: Span[] = [[340.9, 343.4], [344.2, 347.9], [348.7, 352.5], [353.3, 357.1]], WHITE_GLASS_W: Span[] = [[-213, -209.9], [-216.7, -214], [-221, -217.4]];
const pier = (face: Face, at: number, c: Span): Slab => outBox(face, at, c, [-0.9, 0.02], -0.5, 3.05, "white");
const shops: Slab[] = [
  ...[...WHITE_GLASS_N, ...BRICK_SHOPS].flatMap((c) => shopfront("N", N, c)), ...WHITE_GLASS_W.flatMap((c) => shopfront("W", W, c)),
  // The two shops by the apartment door have their blinds down over white lower panes
  ...BRICK_SHOPS.slice(2).flatMap((c) => [outBox("N", N - 0.4, c, [0, 0.06], 0.2, 0.65, "white"), outBox("N", N - 0.4, c, [0, 0.06], 0.95, 1.55, "stadiumFrosted")]),
  pier("N", N, [W, 340.9]), ...WHITE_GLASS_N.map(([, b], i) => pier("N", N, [b, WHITE_GLASS_N[i + 1]?.[0] ?? 357.8])), pier("W", W, [-209.9, N]), ...WHITE_GLASS_W.map(([a], i) => pier("W", W, [WHITE_GLASS_W[i + 1]?.[1] ?? WHITE_W[0], a])),
  // Blind brick panels between the shops and the drug store door
  ...[-222.2, -226.2, -230.6, -234.6].map((u) => brick("W", W, [u - 0.35, u + 0.35], [0, 0.12], -0.4, 2.95)), ...[0.75, 1.15].map((y) => outBox("W", W, [-234.3, -222.5], [0, 0.02], y, 0.06, SLATE)),
  ...glazed("W", W + 0.6, CVS, 0, 2.6, [-237.6, -236.85, -236.1], [2.05]),
  // Buff band with its slate stripe over the awning
  wallBox("N", N, [W - 0.03, 376.5], [0, 0.04], 3.4, 1.35, "brick_house_salmon"), wallBox("W", W, [-240.3, N + 0.04], [0, 0.04], 3.4, 1.35, "brick_house_salmon"),
  outBox("N", N, [W - 0.08, 376.5], [0, 0.09], 3.95, 0.33, SLATE), outBox("W", W, [-240.3, N + 0.09], [0, 0.09], 3.95, 0.33, SLATE),
];
const AWNING = { out: 1.5, y: [2.45, 3.5] as Span };
const seam = (face: Face, at: number, c: number): FittedBeam => ({ from: [...inFront(face, at, 0.05, c), AWNING.y[1] + 0.05], to: [...inFront(face, at, AWNING.out, c), AWNING.y[0] + 0.05], width: 0.05, depth: 0.05, tone: "stadiumCharcoal" });
const FRAME: SlabTone = "iron";
const bay: Slab[] = [ // glass stair with its spandrels, and the roof on brackets over it
  ...glazed("N", N + 0.15, GLASS, -0.3, 19.5, thirds(GLASS, 4), [], FRAME), ...[2.6, 5.35, 8.2, 11, 13.9, 16.8].flatMap((y) => [outBox("N", N, GLASS, [0, 0.27], y, 0.35, FRAME), outBox("N", N, GLASS, [0, 0.24], y + 1.9, 0.08, FRAME)]),
  ...GLASS.map((w) => outBox("N", N, [w - 0.12, w + 0.12], [0, 0.3], -0.4, 19.8, FRAME)),
];
const entry: Slab[] = [
  // Open stairs behind the slits at the south corners
  ...([["W", W], ["E", E]] as const).flatMap(([face, at]) => [outBox(face, at, SLIT.c, [-DEEP - 0.1, -0.22], 0.6, 15.4, "wesleyInside"), ...every(1.9, 1.45, 10).map((y) => outBox(face, at, SLIT.c, [-0.22, -0.08], y, 0.09, "umbrellaGreen"))]),
  outBox("N", N, APT_DOOR, [-1, -0.9], -0.2, 2.8, "garlandBronze"), outBox("N", N, APT_DOOR, [-DEEP, 0.03], 2.55, 0.12, "garlandBronze"),
  // Arched green canopy in short straight lengths
  ...Array.from({ length: 21 }, (_, i): Slab => { const w = 382.4 + i * 0.24, t = (i - 10) / 10.5; return outBox("N", N, [w - 0.12, w + 0.12], [0, 1.9], 4.4 + 0.95 * (1 - t * t), 0.24, "umbrellaGreen"); }),
  onFace("N", N, [379.7, 381.7], 1.05, 1.2, 0.05, "recPole"), ...[0.7, 1.05, 2.35].map((y) => onFace("N", N, [378.2, 382.6], y, 0.06, 0.03, SLATE)),
  // Drive-in beside the glass stair, and the pay entries at the east end
  outBox("N", N, DRIVE_IN, [-DEEP, 0.04], 4.2, 0.75, FRAMES), outBox("N", N, DRIVE_IN, [0, 0.07], 4.3, 0.3, "umbrellaGreen"), ...DRIVE_IN.map((w, i) => outBox("N", N, i ? [w - 0.35, w] : [w, w + 0.35], [-DEEP, 0.02], -0.4, 4.7, FRAMES)),
  ...DRIVES.flatMap((c) => [outBox("N", N, c, [-DEEP, 0.05], 4.05, 0.22, "garlandBronze"), outBox("N", N, c, [-DEEP, 0], 0.7, 0.45, "paving")]),
  ...DRIVES.slice(1).map(([a, b]) => outBox("N", N, [a + 0.2, b - 0.2], [0.1, 0.25], 3.15, 0.14, "white")),
  ...[462.6, 457.75].flatMap((w) => [outBox("N", N, [w - 0.45, w + 0.45], [0, 2.8], 0.7, 0.5, CONCRETE), unit(N + 2.3, w, 1.1, 0.16, 0.16, 1.25, "recYellow"), unit(N + 1.1, w, 1.2, 0.5, 0.4, 1.2, "recYellow")]),
  unit(N + 0.6, 395.6, -0.4, 0.16, 0.16, 1.5, "recYellow"), unit(N + 0.6, 401.7, -0.4, 0.16, 0.16, 1.5, "recYellow"),
  ...[343.75, 353.2, 362.45, 371.65, 407.3, 416.2, 448.5, 457.75].flatMap((w) => downpipe("N", N, w, 19.2, PRECAST)),
];

// ---------------------------------------------------------------- Roof court and terraces
const COURT: Span = [-229, -223.4], LAWN: SlabTone = "calhounOlive";
const box = (u: Span, w: Span, fill: SlabTone): Slab[] => [
  ...course([u[0] + 0.2, u[1] - 0.2], [w[0] + 0.2, w[1] - 0.2], DECK, 0.5, 0.2, "NSEW", "ribConcrete"), slab([u[0] + 0.2, u[1] - 0.2], [w[0] + 0.2, w[1] - 0.2], DECK, 0.62, fill)];
const PLANTERS: Span[] = [[340.4, 351.8], [360.6, 370.1], [379, 388.6], [423.3, 433], [441.7, 451.3], [460, 465.1]];
const TRELLIS: Span[] = [[353.5, 359.2], [372, 377.5], [416.3, 422], [434.7, 440.5]];
/** Iron pergola on the roof edge: fat posts, a beam, and rafters that reach over the street. */
const pergola = (face: "W" | "E", at: number, [a, b]: Span, posts: number): { slabs: Slab[]; beams: FittedBeam[] } => {
  const spots = every(a + 0.3, (b - a - 0.6) / (posts - 1), posts), n = Math.round((b - a) / 0.62);
  return {
    slabs: [...spots.map((u) => outBox(face, at, [u - 0.28, u + 0.28], [-0.62, -0.06], DECK, 2.75, SLATE)), outBox(face, at, [a, b], [-0.5, -0.2], 19.7, 0.28, SLATE), ...every(a, (b - a) / n, n + 1).map((u) => outBox(face, at, [u - 0.05, u + 0.05], [-1.35, 0.75], 19.98, 0.2, SLATE))],
    beams: spots.slice(1).map((u, i): FittedBeam => ({ from: [...inFront(face, at, -0.35, spots[i]!), 18.35], to: [...inFront(face, at, -0.35, u), 18.35], width: 0.14, depth: 0.14, tone: SLATE })),
  };
};
const pergolas = [pergola("W", W, [-221, -208.6], 4), pergola("W", W, [-238.6, -230.3], 3), pergola("E", E, [-218.2, -207.6], 4), pergola("E", E, [-238.3, -228.5], 4)];
const court: Slab[] = [
  slab([S + 0.1, N - 0.1], [W + 0.1, E - 0.1], DECK - 0.35, 0.33, "stadiumTan"),
  ...PLANTERS.flatMap((w) => box(COURT, w, LAWN)), ...box(COURT, [405.2, 414.4], "umbrellaGreen"), ...box([-220.8, -210.4], [398.5, 402.1], LAWN), ...box([-241.4, -232], [399.2, 402.1], LAWN),
  ...TRELLIS.flatMap(([a, b]): Slab[] => [...[a + 0.2, (a + b) / 2, b - 0.2].flatMap((w) => [-228.4, -224].map((u) => unit(u, w, DECK, 0.16, 0.16, 2.6, "stripDeck"))), ...every(-228.6, 0.62, 8).map((u) => slab([u - 0.05, u + 0.05], [a, b], DECK + 2.6, 0.14, "stripDeck")), ...every(a + 0.1, (b - a - 0.2) / 8, 9).map((w) => slab([-228.7, -224.2], [w - 0.05, w + 0.05], DECK + 2.74, 0.12, "stripDeck")),
    unit(-226.2, (a + b) / 2, DECK, 1, 1.8, 0.72, "stripDeck"), ...[-1.1, 1.1].map((d) => unit(-226.2 + d, (a + b) / 2, DECK, 0.4, 1.6, 0.45, "stadiumCharcoal"))]),
  ...[[0.9, -1.1], [-1, 1], [1.1, 0.9]].map(([du, dw]) => unit(-225.2 + du!, 390.9 + dw!, DECK, 0.75, 1.2, 0.42, "stadiumCharcoal", 35)), unit(-225.1, 390.8, DECK, 0.7, 0.7, 0.4, "white", 35),
  onFace("S", -220.2, [392.6, 395.2], DECK, 2.7, 0.04, "garlandInside"), // way in through the cross block
  ...[-216.9, -238.2].flatMap((u) => [slab([u - 0.1, u + 0.1], [W + 0.4, 339.4], DECK, 1.7, "white"), slab([u - 0.1, u + 0.1], [463.4, E - 0.5], DECK, 1.7, "white")]),
  ...[NORTH, SOUTH].flatMap(([a]) => [3.6, 7.5].map((d) => outBox("E", 463.4, [a + d - 0.08, a + d + 0.08], [0.1, 0.26], DECK, 4.4, "iron"))),
];
const rail = (points: [number, number][]): Fence => ({ ...levelRail(points, CURB, "iron", 1.1), pitch: 0.28 });
const fences: Fence[] = [
  rail([[-238.4, W + 0.15], [N - 0.15, W + 0.15], [N - 0.15, 339.3]]), rail([[N - 0.15, 461.2], [N - 0.15, E - 0.15], [-238.4, E - 0.15]]), rail([[N - 0.15, 396], [N - 0.15, 402]]), rail([[S + 0.15, 396], [S + 0.15, 402.4]]),
  rail([[N - 0.25, 339.4], [N - 0.25, 386.4]]), rail([[N - 0.25, 402.2], [N - 0.25, 461.2]]), rail([[S + 0.25, 339.6], [S + 0.25, 391]]), rail([[S + 0.25, 402.6], [S + 0.25, 463.3]]),
  // Ramp rail by the drug store door, and the rail of the steps on Scarritt Place
  { points: [[-239.8, 332.6], [-244.8, 332.6]], height: 0.95, pitch: 0.7 }, { points: [[-201.2, 377.8], [-201.2, 380.4]], height: 0.9, pitch: 0.7 },
  { points: [[-250.7, 361], [-250.7, 465]], height: 1.8, pitch: 0.3 }, // between the strip behind the garage and the school field
];

// ---------------------------------------------------------------- Signs, sidewalks and yards
const CREAM = "#f0dfca", RED = "#d9795c", BUFF = "#e9a886";
const sign = (face: Face, at: number, c: number, y0: number, width: number, height: number, text: string, bg: string, fg: string, more: Partial<FittedSign> = {}): FittedSign => {
  const [u, w] = inFront(face, at, 0.15, c);
  return { ...onWall(face, at, c), u, w, y0, width, height, text, bg, fg, border: bg, ...more };
};
const signs: FittedSign[] = [
  sign("W", W, -210.2, 14.25, 4.6, 0.95, "WESLEY PLACE", CREAM, "#3b4043", { fontScale: 0.8 }),
  ...(["N", "S"] as const).flatMap((face): FittedSign[] => { const at = face === "N" ? N : S, c = 338.1; return [
    sign(face, at, c, 14.2, 4, 0.8, "WESLEY PLACE", CREAM, "#3b4043", { fontScale: 0.8 }), sign(face, at, c, 11.5, 3.9, 1.9, "NEWLY RENOVATED COURTYARD", "#2b2422", "#e9d9b8", { fontScale: 0.7 }),
    sign(face, at, c, 10.6, 3.9, 0.7, "NOW LEASING", CREAM, "#3b4043", { fontScale: 0.8 }), sign(face, at, c, 7.4, 3.9, 1.5, "WESLEY PLACE", "#2b2422", "#f0e6d0", { subtitle: "Apartments", fontScale: 0.8 })]; }),
  sign("W", W, -209.5, 3.65, 3, 1, "CAVA", BUFF, "#f7f2e8", { fontScale: 1.1 }), sign("N", N, 338, 3.65, 3.4, 1, "CAVA", BUFF, "#f7f2e8", { fontScale: 1.1 }),
  sign("W", W, -236.9, 3.75, 4.4, 0.7, "CVS/pharmacy", BUFF, "#cc1f2c", { fontScale: 1 }), sign("N", N, 360.7, 3.6, 3.6, 1.1, "The Poki", BUFF, "#ffffff", { fontScale: 1 }),
  sign("S", S, 337, 2.9, 3.4, 0.55, "CVS/pharmacy", "#f1ece2", "#cc1f2c", { fontScale: 0.9 }),
  sign("N", N, 464.4, 5.15, 3.2, 1.2, "WESLEY PLACE", RED, "#2d2a2a", { subtitle: "GARAGE  Public parking", fontScale: 0.8 }), sign("N", N, 380.7, 1.15, 1.9, 1, "WESLEY PLACE", "#8f8d88", "#26262a", { subtitle: "Apartments", fontScale: 0.8 }),
  sign("N", N + 0.18, 464.9, 3.12, 2.6, 0.24, "EXIT ONLY", "#f4f1ea", "#b3262b", { fontScale: 0.8 }),
];
const parkingBoard = board(-245.6, 326.4, 0, 0.35, { text: "PARKING", subtitle: "Bring a small fortune", bg: "#23262b", fg: "#f1ece2", width: 1.25, height: 1.35, low: 2.3 });
const leasing = board(-203.6, 391.6, 90, -0.2, { text: "WESLEY PLACE", subtitle: "Garage entrance", bg: "#f1ece2", fg: "#26262a", width: 1.6, height: 0.9, low: 0.5 });
const planter = (u: Span, w: Span, y: number, h = 0.45, fill: SlabTone = "mulch"): Slab[] => [slab(u, w, y - 0.4, h + 0.4, CONCRETE), slab([u[0] + 0.15, u[1] - 0.15], [w[0] + 0.15, w[1] - 0.15], y + h - 0.05, 0.08, fill)];
const BED_U: Span = [-234.2, -218.2], BED_W = 331.4; // the street trees of 21st Avenue stand in it
const street: Slab[] = [
  // Scarritt Place: tree rings, the brick piers, planters and steps before the apartment door
  ...planter([-202.3, -200.9], [373.4, 375.6], -0.35), ...planter([-202.4, -201], [379.8, 385], -0.3, 0.35),
  ...[[-201.6, 376.2], [-200.9, 378.9]].flatMap(([u, w]) => [{ ...unit(u!, w!, -0.7, 0.7, 0.9, 1.5, "stone"), facade: "wesley_brick" }, unit(u!, w!, 0.8, 0.85, 1.05, 0.14, "limestone")]),
  ...bankSteps([-203.4, 380.4], [-203.4, 379.5], [-0.35, 0.05], 1.6, 3, CONCRETE), slab([N - 0.1, -202.6], [373.6, 379.5], -0.6, 0.66, "commonsWalk", { facadeGrade: true }),
  unit(-200.6, 374.3, -0.4, 0.07, 0.07, 2.9, "recPole"), unit(-200.6, 374.3, 1.6, 0.42, 0.05, 0.85, "white"),
  // 21st Avenue: totem, beds, seat walls, cabinet, menu board, bench, hydrant
  unit(-209.6, 331.5, -0.2, 1.1, 0.45, 2.7, SLATE), ...[0.75, 1.1, 1.45, 1.8].map((y) => unit(-209.6, 331.5, y, 0.85, 0.5, 0.18, "white")),
  ...planter([-212.9, -208.6], [330, 332.4], 0, 0.25), unit(-213.5, 331.3, -0.2, 0.6, 1.9, 0.65, "limestone"), ...planter(BED_U, [BED_W, W - 0.05], 0.1, 0.17, LAWN),
  ...[-234.6, -239.3].map((u) => unit(u, 332.5, -0.2, 0.45, 2.6, 0.75, "limestone")), unit(-220.4, 327.3, -0.2, 1.2, 1, 0.6, CONCRETE), unit(-220.4, 327.3, 0.4, 1, 0.75, 1.25, "stadiumCharcoal"),
  unit(-217.2, 331.4, 0.1, 0.65, 0.5, 1.15, "limestone"), unit(-241.6, 333.9, 0.75, 1.7, 0.45, 0.08, "white"), ...[-242.2, -241].map((u) => unit(u, 333.9, 0.1, 0.1, 0.4, 0.65, "white")),
  unit(-247.2, 327.6, 0.2, 0.25, 0.25, 0.75, "cupRed"), unit(-247.2, 327.6, 0.6, 0.45, 0.16, 0.16, "cupRed"),
  // Drug store service door and vent on the south wall, condensers along the strip behind the building
  onFace("S", S, [338.6, 339.7], 0.35, 2.1, 0.05, "stadiumFrosted"), onFace("S", S, [341.3, 342.1], 2.6, 0.9, 0.35, "white"),
  slab([-247, S - 0.2], [357, 359.4], 0.6, 1.7, "stadiumTan"), ...[360.7, 362.1, 363.5, 365, 366.9, 370.9, 372.3, 373.7, 378.4, 380, 382.3, 383.5].flatMap((w, i) => [unit(-246.2, w, 0.7, 0.85, 0.85, 1.15, i % 3 ? "recUnit" : "stadiumTan"), unit(-246.2, w, 1.85, 0.6, 0.6, 0.05, "iron")]),
  // Fenced yard at the east end behind black screening, and its dumpster
  slab([-207, -206.93], [467.6, 472.3], 0.8, 2.6, "iron"), { ...slab([-214.6, -214.53], [464.6, 480], 0.8, 2.6, "iron"), turn: 84 }, ...[467.6, 469.9, 472.3].map((w) => unit(-206.9, w, 0.8, 0.09, 0.09, 2.8, "recPole")),
  unit(-231.4, 469.9, 1.4, 4.4, 1.7, 1.45, "umbrellaGreen"), unit(-231.4, 469.9, 2.85, 4.5, 1.8, 0.08, "iron"),
];
const quad = ([u0, u1]: Span, [w0, w1]: Span): [number, number][] => [[u0, w0], [u1, w0], [u1, w1], [u0, w1]];
const paint = (u: Span, w: Span, tone: SlabTone, layer = 0): GroundPaint => ({ points: quad(u, w), tone, layer, paved: true });
const CURB_N = -199.05; // curb line of Scarritt Place
const groundPaint: GroundPaint[] = [
  paint([N, CURB_N], [W, 401.9], "commonsWalk"), paint([S - 1, N + 6.4], [326.6, BED_W], "commonsWalk"), paint([S - 1, BED_U[0]], [BED_W, W], "commonsWalk"), paint([BED_U[1], N + 6.4], [BED_W, W], "commonsWalk"),
  paint([-219.6, N + 6.4], [325.3, 326.6], "commonsWalk"), // the walk meets the curb north of the cabinet, grass keeps them apart south of it
  { points: quad([-252.4, -250], [361.2, 442]), tone: "mulch", layer: 1 }, paint([-261.4, -255.3], [400.3, 406.4], "limestone"), // bare earth under the back fence, and the pad on the school field
  ...[343.8, 348.3, 352.9, 357.4, 362.5, 366.7, 371.2].map((w) => paint([N, CURB_N], [w - 0.3, w + 0.3], "stvAggregate", 1)), ...[-209.6, -214, -217, -234.6, -239.3].map((u) => paint([u - 0.35, u + 0.35], [326.6, W], "stvAggregate", 1)),
  paint([N, -204.4], [402.2, 449.2], "mulch"), paint([N, CURB_N], [449.6, E], "paving"), paint([-222.5, CURB_N], [E, 472.4], "slate"), paint([N, CURB_N], [395.6, 401.7], "stvAggregate", 1),
];
const evergreen = (u: number, w: number, y: number, h: number, r: number, i: number): NonNullable<Massing["plants"]>[number] => ({ kind: "evergreen", u, w, h, r, seed: i + 1, y });

export const WESLEY_PLACE: Massing = fitted(GRID,
  { volumes, slabs: [...walls.flatMap((f) => f.slabs), ...wings, ...shops, ...bay, ...entry, ...court, ...pergolas.flatMap((p) => p.slabs), ...street, ...parkingBoard.slabs, ...leasing.slabs] },
  { beams: [...walls.flatMap((f) => f.beams), ...pergolas.flatMap((p) => p.beams), ...every(W, 0.55, 78).map((w) => seam("N", N, w)), ...every(-239.4, 0.55, 60).map((u) => seam("W", W, u)),
    ...GLASS.flatMap((w): FittedBeam[] => [{ from: [N, w, 17.9], to: [N + 1.6, w, 19.35], width: 0.09, depth: 0.09, tone: FRAME }]), ...[382.9, 386.8].map((w): FittedBeam => ({ from: [N, w, 3], to: [N + 1.7, w, 4.5], width: 0.12, depth: 0.12, tone: "umbrellaGreen" }))] },
  { ramps: [
    { u: [N, N + AWNING.out], w: [W, 377.5], y: [AWNING.y[1], AWNING.y[0]], tone: SLATE, canopyThickness: 0.1 }, { u: [-239.6, N], w: [W - AWNING.out, W], y: AWNING.y, axis: "w", tone: SLATE, canopyThickness: 0.1 },
    { u: [N, N + 1.8], w: [386.1, 392.4], y: [20.3, 19.35], tone: SLATE, canopyThickness: 0.12 },
  ], spires: [{ u: N, w: W, y: AWNING.y[0], half: AWNING.out, h: AWNING.y[1] - AWNING.y[0], tone: SLATE }] },
  { tubes: [{ from: [N, 391.2, 22], to: [N + 0.06, 391.2, 22], radius: 0.55, tone: "iron", mouth: "iron" }, ...[[W, -1], [E, 1]].map(([w, s]) => ({ from: [-241.9, w!, 20.05] as [number, number, number], to: [-241.9, w! + s! * 0.06, 20.05] as [number, number, number], radius: 0.28, tone: "iron" as const, mouth: "iron" as const })),
    // Round curbs of the street trees
    ...[[-202, 366.4, 0.85], [-202, 362.7, 1.05], [-203.9, 358.6, 0.85]].flatMap(([u, w, radius]): Tube[] => [{ from: [u!, w!, -0.7], to: [u!, w!, -0.17], radius: radius!, tone: CONCRETE }, { from: [u!, w!, -0.7], to: [u!, w!, -0.14], radius: radius! - 0.2, tone: "mulch", mouth: "mulch" }])] },
  { featureWindows: windows, fences, signs: [...signs, ...parkingBoard.signs, ...leasing.signs], groundPaint,
    patioTables: [[-204.6, 336.4], [-204.6, 338.4], [-204.7, 340.6], [-205.5, 364], [-205.5, 365.6]].map(([u, w]) => ({ u: u!, w: w!, y: 0, tone: "iron" as const, cafe: true as const })),
    plants: [...PLANTERS.flatMap(([a, b], p) => every(a + 1.4, (b - a - 2.8) / 2, 3).map((w, i) => evergreen(-226.2 + (i % 2 ? 1.2 : -1), w, DECK + 0.5, 0.9 + 0.25 * i, 0.45, p * 3 + i))), evergreen(-236.6, 400.6, DECK + 0.5, 3, 1.4, 20), evergreen(-233.4, 400.7, DECK + 0.5, 2.2, 1.1, 21),
      ...every(404, 4.4, 11).map((w, i) => evergreen(-205.6, w, -0.2 + Math.max(0, (w - 402) * 0.024), 0.7, 0.5, 30 + i)), ...[374, 375, 381, 382.4, 383.8].map((w, i) => evergreen(-201.6, w, 0.05, 0.4, 0.3, 60 + i))] },
);
