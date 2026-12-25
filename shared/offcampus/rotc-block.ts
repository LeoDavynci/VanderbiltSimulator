import type { FeatureWindow, FittedBeam, GroundPaint, Massing, Override, Slab, SlabTone, Tube, Volume } from "../buildingSpecs";
import { join } from "../commonsHouseKit";
import { bankSteps, body, fitted, gableRoof, houseDoor, inFront, levelRail, outBox, sash, steps, wallBox } from "../houseKit";
import { board, course, downpipe, lot, onFace, onWall, paved, row, slab, unit, type Face, type Span } from "../scarrittKit";
import { veeSign } from "../veeMark";

// Keyed by OSM id. Type imports only from buildingSpecs, a value import would be a cycle.
// The block between 19th Avenue South and Edgehill: ROTC, the child care centre, the small store and the grey house. Plans from the 2026
// aerial, heights from the lidar, windows measured on Street View (January 2025) (data/reference/rotc-block/parts.md).
const GRID = 7.1;
const evergreen = (list: readonly (readonly [number, number, number, number, number?])[]): Pick<Massing, "plants"> => ({ plants: list.map(([u, w, h, r, y], i) => ({ kind: "evergreen", u, w, h, r, seed: i + 1, ...(y === undefined ? {} : { y }) })) });
/** Dark bronze shop glazing. */
const shop = (face: Face, at: number, centers: readonly number[], y: number, height: number, width: number, columns: number, transomFraction: number | number[] = 0.74): FeatureWindow[] =>
  row(face, at, centers, y, height, width, columns, { trimTone: "garlandBronze", trim: 0.09, transomFraction });
/** Fixed glass wall drawn as panes behind bars, for a front that a door stands in: posts across, rails up, glass a little inside. */
const glazed = (face: Face, at: number, [a, b]: Span, y: number, h: number, posts: readonly number[], rails: readonly number[], tone: SlabTone, proud = 0.12): Slab[] => [onFace(face, at, [a, b], y, h, proud - 0.07, "garlandPane"),
  ...[a + 0.05, ...posts, b - 0.05].map((c) => onFace(face, at, [c - 0.05, c + 0.05], y, h, proud, tone)), ...[0, ...rails, h - 0.1].map((d) => onFace(face, at, [a, b], y + d, 0.1, proud - 0.01, tone))];
/** Picnic table with its two benches; the long side runs along w, or along u. */
const picnic = (u: number, w: number, y: number, tone: SlabTone, long: "u" | "w" = "w"): Slab[] => {
  const part = (off: number, h: number, wide: number, length: number, thick = 0.06): Slab => (long === "w" ? unit(u + off, w, y + h, wide, length, thick, tone) : unit(u, w + off, y + h, length, wide, thick, tone));
  const leg = (s: number): Slab => (long === "w" ? unit(u, w + s, y, 1.3, 0.07, 0.42, "iron") : unit(u + s, w, y, 0.07, 1.3, 0.42, "iron"));
  const stem = (s: number): Slab => (long === "w" ? unit(u, w + s, y, 0.09, 0.07, 0.72, "iron") : unit(u + s, w, y, 0.07, 0.09, 0.72, "iron"));
  return [part(0, 0.72, 0.75, 1.8), part(-0.65, 0.43, 0.26, 1.8), part(0.65, 0.43, 0.26, 1.8), leg(-0.6), leg(0.6), stem(-0.6), stem(0.6)];
};
const strip = (points: [number, number][], tone: SlabTone = "recLine"): GroundPaint => ({ tone, layer: 1, points });
const line = ([u0, w0]: [number, number], [u1, w1]: [number, number], tone: SlabTone = "recLine", wide = 0.12): GroundPaint => {
  const l = Math.hypot(u1 - u0, w1 - w0), a = (-(w1 - w0) / l) * wide / 2, b = ((u1 - u0) / l) * wide / 2;
  return strip([[u0 + a, w0 + b], [u1 + a, w1 + b], [u1 - a, w1 - b], [u0 - a, w0 - b]], tone);
};
/** Slanted stall lines: count lines, the first from (u0, w) to (u1, w + lean). */
const stalls = (u0: number, u1: number, w: number, lean: number, pitch: number, count: number): GroundPaint[] => Array.from({ length: count }, (_, i) => line([u0, w + i * pitch], [u1, w + lean + i * pitch]));
const arrow = (u: number, w: number, s: 1 | -1): GroundPaint[] => [line([u, w - s * 0.7], [u, w + s * 0.2], "recLine", 0.18), strip([[u + 0.4, w + s * 0.1], [u, w + s * 0.8], [u - 0.4, w + s * 0.1]])];

