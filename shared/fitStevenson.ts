// Stevenson Center parts read from the user's two walkthrough videos (IMG_5732 and IMG_5734, 18 Dec 2026, filmed on a 0.5x lens)
// and the lidar roof grid (data/lidar/out/building-chm.json): the Chemistry fronts, the Mathematics south arcade, the library
// court with its spiral stair, the walk between the two buildings and the brick plaza. The construction fence in the video is left out.
// Grid 5.5 like the rest of the complex: u runs north, w runs east. Heights are metres above the building base.
import type { Boulder, Fence, FittedBeam, FittedDoor, FittedSign, Pavement, Slab, Volume } from "./buildingSpecs";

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
/** One Chemistry window: a wide light, a projecting shade bar, a short light above it, a white sill and a stone lintel. Some blinds are down. */
const chemWindow = (f: Face, c: number, y: number, width: number, seed: number): Slab[] => {
  const a: Span = [c - width / 2, c + width / 2], wide: Span = [a[0] - 0.1, a[1] + 0.1], low = 2.1, high = 0.75;
  const drop = [0, 1.6, 1, 1.95, 0.7][seed % 5]!;
  return [
    on(f, a, -0.1, 0.03, y, low + high + 0.1, "stvGlass"),
    ...(drop ? [on(f, [a[0] + 0.05, a[1] - 0.05], 0.02, 0.04, y + low - drop, drop, "stvBlind")] : []),
    on(f, [c - 0.03, c + 0.03], 0.03, 0.08, y, low, "white"),
    on(f, wide, 0, 0.13, y - 0.24, 0.24, "white"),
    on(f, a, 0, 0.32, y + low, 0.1, "white"),
    on(f, wide, 0, 0.11, y + low + high + 0.1, 0.17, "stvPrecast"),
  ];
};
/** The four window storeys over one bay: a pair in a precast panel, then three brick storeys of single windows. */
const chemBay = (f: Face, c: number, seed: number, half = 1.6): Slab[] => [
  on(f, [c - half - 1.05, c + half + 1.05], 0, 0.06, CHEM.floor, 4.2, "stvPrecast"),
  on(f, [c - 0.3, c + 0.3], 0.05, 0.2, CHEM.floor, 4.2, "stvPrecast"),
  ...[-1, 1].flatMap((s, i) => [0, 1, 2, 3].flatMap((k) => chemWindow(k ? f : { ...f, at: f.at + f.out * 0.08 }, c + s * (k ? half : half - 0.2), upper(k) + (k ? 1 : 1.2), k ? 1.7 : 2, seed * 3 + i + k * 2))),
];
/** The two step precast band over the ground storey. */
const chemBand = (f: Face, along: Span): Slab[] => [on(f, along, 0, 0.3, CHEM.soffit + 0.6, 0.95, "stvPrecast"), on(f, along, 0, 0.16, CHEM.soffit - 0.2, 0.8, "stvPrecast")];
/** Eight sided brick column on a pale base with a stone head. */
const chemColumn = (u: number, w: number, top: number): Volume[] => [
  prism(ring(u, w, 1.06, 8, 22.5), 0.6, 2.1, { solidWall: "stvPrecast", roofColor: "membrane" }),
  prism(ring(u, w, 0.97, 8, 22.5), 2.1, top - 0.8, { solidWall: "brick" }),
  prism(ring(u, w, 1.06, 8, 22.5), top - 0.8, top, { solidWall: "stvPrecast" }),
];

const WEST: Face = { axis: "w", at: 116.8, out: -1 }, HALL: Face = { axis: "w", at: 120.8, out: -1 };
const COURT: Face = { axis: "u", at: -360.3, out: -1 }, ENTRY: Face = { axis: "w", at: 137, out: -1 };
const EAST: Face = { axis: "w", at: 154.6, out: 1 }, EAST_GROUND: Face = { axis: "w", at: 154.3, out: 1 };
const NORTH: Face = { axis: "u", at: -334, out: 1 };
const WEST_LINES = steps(-360.3, -334, 4); // column lines of the four west bays
const WEST_COLUMNS = WEST_LINES.map((u, i) => (i === 0 ? u + 1 : i === 4 ? u - 1 : u));

