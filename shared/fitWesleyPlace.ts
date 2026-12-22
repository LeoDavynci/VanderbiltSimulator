import type { Fence, FittedSign, Massing, Pavement, Slab, Volume } from "./buildingSpecs";

// Wesley Place Retail (way/544597194) on the 7 deg lidar grid (+u ~ N along 21st Ave S, +w ~ E).
// Round 2 fixes from docs/fit-reports/wesley-place.md (initial score 51/100, rubric-only):
// - Trimmed NW and SW cream corner stair towers so the west garage face reads as 3 wide open deck bays.
// - Rebuilt Floor 6 rooftop apartments: warm tan-brown shingles (wesleyRoof), crisp off-white siding,
//   grouped vertical white-framed windows (wesley_apt), widened central roof notch, and twin cross-gables.
// - Added flush west concrete sidewalk apron (no grass strip), projecting dark slate awning wrapping NW corner,
//   CAVA / CVS/pharmacy / WESLEY PLACE signs, and NW corner outdoor cafe tables.
// - Rebuilt east end wall with 2-story red brick base under solid warm cream upper wall.
// - Added perimeter 5th-floor terrace railings on all 4 sides, realigned west pergola, and SW parking lot.
// Heights kept from USGS lidar CHM: retail 5.0 m, garage deck 17.2 m, apartment eave 22.9 m + 2.8 m ridge.

const U0 = -244.0;
const U1 = -206.7;
const W0 = 334.4;
const W1 = 466.1;
const RETAIL_H = 5.0;
const DECK_TOP = 17.2;
const APT_EAVE = 22.9;

const volumes: Volume[] = [
  // Ground-floor red brick retail podium (CVS / CAVA storefronts along 21st Ave S).
  { u: [U0, U1], w: [W0, W1], y0: 0, eave: RETAIL_H, roof: "flat", floors: 1, bayWidth: 4.6, facade: "wesley_retail", blankFacade: "wesley_brick" },
  // 4-level warm cream precast open-air parking garage decks.
  { u: [U0, U1], w: [W0, W1], y0: RETAIL_H, eave: DECK_TOP, roof: "flat", floors: 4, bayWidth: 5.8, roofColor: "wesleyCream", parapet: true, facade: "wesley_garage" },
  // Trimmed cream corner stair towers on 21st Ave S west face (sv-w.png, sv-nw.png).
  { u: [U0, -240.4], w: [W0, 339.4], y0: RETAIL_H, eave: 20.6, roof: "flat", roofColor: "wesleyCream", coping: true, facade: "wesley_cream_plain" },
  { u: [-210.4, U1], w: [W0, 339.4], y0: RETAIL_H, eave: 18.2, roof: "flat", roofColor: "wesleyCream", coping: true, facade: "wesley_cream_plain" },
  // Rooftop gabled apartment wings with widened ~4 m central courtyard notch (ge-top.png, ge-se.png).
  { u: [-243.8, -228.8], w: [340.5, 391.0], y0: DECK_TOP, eave: APT_EAVE, roof: "gable", ridge: 2.8, ridgeAlong: "w", floors: 2, bayWidth: 4.2, roofColor: "wesleyRoof", gableTone: "white", smoothRoof: true, facade: "wesley_apt" },
  { u: [-243.8, -228.8], w: [401.5, 464.0], y0: DECK_TOP, eave: APT_EAVE, roof: "gable", ridge: 2.8, ridgeAlong: "w", floors: 2, bayWidth: 4.2, roofColor: "wesleyRoof", gableTone: "white", smoothRoof: true, facade: "wesley_apt" },
  { u: [-224.2, -208.8], w: [340.0, 389.0], y0: DECK_TOP, eave: APT_EAVE, roof: "gable", ridge: 3.0, ridgeAlong: "w", floors: 2, bayWidth: 4.2, roofColor: "wesleyRoof", gableTone: "white", smoothRoof: true, facade: "wesley_apt" },
  { u: [-224.2, -208.8], w: [401.5, 464.0], y0: DECK_TOP, eave: APT_EAVE, roof: "gable", ridge: 2.8, ridgeAlong: "w", floors: 2, bayWidth: 4.2, roofColor: "wesleyRoof", gableTone: "white", smoothRoof: true, facade: "wesley_apt" },
  // Twin bright-white mid cross-gables bridging the courtyard notch (ge-se.png).
  { u: [-227.5, -209.5], w: [389.0, 395.5], y0: DECK_TOP, eave: 23.4, roof: "gable", ridge: 2.2, ridgeAlong: "u", floors: 2, bayWidth: 4.2, roofColor: "wesleyRoof", gableTone: "white", smoothRoof: true, facade: "wesley_apt" },
  { u: [-242.5, -225.5], w: [394.5, 401.0], y0: DECK_TOP, eave: 23.4, roof: "gable", ridge: 2.2, ridgeAlong: "u", floors: 2, bayWidth: 4.2, roofColor: "wesleyRoof", gableTone: "white", smoothRoof: true, facade: "wesley_apt" },
];

const pergola = (u0: number, u1: number, w0: number, w1: number, yBase: number): Slab[] => {
  const out: Slab[] = [];
  for (const u of [u0 + 0.15, u1 - 0.15]) {
    for (const w of [w0 + 0.15, w1 - 0.15]) {
      out.push({ u: [u - 0.1, u + 0.1], w: [w - 0.1, w + 0.1], y0: yBase, h: 2.8, tone: "iron" });
    }
  }
  out.push({ u: [u0, u1], w: [w0, w0 + 0.2], y0: yBase + 2.7, h: 0.22, tone: "iron" });
  out.push({ u: [u0, u1], w: [w1 - 0.2, w1], y0: yBase + 2.7, h: 0.22, tone: "iron" });
  for (let u = u0; u <= u1; u += 1.4) {
    out.push({ u: [u - 0.08, u + 0.08], w: [w0, w1], y0: yBase + 2.74, h: 0.18, tone: "iron" });
  }
  return out;
};

