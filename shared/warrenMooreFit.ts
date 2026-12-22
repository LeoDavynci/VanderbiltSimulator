import { COURT_PAVING, COURT_RAMPS, COURT_TABLES, COURT_WALLS, ELLISTON_ENTRY, RICE_ENTRY, DELBRUCK_ENTRY, EAST_HALL_ENTRY, SMITH_LINK } from "./warrenCourtFit";
import { passageDoor } from "./buildingPassage";
import type { CoveredPassage, FeatureWindow, Massing, Pavement, PavementTone, Slab, Volume } from "./buildingSpecs";
import { KISSAM_FRONT_PAVING, KISSAM_FRONT_RAILS, KISSAM_FRONT_STAIR, KISSAM_GRID } from "./kissamFrontFit";

// The plan's West End edge runs along u. Positive w points into campus.
// The three OSM footprint datums are Moore -10.13 m, Kissam -8.74 m, Warren -12.11 m.
const grid = KISSAM_GRID;
const riceBands = [8.38, 17, 21];
const smithBands = [7.45, 11.24, 22.5];
const smithCourtBands = [5.85, 18.31, 22.5];
const warrenBands = [7.67, 20.25];
const passageTop = 11.7;
const passageU: Volume["u"] = [148.9, 161.1];
const passageW: Volume["w"] = [-52.1, -46.6];

// Door positions and stone reveals follow the same sloping passage.
export const WARREN_ARCH: CoveredPassage = {
    u: passageU, w: passageW, top: passageTop, floor: [6.39, 5.78],
    mouth: { width: 3.65, spring: 2.4, height: 4.15 },
    vault: { width: 4.35, spring: 2.65, height: 4.38 },
    foundation: true, bands: [10.95], lanterns: [0.34, 0.66], recesses: ([-1, 1] as const).map(side => ({
      u: 155, side, depth: 0.32, width: 1.86, height: 2.49, rise: 0.32, separateDoor: true,
    })),
  };
const archCenter = (passageW[0]+passageW[1])/2;
const lobbyDoor = passageDoor(WARREN_ARCH,WARREN_ARCH.recesses[0]!);
export const WARREN_ARCH_DOOR = passageDoor(WARREN_ARCH,WARREN_ARCH.recesses[1]!);

function gable(u: Volume["u"], w: Volume["w"], eave: number, ridge: number, ridgeAlong: "u" | "w", bands: number[]): Volume {
  return { u, w, eave, roof: "gable", ridge, ridgeAlong, smoothRoof: true, bands };
}

function flat(u: Volume["u"], w: Volume["w"], eave: number, y0?: number): Volume {
  return { u, w, eave, roof: "flat", roofColor: "membrane", y0, bands: [] };
}

function landing(u: Slab["u"], w: Slab["w"], y: number): Slab {
  return { u, w, y0: y - 0.2, h: 0.2, tone: "patio", foundation: true, facadeGrade: true };
}

function retaining(u: Slab["u"], w: Slab["w"], h: number): Slab {
  return { u, w, h, tone: "brick", cap: true, capTone: "stone" };
}

function stone(u: Slab["u"], w: Slab["w"], y0: number, h: number): Slab {
  return { u, w, y0, h, tone: "stone" };
}

function paving(points: Pavement["points"], tone: PavementTone = "paving"): Pavement {
  return { points, tone };
}

function row(u: number, w: number, axis: "u" | "w", flip: boolean, levels: number[], width: number, height: number, columns: number): FeatureWindow[] {
  return levels.map((y) => ({ u, w, axis, flip, y, width, height, columns, profile: "sash" }));
}

function tripleLights(u: number, w: number, axis: "u" | "w", flip: boolean, levels: number[], pitch: number, height: number): FeatureWindow[] {
  return [-pitch, 0, pitch].flatMap((offset) => levels.map((y) => ({
    u: u + (axis === "w" ? offset : 0), w: w + (axis === "u" ? offset : 0),
    axis, flip, y, width: pitch - 0.07, height, columns: 2,
  })));
}

// Several chimneys punctuate both colleges' long ridges.
function chimney(u: number, w: number, y: number, top: number): Slab[] {
  return [
    { u: [u - 0.65, u + 0.65], w: [w - 0.48, w + 0.48], y0: y, h: top - y, tone: "brick" },
    { u: [u - 0.76, u + 0.76], w: [w - 0.59, w + 0.59], y0: top, h: 0.22, tone: "stone" },
    { u: [u - 0.55, u + 0.55], w: [w - 0.39, w + 0.39], y0: top + 0.22, h: 0.28, tone: "iron" },
  ];
}

