import type { Slab, Tube, Volume, WallBand } from "./buildingSpecs";
import { ESB_BOW, ESB_CORNER, ESB_GLASS_FOOT, ESB_GLASS_TOP, esbNorth } from "./esbNorth";
import { ESB_STONE, strip } from "./esbWalls";
import { arc, box, planVolume, type Plan } from "./wallBands";

// Garland and 25th, IMG_5375 for the layout and Street View of February 2025 for the levels. The precast band under the pavilion glass
// overhangs a recessed ground storey. The wet marks on the precast are temporary.
const PLINTH = 7, SILL = 8.4, TRANSOM = 13.55, HEAD = 18.2, ROOF = 17.9;
const WONDRY_ROOF = 18.9;
/** Patio over the 25th Avenue retaining wall. */
export const ESB_PATIO = 3.9;
const DRUM = { u: -593.8, w: -168.4, r: 5.8 };
const front: Plan = [
  [-585.2, -203.4], [-584.6, -201.2], [-583.5, -196.1], [-582.9, -190.5], [-582.8, -185.5],
  [-583.1, -181.3], [-583.6, -177.4], [-584.3, -173.8], [-585.2, -172],
];
const stair: [Plan[number], Plan[number]] = [[-587.3, -202.8], [-588.6, -207.8]];
const side: Plan = [[-597.5, -206.6], [-592.9, -206.6], stair[1]];
const pavilion: Plan = [
  ...side, stair[0], ...front, [-601, -172.5], [-602.5, -193], [-603, -201.4], [-600.3, -203.8], [-597.2, -204.2],
];

// The west end wall is turned with the stair, between two glazed runs. Its outer edges project beyond the face of the glass.
function stairPanels(): Slab[] {
  const [[u, w], [v, x]] = stair;
  const length = Math.hypot(u - v, w - x), turn = Math.atan2(v - u, w - x) * 180 / Math.PI;
  const panel = (a: number, b: number, y0: number, h: number, depth: number, tone: Slab["tone"]): Slab => {
    const t = (a + b) / (2 * length), midU = u + (v - u) * t, midW = w + (x - w) * t;
    return { u: [midU - depth, midU + depth], w: [midW - (b - a) / 2, midW + (b - a) / 2], turn, y0, h, tone };
  };
  const height = WONDRY_ROOF - PLINTH;
  return [
    panel(0, length, PLINTH, height, 0.19, ESB_STONE),
    ...[0, length].map((s) => panel(s - 0.19, s + 0.19, PLINTH, height, 0.32, "stone")),
    { u: [-597.7, -597.1], w: [-206.94, -206.24], y0: PLINTH, h: height, tone: ESB_STONE },
  ];
}

// The central rails come close together at the slab edge. The lower lights reflect the darker street.
function pavilionBands(path: Plan, pitch: number): WallBand[] {
  const frame = { path, pitch, frame: "silver" } as const;
  return [
    { ...frame, y: [SILL], h: TRANSOM - SILL, glass: ["azure", "smoke", "azure", "smoke", "smoke"], calm: 0.85, rails: [0.7, 3, 4.8] },
    { ...frame, y: [TRANSOM], h: HEAD - TRANSOM, glass: ["smoke", "azure", "azure", "smoke", "blue", "azure"], calm: 0.8, rails: [0.35, 2.45, 3.45] },
  ];
}

/** Ribbon windows between precast piers, two metres back under the band. */
const ground: Plan = [[-601, -205.4], [-597.5, -205.4], [-588.8, -205.6], [-586, -203.4], [-585.4, -196.4], [-584.9, -190.5], [-584.8, -185], [-585.1, -180], [-585.8, -174]];

