import type { GardenWall, GardenWallKind, Pavement, PavingBond, PavingCourse, Slab, Stair } from "../buildingSpecs";
import type { GardenPart } from "./site";

// Garland rock garden: walk, terraces, planter walls, steps and the ground of the beds.
// Heights called "level" are above Garland's building base, which sits at terrain height 0.34 (the lowest footprint corner).
type P = [number, number];
type Curve = (u: number) => number;
const BASE = 0.34;
const level = (world: number): number => world - BASE;
const rounded = (points: P[]): P[] => points.map(([u, w]): P => [Math.round(u * 1000) / 1000, Math.round(w * 1000) / 1000]);

// ---- The walk ----
// Survey rows [u, west edge w, east edge w], including the edge bands.
const WALK: [number, number, number][] = [
  [-211, 158.8, 162.2], [-208.4, 158.8, 162.2], [-203, 158.8, 162], [-200, 158.6, 162.08], [-196.9, 159.9, 162.4], [-192.7, 161, 163.5], [-189.1, 162.1, 164.1],
  [-186, 162.4, 164.5], [-181, 162.2, 164.6], [-178, 161.4, 164.5], [-176.4, 161, 164.1], [-171.7, 159.5, 162.9], [-167.5, 158.7, 161.7],
  [-164.3, 158.5, 161.3], [-161.7, 158.6, 161.3], [-159.3, 158.7, 161.6], [-156.1, 159.2, 162.1], [-152.9, 159.5, 162.3], [-149.7, 159.2, 162],
  [-147, 158.6, 161.3], [-142.8, 156, 159.7], [-140.1, 154.7, 158.1], [-137.4, 153, 156], [-134, 151.2, 154], [-131, 149.6, 152.2],
];
/** Hermite curve through the survey points, averaged over a couple of meters so the edge has no kinks. */
function edge(side: 1 | 2): Curve {
  const knots = WALK.map((row): P => [row[0], row[side]]);
  const slope = knots.map((_, i) => {
    const a = knots[Math.max(0, i - 1)]!, b = knots[Math.min(knots.length - 1, i + 1)]!;
    return (b[1] - a[1]) / (b[0] - a[0]);
  });
  const raw: Curve = (u) => {
    let i = 0;
    while (i < knots.length - 2 && u > knots[i + 1]![0]) i++;
    const [u0, w0] = knots[i]!, [u1, w1] = knots[i + 1]!, h = u1 - u0, t = Math.min(1, Math.max(0, (u - u0) / h));
    return w0 * (1 + 2 * t) * (1 - t) ** 2 + h * slope[i]! * t * (1 - t) ** 2 + w1 * t * t * (3 - 2 * t) + h * slope[i + 1]! * t * t * (t - 1);
  };
  return (u) => [-1.2, -0.8, -0.4, 0, 0.4, 0.8, 1.2].reduce((sum, d) => sum + raw(u + d), 0) / 7;
}
export const WALK_WEST = edge(1), WALK_EAST = edge(2);
export const WALK_ENDS: P = [-208.4, -134];
const inset = (c: Curve, d: number): Curve => (u) => c(u) + d * Math.hypot(1, (c(u + 0.2) - c(u - 0.2)) / 0.4);
const STEP = 1; // chord error under 2 cm on the tightest bend
function sample(c: Curve, u0: number, u1: number): P[] {
  const n = Math.max(1, Math.ceil(Math.abs(u1 - u0) / STEP));
  return Array.from({ length: n + 1 }, (_, i): P => { const u = u0 + (u1 - u0) * i / n; return [u, c(u)]; });
}
const between = (west: Curve, east: Curve, u0: number, u1: number): P[] => [...sample(west, u0, u1), ...sample(east, u1, u0)];
const flat = (w: number): Curve => () => w;

const BAND = 0.3, ROW = 0.16; // buff edge band and the row of pavers laid along it
const CROSS = 0.3; // bands across the walk
const BAY_W: P = [-179.55, -176.25], BAY_E: P = [-164.55, -161.55]; // bench bays, paved beside the walk between their two bands
const BAY_W_EDGE = 160.1, BAY_E_EDGE = 163;
const NOOK: P = [-186, -184.8], DOOR: P = [-153.2, -152.1], PATH: P = [-147.8, -145.7];
const PLANTER_S = -200.3, LOWER_N = -202.35, PLANTER2_N = -179.55;

