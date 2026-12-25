import type { FittedSign, GroundPaint, Pavement, PavementTone, Slab, SlabTone, Tube, Volume } from "./buildingSpecs";
import { arc, clockwise, inset, planVolume, type Plan } from "./wallBands";

// Plaza in front of the Caterpillar Financial Center, grid 58.8, read off the 2026 aerial. Heights are above the building base.

/** Diagonal paving shared with the Loews forecourt. A point is on a rust band when s mod pitch lies in band, with
 *  s = u * cos(normal) + w * sin(normal). normal is in degrees from +u toward +w. The next fit goes on from u = end. */
export const CAT_STRIPES = { normal: 47.5, pitch: 3.68, band: [1.6, 2.95], buff: "catBuff", rust: "catRust", end: 137 } as const;

/** Straight wall or curb pieces along a path, thick metres wide, centred on it. */
export function run(path: Plan, thick: number, look: Omit<Slab, "u" | "w" | "turn">, step = 1e3): Slab[] {
  return path.slice(1).flatMap(([u1, w1], i) => {
    const [u0, w0] = path[i]!, len = Math.hypot(u1 - u0, w1 - w0), n = Math.ceil(len / step), half = len / n / 2 + thick / 2;
    return Array.from({ length: n }, (_, k): Slab => {
      const t = (k + 0.5) / n, u = u0 + (u1 - u0) * t, w = w0 + (w1 - w0) * t;
      return { ...look, u: [u - half, u + half], w: [w - thick / 2, w + thick / 2], turn: Math.atan2(w1 - w0, u1 - u0) * 180 / Math.PI };
    });
  });
}
export const closed = (path: Plan): Plan => [...path, path[0]!];
export const rect = (u0: number, u1: number, w0: number, w1: number): Plan => [[u0, w0], [u1, w0], [u1, w1], [u0, w1]];

const RAD = Math.PI / 180;
const across = ([u, w]: readonly [number, number]): number => u * Math.cos(CAT_STRIPES.normal * RAD) + w * Math.sin(CAT_STRIPES.normal * RAD);

