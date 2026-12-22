import type { FeatureWindow, Fence, FittedBeam, FittedDoor, FittedSign, Massing, Pavement, Slab, SlabTone, Stair, Volume } from "./buildingSpecs";
import { WINDOW_TYPES } from "./windowTypes";
import { bar, flight, handrail, wallLine, type Deck, type Point } from "./fittedSteps";

// South wing of Rand at ground level: the post office entrance and the mail room entrance, on the surveyed position.
// Plan from the 2026 county aerial, heights from photos 0628 to 0633, Street View and the lidar ground.
type Span = [number, number];
const FACE = 194.8, RECESS = 193.8; // the basement wall stands a meter behind the brick above it
const FLOOR = 1.27; // post office door
const MAIL = 2.28, MAIL_TOP = 4.02;
const aggregate = "libraryAggregate";
const slabs: Slab[] = [], pavements: Pavement[] = [], fences: Fence[] = [], beams: FittedBeam[] = [];
const box = (u: Span, w: Span, y0: number, h: number, tone: SlabTone): void => { slabs.push({ u, w, y0, h, tone }); };
const deck = (points: Point[], y: number, finish?: Deck["finish"], tone: Deck["tone"] = "patio"): void => {
  pavements.push({ foundation: true, y, tone, points, ...(finish ? { finish } : {}) });
};
const wall = (line: Point[], width: number, foot: number, top: number, tone: SlabTone = "alumniBrick", cap: SlabTone = "libraryBrick"): void => {
  slabs.push(...wallLine(line, width, foot, top, tone, cap));
};

const brick = { roof: "flat", facade: "brick_student_center", bands: [] as number[] } as const;
const volumes: Volume[] = [
  { u: [-144.9, -111.4], w: [179.9, FACE], y0: 4.3, eave: 12.6, ...brick },
  { u: [-143.9, -111.4], w: [179.9, RECESS], eave: 4.3, ...brick },
];
// Aggregate belts at the head of the basement and between the two floors, round the end of the wing.
for (const [y, h] of [[4.2, 0.42], [7.28, 1.04]] as const) {
  box([-144.9, -111.1], [FACE - 0.04, FACE + 0.28], y, h, aggregate);
  box([-145.2, -144.86], [180.2, FACE + 0.28], y, h, aggregate);
}

// The ramp runs beside the diagonal sidewalk. along is the distance from its upper end, inward the distance from the curb toward the building.
const at = (along: number, inward: number): Point => [-152 + 0.878 * along + 0.478 * inward, 192.5 + 0.478 * along - 0.878 * inward];
const strip = (t0: number, t1: number, n0: number, n1: number): Point[] => [at(t0, n0), at(t1, n0), at(t1, n1), at(t0, n1)];
const street = (t: number): number => 2.62 + t * 0.0198;
for (let t = -2; t < 19; t++) {
  deck(strip(t, t + 1, -1.9, t >= 15 ? 0 : 0.24), street(t + 0.5));
  deck(strip(t, t + 1, -3.4, -1.9), street(t + 0.5) - 0.04);
}
deck([at(18.9, -3.4), at(18.9, 0), [-131.6, 203.05], [-129.6, 204.2], [-131.2, 206.8]], street(18.5));
pavements.push({ tone: "patio", points: [at(18, -3.6), at(19, -3.4), [-131.2, 206.8], [-129.6, 204.2], [-126.4, 203.6], [-122.8, 206.2], [-129, 208.6]] });
// Down along the curb, round the end of the dividing wall and back to the corner of the building.
const LANDING = 1.65, CORNER = 1.35;
deck(strip(-2, 0.4, 0.24, 1.84), street(0));
for (let i = 0; i < 18; i++) deck(strip(0.4 + i * 0.7, 1.1 + i * 0.7, 0.24, 1.6), street(0) - (i + 1) * (street(0) - LANDING) / 18);
deck(strip(13, 14.6, 0.24, 2.95), LANDING, "jointed");
for (let i = 0; i < 6; i++) deck(strip(13 - (i + 1) * 0.42, 13 - i * 0.42, 1.84, 2.95), LANDING - (i + 1) * 0.05);
deck([at(10.5, 1.84), at(7.2, 1.84), [-145.4, RECESS], [-140.9, RECESS], [-140.9, 195.2], at(10.5, 2.95)], CORNER, "jointed");
deck([[-140.9, RECESS], [-135.1, RECESS], [-135.1, 197], [-138.2, 197], [-138.2, 195.2], [-140.9, 195.2]], FLOOR, "jointed");
wall([at(0.3, 0.12), at(14.7, 0.12)], 0.24, 0.6, 2.98, aggregate, "towerConcrete");
wall([at(0.4, 1.72), at(13, 1.72)], 0.24, 0.6, 2.72, aggregate, "towerConcrete");
// Planter with the leaning pine, between the ramp, the door and the steps.
deck([at(11.3, 3), at(14.6, 3), [-138.3, 195.3], [-140.5, 195.3]], 1.95, undefined);
pavements.push({ y: 1.98, tone: "mulch", points: [at(11.3, 3), at(14.6, 3), [-138.3, 195.3], [-140.5, 195.3]] });
wall([at(14.6, 3), at(11.3, 3), [-140.5, 195.3], [-138.3, 195.3]], 0.16, 0.6, 2.1, aggregate, aggregate);

