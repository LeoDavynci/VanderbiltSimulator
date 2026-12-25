import type { Fence, Massing, Pavement, Slab, Volume } from "./buildingSpecs";

// Aertson Midtown (way/558056308) on the 1.3 deg lidar grid (+u ~ N along 21st Ave S, +w ~ E).
// Round 2 fixes from docs/fit-reports/aertson-midtown.md (initial score 36/100, rubric-only):
// - Grounded the previously overhanging SW upper cream wing cleanly down to the podium (y0: 5.8).
// - Switched ALL roofs from black/charcoal to bright off-white/light gray TPO (aertsonRoof).
// - Replaced continuous charcoal upper band with warm cream upper facade + dark vertical accent bays.
// - Added the 5-story west podium pool deck (eave 17.5 m) with bright blue pool & perimeter railing.
// - Added white rooftop HVAC units, elevator penthouses, rear east connector wing, individual dark
//   metal retail awnings, and flush wide concrete storefront plaza along 21st Ave S.
// Heights kept from USGS lidar CHM: lower wings 24.8 m, upper wings 43.4-45.5 m.

const GROUND_H = 5.8;
const LOWER_EAVE = 24.8;
const UPPER_EAVE = 43.8;

const volumes: Volume[] = [
  // Tall limestone storefront podium along 21st Ave S & Grand Ave.
  { u: [-56.0, 44.0], w: [327.0, 372.0], y0: 0, eave: GROUND_H, roof: "flat", floors: 1, bayWidth: 4.8, facade: "aertson_base", roofColor: "aertsonRoof" },
  // 5-story west podium pool deck terrace (y = 17.5 m, bright blue pool on top).
  { u: [-54.5, -31.0], w: [344.5, 367.5], y0: GROUND_H, eave: 17.5, roof: "flat", floors: 3, bayWidth: 4.4, facade: "aertson_brick", roofColor: "aertsonRoof", coping: true },
  // Lower red-brown brick 21st Ave front wings (sv-w.png left & right).
  { u: [-54.5, -6.0], w: [327.2, 344.5], y0: GROUND_H, eave: LOWER_EAVE, roof: "flat", floors: 5, bayWidth: 4.2, facade: "aertson_brick", roofColor: "aertsonRoof", parapet: true },
  { u: [24.0, 45.0], w: [336.5, 353.5], y0: GROUND_H, eave: LOWER_EAVE, roof: "flat", floors: 5, bayWidth: 4.2, facade: "aertson_brick", roofColor: "aertsonRoof", parapet: true },
  // Recessed center entrance court tower (warm cream stone, sv-w.png center).
  { u: [-6.0, 24.0], w: [336.0, 366.0], y0: GROUND_H, eave: 40.5, roof: "flat", floors: 9, bayWidth: 4.0, facade: "aertson_cream", roofColor: "aertsonRoof", coping: true },
  // Main upper setback cream-stone residential bar (bright TPO roof, no continuous dark stripe).
  { u: [-48.0, 42.0], w: [342.0, 368.0], y0: LOWER_EAVE, eave: UPPER_EAVE, roof: "flat", floors: 5, bayWidth: 4.0, facade: "aertson_cream", roofColor: "aertsonRoof", coping: true },
  // Grounded SW cream corner gable tower (fixes round 1 floating overhang!).
  { u: [-55.0, -45.0], w: [332.0, 367.5], y0: GROUND_H, eave: 45.0, roof: "gable", ridge: 2.3, ridgeAlong: "u", floors: 10, bayWidth: 3.8, facade: "aertson_cream", roofColor: "aertsonRoof", gableTone: "white", smoothRoof: true },
  // Projecting cream-stone upper pedimented corner caps (lidar ridges).
  { u: [-8.0, 4.0], w: [336.0, 349.5], y0: 40.5, eave: 44.8, roof: "hip", ridge: 2.7, ridgeAlong: "w", floors: 1, bayWidth: 3.8, facade: "aertson_cream", roofColor: "aertsonRoof", smoothRoof: true },
  { u: [24.0, 37.5], w: [347.0, 358.5], y0: 40.5, eave: 45.5, roof: "hip", ridge: 1.8, ridgeAlong: "u", floors: 1, bayWidth: 3.8, facade: "aertson_cream", roofColor: "aertsonRoof", smoothRoof: true },
  // North-east rear wing toward Broadway/Kimpton (grounded to y0 = 0).
  { u: [38.0, 62.0], w: [346.0, 372.0], y0: 0, eave: GROUND_H, roof: "flat", floors: 1, bayWidth: 4.6, facade: "aertson_base", roofColor: "aertsonRoof" },
  { u: [40.0, 60.0], w: [348.0, 370.0], y0: GROUND_H, eave: 38.5, roof: "flat", floors: 8, bayWidth: 4.2, facade: "aertson_cream", roofColor: "aertsonRoof", coping: true },
  // Rear east connector wing enclosing the east courtyard notch.
  { u: [-30.0, -12.0], w: [366.0, 376.0], y0: 0, eave: 17.0, roof: "flat", floors: 4, bayWidth: 4.2, facade: "aertson_cream", roofColor: "aertsonRoof", coping: true },
  // Compact rooftop elevator penthouses (light TPO tops).
  { u: [-34.0, -24.0], w: [348.0, 357.0], y0: UPPER_EAVE, eave: UPPER_EAVE + 3.8, roof: "flat", roofColor: "aertsonRoof", coping: true, facade: "aertson_plain" },
  { u: [8.0, 18.0], w: [348.0, 356.0], y0: UPPER_EAVE, eave: UPPER_EAVE + 3.4, roof: "flat", roofColor: "aertsonRoof", coping: true, facade: "aertson_plain" },
];

