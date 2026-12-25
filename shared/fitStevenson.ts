// Stevenson Center parts read from the user's walkthrough videos (IMG_5732, IMG_5733 and IMG_5734, 18 Dec 2026, filmed on a 0.5x lens)
// and the lidar roof grid (data/lidar/out/building-chm.json): the Chemistry fronts, the Mathematics south arcade, the library
// court with its spiral stair, the walk between the two buildings and the brick plaza. The construction fence in the video is left out.
// Grid 5.5 like the rest of the complex: u runs north, w runs east. Heights are metres above the building base.
import { EAST_EXIT, EAST_LOBBY, EAST_PIERS, leafSprig } from "./fitStevensonCourt";
import { pane, quad } from "./garlandKit";
import { BRICK, brickBlock, CHEMISTRY_ENTRY, ENTRY_VOLUMES, HALL_VOLUMES, LECTURE_ENTRY, PLAZA_BEDS, PLAZA_WALL, POCKET_PAVING, columnLedges, soffit, stoneColumn, stoneLight, underlit, WEST_BEAMS } from "./fitStevensonWest";
export { POCKET_ROCKS as STV_BOULDERS } from "./fitStevensonWest";
import type { Fence, FittedBeam, FittedDoor, FittedSign, Pavement, Slab, Volume } from "./buildingSpecs";