// ---------------------------------------------------------------- ROTC (way/792242791)
const ORANGE = "brick_house_orange" as const;
const FRONT = 542.9, SILL = 6.1, WIN = 1.85;
const PANEL: Span = [-382.85, -374.9], ENTRY: Span = [-378.85, -374.9], HEAD = 5.06;
/** Slate tiles of the entry panel, laid proud of dark joints, left out where the doors are. */
const tiles: Slab[] = Array.from({ length: 190 }, (_, k): Slab[] => {
  const i = k % 19, j = Math.floor(k / 19), du = (PANEL[1] - PANEL[0]) / 19, dy = (11.85 - 2.15) / 10, y = 2.15 + j * dy, u0 = PANEL[0] + i * du, u1 = Math.min(u0 + du, y < HEAD - 0.1 && u0 + du > ENTRY[0] ? ENTRY[0] : Infinity);
  return u1 - u0 < 0.05 ? [] : [{ ...onFace("W", FRONT, [u0 + 0.018, u1 - 0.018], y + 0.018, dy - 0.036, 0.09, (i * 7 + j * 5) % 3 ? "rotcTile" : "rotcTileDark"), only: "-w" }];
}).flat();
/** Parked cars: body, cabin and tires, across the stall (turn follows the slant). */
const CARS: SlabTone[] = ["slate", "white", "recPole", "stadiumCharcoal", "cupRed", "medSilver", "courtBlue"];
const cars: Slab[] = ([[-313.7, 548.2, -30], [-314.2, 573.6, -30], [-314.4, 596.6, -30], [-324, 554.6, 30], [-324, 564.2, 30], [-323.8, 581.3, 30], [-323.8, 587.8, 30], [-323.8, 593.4, 30], [-328.4, 577.8, 30], [-328.4, 584, 30], [-328.6, 594, 30], [-338.2, 551.6, -30], [-338, 554.8, -30], [-338, 558.6, -30], [-338, 561.6, -30], [-337.8, 568, -30], [-337.8, 571.4, -30], [-337.8, 581.5, -30], [-337.8, 591.8, -30], [-338, 599.2, -30], [-342.6, 551.2, -30], [-342.8, 558.4, -30], [-342.7, 565.2, -30], [-343.2, 585.7, -30], [-343, 592, -30]] as const).flatMap(([u, w, turn], i): Slab[] => {
  const box = (du: number, dw: number, rise: number, h: number, tone: SlabTone): Slab => ({ u: [u - du / 2, u + du / 2], w: [w - dw / 2, w + dw / 2], onGround: true, h, turn, tone, ...(rise ? { rise } : {}) }), paint = CARS[(i * 5) % 7]!;
  return [box(3.5, 1.7, 0, 0.4, "iron"), box(4.4, 1.8, 0.32, 0.6, paint), box(2.5, 1.6, 0.92, 0.5, "towerGlass"), box(2, 1.5, 1.42, 0.05, paint)];
});
// Walk up from 19th: four short flights and their landings. [foot w, head w, foot height, head height, risers]
const STEP: Span = [-378.85, -374.8], STEP_MID = (STEP[0] + STEP[1]) / 2;
const FLIGHTS = [[528.1, 529, 0, 0.45, 3], [532.6, 533.7, 0.45, 1.05, 4], [537.2, 538.1, 1.05, 1.5, 3], [541, 542.2, 1.5, 2.15, 4]] as const;
const frontSteps: Slab[] = [
  ...FLIGHTS.flatMap(([a, b, low, high, n]) => bankSteps([STEP_MID, a], [STEP_MID, b], [low, high], STEP[1] - STEP[0], n, "commonsWalk")),
  ...([[529, 532.6, 0.45], [533.7, 537.2, 1.05], [538.1, 541, 1.5], [542.2, FRONT, 2.15]] as const).map(([a, b, top]) => slab(STEP, [a, b], -0.4, top + 0.4, "commonsWalk")),
  // Concrete planters down the north side, a low wall down the south side.
  ...([[528.1, 532.5, 1.15], [532.5, 537.2, 1.75], [537.2, 541, 2.3], [541, 544.9, 2.9]] as const).flatMap(([a, b, top]) => [slab([-374.8, -373.4], [a, b], -0.5, top + 0.5, "stvPrecast"), slab([-374.65, -373.55], [a + 0.15, b - 0.15], top, 0.03, "mulch")]),
  ...FLIGHTS.map(([a], i) => slab([-379.2, -378.85], [a, FLIGHTS[i + 1]?.[0] ?? FRONT], -0.4, FLIGHTS[i]![3] + 0.75, "stvPrecast")),
  slab([-381, -379.2], [528.1, 529.9], -0.4, 1.2, "stvPrecast"), slab([-380.85, -379.35], [528.25, 529.75], 0.8, 0.03, "mulch"), slab([-384, -379.2], [541.9, 542.85], 0.4, 1.7, "scarrittStone", { ashlar: true, cap: true }),
];
const railUp = (u: number): Massing["fences"] => FLIGHTS.map(([a, b, low, high]) => ({ points: [[u, a - 0.25], [u, b + 0.25]], y: [low, high], height: 0.95, pitch: 0.7, tone: "white" }));
const tube = (from: Tube["from"], to: Tube["to"], radius: number, tone: SlabTone, more: Partial<Tube> = {}): Tube => ({ from, to, radius, tone, ...more });
/** Big stockless ship's anchor standing on its crown: shank, two broad palms and the shackle. y is its foot. */
const ANCHOR = [-382.3, 535.55] as const, DISC = 1;
const arm = (s: 1 | -1): Tube[] => ([[0.3, 0.45, 0.3], [0.95, 0.5, 0.32], [1.35, 1, 0.42], [1.45, 1.7, 0.46], [1.35, 2.35, 0.34], [1.12, 2.95, 0.07]] as const).flatMap(([d, y, radius], i, path) => {
  const next = path[i + 1];
  return next ? [tube([ANCHOR[0] + s * d, ANCHOR[1], DISC + y], [ANCHOR[0] + s * next[0], ANCHOR[1], DISC + next[1]], radius, "recBench", { endRadius: next[2] })] : [];
});
const bigAnchor: { slabs: Slab[]; tubes: Tube[] } = {
  slabs: [unit(ANCHOR[0], ANCHOR[1], DISC + 0.1, 1.5, 0.8, 0.75, "recBench"), ...[-1.35, 1.35].map((d) => unit(ANCHOR[0] + d, ANCHOR[1], DISC, 1.1, 1, 0.38, "stvPrecast"))],
  tubes: [tube([...ANCHOR, -0.4], [...ANCHOR, DISC], 2.7, "stvPrecast", { mouth: "stvPrecast" }), ...arm(1), ...arm(-1), tube([...ANCHOR, DISC + 0.5], [...ANCHOR, DISC + 4.1], 0.27, "recBench", { endRadius: 0.17 }), tube([ANCHOR[0] - 0.3, ANCHOR[1], DISC + 4.1], [ANCHOR[0] + 0.3, ANCHOR[1], DISC + 4.1], 0.1, "recBench"),
    ...Array.from({ length: 8 }, (_, i): Tube => { const at = (t: number): [number, number, number] => [ANCHOR[0] + 0.28 * Math.sin(t * Math.PI / 4), ANCHOR[1], DISC + 4.42 + 0.34 * Math.cos(t * Math.PI / 4)]; return tube(at(i), at(i + 1), 0.08, "recBench"); })],
};
// Small old anchor leaning on a post in the lawn.
const smallAnchor: Tube[] = [tube([-365.4, 538, 0.35], [-367.1, 538, 1.55], 0.1, "medSilver"), tube([-365.4, 537.5, 0.7], [-365.4, 538.5, 0.7], 0.07, "medSilver"), ...([1, -1] as const).flatMap((d) => [tube([-365.4, 538, 0.35], [-365.75, 538 + d * 0.35, 0.3], 0.1, "medSilver"), tube([-365.75, 538 + d * 0.35, 0.3], [-366.1, 538 + d * 0.42, 0.55], 0.12, "medSilver", { endRadius: 0.03 })]), tube([-367.2, 538, -0.1], [-367.2, 538, 1.85], 0.07, "iron")];