const slabs: Slab[] = [
  // Projecting dark-slate standing-seam awning across west storefronts, wrapping NW corner (sv-w.png, sv-nw.png).
  { u: [U0 + 0.2, -210.4], w: [W0 - 1.35, W0 + 0.1], y0: 3.35, h: 0.62, tone: "wesleyAwning" },
  { u: [-210.6, U1 + 0.1], w: [W0 - 1.25, W0 + 0.1], y0: 3.35, h: 0.55, tone: "wesleyAwning" },
  { u: [U1 - 0.1, U1 + 1.15], w: [W0 - 0.2, 344.5], y0: 3.35, h: 0.55, tone: "wesleyAwning" },
  // White corner arcade piers at the NW ground corner (sv-nw.png).
  { u: [-207.2, -206.55], w: [W0 - 0.1, W0 + 0.6], y0: 0, h: 3.4, tone: "white" },
  { u: [-210.8, -210.2], w: [W0 - 0.1, W0 + 0.55], y0: 0, h: 3.4, tone: "white" },
  // Red-brown brick band along the NW ground corner above the white piers (sv-nw.png).
  { u: [-215.5, U1 + 0.12], w: [W0 - 0.12, 343.5], y0: 3.4, h: 1.6, tone: "wesleyBrick" },
  // Warm cream precast cornice / belt course along top of the parking deck.
  { u: [U0 - 0.18, U1 + 0.18], w: [W0 - 0.18, W1 + 0.18], y0: DECK_TOP - 0.35, h: 0.6, tone: "wesleyCream" },
  { u: [U0 - 0.14, U1 + 0.14], w: [W0 - 0.14, W1 + 0.14], y0: RETAIL_H - 0.05, h: 0.32, tone: "wesleyCream" },
  // Slim cream precast vertical piers splitting the west garage face into 3 clear open bays (sv-w.png).
  ...[-233.5, -222.0].map((u): Slab => ({
    u: [u - 0.55, u + 0.55], w: [W0 - 0.26, W0 + 0.15], y0: RETAIL_H, h: DECK_TOP - RETAIL_H, tone: "wesleyCream",
  })),
  // East end wall rebuild: 2-story red brick base under solid warm cream upper wall (ge-ne.png, ge-se.png).
  { u: [U0, U1], w: [W1 - 0.1, W1 + 0.18], y0: 0, h: 7.6, tone: "wesleyBrick" },
  { u: [U0, U1], w: [W1 - 0.1, W1 + 0.18], y0: 7.6, h: DECK_TOP - 7.6, tone: "wesleyCream" },
  // Realigned west rooftop black steel pergola (11 m span along north-center edge per sv-w.png).
  ...pergola(-232.0, -220.5, 334.7, 339.7, DECK_TOP),
];

const signs: FittedSign[] = [
  { u: -214.5, w: W0 - 0.15, y0: 14.2, width: 6.2, height: 0.9, axis: "w", flip: true, text: "WESLEY PLACE", bg: "#dbd3c4", fg: "#2a2824", fontScale: 0.7 },
  { u: -214.2, w: W0 - 1.4, y0: 3.45, width: 3.2, height: 0.58, axis: "w", flip: true, text: "CAVA", bg: "#1c2026", fg: "#f4ede2", fontScale: 0.75 },
  { u: -233.0, w: W0 - 1.4, y0: 3.45, width: 5.2, height: 0.58, axis: "w", flip: true, text: "CVS/pharmacy", bg: "#1c2026", fg: "#df3530", fontScale: 0.65 },
];

const fences: Fence[] = [
  // 5th-floor terrace safety railings around all 4 sides.
  { points: [[-240.4, 334.6], [-210.4, 334.6]], y: DECK_TOP + 0.25, height: 1.15, pitch: 0.18 },
  { points: [[-243.8, 339.6], [-243.8, 465.8]], y: DECK_TOP + 0.25, height: 1.15, pitch: 0.18 },
  { points: [[-206.9, 339.6], [-206.9, 465.8]], y: DECK_TOP + 0.25, height: 1.15, pitch: 0.18 },
  { points: [[-243.8, 465.8], [-206.9, 465.8]], y: DECK_TOP + 0.25, height: 1.15, pitch: 0.18 },
];

const pavements: Pavement[] = [
  // Flush concrete sidewalk apron along 21st Ave S right up to the storefronts (no grass strip).
  { points: [[U0 - 2.0, W0 - 5.0], [U1 + 2.0, W0 - 5.0], [U1 + 2.0, W0 + 0.2], [U0 - 2.0, W0 + 0.2]], tone: "paving" },
  // SW paved parking lot adjacent to Wesley Place (ge-se.png, ge-top.png).
  { points: [[-276.0, 336.0], [-244.5, 336.0], [-244.5, 384.0], [-276.0, 384.0]], tone: "paving" },
];

export const WESLEY_PLACE: Massing = {
  grid: 7,
  baseH: 0,
  bayWidth: 4.6,
  closedEaves: true,
  volumes,
  slabs,
  signs,
  fences,
  pavements,
  patioTables: [
    // NW corner outdoor cafe tables outside CAVA (sv-nw.png).
    { u: -210.0, w: 332.0, y: 0, tone: "iron", cafe: true },
    { u: -213.2, w: 332.0, y: 0, tone: "iron", cafe: true },
    { u: -207.8, w: 332.4, y: 0, tone: "iron", cafe: true },
  ],
};
