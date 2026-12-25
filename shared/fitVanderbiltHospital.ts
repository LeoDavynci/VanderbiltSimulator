// Vanderbilt University Hospital above the Medical Center Drive forecourt. The 1980 building is a pair of brick towers with chamfered,
// projecting corners that step back twice, joined by a tall lift core. The 2009 Critical Care Tower stands against the south side.
// Plan and roof levels: 0.5 m USGS roof heights. Skins: Google Earth 3D dated 10/12/2025. The forecourt stays in fitMedicalDrive.ts.
import type { Slab, Volume, WallBand } from "./buildingSpecs";
import { arc, box, clockwise, layered, planVolume, type Plan } from "./wallBands";

const brick: Partial<Volume> = { facade: "brick_mcn_plain", roofColor: "mcguginRust" };
const SILLS = [9.1, 13.35, 17.6, 22.25, 26.48, 30.71, 34.94, 39.17, 43.4];
const WINDOW = 1.79, DEPTH = 0.75, FLOOR = 8.1;
export const TERRACES = [22.3, 30.8, 47.1] as const;

// The two lower steps fill in the walls between the projecting corners, the top step leaves them free.
export const NORTH_TOWER: readonly [Plan, Plan, Plan] = [
  [[-618, 162.5], [-610, 170], [-610, 196.6], [-618, 204.1], [-643.5, 204.1], [-651.5, 196.8], [-646, 191], [-646, 173], [-642, 162.5]],
  [[-618, 162.5], [-610, 170], [-612.7, 173], [-612.7, 193.8], [-610, 196.6], [-618, 204.1], [-620.5, 201.6], [-641, 201.6], [-643.5, 204.1], [-651.5, 196.8], [-646, 191], [-646, 173], [-642, 165.5], [-621, 165.5]],
  [[-618, 162.5], [-610, 170], [-616.5, 176.5], [-616.5, 190], [-610, 196.6], [-618, 204.1], [-623.5, 198.8], [-638, 198.8], [-643.5, 204.1], [-651.5, 196.8], [-646, 191], [-646, 173], [-641.5, 169], [-624.5, 169]],
];
export const SOUTH_TOWER: readonly [Plan, Plan, Plan] = [
  [[-661.5, 196.8], [-669.5, 204.1], [-703, 204.1], [-703, 162.5], [-672, 162.5], [-668, 173], [-668, 191]],
  [[-661.5, 196.8], [-669.5, 204.1], [-672, 201.6], [-693, 201.6], [-695.5, 204.1], [-703, 204.1], [-703, 163], [-694, 165.5], [-672, 165.5], [-668, 173], [-668, 191]],
  [[-661.5, 196.8], [-669.5, 204.1], [-675, 198.8], [-690, 198.8], [-695.5, 204.1], [-703, 204.1], [-703, 165], [-696, 165], [-690.5, 169], [-672, 169], [-668, 176], [-668, 191]],
];
const towers = [NORTH_TOWER, SOUTH_TOWER].flatMap((steps) => steps.map((plan, i) =>
  layered(plan, i === 0 ? FLOOR : TERRACES[i - 1]!, TERRACES[i]!, SILLS, WINDOW, DEPTH, brick)));

const metal: Partial<Volume> = { solidWall: "medSilver", y0: FLOOR };
const PAD: readonly (readonly [number, number])[] = [[-688.3, 191.6], [-674.3, 173.9]];
const CCT_TOP = 46;

export const HOSPITAL_UPPER: Volume[] = [
  ...towers.flatMap((t) => t.volumes),
  // Set-back plant floors and the louvred corner rooms.
  planVolume([[-621, 176], [-621, 191], [-624, 194], [-638.5, 194], [-641.5, 191], [-641.5, 176], [-638.5, 173], [-624, 173]], 51.9, { ...brick, y0: 47 }),
  ...([[-617.8, 170.2], [-643.6, 196.8], [-696, 169.5]] as const).map(([u, w]) => box([u - 3.6, u + 3.6], [w - 3.6, w + 3.6], 49.7, { y0: 47, turn: 45, solidWall: "medPlant" })),
  // Court between the towers.
  box([-668, -646], [173, 190], 18.6, { ...brick }),
  box([-668, -646], [190, 203], 22.4, { ...brick, y0: FLOOR }),
  // Lift core.
  planVolume([[-642.5, 157], [-642.5, 165], [-649.5, 173], [-664, 173], [-672, 166], [-672, 157], [-664.5, 149.5], [-649.5, 149.5]], 54.2, brick),
  box([-664, -650], [156.5, 172.5], 64.4, { y0: 54.2, solidWall: "medPlant" }),
  box([-658.5, -650.5], [157.5, 163.5], 66.5, { y0: 64.4, solidWall: "medPlant" }),
  // Forecourt level behind the drive, and the low west and north blocks.
  box([-767, -668], [150.2, 163], 19.7, brick),
  box([-766, -668], [163, 190], FLOOR, brick),
  box([-646, -612], [162.5, 190], FLOOR, brick),
  box([-641, -628], [159.5, 162.5], 8.7, brick),
  planVolume([[-598.5, 169.5], [-598.5, 190], [-612, 191.4], [-612, 162.5], [-605, 162.5]], 9, brick),
  // Critical Care Tower: brick with pale window strips on the street side, silver metal on the west side and along the roof.
  box([-767, -727], [157.4, 192], CCT_TOP, { ...brick, y0: FLOOR }),
  box([-727, -703], [157.4, 174.5], CCT_TOP, { ...brick, y0: FLOOR }),
  box([-727, -703], [174.5, 204.1], 43, { ...brick, y0: FLOOR }),
  box([-767, -727], [192, 204.1], 43, { ...brick, y0: FLOOR }),
  box([-767, -727], [157.4, 192], 50.4, { y0: CCT_TOP, solidWall: "medSilver" }),
  box([-727, -703], [157.4, 174.5], 50.4, { y0: CCT_TOP, solidWall: "medSilver" }),
  box([-764.5, -708], [201.8, 204.1], 50.6, { y0: 43, solidWall: "medSilver" }),
  box([-767, -764.5], [192, 204.1], 50.6, { y0: 43, solidWall: "medSilver" }),
  box([-766.8, -703], [156.6, 157.4], 50.4, metal),
  box([-716.5, -704.5], [153.5, 160], 53.6, metal),
  box([-744.5, -734.5], [154.6, 157], 50.8, metal),
  // Helipad: two octagonal decks on a frame over the south tower.
  box([-684, -676], [178, 188], 56.6, { y0: 47, solidWall: "medPlant" }),
  ...PAD.map(([u, w]) => planVolume(arc(u, w, 7.6, 22.5, 337.5, 7), 57.8, { y0: 56.9, roofColor: "helipad", solidWall: "medSilver" })),
];