const YARD_S = -407.9, YARD_W = 558.75, YARD_E = 581.2, YARD_TOP = 3.45;
const openings: Span[] = [[560.3, 561.1], [563.1, 563.95], [565.9, 566.8], [568.8, 569.7], [571.9, 572.8], [575.05, 575.95], [578.25, 579.2]];
const yardWall: Slab[] = [
  wallBox("S", YARD_S, [YARD_W, YARD_E], [-0.3, 0], 0.7, 2.15, ORANGE), wallBox("S", YARD_S, [YARD_W, YARD_E], [-0.3, 0], 3.3, 0.08, ORANGE),
  ...openings.concat([[YARD_E, YARD_E]]).map(([to], i) => wallBox("S", YARD_S, [i ? openings[i - 1]![1] : YARD_W, to], [-0.3, 0], 2.85, 0.45, ORANGE)),
  wallBox("W", YARD_W, [YARD_S, -397.4], [-0.3, 0], 0.7, 2.68, ORANGE), wallBox("E", YARD_E, [YARD_S, -393.9], [-0.3, 0], 0.7, 2.68, ORANGE),
  outBox("S", YARD_S, [YARD_W - 0.05, YARD_E + 0.05], [-0.35, 0.05], YARD_TOP - 0.08, 0.08, "stone", { facade: ORANGE }), outBox("W", YARD_W, [YARD_S, -397.4], [-0.35, 0.05], YARD_TOP - 0.08, 0.08, "stone", { facade: ORANGE }), outBox("E", YARD_E, [YARD_S, -393.9], [-0.35, 0.05], YARD_TOP - 0.08, 0.08, "stone", { facade: ORANGE }),
];
const POSTS = [562.7, 564.6, 566.5, 568.5, 570.5, 572.5, 574.7, 576.85];
const yard = join(
  { slabs: [...yardWall, ...POSTS.map((w) => unit(-406.4, w, 1.5, 0.15, 0.15, 3, "stripDeck")),
    ...[-396.6, -398.7, -400.8, -402.9].flatMap((u, i) => [...picnic(u, 560.4, 1.95, i % 2 ? "courtBlue" : "cupRed"), ...picnic(u, 579.5, 2.05, i % 2 ? "cupRed" : "courtBlue")]),
    unit(-395.1, 562.3, 1.9, 1.9, 1.9, 1.9, "stadiumTan"), unit(-395.1, 562.3, 3.8, 2.2, 2.2, 0.16, "slate")] },
  { tubes: [...POSTS.slice(1).map((w, i) => tube([-406.4, POSTS[i]!, 4.35], [-406.4, w, 4.35], 0.018, "white")),
    tube([-405.2, 561.9, 1.55], [-403.2, 560.6, 1.55], 0.75, "slate", { mouth: "iron" }), ...[0, 0.9].flatMap((d) => [tube([-404.6 + d, 561.9, 1.5], [-404.6 + d, 562.2, 2.7], 0.09, "recYellow"), tube([-404.6 + d, 562.2, 2.7], [-404.2 + d, 562.9, 3], 0.09, "recYellow")])] },
  { groundPaint: [{ tone: "hawkTurf", layer: 0, paved: true, points: [[-407.6, 559], [-407.6, 581], [-393.9, 581], [-393.9, 559]] }] },
);

const lotLines: GroundPaint[] = [
  ...stalls(-312.3, -316.9, 550.1, 2.5, 3.17, 16), line([-316.9, 545.6], [-316.9, 550]),
  line([-326.25, 552.5], [-326.25, 602.6]), ...stalls(-331, -321.7, 552.6, 5.8, 3.24, 14),
  line([-340.5, 549.2], [-340.5, 602.4]), ...stalls(-335.9, -345.2, 549.6, 5.8, 3.24, 15),
  ...stalls(-354.3, -350.4, 570.6, 1.6, 3.2, 10), ...stalls(-355.6, -359.4, 571.4, 2.2, 3.2, 9), line([-354.3, 570.2], [-354.3, 600]), line([-355.6, 570.2], [-355.6, 600]),
  ...Array.from({ length: 19 }, (_, i) => line([-354.95, 570.8 + i * 1.52], [-354.95, 571.55 + i * 1.52], "recLine", 1.2)), ...Array.from({ length: 7 }, (_, i) => line([-357, 602.6 + i * 0.75], [-359.2, 602.6 + i * 0.75], "recLine", 0.38)),
  ...stalls(-369.9, -364.8, 565.6, 2.1, 3.13, 12), ...[574.7, 577.8, 580.8, 587, 590.2].map((w): GroundPaint => strip([[-366.6, w - 0.65], [-365.3, w - 0.65], [-365.3, w + 0.65], [-366.6, w + 0.65]], "courtBlue")), ...stalls(-369.8, -365, 581.6, 2.1, 0.75, 5),
  line([-350, 545.5], [-350, 564.6], "recYellow", 0.2), line([-350.2, 564.9], [-370, 564.9], "recYellow", 0.2), line([-370.3, 565], [-370.3, 601.6], "recYellow", 0.2), line([-324.5, 545.4], [-349.9, 545.4], "recYellow", 0.2), line([-324.4, 529.5], [-324.4, 545.4], "recYellow", 0.2), line([-317.7, 529.5], [-317.7, 545.4], "recYellow", 0.2),
  line([-312, 608], [-408, 606.9], "recYellow", 0.2), ...[-350.5, -364.8].map((u) => line([u, 602.8], [u, 608], "recYellow", 0.3)),
  ...arrow(-319.2, 551.2, -1), ...arrow(-319.2, 576.2, -1), ...arrow(-319.2, 600, -1), ...arrow(-333.6, 551.2, 1), ...arrow(-333.6, 576.2, 1), ...arrow(-333.6, 602, 1), ...arrow(-347.6, 553.8, -1), ...arrow(-362, 601.2, -1),
];