function wondryGround(): { volumes: Volume[]; slabs: Slab[]; bands: WallBand[]; tubes: Tube[] } {
  const slabs: Slab[] = [];
  for (const [w, wide] of [[-201.8, 1.3], [-192.6, 0.95], [-184.4, 1.05], [-176.3, 2.8]] as const) {
    const i = Math.max(1, ground.findIndex(([, east]) => east > w)), [u0, w0] = ground[i - 1]!, [u1, w1] = ground[i]!, slope = (u1 - u0) / (w1 - w0);
    const u = u0 + slope * (w - w0);
    slabs.push({ u: [u - 0.3, u + 0.24], w: [w - wide / 2, w + wide / 2], turn: -Math.atan(slope) * 180 / Math.PI, y0: 2.4, h: PLINTH - 2.4, tone: ESB_STONE });
  }
  // Low precast benches on the plaza in front of the sill.
  slabs.push({ u: [-584.35, -583.7], w: [-191.4, -185.6], turn: 1, y0: 2.4, h: 1.45, tone: ESB_STONE }, { u: [-585.1, -584.4], w: [-181, -175.4], turn: -5, y0: 2.4, h: 1.35, tone: ESB_STONE });
  return {
    slabs,
    volumes: [
      planVolume([...ground, [-601, -174]], ESB_PATIO, { solidWall: ESB_STONE }),
      planVolume([...ground, [-601, -174]], PLINTH, { y0: ESB_PATIO, solidWall: "libraryDarkGlass" }),
    ],
    bands: [{ path: ground, y: [ESB_PATIO], h: PLINTH - ESB_PATIO, glass: "night", calm: 0.9, frame: "silver", pitch: 1.25 }],
    tubes: [{ from: [-588.7, -206.4, 1.5], to: [-588.7, -206.4, PLINTH], radius: 0.42, tone: ESB_STONE }],
  };
}

/** Planted roof: pale rim, stepped lawn, paved terrace and three framed skylights on a raised deck. */
function wondryRoof(): { volumes: Volume[]; slabs: Slab[] } {
  const edge = ESB_BOW.slice(5, -1).map(([u, w]): [number, number] => [u, w]);
  const slabs: Slab[] = [
    ...([[-193.4, -190.4, -584.5], [-190.4, -186.4, -584.2], [-186.4, -182.6, -584.3], [-182.6, -179, -584.7], [-179, -174.6, -585.4]] as const).map(([a, b, top], i): Slab =>
      ({ u: [-592.6 + i * 0.55, top], w: [a, b], y0: ROOF, h: 0.12, tone: "recTurf" })),
    { u: [-597.2, -588.6], w: [-205.4, -193.6], turn: -5, y0: ROOF, h: 0.05, tone: "kimptonGreige" },
  ];
  // Joints of the square pavers.
  for (let i = 0; i <= 6; i++) slabs.push({ u: [-596 + i * 1.05, -595.94 + i * 1.05], w: [-204.4, -194.4], turn: -5, y0: ROOF, h: 0.06, tone: "cobble2" });
  for (let i = 0; i <= 9; i++) slabs.push({ u: [-596, -589.2], w: [-204.4 + i * 1.1, -204.34 + i * 1.1], turn: 0, y0: ROOF, h: 0.06, tone: "cobble2" });
  for (const [u0, u1, w0, w1, turn] of [[-599, -595.2, -196.7, -191.8, 0], [-597.8, -594.3, -190.8, -184.9, 0], [-597.6, -594, -184.4, -178.2, 5]] as const) {
    const midU = (u0 + u1) / 2, midW = (w0 + w1) / 2, wide = (w1 - w0 - 0.3) / 6;
    slabs.push({ u: [u0, u1], w: [w0, w1], turn, y0: 18.3, h: 0.42, tone: "bakerMetal" });
    for (let i = 0; i < 6; i++) {
      const off = (i - 2.5) * wide, a = turn * Math.PI / 180, u = midU - Math.sin(a) * off, w = midW + Math.cos(a) * off;
      slabs.push({ u: [u - (u1 - u0) / 2 + 0.18, u + (u1 - u0) / 2 - 0.18], w: [w - wide / 2 + 0.05, w + wide / 2 - 0.05], turn, y0: 18.3, h: 0.46, tone: "catBlueGlass" });
    }
  }
  return {
    slabs,
    volumes: [
      planVolume(strip([[-600.3, -203.8], [-597.2, -204.2], ...side, stair[0]], 0.75), WONDRY_ROOF, { y0: HEAD - 0.4, solidWall: ESB_STONE }),
      planVolume(strip(front.slice(0, 2), 2.4), WONDRY_ROOF - 0.01, { y0: HEAD - 0.4, solidWall: ESB_STONE }),
      planVolume(strip(front, 1.3), WONDRY_ROOF - 0.02, { y0: HEAD - 0.4, solidWall: ESB_STONE }),
      planVolume([[-594.6, -197.5], [-590.3, -177], [-598.6, -176.6], ...edge.reverse().slice(1), [-600.5, -198]], 18.3, { y0: ROOF, solidWall: ESB_STONE }),
    ],
  };
}