// The steps fan out: the top edge follows the sidewalk and the last one is square to the door (0632).
const TREADS = 10, TOP = street(17), RISER = (TOP - FLOOR) / (TREADS + 1);
const mix = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const stepEdge = (k: number): Point[] => [mix(at(15.2, 0), [-138.1, 197], k / TREADS), mix(at(18.6, 0), [-135.2, 197], k / TREADS)];
const post = flight(stepEdge, TREADS, TOP, RISER);
pavements.push(...post.treads); slabs.push(...post.nosings);
wall([at(14.95, -0.1), [-138.25, 197.3]], 0.36, 0.6, 3.3);
wall([[-138.25, 197.4], [-138.35, 195.3]], 0.36, 0.6, 2.35);
wall([at(18.85, -0.1), [-135, 198.6], [-134.9, 196.5], [-135.1, 195.2], [-135.4, 194]], 0.36, 0.6, 3.3);
for (const i of [0, 1]) {
  const inset = i ? -0.16 : 0.16, a = stepEdge(0)[i]!, b = stepEdge(TREADS)[i]!;
  beams.push(...handrail([[a[0] + inset, a[1]], [b[0] + inset, b[1]]], [TOP, FLOOR + 0.15]));
}
const pickets = (points: Point[], y: number): void => { fences.push({ points, y, height: 0.98, pitch: 0.16, tone: "iron" }); };
pickets([at(0.3, 0.12), at(14.8, 0.12)], 3.02);
pickets([at(14.95, 0), [-138.3, 197.6]], 3.38);
pickets([at(18.9, -0.1), [-134.75, 198.6], [-134.65, 196.5], [-134.85, FACE + 0.3]], 3.36);
beams.push(...handrail([at(0.6, 1.5), at(12.8, 1.5)], [street(0), LANDING]), ...handrail([[-143.4, 194], [-138.2, 194]], 1.35));
// Lawn held back by the ramp wall, and the river stones and leaf bed on the other side of the steps (0631).
deck([at(0.4, 1.84), at(7.2, 1.84), [-145.3, 194], [-145.3, 190.2], [-150.6, 188.4], [-152.4, 190.6]], 2.74, undefined, "lawn");
const stones: Point[] = [[-134.75, FACE], [-131.6, FACE], [-130.6, 199.5], [-131.6, 203.1], at(19, 0), [-134.75, 198.6]];
deck(stones, 3.06);
pavements.push({ y: 3.07, tone: "cobble2", points: stones });
pavements.push({ tone: "mulch", points: [[-111.2, RECESS], [-110.9, 194.4], [-104.6, 196.4], [-103.4, 191.6], [-97, 191.6], [-94, 194.6], [-122.8, 205.8], [-126.4, 203.6],
  [-131.6, 203], [-130.6, 199.5], [-131.6, RECESS]] });
