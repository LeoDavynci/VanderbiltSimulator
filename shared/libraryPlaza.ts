// Central Library's round brick plaza on Library Lawn, its curved bench wall and bistro furniture, the pebble walk past it to Benton
// Chapel and the bronze tree in front, all fitted to three photos taken there in 2026-12 and the overhead view. Used by
// shared/fitCentralLibrary.ts and, for the walk's outline, src/world/paths.ts.
import type { BronzeTree } from "./bronzeTree";
import type { BistroTone, GardenItem } from "./gardenKit";
import type { GardenPatch, GardenPlant, GardenWall, Pavement, PavingCourse, Slab } from "./buildingSpecs";
import { gridPoint, toGrid } from "./grid";

type Spot = [number, number];
const RAD = Math.PI / 180;
/** The site was measured in the Divinity School's grid (5.4 degrees). The library's own is 5.6, which is 0.9 m off out here. */
const SITE = 5.4, GRID = 5.6;
const at = (u: number, w: number): Spot => toGrid(GRID, ...gridPoint(SITE, u, w));

/** Outline of the pebble walk along the west front, in the site grid: broad by the plaza, 3.9 m at the chapel forecourt. */
export const LIBRARY_WALK: Spot[] = [
  [-291.2, 211.2], [-270, 211.3], [-258, 211.4], [-246, 210], [-242, 210.5], [-238, 211.2], [-232, 211.8], [-223, 212.4], [-213.3, 212.9],
  [-213.3, 216.9], [-223, 216.4], [-232, 215.9], [-233.6, 216.6], [-234, 217.4], [-234, 228.3], [-236.2, 228.3], [-236.2, 218], [-237, 217], [-238.6, 216.6], // the spur to the north-west door
  [-242, 217.2], [-246, 217.6], [-258, 217.2], [-270, 216.6], [-291.2, 216],
];

// ---- The plaza: a half circle toward the lawn, a square field across the walk and an arm of the same brick to the west portal ----
const CENTRE: Spot = [-252.3, 210.3], R = 5.9, ARM = 2.7, EDGE = 216.2, FILLET = 2, DOOR_W = 228.35;
const onArc = (deg: number, r: number): Spot => [CENTRE[0] + r * Math.sin(deg * RAD), CENTRE[1] - r * Math.cos(deg * RAD)]; // 0 looks out over the lawn, positive turns north
const range = (from: number, to: number, n: number): number[] => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
const fillet = (side: 1 | -1): Spot[] => range(0, 90, 5).map((d): Spot => // rounds the lawn's corner where the arm leaves the field
  [CENTRE[0] + side * (ARM + FILLET - FILLET * Math.sin(d * RAD)), EDGE + FILLET - FILLET * Math.cos(d * RAD)]);
const plazaOutline: Spot[] = [
  ...range(-90, 90, 24).map((d) => onArc(d, R)), ...fillet(1), [CENTRE[0] + ARM, DOOR_W], [CENTRE[0] - ARM, DOOR_W], ...fillet(-1).reverse(),
];
export const PLAZA_RING: Spot[] = plazaOutline.map(([u, w]) => at(u, w));

export const plazaPavements: Pavement[] = [{ points: PLAZA_RING, tone: "gardenPaving" }];
export const plazaCourses: PavingCourse[] = [{ points: PLAZA_RING, bond: "plazaBrick" }];

// Seat-high curved wall: pebble faces under a limestone cap, one sweep round the half circle.
const WALL_H = 0.6, WALL_T = 0.42; // cap top over the terrain, 0.48 m over the brick
export const plazaWalls: GardenWall[] = [{
  points: range(-90, 90, 30).map((d) => [...at(...onArc(d, R)), WALL_H] as [number, number, number]), side: -1, width: WALL_T, kind: "pebble",
}];
/** Seats along the wall: slabs hidden inside it, which is where the sitting spots come from. */
export const plazaSeats: Slab[] = range(-78, 78, 10).map((d): Slab => {
  const [u, w] = at(...onArc(d, R + WALL_T / 2));
  return { onGround: true, u: [u - 0.6, u + 0.6], w: [w - 0.1, w + 0.1], h: WALL_H - 0.1, turn: d, tone: "stone", sit: { face: "+w", height: 0.48 } };
});
const [MU, MW] = at(-252.5, 215.6);
export const plazaStone: Slab = { u: [MU - 0.42, MU + 0.42], w: [MW - 0.42, MW + 0.42], y0: 6.8, h: 0.25, turn: 20, tone: "limestone" };

