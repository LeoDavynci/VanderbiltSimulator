import type { GardenPatch, GardenPatchKind, GardenPlant, GardenPlantKind } from "../buildingSpecs";
import type { GardenPart } from "./site";

// Garland rock garden: beds, shrubs, grasses, ferns, litter and small trees, in their December state.
// Bed outlines and tree spots were read off the October 2025 top-downs (+-0.5 m), what grows where off the December walking video.

/** Walk edges by u: west and east edge in w, concrete bands included. */
export const GARDEN_WALK: readonly (readonly [number, number, number])[] = [
  [-208.4, 158.8, 162.2], [-203, 158.8, 162], [-200, 158.6, 162.3], [-196.9, 159.9, 161.9], [-192.7, 161, 163.5], [-189.1, 162.1, 164.1], [-186, 162.4, 164.5],
  [-181, 162.2, 164.6], [-178, 161.4, 164.5], [-176.4, 161, 164.1], [-171.7, 159.5, 162.9], [-167.5, 158.7, 161.7], [-164.3, 158.5, 161.3], [-161.7, 158.6, 161.3],
  [-159.3, 158.7, 161.6], [-156.1, 159.2, 162.1], [-152.9, 159.5, 162.3], [-149.7, 159.2, 162], [-147, 158.6, 161.3], [-142.8, 156, 159.7], [-140.1, 154.7, 158.1],
  [-137.4, 153, 156], [-134, 151.2, 154],
];

/** Rocks, benches, lamps, signs, posts and grates that stand in a bed: u, w, radius kept clear of plants. */
export const GARDEN_KEEP_CLEAR: readonly (readonly [number, number, number])[] = [
  [-193.7, 164.25, 0.71], [-192.25, 164.35, 0.53], [-190.7, 164.6, 0.57], [-189.45, 164.55, 0.36], [-181.1, 165.12, 0.45], [-178.75, 165.1, 0.72], [-177.35, 164.95, 0.48],
  [-175.2, 159.95, 0.87], [-171.4, 158.92, 0.34], [-170.2, 163.32, 0.74], [-166.95, 162.35, 0.68], [-166.65, 158, 0.50], [-159.65, 162.38, 0.76], [-157.5, 162.6, 0.55],
  [-156.4, 162.78, 0.52], [-155, 162.84, 0.62], [-153.85, 162.92, 0.63], [-155.1, 158.52, 0.50], [-148.85, 158.1, 0.68], [-146.5, 161.9, 1.15], [-144.2, 160.92, 0.50],
  [-194.6, 163.9, 0.3], [-178.3, 161, 0.95], [-170.5, 158.9, 0.25], [-154.2, 159, 0.25], [-160.8, 163.2, 0.95], [-164, 162.3, 0.95], [-161.9, 162.3, 0.95],
];

type Points = [number, number][];
// Edge of a bed along the walk between two u, a hand's width off the band.
function walkSide(side: "west" | "east", from: number, to: number, off = 0.08): Points {
  const at = (u: number): number => {
    const i = GARDEN_WALK.findIndex((row, k) => k > 0 && row[0] >= u), a = GARDEN_WALK[i - 1]!, b = GARDEN_WALK[i]!, k = side === "west" ? 1 : 2;
    return a[k] + (b[k] - a[k]) * (u - a[0]) / (b[0] - a[0]) + (side === "west" ? -off : off);
  };
  const inner = GARDEN_WALK.map(row => row[0]).filter(u => u > from && u < to);
  return [from, ...inner, to].map((u): [number, number] => [u, at(u)]);
}

