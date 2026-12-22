import type { CoveredPassage, FeatureWindow, Massing, Pavement, PavementTone, Ramp, Slab, Volume } from "./buildingSpecs";
import { gridPoint } from "./grid";

// Floor 3 at 1600 px wide. West End is at the top. The building's street
// corners and south return register the sheet to OSM relation/19167610.
const grid = 60.7;
const metersPerPixel = 0.092;
const u = (x: number) => -293 + (x - 238) * metersPerPixel;
const w = (y: number) => -108.9 + (y - 42) * metersPerPixel;
type Span = [number, number];
const bounds = (x: Span, y: Span) => ({ u: [u(x[0]), u(x[1])] as Span, w: [w(y[0]), w(y[1])] as Span });
const bands = [4.2, 8.2, 12.1, 15.95];
const streetSills = [1.05, 4.48, 8.48, 12.38, 16.23];
const courtSills = streetSills.slice(2);
const patioGrade = 5.36;
const westGrade = 5.25;
const eastGrade = 6.24;
const westOuter = 264;
const westInner = 408;
const westAxis = 673;
const eastInner = 718;
const eastOuter = 902;
const eastAxis = 615;

const gable = (x: Span, y: Span, eave: number, ridge: number, ridgeAlong: "u" | "w", dormers?: number): Volume =>
  ({ ...bounds(x, y), eave, ridge, ridgeAlong, dormers, roof: "gable", smoothRoof: true, bands: bands.filter((b) => b < eave) });

const flat = (x: Span, y: Span, eave: number, detail: Partial<Volume> = {}): Volume =>
  ({ ...bounds(x, y), eave, roof: "flat", roofColor: "membrane", bands: bands.filter((b) => b < eave), ...detail });

const panel = (axis: "u" | "w", flip: boolean, face: number, station: number, y: number, width: number,
  height: number, profile: FeatureWindow["profile"] = "sash", columns = 1, arch?: number, depth?: number): FeatureWindow => ({
  u: u(axis === "u" ? face : station), w: w(axis === "w" ? face : station), axis, flip, y, width, height, profile, columns, arch, depth,
  lancets: profile === "tracery" && !!arch && columns > 1,
});

const sashes = (axis: "u" | "w", flip: boolean, face: number, stations: number[], sills: number[] = streetSills,
  pairs: number[] = []): FeatureWindow[] => stations.flatMap((station) =>
  sills.map((y) => panel(axis, flip, face, station, y, pairs.includes(station) ? 2.15 : 1.08,
    y < 4.4 ? 1.76 : 2.15, "sash", pairs.includes(station) ? 2 : 1)));

const paved = (points: Span[], tone: PavementTone = "patio", y?: number): Pavement =>
  ({ points: points.map(([x, station]) => [u(x), w(station)]), tone, y });

const deck = (x: Span, y: Span, grade: number): Slab =>
  ({ ...bounds(x, y), y0: grade - 0.18, h: 0.18, tone: "patio", facadeGrade: true });

const ramp = (x: Span, y: Span, endGrades: Span, axis: "u" | "w" = "u", rails = false): Ramp =>
  ({ ...bounds(x, y), y: endGrades, axis, rails, tone: "patio", foundation: true });

const westVault: CoveredPassage = {
  ...bounds([westOuter, westInner], [636, 710]),
  floor: [westGrade, patioGrade], top: 10.68, foundation: true,
  mouth: { width: 3.92, spring: 2.76, height: 4.27 },
  vault: { width: 4.83, spring: 3.02, height: 4.78 },
  bands: [7.05], lanterns: [0.2, 0.5, 0.8], recesses: [{ u: u(337), side: -1, depth: 0.62, width: 2.15, height: 2.75, rise: 0.48 }],
};

const eastVault: CoveredPassage = {
  ...bounds([eastInner, eastOuter], [581, 649]),
  floor: [patioGrade, eastGrade], top: 11.58, foundation: true,
  mouth: { width: 4.05, spring: 3.04, height: 4.54 },
  vault: { width: 4.7, spring: 3.02, height: 4.78 },
  bands: [7.72], lanterns: [0.2, 0.5, 0.8], recesses: [],
};

