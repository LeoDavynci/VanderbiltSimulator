import type { Fence, Massing, Pavement, Slab, Volume } from "./buildingSpecs";

// Kimpton Aertson Hotel (way/558056309) on the 55.1 deg lidar grid (+u ~ NE, +w ~ SE).
// Round 2 fixes from docs/fit-reports/kimpton-aertson.md (initial score 28/100, rubric-only):
// - Switched ALL roofs from black to bright off-white/light gray TPO (kimptonRoof).
// - Exposed full-height vertical dark-mullioned curtain-glass corner bay proud of the tower face.
// - Added open white slatted NW rooftop pergola crown (~10 m x 12 m at 58.8 m) + grouped HVAC units.
// - Added 6th-floor NE podium terrace deck railing, stopped white pilasters cleanly at ground cornice,
//   added porte-cochere fascia & support columns, and added flush concrete sidewalk apron.
// Heights kept from USGS lidar CHM: NE podium wing 31.8 m, soaring tower 58.8 m.

const GROUND_H = 5.4;
const WING_H = 31.8;
const TWR_H = 58.8;

const volumes: Volume[] = [
  // Ground retail podium & hotel drop-off base.
  { u: [320.0, 378.8], w: [162.7, 207.5], y0: 0, eave: GROUND_H, roof: "flat", floors: 1, bayWidth: 4.6, facade: "aertson_base", roofColor: "kimptonRoof" },
  // Lower NE podium wing (lidar 28.5-31.8 m, bright light-gray TPO terrace roof).
  { u: [320.0, 332.2], w: [183.7, 207.5], y0: GROUND_H, eave: WING_H, roof: "flat", floors: 7, bayWidth: 3.9, facade: "kimpton_greige", roofColor: "kimptonRoof", coping: true },
  // Dark-mullioned vertical glass strip on NW corner of podium wing (sv-nw.png left).
  { u: [319.8, 326.8], w: [183.5, 189.2], y0: GROUND_H, eave: WING_H + 0.1, roof: "flat", floors: 7, bayWidth: 3.4, facade: "kimpton_glass", roofColor: "kimptonRoof" },
  // Soaring main hotel tower: L-shaped upper volume (lidar 58.5-58.9 m, bright light-gray TPO roofs).
  { u: [332.0, 357.0], w: [153.7, 188.0], y0: 0, eave: GROUND_H, roof: "flat", floors: 1, bayWidth: 4.6, facade: "aertson_base", roofColor: "kimptonRoof" },
  { u: [332.0, 356.8], w: [153.7, 187.5], y0: GROUND_H, eave: TWR_H, roof: "flat", floors: 14, bayWidth: 4.0, facade: "kimpton_greige", roofColor: "kimptonRoof", coping: true },
  { u: [332.0, 378.8], w: [185.0, 207.5], y0: GROUND_H, eave: TWR_H, roof: "flat", floors: 14, bayWidth: 4.0, facade: "kimpton_greige", roofColor: "kimptonRoof", coping: true },
  // Proud vertical reflective dark-mullioned curtain-glass corner bay (fixes round 1 hidden glass).
  { u: [331.5, 342.4], w: [153.3, 164.8], y0: GROUND_H, eave: TWR_H + 0.2, roof: "flat", floors: 14, bayWidth: 3.4, facade: "kimpton_glass", roofColor: "kimptonRoof" },
  // Compact white rooftop mechanical enclosure.
  { u: [345.0, 361.0], w: [189.0, 201.0], y0: TWR_H, eave: 61.2, roof: "flat", roofColor: "kimptonRoof", coping: true, facade: "kimpton_white" },
];

const pergola = (u0: number, u1: number, w0: number, w1: number, yBase: number): Slab[] => {
  const out: Slab[] = [];
  for (const u of [u0 + 0.2, u1 - 0.2]) for (const w of [w0 + 0.2, w1 - 0.2]) {
    out.push({ u: [u - 0.16, u + 0.16], w: [w - 0.16, w + 0.16], y0: yBase, h: 3.1, tone: "kimptonWhite" });
  }
  out.push({ u: [u0, u1], w: [w0, w0 + 0.3], y0: yBase + 2.9, h: 0.35, tone: "kimptonWhite" });
  out.push({ u: [u0, u1], w: [w1 - 0.3, w1], y0: yBase + 2.9, h: 0.35, tone: "kimptonWhite" });
  for (let u = u0; u <= u1; u += 1.6) {
    out.push({ u: [u - 0.1, u + 0.1], w: [w0, w1], y0: yBase + 2.95, h: 0.25, tone: "kimptonWhite" });
  }
  return out;
};

