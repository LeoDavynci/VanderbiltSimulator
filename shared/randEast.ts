import type { FeatureWindow, Fence, FittedDoor, FittedSign, Pavement, Ramp, Slab, SlabTone, Volume } from "./buildingSpecs";
import { WINDOW_TYPES } from "./windowTypes";

// The side of Rand that faces the Neely path, from the level 2 floor plan (docs/fit-reports/rand-hall.md).
// Same scale and corner as shared/randPlan.ts, already on the surveyed position. Photos 0621 to 0629 give the heights.
type Span = [number, number];
type Point = [number, number];
const TERRACE = 4.25; // dining terrace and north entrance
const LOBBY = 4.24;
const WALK = 3.78; // walkway in front of the glass room and the lobby
const FACE = -105.9, ROOM = -101, LOBBY_WALL = -102.97, SOUTH = -102.56;
const CURB = -96.56; // planter wall along the far side of the walkway

const brick = { facade: "brick_student_center", bands: [] as number[], roof: "flat" } as const;
const block = (u: Span, w: Span, eave: number, y0?: number): Volume => ({ u, w, eave, ...brick, ...(y0 === undefined ? {} : { y0 }) });
const volumes: Volume[] = [
  block([-122.1, FACE], [126.8, 136.9], 12.1),
  // The north entrance is set back 2.8 m below the upper floor.
  block([-122.1, -108.7], [136.9, 141.3], 7.35),
  block([-122.1, FACE], [136.9, 147], 12.1, 7.35),
  // One storey glass room with a roof terrace, then the lobby behind its covered porch.
  { ...block([-122, ROOM], [141.3, 160.9], 8.3), roofColor: "membrane" },
  block([-109, LOBBY_WALL], [160.9, 170.5], 7.35),
  { ...block([-109, ROOM], [160.9, 170.9], 8.3, 7.35), roofColor: "membrane" },
  block([-109, SOUTH], [170.5, 179.9], 12.6),
  block([-111.4, SOUTH], [179.9, 187.4], 12.6),
];