// Furniture round the wall in the order the photo shows it, from the south end to the north: angle, distance from the centre, turn.
const spot = (deg: number, r: number, turn = 0) => { const [u, w] = at(...onArc(deg, r)); return { u, w, facing: 90 + deg + turn }; };
const table = (tone: BistroTone, deg: number, r: number): GardenItem => ({ kind: "bistroTable", tone, ...spot(deg, r, 25) });
const chair = (tone: BistroTone, deg: number, r: number, turn = 0): GardenItem => ({ kind: "foldingChair", tone, ...spot(deg, r, turn) });
export const plazaKit: GardenItem[] = [
  table("red", -82, 5.2), { kind: "chair", tone: "silver", ...spot(-73, 4.3, 20) }, table("teal", -62, 4.9),
  chair("red", -48, 5.1, 30), table("teal", -37, 5.2), chair("yellow", -40, 4.3, 160), chair("yellow", -28.5, 5.1, -60),
  chair("red", -19, 5.2, 10), table("teal", -11, 5.2), chair("yellow", -3.5, 5.2, 70),
  { kind: "tub", ...spot(4, 5.1, -15) }, table("teal", 11, 5.3), chair("yellow", 18, 5.1, 80),
  { kind: "tub", ...spot(28, 4.5, 170) }, table("yellow", 29, 5.3), table("yellow", 39, 5), chair("red", 46, 5, 75),
  chair("teal", 63, 4.6, 60), { kind: "chair", tone: "silver", ...spot(75, 5, 15) }, table("yellow", 85, 5.1),
];

// ---- Beside the walk ----
// Clipped ivy between the walk and the library's north-west arm, with a gap for the bikes, and the ivy round the bronze tree's foot.
const BEDS: Spot[][] = [
  [[-222.6, 216.45], [-222.6, 222.2], [-233.8, 222.2], [-233.8, 217.4], [-233.2, 216.6], [-231.9, 216], [-227, 216.25]],
  [[-214.8, 216.9], [-214.8, 222.4], [-218.6, 222.4], [-218.6, 216.7]],
];
const TREE: Spot = [-252.2, 194.5];
const TREE_BED: Spot[] = range(0, 330, 11).map((d) => [TREE[0] + (3.3 + 0.35 * Math.sin(d * 3 * RAD)) * Math.cos(d * RAD), TREE[1] + (3.3 + 0.35 * Math.sin(d * 3 * RAD)) * Math.sin(d * RAD)]);
const site = (points: Spot[]): Spot[] => points.map(([u, w]) => at(u, w));
export const walkBeds: Pavement[] = BEDS.map((points) => ({ points: site(points), tone: "planterSoil" as const }));
export const walkPlants: (GardenPlant | GardenPatch)[] = [
  ...BEDS.map((points, i): GardenPatch => ({ kind: "groundcover", points: site(points), seed: 41 + i, h: 0.46, density: 1.5 })),
  { kind: "groundcover", points: site(TREE_BED), seed: 47, h: 0.34, density: 0.7, avoid: [[...at(...TREE), 0.8]] },
];
const [TU, TW] = at(...TREE), [BU, BW] = at(-240.6, 197.8);
export const bronzeTrees: BronzeTree[] = [{ u: TU, w: TW, height: 6, spread: 4.8, seed: 23 }];
export const lawnStone: Slab = { onGround: true, u: [BU - 0.32, BU + 0.32], w: [BW - 0.5, BW + 0.5], h: 0.5, turn: 20, tone: "limestone" }; // cut block on the grass