// The lawn passages meet stairs on the 24th Avenue side and a grade change on the Admissions side.
const lawnWest: CoveredPassage = {
  ...bounds([252, 388], [343, 389]),
  floor: [3.82, 3.24], top: 7.88, foundation: true,
  mouth: { width: 2.62, spring: 2.16, height: 3.32 },
  vault: { width: 3.12, spring: 2.42, height: 3.62 },
  bands: [], recesses: [],
};
const lawnEast: CoveredPassage = {
  ...bounds([755, 881], [315, 358]),
  floor: [2.85, 3.43], top: 7.66, foundation: true,
  mouth: { width: 2.62, spring: 2.18, height: 3.24 },
  vault: { width: 3.02, spring: 2.42, height: 3.54 },
  bands: [], recesses: [],
};

const framedStack = (axis: "u" | "w", flip: boolean, face: number, station: number, rows: Span[],
  width: number, profile: FeatureWindow["profile"], columns: number, depth?: number): FeatureWindow[] =>
  rows.map(([y, height], i) => panel(axis, flip, face, station, y, width, height, profile, columns,
    i === rows.length - 1 && profile === "tracery" ? 0.7 : undefined, depth));

function pier(face: number, station: number, flip: boolean, bottom: number, top: number): Slab[] {
  const sign = flip ? -1 : 1;
  const block = (projection: number, width: number, y0: number, h: number, tone: Slab["tone"]): Slab => {
    const edge = face + sign * projection;
    return { ...bounds([Math.min(face, edge), Math.max(face, edge)], [station - width, station + width]), y0, h, tone };
  };
  const shoulder = (bottom + top) / 2;
  return [
    block(8.3, 6.4, bottom, 0.48, "stone"),
    { ...block(6.6, 5.4, bottom + 0.48, shoulder - bottom - 0.48, "brick"), foundation: true },
    ...Array.from({ length: 10 }, (_, i) => block(6.9, i % 2 ? 3.4 : 5.55, bottom + 0.49 + i * 0.35, 0.17, "stone")),
    block(7.4, 5.8, shoulder, 0.22, "stone"),
    block(4.5, 4.0, shoulder + 0.22, top - shoulder - 0.22, "brick"),
    block(5.3, 4.7, top, 0.28, "stone"),
  ];
}

const clipped = (x: Span, y: Span, eave: number, ridge: number, along: "u" | "w", ridgeFlat: number,
  dormers?: number): Volume => ({ ...gable(x, y, eave, ridge, along, dormers), ridgeFlat });

const atticDormer = (station: number): Volume =>
  ({ ...flat([station - 16, station + 16], [88, 137], 21.9), y0: 19.54, roofColor: "slate", bands: [] });

const planterSoil = patioGrade + 0.15;

// The paved greenway widens opposite the main portals and tapers into the campus path.
const promenadeEnd = 1050;
const promenadeEdges = [
  [-78, 131, 211], [-41, 132, 213], [36, 134, 214], [265, 138, 220],
  [430, 141, 221], [568, 138, 222], [647, 130, 235], [710, 135, 233],
  [830, 144, 231], [925, 150, 221], [985, 153, 209], [promenadeEnd, 156, 194],
] as const;
export const CARMICHAEL_PROMENADE_END = gridPoint(grid, u(175), w(promenadeEnd - 3));
export const CARMICHAEL_PROMENADE_SIDEWALK = gridPoint(grid, u(132), w(-62));
const promenadeBorder = 10;
const promenadeWest: Span[] = promenadeEdges.map(([y, x]) => [x, y]);
const promenadeEast: Span[] = promenadeEdges.map(([y, , x]) => [x, y]);
const promenadeInnerWest: Span[] = promenadeWest.map(([x, y]) => [x + promenadeBorder, y]);
const promenadeInnerEast: Span[] = promenadeEast.map(([x, y]) => [x - promenadeBorder, y]);

// The pairs of brick posts and iron panels frame the West End sidewalk opening.
const gateStation = 24;
const gateposts = [[111, 2.4, 1.29], [131, 2.4, 1.87], [212, 2.03, 1.87], [234, 0.94, 1.55]] as const;
const gateStone = 0.19;
const gateSlab = (x: number, half: number, y0: number, h: number, tone: Slab["tone"]): Slab =>
  ({ ...bounds([x - half, x + half], [gateStation - half, gateStation + half]), y0, h, tone });