// The bowed glass bay over the Chemistry entrance, on the end wall of the pocket court. Lidar stops it near 22 m.
const BOW: Span = [-367.9, -360.6];
const bowAt = (t: number, out: number): [number, number] => [BOW[0] + (BOW[1] - BOW[0]) * t, 137 - 0.3 - out - 1.25 * Math.sin(Math.PI * t)];
const bowPlan = (out: number): [number, number][] => [[BOW[0], 137.2], ...steps(0, 1, 10).map((t) => bowAt(t, out)), [BOW[1], 137.2]];
const BOW_GLASS: Span[] = [[8, 11.9], [13, 16.9], [18, 21.6]];
const BOW_STONE: Span[] = [[6.2, 8], [11.9, 13], [16.9, 18], [21.6, 22.7]];

// Low tan base under the set back north face: lidar has it at 7 m, following the bow on the floor plan, with a cut north east corner.
const NORTH_BASE: [number, number][] = [[-334, 122.4], [-331.4, 123.2], [-331.1, 126.5], [-330.4, 130], [-329.4, 133.5], [-328.6, 137], [-328.4, 140.5], [-331.2, 144.6], [-331.2, 146], [-334, 146]];

// Upper parts of the east block along the walk, south to north.
const EAST_PARTS: { u: Span; facade: string; bays: number }[] = [
  { u: [-389, -372], facade: "brick_stevenson_plain", bays: 3 },
  { u: [-372, -362], facade: "concrete_stevenson_chem", bays: 2 },
  { u: [-362, -334], facade: "brick_stevenson_plain", bays: 5 },
];
const eastBays = (p: (typeof EAST_PARTS)[number]): Span[] => { const s = steps(p.u[0], p.u[1], p.bays); return s.slice(1).map((b, i): Span => [s[i]!, b]); };

export const STV_CHEM_VOLUMES: Volume[] = [
  // Chemistry: the ground storey stands 4 m back under the west overhang.
  { ...box([-360.3, -334], [120.8, 148], CHEM.soffit), solidWall: "stvAshlar" },
  { ...box([-360.3, -334], [116.8, 148], CHEM.brickTop, CHEM.soffit), facade: "brick_stevenson_plain", floors: 5 },
  { ...box([-360.1, -334.2], [117.05, 148], CHEM.louvreTop, CHEM.brickTop), solidWall: "stadiumCharcoal" },
  { ...box([-361, -333.5], [116, 148], CHEM.west, CHEM.louvreTop), solidWall: "white", roofColor: "membrane" },
  // White crown behind the west roof units, lidar plateau 38.
  { ...box([-361, -333.6], [121.8, 148], 38, CHEM.west), solidWall: "white", roofColor: "membrane" },
  ...[-360, -353, -346, -339].map((u): Volume => ({ ...box([u - 1.6, u + 2.4], [118, 121.4], 36, CHEM.west), solidWall: "white", roofColor: "membrane" })),
  ...WEST_COLUMNS.flatMap((u) => chemColumn(u, 119.4, 5.7)),
  // Set back north face over the low tan base.
  { ...box([-334, -333.3], [121, 134], CHEM.west, CHEM.floor), facade: "concrete_stevenson_chem", floors: 5 },
  { ...box([-334, -330.4], [134, 146], CHEM.west, CHEM.floor), facade: "concrete_stevenson_chem", floors: 5 },
  prism(NORTH_BASE, 0, 7, { solidWall: "stvAshlar", roofColor: "membrane", coping: true }),
  // End wall of the pocket court and the bowed bay on it.
  { ...box([-372.5, -360.3], [137, 148], CHEM.soffit), solidWall: "stvPrecast" },
  { ...box([-372.5, -360.3], [137, 148], 27.2, CHEM.soffit), facade: "brick_stevenson_plain", floors: 4 },
  ...BOW_STONE.map(([a, b]) => prism(bowPlan(0.2), a, b, { solidWall: "stvPrecast", roofColor: "membrane" })),
  ...BOW_GLASS.map(([a, b]) => prism(bowPlan(0), a, b, { solidWall: "garlandGlass" })),
  ...BOW_GLASS.map(([a]) => prism(bowPlan(0.05), a + 1.2, a + 1.3, { solidWall: "white" })),
  // East block along the walk: a glazed ground storey, then the brick and concrete parts over it.
  { ...box([-389, -334], [148, 154.3], 6.8), solidWall: "stvPrecast" },
  ...EAST_PARTS.map(({ u, facade }): Volume => ({ ...box(u, [148, 154.6], CHEM.east, 6.8), facade, floors: 5, bayWidth: 3.6 })),
  { ...box([-362, -333.9], [148, 153], CHEM.west, CHEM.east), solidWall: "white", roofColor: "membrane" },
  ...chemColumn(-333.5, 154, CHEM.soffit), // rounded brick corner at the turn of the walk
  // Drum of the spiral stair and the bridge landing that meets it.
  prism(ring(-350.8, 169, 1.1, 24), -3.4, 2.62, { solidWall: "stvAggregate" }),
  prism(ring(-350.8, 169, 1.17, 24), 2.68, 2.85, { solidWall: "stvAggregate" }),
  prism(ring(-350.8, 169, 1.04, 24), 2.6, 2.7, { solidWall: "stadiumCharcoal" }), // shadow groove under the rim
  prism([[-352.4, 159.2], [-349.2, 159.2], [-349.2, 166.4], [-350.1, 168.1], [-351.4, 168.2], [-352.35, 167]], 1.1, 1.47, { solidWall: "stvAggregate" }),
];