// What the west edge meets, south to north: a wall face, a bed (edge band) or more paving.
type EdgeKind = "wall" | "band" | "open";
const WEST: [number, number, EdgeKind][] = [
  [WALK_ENDS[0], LOWER_N, "wall"], [LOWER_N, PLANTER_S, "open"], [PLANTER_S, NOOK[0], "wall"], [NOOK[0], NOOK[1], "open"], [NOOK[1], PLANTER2_N, "wall"],
  [PLANTER2_N, BAY_W[1], "open"], [BAY_W[1], DOOR[0], "band"], [DOOR[0], DOOR[1], "open"], [DOOR[1], PATH[0], "band"], [PATH[0], PATH[1], "open"], [PATH[1], WALK_ENDS[1], "band"],
];
const EAST: [number, number, EdgeKind][] = [[WALK_ENDS[0], BAY_E[0], "band"], [BAY_E[0], BAY_E[1], "open"], [BAY_E[1], -138.6, "band"], [-138.6, WALK_ENDS[1], "open"]];
const margin: Record<EdgeKind, number> = { wall: ROW + 0.01, band: BAND + ROW + 0.01, open: 0 };

const pavements: Pavement[] = [], courses: PavingCourse[] = [], walls: GardenWall[] = [], slabs: Slab[] = [], stairs: Stair[] = [];
const paved = (points: P[]): void => { pavements.push({ points: rounded(points), tone: "gardenPaving" }); };
const bed = (tone: "pineStraw" | "leafLitter" | "sedgeLawn" | "planterSoil", points: P[], raise?: P): void => {
  pavements.push(raise ? { points: rounded(points), tone, raise } : { points: rounded(points), tone });
};
const field = (bond: PavingBond, points: P[], y?: number): void => { courses.push(y === undefined ? { points: rounded(points), bond } : { points: rounded(points), bond, y }); };
const row = (bond: PavingBond, width: number, points: P[]): void => { courses.push({ points: rounded(points), bond, width }); };

paved(between(WALK_WEST, WALK_EAST, ...WALK_ENDS));
for (const [side, edgeOf, runs] of [[1, WALK_WEST, WEST], [-1, WALK_EAST, EAST]] as const) for (const [u0, u1, kind] of runs) {
  if (kind === "open") continue;
  if (kind === "band") row("band", BAND, sample(inset(edgeOf, side * BAND / 2), u0, u1));
  row("edge", ROW, sample(inset(edgeOf, side * (margin[kind] - ROW / 2)), u0, u1));
}
// Fields of pavers, split where a crossing band or the edge treatment changes. The bond runs on the grid through every split.
const bands = [BAY_W[0] + CROSS / 2, BAY_W[1] - CROSS / 2, BAY_E[0] + CROSS / 2, BAY_E[1] - CROSS / 2];
const cuts = [...new Set([...WEST, ...EAST].flatMap(([a, b]) => [a, b]).concat(bands.flatMap((u) => [u - CROSS / 2, u + CROSS / 2])))].sort((a, b) => a - b);
const kindAt = (runs: [number, number, EdgeKind][], u: number): EdgeKind => runs.find(([a, b]) => u >= a && u < b)?.[2] ?? "open";
cuts.slice(1).forEach((u1, i) => {
  const u0 = cuts[i]!, mid = (u0 + u1) / 2;
  if (u1 - u0 < 1e-6) return;
  const inWest = mid > BAY_W[0] && mid < BAY_W[1], inEast = mid > BAY_E[0] && mid < BAY_E[1];
  if (bands.some((u) => Math.abs(mid - u) < CROSS / 2)) return;
  field(inWest || inEast ? "running" : "herringbone", between(
    inWest ? flat(BAY_W_EDGE) : inset(WALK_WEST, margin[kindAt(WEST, mid)]),
    inEast ? flat(BAY_E_EDGE - BAND - 0.01) : inset(WALK_EAST, -margin[kindAt(EAST, mid)]), u0, u1));
});
for (const u of bands) {
  const west = u < -170, from = west ? BAY_W_EDGE : WALK_WEST(u) + BAND, to = west ? WALK_EAST(u) - BAND : BAY_E_EDGE;
  row("band", CROSS, [[u, from], [u, to]]);
}
row("band", BAND, [[BAY_E[0] + CROSS, BAY_E_EDGE - BAND / 2], [BAY_E[1] - CROSS, BAY_E_EDGE - BAND / 2]]);
paved(between(flat(157.5), WALK_WEST, LOWER_N, PLANTER_S)); // foot of the terrace stair
field("herringbone", between(flat(157.5), WALK_WEST, LOWER_N, PLANTER_S));
paved(between(flat(BAY_W_EDGE), WALK_WEST, ...BAY_W));
paved(between(WALK_EAST, flat(BAY_E_EDGE), ...BAY_E));