const CURVED: Points = [[-199.5, 157.1], [-199.5, 158], [-196.7, 159.4], [-192.6, 160.7], [-189, 161.4], [-186.5, 161.5], [-186.5, 158.9], [-189, 158.9], [-189, 157.1]];
const SECOND: Points = [[-184.3, 157.3], [-184.3, 161.6], [-180, 161.2], [-180, 157.3]];
// Between the terrace and the Divinity wall, then along the wall to the steps, around the bench bay.
const EAST_SOUTH: Points = [...walkSide("east", -195.4, -178), [-178, 166.6], [-195.4, 166.9]];
const EAST_MID: Points = [...walkSide("east", -178, -164.8), [-164.8, 165.2], [-166, 166.4], [-178, 166.6]];
const BAY: Points = [[-164.8, 163.4], [-161.4, 163.4], [-161.4, 165.2], [-164.8, 165.2]];
const EAST_NORTH: Points = [...walkSide("east", -161.4, -152.1), [-152.1, 165.2], [-161.4, 165.2]];
const EAST_WALL: Points = [[-195.4, 165.7], [-178, 165.5], [-166, 165.3], [-166, 166.4], [-178, 166.6], [-195.4, 166.9]];
const ENTRY: Points = [[-208, 162.5], [-203.4, 162.4], [-203.1, 162.7], [-203.6, 164.4], [-203.4, 166.4], [-208, 167]];
const LONG_SOUTH: Points = [[-179.1, 157.6], [-179.1, 159.8], [-177, 159.8], ...walkSide("west", -177, -168), [-168, 157.6]];
const LONG_MID: Points = [[-168, 157.6], ...walkSide("west", -168, -160.4), [-160.4, 157.6]];
const LONG_NORTH: Points = [[-160.4, 157.5], ...walkSide("west", -160.4, -153.4), [-153.4, 157.5]];
const CORNER: Points = [[-151.8, 156.4], ...walkSide("west", -151.8, -148.2, 0.35), [-148.1, 156.4]];
const STRIP: Points = [[-149.3, 140.3], [-149.3, 156.1], [-148, 156.1], [-148, 140.3]];
const PLAZA_BED: Points = [[-145.4, 150.7], [-145.4, 156.3], [-142.6, 155.2], [-140.1, 154.0], [-134.8, 148.9], [-137.2, 147.1], [-142.1, 153]];
const TRIANGLE: Points = [[-138.9, 157.6], [-139.9, 163.6], [-149.4, 163.6], [-149.4, 162.4], [-147, 161.7], [-144.9, 161.1], [-142.8, 160], [-140.9, 159]];
const LOWER: Points = [[-208.1, 144.2], [-208.1, 158.1], [-203.5, 157.7], [-203.5, 155], [-206.6, 144.2]];
const FOOT: Points = [[-199.4, 144], [-199.4, 154.9], [-196.4, 154.9], [-196.4, 144]];
const HISTORIC: Points = [[-145.2, 140], [-145.2, 141.2], [-137.8, 141.2], [-137.8, 140]];
const PAVILION_WEST: Points = [[-205, 138.2], [-205, 140.7], [-200.4, 140.7], [-200.4, 138.2]];

let seed = 6600;
const plant = (kind: GardenPlantKind, u: number, w: number, h: number, r: number): GardenPlant => ({ kind, u, w, h, r, seed: ++seed });
/** Several of one kind; sizes drift a little so no two match. */
const group = (kind: GardenPlantKind, h: number, r: number, spots: [number, number][]): GardenPlant[] =>
  spots.map(([u, w], i) => plant(kind, u, w, +(h * (0.88 + 0.12 * (i * 2 % 5) / 2)).toFixed(2), +(r * (0.9 + 0.1 * (i * 3 % 4) / 1.5)).toFixed(2)));
function patch(kind: GardenPatchKind, points: Points, extra: Partial<GardenPatch> = {}): GardenPatch {
  const us = points.map(p => p[0]), ws = points.map(p => p[1]);
  const low = Math.min(...us), high = Math.max(...us), left = Math.min(...ws), right = Math.max(...ws);
  const litter = kind === "straw" || kind === "mulch" || kind === "leaves" || kind === "paleLeaves";
  const avoid = GARDEN_KEEP_CLEAR.filter(([u, w, r]) => u > low - r && u < high + r && w > left - r && w < right + r)
    .map(([u, w, r]): [number, number, number] => [u, w, litter ? r * 0.75 : r + 0.12]);
  return { kind, points: points.map(([u, w]): [number, number] => [+u.toFixed(2), +w.toFixed(2)]), seed: ++seed, ...(avoid.length ? { avoid } : {}), ...extra };
}