const rotcVolumes: Volume[] = [
  { u: [-374.5, -353.8], w: [545, 558.8], eave: 9.7, roof: "flat", roofColor: "wesleyRoof", coping: true, bands: [], floors: 2 },
  { u: [-397.4, -374.4], w: [543.8, 558.7], eave: 9.7, roof: "flat", roofColor: "wesleyRoof", coping: true, bands: [], floors: 2 },
  // Stair tower: the south half is a room, the north half an open pit round the cooling plant.
  { u: [-382.9, -374.4], w: [FRONT, 553.8], eave: 10, roof: "flat", roofColor: "slate", solidWall: "towerConcrete", bands: [] },
  { u: [-382.9, -379], w: [FRONT, 553.8], y0: 9.9, eave: 12.05, roof: "flat", roofColor: "wesleyRoof", solidWall: "towerConcrete", bands: [] },
  { u: [-382.9, -374.4], w: [553.7, 556], eave: 13.1, roof: "flat", roofColor: "wesleyRoof", solidWall: "towerConcrete", coping: true, bands: [] },
  { u: [-393.9, -375.1], w: [558.8, 588.2], eave: 5.5, roof: "flat", bands: [], floors: 1 },
  { u: [-394.6, -374.5], w: [558.8, 588.3], y0: 5.45, eave: 6, roof: "flat", roofColor: "wesleyRoof", solidWall: "stadiumCharcoal", bands: [] },
  { u: [-393.9, -372], w: [588.2, 598.1], eave: 7.7, roof: "flat", roofColor: "wesleyRoof", coping: true, bands: [], floors: 1 },
  // Brown roofed hut over the stairs behind the north wing.
  { u: [-374.8, -371.5], w: [558.9, 561.1], eave: 4.5, roof: "flat", slopeU: 0, slopeW: 0.9, roofColor: "recBrown", bands: [], floors: 1 },
];
const louvre = (face: Face, at: number, c: number, y: number, h: number, wide: number): Slab[] => [onFace(face, at, [c - wide / 2, c + wide / 2], y, h, 0.05, "garlandBronze"), ...Array.from({ length: 6 }, (_, i) => onFace(face, at, [c - wide / 2 + 0.06, c + wide / 2 - 0.06], y + 0.1 + (i * (h - 0.15)) / 6, 0.05, 0.09, "slate"))];
const S_LINK = -393.9, N_END = -353.8;
const rotc: Massing = fitted(GRID,
  { volumes: rotcVolumes },
  { featureWindows: [
    ...shop("W", 545, [-357.85, -361.9, -366, -370.25], SILL, WIN, 0.85, 1), ...shop("W", 543.8, [-385.7, -389.9, -394.1], SILL, WIN, 0.85, 1), ...shop("S", -397.4, [547.25, 550.8, 554.35], SILL, WIN, 0.85, 1),
    ...shop("E", 558.7, [-395.15], 6.3, 1.7, 0.85, 1), ...shop("E", 558.8, [-358.1, -362.6, -366.65], 6.25, 1.8, 0.8, 1), ...shop("E", 558.8, [-355.7], 5.75, 2.2, 1, 2), ...shop("E", 558.8, [-355.7], 2.55, 3.05, 1, 2), ...shop("E", 558.8, [-358.7, -366.95], 3.7, 0.8, 0.8, 1), ...shop("E", 558.8, [-362.8], 3.7, 0.8, 1.9, 2), ...shop("E", 558.8, [-370], 3.2, 4.85, 0.9, 1, 0.5),
    ...[6.7, 7.35, 8, 8.65].flatMap((y) => shop("N", N_END, [551.9], y, 0.5, 0.75, 1)), ...shop("N", N_END, [551.9], 4.5, 0.9, 0.75, 1),
    // Doors, sidelights and transom in the entry panel; the shop fronts of the link.
    ...shop("S", S_LINK, [560.3], 2.9, 2.1, 2.3, 2), ...shop("S", S_LINK, [562.75], 2.9, 2.1, 1.6, 1), ...shop("S", S_LINK, [575.1], 2.9, 2.1, 1.7, 2), ...shop("S", S_LINK, [577.9], 2.9, 2.1, 2.8, 2), ...shop("N", -375.1, [564.3], 3.3, 2.2, 2.85, 3, [0.33, 0.67]),
    ...shop("N", -372, [589.55, 591.95, 594.25, 596.6], 3.65, 0.85, 0.85, 1), ...shop("S", -393.9, [584.6], 2.15, 2.8, 1.3, 1, 0.78),
  ] },
  { slabs: [
    ...tiles, ...glazed("W", FRONT, ENTRY, 2.15, HEAD - 2.15, [-378.2, -377.85, -376.85, -375.85, -375.5], [0.85, 2.15], "zerfossPrecastDeep"), onFace("W", FRONT, PANEL, 2.15, 9.75, 0.02, "stvSage"),
    ...[[-374.9, -374.4], [-383.35, -382.85]].map(([a, b]) => onFace("W", FRONT, [a!, b!], 0.6, 11.7, 0.32, "stvPrecast")), onFace("W", FRONT, [-383.35, -374.4], 11.85, 0.47, 0.32, "stvPrecast"), onFace("W", FRONT, [PANEL[0], ENTRY[0]], 0.6, 1.55, 0.14, "stvPrecast"),
    // Pit parapets, chiller with its fans, hatches, curbs
    slab([-379, -374.4], [FRONT, 543.25], 10, 2.3, "towerConcrete"), slab([-374.75, -374.4], [FRONT, 553.8], 10, 2.3, "towerConcrete"), unit(-376.65, 548.55, 10, 2.3, 5.1, 1.7, "recUnit"),
    ...[-377.2, -376.1].flatMap((u) => Array.from({ length: 5 }, (_, i) => unit(u, 546.55 + i, 11.7, 0.8, 0.8, 0.07, "slate"))), unit(-381, 547, 12.05, 1.2, 1.2, 0.35, "recUnit"), slab([-357.4, -354.9], [553.3, 558.3], 9.7, 0.6, "stvPrecast"), slab([-357.2, -355.1], [553.5, 558.1], 10.3, 0.05, "slate"), slab([-381.1, -376.9], [582.9, 584.5], 6, 0.35, "recUnit"), unit(-391.7, 589.9, 7.7, 0.4, 0.4, 0.6, "recPole"), unit(-366, 549, 9.7, 0.5, 0.5, 0.6, "recPole"), unit(-388, 548.5, 9.7, 0.5, 0.5, 0.6, "recPole"),
    ...[-367, -365.9, -364.9, -358.8, -357.6].flatMap((c) => louvre("E", 558.8, c, 0.5, 1.45, 0.9)), ...[-391.95, -389.7, -388.2].map((c) => onFace("E", 558.7, [c - 0.45, c + 0.45], 6.2, 1.9, 0.05, "garlandPane")),
    onFace("S", S_LINK, [561.5, 561.95], 1.8, 3.6, 0.12, "stvPrecast"), onFace("S", S_LINK, [576, 576.5], 1.8, 3.6, 0.12, "stvPrecast"), ...downpipe("E", 598.1, -374.5, 7.5, "recUnit"), ...downpipe("S", S_LINK, 571.8, 5.4, "garlandBronze"),
    ...frontSteps, ...cars, ...bigAnchor.slabs, unit(-365.6, 538, -0.2, 1, 1.1, 0.35, "stvPrecast"), unit(-363.7, 540.1, -0.2, 0.9, 0.9, 0.4, "stvPrecast"), unit(-397, 590, 1.6, 0.7, 0.7, 0.5, "stvPrecast"),
    // North east side: pad, plant, hedge walk
    slab([-370.2, -350.1], [561, 564.7], -0.3, 0.75, "commonsWalk"), unit(-365.55, 562, 0.45, 2.3, 1.4, 1.5, "stadiumTan"), unit(-365.55, 562, 1.95, 2.1, 1.2, 0.08, "slate"), ...[-363.6, -362.2, -360.9].flatMap((u) => [unit(u, 561.7, 0.45, 1.05, 1.1, 1.05, "stadiumCharcoal"), unit(u, 561.7, 1.5, 0.75, 0.75, 0.05, "slate")]),
    { u: [-397.5, -371.5], w: [598.6, 600.9], onGround: true, h: 0.05, tone: "commonsWalk" },
  ] },
  { tubes: [
    ...bigAnchor.tubes, ...smallAnchor,
    tube([-363.7, 540.1, 0], [-363.7, 540.1, 9.6], 0.09, "white", { endRadius: 0.05 }), tube([-364.9, 540.1, 5.55], [-362.5, 540.1, 5.55], 0.04, "white"), tube([-363.7, 540.1, 9.6], [-363.7, 540.1, 9.75], 0.09, "stadiumGold"),
    tube([-397, 590, 2], [-397, 590, 13.5], 0.08, "iron", { endRadius: 0.05 }),
  ] },
  yard,
  { fences: [...railUp(-374.95)!, levelRail([[-368.7, 558.9], [-368.7, 560.9], [-356.2, 560.9], [-356.2, 558.9]], 0.4)] },
  { doors: [houseDoor("W", FRONT - 0.12, STEP_MID, 2.15, 1.9, 2.15, { visual: false }), houseDoor("S", S_LINK, 564.1, 2.15, 0.95, 2.75, { buttrick: "side" }), houseDoor("S", S_LINK, 573.7, 2.15, 1.05, 2.75, { buttrick: "side" }), houseDoor("E", 558.8, -355.7, 0.4, 0.95, 2.05, { buttrick: "metal" })] },
  { signs: [{ ...onWall("W", FRONT - 0.15, -378.7), y0: 6.75, width: 2.6, height: 1.2, fontScale: 1.7, text: "1114", bg: "transparent", fg: "#e9e6da" }, veeSign({ ...onWall("S", S_LINK - 0.16, 578), y0: 3.25, height: 1.05 })] },
  { walks: [{ points: [[-371.3, 565.5], [-370.9, 588.5]], width: 1.2 }] },
  { groundPaint: [...lot([[-311.9, 545.4], [-311.9, 607.9], [-409, 606.8], [-409, 601.6], [-370.3, 601.6], [-370.3, 565], [-350.2, 565], [-350.2, 545.4], [-324.4, 545.4], [-324.4, 529], [-317.8, 529], [-317.8, 545.4]], []), ...lotLines] },
  evergreen([
    ...[529.2, 531.2].map((w) => [-374.1, w, 1, 0.65, 1.45] as const), ...[533.7, 535.9].map((w) => [-374.1, w, 1, 0.65, 1.65] as const), ...[538.3, 540].map((w) => [-374.1, w, 0.9, 0.65, 2] as const), [-374.1, 542.8, 0.9, 0.6, 2.4], [-380.1, 529, 1, 0.55, 0.8],
    ...Array.from({ length: 10 }, (_, i) => [-372.8, 565.5 + i * 1.6, 1, 0.75] as const), ...[-375, -377.6, -391, -388.4].map((u) => [u, 598.7, 1.5, 0.7] as const), ...[546, 549, 552, 555].map((w) => [-398.3, w, 0.9, 0.7] as const), ...[-386.5, -389, -392].map((u) => [u, 542.9, 0.8, 0.65] as const),
  ]),
);