// ---- Side paths ----
const WALL = 157; // east face of the red wing and the pavilion
const TH = 0.45; // planter wall thickness
// Nook between the two planters, wider toward the building.
const nook: P[] = [[NOOK[0], 158.6], [-188.8, 158.6], [-188.8, WALL], [NOOK[1], WALL], ...sample(WALK_WEST, NOOK[1], NOOK[0])];
paved(nook);
field("herringbone", nook);
// Path to the glass door in the red wing.
const door = between(flat(WALL), WALK_WEST, ...DOOR);
paved(door);
field("herringbone", between(flat(WALL), WALK_WEST, DOOR[0] + 0.2, DOOR[1] - 0.2));
for (const u of [DOOR[0] + 0.1, DOOR[1] - 0.1]) row("band", 0.19, [[u, WALL], [u, WALK_WEST(u)]]);
// Path along the glass to the plaza.
const PLAZA_E = 150.6;
paved(between(flat(PLAZA_E), WALK_WEST, ...PATH));
field("herringbone", between(flat(PLAZA_E), WALK_WEST, PATH[0] + 0.42, PATH[1] - 0.42));
for (const [u, s] of [[PATH[0], 1], [PATH[1], -1]] as const) {
  row("band", 0.25, [[u + s * 0.125, PLAZA_E], [u + s * 0.125, WALK_WEST(u + s * 0.125)]]);
  row("edge", ROW, [[u + s * 0.335, PLAZA_E], [u + s * 0.335, WALK_WEST(u + s * 0.335)]]);
}
// North plaza: narrow planks in a diagonal herringbone inside a border of pale slabs.
const PLAZA: P[] = [[PATH[0], 141.2], [PATH[0], PLAZA_E], [PATH[1], PLAZA_E], [-142.2, 152.7], [-137.2, 146.7], [-137.5, 141.2]];
const SLAB = 0.45;
/** Mitred inset of a ring given with +w on the left of travel (clockwise in u, w). */
function shrink(ring: P[], d: number): P[] {
  return ring.map((p, i): P => {
    const a = ring[(i + ring.length - 1) % ring.length]!, b = ring[(i + 1) % ring.length]!;
    const n = (q: P, r: P): P => { const l = Math.hypot(r[0] - q[0], r[1] - q[1]); return [(r[1] - q[1]) / l, -(r[0] - q[0]) / l]; };
    const m = n(a, p), o = n(p, b), k = d / (1 + m[0] * o[0] + m[1] * o[1]);
    return [p[0] + (m[0] + o[0]) * k, p[1] + (m[1] + o[1]) * k];
  });
}
paved(PLAZA);
const border = shrink(PLAZA, SLAB / 2), start: P = [PATH[0] + SLAB / 2, 146];
row("slab", SLAB, [start, ...border.slice(1), border[0]!, start]);
field("plank", shrink(PLAZA, SLAB + 0.01));