const LITTER = [
  patch("straw", ENTRY, { density: 0.5 }), patch("leaves", ENTRY, { density: 0.25 }),
  patch("mulch", CURVED, { density: 0.4 }), patch("mulch", SECOND), patch("leaves", SECOND, { density: 0.2 }),
  patch("mulch", EAST_SOUTH), patch("leaves", EAST_SOUTH, { density: 0.8 }), patch("mulch", EAST_MID), patch("leaves", EAST_MID, { density: 0.4 }),
  patch("leaves", EAST_WALL, { density: 2.2 }), patch("mulch", BAY), patch("leaves", BAY, { density: 1.2 }), patch("mulch", EAST_NORTH, { density: 1.4 }), patch("leaves", EAST_NORTH, { density: 0.3 }),
  patch("mulch", LONG_SOUTH, { density: 0.6 }), patch("leaves", LONG_SOUTH, { density: 0.35 }), patch("mulch", LONG_MID), patch("leaves", LONG_MID, { density: 0.35 }),
  patch("straw", LONG_NORTH), patch("leaves", LONG_NORTH, { density: 0.1 }), patch("straw", CORNER), patch("straw", STRIP, { density: 0.35 }),
  patch("mulch", PLAZA_BED, { density: 0.6 }), patch("leaves", PLAZA_BED, { density: 0.5 }), patch("mulch", TRIANGLE), patch("leaves", TRIANGLE, { density: 0.3 }), patch("mulch", LOWER, { density: 0.3 }),
];

const SOUTH = [
  // Pavilion terrace: burgundy shrubs at its west end, the tree with a few orange leaves, evergreen and brown shrubs on the lower slope.
  plant("orangeTree", -205.75, 149.2, 7.2, 2.3),
  ...group("burgundyMound", 1.35, 0.95, [[-204.2, 139.4], [-202.6, 139.6], [-201, 139.4], [-205.4, 139.8]]),
  ...group("juniper", 0.55, 0.85, [[-206.9, 145.3], [-206.7, 146.9], [-206.2, 148.2], [-205.5, 150.6], [-205.2, 151.9], [-204.9, 153.2], [-204.4, 154.6], [-204.4, 156.1], [-204.4, 157.2],
    [-206.7, 150.6], [-206.5, 152.6], [-206.2, 154.6], [-206, 156.6]]),
  ...group("brownMound", 0.62, 0.62, [[-207.6, 145], [-207.6, 146.5], [-207.5, 148], [-207.6, 149.5], [-207.5, 152], [-207.6, 153.6], [-207.5, 155.2], [-207.5, 156.9]]),
  ...group("evergreen", 0.5, 0.45, [[-198, 144.7], [-198, 146.6], [-198, 148.6], [-198, 150.6], [-198, 152.6], [-198, 154.6]]),
  patch("tanTuft", FOOT, { density: 0.35 }),
  // Big curved planter: evergreen spires at the south end, tan switchgrass, greyer seed heads toward the north, a leafy shrub tree at the end.
  ...group("rosemary", 0.95, 0.5, [[-199, 157.6], [-198.4, 158.3], [-198.6, 156.4], [-197.9, 157.5], [-198.7, 155.9]]),
  patch("switchgrass", [[-197.6, 157.3], [-197.6, 158.8], [-196.6, 159.2], [-192.4, 160.5], [-192.4, 157.3]]),
  patch("aromatic", [[-192.4, 157.3], [-192.4, 160.5], [-188.8, 161.2], [-187.7, 161.2], [-187.7, 159.4], [-189.2, 158.8], [-189.2, 157.3]]),
  plant("dogwood", -187.4, 160, 2.6, 1.15),
  // Second planter: the dogwood, a taller bare tree at the corner, red and green shrubs along the back over bare soil.
  plant("dogwood", -183.3, 158.6, 3, 1.4), plant("bareTree", -181, 160.9, 5, 1.5),
  ...group("redMound", 0.72, 0.5, [[-182.6, 157.7], [-181.7, 157.9], [-181.8, 158.8], [-182.9, 157.9]]),
  ...group("evergreen", 0.6, 0.42, [[-180.6, 158.3], [-180.4, 159.1]]), plant("russetMound", -180.5, 157.7, 0.6, 0.45),
  patch("cranesbill", [[-184.2, 157.4], [-184.2, 158.4], [-183.7, 158.2], [-183.5, 157.4]]), ...group("fern", 0.18, 0.2, [[-183.2, 159.8], [-182, 160.3], [-181.6, 159.7]]),
];