// ---------------------------------------------------------------- Child care centre (way/837307990), three shallow gables in a row
const CW = 550, CEAVE = 4.4, GABLES = [[-291.6, -282.5], [-299.4, -291.6], [-307.3, -299.4]] as const;
const PATIO = 0.65, bays = [-283.9, -286.5, -289.1, -292.35], PETAL = [-292.1, 587.35] as const;
/** Climbing frame: two roofed decks, a bridge and a slide. */
const climber = (u: number, w: number, y: number, roof: SlabTone, slide: SlabTone): Pick<Massing, "slabs" | "beams" | "tubes" | "spires"> => ({
  slabs: [-1.5, 1.5].flatMap((d) => [unit(u, w + d, y + 1.1, 1.3, 1.3, 0.1, "stadiumTan"), ...[-0.6, 0.6].flatMap((a) => [-0.6, 0.6].map((b) => unit(u + a, w + d + b, y, 0.1, 0.1, 2.7, "courtGreen"))), unit(u + 0.62, w + d, y + 1.2, 0.05, 1.2, 0.6, slide)]).concat(unit(u, w, y + 1.1, 0.9, 1.8, 0.08, "stadiumTan")),
  spires: [-1.5, 1.5].map((d) => ({ u, w: w + d, y: y + 2.7, half: 0.85, h: 0.65, tone: roof })),
  beams: [{ from: [u - 0.6, w - 1.5, y + 1.15], to: [u - 2.6, w - 1.5, y + 0.2], width: 0.6, depth: 0.1, tone: slide }],
  tubes: [-0.4, 0.4].map((a) => tube([u + a, w - 0.8, y + 1.85], [u + a, w + 0.8, y + 1.85], 0.03, "courtGreen")),
});
const petals = Array.from({ length: 5 }, (_, i) => {
  const [cu, cw] = PETAL, a = (i * 72 + 20) * Math.PI / 180, at = (r: number, d: number, y: number): [number, number, number] => [cu + r * Math.cos(a + d), cw + r * Math.sin(a + d), y];
  return [at(0.15, 0, 4.7), at(2.1, 0.5, 4.1), at(3.35, 0, 3.4), at(2.1, -0.5, 4.1)];
});
const swirl: [number, number][] = [...Array.from({ length: 13 }, (_, i): [number, number] => [-294.2 - 1.6 * Math.sin(i / 2), 577 + i * 1.75]), ...Array.from({ length: 13 }, (_, i): [number, number] => [-296.4 - 1.6 * Math.sin((12 - i) / 2), 577 + (12 - i) * 1.75])];
const nameBoard = board(-288.75, 533, 180, -0.4, { text: "VANDERBILT", bg: "#17181a", fg: "#e6d9a8", width: 1, height: 0.27, low: 0.86 });
const bluePanel = { trimTone: "white", trim: 0.1 } as const;
const childcare: Massing = fitted(GRID,
  { volumes: [
    ...GABLES.map(([a, b], i): Volume => ({ ...gableRoof([a, b], [CW, 575.4], CEAVE, 0.65, "w", "wesleyRoof", { y0: undefined, solidWall: undefined, facade: ORANGE, gableTrim: 0.3, eaveOver: 0, rakeTone: "stvPrecast", floors: 1, plainRoof: true, ...(i < 2 ? { gableTone: "white" as const } : {}) }) })),
    // Concrete fin beside the doors, cut down toward the wall
    { u: [-304.6, -300], w: [545.5, 550.8], outline: [[-300.9, 548.6], [-301.5, 545.6], [-303.1, 545.5], [-304.6, 550.8], [-300, 550.2]], eave: 6.2, slopeW: -1.3, roof: "flat", roofColor: "stadiumCharcoal", solidWall: "stvPrecast", bands: [] },
    { ...body([-306.9, -299], [572.8, 586.1], 5.2, "siding_house_blue"), roofColor: "slate", coping: true },
    { ...body([-298.9, -296.2], [575.3, 590.6], 4.2, "siding_house_blue"), eave: 3.4, slopeU: 0.01, roofColor: "slate" }, { ...body([-308.4, -298.9], [586.1, 590.6], 4.2, "siding_house_blue"), slopeW: -0.8, roofColor: "slate" },
  ] },
  { featureWindows: [
    ...row("W", CW - 0.04, bays.concat(-297.5), PATIO, 2.32, 2.2, 1, { trimTone: "white", trim: 0.05, transomFraction: 0.28, glazing: "pane" }),
    ...row("E", 590.6, [-303.1], 2.1, 1.2, 1.9, 3, { trimTone: "white", trim: 0.1 }), ...row("N", -282.5, [554, 560, 566, 572], 1.4, 1.5, 1.3, 1, { trimTone: "garlandBronze", trim: 0.09 }), ...row("S", -307.3, [555, 561, 567], 1.7, 1.4, 1.3, 1, { trimTone: "garlandBronze", trim: 0.09 }), ...row("S", -306.9, [576.4, 582.4], 1.7, 1.4, 1.7, 3, bluePanel), ...row("E", 586.1, [-300.5], 4.3, 0.5, 1, 1, bluePanel),
  ] },
  { slabs: [
    // Pebble faced piers and beam, blue panels in the gables over the glass
    onFace("W", CW, [-298.75, -282.5], 2.95, 0.45, 0.14, "stadiumTan"), onFace("W", CW, [-298.75, -282.5], 0.1, 4.3, 0.03, "stadiumTan"), ...([[-282.7, 0.2], [-285.2, 0.2], [-287.8, 0.2], [-290.75, 0.4], [-293.75, 0.25], [-296.2, 0.2], [-298.7, 0.2]] as const).map(([c, half]) => onFace("W", CW, [c - half, c + half], 0.1, Math.min(4.95, 4.35 + 0.6 * (1 - Math.min(...[-287.05, -295.5].map((m) => Math.abs(c - m))) / 4.5)), 0.14, "stadiumTan")),
    ...([[-283.95, 0.15], [-286.5, 0.42], [-289.1, 0.25], [-292.35, 0.14], [-295, 0.45], [-297.5, 0.22]] as const).flatMap(([c, up], i) => [onFace("W", CW, [c - 1.05, c + 1.05], 3.4, 1 + up, 0.05, i < 4 ? "signBlue" : "garlandPane"), onFace("W", CW, [c - 1.05, c + 1.05], 3.38, 0.07, 0.08, "white")]),
    ...glazed("W", CW, [-296, -293.95], PATIO, 2.3, [-295.55, -294.95, -294.4], [2.05], "white"),
    slab([-303, -301.6], [545.42, 545.5], 0.9, 3.4, "garlandPane"), slab([-303, -301.6], [545.36, 545.5], 0.4, 1, "medTeal"), ...[-303, -302.3, -301.6].map((u) => unit(u, 545.42, 0.4, 0.07, 0.14, 4, "white")), unit(-302.3, 545.42, 2.7, 1.4, 0.14, 0.07, "white"),
    unit(-303.9, 575.85, 5.2, 3.4, 3.3, 1.55, "recUnit"), unit(-303.9, 575, 6.75, 1.2, 1.2, 0.08, "slate"), unit(-303.9, 576.7, 6.75, 1.2, 1.2, 0.08, "slate"), ...[[-287, 556], [-295, 562], [-303, 558], [-287.5, 569]].map(([u, w]) => unit(u!, w!, 4.6, 0.7, 0.7, 0.9, "recPole")),
    ...[-299.05, -306.85].map((u) => unit(u, 586.1, 0.4, 0.14, 0.14, 4.8, "white")), ...[-298.9, -308.35].map((u) => unit(u, 590.6, 0.6, 0.16, 0.16, 2.7, "white")), onFace("E", 590.6, [-308.4, -296.2], 3.2, 0.16, 0.05, "white"),
    // Patio, its walls, ramp wall, front garden wall
    slab([-299.2, -283], [543.6, CW], -0.4, PATIO + 0.4, "commonsWalk"), wallBox("W", 543.6, [-292.95, -283], [0, 0.25], -0.5, 1.6, ORANGE), outBox("W", 543.6, [-292.95, -283], [-0.03, 0.28], 1.1, 0.08, "stvPrecast"), wallBox("W", 543.1, [-307.8, -295.95], [0, 0.3], -0.5, 1.25, ORANGE), outBox("W", 543.1, [-307.8, -295.95], [-0.04, 0.34], 0.75, 0.08, "stvPrecast"), { ...unit(-293, 543.2, -0.5, 0.55, 0.55, 1.85, "stone"), facade: ORANGE }, unit(-293, 543.2, 1.35, 0.65, 0.65, 0.1, "stvPrecast"),
    ...picnic(-286, 545.3, PATIO, "stripDeck"), ...picnic(-288.8, 545.3, PATIO, "stripDeck"), unit(-291.4, 549.3, PATIO + 0.4, 1.5, 0.4, 0.07, "stripDeck"), unit(-291.4, 549.3, PATIO, 1.2, 0.3, 0.4, "iron"),
    ...bankSteps([-294.8, 530.2], [-294.8, 531.2], [-0.95, -0.35], 2.7, 4, "commonsWalk"), ...nameBoard.slabs,
    // Playground: brick wall with fence on the north side, toy boxes
    ...[576, 582, 588, 594].map((w): Slab => ({ u: [-284.7, -284.4], w: [w, w + 6], onGround: true, h: 0.6, tone: "stone", facade: ORANGE })), unit(-296.8, 579, 0.75, 1.1, 0.6, 0.7, "stripAwning"), unit(-285.8, 578.3, 0.65, 0.7, 1.4, 0.6, "recYellow"), unit(-298, 593.4, 0.8, 1, 1.6, 0.5, "cupRed"),
  ] },
  steps({ face: "W", at: 543.6, c: -294.45, width: 2.6, top: PATIO, foot: 0.02, risers: 4, tone: "commonsWalk", rails: "iron" }),
  climber(-289.6, 597, 0.55, "courtGreen", "recYellow"), climber(-300.6, 598.6, 0.8, "stripAwning", "cupRed"),
  { sails: [...petals.map((points) => ({ points, foot: 3.35, tone: "white" as const })), { points: [[-286.4, 581], [-286.4, 585], [-290, 585], [-290, 581]].map(([u, w]): [number, number, number] => [u!, w!, 3.1]), foot: 0.6, tone: "umbrellaGreen" }] },
  { tubes: [tube([...PETAL, 0.5], [...PETAL, 4.75], 0.11, "white"), ...petals.flatMap((p) => p.map((a, i) => tube(a, p[(i + 1) % 4]!, 0.045, "cupRed")))] },
  // The north slopes and the valleys lie darker, so the three shallow gables read from above.
  { beams: [[-287.05, -282.4], [-295.5, -291.6], [-303.35, -299.4]].map(([ridge, eave]): FittedBeam => ({ from: [ridge!, 562.7, CEAVE + 0.66], to: [eave!, 562.7, CEAVE + 0.01], width: 25.5, depth: 0.05, tone: "medPlant" })),
    slabs: [-291.6, -299.4].map((u) => slab([u - 0.18, u + 0.18], [CW, 575.4], CEAVE - 0.1, 0.17, "scarrittBronze")) },
  { beams: Array.from({ length: 10 }, (_, i): FittedBeam => { const c = -295.95 + i * 0.22, a = inFront("W", CW, 0.05, c), b = inFront("W", CW, 1.35, c); return { from: [a[0], a[1], 3.4], to: [b[0], b[1], 2.85], width: 0.22, depth: 0.05, tone: i % 2 ? "wesleyCream" : "stvSage" }; }) },
  { doors: [houseDoor("W", CW - 0.16, -294.95, PATIO, 1.8, 2.05, { visual: false })], ramps: [{ u: [-290.2, -282.9], w: [542.35, 543.35], y: [PATIO, 0], axis: "u", rails: true, tone: "commonsWalk" }] },
  { fences: [levelRail([[-299.1, 543.75], [-295.8, 543.75]], PATIO), { points: [[-284.5, 575.6], [-284.5, 600], [-303.8, 602.6], [-308.3, 602], [-308.3, 591]], height: 1.3, pitch: 0.16, tone: "iron" }] },
  { signs: [...nameBoard.signs, { u: -288.75, w: 533, y0: 0, width: 1, height: 0.44, turn: 180, twoSided: true, text: "Vanderbilt Child", subtitle: "& Family Center  19th Avenue", bg: "#a32a2e", fg: "#f4f1e8", border: "#1c1c1c" }] },
  { groundPaint: [{ tone: "recSand", layer: 0, paved: true, points: [[-284.6, 575.6], [-284.6, 600], [-296, 600], [-296, 590.8], [-295.9, 575.6]] }, { tone: "hawkTurf", layer: 1, points: swirl }], walks: [{ points: [[-294.8, 531.1], [-294.8, 542.8]], width: 2.7 }, { points: [[-282.4, 542.9], [-280.6, 542.9]], width: 1.2 }] },
  { pavements: [paved([-307.6, -299.4], [543.1, 549.8], "mulch"), paved([-292.8, -283], [540.4, 542.2], "mulch")] },
  evergreen([[-306.4, 545, 0.8, 0.6], [-306.2, 547.4, 0.9, 0.7], [-300, 544.4, 0.7, 0.5], [-291.6, 541.2, 0.7, 0.6], [-289.4, 541.2, 0.7, 0.6], [-287.2, 541.2, 0.7, 0.6], [-285, 541.2, 0.7, 0.6]]),
);