function gateFence(left: number, right: number, y0: number, top: number): Slab[] {
  const stations = [gateStation - 0.42, gateStation + 0.42] satisfies Span;
  return [
    ...[top - 0.07, y0 + 0.25].map((y): Slab => ({ ...bounds([left, right], stations), y0: y, h: 0.065, tone: "iron" })),
    ...Array.from({ length: 9 }, (_, i): Slab => {
      const x = left + (i + 1) * (right - left) / 10;
      return { ...bounds([x - 0.32, x + 0.32], stations), y0, h: top - y0 + 0.11, tone: "iron" };
    }),
  ];
}

export const CARMICHAEL_SHRUBS = [
  ...[424, 452, 474, 516, 543, 568, 591, 620, 648, 669, 697, 719].map((x): Span => [x, 551]),
  ...[430, 454, 478, 508, 531, 557, 587, 612, 637, 661, 687, 720].map((x): Span => [x, 721]),
].map(([x, y]) => ({ u: u(x), w: w(y), y: planterSoil }));

export const CARMICHAEL: Massing = {
  grid, baseH: 0.64, baseTone: "stone", closedEaves: true,
  volumes: [
    // Street-facing spine, projecting gables, and the lower Admissions pavilion.
    gable([237, 351], [56, 209], 18.35, 4.4, "w"),
    { ...gable([322, 431], [39, 209], 20.2, 5.85, "w"), quoins: true, brickDiaper: true },
    clipped([430, 791], [80, 208], 19.55, 4.75, "u", 2.4),
    ...[470, 518, 637, 701].map(atticDormer),
    { ...gable([788, 883], [51, 206], 20.15, 5.2, "w"), quoins: true, brickDiaper: true },
    gable([878, 998], [110, 234], 15.15, 5, "u"),
    { ...gable([888, 998], [162, 234], 15.17, 5.05, "w"), quoins: true },
    flat([880, 979], [61, 111], 4.48),
    flat([879, 980], [60, 111], 8.14, { y0: 7.88, bands: [7.90] }),
    { ...gable([548, 595], [67, 123], 20.3, 3.25, "w"), y0: 15.9 },
    flat([548, 595], [67, 85], 15.9, { y0: 4.05, bands: [4.28, 8.26, 12.18, 15.73] }),
    flat([359, 382], [124, 151], 26.8, { y0: 23.2, bands: [25.7, 26.5] }),
    flat([807, 827], [121, 143], 26.15, { y0: 23.3, bands: [25.25, 25.9] }),

    // 24th Avenue: the two covered routes interrupt the bottom of the spine.
    { ...clipped([252, 388], [146, 477], 19.32, 4.85, "w", 2.25, 5), y0: lawnWest.top },
    flat([252, 388], [146, 343], lawnWest.top),
    flat([252, 388], [389, 514], lawnWest.top),
    flat([249, 350], [411, 510], 23.9, { chamfer: 0.84, parapet: true }),
    clipped([278, 407], [497, 636], 19.45, 4.5, "w", 2.15, 2),
    clipped([278, 407], [710, 896], 19, 4.8, "w", 2.15),
    { ...gable([westOuter, westInner], [636, 710], 20.05, 5.5, "u"), y0: westVault.top },
    flat([407, 427], [645, 707], 15.65, { y0: westVault.top, chamfer: 0.68 }),

    // Admissions side: the paved court has a gable at the outer mouth and a stone-capped inner bay.
    { ...clipped([755, 881], [206, 581], 18, 4.72, "w", 2.7, 6), y0: lawnEast.top },
    flat([755, 881], [206, 315], lawnEast.top),
    flat([755, 881], [358, 581], lawnEast.top),
    clipped([736, 866], [649, 866], 18.55, 4.55, "w", 2.5, 4),
    { ...gable([753, eastOuter], [581, 649], 19.35, 4.35, "u"), y0: eastVault.top },
    flat([eastInner, 758], [577, 654], 22.53, { y0: eastVault.top, chamfer: 0.78, bands: [12.2, 15.95, 21.42, 22.32] }),
    flat([878, 899], [412, 482], 16.05),
    flat([845, 876], [810, 881], 16.1),

    // Dividing hall, stepped south gallery and the plaza elevation.
    clipped([387, 756], [422, 548], 16.65, 4.2, "u", 2.65),
    ...[445, 515, 587, 661].map((x) => ({ ...gable([x - 24, x + 24], [520, 549], 15.7, 3.2, "w"), y0: 12.8 })),
    { ...flat([407, 737], [726, 778], 10.72), bands: [10.48] },
    gable([279, 408], [773, 914], 17.6, 5.15, "w", 1),
    { ...flat([288, 400], [876, 926], 14.9), chamfer: 1.2 },
    clipped([405, 735], [775, 902], 17.55, 4.68, "u", 2.3, 4),
    { ...gable([608, 671], [846, 911], 18.2, 3.9, "w"), y0: 13 },
    flat([610, 667], [884, 914], 14.75, { y0: 6.4, chamfer: 0.68 }),
    gable([735, 861], [810, 929], 18.55, 5, "w"),
    { ...gable([756, 861], [872, 929], 18.72, 5.18, "w"), quoins: true, brickDiaper: true },
    flat([746, 787], [894, 918], 22.4, { chamfer: 0.72, parapet: true, bands: [11.9, 16.2, 21.65] }),
    flat([810, 832], [863, 886], 25.75, { y0: 22.5, bands: [24.9, 25.45] }),
  ],
  arcade: { ...bounds([880, 979], [61, 70]), y: 4.48, top: 7.89, bays: 4 },
  passages: [westVault, eastVault, lawnWest, lawnEast],
  doors: [
    { u: u(493), w: w(548), y: patioGrade, axis: "w", width: 1.96, height: 3.1, arch: 0.62, pointed: true, glazed: true },
  ],
  featureWindows: [
    // West End rows break around the two gables, the inset panels, and the central oriel.
    ...sashes("w", true, 56, [253, 280, 307], [1.05, 4.48, 8.48, 12.38]),
    ...sashes("w", true, 80, [452, 480, 511, 536, 611, 640, 670, 702, 737, 765], streetSills, [452, 511, 640, 702, 765]),
    ...[{
      face: 39, station: 376, sides: [343, 407],
    }, {
      face: 51, station: 837, sides: [809, 866],
    }].flatMap(({ face, station, sides }) => [
      ...sashes("w", true, face, sides, [4.48, 8.48, 12.38]),
      ...framedStack("w", true, face, station, [[1.0, 1.8], [4.42, 2.25], [8.45, 2.45], [12.36, 2.6], [16.25, 2.58]], 2.5, "sash", 2, 0.18),
    ]),
    ...framedStack("w", true, 67, 572, [[4.55, 2.35], [8.52, 2.35], [12.42, 2.35]], 3.28, "oriel", 3, 0.71),
    panel("w", true, 67, 572, 16.25, 2.65, 2.45, "tracery", 3, 0.61),
    ...sashes("w", true, 110, [902, 925, 951, 975], [1.8, 8.45, 12.12]),
    ...sashes("w", true, 110, [895, 916, 944, 967], [4.7]),
    ...[470, 518, 637, 701].map((x) => panel("w", true, 88, x, 20.02, 1.9, 1.52, "sash", 2)),

    // Side elevations and the two distinct portal towers.
    ...sashes("u", true, 252, [171, 202, 239, 276, 311], streetSills, [202, 276]),
    ...sashes("u", true, 249, [399, 428, 455, 488], [4.85, 8.48, 12.38, 16.23], [455]),
    ...sashes("u", true, 278, [531, 566, 600, 742, 779, 812, 848, 883], [6.25, 9.25, 12.72, 16.23], [566, 812]),
    ...framedStack("u", true, westOuter, westAxis, [[10.9, 2.35], [14.15, 2.4]], 3.46, "oriel", 3, 0.67),
    panel("u", true, westOuter, westAxis, 17.25, 3.1, 2.63, "tracery", 3, 0.73),
    ...framedStack("u", false, 427, westAxis, [[11.0, 2.05], [13.45, 2]], 3, "tracery", 3, 0.2),
    ...sashes("u", false, 881, [242, 277, 303], [4.55, 8.48, 12.38, 15.6]),
    ...sashes("u", false, 881, [376, 402, 467, 504, 544, 563], [6.15, 9.1, 12.45, 15.55], [402, 544]),
    ...sashes("u", false, 866, [680, 706, 741, 776, 810, 845], [7.95, 11.05, 14.3], [741, 810]),
    ...framedStack("u", false, eastOuter, eastAxis, [[12.4, 2.2], [16.05, 2.62]], 4.25, "tracery", 3, 0.26),
    ...framedStack("u", true, eastInner, eastAxis, [[13.3, 2.26], [17.25, 3.35]], 3.56, "tracery", 3, 0.26),

    // Lawn court sash courses and the paved court's full-height hall glazing.
    ...sashes("w", false, 208, [451, 478, 509, 542, 574, 609, 643, 678, 710, 745, 773], streetSills, [542, 643]),
    ...sashes("u", false, 388, [231, 261, 291, 326, 403], [1.35, ...streetSills.slice(1)], [291]),
    ...sashes("u", true, 755, [221, 249, 279, 305, 383, 412], streetSills, [249, 383]),
    ...[423, 477, 535, 594, 654, 714].map((x) => panel("w", true, 422, x, 3.25, 2.78, 5.38, "tracery", 3, 1.07)),
    ...[445, 515, 587, 661].flatMap((x) => [
      panel("w", false, 548, x, 6.1, 3.65, 5.44, "tracery", 3, 1.12, 0.17),
      panel("w", false, 549, x, 13.03, 2.3, 2.3, "tracery", 2, 0.68),
    ]),
    ...[430, 455, 482, 508, 535, 562, 590, 617, 644, 672, 701, 724].map((x) =>
      panel("w", true, 726, x, 5.78, 1.56, 3.75, "tracery", 1, 0.79)),
    ...sashes("u", false, 407, [563, 603, 739, 765], courtSills),
    ...sashes("u", true, 736, [675, 709, 752, 771], courtSills),
    ...sashes("w", true, 775, [427, 465, 500, 535, 568, 605, 642, 678, 710], [11.1, 14.8]),

    // Plaza gables and the small oriel facing the curved drive.
    ...sashes("w", false, 902, [423, 451, 480, 508, 537, 568, 592, 683, 710], [8.42, 11.62, 15.04], [451, 568]),
    ...framedStack("w", false, 914, 638, [[7.95, 2.1], [11.65, 2.18]], 3.1, "oriel", 3, 0.37),
    panel("w", false, 911, 638, 15.1, 2.1, 2.15, "tracery", 2, 0.58),
    ...sashes("w", false, 926, [306, 343, 379], [7.85, 11.45], [343]),
    ...sashes("w", false, 929, [772, 807, 836], [8.7, 12.15], [807]),
    panel("w", false, 929, 805, 15.82, 3.48, 2.65, "tracery", 3, 0.65),
  ],
  ramps: [
    // Keep the handrails out of the through route on 24th Avenue.
    ramp([170, 216], [655, 691], [4.96, 5.23]),
    ramp([216, 235], [655, 691], [5.23, 5.34], "u", true),
    ramp([235, westOuter], [655, 691], [5.34, westGrade], "u", true),
    ramp([eastOuter, 970], [588, 642], [eastGrade, 6.95]),
    ramp([159, 252], [351, 381], [3.87, lawnWest.floor[0]]),
    ramp([881, 954], [319, 353], [lawnEast.floor[1], 4.53]),
  ],
  stairs: [
    { u: u(388), w: w(366), width: 2.75, y0: 0.12, rise: 3.12, tread: 0.31, light: true, rails: true },
    { u: u(755), w: w(336.5), width: 2.75, flip: true, y0: 0.65, rise: 2.2, tread: 0.32, light: true, rails: true },
  ],
  pavements: [
    paved([...promenadeInnerWest, ...[...promenadeInnerEast].reverse()], "promenade"),
    paved([...promenadeWest, ...[...promenadeInnerWest].reverse()], "promenadeBorder"),
    paved([...promenadeInnerEast, ...[...promenadeEast].reverse()], "promenadeBorder"),
    paved([[westInner, 639], [427, 639], [427, 560], [eastInner, 560], [eastInner, 715],
      [432, 715], [432, 699], [westInner, 699]], "flagstone", patioGrade),
    paved([[333, 925], [366, 924], [387, 998], [650, 1033], [671, 1058], [387, 1022], [354, 991]], "patio"),
    paved([[216, -67], [973, -91], [1000, -62], [215, -42]], "paving"),
    paved([[890, 303], [958, 303], [987, 976], [961, 981], [929, 652], [900, 653], [903, 592], [941, 589]], "paving"),
    paved([[406, 207], [437, 207], [439, 231], [491, 243], [544, 279], [594, 315], [675, 315], [751, 321],
      [751, 346], [681, 346], [602, 351], [545, 327], [494, 293], [463, 267], [418, 252], [405, 244]]),
    paved([[413, 352], [431, 354], [429, 372], [501, 381], [612, 372], [694, 348], [728, 341],
      [736, 360], [708, 365], [615, 391], [499, 401], [417, 389]]),
  ],
  slabs: [
    deck([westInner, eastInner], [548, 726], patioGrade),
    deck([eastInner, 738], [548, 581], patioGrade),
    deck([eastInner, 738], [649, 726], patioGrade),
    ...gateposts.flatMap(([x, grade, height]) => [
      gateSlab(x, 5.55, grade - 0.8, 0.8 + gateStone, "stone"),
      gateSlab(x, 4.3, grade + gateStone, height - 2 * gateStone, "brick"),
      gateSlab(x, 5.05, grade + height - gateStone, gateStone, "stone"),
    ]),
    ...gateFence(115, 127, 2.51, 3.54),
    ...gateFence(216, 230, 1.86, 2.94),
    ...([157, 189].map((x): Slab => ({ ...bounds([x - 0.73, x + 0.73], [35, 36.5]), y0: 2.44, h: 0.76, tone: "iron" }))),
    { ...bounds([413, 479], [548, 555]), y0: patioGrade, h: planterSoil - patioGrade, tone: "deck" },
    { ...bounds([508, 733], [548, 555]), y0: patioGrade, h: planterSoil - patioGrade, tone: "deck" },
    { ...bounds([415, 733], [716, 726]), y0: patioGrade, h: planterSoil - patioGrade, tone: "deck" },
    { ...bounds([880, 979], [59, 63]), y0: 4.48, h: 0.22, tone: "stone" },
    { ...bounds([881, 979], [62, 64]), y0: 5.34, h: 0.065, tone: "iron" },
    ...Array.from({ length: 49 }, (_, i): Slab => ({
      ...bounds([881 + 2 * i, 881.5 + 2 * i], [62.5, 63.1]), y0: 4.7, h: 0.65, tone: "iron",
    })),
    ...([[725, 1027], [804, 999], [875, 1053]] as Span[]).map(([x, y]): Slab => ({
      ...bounds([x - 15, x + 15], [y - 4, y + 4]), h: 0.48, tone: "stone",
    })),

    // Carved stone and recessed brick panels above the three principal portal mouths.
    { ...bounds([eastInner - 1, eastInner], [595, 634]), y0: 11.83, h: 1.42, tone: "stone" },
    { ...bounds([eastInner - 1, eastInner], [595, 634]), y0: 15.57, h: 1.63, tone: "stone" },
    { ...bounds([eastOuter, eastOuter + 1], [593, 637]), y0: 11.18, h: 1.18, tone: "stone" },
    { ...bounds([eastOuter, eastOuter + 1], [593, 637]), y0: 14.65, h: 1.34, tone: "stone" },
    ...[590, 614, 638].flatMap((at): Slab[] => [
      { ...bounds([eastInner - 2.2, eastInner + 1], [at - 9.9, at + 9.9]), y0: 21.54, h: 0.81, tone: "stone" },
      { ...bounds([eastInner - 2.3, eastInner - 2.2], [at - 7.6, at + 7.6]), y0: 21.71, h: 0.49, tone: "brick" },
    ]),
    ...[602, 614, 626].flatMap((at): Slab[] => [
      { ...bounds([eastInner - 2.1, eastInner], [at - 0.7, at + 0.7]), y0: 15.59, h: 1.58, tone: "stone" },
      { ...bounds([eastInner - 2.1, eastInner], [at - 0.7, at + 0.7]), y0: 11.85, h: 1.37, tone: "stone" },
    ]),
    { ...bounds([westOuter - 1, westOuter], [650, 696]), y0: 10.66, h: 0.26, tone: "stone" },
    ...pier(westOuter, 636, true, westGrade, 14.13),
    ...pier(westOuter, 710, true, westGrade, 14.13),
    ...pier(eastOuter, 581, false, eastGrade, 15.2),
    ...pier(eastOuter, 649, false, eastGrade, 15.2),
    ...pier(eastInner, 581, true, patioGrade, 11.52),
    ...pier(eastInner, 649, true, patioGrade, 11.52),
  ],
  finials: gateposts.map(([x, grade, height]) => ({ u: u(x), w: w(gateStation), y: grade + height, r: 0.19 })),
  patioTables: ([[463, 586], [549, 581], [639, 578], [477, 699], [567, 691], [648, 688]] as Span[]).map(([x, y]) =>
    ({ u: u(x), w: w(y), y: patioGrade, tone: "iron" })),
};