// ---- Pavilion terrace, its stair and the beds around it ----
const DECK = level(4.66); // level terrace, a little over the terrain at its west end (4.4 to 4.57)
const TERRACE: P[] = [[-208.6, 140.6], [-208.6, 143.7], [-206.9, 143.9], [-205.2, 149.5], [-204.4, 149.6], [-203.2, 154.8], [-200, 154.8], [-200, 143.4], [-196.2, 143.4], [-196.2, 140.6]];
pavements.push({ points: TERRACE, tone: "paving", foundation: true, y: DECK });
field("herringbone", shrink([...TERRACE], 0.02), DECK);
// Six risers down to the walk between the two planter walls.
const FOOT = level(3.72);
stairs.push({ u: -201.32, w: 154.8, axis: "w", width: 2.0, minW: 2.0, y0: FOOT, rise: DECK - FOOT, risers: 6, landing: 1.45, tread: 0.42, light: true, bare: true });
/** points: [u, w, cap top above the terrain, or world height when flat is set]. */
const wall = (kind: GardenWallKind, width: number, side: 1 | -1, points: [number, number, number][], flatTop = false): void => {
  const at = points.map(([u, w, h]): [number, number, number] => [Math.round(u * 1000) / 1000, Math.round(w * 1000) / 1000, Math.round((flatTop ? level(h) : h) * 1000) / 1000]);
  walls.push(flatTop ? { points: at, side, width, kind, level: true } : { points: at, side, width, kind });
};
const run = (c: Curve, u0: number, u1: number, h0: number, h1: number): [number, number, number][] =>
  sample(c, u0, u1).map(([u, w], i, all): [number, number, number] => [u, w, h0 + (h1 - h0) * i / (all.length - 1)]);
// Lower bed: retaining edge along the terrace, down beside the stair and along the walk.
wall("ashlar", TH, 1, [[-206.9, 143.9, 4.86], [-205.2, 149.5, 4.86], [-204.4, 149.6, 4.86], [-203.2, 154.8, 4.92], [LOWER_N, 154.9, 4.98], [LOWER_N, WALK_WEST(LOWER_N), 4.22],
  ...run(WALK_WEST, LOWER_N - 0.6, WALK_ENDS[0], 4.22, 4.24)], true);
bed("leafLitter", [[-208.4, 143.9], [-206.9, 143.95], [-205.2, 149.55], [-204.4, 149.65], [-203.2, 154.85], [LOWER_N - 0.1, 154.95], ...sample((u) => WALK_WEST(u) - 0.1, LOWER_N - 0.1, WALK_ENDS[0])], [0.02, 0.32]);
// Narrow bed at the pavilion foot behind a low curb.
wall("ashlar", 0.3, -1, [[-196.05, 143.4, 4.94], [-200, 143.4, 4.94], [-200, 154.8, 4.94]], true);
pavements.push({ points: [[-199.8, 143.6], [-199.8, 155.2], [-196, 155.2], [-196, 143.6]], tone: "planterSoil", y: level(4.84) });
wall("ashlar", 0.3, -1, [[-199.9, 155.45, 4.94], [-196, 155.45, 4.94]], true);

// Big curved planter. The cap falls faster than the walk: 0.85 m over it at the south corner, 0.5 m at the north one.
const SOUTH_CAP = 4.3, NOOK_CAP = 2.78;
wall("ashlar", TH, -1, [[PLANTER_S, 154.8, 5], ...run(WALK_WEST, PLANTER_S, NOOK[0], SOUTH_CAP, NOOK_CAP), [NOOK[0], 158.6, NOOK_CAP], [-188.8, 158.6, 2.95], [-188.8, WALL + 0.05, 2.98]], true);
bed("planterSoil", [[PLANTER_S + 0.1, 155.4], ...sample((u) => WALK_WEST(u) - 0.1, PLANTER_S + 0.1, NOOK[0] - 0.1), [NOOK[0] - 0.1, 158.5], [-188.9, 158.5], [-188.9, WALL], [-196, WALL], [-196, 155.4]], [0.72, 0.36]);
// Second planter, walled on three sides, its soil well below the cap.
const face2: Curve = (u) => WALK_WEST(u) - 0.02;
wall("ashlar", TH, -1, [[NOOK[1], WALL + 0.05, 2.74], ...run(face2, NOOK[1], PLANTER2_N, 2.74, 2.4), [PLANTER2_N, WALL + 0.05, 2.4]], true);
bed("planterSoil", [[NOOK[1] + 0.1, WALL], ...sample((u) => face2(u) - 0.1, NOOK[1] + 0.1, PLANTER2_N - 0.1), [PLANTER2_N - 0.1, WALL]], [0.24, 0.2]);

