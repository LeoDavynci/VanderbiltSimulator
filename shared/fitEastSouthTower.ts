// Medical Center East, South Tower (2004): a tower with two rounded corners, a lower wing and a cream podium stepping out to 21st Avenue,
// where the ground is about six metres higher than on the drive. Plan and levels: 0.5 m USGS roof heights. Skins: Google Earth 3D dated
// 10/12/2025 and the VUMC Reporter photo of the Bill Wilkerson Center entrance (2004).
import type { FittedDoor, FittedSign, Massing, Pavement, Slab, Volume, WallBand } from "./buildingSpecs";
import { arc, box, clockwise, planVolume, type Plan } from "./wallBands";

const brick: Partial<Volume> = { facade: "brick_mcn_plain" };
const northeast = arc(-684, 252, 10, 0, 90, 5), southwest = arc(-732, 231, 8, 180, 270, 4);
const tower: Plan = clockwise([...northeast, [-740, 262], ...southwest, [-674, 223]]);
const wingBow = arc(-702, 268, 11, 0, 90, 5), podiumBow = arc(-691, 271, 11, 0, 90, 3);
const DRIVE = [4.6, 8.8, 13, 17.2], HIGH = [25.6, 29.8, 34, 38.2];

export const EAST_SOUTH_VOLUMES: Volume[] = [
  box([-740, -673], [224.9, 262], 4.4, brick),
  planVolume(tower, 44, { ...brick, y0: 4.4 }),
  // Floors two to five hang over the walk beside the drive.
  box([-739, -673], [220.5, 223], 23, { ...brick, y0: 4.4 }),
  box([-731, -680], [229, 256], 49.1, { y0: 44, solidWall: "white", roofColor: "slate" }),
  box([-731, -719], [219.9, 226], 50.5, { ...brick, y0: 4.4 }),
  box([-746, -740], [231.5, 243], 35.1, brick),
  // Lower wing and its planted terrace.
  planVolume([[-691, 255], ...wingBow, [-744.5, 279], [-744.5, 255]], 35, { ...brick, roofColor: "slate" }),
  box([-725, -704], [262.3, 266.5], 35.3, { y0: 35, solidWall: "medCream", roofColor: "sage" }),
  planVolume([[-680, 255], ...podiumBow, [-741, 282], [-741, 255]], 25.1, { solidWall: "medCream", roofColor: "slate" }),
  // Lobby between the two towers, at the level of the 21st Avenue drop-off.
  box([-673.8, -665.8], [250, 262], 9.9, { solidWall: "medCream" }),
  // Vaulted glass link to the North Tower, cream on the avenue side.
  box([-675, -665], [224, 253], 45.8, { y0: 4.4, solidWall: "medCream" }),
  box([-674, -666], [227, 252], 48.6, { y0: 45.8, solidWall: "blairGlass" }),
];
export const EAST_SOUTH_SLABS: Slab[] = [
  // Cream corner blocks at the top of the brick.
  ...[-740, -724, -708].map((u): Slab => ({ u: [u, u + 1.4], w: [262, 262.12], y0: 42.2, h: 1.6, tone: "medCream" })),
  ...[-744.4, -702.6].map((u): Slab => ({ u: [u, u + 1.4], w: [279, 279.12], y0: 33.2, h: 1.6, tone: "medCream" })),
  { u: [-688.6, -685.4], w: [223.7, 224.95], y0: 0, h: 0.45, tone: "patio", facadeGrade: true, foundation: true }, // step up to the drive door
  // Drop-off canopy over the loop road, 12.7 m in the laser survey. Two columns stand on the island and two by the lobby, clear of the road.
  { u: [-675.4, -660.5], w: [262, 273.2], y0: 12.1, h: 0.6, tone: "medSilver" },
  ...[-671.2, -663.4].flatMap((u) => [262.9, 270.4].map((w): Slab => ({ u: [u - 0.35, u + 0.35], w: [w - 0.35, w + 0.35], y0: 3, h: 9.1, tone: "medCream" }))),
];
export const EAST_SOUTH_DOORS: FittedDoor[] = [
  { u: -687, w: 224.9, y: 0.65, width: 2.5, height: 2.8, axis: "w", flip: true, glazed: true },
  { u: -668.2, w: 262, y: 3.58, width: 3.2, height: 2.9, axis: "w", glazed: true, storefront: true },
  { u: -699, w: 282, y: 6, width: 3.6, height: 2.9, axis: "w", glazed: true, storefront: true },
];
// Paved kerb in front of the lobby, the island inside the loop road, and the walk from 21st Avenue to the podium door.
export const EAST_SOUTH_PAVEMENTS: Pavement[] = [
  { points: [[-678, 262], [-657, 262], [-657, 263.4], [-678, 262.9]], tone: "paving" },
  { points: [[-673.4, 268.4], [-660.8, 268.8], [-660.8, 284], [-673.4, 284.4]], tone: "paving" },
];
export const EAST_SOUTH_WALKS: Massing["walks"] = [{ points: [[-699, 305], [-699, 282.2]], width: 3, tone: "sidewalk" }];
export const EAST_SOUTH_SIGNS: FittedSign[] = [
  { axis: "w", u: -699, w: 282.06, y0: 21.9, width: 19, height: 1.7, text: "Vanderbilt Bill Wilkerson Center", bg: "transparent", fg: "#3a332c" },
  { axis: "w", u: -670, w: 253.06, y0: 43.2, width: 9.4, height: 1, text: "Medical Center East", bg: "transparent", fg: "#40362f" },
];
export const EAST_SOUTH_BANDS: WallBand[] = [
  // Walk-level windows under the overhang, either side of the drive door.
  { path: [[-739, 224.9], [-692, 224.9]], y: [1], h: 2.3, glass: "dark", frame: "iron", pitch: 1.6, bays: { width: 4.8, every: 6.7 } },
  { path: [[-739, 220.5], [-731, 220.5]], y: DRIVE, h: 2.05, glass: "bronze", frame: "iron", pitch: 1.5 },
  { path: [[-718.9, 220.5], [-673, 220.5]], y: DRIVE, h: 2.05, glass: "bronze", frame: "iron", pitch: 1.5 },
  { path: [...southwest, [-731, 223]], y: HIGH, h: 2.05, glass: "bronze", frame: "iron", pitch: 1.5 },
  { path: [[-718.9, 223], [-675, 223]], y: HIGH, h: 2.05, glass: "bronze", frame: "iron", pitch: 1.5 },
  { path: [[-740, 262], [-740, 243]], y: [35.6, 39.6], h: 2.05, glass: "bronze", frame: "iron", pitch: 1.5 },
  // Mirror glass on the rounded corners, floor to roof.
  { path: northeast, y: Array.from({ length: 9 }, (_, i) => 5.2 + i * 4.2), h: 4.1, glass: "blue", frame: "iron", pitch: 1.4, rails: [2] },
  { path: [[-684, 262], [-702, 262]], y: [35.4, 39.6], h: 4.1, glass: "blue", frame: "iron", pitch: 1.4, rails: [2] },
  { path: wingBow, y: [25.3, 28.5, 31.7], h: 3, glass: "blue", frame: "iron", pitch: 1.4, rails: [1.5] },
  // Brick bays on the avenue side.
  { path: [[-703, 262], [-740, 262]], y: [36.4, 40.2], h: 2.1, glass: "dark", frame: "iron", pitch: 1.8, bays: { width: 6.4, every: 8.2 } },
  { path: [[-703, 279], [-744, 279]], y: [26.2, 29.3, 32.2], h: 1.7, glass: "dark", frame: "iron", pitch: 1.8, bays: { width: 6.4, every: 8.2 } },
  // Mirror glass wraps the south end of the wing, down to the avenue.
  { path: [[-741.6, 279], [-744.5, 279], [-744.5, 262]], y: [6.6, 10.3, 14, 17.7, 21.4, 25.1, 28.8], h: 3.6, glass: "dark", frame: "iron", pitch: 1.45, rails: [1.8] },
  // Tall podium windows between the cream piers.
  { path: [[-691.2, 282], [-741, 282]], y: [9.2], h: 11.6, glass: "dark", frame: "iron", pitch: 1.5, rails: [2.9, 5.8, 8.7], bays: { width: 6, every: 8.2 } },
  { path: podiumBow, y: [9.2], h: 11.6, glass: "dark", frame: "iron", pitch: 1.4, rails: [2.9, 5.8, 8.7], bays: { width: 4.4, every: 5.5 } },
];
