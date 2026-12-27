import { ebiPerimeter } from "./ebiPerimeter";
import { ebiSouth } from "./ebiPhoto";
import type { Massing } from "./buildingSpecs";
import { OLD_GYM_FIT } from "./fitOldGym";
import { ROTHSCHILD_FITS } from "./rothschildFit";

const EBI_GRID = 58.9;
const EBI_ARCADE_FLOOR = 5.15;
const EBI_ARCADE_COVER = 8.95;
const EBI_PORTAL_TOP = 9.2;
const EBI_WEST_COURT_FLOOR = 4.34;
const EBI_NORTH_LINK: [number, number] = [-96.15, -92.55];
const EBI_EAST_LINK: [number, number] = [-93.07, -89.93]; // on the middle of the first cloister bay
const EBI_EAST_STAIR_LINK: [number, number] = [-81.12, -77.58];
const EBI_EAST_STAIR_FOOT = 4.77;
const EBI_EAST_LAWN = 4.98;
const EBI_LAWN_FRONT = -61.37;
const EBI_EAST_APRON_END = -12.8;
const EBI_TERRACE_TOP = 4.43;
const EBI_TERRACE_STAIR = { u: -92.92, w: -40.56, y0: 3.66 };
const EBI_CIRCLE_WALL = -93.15;

function ebiCourtWalk(u: [number, number], w: [number, number], y: number): NonNullable<Massing["pavements"]>[number] {
  return { points: [[u[0], w[0]], [u[1], w[0]], [u[1], w[1]], [u[0], w[1]]], y, tone: "patio", foundation: true };
}

