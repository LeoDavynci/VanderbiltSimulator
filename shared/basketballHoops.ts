// Not imported from ./coords: that pulls in proj4, and the relay is built without the game's packages.
type Local = { x: number; z: number };
import { RIM_X } from "./arena";
import { gridPoint, toGrid } from "./grid";
import { ELEVATION, MEMORIAL_ARENA } from "./interiors/memorialArena";

// Every basketball hoop in the playable map. One entry per hoop, all drawn with the one model in src/world/basketballHoops.ts.
// Each is placed by its pole and the way it faces into play, so the pole meets the ground and the ring lands CONFIG.basketball.hoop.overhang ahead.
export interface HoopSite {
  place: string;
  x: number; z: number; // the pole, local meters
  yaw: number; // the way the hoop faces, 0 north, clockwise
  /** The fitted court it stands on: height over the base of a building. Without one it stands on the ground. */
  court?: { building: string; y: number };
  /** The court inside a building it hangs over, up where the interiors are drawn. The interior draws the stand that holds it. */
  indoor?: IndoorCourt;
}
/** Where an indoor court lies on its building's grid. y: world height of its wood; wood: half its size; pit: the floor round it, below the wood. */
export interface IndoorCourt { grid: number; centre: readonly [number, number]; y: number; wood: readonly [number, number]; pit: number }

/** The floor of an indoor court at this spot. The stands round it are for whoever asks to add. */
export function courtFloor(c: IndoorCourt, x: number, z: number): number {
  const [u, w] = toGrid(c.grid, x, z);
  return c.y + (Math.abs(u - c.centre[0]) < c.wood[0] && Math.abs(w - c.centre[1]) < c.wood[1] ? 0 : c.pit);
}

/** A fitted house court: pole and facing in the house's survey grid. Pole spots come from the photo fits in shared/offcampus. */
export interface HouseHoop { place: string; building: string; grid: number; y: number; pole: [number, number]; face: [number, number] }
export const HOUSE_HOOPS: readonly HouseHoop[] = [
  { place: "Lambda Chi Alpha", building: "way/1052259460", grid: 59.1, y: 0.11, pole: [-265.62, 83.43], face: [0, -1] },
  { place: "Beta Theta Pi", building: "way/544597201", grid: 58.6, y: 0.117, pole: [-262.4, 85.7], face: [0, 1] },
  { place: "Phi Delta Theta", building: "way/544597220", grid: 58.5, y: 1.09, pole: [-462.56, 42.74], face: [-1, 0] },
  { place: "Sigma Chi", building: "way/544597246", grid: 59, y: 0.38, pole: [-459.24, 83], face: [-1, 0] },
  { place: "Alpha Tau Omega", building: "way/544597218", grid: 58.5, y: 0.23, pole: [-462.51, -54.15], face: [-1, 0] },
  { place: "2402 Vanderbilt Place", building: "way/1052134888", grid: 60.2, y: 1.21, pole: [-344.55, 100.25], face: [1, 0] },
  { place: "2402 Vanderbilt Place", building: "way/1052134888", grid: 60.2, y: 1.21, pole: [-330.35, 100.25], face: [-1, 0] },
  { place: "Alpha Epsilon Pi", building: "way/544597235", grid: 58.1, y: 1.15, pole: [-344.05, 80.93], face: [1, 0] },
  { place: "Alpha Epsilon Pi", building: "way/544597235", grid: 58.1, y: 1.15, pole: [-329.15, 80.93], face: [-1, 0] },
];

/** Which ends of the park court have hoops, north first. The 2026 aerial shows both. */
const PARK_ENDS = { north: true, south: true };

/**
 * The two OpenStreetMap courts (leisure=pitch, sport=basketball) that lie on the playable terrain. The map gives the outline, the aerial
 * photo gives the hoops, good to about 0.7 m: three at each short end of the park court, one half court goal on the west side at the Rec Center.
 * from and to are the ends of the side the poles stand on, with play to the right of the walk from one to the other. at: share of the way along.
 */
export const MAPPED_COURTS: readonly { place: string; way: string; from: Local; to: Local; at: readonly number[] }[] = [
  { place: "Fannie Mae Dees Park", way: "way/681189592", from: { x: -346.76, z: -1346.94 }, to: { x: -333.39, z: -1347.89 }, at: PARK_ENDS.north ? [0.24, 0.54, 0.85] : [] },
  { place: "Fannie Mae Dees Park", way: "way/681189592", from: { x: -334.73, z: -1366.37 }, to: { x: -348.09, z: -1365.41 }, at: PARK_ENDS.south ? [0.19, 0.48, 0.81] : [] },
  { place: "Recreation and Wellness Center", way: "way/724135900", from: { x: -591.41, z: -960.53 }, to: { x: -589.56, z: -945.48 }, at: [0.46] },
];

const MEMORIAL: IndoorCourt = { grid: 60.7, centre: MEMORIAL_ARENA.centre, y: ELEVATION + MEMORIAL_ARENA.floor, wood: MEMORIAL_ARENA.hall!.wood, pit: MEMORIAL_ARENA.hall!.pit };
const OVERHANG = 1.28; // CONFIG.basketball.hoop.overhang, which this file cannot import

/** Told over the network by their place in this list: add new ones at the end. */
export const HOOP_SITES: readonly HoopSite[] = [
  ...HOUSE_HOOPS.map(({ place, building, grid, y, pole, face }): HoopSite => {
    const [x, z] = gridPoint(grid, ...pole), [dx, dz] = gridPoint(grid, ...face);
    return { place, x, z, yaw: Math.atan2(dx, dz), court: { building, y } };
  }),
  ...MAPPED_COURTS.flatMap(({ place, from, to, at }) => at.map((k): HoopSite => {
    const dx = to.x - from.x, dz = to.z - from.z;
    return { place, x: from.x + dx * k, z: from.z + dz * k, yaw: Math.atan2(dz, -dx) };
  })),
  ...[1, -1].map((end): HoopSite => {
    const [x, z] = gridPoint(MEMORIAL.grid, MEMORIAL.centre[0] + end * (RIM_X + OVERHANG), MEMORIAL.centre[1]), [dx, dz] = gridPoint(MEMORIAL.grid, -end, 0);
    return { place: "Memorial Gymnasium", x, z, yaw: Math.atan2(dx, dz), indoor: MEMORIAL };
  }),
];