export const STV_CHEM_DOORS: FittedDoor[] = [
  // Stevenson Center Lecture Hall, two pairs under the west overhang.
  ...[-349.3, -351.7].map((u): FittedDoor => ({ name: "Stevenson Center Lecture Hall", u, w: 120.8, y: 1.66, width: 1.8, height: 2.9, axis: "w", flip: true, glazed: true, storefront: "double" })),
  // Chemistry Building, two pairs under the bowed bay.
  ...[-362.4, -366.1].map((u): FittedDoor => ({ name: "Chemistry Building", u, w: 137, y: 1.76, width: 1.8, height: 2.6, axis: "w", flip: true, glazed: true, storefront: "double" })),
  // Small glazed door in the tan stair tower, on the walk to Mathematics.
  { name: "Chemistry Building", u: -328.4, w: 148.4, y: 1.6, width: 1.3, height: 2.6, glazed: true, storefront: "double" },
  // Dark door in the ground storey of the slab, across the rock bed.
  { u: -374, w: 115.4, y: 1.8, width: 2, height: 2.4, glazed: true, storefront: true },
];

export const STV_SIGNS: FittedSign[] = [
  { u: -350.5, w: 120.7, y0: 4.84, width: 3.7, height: 0.82, fontScale: 1.5, axis: "w", flip: true, text: "STEVENSON CENTER", subtitle: "LECTURE HALL", bg: "#cdb48c", fg: "#3b2c1e" },
  { u: -362.4, w: 136.86, y0: 4.42, width: 2.3, height: 0.34, axis: "w", flip: true, text: "CHEMISTRY BUILDING", bg: "#2c363d", fg: "#f4f3ee" },
  { u: -352.95, w: 158.5, y0: 2.5, width: 0.95, height: 0.75, axis: "w", flip: true, text: "STEVENSON LIBRARY", subtitle: "Science and Engineering", bg: "#8d1420", fg: "#ffffff" },
  { u: -349.36, w: 165.6, y0: 1.95, width: 0.5, height: 0.3, axis: "u", flip: true, text: "ASCENSION", subtitle: "Cast bronze, 2000", bg: "#2b2119", fg: "#d9a86a" },
];