const slabs: Slab[] = [];
const box = (u: Span, w: Span, y0: number, h: number, tone: SlabTone): void => { slabs.push({ u, w, y0, h, tone }); };
function wall(u: Span, w: Span, top: number): void {
  slabs.push({ u, w, y0: 2.1, h: top - 2.1, facade: "brick_student_center", tone: "alumniBrick" });
  box([u[0] - 0.02, u[1] + 0.02], [w[0] - 0.02, w[1] + 0.02], top, 0.09, "alumniBrick");
}
const aggregate = "libraryAggregate";
// The aggregate belt runs the length of the side and turns each corner.
box([FACE - 0.1, -105], [126.8, 141.3], 7.3, 1, aggregate);
box([-108.7, -105.3], [136.9, 141.3], 7.2, 0.1, "white");
box([-105, ROOM + 0.3], [140.95, 141.4], 7.3, 1, aggregate);
box([ROOM - 0.1, ROOM + 0.3], [141.3, 170.9], 7.3, 1, aggregate);
box([LOBBY_WALL, ROOM], [160.9, 170.5], 7.26, 0.09, "white");
box([SOUTH - 0.05, SOUTH + 0.26], [170.9, 187.7], 7.3, 1, aggregate);
box([-111.4, SOUTH + 0.26], [187.35, 187.7], 7.3, 1, aggregate);
for (const w of [139.1, 162.6, 164.6, 168.3]) box(w < 141 ? [-107.2, -106.9] : [-102.1, -101.8], [w, w + 0.3], 7.15, 0.05, "white");
// Upper floor posts and eave, continuing the dining wing.
for (const w of [131.7, 136.5, 141.3, 146.1]) box([FACE, FACE + 0.22], [w - 0.15, w + 0.15], 8.3, 3.54, "towerConcrete");
box([FACE - 0.1, -104.6], [126.8, 147], 11.84, 0.38, "towerConcrete");
// Brick piers between the bays of the glass room, the porch column and the end of the lobby.
for (const w of [141.6, 146.4, 151.3, 156.15, 160.65]) box([ROOM - 0.05, ROOM + 0.1], [w - 0.29, w + 0.29], 3, 4.3, "brick");
slabs.push({ u: [-101.6, ROOM], w: [165.6, 166.3], y0: 3, h: 4.3, facade: "brick_student_center", tone: "alumniBrick" });
slabs.push({ u: [LOBBY_WALL, ROOM], w: [170.5, 171], y0: 3, h: 4.3, facade: "brick_student_center", tone: "alumniBrick" });
// Slatted notice wall beside the entrance, bins on its other side (0622, 0623).
box([-104.7, -101.3], [141.16, 141.3], 5.05, 1.8, "woodOrange");
for (let i = 0; i < 7; i++) box([-104.7, -101.3], [141.14, 141.16], 5.28 + i * 0.22, 0.018, "door");
for (const [u, w, y] of [[-105.8, 135.4, TERRACE], [-102.5, 179.5, 4.16]] as const) {
  for (const [i, tone] of (["signBlue", "iron"] as const).entries()) {
    const start = w + i * 0.55;
    box([u, u + 0.5], [start, start + 0.52], y, 1.03, "slate");
    box([u + 0.5, u + 0.53], [start + 0.03, start + 0.49], y + 0.78, 0.19, tone);
  }
}
// Brick ends of the porch steps, the planter that closes them and the ivy bed before the side door (0624 to 0626).
wall([ROOM, -99.38], [160.9, 161.2], 4.7);
wall([-99.64, -99.38], [169.1, 172.3], 4.7);
function bed(u: Span, w: Span, fill: SlabTone): void {
  const t = 0.26;
  wall(u, [w[0], w[0] + t], 4.62);
  wall(u, [w[1] - t, w[1]], 4.62);
  wall([u[0], u[0] + t], [w[0] + t, w[1] - t], 4.62);
  wall([u[1] - t, u[1]], [w[0] + t, w[1] - t], 4.62);
  box([u[0] + t, u[1] - t], [w[0] + t, w[1] - t], 2.1, 2.42, fill);
}
bed([-101.2, -99.38], [172.3, 174.2], "mulch");
bed([SOUTH, -99.38], [177.2, 179.1], "ivy");
// Long planter wall across the walkway, with a pier at the corner steps (0622, 0627).
wall([CURB, CURB + 0.36], [137, 184.3], 4.5);
wall([CURB, CURB + 0.6], [135.4, 137], 4.95);
// Cycle rails beside the side door.
for (const w of [183.3, 183.95, 184.6]) {
  for (const u of [-102.1, -101.1]) box([u, u + 0.06], [w, w + 0.06], 3.8, 0.97, "iron");
  box([-102.1, -101.04], [w, w + 0.06], 4.77, 0.06, "iron");
}
// Sunken entrance at the south corner (0628, 0629).
box([-111.4, -108.6], [187.4, 190.7], 6.66, 0.52, aggregate);
box([-108.95, -108.64], [187.4, 187.8], 3.44, 3.22, "brick");

const court = (points: Point[], y: number): Pavement => ({ foundation: true, y, tone: "patio", finish: "aggregate", points });
// The corner steps wrap from the end wall of the walkway ramp round to the planter pier.
const step = (u: number, w: number, y: number): Pavement => ({
  foundation: true, y, tone: "plaza", finish: "runningBond",
  points: [[-100.5, 132.03], [u, 132.03], [u, w], [CURB, w], [CURB, 136.37], [-100.5, 136.37]],
});
const tread = (u: Span, w: Span, y: number): Pavement => ({
  foundation: true, y, tone: "plaza", finish: "runningBond",
  points: [[u[0], w[0]], [u[1], w[0]], [u[1], w[1]], [u[0], w[1]]],
});
const courts: Pavement[] = [
  court([[-106, 132.03], [-100.5, 132.03], [-100.5, 136.37], [CURB, 136.37], [CURB, 141.5], [ROOM, 141.5], [ROOM, 141.35],
    [-108.8, 141.35], [-108.8, 136.9], [-106, 136.9]], TERRACE),
  step(-100.24, 136.07, 4.1), step(-99.95, 135.79, 3.95), step(-99.69, 135.51, 3.8),
  court([[ROOM, 158], [CURB, 158], [CURB, 180], [SOUTH, 180], [SOUTH, 170.95], [ROOM, 170.95]], WALK),
  court([[LOBBY_WALL, 160.95], [ROOM, 160.95], [ROOM, 161.2], [-99.87, 161.2], [-99.87, 169.1], [-99.64, 169.1],
    [-99.64, 170.5], [LOBBY_WALL, 170.5]], LOBBY),
  tread([-99.87, -99.63], [161.2, 169.1], 4.09), tread([-99.63, -99.38], [161.2, 169.1], 3.94),
  court([[SOUTH, 179.1], [-101.5, 179.1], [-101.5, 182.8], [SOUTH, 182.8]], 4.16),
  tread([-101.5, -101.2], [179.1, 182.8], 3.98),
];
const ramps: Ramp[] = [
  { u: [ROOM, CURB], w: [141.5, 158], axis: "w", y: [TERRACE, WALK], tone: aggregate, foundation: true },
  { u: [SOUTH, CURB], w: [180, 188], axis: "w", y: [WALK, 4.06], tone: aggregate, foundation: true },
];