const EAST = [
  // Rock garden entry: white stemmed sweetbay, the thin yellow tree, ferns between the rocks and the wall.
  plant("magnolia", -192.3, 165.4, 4.7, 1.3), plant("yellowTree", -189.3, 165.5, 4.3, 1.45),
  ...group("fern", 0.42, 0.48, [[-194.8, 166.3], [-193.6, 166.1], [-192.8, 166.4], [-191.6, 166.2], [-191.4, 165.2], [-190.5, 166.3], [-190.7, 165.4], [-189.9, 166.2], [-188.7, 166.2], [-188.3, 165.3], [-188.9, 164.7],
    [-187.4, 164.9], [-187.9, 166.2], [-193.2, 165.1], [-187, 165.5]]),
  ...group("fern", 0.22, 0.25, [[-191.8, 164], [-193, 165], [-188.7, 164.45]]),
  // Oakleaf hydrangeas in dark red, thicker toward the north.
  ...group("hydrangea", 1.45, 0.72, [[-187, 166], [-186.1, 165.5], [-185.5, 166.2], [-184.2, 166], [-183.4, 165.4], [-182.5, 166.1], [-182.3, 165.3]]),
  ...group("hydrangea", 0.8, 0.5, [[-185.8, 164.95], [-184.1, 165.05]]),
  // Bare shrub trees against the wall, evergreens at its foot, the small dogwood.
  plant("paleTree", -179.5, 165.9, 3.6, 1.5), plant("paleTree", -181.2, 166, 3.2, 1.1), plant("dogwood", -175.6, 165.4, 3.2, 1.1),
  ...group("evergreen", 0.72, 0.45, [[-180.4, 166.2], [-178.4, 166.1], [-177.2, 166], [-176.2, 166.1]]),
  // Aster mounds spill toward the walk, then the tall yellow shrub and the leafy green tree by the big boulder.
  plant("asterGreen", -176.4, 164.7, 0.38, 0.42),
  ...group("aster", 0.62, 0.62, [[-174.6, 164.25], [-173.7, 163.9], [-173.9, 165.1]]), ...group("asterGreen", 0.7, 0.62, [[-173, 164.5], [-172.8, 163.7]]),
  plant("yellowShrub", -171.9, 164.6, 2.7, 0.95), plant("liriope", -172.1, 163.45, 0.42, 0.3), plant("greenTree", -167.7, 164.6, 5.6, 1.75),
  ...group("russetMound", 0.42, 0.42, [[-169.1, 162.6], [-169.1, 163.7]]), ...group("fern", 0.35, 0.42, [[-170.2, 164.4], [-169, 164], [-168.9, 165.2], [-167.1, 163.4], [-166.2, 164.4], [-166.4, 163]]),
  patch("cranesbill", [[-169.9, 163], [-169.6, 164.2], [-166.2, 164], [-166.2, 162], [-167.5, 161.9]]),
  // Bench bay bare trees over low ferns, then sedge and straw toward the steps.
  plant("paleTree", -163, 164.3, 4.4, 1.35), plant("redleafTree", -158.5, 164.3, 3.9, 1.25),
  ...group("fern", 0.26, 0.34, [[-164.5, 164.1], [-164.3, 164.9], [-163.8, 163.8], [-163.4, 164.9], [-162.4, 163.8], [-162.2, 164.8], [-161.8, 164.2], [-165.2, 163.6], [-165.4, 164.5]]),
  patch("sedge", [[-159.9, 163.5], [-158, 162.4], [-152.4, 163.3], [-152.4, 165.1], [-161, 165.1], [-160, 164.3]], { density: 1.3 }),
  patch("cranesbill", [[-157.9, 162], [-157.9, 162.4], [-152.6, 162.8], [-152.6, 162.45], [-156, 162.2]], { density: 0.3 }),
];