const unit = (u: number, w: number, y0: number, long: number): Slab[] => [
  { u: [u - long / 2, u + long / 2], w: [w - 3.6, w + 3.6], y0, h: 8.6, tone: "medSilver" },
  ...[-1, 1].map((side): Slab => ({ u: [u + side * long / 4 - 1.9, u + side * long / 4 + 1.9], w: [w - 1.9, w + 1.9], y0: y0 + 8.6, h: 0.12, tone: "medPlant" })),
];
const cross = (u: number, w: number): Slab[] => [
  { u: [u - 4.2, u + 4.2], w: [w - 1.4, w + 1.4], turn: -51.7, y0: 57.8, h: 0.04, tone: "white" },
  { u: [u - 1.4, u + 1.4], w: [w - 4.2, w + 4.2], turn: -51.7, y0: 57.81, h: 0.04, tone: "white" },
];
export const HOSPITAL_ROOF: Slab[] = [
  { u: [-688.8, -673.8], w: [178.75, 186.75], turn: -51.7, y0: 57.21, h: 0.55, tone: "helipad" },
  ...PAD.flatMap(([u, w]) => cross(u, w)),
  ...unit(-723, 197, 43, 11), ...unit(-742, 197, 43, 12), ...unit(-757, 197, 43, 9),
  // Glazed roof over the care tower's atrium.
  ...Array.from({ length: 6 }, (_, i): Slab => ({ u: [-725 + i * 3.7, -721.8 + i * 3.7], w: [177, 190], y0: 43, h: 1.6, tone: "blairGlass" })),
];

const careSills = [9.1, 13.35, 17.6, 22.25, 26.48, 30.71, 34.94, 39.17];
export const HOSPITAL_BANDS: WallBand[] = [
  ...towers.map((t) => t.band),
  { path: clockwise([[-642.5, 157], [-642.5, 165], [-649.5, 173], [-664, 173], [-672, 166], [-672, 157], [-664.5, 149.5], [-649.5, 149.5]]), closed: true, y: SILLS, h: 1.5, glass: "bronze", frame: "iron", pitch: 3, bays: { width: 3.4, every: 6 } },
  // Street and south sides: a pale strip of windows and panels on every floor.
  { path: [[-703, 204.1], [-767, 204.1]], y: careSills, h: 2.35, glass: "blue", frame: "cream", pitch: 1.75, panels: 3 },
  // The clinic and its stair shaft stand against the lower and western parts of the south wall.
  { path: [[-767, 204.1], [-767, 173]], y: careSills.slice(3), h: 2.35, glass: "blue", frame: "cream", pitch: 1.75, panels: 3 },
  // West side: tall blue bays in the metal skin.
  { path: [[-766.8, 156.6], [-745, 156.6]], y: careSills.slice(2), h: 2.7, glass: "blue", frame: "silver", pitch: 1.6, bays: { width: 5, every: 7 } },
  { path: [[-734, 156.6], [-717, 156.6]], y: careSills.slice(2), h: 2.7, glass: "blue", frame: "silver", pitch: 1.6, bays: { width: 5, every: 7 } },
  { path: [[-734, 150.2], [-703, 150.2]], y: SILLS.slice(0, 2), h: WINDOW, glass: "bronze", frame: "iron", pitch: 2.4 },
  { path: [[-612, 162.5], [-605, 162.5], [-598.5, 169.5], [-598.5, 190]], y: [5.9], h: 2, glass: "bronze", frame: "iron", pitch: 2.4 }, // the plaza is five metres above the drive here
];