// ---------------------------------------------------------------- Brick store at 1810 Edgehill (way/837311161)
const BU: Span = [-397.7, -384.5], BW: Span = [611.3, 624.5];
const BLACK = { trimTone: "stadiumCharcoal", trim: 0.09, transomFraction: 0.5 } as const;
const store: Massing = fitted(GRID,
  { volumes: [{ ...body(BU, BW, 4.2, ORANGE), roofColor: "houseTar", coping: true }, { ...body([-395.8, -386], [609.7, 611.4], 3.4, ORANGE), slopeW: 0.45, roofColor: "houseTar" }] },
  { featureWindows: [...row("S", BU[0], [613.5, 615.9, 618.3, 620.7], 2, 1.05, 1.25, 1, BLACK), ...row("N", BU[1], [614, 617.6], 0.7, 2, 2, 2, { ...BLACK, transomFraction: 0.75 }), ...row("E", BW[1], [-387, -390.4], 1.7, 1.2, 1.2, 1, BLACK)] },
  { slabs: [
    ...course(BU, BW, 3.95, 0.25, 0.08, "NSEW", "recBrown"), ...[611.55, 614.7, 617.1, 619.5, 621.9, 624.25].map((c) => wallBox("S", BU[0], [c - 0.2, c + 0.2], [-0.05, 0.12], 0, 3.95, ORANGE)), onFace("N", BU[1], [619.4, 620], 1.4, 0.8, 0.04, "white"),
    ...bankSteps([-396, 627], [-396, 624.6], [0.4, 0.75], 1.4, 2, "commonsWalk"),
    // Yellow frame round the bin yard, play yard in front
    ...[621, 624.6].map((w) => slab([-384.5, -381.9], [w - 0.06, w + 0.06], -0.2, 2, "recYellow")), slab([-381.95, -381.85], [621, 624.6], -0.2, 2, "recYellow"), unit(-383.3, 622.8, 0, 1.6, 2.2, 1.3, "umbrellaGreen"),
    unit(-398.6, 614, 1.05, 0.5, 1.7, 0.08, "cupRed"), unit(-398.3, 614, 1.4, 0.07, 1.7, 0.4, "cupRed"), ...[613.4, 614.6].map((w) => unit(-398.5, w, 0.5, 0.45, 0.07, 0.55, "iron")), ...picnic(-399.6, 618, 0.6, "stripDeck"), ...picnic(-399.6, 621.6, 0.6, "stripDeck"), unit(-404.4, 614.2, 0.6, 1, 2.2, 0.55, "recPole"), unit(-404.4, 614.2, 1.1, 0.85, 2.05, 0.06, "slate"), unit(-409.4, 623.6, 0.5, 0.45, 0.5, 0.8, "recUnit"),
    { u: [-409.9, -397.8], w: [611.4, 611.65], onGround: true, h: 0.25, tone: "stripDeck" }, { u: [-409.9, -397.8], w: [624.4, 624.65], onGround: true, h: 0.25, tone: "stripDeck" }, { u: [-410, -409.75], w: [611.4, 624.65], onGround: true, h: 0.25, tone: "stripDeck" },
  ] },
  { tubes: [[-406.6, 618.4, -405.2, 620.8], [-402.6, 616.4, -403.6, 618.2], [-407.4, 613.2, -405.9, 612.4]].map(([a, b, c, d]) => tube([a!, b!, 0.85], [c!, d!, 0.85], 0.2, "stripDeck")).concat([[-402.4, 622.8], [-403.2, 622], [-404, 622.9]].map(([u, w]) => tube([u!, w!, 0.4], [u!, w!, 1], 0.22, "stripDeck", { mouth: "stadiumTan" }))) },
  { beams: [613.5, 615.9, 618.3, 620.7].map((w): FittedBeam => ({ from: [BU[0] - 0.05, w, 3.3], to: [BU[0] - 0.85, w, 2.85], width: 1.6, depth: 0.07, tone: "iron" })) },
  { doors: [houseDoor("E", BW[1], -396, 0.75, 0.95, 2.1, { buttrick: "metal" })], signs: [{ ...onWall("S", BU[0] - 0.2, 623.05), y0: 3.1, width: 1.5, height: 0.6, fontScale: 1.7, text: "1810", bg: "transparent", fg: "#f2efe6" }] },
  { pavements: [paved([-409.7, -397.8], [611.6, 624.5], "mulch")], walks: [{ points: [[-410.2, 610.7], [-398, 610.6]], width: 1.6 }] },
);