export const MOORE: Massing = {
  grid, warrenCourt: "moore", modeledWindows: true, windowShades: true, baseH: 1.35, closedEaves: true, bayWidth: 3.15,
  volumes: [
    // Rice Hall, with the Kirkland Circle bays and the roof returns at both ends.
    gable([75.9, 88.1], [-106.6, -31.9], 21.3, 4.5, "w", riceBands),
    gable([70.7, 88.1], [-106.7, -94.4], 21.3, 4.7, "u", riceBands),
    gable([76.6, 87.3], [-109.3, -100], 21.3, 4.5, "w", riceBands),
    gable([73.2, 81.5], [-66.3, -55.8], 21.3, 4, "u", riceBands),
    gable([82, 90.7], [-81.6, -71.3], 21.3, 4.2, "u", riceBands),
    { ...gable([70.7, 100], [-43.8, -31.8], 21.4, 4.4, "u", riceBands), roof: "hip" },
    gable([76.6, 87.3], [-38.5, -28.8], 21.4, 4.4, "w", riceBands),
    gable([70.7, 80.6], [-43.1, -32.5], 21.4, 4.4, "u", riceBands),
    gable([89.6, 100], [-42.7, -32.6], 21.4, 4.4, "u", riceBands),

    // Smith Hall rises two levels above Rice; its three limestone caps step down toward Warren.
    { ...gable([88.1, 149], [-106.7, -91.7], 26.4, 6.3, "u", smithBands), dormers: 2, dormerRun: [0.18, 0.9] },
    gable([113.1, 123.8], [-109.3, -90.2], 26.4, 6.4, "w", smithBands),
    { ...flat([87.7, 94.3], [-105.9, -94.1], 33.7, 21.3), parapet: true, bands: [31.9] },
    { ...flat([142.6, 152], [-105.9, -93.6], 33.7, 26.4), parapet: true, bands: [31.9] },
    gable([149, 160.7], [-109.2, -91.9], 24.9, 4.3, "w", smithCourtBands),
    gable([160.7, 172.1], [-105.6, -93], 24.5, 4.7, "u", smithCourtBands),
    { ...flat([172.1, 174.8], [-105.6, -91.9], 23.1), bands: [...smithCourtBands, 22.92] },
  ],
  featureWindows: [
    ...tripleLights(73.2, -61, "u", true, [7.64, 11.42, 15.2], 1.75, 3.32),
    { u: 90.7, w: -76.45, axis: "u", width: 7.8, height: 7.85, columns: 4, y: 3.01, trim: 0.25, glassTone: "bcmAmber" },
    ...tripleLights(90.7, -76.45, "u", false, [11.05, 15], 1.8, 3.55),
    ...row(100, -37.65, "u", false, [6.4, 10.2, 14], 4.45, 3.38, 2),
    ...row(82, -28.8, "w", false, [8, 11.9, 15.8], 5, 3.58, 3),
    ...tripleLights(118.45, -109.3, "w", true, [7, 10.9, 14.8, 18.7, 22.6], 1.74, 3.32),
    ...tripleLights(118.45, -90.2, "w", false, [9.02, 12.87, 16.72, 20.57], 1.76, 3.22),
    ...tripleLights(118.45, -90.2, "w", false, [24.42], 1.76, 3.22).map((light) => ({ ...light, depth: 0.22 })), // these cross the eave, clear of the gable brick
    ...row(154.85, -109.2, "w", true, [5, 8.95, 12.9, 16.85, 20.8], 4.6, 3.55, 2),
    ...row(90.95, -105.9, "w", true, [29.1], 3.65, 2.55, 3),
    ...row(147.25, -105.9, "w", true, [29.1], 5.1, 2.55, 3),
    ...row(147.25, -93.6, "w", false, [29.1], 5.1, 2.55, 3),
    ...row(118.45, -90.08, "w", false, [28.15], 2.2, 1.45, 3),
    ...row(118.45, -109.42, "w", true, [28.15], 2.2, 1.45, 3),
  ],
  doors: [
    { u: 118.45, w: -90.2, y: 4.21, width: 3.1, height: 3.5, axis: "w", arch: 0.98, pointed: true, glazed: true },
    RICE_ENTRY, SMITH_LINK,
  ],
  ramps: [
    { u: [89.4, 95.5], w: [-84.16, -81.94], y: [4.82, 4.53], tone: "paving" },
    { u: [116.2, 120.6], w: [-89.1, -85.4], y: [4.21, 4.12], axis: "w", tone: "paving" },
  ],
  pavements: [
    paving([[112.9, -88.5], [116.2, -88.5], [120.6, -86.3], [121.3, -84], [117.1, -83.8], [114.3, -85.4]]),
    paving([[88.1, -43.8], [89.8, -45.7], [101.6, -45.6], [104.1, -44.6], [103.1, -42.6], [89.7, -42.7]]),
  ],
  slabs: [
    landing([88.08,89.43],[-84.16,-81.94],RICE_ENTRY.y),
    landing([SMITH_LINK.u-1.15,SMITH_LINK.u+1.15],[-91.93,-91.51],SMITH_LINK.y),
    landing([116.2, 120.6], [-90.24, -89.08], 4.21),
    // The carved portal has two raised side piers and a continuous hood above the arch.
    stone([115.92, 116.7], [-90.22, -89.9], 4.21, 5.05),
    stone([120.2, 120.98], [-90.22, -89.9], 4.21, 5.05),
    stone([116.7, 120.2], [-90.22, -89.95], 7.95, 0.78),
    stone([115.75, 121.15], [-90.23, -89.82], 8.73, 0.25),
    ...[12.24, 16.09, 19.94, 23.79].map((y) => stone([115.84, 121.06], [-90.22, -90.1], y, 0.63)),
    ...[10.32, 14.22, 18.12, 22.02].map((y) => stone([115.87, 121.03], [-109.4, -109.28], y, 0.58)),
    ...[10.96, 14.74].map((y) => stone([73.11, 73.22], [-63.6, -58.4], y, 0.46)),
    ...[10.65, 14.6].map((y) => stone([90.68, 90.8], [-79.13, -73.77], y, 0.4)),
    retaining([102.2, 110.8], [-83.1, -82.65], 0.46),
    retaining([102.2, 102.6], [-86, -83.1], 0.46),
    ...chimney(82, -79.4, 24.9, 29.3),
    ...chimney(82, -47.2, 24.7, 27.6),
    ...chimney(104, -99.35, 31.8, 35.3),
    ...chimney(134.3, -99.35, 31.8, 34.9),
    { u: [145.2, 149.7], w: [-103.9, -99.1], y0: 33.65, h: 0.55, tone: "patio" },
  ],
};