/** River rocks heaped in the bed of the pocket court. */
export const STV_BOULDERS: Boulder[] = Array.from({ length: 95 }, (_, i): Boulder => {
  const a = (i * 0.618) % 1, w = 119.4 + ((i * 0.4142) % 1) * 17, s = 0.55 + ((i * 0.733) % 1) * 0.45;
  return { u: -372 + a * (w < 129.5 ? 5.2 : 3.4), w, size: [s, s * 0.8, s * 0.62], turn: (i * 47) % 180, kind: i % 3 ? "sandstone" : "granite", seed: 60 + i };
});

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
  ];
};
const chemWest: Slab[] = [
  ...WEST_LINES.slice(1).flatMap((b, i) => chemBay(WEST, (WEST_LINES[i]! + b) / 2, i)),
  ...chemBand(WEST, [-360.6, -333.7]),
  // A bracket on the band over every column, and the beam that runs back to the column head.
  ...WEST_COLUMNS.flatMap((u) => [on(WEST, [u - 0.5, u + 0.5], -0.3, 0.5, CHEM.soffit - 0.55, 1.5, "stvPrecast"), { u: [u - 0.35, u + 0.35] as Span, w: [117, 120.7] as Span, y0: 5.7, h: 0.85, tone: "stvPrecast" as const }]),
  // Louvre posts under the cornice.
  ...steps(-360, -334.3, 26).map((u) => on({ ...WEST, at: 117.05 }, [u - 0.05, u + 0.05], 0, 0.12, CHEM.brickTop, 2.3, "white")),
  ...[30.1, 30.7, 31.3].map((y) => on({ ...WEST, at: 117.05 }, [-360.1, -334.2], 0, 0.06, y, 0.16, "slate")),
  // Under the overhang, north to south: a tan wall with a dark doorway, a glazed bay, the lecture hall doors and a second glazed bay.
  on(HALL, [-338.6, -337.1], 0, 0.05, 1.5, 2.4, "stvGlass"),
  ...glazing(HALL, [-346.1, -341.6], 1.9, 3, 4, [0.6, 2.1]),
  ...glazing(HALL, [-353, -348], 1.66, 3.1, 4, []),
  ...glazing(HALL, [-359, -354.6], 1.9, 3, 4, [0.6, 2.1]),
  { u: [-358.6, -356.8], w: [120, 120.5], y0: 1.95, h: 0.1, tone: "slate", sit: { face: "-w", height: 0.45 } },
  { u: [-358.4, -357], w: [120.1, 120.4], y0: 1.55, h: 0.4, tone: "iron" },
  ...[-355.9, -355].map((u): Slab => ({ u: [u, u + 0.75], w: [119.9, 120.6], y0: 1.5, h: 1.2, tone: "slate" })),
];