/** Round stair drum: precast all round but for one glazed run facing Garland, under a flat roof with a raised rim. */
function drum(): { volumes: Volume[]; band: WallBand; slabs: Slab[] } {
  const at = (r: number, from: number, to: number, steps: number): Plan => arc(DRUM.u, DRUM.w, r, from, to, steps);
  const rim = { y0: 21.3, solidWall: ESB_STONE } as const;
  return {
    volumes: [
      planVolume(at(DRUM.r, 0, 345, 23), 21.4, { solidWall: ESB_STONE }),
      planVolume(strip(at(DRUM.r + 0.02, 0, 180, 14), 0.5), 21.9, rim), planVolume(strip(at(DRUM.r + 0.02, 180, 360, 14), 0.5), 21.9, rim),
      // A second shell stands off the drum on its pavilion side.
      planVolume(strip(at(DRUM.r + 1.05, 226, 316, 10), 1), 21.88, { y0: 12, solidWall: ESB_STONE }),
    ],
    band: { path: at(DRUM.r + 0.02, -16, 33.5, 5), y: [SILL, 11.7, 15], h: 3.2, glass: ["night", "smoke", "night"], calm: 0.85, frame: "silver", pitch: 0.95 },
    slabs: [{ u: [DRUM.u + 3.72, DRUM.u + 3.94], w: [DRUM.w + 4.32, DRUM.w + 4.54], turn: 48, y0: 3, h: 18.4, tone: "bakerWhite" }],
  };
}