/** The part of a convex ring where side * across is at least side * limit. */
function cut(ring: Plan, limit: number, side: 1 | -1): Plan {
  return ring.flatMap((a, i): Plan => {
    const b = ring[(i + 1) % ring.length]!, da = side * (across(a) - limit), db = side * (across(b) - limit), out: Plan = da >= 0 ? [a] : [];
    if (da * db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
    return out;
  });
}

const paved = (points: Plan, tone: PavementTone): Pavement => ({ points: clockwise(points), tone });

/** Rust bands inside a convex area. Keep the area clear of beds: where pavements overlap the ground layer shows the smaller one. */
export function stripes(area: Plan): Pavement[] {
  const { pitch, band, rust } = CAT_STRIPES, s = area.map(across), out: Pavement[] = [];
  for (let k = Math.floor((Math.min(...s) - band[1]) / pitch); k * pitch + band[0] < Math.max(...s); k++) {
    const points = cut(cut(area, k * pitch + band[0], 1), k * pitch + band[1], -1);
    if (points.length > 2) out.push(paved(points, rust));
  }
  return out;
}

const DROP: [number, number] = [79.2, -168.6], DROP_R = 11.1, FOUNTAIN: [number, number] = [79.2, -169.1];
const circle = ([u, w]: readonly [number, number], r: number, steps: number): Plan => arc(u, w, r, 0, 360 - 360 / steps, steps - 1);

// Planted beds, each with a low concrete curb. Points follow the curb.
const PODIUM_BED: Plan = [[115.2, -181.1], [115.2, -176.7], [113.8, -173.8], [111.8, -172.7], [110.5, -172.9], [110.1, -175.1], [91.7, -175.1], [91.5, -172.9], [90.6, -172.7], [89, -175.6], [86.4, -178], [84, -179.5], [84, -181.1]];
const CANOPY_BED: Plan = [[74.4, -181.1], [74.4, -179.5], [72.5, -178.5], [70.5, -176.7], [69, -174.6], [68.1, -172.4], [66.7, -172.3], [66.7, -181.1]];
const STREET_BED: Plan = [[115.4, -161.9], [115.4, -154.3], [84.1, -154.3], [84.4, -156.4], [85.3, -158.8], [86.8, -160.4], [88.6, -162.2], [90.2, -165.1], [91.5, -164.8], [91.7, -162.7], [110.1, -162.7], [110.1, -164.8], [110.7, -165.4], [112.9, -165.2], [114.7, -163.7]];
const WING_BED: Plan = [[72.9, -154.3], [72.7, -156.8], [70.5, -158.8], [69.4, -160.4], [67.6, -163.7], [66, -164], [66, -160.2], [27, -160.2], [24.4, -158.4], [24.4, -154.3]];
const TREES: Plan = [[129.5, -204.9], [129.5, -184.2], [123.4, -184.2], [123.4, -204.9]];
const ISLAND: Plan = [[129.5, -181], [129.5, -176.2], [128.3, -174], [126.4, -173.1], [124.6, -174], [123.4, -176], [123.4, -181]];
// The corner island by the Loews sign runs on past the end of this fit.
const CORNER: Plan = [[CAT_STRIPES.end, -154.3], [CAT_STRIPES.end, -160.6], [125, -160.8], [123.8, -160], [123.4, -158.8], [123.4, -154.3]];
const BEDS = [PODIUM_BED, CANOPY_BED, STREET_BED, WING_BED, TREES, ISLAND, CORNER];
const LAWNS: Plan[] = [
  [[129.4, -204.8], [129.4, -184.3], [124.4, -184.3], [124.4, -204.8]], [[129.4, -180.9], [129.4, -176.2], [128.2, -174.1], [126.4, -173.2], [124.7, -174.1], [123.5, -176], [123.5, -177.6], [125.2, -175.9], [126.6, -175.4], [127.7, -176.4], [128, -180.9]], [[115.3, -162], [115.3, -160.4], [110.2, -161], [110.2, -164.7], [110.8, -165.3], [112.9, -165.1], [114.6, -163.6]],
  [[109.9, -162.6], [109.9, -160.6], [91.9, -161.2], [90.3, -160.4], [87.4, -160.7], [88.7, -162.1], [90.3, -165], [91.4, -164.7], [91.8, -162.6]],
  [[72.8, -154.4], [72.6, -156.7], [70.6, -158.6], [68.5, -156.3], [55, -155.9], [30, -155.9], [30, -154.4]], [[126.5, -154.4], [126.5, -160.6], [125, -160.7], [123.9, -159.9], [123.5, -158.7], [123.5, -154.4]],
];

/** Clipped hedges along the beds: path, width, height. Sizes are estimates. */
const HEDGES: [path: Plan, wide: number, h: number][] = [
  [[[113, -179.2], [92, -178.8]], 1.3, 1], [[[113, -175.6], [108, -176.4]], 1, 0.6], [[[88.2, -177.8], [85, -180.2]], 1, 0.7], [[[73.6, -180.2], [67.6, -180]], 0.9, 0.6], [[[70.4, -177.8], [67.7, -174]], 0.9, 0.6],
  [[[64, -159], [47.5, -159]], 1.4, 0.9], [[[45.5, -159], [28, -159]], 1.4, 0.9], [[[112, -157.4], [87, -157.2]], 1.4, 0.9], [[[135.6, -157.4], [126, -157.4]], 1.4, 1],
];
/** Bedding by the street, the sign and the fountain, as on the 2026 street photo: middle, half length along u, half width, height, tones. Red with
 *  yellow, and pale grass in front of the sign and beside the fountain. */
const RED: SlabTone[] = ["garlandCoralDeep", "garlandCoral", "garlandCoralDeep", "terracotta"], GRASS: SlabTone[] = ["calhounOlive", "limestone", "calhounOlive"];
const CLUMPS: [u: number, w: number, du: number, dw: number, h: number, tones: SlabTone[]][] = [
  [61.6, -156.9, 2.4, 0.7, 0.3, RED], [66.9, -157.5, 1.7, 0.5, 0.3, GRASS], [71, -157.9, 1.5, 0.8, 0.35, [...RED, "catYellow"]],
  [79.2, -164.9, 1.5, 0.45, 0.35, RED], [75, -167.4, 0.45, 1.1, 0.5, GRASS], [83.4, -167.4, 0.45, 1.1, 0.5, GRASS], [77, -173.3, 1.1, 0.4, 0.35, RED], [81.4, -173.3, 1.1, 0.4, 0.35, RED],
];
/** One clump: small tufts of mixed height and turn on a golden angle spiral. */
const clump = ([u, w, du, dw, h, tones]: (typeof CLUMPS)[number]): Slab[] => Array.from({ length: Math.round(du * dw * 40) }, (_, i): Slab => {
  const a = i * 2.4, r = Math.sqrt((i + 0.5) / (du * dw * 40)), cu = u + Math.cos(a) * r * du, cw = w + Math.sin(a) * r * dw, half = 0.1 + 0.025 * (i % 3);
  return { u: [cu - half, cu + half], w: [cw - half, cw + half], turn: (i * 37) % 90, onGround: true, h: h * (0.7 + 0.15 * (i % 4)), tone: tones[i % tones.length]! };
});

export function caterpillarPlaza() {
  const studs = (w: number): Pavement[] => [
    paved(rect(115.2, 122.9, w - 0.16, w + 0.16), "catDark"),
    ...Array.from({ length: 9 }, (_, i) => paved(rect(115.5 + i * 0.85, 115.85 + i * 0.85, w - 0.12, w + 0.12), "white")),
  ];
  const { end, buff } = CAT_STRIPES;
  const pavements: Pavement[] = [
    paved([[end, -212], [end, -154.2], [65.4, -154.2], [65.4, -181.4], [74.4, -181.4], [74.4, -184.8], [83.2, -184.8], [83.2, -181.4], [114.4, -181.4], [114.4, -206.6], [128.8, -206.6], [128.8, -212]], buff),
    // Plain concrete: the lane beside the deck and the service yard.
    paved([[end, -262], [end, -212], [128.8, -212], [128.8, -262]], "catDeck"),
    paved([[46.8, -224.3], [46.8, -192.4], [32.5, -192.4], [32.5, -187], [27, -190], [22.2, -193], [22.2, -224.3]], "catDeck"),
    ...[rect(90.6, 91.7, -172.7, -165), rect(91.7, 110.1, -175.1, -162.7), rect(110.1, 114.6, -172.7, -165.4), rect(114.6, 115.4, -175.4, -163.7), rect(115.4, 123.4, -180.8, -154.3), rect(114.6, 123.4, -206.4, -184.3),
      rect(123.4, 129.5, -173.1, -160.9), rect(129.5, end, -212, -184.1), rect(129.5, end, -181, -160.7)].flatMap(stripes),
    ...studs(-184.1), ...studs(-181),
    paved(circle(DROP, DROP_R + 0.3, 40), "catGranite"), paved(circle(DROP, DROP_R, 40), "catDrop"),
    ...BEDS.map((bed) => paved(bed, "mulch")), ...LAWNS.map((lawn) => paved(lawn, "calhounOlive")),
  ];

  // Seen from high up the ground layer is drawn over anything low, so it keeps clear under the canopy, fountain, sign wall, dock, trucks and compactor.
  const clear = (points: Plan, tone: GroundPaint["tone"]): GroundPaint => ({ points: clockwise(points), tone, layer: 0 });
  const base: GroundPaint[] = [
    clear(circle(FOUNTAIN, 3.8, 20), "catDrop"), clear(rect(74.6, 83, -184.8, -180.4), buff), clear(rect(65, 68.8, -159.2, -158.2), "mulch"),
    clear([[32.6, -200.6], [42.7, -200.6], [42.7, -209.9], [46.2, -209.9], [46.2, -192.1], [32.6, -192.1]], "catDeck"), clear(rect(24.6, 31.7, -213, -201.2), "catDeck"),
  ];

  // A wider coat on top closes the slit of lawn that shows along the edge of each clearing.
  const groundPaint = [...base, ...base.map((paint): GroundPaint => ({ ...paint, points: inset(paint.points, -0.35), layer: 1 }))];

  // Octagon basin, longer along u, on a round planter.
  const [fu, fw] = FOUNTAIN, basin: Plan = [[3.55, -1.25], [3.55, 1.25], [2.2, 2.6], [-2.2, 2.6], [-3.55, 1.25], [-3.55, -1.25], [-2.2, -2.6], [2.2, -2.6]].map(([u, w]) => [fu + u!, fw + w!]);
  const volumes: Volume[] = [
    planVolume(clockwise(circle(FOUNTAIN, 3.65, 20)), 4.5, { solidWall: "catGranite", roofColor: "catPodiumRoof" }),
    planVolume(clockwise(basin), 4.85, { solidWall: "catGranite", roofColor: "slateBlue" }),
  ];
  const tubes: Tube[] = [[0, 0, 1.5], [0.9, 0.5, 0.9], [0.9, -0.5, 0.9], [-0.9, 0.5, 0.9], [-0.9, -0.5, 0.9]].map(([u, w, h]): Tube => ({ from: [fu + u!, fw + w!, 4.85], to: [fu + u! * 1.25, fw + w! * 1.25, 4.85 + h!], radius: 0.07, endRadius: 0.02, tone: "white" }));
  const slabs: Slab[] = [
    ...run(closed(inset(basin, 0.28)), 0.56, { y0: 4.5, h: 0.52, tone: "stadiumCharcoal" }),
    ...BEDS.flatMap((bed) => run(closed(bed), 0.16, { onGround: true, h: 0.15, tone: "limestone" }, 4)),
    ...run(arc(DROP[0], DROP[1], DROP_R + 0.35, 215, 242, 4), 0.16, { onGround: true, h: 0.15, tone: "limestone" }),
    // Sign wall between the wing and the drop-off, a pale panel in a granite frame.
    { u: [65.3, 68.5], w: [-159, -158.4], onGround: true, h: 2, tone: "catGranite" }, { u: [65.1, 68.7], w: [-159.1, -158.3], onGround: true, rise: 2, h: 0.2, tone: "catGranite" },
    { u: [65.85, 67.95], w: [-158.42, -158.34], onGround: true, rise: 0.25, h: 1.55, tone: "limestone" },
  ];
  for (const [path, wide, h] of HEDGES) slabs.push(...run(path, wide, { onGround: true, h, tone: "ivy" }, 3));
  slabs.push(...CLUMPS.flatMap(clump));
  // Low black and white blocks on both sides of the crosswalk, a black post, a white board on the island and the crossing sign.
  for (const w of [-184.1, -181]) for (let i = 0; i < 18; i++) slabs.push({ u: [115.2 + i * 0.43, 115.63 + i * 0.43], w: [w - 0.1, w + 0.1], onGround: true, h: 0.13, tone: i % 2 ? "white" : "catDark" });
  const post = (u: number, w: number, h: number, half = 0.04): void => { slabs.push({ u: [u - half, u + half], w: [w - half, w + half], onGround: true, h, tone: "catDark" }); };
  post(124.2, -175.3, 2.2); post(127.6, -185.2, 2.3); post(127, -179.4, 1.3); post(127.9, -179.4, 1.3);
  slabs.push({ u: [126.95, 127.95], w: [-179.37, -179.32], onGround: true, rise: 0.6, h: 0.75, tone: "white" });
  const signs: FittedSign[] = [
    { u: 66.9, w: -158.31, axis: "w", y0: 5.75, width: 2, height: 0.75, text: "CATERPILLAR", bg: "transparent", fg: "#17181a", fontScale: 1.3 },
    { u: 66.9, w: -158.31, axis: "w", y0: 5.05, width: 1.9, height: 0.62, text: "CATERPILLAR FINANCIAL\nSERVICES CORPORATION\n2120", bg: "transparent", fg: "#2a2a2a" },
    { u: 127.6, w: -185.14, axis: "w", y0: 3.05, width: 1.5, height: 1.5, text: "\u25c6", bg: "transparent", fg: "#f2b21c", fontScale: 1.5 },
  ];
  return { pavements, groundPaint, volumes, tubes, slabs, signs };
}