// ---------------------------------------------------------------- Grey painted brick house (way/837311163)
const HU: Span = [-401.5, -378.8], HW: Span = [633, 643.7], NOOK: Span = [-395.5, -391.6], GREY = "siding_house_grey" as const;
const LOW = 1.4, HIGH = 4.5;
const both = (face: Face, at: number, centers: readonly number[], lights = 1, width = 1.05): Partial<Massing>[] => [LOW, HIGH].map((y) => sash(face, at, centers, y, 1.45, width, lights, { glazing: "sash" }));
const houseRoof = gableRoof(HU, HW, 6.4, 1.9, "u", "wesleyRoof", { y0: 6.2, facade: GREY, solidWall: undefined, eaveOver: 0.35 });
const greyHouse: Massing = fitted(GRID,
  { volumes: [body([NOOK[1], HU[1]], HW, 6.3, GREY, { floors: 2 }), body([HU[0], NOOK[0]], HW, 6.3, GREY, { floors: 2 }), body(NOOK, [635.4, HW[1]], 6.3, GREY, { floors: 2 }), houseRoof] },
  ...both("S", HU[0], [634.9, 640.95]), ...both("N", HU[1], [635.2, 641.3]), ...both("W", HW[0], [-398.5, -388.4, -384.6, -381]), ...both("E", HW[1], [-398.6, -393.6, -388.6, -383], 2, 1.6),
  { slabs: [
    // Stairs and gallery in the open breezeway
    slab([NOOK[0], NOOK[1]], [633.1, 635.5], 3.35, 0.2, "limestone"), slab(NOOK, [633, 635.5], 0.2, 0.35, "patio"), ...NOOK.map((u, i) => unit(u + (i ? -0.06 : 0.06), 633.1, 0.5, 0.12, 0.12, 5.7, "white")),
    ...[["W", HW[0], -390.8], ["W", HW[0], -379.2], ["E", HW[1], -401.1], ["E", HW[1], -379.2]].flatMap(([f, at, c]) => downpipe(f as Face, at as number, c as number, 6.2, "white")),
    onFace("S", HU[0], [633.5, 634.15], 1.75, 0.45, 0.05, "white"), onFace("S", HU[0], [633.5, 634.15], 2.2, 0.2, 0.05, "cupRed"), ...[636.6, 638.1, 639.6].flatMap((w) => [unit(-402.2, w, 0.3, 0.85, 0.95, 1, "recUnit"), unit(-402.2, w, 1.3, 0.65, 0.7, 0.05, "slate")]), onFace("S", HU[0], [637.9, 638.9], 7.1, 0.6, 0.05, "slate"),
    unit(-366, 628, -0.4, 1.9, 1.8, 1.5, "umbrellaGreen"), unit(-366, 628, 1.1, 2, 1.9, 0.08, "iron"), unit(-366, 631, -0.4, 1.9, 2.2, 1.6, "iron"),
    ...[-366, -372, -378].map((u): Slab => ({ u: [u - 6, u], w: [644.6, 644.68], onGround: true, h: 1.5, tone: "white" })),
  ] },
  { doors: [houseDoor("W", 635.4, -393.55, 0.55, 0.95, 2.05, { painted: true }), houseDoor("W", 635.4, -393.55, 3.55, 0.95, 2.05, { painted: true })], fences: [levelRail([[NOOK[0], 633.1], [NOOK[1], 633.1]], 3.55, "white")] },
  { groundPaint: [
    ...lot([[-363.7, 608.4], [-363.7, 644.5], [-378.2, 644.5], [-378.2, 632.6], [-410.4, 632.6], [-410.4, 624.8], [-381, 624.8], [-384, 620], [-384, 612], [-384, 608.4]], []), { tone: "slate", layer: 0, paved: true, points: [[-402.4, 632.6], [-402.4, 641.9], [-410.4, 641.9], [-410.4, 632.6]] },
    ...stalls(-378, -373.2, 634.5, 0, 2.7, 4), ...stalls(-365.2, -370, 612, 0, 2.7, 6), ...stalls(-410, -405.4, 633, 0, 2.7, 4),
  ] },
  evergreen([...Array.from({ length: 13 }, (_, i) => [-379.6 - i * 1.7, 644.5, 1.5, 0.8] as const), ...[-403.4, -405, -406.6, -408.2].map((u) => [u, 643.4, 1.1, 0.75] as const)]),
);

const made = (family: Override["family"], recipe: string, levels: number, wall: string, roof: Override["roof"], massing: Massing): Override =>
  ({ family, recipe, levels, floorHeight: 3.4, wall, roof, parts: [], confidence: "medium", needsPhoto: false, massing });

export const ROTC_BLOCK: Record<string, Override> = {
  "way/792242791": made("F9", "rotc", 2, ORANGE, "flat", rotc),
  "way/837307990": made("F9", "nineteenth-childcare", 1, ORANGE, "gable", childcare),
  "way/837311161": made("F9", "edgehill-store", 1, ORANGE, "flat", store),
  "way/837311163": made("F7", "edgehill-grey-house", 2, GREY, "gable", greyHouse),
};