export function esbGarland() {
  const north = esbNorth(), round = drum(), base = wondryGround(), roof = wondryRoof();
  // The lobby is set back under the continuous concrete edge, behind round columns.
  const lobby: Plan = [[-611.2, -225.5], [-608.2, -225.5], [-607, -218], [-605.8, -211], [-604, -204], [-603, -196]];
  const soffit = ESB_GLASS_FOOT - 0.6;
  const posts: Plan = [[-603.6, -225.2], [-604.4, -218.2], [-604.5, -213.7]];
  const tubes = [...base.tubes, ...posts.map(([u, w]): Tube => ({ from: [u, w, 1.5], to: [u, w, soffit], radius: 0.45, tone: ESB_STONE }))];
  const edge: Plan = [[-609.3, -230], [-599.9, -228.5], [-600.6, -227], [-601.5, -225.4], [-602.3, -223.2], [-602.9, -220.6], [-603.3, -218.2], ...ESB_BOW.slice(4)];
  // Fin tower on 25th: two glass runs between deep rounded precast fins.
  const fin = (u0: number, u1: number, face: number): Volume => planVolume(
    [[u0, -222.6], [u0, face + 0.35], [u0 + 0.3, face], [u1 - 0.3, face], [u1, face + 0.35], [u1, -222.6]], 36.4, { solidWall: ESB_STONE });
  const volumes = [
    ...north.volumes, ...round.volumes, ...base.volumes, ...roof.volumes,
    planVolume([...lobby, [-611, -190]], soffit, { solidWall: "libraryDarkGlass" }),
    planVolume([...edge, [-611, -172.9], [-611, -224], [-613, -224], [-613, -228.2], [-611.5, -229.4]], ESB_GLASS_FOOT + 0.02, { y0: soffit, solidWall: ESB_STONE }),
    planVolume([...ESB_CORNER, [-605, -217.5], [-609.2, -226]], ESB_GLASS_TOP, { y0: ESB_GLASS_FOOT, solidWall: "medTeal" }),
    box([-622.4, -612.9], [-227.3, -222.6], 35.7, { solidWall: "medTeal" }),
    fin(-615.75, -614.75, -228.3), fin(-622.45, -621.3, -228.7),
    box([-620.95, -616.05], [-228.05, -227], 35.7, { y0: 8.35, solidWall: "medTeal" }),
    // Plain precast under the first glass run and across the foot of the second.
    box([-614.8, -611.2], [-227.7, -224], ESB_GLASS_FOOT, { solidWall: ESB_STONE }),
    box([-622.4, -617.7], [-228.6, -226], 8.35, { solidWall: ESB_STONE }),
    box([-611.2, -609.9], [-228.1, -226.9], soffit, { solidWall: ESB_STONE }),
    planVolume(pavilion, SILL, { y0: PLINTH, solidWall: ESB_STONE }),
    planVolume(pavilion, HEAD - 0.4, { y0: SILL, solidWall: ESB_STONE }),
    // North-east glass bay over the wing roof.
    planVolume([[-600.2, -173.2], [-601.6, -164.55], [-606, -164.5], [-606, -173.2]], ESB_GLASS_TOP, { y0: 7, solidWall: "medTeal" }),
  ];
  const floor = (ESB_GLASS_TOP - ESB_GLASS_FOOT) / 6, levels = Array.from({ length: 6 }, (_, i) => ESB_GLASS_FOOT + i * floor);
  const corner = { h: floor, frame: "silver", pitch: 0.95, rails: [0.78, 2.85, 3.45], calm: 0.86, glass: ["smoke", "azure", "smoke", "teal", "smoke", "azure", "azure"] } satisfies Partial<WallBand>;
  const wallBands: WallBand[] = [
    ...pavilionBands(front, 1.05), ...pavilionBands(side, 1.08), ...base.bands, round.band,
    { path: lobby, y: [ESB_PATIO], h: soffit - ESB_PATIO, glass: "night", calm: 0.85, frame: "pewter", pitch: 1.5, rails: [2.9, 3.9, 5] },
    { ...corner, path: ESB_CORNER, y: levels },
    { ...corner, path: [[-600.2, -173.2], [-601.6, -164.55], [-606, -164.5]], y: [13.3, 17.7, 22.1, 26.5, 30.9], h: 4.4 },
    { ...corner, path: [[-614.75, -227.3], [-613, -227.3]], y: levels, pitch: 0.85 },
    { ...corner, path: [[-620.95, -228.05], [-616.05, -228.05]], y: [8.35, 12.9, 17.45, 22, 26.55, 31.1], h: 4.55, pitch: 0.82 },
    { ...corner, path: [[-617.7, -227.3], [-615.75, -227.3]], y: [ESB_PATIO], h: 4.4, pitch: 0.9 },
  ];
  const slabs: Slab[] = [
    ...north.slabs, ...stairPanels(), ...base.slabs, ...roof.slabs, ...round.slabs,
    // The mullions of the hanging glass stand proud on 25th, and a metal return closes its south edge.
    ...Array.from({ length: 11 }, (_, i): Slab => {
      const t = i / 10, u = -609.2 + t * 9.2, w = -229.85 + t * 1.5;
      return { u: [u - 0.05, u + 0.05], w: [w - 0.24, w], y0: ESB_GLASS_FOOT, h: ESB_GLASS_TOP - ESB_GLASS_FOOT + 0.15, tone: "garlandMetal" };
    }),
    { u: [-609.5, -609.2], w: [-230, -228.4], y0: ESB_GLASS_FOOT, h: ESB_GLASS_TOP - ESB_GLASS_FOOT, tone: "bakerMetal" },
    ...[-620.95, -616.05].map((u): Slab => ({ u: [u - 0.1, u + 0.1], w: [-228.3, -227.2], y0: 8.35, h: 27.4, tone: "bakerMetal" })),
  ];
  return { volumes, slabs, tubes, wallBands, windowCuts: north.windowCuts };
}