const chemCourt: Slab[] = [
  // Court side of Chemistry: precast above, blank tan panels between pilasters below.
  on(COURT, [121.2, 137], 0, 0.06, 7.8, 21, "stvPrecast"),
  ...chemBand(COURT, [116.5, 136.9]),
  ...[125.2, 129.6, 133.6].map((w) => on(COURT, [w - 0.35, w + 0.35], 0, 0.3, 0.9, 5.5, "stvPrecast")),
  ...glazing(COURT, [121.4, 124.7], 1.9, 3.1, 3, [2.1]),
  ...[0, 1, 2, 3].flatMap((k) => [119, 123.9, 128.9, 133.5].flatMap((w, i) => chemWindow({ ...COURT, at: i ? -360.36 : -360.3 }, w, upper(k) + 1.1, i ? 2.5 : 1.4, k + i * 2))),
  // End wall: precast with one window a storey beside the bowed bay, glass doors and a tall stair window below.
  on(ENTRY, [-372.4, -360.4], 0, 0.06, CHEM.soffit, 20.6, "stvPrecast"),
  ...[0, 1, 2].flatMap((k) => chemWindow({ ...ENTRY, at: 136.94 }, -370.2, upper(k) + 1.1, 2.3, k + 1)),
  ...BOW_GLASS.flatMap(([a, b]) => steps(0, 1, 8).map((t): Slab => {
    const [u, w] = bowAt(t, 0.02);
    return { u: [u - 0.05, u + 0.05], w: [w - 0.05, w + 0.05], y0: a, h: b - a, tone: "white" };
  })),
  ...glazing(ENTRY, [-364, -360.8], 1.76, 3.8, 3, [2.6]),
  ...glazing(ENTRY, [-367.7, -364.6], 1.76, 3.8, 3, [2.6]),
  ...glazing(ENTRY, [-372, -368.5], 1.9, 3.6, 3, [0.9, 2.1]),
  // Low brick wall beside the doors, the rock bed behind it and the lamp in the bed.
  { u: [-368.4, -368], w: [131.6, 136.6], y0: 1, h: 1.2, brick: true, tone: "brick" },
  { u: [-368.5, -367.9], w: [131.5, 136.7], y0: 2.2, h: 0.13, tone: "stvPrecast", sit: { face: "+u", height: 0.6 } },
  ...lamp(-368.4, 126.4, 1.6),
];

const chemEast: Slab[] = [
  ...EAST_PARTS.flatMap(eastBays).flatMap(([a, b]): Slab[] => {
    const span: Span = [a + 0.5, b - 0.5];
    return [
      on(EAST_GROUND, span, 0, 0.2, 0.9, 1, "stvPrecast"), // sill course
      ...glazing(EAST_GROUND, span, 1.9, 3, 3, [0.7, 2.1]),
      on(EAST_GROUND, span, 0.02, 0.05, 1.98, 0.64, "white"), // pale panels under the glass
      on(EAST_GROUND, span, 0, 0.6, 4.9, 0.3, "stvPrecast"), // projecting shelf
      on(EAST_GROUND, span, -0.1, 0.03, 5.2, 1.2, "stvGlass"), // dark strip window over it
    ];
  }),
  ...EAST_PARTS.flatMap((p) => steps(p.u[0], p.u[1], p.bays).slice(p === EAST_PARTS[0] ? 0 : 1)).filter((u) => u < -334.5).map((u) => on(EAST, [u - 0.5, u + 0.5], -0.35, 0.45, 0.9, 6, "stvPrecast")),
  on(EAST, [-389, -334], 0, 0.25, 6.8, 1.2, "stvPrecast"),
  ...EAST_PARTS.filter((p) => p.facade === "brick_stevenson_plain").flatMap(eastBays).flatMap(([a, b], i) => chemBay(EAST, (a + b) / 2, i + 2, 1.4)),
];

const chemNorth: Slab[] = [
  ...[0, 1, 2, 3].flatMap((k) => chemWindow(NORTH, 118.9, upper(k) + 1, 1.7, k)),
  // White louvre in the cut corner of the tan base, facing north east.
  { u: [-329.72, -329.58], w: [141.75, 143.35], y0: 1.7, h: 3.6, turn: 34.3, tone: "white" },
  ...Array.from({ length: 13 }, (_, i): Slab => ({ u: [-329.62, -329.52], w: [141.9, 143.2], y0: 1.85 + i * 0.26, h: 0.09, turn: 34.3, tone: "slate" })),
];

// Ground storey of the slab along the plaza and pocket court: concrete piers every 3 m with sloped heads, dark glass between.
export const STV_SLAB_PIER = 4.9;
const slabNorth: Slab[] = steps(80.4, 140.4, 20).flatMap((w, i, all): Slab[] => [
  { u: [-373.1, -372.5], w: [w - 0.28, w + 0.28], y0: -1, h: STV_SLAB_PIER + 1, tone: "towerConcrete" },
  ...[0.42, 0.62].map((half, k): Slab => ({ u: [-373.1, -372.55], w: [w - half, w + half], y0: STV_SLAB_PIER - 0.5 + k * 0.25, h: 0.25, tone: "towerConcrete" })),
  ...(i < all.length - 1 ? [{ u: [-374, -373.94] as Span, w: [w, w + 3] as Span, y0: 1.75, h: STV_SLAB_PIER - 1.95, tone: "stvGlass" as const }] : []),
]);