export const WARREN: Massing = {
  grid, warrenCourt: "warren", modeledWindows: true, windowShades: true, patioTables: COURT_TABLES, baseH: 1.45, closedEaves: true, bayWidth: 3.2,
  volumes: [
    // Delbruck wraps the campus edge; the court's covered walk passes beneath its west return.
    gable([139.7, 222.4], [-43.7, -31.7], 26.1, 5.1, "u", warrenBands),
    gable([149.6, 160.2], [-39, -28.8], 26.1, 5.1, "w", warrenBands),
    { ...gable(passageU, [-52.1, -41.8], 26.1, 5.1, "w", warrenBands), y0: passageTop },
    flat(passageU, [-46.6, -43.7], passageTop),
    gable([180.2, 190.8], [-46.5, -40.8], 26.1, 5.1, "w", warrenBands),
    { ...flat([169.8, 177.2], [-32.7, -30], 24.9), bands: warrenBands },
    // The corner tower stands on the crossing of the wings, behind a gabled bay on each outer face (Google Earth, December 2026).
    { ...flat([205.1, 216.9], [-43.8, -31.7], 35.8, 26.1), parapet: true, solidWall: "brick" },
    gable([205.8, 216.1], [-39, -28.9], 26.1, 5.1, "w", warrenBands),
    gable([213.2, 222.4], [-42.9, -32.4], 26.1, 5, "u", warrenBands),

    // Elliston rises from the lower 21st Avenue grade.
    gable([205.05, 216.9], [-106.5, -43.7], 26.25, 5.0, "w", warrenBands),
    gable([202.2, 210.85], [-84.9, -74.4], 26.25, 5.0, "u", warrenBands),
    gable([213.2, 219.7], [-64, -53.9], 26.25, 5.0, "u", warrenBands),
    gable([192.8, 222.5], [-105.7, -92.7], 25.7, 5.5, "u", warrenBands),
    gable([205.6, 216.3], [-109.2, -98], 25.7, 5.5, "w", warrenBands),
    { ...flat([174.8, 192.8], [-102.3, -91.9], 10.7), bands: [6.3, 10.48] },
    { ...flat([174.8, 176.4], [-105.7, -92.9], 24.8), bands: warrenBands },
    { ...flat([186.8, 192.8], [-105.7, -92.9], 24.8), bands: [...warrenBands, 24.58] },
    flat([176.4, 181.7], [-105.7, -102.3], 4.1),
  ],
  featureWindows: [
    ...tripleLights(154.9, -28.8, "w", false, [9, 13, 17, 21], 1.85, 3.35),
    ...tripleLights(154.9, -52.1, "w", true, [12.15, 16.05, 19.95], 1.8, 3.35),
    ...row(154.9, -52.22, "w", true, [27.24], 2.1, 1.38, 3),
    ...tripleLights(219.7, -58.95, "u", false, [5.5, 9.55, 13.6, 17.65, 21.7], 1.94, 3.44),
    ...tripleLights(210.95, -109.2, "w", true, [4.7, 8.75, 12.8, 16.85, 20.9], 1.73, 3.52),
    // Two tall openings on each face of the corner tower, above the gable peaks in front of them.
    ...[-2.3, 2.3].flatMap((x) => [
      ...row(211 + x, -31.7, "w", false, [32.4], 3.2, 3.8, 3), ...row(211 + x, -43.8, "w", true, [32.4], 3.2, 3.8, 3),
      ...row(216.9, -37.75 + x, "u", false, [32.4], 3.2, 3.8, 3), ...row(205.1, -37.75 + x, "u", true, [32.4], 3.2, 3.8, 3),
    ]),
    // The bay below it: a stone stack of paired lights, and two windows across the eave, clear of the gable brick.
    ...[9, 13, 17, 21].map((y): FeatureWindow => ({ u: 210.95, w: -28.9, axis: "w", flip: false, y, width: 2.5, height: 2.75, columns: 2 })),
    ...[-0.8, 0.8].map((x): FeatureWindow => ({ u: 210.95 + x, w: -28.9, axis: "w", flip: false, y: 25.1, width: 1.2, height: 2.3, columns: 1, depth: 0.22 })),
  ],
  // Drainage cobbles in the narrow strip along the projecting bay.
  boulders: Array.from({ length: 24 }, (_, i) => ({
    u: 202.43+0.19*(i%12), w: -74.32+0.15*Math.floor(i/12)+0.02*Math.cos(i*3),
    size: [0.12+0.05*Math.abs(Math.sin(i)),0.12+0.04*(i%3),0.175], turn: i*17,
    kind: i%4===0 ? "granite" : "limestone", seed: i+17,
  })),
  passages: [WARREN_ARCH],
  signs: WARREN_ARCH.recesses.map(r => ({
    u: r.u + r.side * 1.73, w: archCenter + r.side * (WARREN_ARCH.vault.width / 2 - 0.05),
    axis: "w", flip: r.side > 0, width: 0.75, height: 0.245, y0: WARREN_ARCH_DOOR.y + 1.48,
    text: r.side > 0 ? "WARREN COLLEGE" : "KISSAM CENTER", subtitle: r.side > 0 ? "DELBRUCK" : "LOBBY",
    bg: "#302922", fg: "#fff4d9", border: "#c2a36c",
  })),
  doors: [
    { ...WARREN_ARCH_DOOR, name: "Warren College · Delbruck", visual: false },
    DELBRUCK_ENTRY,
    ELLISTON_ENTRY,
    { u: 205.05, w: -89.62, y: 1.63, width: 2.18, height: 2.57, flip: true, glazed: true, storefront: "ivory" },
    { u: 216.9, w: -70, y: 1.02, width: 2.55, height: 3.25, arch: 0.8, pointed: true, glazed: true },
  ],
  ramps: [
    ...COURT_RAMPS,
    { u: [177.88,179.92], w: [-49.37,-44.98], y: [4.12,4.16], axis: "w", tone: "paving" },
    { u: [216.9, 230.5], w: [-71.8, -68.2], y: [1.02, 0.57], tone: "paving" },
    { u: [144.2, 148.9], w: [-51.14, -47.56], y: [6.12, 6.39], tone: "patio" },
    { u: [161.1, 165.8], w: [-51.14, -47.56], y: [5.78, 5.1], tone: "patio" },
  ],
  pavements: COURT_PAVING,
  slabs: [
    ...COURT_WALLS,
    // The hallway widens into a window seat at the Kissam end.
    { u: [169.03,169.67], w: [-90.78,-88.35], y0: 3.63, h: 0.47, tone: "deck", sit: { face: "+u" } },
    { u: [168.88,169.08], w: [-90.78,-88.35], y0: 4.1, h: 0.4, tone: "deck" },
    landing([203.84,205.06], [-74.01,-72.09], ELLISTON_ENTRY.y),
    landing([177.88,179.92],[-45,-43.67],DELBRUCK_ENTRY.y),
    ...[12.35, 16.35, 20.35].map((y) => stone([152.14, 157.66], [-28.81, -28.71], y, 0.64)),
    ...[11.75, 15.75, 19.75].map((y) => stone([209.7, 212.2], [-28.91, -28.81], y, 1.22)),
    ...[15.5, 19.4].map((y) => stone([152.2, 157.6], [-52.2, -52.09], y, 0.55)),
    ...[8.94, 12.99, 17.04, 21.09].map((y) => stone([219.69, 219.79], [-61.84, -56.06], y, 0.61)),
    ...[12.45, 16.5, 20.55].map((y) => stone([202.11, 202.21], [-82.32, -76.98], y, 0.55)),
    ...[8.22, 12.27, 16.32, 20.37].map((y) => stone([208.38, 213.52], [-109.3, -109.19], y, 0.53)),
    stone([148.72, 148.91], [-51.8, -51.36], 6.34, 4.45),
    stone([148.72, 148.91], [-47.34, -46.9], 6.34, 4.45),
    stone([148.69, 148.91], [-51.8, -46.9], 10.79, 0.22),
    retaining([179.6, 182.7], [-48.8, -48.36], 0.48),
    retaining([188.2, 190.4], [-48.85, -48.42], 0.48),
    ...chimney(162.8, -37.5, 30.3, 34.9),
    ...chimney(188.6, -37.8, 30.4, 34.9),
    ...chimney(211, -87.5, 30.3, 34.5),
    ...chimney(211, -55.5, 30.6, 34.3),
    { u: [208.1, 214.6], w: [-41.5, -34], y0: 35.75, h: 0.8, tone: "deck" },
  ],
};