// ---- West beds along the red wing ----
bed("leafLitter", between(flat(WALL), flat(BAY_W_EDGE), ...BAY_W));
bed("sedgeLawn", between(flat(WALL), WALK_WEST, BAY_W[1], -168));
bed("leafLitter", between(flat(WALL), WALK_WEST, -168, -160.2));
bed("pineStraw", between(flat(WALL), WALK_WEST, -160.2, DOOR[0]));
bed("pineStraw", between(flat(WALL), WALK_WEST, DOOR[1], PATH[0]));
bed("pineStraw", [[-150, 141.2], [PATH[0], 141.2], [PATH[0], WALL], [-150, WALL]]); // tufts between the glass and the plaza path
// White sill wall under the glass, level runs that step down with the ground, tops in world height.
for (const [u0, u1, top] of [[-184.75, -179.6, 3.05], [-179.6, -174, 2.6], [-174, -168.6, 2.3], [-168.6, -164.2, 1.98], [-164.2, -160.3, 1.62], [-160.3, -156.8, 1.28],
  [-156.8, DOOR[0], 1.0], [DOOR[1], -150, 0.92]] as const) wall("sill", 0.34, -1, [[u0, WALL + 0.34, top], [u1, WALL + 0.34, top]], true);
wall("sill", 0.34, -1, [[-149.66, 157.3, 1.0], [-149.66, 141.3, 1.0]], true);