// Library court and spiral stair. The stair makes one turn down round a concrete drum (OSM 764482809 and 764482810, and the tread angles in the video).
export const STV_SPIRAL = { u: -350.8, w: 169, inner: 1.1, outer: 2.5, top: 1.5, from: 229, sweep: -289, drum: false, smoothCheek: true, tone: "stvAggregate", treadTone: "stvPrecast" } as const;
const spiralAt = (r: number, a: number): [number, number] => [STV_SPIRAL.u + r * Math.cos(a * RAD), STV_SPIRAL.w + r * Math.sin(a * RAD)];
export const STV_BEAMS: FittedBeam[] = steps(0, 1, 20).slice(1).map((t, i): FittedBeam => {
  const at = (f: number): [number, number, number] => [...spiralAt(1.19, STV_SPIRAL.from + 20 + (STV_SPIRAL.sweep - 20) * f), 2.4 - 4.6 * f];
  return { from: at(i / 20), to: at(t), width: 0.06, depth: 0.05, tone: "iron" };
});

const LIBRARY_GLASS_Y = -3.1;
const libraryCourt: Slab[] = [
  // Bridge walls: straight on the south, turning in to the drum on the north.
  { u: [-352.65, -352.4], w: [159.2, 167.1], y0: 1.1, h: 1.45, tone: "stvAggregate" },
  { u: [-349.25, -349], w: [159.2, 166.35], y0: 1.1, h: 1.45, tone: "stvAggregate" },
  { u: [-349.72, -349.47], w: [166.15, 168.2], y0: 1.1, h: 1.45, turn: 22.8, tone: "stvAggregate" },
  ...[160.6, 162.6, 164.6].flatMap((w): Slab[] => [-352.4, -349.3].map((u): Slab => ({ u: [u, u + 0.05], w: [w, w + 0.14], y0: 1.85, h: 0.32, tone: "copperGreen" }))), // step lights
  // Red library sign at the head of the bridge.
  { u: [-353, -352.9], w: [158.55, 158.65], y0: 1, h: 2.35, tone: "iron" },
  { u: [-353.42, -352.48], w: [158.53, 158.6], y0: 2.5, h: 0.75, tone: "cupRed" },
  // Yellow reading chairs along the north glass, a drain in the lawn and the brick pier at the north east corner.
  ...steps(162.3, 176.9, 7).flatMap((w): Slab[] => [
    { u: [-338.14, -338.02], w: [w - 0.38, w + 0.38], y0: LIBRARY_GLASS_Y + 0.4, h: 0.55, tone: "recYellow" },
    { u: [-338.4, -338.05], w: [w - 0.38, w + 0.38], y0: LIBRARY_GLASS_Y + 0.35, h: 0.1, tone: "recYellow" },
  ]),
  { u: [-346.6, -345.9], w: [166.6, 167.5], y0: LIBRARY_GLASS_Y, h: 0.05, tone: "iron" },
  { u: [-339.2, -337.6], w: [178.6, 180.6], y0: -3.4, h: 4.9, tone: "brick" },
];