const WEST = [
  // Long bed behind the bench: tiered evergreen, russet shrubs, the little gold tree, then sedge lawn around the second dogwood.
  plant("tieredTree", -178.2, 158.7, 2.6, 1), ...group("russetMound", 0.52, 0.48, [[-178.7, 158], [-177.7, 158.1], [-177.2, 159], [-176.6, 158.3], [-177.8, 159.4]]),
  ...group("evergreen", 0.4, 0.36, [[-178.8, 159.2], [-176.7, 157.9]]), plant("goldTree", -175.3, 158.8, 2.7, 0.65), plant("dogwood", -172.3, 158.5, 3, 1.4),
  patch("sedgeLawn", [[-176.4, 157.7], [-176.4, 159.3], ...walkSide("west", -174.7, -171.9, 0.3), [-171.7, 158.6], [-168.6, 158.2], [-168.2, 157.7]]),
  patch("liriope", [[-176.4, 157.65], [-176.4, 158.1], [-168.4, 158], [-168.4, 157.65]], { h: 0.26, density: 0.6 }),
  // Cranesbill and low red shrubs by the lamp and the tan rock, turning to pine straw with thin twigs.
  patch("cranesbill", [[-171, 158.3], ...walkSide("west", -170.6, -166.9, 0.12), [-167.2, 157.9], [-169, 158]]),
  ...group("russetMound", 0.42, 0.42, [[-169.7, 158.4], [-168.6, 158], [-165.8, 157.8]]),
  ...group("russetMound", 0.5, 0.42, [[-165, 158.1], [-164.2, 157.7], [-163.5, 158.2], [-162.7, 157.8], [-162, 158.2], [-161.2, 157.8]]),
  ...group("heather", 0.4, 0.34, [[-165.5, 157.75], [-163.8, 158.3], [-160.6, 158.2]]), patch("cranesbill", [[-166, 158.1], [-166, 158.55], [-164.9, 158.4], [-165, 158]]),
  ...group("twigShrub", 0.42, 0.3, [[-160, 157.8], [-159.2, 158.3], [-158.6, 157.7], [-157, 158.4], [-156.6, 157.7], [-155.9, 158], [-154.6, 157.8], [-154, 158.3]]),
  plant("sprout", -158.1, 157.9, 0.6, 0.25),
  patch("paleLeaves", [[-158.2, 158.05], [-158.1, 158.45], [-156.4, 158.6], [-156.2, 158.2], [-157.2, 158]]), // big pale magnolia leaves trailing north of it
  // North corner bed: low cream and orange shrubs, dusky heathers and a few straw tufts near the white boulder.
  ...group("abelia", 0.36, 0.34, [[-151.3, 157.2], [-150.6, 158], [-150, 157.1], [-149.5, 157.8], [-151.2, 158.6], [-150, 158.7], [-149.2, 157]]),
  ...group("heather", 0.32, 0.32, [[-151.4, 156.8], [-150.7, 156.7], [-149.6, 156.7]]), ...group("tanTuft", 0.26, 0.2, [[-148.8, 156.6], [-148.4, 156.9]]),
];

const NORTH = [
  // Tan tufts in rows along the glass, and grass at the foot of the historic wing.
  patch("tanTuft", STRIP), patch("liriope", HISTORIC),
  // Plaza bed: three small purple leaved trees and a pale bare one over glossy groundcover, evergreen mounds by the rail.
  plant("purpleTree", -143.7, 151.6, 4.4, 1.35), plant("paleTree", -143.8, 154.3, 5.2, 1.35), plant("purpleTree", -141.3, 153.3, 4.4, 1.35), plant("purpleTree", -137.7, 149.2, 4.2, 1.25),
  patch("groundcover", [[-145.3, 150.8], [-145.3, 153.4], [-143, 154.6], [-140.4, 153], [-139.4, 150.8], [-140.4, 150.4], [-142.1, 153]]),
  patch("cranesbill", [[-145.3, 153.5], [-145.3, 156], [-143.4, 155.3], [-143, 154.7]]), patch("groundcover", [[-137.4, 147.6], [-138.8, 149], [-137.2, 150.6], [-135, 148.9]], { density: 0.6 }),
  ...group("evergreen", 0.85, 0.6, [[-140.4, 152.5], [-139.4, 151.9], [-138.6, 151.2], [-141.6, 151.5]]),
  // Triangle bed: bare young trees, a leafy one behind the pedestal, sedges and ferns.
  plant("paleTree", -140.4, 161.2, 4.6, 1.35), plant("yellowTree", -139.7, 159.3, 3.8, 0.95), plant("bareTree", -147.2, 163.1, 4.4, 1.2),
  patch("sedge", [[-139.6, 158.4], [-140.4, 163.2], [-149, 163.4], [-149, 162.8], [-142.5, 160.6]], { density: 0.9 }),
  ...group("fern", 0.3, 0.36, [[-141.8, 162.4], [-141, 160.4], [-145.2, 163], [-142.8, 163], [-147.8, 163]]), ...group("evergreen", 0.35, 0.32, [[-140.2, 162.8], [-144.4, 162.4]]),
];

export const GARDEN_PLANTS: GardenPart = { plants: [...LITTER, ...SOUTH, ...EAST, ...WEST, ...NORTH, patch("mulch", PAVILION_WEST, { density: 0.4 })] };