export const CAMPUS_FITS_WEST: Readonly<Partial<Record<string, Massing>>> = {
  // E. Bronson Ingram College. Grid 58.9 follows the OSM outer and four inner rings.
  // 2022 USGS class 6 CHM datum 162.23 m, baked footprint low vertex 162.28 m.
  "relation/10625821": {
    modeledWindows: true, windowShades: true,
    grid: EBI_GRID,
    baseTone: "stone",
    baseWarm: true,
    closedEaves: true,
    volumes: [
      // Carry the south elevation’s paired limestone courses and pale gable edging around the modern wings.
      // West End spine, refs 04/06/07. Separate the flanking cross roofs and the projecting oriel gables.
      { u: [-92.41, -62.83], w: [-110.64, -98.17], eave: 20.5, roof: "gable", ridge: 5.45, ridgeAlong: "u", dormers: 3, gableTrim: 0.16, bands: [4.34, 8.32, 12.55, 16.38, 16.94] },
      { u: [-62.83, -29.5], w: [-108.14, -94.85], y0: EBI_PORTAL_TOP, eave: 20.4, roof: "gable", ridge: 5.55, ridgeAlong: "u", dormers: 3, gableTrim: 0.16, bands: [12.55, 16.38, 16.94] },
      { u: [-62.83, -29.5], w: [-108.14, EBI_NORTH_LINK[0]], eave: EBI_PORTAL_TOP, roof: "flat" },
      { u: [-47.74, -29.5], w: [EBI_NORTH_LINK[0], -94.85], eave: EBI_PORTAL_TOP, roof: "flat" },
      { u: [-29.5, -17.08], w: [-108.14, -94.85], eave: 20.4, roof: "gable", ridge: 5.75, ridgeAlong: "w", gableTrim: 0.16, bands: [4.34, 8.32, 12.55, 16.38, 16.94] },
      { u: [-17.08, 10.49], w: [-106.38, -94.5], eave: 19.6, roof: "gable", ridge: 4.25, ridgeAlong: "u", dormers: 4, gableTrim: 0.16, bands: [4.34, 8.32, 12.55, 16.38, 16.94] },
      { u: [-58.22, -48.38], w: [-110.78, -103.85], eave: 20.65, roof: "gable", ridge: 4.7, ridgeAlong: "w", quoins: true, gableTrim: 0.16, bands: [4.34, 8.32, 12.55, 16.38, 16.94] },
      { u: [-26.83, -16.71], w: [-110.98, -104.6], eave: 20.65, roof: "gable", ridge: 4.9, ridgeAlong: "w", quoins: true, gableTrim: 0.16, bands: [4.34, 8.32, 12.55, 16.38, 16.94] },
      // The 23rd Avenue wing breaks at the raised residence roof and projecting stone oriel gables, refs 05/10/11.
      { u: [-92.36, -80.14], w: [-98.17, -56.48], eave: 15.4, roof: "gable", ridge: 3.8, ridgeAlong: "w", gableTrim: 0.16, bands: [4.4, 8.88, 11.75, 12.31, 14.65] },
      { u: [-95.03, -86.25], w: [-82.77, -65.5], eave: 15.2, roof: "gable", ridge: 2.9, ridgeAlong: "w", gableTrim: 0.16, bands: [4.4, 8.88, 11.75, 12.31, 14.65] },
      // The recessed bay meets the diagonal face, leaving it visible from 23rd Avenue.
      { u: [EBI_CIRCLE_WALL, -86.25], w: [-65.5, -55.31], eave: 15.2, roof: "gable", ridge: 2.9, ridgeAlong: "w", dormers: 3, dormerRun: [0, 0.72], bands: [4.4, 11.35, 14.65], gableTrim: 0.16 },
      { u: [-95.15, -86.25], w: [-73.1, -64.3], eave: 15.55, roof: "gable", ridge: 3.55, ridgeAlong: "u", quoins: true, gableTrim: 0.16, bands: [4.4, 8.88, 11.75, 12.31, 14.65] },
      { u: [-92.47, -82.55], w: [-107.65, -99.6], eave: 20.25, roof: "gable", ridge: 5.7, ridgeAlong: "u", gableTrim: 0.16, bands: [4.34, 8.32, 12.55, 16.38, 16.94] },
      { u: [-80.14, -75.25], w: [-98.17, -96.34], eave: 19.1, roof: "flat", roofColor: "slate" },
      { u: [-80.14, -78.44], w: [-87.35, -64.47], eave: 16.15, roof: "flat", roofColor: "slate" },
      { u: [-80.14, -75.79], w: [-64.47, -57.92], eave: 10.55, roof: "flat", roofColor: "membrane" },
      // The cross wings meet the long roofs at the interior gables. The main court-side wing rises toward West End.
      { u: [-62.83, -50.7], w: [-98.17, -86.07], y0: EBI_PORTAL_TOP, eave: 15.1, roof: "gable", ridge: 4.4, ridgeAlong: "w", gableTrim: 0.16, bands: [11.75, 12.31, 14.78] },
      { u: [-62.83, -50.7], w: [EBI_NORTH_LINK[1], -86.07], eave: EBI_PORTAL_TOP, roof: "flat" },
      { u: [-64.72, -50.7], w: [-86.07, -45.49], y0: EBI_PORTAL_TOP, eave: 15.1, roof: "gable", ridge: 5.35, ridgeAlong: "w", dormers: 5, gableTrim: 0.16, bands: [11.75, 12.31, 14.78] },
      { u: [-64.72, -50.7], w: [-86.07, -62.75], eave: EBI_PORTAL_TOP, roof: "flat" },
      { u: [-64.72, -50.7], w: [-59.35, -45.49], eave: EBI_PORTAL_TOP, roof: "flat" },
      { u: [-66.29, -64.72], w: [-68.62, -64.01], eave: 14.9, roof: "flat", roofColor: "slate", chamfer: 0.45 },
      { u: [-29.5, -17.08], w: [-94.85, -44.94], y0: EBI_PORTAL_TOP, eave: 20.45, roof: "gable", ridge: 5.75, ridgeAlong: "w", dormers: 6, gableTrim: 0.16, bands: [12.2, 16.35, 16.91, 20.2] },
      { u: [-29.5, -17.08], w: [-94.85, EBI_EAST_LINK[0]], eave: EBI_PORTAL_TOP, roof: "flat" },
      { u: [-29.5, -17.08], w: [EBI_EAST_LINK[1], EBI_EAST_STAIR_LINK[0]], eave: EBI_PORTAL_TOP, roof: "flat" },
      { u: [-29.5, -17.08], w: [EBI_EAST_STAIR_LINK[1], -44.94], eave: EBI_PORTAL_TOP, roof: "flat" },
      // The long Kirkland wall owns the whole exposed 22.45 line between its two stepped corner bays.
      // Ref 03 shows transverse gables at the ends. The inside cross wing meets u=10.49, clear of the flank.
      { u: [10.49, 23.43], w: [-107.4, -95.67], eave: 20.55, roof: "gable", ridge: 6.3, ridgeAlong: "u", gableTrim: 0.16, bands: [3.9, 7.9, 12.2, 16.35, 16.91] },
      { u: [10.49, 22.45], w: [-95.67, -70.55], eave: 20.45, roof: "gable", ridge: 6.55, ridgeAlong: "w", dormers: 2, dormerRun: [0.24, 0.63], plainBase: 7.95, bands: [3.9, 7.9, 12.2, 16.35], gableTrim: 0.16 },
      { u: [10.49, 23.57], w: [-70.55, -61.37], eave: 20.45, roof: "gable", ridge: 6.55, ridgeAlong: "u", gableTrim: 0.16, bands: [12.2, 16.35, 16.91, 20.2] },
      { u: [-17.08, 10.49], w: [-73.35, -61.37], eave: 19.15, roof: "gable", ridge: 4.4, ridgeAlong: "u" },
      { u: [9.37, 10.49], w: [-87.7, -80.41], eave: 18.0, roof: "flat", roofColor: "slate" },
      { u: [7.8, 10.49], w: [-75.17, -73.35], eave: 18.0, roof: "flat", roofColor: "slate" },
      { u: [10.52, 16.47], w: [-73.35, -61.62], y0: 19.15, eave: 19.35, roof: "gable", ridge: 4.2, ridgeAlong: "u", solidWall: "brick" },
      // Campus frontage, ref 02. The low dining ridge is 19.5 m and the tall end gable is 26.7 m.
      { u: [-90.18, -64.09], w: [-57.92, -42.52], eave: 14.6, roof: "gable", ridge: 4.85, ridgeAlong: "u", dormers: 4, bands: [5.2, 11.75, 13.88, 14.33], gableTrim: 0.16 },
      { u: [-64.09, -50.7], w: [-45.49, -45.17], eave: 14.1, roof: "flat", roofColor: "slate" },
      { u: [-50.7, -29.5], w: [-59, -45.46], y0: EBI_PORTAL_TOP, eave: 14.5, roof: "gable", ridge: 6, ridgeAlong: "u", bands: [11.8, 12.31, 14.31], gableTrim: 0.16 },
      { u: [-50.7, -32.27], w: [-59, -45.46], eave: EBI_PORTAL_TOP, roof: "flat", bands: [8.91] },
      { u: [-60.31, -53.08], w: [-54.1, -44], eave: 18.15, roof: "gable", ridge: 5.9, ridgeAlong: "w", quoins: true, gableTrim: 0.16, bands: [5.2, 11.75, 13.88, 14.33] },
      { u: [-28.3, -18.01], w: [-52.2, -43.62], eave: 21.0, roof: "gable", ridge: 5.65, ridgeAlong: "w", quoins: true, fittedGableFront: true, gableTrim: 0.2, bands: [8.96, 12.43, 15.94, 18.93, 20.8] },
      ...ebiSouth.volumes,
      ...ebiPerimeter.volumes,
      { u: [-17.08, -13.54], w: [-61.38, -44.94], eave: 19.1, roof: "gable", ridge: 3.4, ridgeAlong: "w" },
      // The low roofs cover the open cloisters on levels 1 and 2.
      { u: [-78.44, -64.72], w: [-84.78, -82.27], y0: 7.16, eave: 7.45, roof: "flat", roofColor: "membrane", solidWall: "brick" },
      { u: [-64.72, -62.83], w: [-86.07, -84.78], eave: 12.9, roof: "flat", roofColor: "slate" },
      { u: [-50.7, -47.74], w: [-94.85, -59], y0: EBI_ARCADE_COVER, eave: 9.24, roof: "flat", roofColor: "membrane", solidWall: "stone" },
      { u: [-32.11, -29.5], w: [-94.85, -59], y0: EBI_ARCADE_COVER, eave: 9.24, roof: "flat", roofColor: "membrane", solidWall: "stone" },
      { u: [-47.74, -32.11], w: [-94.85, -93.08], y0: EBI_ARCADE_COVER, eave: 9.24, roof: "flat", roofColor: "membrane", solidWall: "stone" },
      { u: [-47.74, -32.11], w: [-62.69, -59], y0: EBI_ARCADE_COVER, eave: 9.24, roof: "flat", roofColor: "membrane", solidWall: "stone" },
      // Local CHM maxima on the roof grid. These are brick caps/chimneys, separate from the West End oriels and octagon.
      { u: [-88.2, -84.65], w: [-105.5, -102.9], y0: 21.0, eave: 26, roof: "flat", solidWall: "brick", roofColor: "membrane", bands: [25.7] },
      { u: [-76.3, -73.0], w: [-105.7, -101.9], y0: 23.1, eave: 29.25, roof: "flat", solidWall: "brick", roofColor: "membrane", bands: [28.95] },
      { u: [-35.1, -32.35], w: [-103, -100.1], y0: 24, eave: 28.85, roof: "flat", solidWall: "brick", roofColor: "membrane", bands: [28.55] },
      { u: [-12.55, -10.15], w: [-100.5, -98.35], y0: 22.0, eave: 26.65, roof: "flat", solidWall: "brick", roofColor: "membrane", bands: [26.35] },
      { u: [-25.45, -22.45], w: [-85.15, -82.8], y0: 24, eave: 28.95, roof: "flat", solidWall: "brick", roofColor: "membrane", bands: [28.65] },
      { u: [-88.2, -84.9], w: [-83, -80.7], y0: 17.1, eave: 22.65, roof: "flat", solidWall: "brick", roofColor: "membrane", bands: [22.35] },
      { u: [-87.4, -83.7], w: [-65.1, -62.85], y0: 17.0, eave: 21.75, roof: "flat", solidWall: "brick", roofColor: "membrane", bands: [21.45] },
      { u: [14.4, 17.9], w: [-100.8, -98], y0: 24, eave: 30.95, roof: "flat", solidWall: "brick", roofColor: "membrane", bands: [30.65] },
      { u: [14.4, 18.2], w: [-67.8, -65.4], y0: 24, eave: 30.35, roof: "flat", solidWall: "brick", roofColor: "membrane", bands: [30.05] },
      // OSM octagon, centered (-90.45, -52.04). Class 6 CHM is void at the collar.
      // Full-return DSM (UTM16) sees the ~33.7 m rim, 32-33 m well and 34.6 m pinnacles.
      // Refs 02/05/12 distinguish the open stone lantern and ~27 m break from the brick shaft.
      { u: [-94.72, -86.18], w: [-56.5, -47.58], chamfer: 2.47, eave: 27.4, roof: "flat", solidWall: "brick", towerLights: true },
      // The brick collar climbs from the shaft outline to this 84% scale neck.
      { u: [-94.04, -86.86], w: [-55.79, -48.29], chamfer: 2.07, y0: 27.4, eave: 33.5, roof: "flat", openCrown: true },
    ],
    featureWindows: [
      // Ref 13 shows three pairs of ground-floor lancets between the stairs and corner bays.
      ...[-91.1, -89.7, -81.2, -80.05, -74.78, -73.59].map((w) => ({ u: 22.45, w, y: 4.2, width: 0.76, height: 2.35, arch: 0.48, columns: 1, depth: 0.18, trimTone: "iron" as const })),
      ...[-92.2, -77.55].flatMap((w) => [8.3, 12.5, 16.7].map((y) => ({ u: 23.01, w, y, width: 1.85, height: 2.65, columns: 2 }))),
      // The terrace photo shows tall square-headed dining lights with stone mullions.
      ...[-86.11, -80.76, -75.41, -70.06].map((u): NonNullable<Massing["featureWindows"]>[number] => ({
        u, w: -42.52, y: 5.47, width: 3.48, height: 6.21, axis: "w", columns: 3, profile: "sash",
      })),
      { u: -56.7, w: -44, y: 9.0, width: 3.75, height: 3.9, axis: "w", depth: 0.85, columns: 2, profile: "oriel" },
      // 23rd stone-framed oriels project from the gables; the pointed pair beside the tower sits flush, refs 10/11/12.
      { u: -95.15, w: -68.7, y: 5.35, width: 3.6, height: 7.0, flip: true, depth: 0.78, columns: 2, profile: "oriel" },
      { u: -92.47, w: -103.6, y: 6.05, width: 2.8, height: 7.2, flip: true, depth: 0.62, columns: 3 },
      // West End oriels have flat stone heads, refs 06/07.
      ...[4.7, 8.7, 12.9].map((y) => ({ u: -53.35, w: -110.78, y, width: 3.3, height: 2.85, axis: "w" as const, flip: true, depth: 0.68, columns: 3 })),
      ...[4.6, 8.7, 12.8].map((y) => ({ u: -33.9, w: -108.14, y, width: 2.65, height: 2.85, axis: "w" as const, flip: true, depth: 0.52, columns: 3 })),
      ...[5.15, 9.25, 13.45].map((y) => ({ u: -21.75, w: -110.98, y, width: 3.6, height: 2.9, axis: "w" as const, flip: true, depth: 0.72, columns: 3 })),
      ...ebiSouth.windows,
      ...ebiPerimeter.windows,
    ],
    hoods: ebiSouth.hoods,
    dormers: ebiSouth.dormers,
    // Ground floor doors follow Ready sheet 1. An unnamed one opens into the public rooms, openAir ones stay shut.
    doors: [
      // Refs 08/09: camera (32.94, -78.95), bearing ~264 to the timber door on the +u wall.
      { name: "EBI apartment 1114", u: 22.45, w: -83.95, y: 3.65, width: 1.85, height: 3.25, arch: 0.78, pointed: true, hood: true, glazed: true },
      // Ref 13 separates the timber door from this taller iron screen and its six-riser flight.
      { openAir: true, u: 22.45, w: -77.55, y: 3.65, width: 2.05, height: 3.75, arch: 0.94, pointed: true, iron: true },
      // The painted door beside the iron gate on the lawn side.
      { name: "EBI apartment 1120", u: 2.69, w: EBI_LAWN_FRONT, y: 4.18, width: 1.31, height: 2.4, axis: "w", visual: false },
      // Main courtyard cloister, clockwise from the lobby.
      { u: -49.639, w: -59, y: EBI_ARCADE_FLOOR, width: 1.008, height: 2.7, axis: "w", flip: true, glazed: true },
      { u: -46.2, w: -59, y: EBI_ARCADE_FLOOR, width: 1, height: 2.7, axis: "w", flip: true, glazed: true },
      { u: -36.85, w: -59, y: EBI_ARCADE_FLOOR, width: 1, height: 2.7, axis: "w", flip: true, glazed: true },
      { openAir: true, u: -33.7, w: -59, y: EBI_ARCADE_FLOOR, width: 1, height: 2.4, axis: "w", flip: true },
      { u: -29.5, w: -60.875, y: EBI_ARCADE_FLOOR, flip: true, width: 0.95, height: 2.4, glazed: true },
      { name: "EBI game room", u: -29.5, w: -85.5, y: EBI_ARCADE_FLOOR, flip: true, width: 0.95, height: 2.4, glazed: true },
      // East court: the residence porch, stair 5 and the terrace of apartment 1114.
      { name: "EBI residential halls", u: -5.9, w: -94.5, y: EBI_EAST_LAWN, axis: "w", width: 1.2, height: 2.5, glazed: true },
      { openAir: true, u: 9.2, w: -75.17, y: EBI_EAST_LAWN, axis: "w", flip: true, width: 1, height: 2.4 },
      { openAir: true, u: 9.37, w: -84.05, y: EBI_EAST_LAWN, flip: true, width: 1.85, height: 2.7, glazed: true },
      // West courts: the bridge walk to the residence, servery, dining hall, stairs and the office hall.
      { name: "EBI residential halls", u: -64.72, w: -83.525, y: EBI_WEST_COURT_FLOOR, flip: true, width: 1, height: 2.4, glazed: true },
      { u: -78.44, w: -69.17, y: EBI_WEST_COURT_FLOOR, width: 1.8, height: 2.65, glazed: true },
      { u: -67.67, w: -57.92, y: EBI_WEST_COURT_FLOOR, axis: "w", flip: true, width: 1.1, height: 2.6, glazed: true },
      { openAir: true, u: -66.29, w: -67.4, y: EBI_WEST_COURT_FLOOR, flip: true, width: 1, height: 2.4 },
      { openAir: true, u: -78.44, w: -83.525, y: EBI_WEST_COURT_FLOOR, width: 1, height: 2.4 },
      { name: "EBI office restroom", u: -80.14, w: -95.5, y: EBI_WEST_COURT_FLOOR, width: 1, height: 2.4 },
      // Alumni-facing entrance under the dining wing's projecting oriel.
      { u: -56.7, w: -44, y: 5.13, width: 2.75, height: 3.15, axis: "w", arch: 0.85, pointed: true, glazed: true },
      // Dining terrace, in the middle light of a window and proud of its sill, and great room terrace, between two windows.
      { u: -86.11, w: -42.32, y: EBI_TERRACE_TOP, width: 1.1, height: 2.7, axis: "w", glazed: true, inWindow: true },
      { u: -70.06, w: -42.32, y: EBI_TERRACE_TOP, width: 1.1, height: 2.7, axis: "w", glazed: true, inWindow: true },
      { u: -13.54, w: -52.52, y: 4.46, width: 1.1, height: 2.7, glazed: true, inWindow: true },
      // Ref 10: the recessed outer 23rd door at the north end, beyond the tall stone window bays.
      { openAir: true, u: -92.47, w: -101.0, y: 0.59, width: 2.25, height: 3.85, flip: true, arch: 1.05, pointed: true },
    ],
    // The five short bays and ten long bays follow the piers on sheets 1 and 2.
    arcade: [
      { u: [-48.22, -47.74], w: [-93.08, -62.69], y: EBI_ARCADE_FLOOR, top: EBI_ARCADE_COVER, bays: 10, axis: "w", cover: [-50.7, -48.22] },
      { u: [-32.11, -31.63], w: [-93.08, -62.69], y: EBI_ARCADE_FLOOR, top: EBI_ARCADE_COVER, bays: 10, axis: "w", cover: [-31.63, -29.5] },
      { u: [-47.74, -32.11], w: [-93.56, -93.08], y: EBI_ARCADE_FLOOR, top: EBI_ARCADE_COVER, bays: 5, cover: [-94.85, -93.56] },
      { u: [-47.74, -32.11], w: [-62.69, -62.21], y: EBI_ARCADE_FLOOR, top: EBI_ARCADE_COVER, bays: 5, cover: [-62.21, -59] },
      // Sheet 1: the walk between the west courts runs between two rows of piers, from door to door. No vault: over a walk this low it would hang across the arches.
      { u: [-78.44, -64.72], w: [-84.78, -84.3], y: EBI_WEST_COURT_FLOOR, top: 7.16, bays: 5 },
      { u: [-78.44, -64.72], w: [-82.75, -82.27], y: EBI_WEST_COURT_FLOOR, top: 7.16, bays: 5 },
    ],
    passages: [
      // Campus portal turns onto the east cloister. In the rotated grid u'=w, w'=-u.
      { bearingOffset: 90, u: [-59, -44.16], w: [29.5, 32.27], floor: [EBI_ARCADE_FLOOR, 5.13], top: EBI_PORTAL_TOP,
        mouth: { width: 2.31, spring: 2.77, height: 3.76 }, vault: { width: 2.47, spring: 2.80, height: 3.84 },
        bands: [], foundation: true, lanterns: [0.32, 0.68],
        recesses: [
          { u: -47.13, side: 1, depth: 0.28, width: 1.74, height: 2.7, rise: 0.36 },
          { u: -47.13, side: -1, depth: 0.28, width: 1.74, height: 2.7, rise: 0.36 },
        ] },
      // The lower covered links join the main court to the west and east courts.
      { u: [-62.83, -50.7], w: EBI_NORTH_LINK, floor: [EBI_WEST_COURT_FLOOR, EBI_ARCADE_FLOOR], top: EBI_PORTAL_TOP,
        mouth: { width: 2.65, spring: 2.35, height: 3.22 }, vault: { width: 2.95, spring: 2.42, height: 3.38 },
        bands: [], foundation: true, lanterns: [0.5], recesses: [
          { name: "EBI residential halls", u: -57.6, side: -1, depth: 0.32, width: 1.01, height: 2.5, rise: 0.42 }] },
      { u: [-64.72, -50.7], w: [-62.75, -59.35], floor: [EBI_WEST_COURT_FLOOR, EBI_ARCADE_FLOOR], top: EBI_PORTAL_TOP,
        mouth: { width: 2.65, spring: 2.35, height: 3.22 }, vault: { width: 2.95, spring: 2.42, height: 3.38 },
        bands: [], foundation: true, lanterns: [0.5], recesses: [
          { name: "EBI residential halls", u: -58.9, side: -1, depth: 0.32, width: 1.01, height: 2.5, rise: 0.42 }] },
      { u: [-29.5, -17.08], w: EBI_EAST_LINK, floor: [EBI_ARCADE_FLOOR, 5.04], top: EBI_PORTAL_TOP,
        mouth: { width: 2.3, spring: 2.43, height: 3.25 }, vault: { width: 2.7, spring: 2.47, height: 3.4 },
        bands: [], foundation: true, lanterns: [0.28, 0.72], recesses: [
          { name: "EBI residential halls", u: -23.25, side: -1, depth: 0.3, width: 1.01, height: 2.5, rise: 0.42 },
          { name: "EBI game room", u: -23.2, side: 1, depth: 0.3, width: 1.01, height: 2.5, rise: 0.42 }] },
      // Sheet 1 shows the second eastern link with a short flight at the court end.
      { u: [-29.5, -17.08], w: EBI_EAST_STAIR_LINK, floor: [EBI_ARCADE_FLOOR, EBI_EAST_STAIR_FOOT], top: EBI_PORTAL_TOP,
        steps: { start: -19.87, tread: 0.32, risers: 3 },
        mouth: { width: 2.75, spring: 2.43, height: 3.25 }, vault: { width: 3.05, spring: 2.47, height: 3.4 },
        bands: [], foundation: true, lanterns: [0.3, 0.72],
        recesses: [
          { u: -23.22, side: 1, depth: 0.32, width: 1.01, height: 2.7, rise: 0.42 },
          { name: "EBI game room", u: -23.2, side: -1, depth: 0.32, width: 1.01, height: 2.5, rise: 0.42 }] },
    ],
    stairs: [
      { ...EBI_TERRACE_STAIR, flip: true, width: 2.7, minW: 2.7, rise: EBI_TERRACE_TOP - EBI_TERRACE_STAIR.y0,
        tread: 0.29, light: true, brickCheeks: true, slopedCheeks: true, cheekWidth: 0.28, cheekHeight: 0.3, rails: true },
      // Refs 08/09: eight risers on a straight flight. Baked grade at the toe (26.41, -83.95) is +2.37 m.
      { u: 22.45, w: -83.95, width: 2.15, minW: 2.15, y0: 2.37, rise: 1.28, tread: 0.28, light: true, brickCheeks: true, slopedCheeks: true, cheekHeight: 0.1, cheekWidth: 0.22, rails: true, railSpacing: 0.23 },
      { u: 22.45, w: -77.55, width: 2.05, minW: 2.05, y0: 2.68, rise: 0.97, tread: 0.28, light: true, brickCheeks: true, slopedCheeks: true, cheekHeight: 0.1, cheekWidth: 0.22, rails: true, railSpacing: 0.23 },
    ],
    slabs: [
      ...ebiSouth.slabs,
      ...ebiPerimeter.slabs,
      // The raised stone surround sits outside the clear campus portal throat.
      { u: [-32.64, -32.19], w: [-45.46, -43.94], y0: 5.12, h: 4.22, tone: "stone" },
      { u: [-29.57, -29.12], w: [-44.94, -43.94], y0: 5.12, h: 4.22, tone: "stone" },
      { u: [-32.64, -29.12], w: [-45.46, -44.04], y0: 9.23, h: 0.59, tone: "stone" },
      { u: [-32.71, -29.05], w: [-45.46, -43.98], y0: 9.82, h: 0.17, tone: "stone" },
      { u: [-58.59, -54.81], w: [-44.06, -43.13], y0: 8.80, h: 0.20, tone: "stone" },
      { u: [-58.34, -55.06], w: [-44.06, -43.36], y0: 8.62, h: 0.18, tone: "stone" },
      { u: [-58.62, -54.78], w: [-44.06, -43.10], y0: 12.89, h: 0.24, tone: "stone" },
      // The explicit landing grade sits just under the stair mesh top at 3.65 m.
      { u: [22.43, 24.45], w: [-85.02, -82.88], y0: 3.51, h: 0.12, tone: "stone", facadeGrade: true },
      { u: [22.43, 24.45], w: [-78.57, -76.53], y0: 3.51, h: 0.12, tone: "stone", facadeGrade: true },
      ...[-92.2, -77.55].flatMap((w): NonNullable<Massing["slabs"]> => [
        { u: [22.42, 23.01], w: [w - 1.25, w + 1.25], y0: 7.78, h: 12.67, facade: "brick_peabody_plain" },
        { u: [22.42, 23.13], w: [w - 1.33, w + 1.33], y0: 7.82, h: 0.16, tone: "terracotta" },
        { u: [22.42, 22.91], w: [w - 1.17, w + 1.17], y0: 7.60, h: 0.22, tone: "brick" },
      ]),
      // Ref 09: the separate raised walk at the stepped corner has a stone cap, brick retaining wall and iron rail.
      { u: [23.41, 26.33], w: [-98.25, -95.67], y0: 0.8, h: 1.77, tone: "brick" },
      { u: [23.41, 26.33], w: [-98.25, -95.67], y0: 2.57, h: 0.12, tone: "patio", facadeGrade: true },
      { u: [23.45, 26.3], w: [-101.05, -98.25], y0: 0.8, h: 1.26, tone: "brick" },
      { u: [23.45, 26.3], w: [-104, -101.05], y0: 0.8, h: 0.72, tone: "brick" },
      // The dining terrace is level along the wing, with a capped retaining wall on the lawn side.
      { u: [-92.92, -65.55], w: [-42.54, -38.35], y0: 3.25, h: EBI_TERRACE_TOP - 3.25, tone: "brick", foundation: true, facadeGrade: true },
      { u: [-92.92, -90.18], w: [-47.14, -42.54], y0: 3.21, h: EBI_TERRACE_TOP - 3.21, tone: "brick", foundation: true, facadeGrade: true },
      { u: [-92.92, -65.55], w: [-38.67, -38.29], y0: EBI_TERRACE_TOP, h: 0.51, tone: "brick" },
      { u: [-92.99, -65.50], w: [-38.73, -38.23], y0: 4.94, h: 0.14, tone: "stone" },
      ...([[-47.14, -41.91], [-39.21, -38.67]] as const).flatMap(([from, to]): NonNullable<Massing["slabs"]> => [
        { u: [-92.92, -92.53], w: [from, to], y0: EBI_TERRACE_TOP, h: 0.51, tone: "brick" },
        { u: [-92.98, -92.47], w: [from - 0.05, to + 0.05], y0: 4.94, h: 0.14, tone: "stone" },
      ]),
      { u: [-92.92, -90.17], w: [-47.17, -46.78], y0: EBI_TERRACE_TOP, h: 0.51, tone: "brick" },
      { u: [-92.98, -90.10], w: [-47.22, -46.73], y0: 4.94, h: 0.14, tone: "stone" },
      ...[-92.68, -87.14, -81.55, -75.96, -70.37, -65.84].flatMap((u): NonNullable<Massing["slabs"]> => [
        { u: [u - 0.27, u + 0.27], w: [-38.83, -38.15], y0: 4.30, h: 0.83, tone: "brick" },
        { u: [u - 0.33, u + 0.33], w: [-38.89, -38.09], y0: 5.13, h: 0.13, tone: "stone" },
      ]),
      ...[-88.78, -83.44, -78.09, -72.74, -67.39].flatMap((u): NonNullable<Massing["slabs"]> => [
        { u: [u - 0.19, u + 0.19], w: [-42.58, -42.20], y0: EBI_TERRACE_TOP, h: 9.38, tone: "stone" },
        { u: [u - 0.27, u + 0.27], w: [-42.59, -42.15], y0: 13.81, h: 0.27, tone: "stone" },
      ]),
      // Pale coping delineates the low open bridge between the two western courts.
      { u: [-78.44, -64.72], w: [-84.78, -84.55], y0: 7.45, h: 0.19, tone: "stone" },
      { u: [-78.44, -64.72], w: [-82.5, -82.27], y0: 7.45, h: 0.19, tone: "stone" },
      ...[-75.7, -72.95, -70.21, -67.46].flatMap((u, i): NonNullable<Massing["slabs"]> => [
        { u: [u - 0.37, u + 0.37], w: [-84.91, -82.14], y0: 2.87 + i * 0.17, h: 0.29, tone: "stone" },
        ...([[-84.86, -84.22], [-82.83, -82.19]] as const).map((w) => ({ u: [u - 0.37, u + 0.37] as [number, number], w: [...w] as [number, number], y0: 5.78, h: 0.26, tone: "stone" as const })),
      ]),
    ],
    patioTables: [-87.9, -83.2, -78.5, -73.8, -69.1].map((u) => ({ u, w: -39.67, y: EBI_TERRACE_TOP, tone: "stone" })),
    ramps: [
      { u: [-17.08, EBI_EAST_APRON_END], w: EBI_EAST_STAIR_LINK, y: [EBI_EAST_STAIR_FOOT, EBI_EAST_LAWN], foundation: true },
      // Grade next to the retaining wall drops toward West End, from ~2.4 to ~1.5 m in the baked surface.
      { u: [23.42, 26.32], w: [-104, -98.25], y: [1.55, 2.7], axis: "w", rails: true },
      { u: [23.42, 26.32], w: [-98.25, -95.67], y: [2.7, 2.7], axis: "w", rails: true },
      { u: [-65.55, -61.85], w: [-41.67, -39.18], y: [4.43, 5.14] },
      { u: [-78.44, -64.72], w: [-84.92, -82.13], y: [2.78, 3.68], tone: "patio" },
    ],
    pavements: [
      // Ref 08: the stair approach and sidewalk meet on the uphill side of Kirkland Circle.
      { points: [[26.32, -85.08], [30.55, -85.08], [30.65, -82.82], [26.32, -82.82]], tone: "flagstone" },
      { points: [[25.84, -78.65], [30.65, -78.65], [30.70, -76.45], [25.84, -76.45]], tone: "flagstone" },
      { points: [[30.72, -97.2], [32.16, -94.4], [32.84, -73.3], [30.75, -73.3], [30.16, -94.3], [29.28, -96.75]], tone: "flagstone" },
      { points: [[23.42, -104], [23.42, -105.45], [27.25, -105.1], [31.76, -97.2], [30.15, -96.8], [26.35, -104]], tone: "flagstone" },
      // One continuous surface joins the existing cross-campus sidewalk, front door, and terrace ramp.
      { points: [[-58.09, -44.05], [-55.33, -44.05], [-55.45, -32.82], [-58.0, -32.82], [-58.0, -39.18], [-61.92, -39.18], [-61.92, -41.67], [-58.09, -41.67]], tone: "paving" },
      { points: [[-32.77, -44.18], [-28.95, -44.18], [-28.95, -41.9], [-28.32, -40.0], [-30.22, -39.46], [-32.82, -41.2]], tone: "patio" },
      // The turnout meets a broader footway at the tower rather than the narrow lawn path alone.
      { points: [[-98.57, -71.36], [-96.18, -70.25], [-96.38, -62.43], [-95.7, -58.48], [-96.38, -54.15], [-98.87, -53.01], [-100.72, -55.58], [-98.47, -61.21]], tone: "paving" },
      // The circle-side sidewalk bends to a level apron at the foot of the terrace stairs.
      { points: [[-101.28, -46.75], [-98.93, -46.75], [-98.24, -44.01], [-96.95, -42.11],
        [-95.74, -42.11], [-95.74, -39.01], [-98.44, -39.01], [-100.15, -42.75]], tone: "paving" },
      { points: [[-92.90, -42.53], [-65.56, -42.53], [-65.56, -38.35], [-92.90, -38.35]], y: EBI_TERRACE_TOP, tone: "terraceBrick" },
      { points: [[-92.90, -47.14], [-90.18, -47.14], [-90.18, -42.53], [-92.90, -42.53]], y: EBI_TERRACE_TOP, tone: "terraceBrick" },
      // Level floors continue under each cloister and through the return at the north-west link.
      ebiCourtWalk([-50.7, -47.74], [EBI_NORTH_LINK[0], -59], EBI_ARCADE_FLOOR),
      ebiCourtWalk([-32.11, -29.5], [-94.85, -59], EBI_ARCADE_FLOOR),
      ebiCourtWalk([-47.74, -32.11], [-94.85, -93.08], EBI_ARCADE_FLOOR),
      ebiCourtWalk([-47.74, -32.11], [-62.69, -59], EBI_ARCADE_FLOOR),
      ebiCourtWalk([-78.44, -64.72], [-84.78, -82.27], EBI_WEST_COURT_FLOOR),
      // Turf panels reach the walls and sit below the adjoining paving.
      { points: [[-47.74, -93.08], [-32.11, -93.08], [-32.11, -62.69], [-47.74, -62.69]], y: 5.12, tone: "lawn", foundation: true },
      { points: [[-80.14, -96.34], [-75.25, -96.34], [-75.25, -98.17], [-62.83, -98.17], [-62.83, -86.07],
        [-64.72, -86.07], [-64.72, -84.78], [-78.44, -84.78], [-78.44, -87.35], [-80.14, -87.35]],
        y: 4.31, tone: "lawn", foundation: true },
      { points: [[-78.44, -82.27], [-64.72, -82.27], [-64.72, -57.92], [-75.79, -57.92], [-75.79, -64.47], [-78.44, -64.47]],
        y: 4.31, tone: "lawn", foundation: true },
      { points: [[-17.08, -94.5], [10.49, -94.5], [10.49, -87.7], [9.37, -87.7], [9.37, -80.41],
        [10.49, -80.41], [10.49, -75.17], [7.8, -75.17], [7.8, -73.35], [-17.08, -73.35],
        [-17.08, EBI_EAST_STAIR_LINK[1]], [EBI_EAST_APRON_END, EBI_EAST_STAIR_LINK[1]],
        [EBI_EAST_APRON_END, EBI_EAST_STAIR_LINK[0]], [-17.08, EBI_EAST_STAIR_LINK[0]]],
        y: EBI_EAST_LAWN, tone: "lawn", foundation: true },
      { points: [[-62.83, -95.675], [-71.58, -95.675], [-72.85, -94.35], [-72.85, -84.78], [-70.3, -84.78],
        [-70.3, -93.025], [-62.83, -93.025]], y: EBI_WEST_COURT_FLOOR, tone: "paving", foundation: true },
      { points: [[-64.72, -59.725], [-72.85, -59.725], [-73.1, -64.45], [-73.1, -82.27], [-70.55, -82.27],
        [-70.55, -64.45], [-70.3, -62.375], [-64.72, -62.375]], y: EBI_WEST_COURT_FLOOR, tone: "paving", foundation: true },
    ],
    walks: [
      { points: [[-30.88, -44.16], [-30.88, -41.2], [-25.3, -36.3], [-18.1, -36.7], [-15.25, -33.0]], width: 2.4 },
      { points: [[-92.47, -101.0], [-94.42, -101.0], [-95.9, -100.7]], width: 1.65 },
      // Pale walkway outside the 23rd Avenue turnaround and grass island.
      { points: [[-100.28, -51.95], [-102.2, -63.6], [-106.3, -63.5], [-110.5, -63.8], [-114.3, -65.2], [-117.4, -69.0], [-118.7, -73.5], [-118.0, -77.2]], width: 1.4 },
    ],
  },
  ...ROTHSCHILD_FITS,
  "way/544597264": OLD_GYM_FIT,
};