type Span = [number, number];
type Tone = Slab["tone"];
const RAD = Math.PI / 180;
const steps = (from: number, to: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
const box = (u: Span, w: Span, eave: number, y0?: number): Volume => ({ u, w, eave, roof: "flat", ...(y0 === undefined ? {} : { y0 }) });
/** A prism on any plan. */
const prism = (outline: [number, number][], y0: number, eave: number, look: Partial<Volume>): Volume => ({
  u: [Math.min(...outline.map((p) => p[0])), Math.max(...outline.map((p) => p[0]))],
  w: [Math.min(...outline.map((p) => p[1])), Math.max(...outline.map((p) => p[1]))],
  outline, y0, eave, roof: "flat", ...look,
});
const ring = (u: number, w: number, r: number, n: number, first = 0): [number, number][] =>
  Array.from({ length: n }, (_, i): [number, number] => [u + r * Math.cos(((i * 360) / n + first) * RAD), w + r * Math.sin(((i * 360) / n + first) * RAD)]);

// One wall: its normal runs along `axis`, `at` is the wall line and `out` the way it faces.
interface Face { axis: "u" | "w"; at: number; out: 1 | -1 }
/** A box on a wall: `along` the wall, standing from `a` to `b` metres in front of it. */
const on = (f: Face, along: Span, a: number, b: number, y0: number, h: number, tone: Tone): Slab => {
  const p = f.at + f.out * a, q = f.at + f.out * b, across: Span = [Math.min(p, q), Math.max(p, q)];
  return f.axis === "u" ? { u: across, w: along, y0, h, tone } : { u: along, w: across, y0, h, tone };
};
/** Glazing in a pale metal frame, with upright bars at `cols` lights and a cross bar at each height in `rails`. */
const glazing = (f: Face, [a, b]: Span, y0: number, h: number, cols: number, rails: number[]): Slab[] => [
  on(f, [a, b], -0.1, 0.03, y0, h, "stvGlass"),
  ...steps(a, b, cols).map((p) => on(f, [Math.max(a, p - 0.04), Math.min(b, p + 0.04)], 0.03, 0.08, y0, h, "white")),
  ...[0, ...rails, h - 0.08].map((r) => on(f, [a, b], 0.03, 0.09, y0 + r, 0.08, "white")),
];

// Chemistry storeys. The videos show an open ground storey, one precast storey and three brick storeys, then a louvre strip and a
// white cornice. Lidar puts the west cornice at 33 m and the east wall at 28 m, and door heights in IMG_5732 put the overhang about 5 m over the paving, which makes each storey about 5 m.
const CHEM = { soffit: 6.5, floor: 8, storey: 5, brickTop: 29.6, louvreTop: 31.9, west: 33, east: 28 };
const upper = (k: number): number => CHEM.floor + CHEM.storey * k;
/** One Chemistry window: a wide light, a projecting shade bar, a short light above it, a white sill and a stone lintel. Some blinds are
 * down. In a wall that stands `reveal` in front of the glass the sill and lintel reach out to its face. */
const chemWindow = (f: Face, c: number, y: number, width: number, seed: number, reveal = 0): Slab[] => {
  const a: Span = [c - width / 2, c + width / 2], wide: Span = reveal ? a : [a[0] - 0.1, a[1] + 0.1], low = 2.1, high = 0.75;
  const drop = [0, 1.6, 1, 1.95, 0.7][seed % 5]!;
  return [
    on(f, a, -0.1, 0.03, y, low + high + 0.1, "stvGlass"),
    ...(drop ? [on(f, [a[0] + 0.05, a[1] - 0.05], 0.02, 0.04, y + low - drop, drop, "stvBlind")] : []),
    on(f, [c - 0.03, c + 0.03], 0.03, 0.08, y, low, "white"),
    ...(reveal ? [-1, 1].map((s) => on(f, [c + s * (width / 2 - 0.035) - 0.035, c + s * (width / 2 - 0.035) + 0.035], 0.02, 0.1, y, low + high + 0.1, "white")) : []),
    ...underlit([on(f, wide, 0, 0.13 + reveal, y - 0.24, 0.24, "white"), on(f, a, 0, Math.max(0.3, reveal), y + low, 0.1, "white"), on(f, wide, 0, 0.09 + reveal, y + low + high + 0.1, 0.17, "stvPrecast")]),
  ];
};
/** The two step precast band over the ground storey. The lower course stands forward, with a joint every panel. */
const chemBand = (f: Face, along: Span): Slab[] => [
  on(f, along, 0, 0.36, CHEM.soffit + 0.72, 0.83, "stvPrecast"), ...underlit([on(f, along, 0, 0.44, CHEM.soffit - 0.2, 0.9, "stvPrecast")]),
  ...steps(along[0], along[1], Math.round((along[1] - along[0]) / 3.29)).slice(1, -1).flatMap((p) => [[0.38, CHEM.soffit + 0.74, 0.8], [0.46, CHEM.soffit - 0.18, 0.88]].map(([d, y, h]) => on(f, [p - 0.008, p + 0.008], 0, d! + 0.003, y!, h!, "zerfossPrecastDeep"))),
];

const WEST: Face = { axis: "w", at: 116.8, out: -1 }, WEST_REVEAL = 0.34, WEST_GLASS: Face = { ...WEST, at: 116.8 + WEST_REVEAL }, HALL: Face = { axis: "w", at: 120.8, out: -1 };
const COURT: Face = { axis: "u", at: -360.3, out: -1 }, ENTRY: Face = { axis: "w", at: 137, out: -1 };
const NORTH: Face = { axis: "u", at: -334, out: 1 };
const WEST_LINES = steps(-360.3, -334, 4); // column lines of the four west bays
const WEST_COLUMNS = WEST_LINES.map((u, i) => (i === 0 ? u + 1 : i === 4 ? u - 1 : u));

// The "roof above" line on SC7 level 3 projects 1.3 m at the south return and almost 3 m at the north.
// The middle mullions split the long facets in the video. Lidar stops the bay near 22 m.
const BOW: Span[] = [
  [-368.27, 135.88], [-367.38, 135.38], [-366.19, 135.01], [-364.99, 134.64],
  [-363.34, 134.5], [-361.69, 134.37], [-361.58, 134.72], [-360.35, 134.76],
];
// The stone courses run in a smooth curve over the flat lights (Catmull-Rom through the drawn points), up to the notch at the north end.
const BOW_CURVE: Span[] = [...BOW.slice(0, 5).flatMap((b, i): Span[] => {
  const a = BOW[Math.max(0, i - 1)]!, c = BOW[i + 1]!, d = BOW[Math.min(5, i + 2)]!;
  return [0, 0.25, 0.5, 0.75].map((t): Span => {
    const mix = (k: 0 | 1): number => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
    return [mix(0), mix(1)];
  });
}), ...BOW.slice(5)];
const bowPlan = (out: number, line = BOW_CURVE): Span[] => [[-368.27, 137.2], ...line.map(([u, w]): Span => [u, w - out]), [-360.35, 137.2]];
const bowFront = (u: number): number => {
  const i = Math.max(1, BOW_CURVE.findIndex(([x]) => x >= u)), [a, b] = [BOW_CURVE[i - 1]!, BOW_CURVE[i]!];
  return a[1] + ((b[1] - a[1]) * Math.min(1, Math.max(0, (u - a[0]) / (b[0] - a[0]))));
};
const BOW_GLASS: Span[] = [[7.55, 11.9], [13, 16.9], [18, 21.6]];
const BOW_STONE: Span[] = [[6.2, 7.55], [11.9, 13], [16.9, 18], [21.6, 22.7]];
/** Light concrete under the bow, in narrow strips that follow the curve, with a joint every third of the width. */
const bowSoffit: Slab[] = steps(-368.27, -360.35, 66).slice(1).flatMap((b, i, all): Slab[] => {
  const a = b - 0.12, joint = i % 22 === 21 && i < all.length - 1;
  return [soffit([a - 0.022, b + (joint ? 0.002 : 0.022)], [bowFront((a + b) / 2) - 0.225, 137.1], BOW_STONE[0]![0])];
});

/** A wide centre mullion, a double guard rail on the first floor and drawn blinds higher up. */
const bowWindows = BOW_GLASS.flatMap(([a, b], floor): Slab[] => {
  return [
    ...BOW.map(([u, w], i): Slab => {
      const half = i === 3 || i === 5 ? 0.11 : 0.022;
      return { u: [u - half, u + half], w: [w - 0.12, w + 0.04], y0: a, h: b - a, tone: "white" };
    }),
    ...BOW.slice(1).flatMap(([v, x], i): Slab[] => {
      const [u, w] = BOW[i]!;
      const center = (u + v) / 2, half = Math.hypot(u - v, w - x) / 2;
      const face: Face = { axis: "w", at: (w + x) / 2, out: -1 };
      const span: Span = [center - half, center + half], turn = Math.atan2(x - w, v - u) / RAD;
      const drop = floor && (floor + i) % 3 ? (i % 2 ? 2.8 : 3.5) : 0;
      return [
        ...(!floor && i > 1 && i < 5 ? [{ ...quad(face, span, 0.028, a + 0.6, 0.1, "garlandGlow"), turn }] : []),
        ...(drop ? [{ ...quad(face, span, 0.025, b - drop, drop, "garlandShade"), turn }] : []),
        { ...pane(face, span, 0.057, a, b - a, floor ? "towerGlassPale" : "stvGlass", 0.35, floor ? 0.32 : 0.46), turn },
      ];
    }),
  ];
});

// Low tan base under the set back north face: lidar has it at 7 m, following the bow on the floor plan, with a cut north east corner.
const NORTH_BASE: [number, number][] = [[-334, 122.4], [-331.4, 123.2], [-331.1, 126.5], [-330.4, 130], [-329.4, 133.5], [-328.6, 137], [-328.4, 140.5], [-331.2, 144.6], [-331.2, 146], [-334, 146]];

// Upper parts of the east block along the walk, south to north.
const EAST_PARTS: { u: Span; facade: string }[] = [
  { u: [-389, -372.5], facade: "brick_stevenson_plain" },
  { u: [-372.5, -360.3], facade: "brick_stevenson_plain" },
  { u: [-360.3, -334], facade: "brick_stevenson_plain" },
];

// IMG_5734. Keep the bridge bearing and extend the 289 degree descent by half a turn to the underpass.
// The ground walk is 0.17 m above the lawn. The statue sits on its own drum, shared by both turns.
export const STV_SPIRAL = {
  u: -350.8, w: 169, inner: 1.1, outer: 2.5, top: 1.5, foot: -2.9, from: 229, sweep: -469,
  drum: false, smoothCheek: true, tone: "stvAggregate", treadTone: "stvPrecast",
} as const;
const spiralAt = (r: number, a: number): [number, number] => [STV_SPIRAL.u + r * Math.cos(a * RAD), STV_SPIRAL.w + r * Math.sin(a * RAD)];
const bridge: [number, number][] = [
  [-352.4, 159.2], [-349.2, 159.2], [-349.2, 166.4], [-350.1, 168.1],
  spiralAt(STV_SPIRAL.inner, STV_SPIRAL.from), spiralAt(STV_SPIRAL.outer, STV_SPIRAL.from),
];
const footAngle = STV_SPIRAL.from + STV_SPIRAL.sweep;
function spiralRail(): FittedBeam[] {
  const rail: FittedBeam[] = [];
  const { inner, top, foot, from, sweep } = STV_SPIRAL;
  const railPoint = (f: number, r = inner + 0.13): [number, number, number] =>
    [...spiralAt(r, from + sweep * f), top + 0.93 + (foot - top) * f];
  const iron = (from: FittedBeam["from"], to: FittedBeam["to"]): void => {
    rail.push({ from, to, width: 0.055, depth: 0.05, tone: "iron" });
  };
  // A short level lead-in from the bridge, then a handrail bolted to the drum.
  iron([...spiralAt(inner + 0.13, from + 20), top + 0.93], railPoint(0));
  const segments = Math.ceil(Math.abs(sweep) / 10);
  for (let i = 0; i <= segments; i++) {
    const point = railPoint(i / segments);
    if (i < segments) iron(point, railPoint((i + 1) / segments));
    if (i % 5 === 0 || i === segments) iron(point, railPoint(i / segments, inner - 0.02));
  }
  return rail;
}

export const STV_CHEM_VOLUMES: Volume[] = [
  // Chemistry: the ground storey stands 4 m back under the west overhang.
  ...HALL_VOLUMES,
  { ...box([-360.3, -334], [116.8, 148], CHEM.floor, CHEM.soffit), solidWall: "stvPrecast" },
  { ...box([-360.3, -334], [WEST_GLASS.at, 148], CHEM.brickTop, CHEM.floor), facade: BRICK },
  { ...box([-360.1, -334.2], [117.05, 148], CHEM.louvreTop, CHEM.brickTop), solidWall: "stadiumCharcoal" },
  { ...box([-361, -333.5], [116, 148], CHEM.west, CHEM.louvreTop), solidWall: "white", roofColor: "membrane" },
  // White crown behind the west roof units, lidar plateau 38.
  { ...box([-361, -333.6], [121.8, 148], 38, CHEM.west), solidWall: "white", roofColor: "membrane" },
  ...[-360, -353, -346, -339].map((u): Volume => ({ ...box([u - 1.6, u + 2.4], [118, 121.4], 36, CHEM.west), solidWall: "white", roofColor: "membrane" })),
  ...WEST_COLUMNS.flatMap((u) => stoneColumn(u, 119.4, CHEM.soffit)),
  // Set back north face over the low tan base.
  { ...box([-334, -333.3], [121, 134], CHEM.west, CHEM.floor), facade: "concrete_stevenson_chem", floors: 5 },
  { ...box([-334, -330.4], [134, 146], CHEM.west, CHEM.floor), facade: "concrete_stevenson_chem", floors: 5 },
  prism(NORTH_BASE, 0, 7, { solidWall: "stvAshlar", roofColor: "membrane", coping: true }),
  // End wall of the pocket court and the bowed bay on it.
  ...ENTRY_VOLUMES,
  { ...box([-372.5, -360.3], [137, 148], 27.2, CHEM.soffit), facade: "brick_stevenson_plain", floors: 4 },
  ...BOW_STONE.flatMap(([a, b]) => [
    prism(bowPlan(0.22), a, a + 0.5, { solidWall: "stvPrecast", roofColor: "membrane" }),
    prism(bowPlan(0.15), a + 0.5, b, { solidWall: "stvPrecast", roofColor: "membrane" }),
  ]),
  ...BOW_GLASS.map(([a, b]) => prism(bowPlan(0, BOW), a, b, { solidWall: "libraryDarkGlass" })),
  ...[8.64, 9.2].map((y) => prism(bowPlan(0.09, BOW), y, y + 0.06, { solidWall: "white" })),
  // East block along the walk: a glazed ground storey, then the brick and concrete parts over it.
  { ...box([-389, -372.5], [148, 152.58], 6.8), solidWall: "stvAshlar" },
  { ...box([-372.5, -360.3], [148, 149], 6.8), solidWall: "libraryDarkGlass" },
  { ...box([-360.3, -334], [148, 154.3], 6.8), solidWall: "stvPrecast" },
  ...EAST_PIERS,
  ...EAST_PARTS.map(({ u, facade }): Volume => ({ ...box(u, [148, 154.6], CHEM.east, 6.8), facade, floors: 5, bayWidth: 3.6 })),
  { ...box([-362, -333.9], [148, 153], CHEM.west, CHEM.east), solidWall: "white", roofColor: "membrane" },
  ...stoneColumn(-333.5, 154, CHEM.soffit), // rounded brick corner at the turn of the walk
  // Drum of the spiral stair and the bridge landing that meets it.
  prism(ring(-350.8, 169, 1.1, 24), -3.4, 2.62, { solidWall: "stvAggregate" }),
  prism(ring(-350.8, 169, 1.17, 24), 2.68, 2.85, { solidWall: "stvAggregate" }),
  prism(ring(-350.8, 169, 1.04, 24), 2.6, 2.7, { solidWall: "stadiumCharcoal" }), // shadow groove under the rim
  prism(bridge, 1.1, 1.47, { solidWall: "stvAggregate" }),
];

export const STV_CHEM_DOORS: FittedDoor[] = [
  // Stevenson Center Lecture Hall, two pairs under the west overhang.
  ...[-349.3, -351.7].map((u): FittedDoor => ({ name: "Stevenson Center Lecture Hall", u, w: 120.8, y: 1.66, visual: false, width: 1.8, height: 2.9, axis: "w", flip: true, glazed: true, storefront: "double" })),
  // Chemistry Building, two pairs under the bowed bay.
  ...[-362.4, -366.1].map((u): FittedDoor => ({ name: "Chemistry Building", u, w: 137, y: 1.76, visual: false, width: 1.8, height: 2.6, axis: "w", flip: true, glazed: true, storefront: "double" })),
  EAST_EXIT,
  // Small glazed door in the tan stair tower, on the walk to Mathematics.
  { name: "Chemistry north stair", u: -328.4, w: 148.4, y: 1.6, width: 1.3, height: 2.6, glazed: true, storefront: "double" },
  // Dark door in the ground storey of the slab, across the rock bed.
  { u: -374, w: 115.4, y: 1.8, width: 2, height: 2.4, glazed: true, storefront: true },
];

export const STV_SIGNS: FittedSign[] = [
  { u: -350.5, w: 120.56, y0: 5.18, width: 2.75, height: 0.31, axis: "w", flip: true, text: "STEVENSON CENTER", bg: "transparent", fg: "#4a3416" },
  { u: -350.5, w: 120.56, y0: 4.86, width: 1.94, height: 0.31, axis: "w", flip: true, text: "LECTURE HALL", bg: "transparent", fg: "#4a3416" },
  { u: -362.4, w: 136.79, y0: 4.2, width: 2, height: 0.26, axis: "w", flip: true, text: "CHEMISTRY BUILDING", bg: "#45443e", fg: "#f4f3ee" },
  { u: -352.18, w: 120.59, y0: 2.63, width: 0.32, height: 0.32, axis: "w", flip: true, text: "♿︎", bg: "#2269bc", fg: "#fff" },
  { u: -352.95, w: 158.49, y0: 2.5, width: 0.55, height: 0.78, axis: "w", flip: true, text: "Stevenson\nScience\nand\nEngineering\nLibrary\n↓", bg: "#8d1420", fg: "#ffffff" },
  { u: -349.36, w: 165.6, y0: 1.95, width: 0.5, height: 0.3, axis: "u", flip: true, text: "ASCENSION", subtitle: "Cast bronze, 2000", bg: "#2b2119", fg: "#d9a86a" },
];

/** Black lamp post with a flat disc head, standing on ground at height g. */
const lamp = (u: number, w: number, g: number): Slab[] => [
  { u: [u - 0.07, u + 0.07], w: [w - 0.07, w + 0.07], y0: g - 0.4, h: 4.2, tone: "iron" },
  { u: [u - 0.15, u + 0.15], w: [w - 0.15, w + 0.15], y0: g + 3.7, h: 0.2, tone: "iron" },
  ...[0, 45].map((turn): Slab => ({ u: [u - 0.4, u + 0.4], w: [w - 0.4, w + 0.4], y0: g + 3.9, h: 0.07, turn, tone: "iron" })),
];
/** Bike post with a small loop on each side. */
const bikePost = (u: number, w: number, g: number, along: "u" | "w"): Slab[] => {
  const s: Span = along === "u" ? [0.2, 0.02] : [0.02, 0.2];
  return [
    { u: [u - 0.04, u + 0.04], w: [w - 0.04, w + 0.04], y0: g - 0.3, h: 1.25, tone: "iron" },
    ...[0.35, 0.6].map((y): Slab => ({ u: [u - s[0], u + s[0]], w: [w - s[1], w + s[1]], y0: g + y, h: 0.03, tone: "iron" })),
    ...[-0.18, 0.18].map((d): Slab => ({ u: along === "u" ? [u + d - 0.01, u + d + 0.01] : [u - 0.01, u + 0.01], w: along === "u" ? [w - 0.01, w + 0.01] : [w + d - 0.01, w + d + 0.01], y0: g + 0.36, h: 0.24, tone: "iron" })),
  ];
};
// The brick stands a third of a metre in front of the windows, so every window sits in a real recess.
const WEST_SILLS = [1, 2, 3].map((k) => upper(k) + 1), WINDOW_H = 3.12;
const westFront: Slab[] = WEST_LINES.slice(1).flatMap((b, i): Slab[] => {
  const a = WEST_LINES[i]!, c = (a + b) / 2, skin: Span = [116.8, WEST_GLASS.at + 0.02], sides = [-1, 1] as const;
  const wall = (u: Span, y0: number, y1: number): Slab => brickBlock(u, skin, y0, y1 - y0);
  return [
    // Brick pier on both sides of the bay, one between its windows, and the spandrels.
    wall([a, c - 2.65], CHEM.floor, 12.4), wall([c + 2.65, b], CHEM.floor, 12.4), wall([a, c - 2.45], 12.4, CHEM.brickTop), wall([c + 2.45, b], 12.4, CHEM.brickTop), wall([c - 0.75, c + 0.75], 12.4, CHEM.brickTop),
    ...sides.flatMap((s) => [12.4, ...WEST_SILLS.map((y) => y + WINDOW_H)].map((y, k) => wall([c + s * 1.6 - 0.85, c + s * 1.6 + 0.85], y, k < 3 ? WEST_SILLS[k]! - 0.24 : CHEM.brickTop))),
    // Precast pair below: posts, head and a sloping apron under each window.
    ...[[-0.36, 0.36], [-2.65, -2.42], [2.42, 2.65]].map(([p, q]) => on(WEST_GLASS, [c + p!, c + q!], 0, WEST_REVEAL + (p === -0.36 ? 0.12 : 0.05), CHEM.floor, 4.32, "stvPrecast")),
    ...underlit([on(WEST_GLASS, [c - 2.65, c + 2.65], 0, WEST_REVEAL + 0.03, 12.15, 0.27, "stvPrecast")]),
    on(WEST_GLASS, [c - 2.45, c + 2.45], 0, 0.05, CHEM.floor, 1.2, "stvPrecast"),
    ...sides.flatMap((s, n) => [
      ...chemWindow(WEST_GLASS, c + s * 1.39, 9.2, 2.05, [3, 1, 3, 3][(i + n) % 4]!, 0.02),
      pane(WEST_GLASS, [c + s * 1.39 - 1, c + s * 1.39 + 1], 0.075, 9.2, 2.95, "stvBlind", 0.12, 0.62),
      ...WEST_SILLS.flatMap((y, k) => [...chemWindow(WEST_GLASS, c + s * 1.6, y, 1.7, i * 3 + n + k * 2 + 2, WEST_REVEAL), pane(WEST_GLASS, [c + s * 1.6 - 0.82, c + s * 1.6 + 0.82], 0.075, y, 2.95, "stvGlass", 0.24, 0.5)]),
    ]),
  ];
});
const westAprons: FittedBeam[] = WEST_LINES.slice(1).flatMap((b, i) => [-1, 1].map((s): FittedBeam => {
  const u = (WEST_LINES[i]! + b) / 2 + s * 1.39;
  return { from: [u, 116.7, 7.98], to: [u, 117.1, 9.04], width: 2.06, depth: 0.08, tone: "stvPrecast" };
}));
const chemWest: Slab[] = [
  ...westFront, ...WEST_COLUMNS.flatMap((u) => columnLedges(u, 119.4, CHEM.soffit)),
  ...chemBand(WEST, [-360.74, -333.7]),
  // A bracket on the band over every column, and the moulded beam that runs back to the column head.
  ...WEST_COLUMNS.flatMap((u): Slab[] => [
    ...underlit([on(WEST, [u - 0.5, u + 0.5], -0.35, 0.6, CHEM.soffit - 0.5, 1.72, "stvPrecast")]),
    ...underlit([{ u: [u - 0.46, u + 0.46], w: [117, 120.78], y0: 6.02, h: 0.5, tone: "stvPrecast" }, { u: [u - 0.34, u + 0.34], w: [117.1, 120.78], y0: 5.72, h: 0.34, tone: "stvPrecast" }]),
  ]),
  // Louvre posts under the cornice.
  ...steps(-360, -334.3, 26).map((u) => on({ ...WEST, at: 117.05 }, [u - 0.05, u + 0.05], 0, 0.12, CHEM.brickTop, 2.3, "white")),
  ...[30.1, 30.7, 31.3].map((y) => on({ ...WEST, at: 117.05 }, [-360.1, -334.2], 0, 0.06, y, 0.16, "slate")),
  ...LECTURE_ENTRY,
  // Cast stone wall lights on the cheeks of the piers, and the carved panels over the two beside the doors.
  ...WEST_COLUMNS.slice(1, 4).flatMap((u) => ([-1, 1] as const).flatMap((s) => stoneLight(u + 1 * s, 119.4, s, 5.02))),
  { u: [WEST_COLUMNS[1]!, WEST_COLUMNS[1]! + 0.95], w: [118.9, 119.9], y0: 5.72, h: 0.76, tone: "stvPrecast" },
  { u: [WEST_COLUMNS[2]! - 0.95, WEST_COLUMNS[2]!], w: [118.9, 119.9], y0: 5.72, h: 0.76, tone: "stvPrecast" },
  { u: [WEST_COLUMNS[0]! - 0.95, WEST_COLUMNS[0]!], w: [118.85, 119.95], y0: 5.72, h: 0.76, tone: "stvPrecast" },
  // Light concrete ceiling in square panels. The joints are the shaded slab above showing through.
  ...steps(-360.3, -334, 12).slice(1).flatMap((b) => [soffit([b - 2.186, b - 0.006], [117.1, 118.99], 6.48), soffit([b - 2.186, b - 0.006], [119, 120.8], 6.48)]),
  // Slatted bench, two waste stations with separate recycling apertures.
  ...[-358.5, -343.9].flatMap((a): Slab[] => [
    { ...on(HALL, [a, a + 1.87], 0.28, 0.76, 2.02, 0.062, "towerConcrete"), sit: { face: "-w", height: 0.47 } },
    ...[2.18, 2.31, 2.44].map((y) => on(HALL, [a, a + 1.87], 0.24, 0.28, y, 0.068, "towerConcrete")),
    ...[a + 0.1, a + 1.76].flatMap((u) => [on(HALL, [u, u + 0.065], 0.27, 0.32, 1.55, 1, "iron"), on(HALL, [u, u + 0.065], 0.69, 0.74, 1.55, 0.5, "iron")]),
  ]),
  ...[-356.48, -355.76].flatMap((u, i) => [
    on(HALL, [u, u + 0.64], 0.19, 0.8, 1.59, 1.08, "stadiumCharcoal"),
    on(HALL, [u - 0.011, u + 0.651], 0.18, 0.81, 2.67, 0.06, "iron"),
    quad(HALL, [u + 0.07, u + 0.57], 0.837, 2.4, 0.21, i ? "signBlue" : "slate"),
    quad(HALL, [u + 0.19, u + 0.45], 0.85, 2.46, 0.09, "iron"),
  ]),
];

// Horizontal courses and staggered vertical joints continue over the header above the recesses.
const courtAshlar = (face: Face, span: Span, depth: number, y: number, n: number): Slab[] =>
  Array.from({ length: n }, (_, i): Slab[] => [
    quad(face, span, depth, y + i * 0.4, 0.015, "zerfossPrecastDeep"),
    ...steps(span[0], span[1], 10).slice(0, 10).map((w) => {
      const start = w + (i % 2) * 0.55;
      return quad(face, [start, start + 0.013], depth, y + i * 0.4, 0.4, "zerfossPrecastDeep");
    }),
  ]).flat();

// The upper court wall: precast piers and spandrels stand in front of the windows, with brick only at the west corner.
const COURT_WINDOWS: [number, number][] = [[119, 1.4], [123.9, 2.5], [128.9, 2.5], [133.5, 2.5]];
const courtFront: Slab[] = [
  brickBlock([-360.56, -360.2], [116.8, 118.24], CHEM.floor, CHEM.brickTop - CHEM.floor),
  ...COURT_WINDOWS.map(([w, width], i) => on(COURT, [w + width / 2 + 0.06, i < 3 ? COURT_WINDOWS[i + 1]![0] - COURT_WINDOWS[i + 1]![1] / 2 - 0.06 : 136.9], 0, 0.3, 7.9, 20.9, "stvPrecast")),
  ...COURT_WINDOWS.flatMap(([w, width], i) => [0, 1, 2, 3].flatMap((k): Slab[] => {
    const face: Face = { ...COURT, at: -360.36 }, y = upper(k) + 1.1;
    return [
      ...chemWindow(face, w, y, width, k + i * 2, 0.16),
      pane(face, [w - width / 2 + 0.04, w + width / 2 - 0.04], 0.075, y, 2.95, "stvGlass", 0.24, 0.5),
      on(face, [w - width / 2 - 0.06, w + width / 2 + 0.06], 0, 0.17, k ? y - 1.9 : 7.9, k ? 1.68 : 0.98, "stvPrecast"),
    ];
  })),
];

const chemCourt: Slab[] = [
  // Court side of Chemistry: precast above, blank tan panels between pilasters below.
  on(COURT, [117.14, 137], 0, 0.06, 7.8, 21, "stvPrecast"),
  ...courtFront,
  ...chemBand(COURT, [116.5, 136.9]),
  ...courtAshlar(COURT, [124.85, 137], 0.02, 1.55, 9),
  ...[125.2, 129.6, 133.6].flatMap((w) => [
    on(COURT, [w - 0.24, w + 0.24], 0, 0.43, 1.3, 3.9, "stvPrecast"),
    on(COURT, [w - 0.25, w + 0.25], 0, 0.45, 1.3, 0.7, "medCream"),
    ...steps(2.35, 4.75, 6).map((y) => quad(COURT, [w - 0.24, w + 0.24], 0.46, y, 0.015, "zerfossPrecastDeep")),
  ]),
  ...underlit([on(COURT, [120.8, 137], 0, 0.44, 5.12, 1.32, "stvAshlar")]),
  ...courtAshlar(COURT, [120.8, 137], 0.475, 5.15, 3),
  // Automatic door switch on the last pilaster.
  on(COURT, [133.43, 133.77], 0.43, 0.56, 2.56, 0.23, "iron"),
  on(COURT, [133.42, 133.78], 0.44, 0.63, 2.79, 0.03, "slate"),
  // Dark lobby window by the corner column.
  ...glazing(COURT, [121.4, 124.7], 1.9, 3.1, 3, [2.1]),
  pane(COURT, [121.4, 124.7], 0.075, 1.9, 3.1, "garlandInside", 0.2, 0.9),
  // End wall: precast with one window a storey beside the bowed bay, glass doors and a tall stair window below.
  on(ENTRY, [-372.4, -360.4], 0, 0.06, CHEM.soffit, 20.6, "stvPrecast"),
  ...[0, 1, 2].flatMap((k) => [
    ...chemWindow({ ...ENTRY, at: 136.94 }, -370.3, upper(k) + 1.1, 2.3, k + 1, 0.14),
    pane({ ...ENTRY, at: 136.94 }, [-371.4, -369.2], 0.075, upper(k) + 1.1, 2.95, "stvGlass", 0.24, 0.5),
    ...[[-372.45, -371.45], [-369.15, -368.27]].map(([a, b]) => on(ENTRY, [a!, b!], 0, 0.2, upper(k), 3.95, "stvPrecast")),
  ]),
  ...BOW_STONE.flatMap(([a, b]) => [
    ...underlit([on(ENTRY, [-372.45, -368.27], 0, 0.32, a, 0.5, "stvPrecast")]),
    on(ENTRY, [-372.45, -368.27], 0, 0.25, a + 0.5, b - a - 0.5, "stvPrecast"),
  ]),
  ...bowSoffit,
  ...bowWindows,
  ...CHEMISTRY_ENTRY,
  // Low bench wall beside the doors: a thick weathered coping far over a set back brick base, splayed at its free end.
  brickBlock([-368.38, -368.04], [131.95, 136.7], 1, 0.98),
  { u: [-368.68, -367.86], w: [131.75, 136.74], y0: 1.98, h: 0.17, tone: "limestone", sit: { face: "+u", height: 0.45 } },
  { u: [-368.86, -368.04], w: [131.2, 132.1], y0: 1.98, h: 0.168, turn: 24, tone: "limestone" },
  // The taller wall across the west end of the rock bed.
  brickBlock([-372.6, -367.3], [118.4, 118.76], 1, 1.12),
  { u: [-372.7, -367.15], w: [118.27, 118.89], y0: 2.12, h: 0.16, tone: "limestone", sit: { face: "-w", height: 0.6 } },
  ...lamp(-368.4, 126.4, 1.6),
];

const chemNorth: Slab[] = [
  ...[0, 1, 2, 3].flatMap((k) => chemWindow(NORTH, 118.9, upper(k) + 1, 1.7, k)),
  // White louvre in the cut corner of the tan base, facing north east.
  { u: [-329.72, -329.58], w: [141.75, 143.35], y0: 1.7, h: 3.6, turn: 34.3, tone: "white" },
  ...Array.from({ length: 13 }, (_, i): Slab => ({ u: [-329.62, -329.52], w: [141.9, 143.2], y0: 1.85 + i * 0.26, h: 0.09, turn: 34.3, tone: "slate" })),
];

// Ground storey of the slab along the plaza and pocket court: concrete piers every 3 m with sloped heads, dark glass between.
export const STV_SLAB_PIER = 4.9;
// Beside the rock bed each bay is a precast frame with rounded corners round a dark pane, and brown vertical blinds stand behind it.
const BLINDS: Face = { axis: "u", at: -372.92, out: 1 };
const FRAME = { sill: 2.1, head: 4.3, post: 0.25, r: 0.4 };
const frontBox = (w: Span, y0: number, h: number, out = 0): Slab => ({ u: [-373.2, -372.5 + out], w, y0, h, tone: "stvPrecast" });
const framedBay = (w: number, i: number): Slab[] => {
  const a = w + FRAME.post, b = w + 3 - FRAME.post, n = 5, dh = FRAME.r / n;
  return [
    frontBox([w, w + 3], 0.8, FRAME.sill - 0.8), ...underlit([frontBox([w, w + 3], FRAME.head, STV_SLAB_PIER - FRAME.head)]),
    ...steps(0, n - 1, n - 1).flatMap((k) => {
      const reach = FRAME.r - Math.sqrt(FRAME.r ** 2 - (FRAME.r - (k + 0.5) * dh) ** 2);
      return [FRAME.head - (k + 1) * dh, FRAME.sill + k * dh].flatMap((y) => underlit([frontBox([a, a + reach], y, dh, -0.02), frontBox([b - reach, b], y, dh, -0.02)]));
    }),
    quad(BLINDS, [a, b], 0.01, FRAME.sill, FRAME.head - FRAME.sill, "zerfossBronze"),
    ...steps(a, b, 21).slice(0, 21).flatMap((x, j): Slab[] => (i * 5 + j * 3) % 7 === 1 || (j > 8 + (i % 3) * 3 && j < 12 + (i % 3) * 3 && j % 2) ? []
      : [quad(BLINDS, [x + 0.008, x + 0.112], 0.03, FRAME.sill + 0.05, FRAME.head - FRAME.sill - 0.1, (["zerfossStone", "zerfossPrecastDeep", "zerfossStone"] as const)[(i + (j >> 2)) % 3]!)]),
    pane(BLINDS, [a, b], 0.08, FRAME.sill, FRAME.head - FRAME.sill, "garlandInside", 0.18, 0.9),
    on(BLINDS, [a, b], 0.05, 0.14, FRAME.sill, 0.05, "iron"),
  ];
};
const slabNorth: Slab[] = steps(80.4, 140.4, 20).flatMap((w, i, all): Slab[] => {
  const framed = w > 116 && w < 137;
  return [
    { u: [-373.1, -372.5], w: [w - 0.28, w + 0.28], y0: -1, h: STV_SLAB_PIER + 1, tone: w > 113 ? "stvPrecast" : "towerConcrete" },
    ...(framed ? framedBay(w, i) : [0.42, 0.62].map((half, k): Slab => ({ u: [-373.1, -372.55], w: [w - half, w + half], y0: STV_SLAB_PIER - 0.5 + k * 0.25, h: 0.25, tone: "towerConcrete" }))),
    ...(i < all.length - 1 && !framed ? [{ u: [-374, -373.94] as Span, w: [w, w + 3] as Span, y0: 1.75, h: STV_SLAB_PIER - 1.95, tone: "stvGlass" as const }] : []),
  ];
});

export const STV_BEAMS: FittedBeam[] = [
  ...spiralRail(), ...WEST_BEAMS,
  // Carved leaves over the column at the turn into the pocket court and over the two beside the lecture hall doors.
  ...leafSprig(WEST_COLUMNS[0]!, -Math.PI / 2, 119.4), ...leafSprig(WEST_COLUMNS[1]!, Math.PI / 2, 119.4), ...leafSprig(WEST_COLUMNS[2]!, -Math.PI / 2, 119.4),
  ...westAprons,
];

const LIBRARY_GLASS_Y = -3.1;
// North reading bay, IMG_5734. The courtyard is on the -u side. Keep all eight
// chairs in the recess, behind one continuous pane and between the jambs.
function readingBay(): Slab[] {
  const wall: Face = { axis: "u", at: -338, out: -1 };
  const span: Span = [161, 178.7], floor = LIBRARY_GLASS_Y + 0.1;
  const divisions = steps(...span, 8);
  return [
    pane(wall, span, 0, floor, 0.35 - floor, "stvGlass", 0.29, 0.45),
    on(wall, span, -2, 0.08, 0.35, 1.1, "stvAggregate"),
    on(wall, span, -2, -0.08, -3.5, floor + 3.5, "slate"),
    on(wall, span, -0.08, 0.14, -3.5, floor + 3.53, "stvPrecast"),
    on(wall, span, -2.12, -1.88, floor, 0.35 - floor, "libraryDarkGlass"),
    on(wall, [159.4, 161], -2.12, -0.1, -3.5, 4.95, "towerConcrete"),
    on(wall, [178.7, 181], -2.12, -0.1, -3.5, 4.95, "towerConcrete"),
    ...divisions.map((w, i) => {
      const half = i % 4 ? 0.025 : 0.2;
      return on(wall, [Math.max(span[0], w - half), Math.min(span[1], w + half)], -0.12, i % 4 ? 0.06 : 0.4,
        floor, 0.35 - floor, i % 4 ? "iron" : "stvPrecast");
    }),
    ...divisions.slice(1).flatMap((end, i): Slab[] => {
      const c = (divisions[i]! + end) / 2, cushion: Span = [c - 0.4, c + 0.4];
      return [
        on(wall, cushion, -1.36, -1.22, floor + 0.36, 0.68, "recYellow"),
        on(wall, cushion, -1.26, -0.62, floor + 0.31, 0.13, "recYellow"),
        ...[-0.36, 0.36].map(d => on(wall, [c + d - 0.035, c + d + 0.035], -1.29, -0.66, floor, 0.58, "recYellow")),
        on(wall, [c - 0.34, c + 0.34], -0.85, -0.56, floor + 0.58, 0.045, "stripDeck"),
      ];
    }),
  ];
}
const libraryCourt: Slab[] = [
  // Bridge walls: straight on the south, turning in to the drum on the north.
  { u: [-352.65, -352.4], w: [159.2, 167.1], y0: 1.1, h: 1.45, tone: "stvAggregate" },
  { u: [-349.25, -349], w: [159.2, 166.35], y0: 1.1, h: 1.45, tone: "stvAggregate" },
  { u: [-349.72, -349.47], w: [166.15, 168.2], y0: 1.1, h: 1.45, turn: 22.8, tone: "stvAggregate" },
  ...[160.25, 162, 163.75, 165.5].flatMap((w): Slab[] => [-352.4, -349.3].map((u): Slab => ({ u: [u, u + 0.05], w: [w, w + 0.14], y0: 1.85, h: 0.32, tone: "iron" }))), // step lights
  // Red library sign at the head of the bridge.
  { u: [-353, -352.9], w: [158.55, 158.65], y0: 1, h: 2.35, tone: "iron" },
  { u: [-353.21, -352.69], w: [158.53, 158.6], y0: 2.5, h: 0.76, tone: "cupRed" },
  ...readingBay(),
  { u: [-346.6, -345.9], w: [166.6, 167.5], y0: LIBRARY_GLASS_Y, h: 0.05, tone: "iron" },
  { u: [-339.2, -337.6], w: [178.6, 180.6], y0: -3.4, h: 4.9, tone: "brick" },
];

/** Planter with a stone rim: eight brick sides and a cap. */
const planter = (u: number, w: number, g: number): Slab[] => Array.from({ length: 8 }, (_, i): Slab[] => {
  const a = i * 45, du = 0.95 * Math.cos(a * RAD), dw = 0.95 * Math.sin(a * RAD);
  return [
    brickBlock([u + du - 0.13, u + du + 0.13], [w + dw - 0.45, w + dw + 0.45], g - 0.3, 0.76, a),
    { u: [u + du - 0.26, u + du + 0.2], w: [w + dw - 0.49, w + dw + 0.49], y0: g + 0.46, h: 0.2, turn: a, tone: "limestone" },
  ];
}).flat();
/** Slatted picnic table with two benches on black legs. */
const picnic = (u: number, w: number, g: number, turn: number): Slab[] => {
  const c = Math.cos(turn * RAD), s = Math.sin(turn * RAD);
  const part = (across: number, half: number, y: number, h: number, long: number, tone: Tone, off = 0): Slab => {
    const cu = u + across * c - off * s, cw = w + across * s + off * c;
    return { u: [cu - half, cu + half], w: [cw - long, cw + long], y0: g + y, h, turn, tone };
  };
  return [
    part(0, 0.4, 0.7, 0.07, 1.1, "slate"),
    ...[-0.8, 0.8].map((o): Slab => ({ ...part(o, 0.17, 0.42, 0.06, 1.1, "slate"), sit: { face: o < 0 ? "+u" : "-u", height: 0.48 } })),
    ...[-0.8, 0.8].flatMap((k) => [part(0, 0.3, 0, 0.7, 0.03, "iron", k), part(-0.8, 0.12, 0, 0.42, 0.03, "iron", k), part(0.8, 0.12, 0, 0.42, 0.03, "iron", k)]),
  ];
};

// Bulbs strung over the plaza from the Chemistry band to black poles.
const STRINGS: { from: [number, number, number]; to: [number, number, number] }[] = [
  { from: [-358, 116.4, 6.4], to: [-360.5, 91.5, 5.4] },
  { from: [-350, 116.4, 6.4], to: [-352, 87.2, 5.4] },
  { from: [-342, 116.4, 6.4], to: [-343.5, 91.5, 5.4] },
];
const stringAt = ({ from, to }: (typeof STRINGS)[number], t: number): [number, number, number] =>
  [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t, from[2] + (to[2] - from[2]) * t - 1.1 * 4 * t * (1 - t)];
export const STV_LIGHT_WIRES: FittedBeam[] = STRINGS.flatMap((s) => steps(0, 1, 10).slice(1).map((t, i): FittedBeam => ({ from: stringAt(s, i / 10), to: stringAt(s, t), width: 0.02, depth: 0.02, tone: "iron" })));

const plaza: Slab[] = [
  ...PLAZA_WALL,
  ...STRINGS.flatMap((s): Slab[] => [
    { u: [s.to[0] - 0.06, s.to[0] + 0.06], w: [s.to[1] - 0.06, s.to[1] + 0.06], y0: 0.6, h: 4.85, tone: "iron" },
    ...steps(0.04, 0.96, 18).map((t): Slab => { const [u, w, y] = stringAt(s, t); return { u: [u - 0.06, u + 0.06], w: [w - 0.06, w + 0.06], y0: y - 0.17, h: 0.13, tone: "festoon" }; }),
  ]),
  ...planter(-346, 111.4, 1.64),
  { u: [-346.8, -345.2], w: [110.6, 112.2], y0: 1.35, h: 0.72, tone: "mulch" },
  ...steps(-344, -335.5, 6).flatMap((u) => bikePost(u, 111.6, 1.55, "u")),
  ...picnic(-349.5, 92.5, 1.2, 25),
  ...picnic(-354.5, 94.5, 1.25, 70),
  ...lamp(-341.6, 108.6, 1.5),
  ...lamp(-340.45, 93.1, 1.1),
];
/** Metal cafe tables on the plaza: grid position and paving height. */
export const STV_TABLES = ([[-346.5, 97.5, 1.2], [-347.8, 103.4, 1.35], [-353.5, 104.6, 1.4], [-359, 101.5, 1.45], [-345.2, 94.6, 1.15]] as const)
  .map(([u, w, y]) => ({ u, w, y, tone: "white" as const, cafe: true as const }));

export const STV_CHEM_SLABS: Slab[] = [
  ...chemWest, ...chemCourt, ...EAST_LOBBY, ...chemNorth, ...slabNorth, ...libraryCourt, ...plaza,
  ...lamp(-345.6, 158.5, 1.5), ...lamp(-333.4, 158.6, 1.5),
  // Walk past Mathematics: lamps, a drain grate and the bike posts.
  ...lamp(-326.6, 143.2, 1.5), ...lamp(-326.6, 126.5, 1.4),
  { u: [-328, -326.8], w: [139.4, 141.6], y0: 1.2, h: 0.55, tone: "stvPrecast" },
  { u: [-327.85, -326.95], w: [139.55, 141.45], y0: 1.7, h: 0.08, tone: "iron" },
  ...steps(124.4, 140.6, 13).flatMap((w) => bikePost(-321.4, w, 1.45, "w")),
];

// Black railings on the court walls, with the bridge left open.
export const STV_FENCES: Fence[] = [
  { points: [[-362.15, 181], [-362.15, 159.35], [-352.65, 159.35]], y: 1.6, height: 1.05, pitch: 0.17 },
  { points: [[-349, 159.35], [-344.45, 159.35], [-344.45, 160.85], [-337.85, 160.85], [-337.85, 178.85], [-344.45, 178.85], [-344.45, 181]], y: 1.6, height: 1.05, pitch: 0.17 },
];

const DECK = 1.5; // the library roof deck
const rect = (u: Span, w: Span): [number, number][] => [[u[0], w[0]], [u[1], w[0]], [u[1], w[1]], [u[0], w[1]]];
export const STV_PAVEMENTS: Pavement[] = [
  // One tan aggregate walk the whole way: along Chemistry, round the corner at Mathematics and west between the two buildings.
  { points: rect([-388, -319.8], [154.6, 157.8]), y: DECK, tone: "paving" },
  { points: [[-327.6, 153], [-320.4, 153], [-320.4, 154.6], [-328.2, 154.6]], y: DECK, tone: "paving" },
  { points: [[-325.6, 113.4], [-322.2, 113.4], [-322.2, 141.2], [-320.4, 141.2], [-320.4, 153], [-327.6, 153], [-326.4, 150.4], [-325.6, 147]], tone: "paving" },
  { points: rect([-322.2, -320.4], [122.6, 141.2]), tone: "paving" }, // bike posts
  { points: rect([-322.2, -320.4], [118.9, 122.6]), tone: "mulch" },
  { points: [[-333, 121.5], [-325.6, 118], [-325.6, 147], [-326.4, 150.4], [-328, 150.4], [-328, 146], [-330.8, 145], [-328.2, 140.5], [-328.4, 137], [-329.2, 133.5], [-330.2, 130], [-330.9, 126.5], [-331.2, 123]], tone: "mulch" },
  { points: [[-328.4, 150.4], [-326.4, 150.4], [-327.6, 153], [-328.2, 154.6], [-332.4, 154.6], [-332.4, 153.2], [-328.4, 153.2]], y: 1.52, tone: "mulch" }, // corner bed by the tan tower
  // Ivy strip between the walk and the court railing, open at the bridge, and the bed before Mathematics.
  { points: rect([-362.3, -352.9], [157.8, 159.2]), y: DECK, tone: "ivy" },
  { points: rect([-352.9, -348.7], [157.8, 159.2]), y: DECK, tone: "paving" },
  { points: rect([-348.7, -338], [157.8, 159.2]), y: DECK, tone: "ivy" },
  { points: rect([-344.3, -338], [159.2, 160.7]), y: DECK, tone: "ivy" },
  { points: rect([-338, -329], [157.8, 161.4]), y: DECK, tone: "ivy" },
  { points: bridge, y: DECK, tone: "plaza" }, // bridge floor
  // Red brick terrace before Mathematics.
  { points: [[-338, 161.4], [-329, 161.4], [-329, 157.8], [-319.5, 157.8], [-319.5, 170.6], [-305, 170.6], [-305, 180.6], [-338, 180.6]], y: DECK, tone: "redBrick" },
  { points: rect([-388, -372.5], [152.57, 154.6]), y: DECK, tone: "paving" },
  { points: rect([-372.5, -360.3], [153.3, 154.6]), y: DECK, tone: "paving" },
  // Splay the landing under the last riser, then run straight to the covered walk beneath Molecular Biology.
  { points: [
    spiralAt(STV_SPIRAL.outer, footAngle + 2), spiralAt(STV_SPIRAL.inner, footAngle + 2),
    [-350.5, 170.1], [-349.9, 170.8], [-349.9, 181], [-352.3, 181], [-352.3, 171.7],
  ], tone: "paving" },
  ...POCKET_PAVING, ...PLAZA_BEDS,
  // Mulch circles around the two plaza trees stand just above the paving.
  { points: ring(-352, 99, 1.65, 14), tone: "pineStraw", raise: [0.13, 0.13] },
  { points: ring(-357, 105, 1.4, 14), tone: "pineStraw", raise: [0.13, 0.13] },
  // Brick and aggregate under the west overhang, joining the plaza.
  { points: rect([-360.2, -353], [116.9, 120.8]), y: 1.6, tone: "redBrick" },
  { points: rect([-353, -348], [116.9, 119.6]), y: 1.6, tone: "paving" }, // aggregate panel before the lecture hall doors
  { points: rect([-353, -348], [119.6, 120.8]), y: 1.6, tone: "redBrick" },
  { points: rect([-348, -347], [116.9, 120.8]), y: 1.6, tone: "redBrick" },
  { points: rect([-347, -334], [116.9, 120.8]), y: 1.6, tone: "paving" },
  { points: [[-361, 107], [-348.3, 108.2], [-347.25, 111], [-347, 111.8], [-347, 116.9], [-361, 116.9]], tone: "redBrick" },
  { points: [[-372.4, 107], [-361, 107], [-361, 116.8], [-366.6, 118.6], [-372.4, 118.6]], tone: "paving" }, // on to the slab door
  { points: rect([-347, -334], [113.6, 116.9]), tone: "paving" },
  // Aggregate walks from the plaza opening past the round building.
  { points: [[-324.8, 75.9], [-321.6, 75.9], [-322.4, 113.4], [-325.6, 113.4]], tone: "paving" },
  { points: [[-344.4, 87.4], [-340.2, 92.2], [-325, 92.8], [-324.9, 87.2]], tone: "paving" },
];

// Mathematics, in metres above its own base (1.2 m over the complex). The south side has the same arcade as the north, seen in both walks.
const MATH_ARCADE = 3.8, MATH_BAY = 5.15, MATH_FLOOR = 0.42;
const MATH_SOUTH: Face = { axis: "u", at: -318, out: -1 };
const mathLine = (n: number): number => 119.2 + n * MATH_BAY;
type MathBay = "dark" | "sage" | "entry" | "brick" | "tan";
const MATH_BAYS: MathBay[] = ["dark", "sage", "sage", "sage", "dark", "dark", "entry", "brick", "tan", "tan"]; // west to east
export const STV_MATH_VOLUMES: Volume[] = [
  { ...box([-318, -307.3], [119.4, 170.5], MATH_ARCADE - 0.05), facade: "brick_stevenson_plain", floors: 1 },
  { ...box([-318.7, -305], [118.9, 171], 10.4, 7.4), facade: "brick_stevenson_top", floors: 1 },
];
export const STV_MATH_DOOR: FittedDoor = { u: -318, w: (mathLine(6) + mathLine(7)) / 2, y: MATH_FLOOR + 0.04, width: 2, height: 2.6, flip: true, glazed: true, storefront: true };
export const STV_MATH_DECK: Pavement = { points: rect([-320.3, -318], [118.9, 171]), y: MATH_FLOOR, tone: "paving", foundation: true };
export const STV_MATH_SLABS: Slab[] = [
  ...Array.from({ length: 11 }, (_, n): Slab[] => {
    const w = mathLine(n);
    return [
      { u: [-320, -319.4], w: [w - 0.3, w + 0.3], y0: -1.5, h: MATH_ARCADE + 1.5, tone: "stvPrecast" },
      { u: [-320, -319.4], w: [w - 0.3, w + 0.3], y0: 7.4, h: 3, tone: "stvPrecast" },
      { u: [-320.15, -319.95], w: [w - 0.2, w + 0.2], y0: MATH_ARCADE, h: 3.6, tone: "stvPrecast" },
      ...[MATH_ARCADE, 10.4].flatMap((top) => [0.43, 0.56, 0.69].map((half, k): Slab => ({ u: [-320.02, -319.35], w: [w - half, w + half], y0: top - (3 - k) * 0.18, h: 0.18, tone: "stvPrecast" }))),
    ];
  }).flat(),
  { u: [-320.2, -319.9], w: [118.9, 171], y0: 3.1, h: 0.7, tone: "stvPrecast" },
  ...MATH_BAYS.flatMap((kind, n): Slab[] => {
    const a = mathLine(n) + 0.02, b = mathLine(n + 1) - 0.02, span: Span = [a, b], h = MATH_ARCADE - 0.2 - MATH_FLOOR;
    if (kind === "sage") return [on(MATH_SOUTH, span, 0, 0.06, MATH_FLOOR, h, "stvSage")];
    if (kind === "brick") return [{ u: [-319.75, -319.45], w: [a + 0.28, b - 0.28], y0: -1, h: 4.1, tone: "brick" }];
    if (kind === "entry") return [on(MATH_SOUTH, span, 0, 0.04, MATH_FLOOR, h, "stadiumCharcoal")];
    if (kind === "tan") return [on(MATH_SOUTH, span, 0, 0.05, MATH_FLOOR, h, "stvAshlar"), on(MATH_SOUTH, [a + 1.2, b - 0.5], 0.05, 0.09, MATH_FLOOR + 0.3, 1.9, "stvGlass")];
    return [on(MATH_SOUTH, span, 0, 0.05, MATH_FLOOR, h, "stvGlass"), ...steps(a, b, 3).slice(1, 3).map((w) => on(MATH_SOUTH, [w - 0.04, w + 0.04], 0.05, 0.1, MATH_FLOOR, h, "iron"))];
  }),
];