const slabs: Slab[] = [
  // Crisp off-white precast corner framing piers stopped cleanly at GROUND_H cornice.
  { u: [331.2, 333.2], w: [153.2, 155.2], y0: GROUND_H, h: TWR_H - GROUND_H + 0.4, tone: "kimptonWhite" },
  { u: [341.6, 343.6], w: [153.2, 155.2], y0: GROUND_H, h: TWR_H - GROUND_H + 0.4, tone: "kimptonWhite" },
  { u: [355.0, 357.2], w: [153.2, 155.2], y0: GROUND_H, h: TWR_H - GROUND_H + 0.4, tone: "kimptonWhite" },
  { u: [376.8, 379.0], w: [185.0, 187.2], y0: GROUND_H, h: TWR_H - GROUND_H + 0.4, tone: "kimptonWhite" },
  { u: [376.8, 379.0], w: [205.5, 207.8], y0: GROUND_H, h: TWR_H - GROUND_H + 0.4, tone: "kimptonWhite" },
  { u: [319.6, 321.4], w: [205.8, 207.8], y0: GROUND_H, h: WING_H - GROUND_H + 0.3, tone: "kimptonWhite" },
  // Ground cornice band separating retail base from upper precast piers.
  { u: [319.8, 379.0], w: [153.4, 154.2], y0: GROUND_H - 0.3, h: 0.6, tone: "kimptonWhite" },
  // Projecting hotel entry porte-cochere canopy with dark fascia & support columns.
  { u: [331.5, 349.5], w: [149.8, 153.8], y0: 4.5, h: 0.55, tone: "kimptonWhite" },
  { u: [331.5, 349.5], w: [149.75, 150.1], y0: 4.45, h: 0.42, tone: "kimptonDark" },
  { u: [332.2, 333.0], w: [150.0, 150.8], y0: 0, h: 4.5, tone: "kimptonWhite" },
  { u: [348.0, 348.8], w: [150.0, 150.8], y0: 0, h: 4.5, tone: "kimptonWhite" },
  // Open white slatted NW rooftop pergola crown (ge-nw.png, ge-top.png).
  ...pergola(333.0, 344.0, 155.0, 166.5, TWR_H),
  // Grouped light-gray rooftop HVAC units on the bright TPO deck.
  { u: [342.0, 348.0], w: [168.0, 173.5], y0: TWR_H, h: 1.5, tone: "white" },
  { u: [364.0, 370.5], w: [190.5, 196.0], y0: TWR_H, h: 1.6, tone: "white" },
  // Crisp white coping cap on lower NE podium wing.
  { u: [319.8, 332.4], w: [183.5, 207.7], y0: WING_H - 0.1, h: 0.55, tone: "kimptonWhite" },
  // Recessed dark Juliet balcony strips along NW tower bay.
  ...[14, 19, 24, 29, 34, 39, 44, 49, 54].map((y): Slab => ({
    u: [330.2, 332.0], w: [165.0, 172.0], y0: y, h: 1.05, tone: "kimptonDark",
  })),
];

const fences: Fence[] = [
  // Perimeter safety railing on the NE podium terrace deck.
  { points: [[320.2, 184.0], [320.2, 207.2], [331.8, 207.2]], y: WING_H + 0.45, height: 1.15, pitch: 0.18 },
];

const pavements: Pavement[] = [
  // Flush concrete sidewalk apron wrapping the NW/NE storefront corner.
  { points: [[316.0, 148.5], [360.0, 148.5], [360.0, 154.0], [316.0, 154.0]], tone: "paving" },
  { points: [[315.5, 154.0], [320.2, 154.0], [320.2, 208.0], [315.5, 208.0]], tone: "paving" },
];

// The hotel door under its canopy on Broadway (Google Maps pin, December 2026).
const onBroadway = { axis: "w", flip: true } as const;

export const KIMPTON_AERTSON: Massing = {
  doors: [
    { name: "Kimpton Aertson Hotel", u: 340, w: 153.66, y: 0.36, width: 2.2, height: 2.7, ...onBroadway, glazed: true },
  ],
  signs: [
    { u: 340.5, w: 149.7, y0: 4.42, width: 9, height: 0.66, ...onBroadway, text: "KIMPTON AERTSON HOTEL", bg: "#22252a", fg: "#f2ead8" },
    { u: 346, w: 153.6, y0: 2.1, width: 1.7, height: 0.8, ...onBroadway, text: "WOODHOUSE", subtitle: "Spa, inside the hotel", bg: "#2d2a28", fg: "#e9dcc3" },
  ],
  grid: 55.1,
  baseH: 0,
  bayWidth: 4.0,
  closedEaves: true,
  volumes,
  slabs,
  fences,
  pavements,
};