export const KISSAM: Massing = {
  grid, warrenCourt: "kissam", modeledWindows: true, windowShades: true, baseH: 0.45, closedEaves: true, bayWidth: 3.7,
  volumes: [
    // Daylight halls with shallow standing-seam roofs and full-height glazed ends.
    { ...gable([120.9, 142.5], [-82.2, -69.1], 14.1, 3.2, "u", [6.9]), smoothRoof: false, gableGlazing: 6, roofColor: "bronze" },
    { ...gable([152, 173.1], [-69, -55.6], 14.05, 3.22, "u", [6.9]), smoothRoof: false, gableGlazing: 6, roofColor: "bronze" },
    { ...flat([123.85, 141], [-69.1, -52.45], 11.8), bands: [7.04, 11.51] },
    flat([141, 149.5], [-69.1, -57.35], 14.1),
    flat([142.5, 152], [-75.1, -69.1], 14.3),
    flat([149.5, 152], [-75.1, -55.6], 11.8),
    { ...flat([139.9, 168.8], [-91.5, -82.2], 7.3), bands: [5.8] },
    flat([142.5, 152], [-82.2, -75.1], 11.8),
    flat([152, 168.9], [-82.2, -69], 11.8),
    { ...flat([148.9, 161.1], [-55.6, -52.1], 18.3), bands: [10.7, 15.1] },
    { ...flat([148, 162.1], [-86.3, -81.6], 18.4, 7.3), bands: [16.8] },
    gable([148.3, 162.1], [-91.5, -86.3], 22.5, 5.9, "w", [15.2, 19.7]),
    // The porch roof rests on the square limestone posts below.
    { ...gable([120.25, 142.1], [-53.2, -49.3], 6.54, 0.69, "u", []), roof: "hip", y0: 6.22, solidWall: "brick", roofColor: "bronze" },
    { ...gable([120.25, 124.15], [-68.3, -53.2], 6.54, 0.69, "w", []), roof: "hip", y0: 6.22, solidWall: "brick", roofColor: "bronze" },
  ],
  featureWindows: ([
    { u: 120.9, w: -72.1, axis: "u", flip: true, y: 2.94, width: 5.8, height: 9.35, columns: 3, depth: 0.08 },
    { u: 120.9, w: -75.65, axis: "u", flip: true, y: 12.29, width: 12.4, height: 1.81, columns: 6, depth: 0.08 },
    { u: 123.85, w: -55.15, axis: "u", flip: true, y: 7.05, width: 4.9, height: 4.36, columns: 3, depth: 0.09 },
    { u: 123.85, w: -66.55, axis: "u", flip: true, y: 3, width: 3.4, height: 8.25, columns: 2, depth: 0.09 },
    { u: 131.7, w: -69.1, axis: "w", y: 12.29, width: 20.8, height: 1.79, columns: 11, depth: 0.08 },
    { u: 162.5, w: -55.6, axis: "w", y: 12.29, width: 20.5, height: 1.73, columns: 10, depth: 0.08 },
    { u: 129.3, w: -52.45, axis: "w", y: 7.05, width: 9.3, height: 4.36, columns: 5, depth: 0.09 },
    { u: 141, w: -55.2, axis: "u", y: 7.05, width: 4.9, height: 4.36, columns: 3, depth: 0.09 },
    { u: 127.1, w: -52.45, axis: "w", y: 2.88, width: 5.75, height: 3.05, columns: 3, depth: 0.08 },
  ] satisfies FeatureWindow[]).map((window) => ({ ...window, clearGlass: true })),
  doors: [
    { u: 123.85, w: -56.6, y: 2.84, width: 3.2, height: 3.15, glazed: true, flip: true },
    { u: 164.5, w: -55.6, y: 1.93, width: 3.4, height: 3.06, axis: "w", glazed: true },
    EAST_HALL_ENTRY,
    // The vault is on the Warren datum. This side belongs to the lobby.
    { ...lobbyDoor, y: lobbyDoor.y - 3.37, name: "Kissam Center · Lobby", visual: false },
  ],
  ramps: [
    { u: [121.1, 122.95], w: [-58.3, -54.9], y: [2.75, 2.84], tone: "paving" },
    { u: [162.55, 166.45], w: [-54.5, -52.16], y: [1.93, 1.88], axis: "w", tone: "paving" },
  ],
  stairs: [KISSAM_FRONT_STAIR],
  groundRails: KISSAM_FRONT_RAILS,
  pavements: [
    ...KISSAM_FRONT_PAVING,
    paving([[162.25, -53.2], [166.55, -53.2], [168.15, -49.35], [165.8, -47.8], [162.8, -48.15]]),
    paving([[113.6, -71.9], [114.2, -75.15], [117.45, -76.6], [119.45, -75.6], [119.75, -71.6], [118.35, -69.2], [115.5, -67.92]], "flagstone"),
  ],
  slabs: [
    landing([173.08,174.52],[-62.13,-60.27],EAST_HALL_ENTRY.y-0.008),
    { ...landing([122.94, 123.88], [-58.3, -54.9], 2.84), tone: "paving" },
    landing([162.55, 166.45], [-55.64, -54.49], 1.93),
    // Five columns along each leg of the porch plus their shared corner column.
    ...[120.84, 124.67, 128.5, 132.33, 136.16, 140].map((u) => stone([u - 0.23, u + 0.23], [-50.25, -49.79], 2.55, 3.68)),
    ...[-53.02, -55.68, -59.38, -62.94, -66.5].map((w) => stone([120.61, 121.07], [w - 0.23, w + 0.23], 2.55, 3.68)),
    { u: [138.4, 140.25], w: [-72.8, -70.95], y0: 14.1, h: 3.48, tone: "stone" },
    { u: [160.55, 162.4], w: [-59.9, -58.05], y0: 14.1, h: 3.48, tone: "stone" },
  ],
  patioTables: [
    { u: 117.7, w: -74.85, y: 3.15, tone: "deck" },
    { u: 118.1, w: -72.2, y: 3.23, tone: "deck" },
  ],
};