/** Planter with a stone rim: eight brick sides and a cap. */
const planter = (u: number, w: number, g: number): Slab[] => Array.from({ length: 8 }, (_, i): Slab[] => {
  const a = i * 45, du = 0.95 * Math.cos(a * RAD), dw = 0.95 * Math.sin(a * RAD);
  return [
    { u: [u + du - 0.15, u + du + 0.15], w: [w + dw - 0.42, w + dw + 0.42], y0: g - 0.3, h: 0.8, turn: a, tone: "brick" },
    { u: [u + du - 0.2, u + du + 0.2], w: [w + dw - 0.45, w + dw + 0.45], y0: g + 0.5, h: 0.16, turn: a, tone: "stvPrecast" },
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
  ...STRINGS.flatMap((s): Slab[] => [
    { u: [s.to[0] - 0.06, s.to[0] + 0.06], w: [s.to[1] - 0.06, s.to[1] + 0.06], y0: 0.6, h: 4.85, tone: "iron" },
    ...steps(0.04, 0.96, 18).map((t): Slab => { const [u, w, y] = stringAt(s, t); return { u: [u - 0.06, u + 0.06], w: [w - 0.06, w + 0.06], y0: y - 0.17, h: 0.13, tone: "festoon" }; }),
  ]),
  ...planter(-346, 111.4, 1.5),
  ...steps(-344, -335.5, 6).flatMap((u) => bikePost(u, 111.6, 1.55, "u")),
  ...picnic(-349.5, 92.5, 1.2, 25),
  ...picnic(-354.5, 94.5, 1.25, 70),
  ...lamp(-341.6, 108.6, 1.5),
  ...lamp(-340.4, 89.4, 1),
];
/** Metal cafe tables on the plaza: grid position and paving height. */
export const STV_TABLES = ([[-346.5, 97.5, 1.2], [-347.8, 103.4, 1.35], [-353.5, 104.6, 1.4], [-359, 101.5, 1.45], [-345.2, 94.6, 1.15]] as const)
  .map(([u, w, y]) => ({ u, w, y, tone: "white" as const, cafe: true as const }));

export const STV_CHEM_SLABS: Slab[] = [
  ...chemWest, ...chemCourt, ...chemEast, ...chemNorth, ...slabNorth, ...libraryCourt, ...plaza,
  ...lamp(-345.6, 158.5, 1.5), ...lamp(-333.4, 158.6, 1.5), ...lamp(-366, 158.4, 1.5),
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
  { points: rect([-371, -352.9], [157.8, 159.2]), y: DECK, tone: "ivy" },
  { points: rect([-352.9, -348.7], [157.8, 159.2]), y: DECK, tone: "paving" },
  { points: rect([-348.7, -338], [157.8, 159.2]), y: DECK, tone: "ivy" },
  { points: rect([-344.3, -338], [159.2, 160.7]), y: DECK, tone: "ivy" },
  { points: rect([-338, -329], [157.8, 161.4]), y: DECK, tone: "ivy" },
  { points: [[-352.4, 159.2], [-349.25, 159.2], [-349.25, 166.4], [-350.1, 168], [-351.4, 168.1], [-352.35, 167]], y: DECK, tone: "plaza" }, // bridge floor
  // Red brick terrace before Mathematics.
  { points: [[-338, 161.4], [-329, 161.4], [-329, 157.8], [-319.5, 157.8], [-319.5, 170.6], [-305, 170.6], [-305, 180.6], [-338, 180.6]], y: DECK, tone: "redBrick" },
  { points: rect([-388, -371], [157.8, 159]), y: DECK, tone: "redBrick" },
  // From the foot of the spiral round to the underpass, across the lawn.
  { points: [...steps(-85, 88, 12).map((a) => spiralAt(4.1, a)), ...steps(88, -85, 12).map((a) => spiralAt(2.68, a))], tone: "paving" },
  { points: rect([-352.3, -349.9], [171.7, 181]), tone: "paving" },
  // Pocket court: the walk to the Chemistry doors with its brick strip.
  { points: [[-366.6, 116.8], [-360.4, 116.8], [-360.4, 137], [-368, 137], [-368, 131], [-366.6, 129.5]], tone: "paving" },
  { points: rect([-372.3, -366.6], [118.6, 129.5]), tone: "mulch" },
  { points: [[-366.6, 129.5], [-368, 131], [-368, 137], [-372.3, 137], [-372.3, 129.5]], tone: "mulch" },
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
