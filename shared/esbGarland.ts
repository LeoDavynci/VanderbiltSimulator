import type { Slab, Tube, WallBand } from "./buildingSpecs";
import { ESB_CORNER, ESB_GLASS_TOP, esbNorth } from "./esbNorth";
import { box, planVolume, type Plan } from "./wallBands";

// Garland and 25th, IMG_5375. All heights from the building base, including the solid sill
// below the pavilion windows. The wet marks on the precast are temporary.
const PLINTH = 6.1, SILL = 7.15, TRANSOM = 12.15, HEAD = 18.05;
export const WONDRY_ROOF = 18.6;
const front: Plan = [
  [-585.2, -203.4], [-584.6, -201.2], [-583.5, -196.1], [-582.9, -190.5], [-582.8, -185.5],
  [-583.1, -181.3], [-583.6, -177.4], [-584.3, -173.8], [-585.2, -172],
];
const stair: [Plan[number], Plan[number]] = [[-587.3, -202.8], [-588.6, -207.8]];
const side: Plan = [[-597.5, -206.6], [-592.9, -206.6], stair[1]];
const pavilion: Plan = [
  ...side, stair[0], ...front, [-600.8, -174.5], [-601, -193], [-601.4, -201.4], [-600.3, -203.8], [-597.2, -204.2],
];

// The west end wall is turned with the stair, between two glazed runs. Thin joints follow
// the panel courses, and the outer edges project beyond the face of the glass.
function stairPanels(): Slab[] {
  const [[u, w], [v, x]] = stair;
  const length = Math.hypot(u - v, w - x), turn = Math.atan2(v - u, w - x) * 180 / Math.PI;
  const panel = (a: number, b: number, y0: number, h: number, depth: number, tone: Slab["tone"]): Slab => {
    const t = (a + b) / (2 * length), midU = u + (v - u) * t, midW = w + (x - w) * t;
    return { u: [midU - depth, midU + depth], w: [midW - (b - a) / 2, midW + (b - a) / 2], turn, y0, h, tone };
  };
  const height = WONDRY_ROOF - PLINTH;
  return [
    panel(0, length, PLINTH, height, 0.19, "towerConcrete"),
    ...[0, length].map((s) => panel(s - 0.19, s + 0.19, PLINTH, height, 0.32, "stone")),
    ...[SILL, 12.1, 13.1, 17.55].map((level) => panel(0, length, level, 0.04, 0.22, "cobble2")),
    panel(length / 2 - 0.02, length / 2 + 0.02, PLINTH, height, 0.22, "cobble2"),
    { u: [-597.7, -597.1], w: [-206.94, -206.24], y0: PLINTH, h: height, tone: "towerConcrete" },
  ];
}

// The central rails come close together at the slab edge. The lower lights reflect the darker street.
function pavilionBands(path: Plan, pitch: number): WallBand[] {
  const frame = { path, pitch, frame: "silver" } as const;
  return [
    { ...frame, y: [SILL], h: TRANSOM - SILL, glass: ["smoke", "dark", "teal", "smoke"], calm: 0.76, rails: [1.05, 3.65] },
    { ...frame, y: [TRANSOM], h: HEAD - TRANSOM, glass: ["azure", "blue", "azure", "teal"], calm: 0.47, rails: [0.75, 3.85, 4.83] },
  ];
}

export function esbGarland(podium: number, top: number) {
  const northFace: Plan = [ESB_CORNER[4]!, [-602.9, -212], [-601.8, -204], [-601, -196], [-600.6, -188], [-600.4, -180], [-600.5, -170]];
  const northPlan: Plan = [ESB_CORNER[5]!, ...northFace, [-611, -170]];
  const north = esbNorth(northPlan, podium, top);
  // The lobby is set back under the continuous concrete edge. Its columns follow the curve.
  const lobby: Plan = [[-613.5, -223.5], [-607.4, -223.5], [-605.2, -212], [-604, -204], [-603, -196]];
  const soffit = podium - 0.48;
  const posts: Plan = [[-606.5, -224.8], [-605.2, -218.3], [-603.85, -211.8], [-602.85, -205.4]];
  const tubes = posts.map(([u, w]): Tube => ({ from: [u, w, 0], to: [u, w, soffit], radius: 0.43, tone: "towerConcrete" }));
  const volumes = [
    ...north.volumes,
    planVolume([[-611, -221], [-613.5, -221], ...lobby, ...northFace.slice(4), [-611, -170]], soffit, { solidWall: "libraryDarkGlass" }),
    planVolume([...ESB_CORNER.slice(0, 4), ...northFace, [-611, -170], [-611, -221], [-613.5, -221]],
      podium, { y0: soffit, solidWall: "towerConcrete" }),
    planVolume(ESB_CORNER, ESB_GLASS_TOP, { y0: podium, solidWall: "medTeal" }),
    // Fin tower along 25th Avenue.
    box([-625.5, -613.5], [-226.8, -221], 36, { solidWall: "medTeal" }),
    planVolume(pavilion, PLINTH, { facade: "stone_esb_podium", floors: 1 }),
    planVolume(pavilion, SILL, { y0: PLINTH, solidWall: "towerConcrete" }),
    planVolume(pavilion, HEAD, { y0: SILL, solidWall: "towerConcrete" }),
    planVolume(pavilion, WONDRY_ROOF, { y0: HEAD, solidWall: "medSilver", roofColor: "slate" }),
  ];
  // Four narrow lights between each pair of floor lines on the bowed corner. The return
  // has projecting vertical fins, visible edge-on from across Garland.
  const floor = (ESB_GLASS_TOP - podium) / 6;
  const corner: Omit<WallBand, "glass" | "y"> = { path: ESB_CORNER.slice(0, 5), h: floor, frame: "silver", pitch: 0.86, rails: [0.78, 2.85, 3.53] };
  const wallBands: WallBand[] = [
    ...pavilionBands(front, 1.05), ...pavilionBands(side, 1.08),
    { path: lobby, y: [0.5], h: soffit - 0.5, glass: "smoke", calm: 0.88, frame: "pewter", pitch: 1.5, rails: [2.9, 3.9, 5, 6] },
    { ...corner, y: [podium], calm: 0.78, glass: ["smoke", "dark", "teal", "smoke"] },
    { ...corner, y: Array.from({ length: 5 }, (_, i) => podium + (i + 1) * floor), glass: "azure", calm: 0.46 },
    { path: [[-625.5, -221], [-625.5, -226.8], [-613.5, -226.8]],
      y: [0, 4.5, 9, 13.5, 18, 22.5, 27, 31.5], h: 4.5, glass: "teal", calm: 0.6, frame: "silver", pitch: 1.2, rails: [0.85, 3.45] },
  ];
  const slabs: Slab[] = [
    ...north.slabs, ...stairPanels(),
    ...Array.from({ length: 10 }, (_, i): Slab => {
      const u = -613.5 + i * 7.9 / 9;
      return { u: [u - 0.05, u + 0.05], w: [-226.72, -226.5], y0: podium, h: ESB_GLASS_TOP - podium, tone: "garlandMetal" };
    }),
    // A precast panel closes the first bay behind the columns beside the pavilion.
    { u: [-604.45, -603.95], w: [-207.6, -204.2], turn: -8.5, y0: 4.5, h: soffit - 4.5, tone: "towerConcrete" },
    { u: [-613.5, -612.8], w: [-226.44, -223.45], y0: 0, h: soffit, tone: "towerConcrete" },
  ];
  return { volumes, slabs, tubes, wallBands, windowCuts: north.windowCuts };
}