// ---- East side: entry bed and curved terrace ----
const TERRACE_GATE = -196.35, TERRACE_N = -195.15;
// Seat wall round the terrace, points on its outer face from the gate south and round to the garden wall.
const SEAT: P[] = [[TERRACE_GATE, 162.72], [-197.4, 162.62], [-198.6, 162.56], [-199.8, 162.58], [-200.8, 162.72], [-201.7, 163.02], [-202.5, 163.5], [-203.1, 164.12], [-203.5, 164.85], [-203.65, 165.6]];
function smooth(points: P[], n = 3): P[] {
  return points.flatMap((p, i): P[] => {
    const q = points[i + 1];
    if (!q) return [p];
    const a = points[i - 1] ?? p, b = points[i + 2] ?? q;
    return Array.from({ length: n }, (_, k): P => {
      const t = k / n;
      return [0, 1].map((c) => 0.5 * (2 * p[c]! + (q[c]! - a[c]!) * t + (2 * a[c]! - 5 * p[c]! + 4 * q[c]! - b[c]!) * t * t + (3 * p[c]! - a[c]! - 3 * q[c]! + b[c]!) * t ** 3)) as P;
    });
  });
}
const seat = smooth(SEAT);
/** Points d meters inside the seat wall's outer face. */
const inside = (points: P[], d: number): P[] => points.map((p, i): P => {
  const a = points[Math.max(0, i - 1)]!, b = points[Math.min(points.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [p[0] + (b[1] - a[1]) / l * d, p[1] - (b[0] - a[0]) / l * d];
});
wall("ashlar", TH, -1, seat.map(([u, w]) => [u, w, 0.66]));
wall("ledge", 0.85, -1, inside(seat, TH - 0.02).map(([u, w]) => [u, w, 0.5])); // wide smooth ledge behind the seat wall
wall("ledge", 0.8, -1, [[-203.7, 164.7, 0.2], [-205.5, 165.5, 0.16]]); // flat slab at the end of the seat wall
const garden: P[] = [[-203.9, 166.1], [-203, 166.75], [TERRACE_N, 166.9]];
const terrace: P[] = [...sample(WALK_EAST, TERRACE_GATE, TERRACE_N), ...garden.slice().reverse(), ...inside(seat, 0.2).reverse()];
paved(terrace);
field("herringbone", [...sample(WALK_EAST, TERRACE_GATE, TERRACE_N), ...garden.slice().reverse(), ...inside(seat, TH + 0.8).reverse()]);
row("band", 0.2, [[TERRACE_N - 0.1, WALK_EAST(TERRACE_N - 0.1)], [TERRACE_N - 0.1, 166.8]]);
bed("pineStraw", [...sample(WALK_EAST, WALK_ENDS[0], TERRACE_GATE), ...inside(seat, 0.2), garden[0]!, [-204.3, 167.2], [WALK_ENDS[0], 167.2]]);
bed("leafLitter", [[-204.3, 167.2], garden[0]!, garden[1]!, [-199.2, 166.8], [-199.2, 169], [WALK_ENDS[0], 169], [WALK_ENDS[0], 167.2]]); // under the magnolias behind the garden wall
wall("brick", 0.36, 1, [[-206.8, 166.95, 0.72], [-203, 166.85, 0.72], [-199.3, 166.85, 0.72]]);

// ---- East bed, areaway and the Divinity School steps ----
const LANDING: P = [-152.3, -149.1], STEPS = -150.9; // steps centred at this u, 1.6 m wide
const AREA_S = -165.2, AREA_JOG = -156.3, AREA_W = 165.55;
bed("leafLitter", [...sample(WALK_EAST, TERRACE_N, BAY_E[0]), [BAY_E[0], BAY_E_EDGE], [BAY_E[1], BAY_E_EDGE], ...sample(WALK_EAST, BAY_E[1], LANDING[0]), [LANDING[0], AREA_W + 0.1],
  [AREA_S, AREA_W + 0.1], [AREA_S, 167.2], [TERRACE_N, 167.6]]);
wall("brick", 0.36, 1, [[AREA_S, 167, 1.44], [AREA_S, AREA_W, 1.44], [AREA_JOG, AREA_W, 1.36], [AREA_JOG, 166.6, 1.36]].map(([u, w, h]) => [u!, w!, h!]), true);
wall("brick", 0.36, 1, [[AREA_JOG, 165.15, 1.1], [LANDING[0], 165.15, 1.06]], true);
const grate: P[] = [[AREA_S + 0.3, AREA_W + 0.3], [AREA_S + 0.3, 167.1], [AREA_JOG - 0.3, 166.9], [AREA_JOG - 0.3, AREA_W + 0.3]];
pavements.push({ points: grate, tone: "gardenGrate", y: level(1.24) });
field("grate", grate, level(1.24));
// Four pale steps from the walk to the landing, on a brick base.
const STEP_FOOT = level(0.5), LAND = level(1.16);
stairs.push({ u: STEPS, w: 165, axis: "w", flip: true, width: 1.6, minW: 1.6, y0: STEP_FOOT, rise: LAND - STEP_FOOT, risers: 4, landing: 1, tread: 0.5, light: true, bare: true });
slabs.push({ u: LANDING, w: [164.02, 166.4], y0: LAND - 0.16, h: 0.14, tone: "stone", facadeGrade: true },
  { u: [LANDING[0] + 0.06, LANDING[1] - 0.06], w: [164.08, 166.4], y0: LAND - 1.7, h: 1.53, tone: "divinityBrick" });
wall("brick", 0.2, -1, [[LANDING[1] - 0.02, 164.05, 0.99], [LANDING[1] - 0.02, 166.4, 0.99]], true);
// Iron pickets: on the brick wall from the areaway to the landing, and round the landing with a gap for the steps.
const PICKET = { height: 1.02, pitch: 0.13, tone: "iron" } as const;
const fences: NonNullable<GardenPart["fences"]> = [
  { ...PICKET, points: [[AREA_JOG, 166.6], [AREA_JOG, 165.15], [LANDING[0], 165.15]], y: [level(1.36), level(1.1), level(1.06)] },
  { ...PICKET, points: [[LANDING[0] + 0.05, 165.15], [LANDING[0] + 0.05, 164.1], [STEPS - 0.75, 164.1]], y: LAND },
  { ...PICKET, points: [[STEPS + 0.75, 164.1], [LANDING[1] - 0.05, 164.1], [LANDING[1] - 0.05, 166.35]], y: LAND },
];
bed("leafLitter", [...sample(WALK_EAST, LANDING[0], -138.6), [-139.6, 164.5], [LANDING[0], 164.5]]);
// Low brick wall behind the triangle bed, two level runs.
wall("brick", 0.36, 1, [[LANDING[1] + 0.1, 164.05, 0.78], [-144.6, 164.05, 0.78]], true);
wall("brick", 0.36, 1, [[-144.6, 164.05, 0.34], [-140, 164.05, 0.34]], true);

// ---- Fenced bed between the plaza and the walk ----
bed("leafLitter", [[PATH[1], PLAZA_E], ...sample(WALK_WEST, PATH[1], WALK_ENDS[1]), [-134.7, 149.2], [-137.2, 146.7], [-142.2, 152.7]]);

export const GARDEN_HARDSCAPE: GardenPart = { pavements, pavingCourses: courses, gardenWalls: walls, slabs, stairs, fences };