const slabs: Slab[] = [
  // Crisp cream limestone cornice bands capping ground podium & Floor 5 brick wings.
  { u: [-56.2, 44.2], w: [326.8, 327.6], y0: GROUND_H - 0.3, h: 0.65, tone: "aertsonStone" },
  { u: [-54.8, -5.8], w: [326.9, 327.7], y0: LOWER_EAVE - 0.4, h: 0.85, tone: "aertsonStone" },
  { u: [23.8, 45.2], w: [336.2, 337.0], y0: LOWER_EAVE - 0.4, h: 0.85, tone: "aertsonStone" },
  // Individual dark-metal retail awnings along the 21st Ave S storefront (sv-w.png).
  // Each hangs 2.6 m over the sidewalk, which climbs 2 m toward Grand.
  ...([[-46, 5.05], [-34, 4.85], [-22, 4.6], [-10, 4.4], [4, 4.3], [16, 4.3], [30, 4.3], [40, 4.3]] as const).map(([u, y0]): Slab => ({
    u: [u - 3.6, u + 3.6], w: [324.9, 327.1], y0, h: 0.32, tone: "aertsonDark",
  })),
  // Subtle dark balcony strips along the west brick wing (sv-w.png).
  ...[-40, -28, -16].flatMap((u): Slab[] =>
    [9.8, 13.6, 17.4, 21.2].map((y): Slab => ({
      u: [u - 2.1, u + 2.1], w: [326.2, 327.3], y0: y, h: 0.28, tone: "aertsonDark",
    }))
  ),
  // Bright blue swimming pool on the 5-story west podium deck terrace.
  { u: [-48.0, -37.0], w: [352.0, 359.5], y0: 17.4, h: 0.22, tone: "aertsonPool" },
  // Dark vertical accent framing bays on upper cream wing.
  { u: [-24.0, -20.0], w: [341.8, 342.3], y0: LOWER_EAVE, h: UPPER_EAVE - LOWER_EAVE, tone: "aertsonSlate" },
  { u: [10.0, 14.0], w: [341.8, 342.3], y0: LOWER_EAVE, h: UPPER_EAVE - LOWER_EAVE, tone: "aertsonSlate" },
  // Clustered white rooftop HVAC units on the bright TPO deck.
  { u: [-16.0, -10.5], w: [349.0, 354.5], y0: UPPER_EAVE, h: 1.5, tone: "white" },
  { u: [22.0, 27.5], w: [350.0, 355.0], y0: UPPER_EAVE, h: 1.4, tone: "white" },
  // Cream stone base band wrapping the angled NE wing.
  { u: [37.8, 62.2], w: [345.8, 346.6], y0: GROUND_H - 0.3, h: 0.65, tone: "aertsonStone" },
];

const fences: Fence[] = [
  // Perimeter safety railing around the 5-story west podium pool deck.
  { points: [[-54.2, 367.2], [-31.3, 367.2], [-31.3, 345.0]], y: 17.5, height: 1.2, pitch: 0.18 },
];

const pavements: Pavement[] = [
  // Flush wide concrete storefront plaza along 21st Ave S.
  { points: [[44.1, 333], [44.1, 346], [60, 346], [60, 343]], tone: "paving" }, // court in front of Henley
  { points: [[-57.5, 321.5], [46.0, 321.5], [46.0, 327.2], [-57.5, 327.2]], tone: "paving" },
];

// Street doors and tenants on 21st, where the Google Maps pins stand (December 2026, docs/twenty-grand.md).
const TENANTS: readonly (readonly [string, string, number, number, number, string, string])[] = [
  ["Milano Nails Spa", "MILANO NAILS SPA", -46, 2.52, 5.05, "#f4eee6", "#8a4b5f"], ["Cortland Aertson", "CORTLAND AERTSON", -22, 2.1, 4.6, "#23262b", "#e9dfc8"], ["Five Iron Golf", "FIVE IRON GOLF", -10, 1.88, 4.4, "#15171a", "#ffffff"],
];
const street = { axis: "w", flip: true } as const;

export const AERTSON_MIDTOWN: Massing = {
  // Henley, the hotel restaurant, opens on the court between the two buildings.
  doors: [...TENANTS.map(([name, , u, y]) => ({ name, u, w: 326.98, y, width: 1.8, height: 2.4, ...street, glazed: true })), { name: "Henley", u: 50, w: 345.96, y: 0.72, width: 1.8, height: 2.5, ...street, glazed: true }],
  patioTables: ([[46.3, 342.4, 0.68], [55.8, 343.8, 0.36]] as const).map(([u, w, y]) => ({ u, w, y, tone: "garlandOak" as const, square: true as const })),
  signs: [...TENANTS.map(([, text, u, , awning, bg, fg]) => ({ u, w: 324.84, y0: awning - 0.12, width: 5.6, height: 0.62, ...street, text, bg, fg })), { u: 50, w: 345.9, y0: 3.55, width: 3.8, height: 0.9, ...street, text: "HENLEY", bg: "#1e2b33", fg: "#e7c98d" }],
  grid: 1.3,
  baseH: 0,
  bayWidth: 4.2,
  closedEaves: true,
  volumes,
  slabs,
  fences,
  pavements,
};