const bronze = WINDOW_TYPES.bronzeGlass;
const windows: FeatureWindow[] = [
  // Upper bays and the high strip windows below them.
  ...[129.3, 134.1, 138.9, 143.7].map((w): FeatureWindow => ({ ...bronze, u: FACE, w, y: 8.5, width: 4.4, height: 2.75, columns: 3, transomFraction: 0.65, depth: 0.06 })),
  ...[129.3, 134].map((w): FeatureWindow => ({ ...bronze, u: FACE, w, y: 6.25, width: 4.2, height: 0.95, depth: 0.06 })),
  ...[144, 148.85, 153.72, 158.4].map((w): FeatureWindow => ({ ...bronze, u: ROOM, w, y: 4.45, width: 4.1, height: 2.8, columns: 3, depth: 0.06 })),
  ...([[162.2, 2.2], [166, 0.9], [169.55, 1.7]] as const).map(([w, width]): FeatureWindow =>
    ({ ...bronze, u: LOBBY_WALL, w, y: 4.29, width, height: 2.87, columns: width > 2 ? 2 : 1, transomFraction: 0.76 })),
  { ...bronze, u: SOUTH, w: 185, y: 4.36, width: 2.4, height: 2.73, columns: 2 },
  ...[173.2, 176.8, 181.2, 185].map((w): FeatureWindow => ({ ...bronze, u: SOUTH, w, y: 8.91, width: 1.7, height: 2.2, columns: 1 })),
];
const doors: FittedDoor[] = [
  { name: "Rand North", u: -108.7, w: 139.05, y: TERRACE, width: 4.1, height: 2.9, glazed: true, storefront: true },
  ...[164.45, 167.55].map((w): FittedDoor => ({ name: "Rand East", u: LOBBY_WALL, w, y: LOBBY, width: 2.1, height: 2.89, glazed: true, storefront: true })),
  { name: "Rand Side Door", u: SOUTH, w: 181.75, y: 4.16, width: 1.1, height: 2.54, glazed: true },
  { u: -111.4, w: 189.2, y: 2.28, width: 2.12, height: 2.78, glazed: true, storefront: true },
];
const signs: FittedSign[] = [
  { u: SOUTH + 0.3, w: 184.6, y0: 7.54, width: 3.52, height: 0.53, text: "SARRATT RAND", bg: "#bfa98b", fg: "#372d24" },
];
const rail = { height: 0.92, pitch: 1.2, tone: "iron" } as const;
const fences: Fence[] = [
  // Roof terrace over the glass room and porch.
  { points: [[FACE, 141.1], [ROOM + 0.1, 141.1], [ROOM + 0.1, 170.7]], height: 1, pitch: 0.9, y: 8.3, tone: "iron" },
  { ...rail, points: [[-100.6, 132.3], [-99.5, 132.3]], y: [TERRACE, 3.7] },
  { ...rail, points: [[-100.55, 136.4], [-99.55, 135.4]], y: [TERRACE, 3.7] },
  { ...rail, points: [[CURB - 0.15, 136.5], [CURB - 0.15, 135.4]], y: [TERRACE, 3.7] },
];

export const randEast = { volumes, slabs, courts, ramps, windows, doors, signs, fences };