const boulders: NonNullable<Massing["boulders"]> = [];
for (let i = 0; i < 64; i++) boulders.push({ u: -133 + (i * 0.618 % 1) * 1.8, w: 195.6 + (i * 0.377 % 1) * 5.4, y: 0.1,
  size: [0.3 + i % 3 * 0.1, 0.22, 0.26 + i % 4 * 0.08], turn: i * 47, kind: i % 4 ? "limestone" : "granite", seed: 900 + i });

// Basement wall: grey concrete below the rail, low windows with the yellow and black signs to the right.
box([-143.9, -138.15], [RECESS, RECESS + 0.12], 1, 1.65, "towerConcrete");
const glass = { ...WINDOW_TYPES.bronzeGlass, axis: "w" } as const;
const windows: FeatureWindow[] = [
  ...[-141.8, -136.6, -131, -125.4, -119.8, -114.2].flatMap((u) => [4.75, 8.85].map((y): FeatureWindow => ({
    ...glass, u, w: FACE, y }))),
  { ...glass, u: -139, w: RECESS, y: 3, width: 1.4, height: 1.1, columns: 1 },
  { ...glass, u: -136.7, w: RECESS, y: 3.5, width: 2.9, height: 0.68 },
];
for (let u = -133.8; u < -113; u += 4.3) {
  box([u, u + 3.9], [RECESS, RECESS + 0.08], 3.35, 0.8, "iron");
  box([u + 0.15, u + 3.75], [RECESS + 0.08, RECESS + 0.1], 3.5, 0.42, "pergolaYellow");
}
const doors: FittedDoor[] = [
  { name: "Rand Post Office", u: -136.7, w: RECESS, axis: "w", y: FLOOR, width: 2.7, height: 2.2, glazed: true, storefront: true },
];
const signs: FittedSign[] = [
  { u: -136.7, w: RECESS + 0.17, axis: "w", y0: 3.5, width: 2.1, height: 0.4, text: "US POST OFFICE", bg: "#261e1a", fg: "#ffffff" },
];

// Mail room: a broad flight between the wing and a brick wall, down to a concrete floor and glass doors.
const mailEdge = (k: number): Point[] => [[-102.8 - k * 0.29, 187.42], [-102.8 - k * 0.29, 191]];
const mail = flight(mailEdge, 10, MAIL_TOP, (MAIL_TOP - MAIL) / 11);
pavements.push(...mail.treads); slabs.push(...mail.nosings);
deck([[-105.7, 187.4], [-105.7, 191], [-111.4, 191], [-111.4, 187.4]], MAIL, "jointed");
deck([[-102.8, 187.42], [-102.56, 187.42], [-102.56, 188], [-96.56, 188], [-96.56, 191.6], [-102.8, 191.6]], MAIL_TOP, "aggregate");
box([-102.72, -102.2], [187.5, 191.6], MAIL_TOP, 0.015, "alumniBrick");
wall([[-102.5, 191.2], [-111.4, 191.2]], 0.36, 1.87, 4.85);
beams.push(...handrail([[-102.8, 189.3], [-105.7, 189.3]], [MAIL_TOP, MAIL]), ...handrail([[-102.8, 187.62], [-105.7, 187.62]], [MAIL_TOP, MAIL]),
  ...handrail([[-102.8, 190.8], [-105.7, 190.8]], [MAIL_TOP, MAIL]));
for (const turn of [0, 45]) {
  slabs.push({ u: [-102.42, -102.18], w: [192, 192.24], turn, y0: 3.8, h: 0.95, tone: "zerfossRust" });
}
pavements.push({ tone: "ivy", points: [[-103.4, 191.65], [-110.8, 191.65], [-110.8, 194.4], [-104.6, 196.4]] });

const shrubs: NonNullable<Massing["shrubs"]> = ([[-121, 197.4], [-117.5, 197], [-112, 196.6], [-127, 198.2]] as const)
  .map(([u, w], i) => ({ u, w, size: [1.5, 0.8 + i % 2 * 0.2, 1.3] }));
slabs.push(bar([-139.5, 195.75], [-139.1, 195.95], 0.3, 1.9, 0.12, "mulch"));
export const randSouth = { volumes, slabs, pavements, fences, beams, windows, doors, signs, shrubs, boulders, stairs: [] as Stair[] };
