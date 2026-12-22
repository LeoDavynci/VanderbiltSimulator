import type { FittedSign, Massing, Pavement, Slab, Volume } from "./buildingSpecs";

// 2525 West End (way/1053160441) on the 58.7 deg lidar grid (+u ~ NE along West End Ave, +w ~ SE).
// Round 2 fixes from docs/fit-reports/2525-west-end.md (initial score 37/100, rubric-only):
// - Recolored main tower roof deck to light beige/cream (we2525Roof) with terracotta coping.
// - Recolored NE low wing to dark charcoal (we2525Charcoal) & widened it cleanly toward NW face.
// - Added projecting terracotta vertical piers across the West End Ave front grid.
// - Added 2 circular-style chiller/fan enclosures on the NE half of the 62.0 m penthouse.
// - Added dark charcoal SE podium base, slatted covered SW entry canopy, SW patio with red umbrellas,
//   teardrop drive island, and widened perimeter sidewalks.
// Heights kept from USGS lidar CHM: main tower 56.3 m, penthouse 62.0 m, low wing 11.2 m.

const U0 = -621.3;
const U1 = -555.6;
const W0 = -98.0;
const W1 = -65.0;
const GROUND_H = 6.0;
const TWR_H = 56.3;

const frontPiers = (): Slab[] => {
  const out: Slab[] = [];
  for (let u = U0 + 4.8; u <= U1 - 4.8; u += 4.7) {
    out.push({ u: [u - 0.25, u + 0.25], w: [W0 - 0.24, W0 + 0.12], y0: GROUND_H, h: TWR_H - GROUND_H, tone: "we2525Brick" });
  }
  return out;
};

const volumes: Volume[] = [
  // Ground-floor dark charcoal podium base & glazed retail along West End Ave.
  { u: [U0, U1], w: [W0, W1], y0: 0, eave: GROUND_H, roof: "flat", floors: 1, bayWidth: 4.8, facade: "we2525_retail", roofColor: "we2525Charcoal" },
  // Widened dark-charcoal NE low retail pavilion (P.F. Chang's side, lidar 11.4 m).
  { u: [-619.0, -597.0], w: [-103.8, W0 + 0.5], y0: 0, eave: 11.2, roof: "flat", floors: 2, bayWidth: 4.4, facade: "stadium_charcoal", roofColor: "we2525Charcoal", coping: true },
  // Main 11-storey West End Ave front bar: warm buff limestone grid + reflective blue-grey glass.
  { u: [U0 + 4.5, U1 - 4.5], w: [W0, W1], y0: GROUND_H, eave: TWR_H, roof: "flat", floors: 11, bayWidth: 4.4, facade: "we2525_stone", roofColor: "we2525Roof", coping: true },
  // Flanking terracotta red-brown brick corner/side wings.
  { u: [U0, U0 + 4.6], w: [W0, W1], y0: GROUND_H, eave: TWR_H, roof: "flat", floors: 11, bayWidth: 4.2, facade: "we2525_brick", roofColor: "we2525Roof", coping: true },
  { u: [U1 - 4.6, U1], w: [W0, W1], y0: GROUND_H, eave: TWR_H, roof: "flat", floors: 11, bayWidth: 4.2, facade: "we2525_brick", roofColor: "we2525Roof", coping: true },
  // Stepped rear setback bar (lidar 48.6 m).
  { u: [-617.0, -559.0], w: [-101.0, W0 + 0.5], y0: GROUND_H, eave: 48.6, roof: "flat", floors: 9, bayWidth: 4.4, facade: "we2525_stone", roofColor: "we2525Roof", coping: true },
  // Rooftop mechanical penthouse (lidar 62.0 m, light beige/cream roof).
  { u: [-605.0, -564.0], w: [-88.0, -76.5], y0: TWR_H, eave: 62.0, roof: "flat", roofColor: "we2525Roof", coping: true, facade: "we2525_plain" },
];

const slabs: Slab[] = [
  ...frontPiers(),
  // Terracotta crown coping strips framing the light beige/cream main tower roof.
  { u: [U0 - 0.15, U1 + 0.15], w: [W0 - 0.18, W0 + 0.45], y0: TWR_H - 0.45, h: 0.9, tone: "we2525Brick" },
  { u: [U0 - 0.15, U1 + 0.15], w: [W1 - 0.45, W1 + 0.18], y0: TWR_H - 0.45, h: 0.9, tone: "we2525Brick" },
  { u: [U0 - 0.18, U0 + 0.45], w: [W0 - 0.15, W1 + 0.15], y0: TWR_H - 0.45, h: 0.9, tone: "we2525Brick" },
  { u: [U1 - 0.45, U1 + 0.18], w: [W0 - 0.15, W1 + 0.15], y0: TWR_H - 0.45, h: 0.9, tone: "we2525Brick" },
  // Slatted covered SW entry canopy (~13 m x 5 m).
  { u: [-594.0, -581.0], w: [-103.5, -98.0], y0: 4.0, h: 0.45, tone: "we2525Charcoal" },
  // Two rooftop chiller/fan enclosures on NE half of the penthouse.
  { u: [-575.5, -571.5], w: [-84.5, -80.5], y0: 62.0, h: 1.9, tone: "bakerMetal" },
  { u: [-570.5, -566.5], w: [-84.5, -80.5], y0: 62.0, h: 1.9, tone: "bakerMetal" },
  // Teardrop landscaped turnaround island in front of West End Ave entry.
  { u: [-592.0, -583.0], w: [-110.5, -106.0], y0: 0, h: 0.45, tone: "mulch", cap: true },
  // Dark charcoal SE podium belt trim.
  { u: [U0 - 0.12, U1 + 0.12], w: [W1 - 0.1, W1 + 0.2], y0: 0, h: 4.8, tone: "we2525Charcoal" },
];

const signs: FittedSign[] = [
  { u: -608.0, w: -103.9, y0: 8.6, width: 6.2, height: 1.1, axis: "w", flip: true, text: "P.F. CHANG'S", bg: "#1f2125", fg: "#d93a32", fontScale: 0.68 },
];

const pavements: Pavement[] = [
  // Widened concrete sidewalk apron & SW outdoor patio along West End Ave.
  { points: [[U0 - 2.5, -108.5], [U1 + 2.5, -108.5], [U1 + 2.5, -97.5], [U0 - 2.5, -97.5]], tone: "paving" },
  { points: [[-633.0, -96.0], [-621.0, -96.0], [-621.0, -76.0], [-633.0, -76.0]], tone: "patio" },
];

export const WEST_END_2525: Massing = {
  grid: 58.7,
  baseH: 0,
  bayWidth: 4.4,
  closedEaves: true,
  volumes,
  slabs,
  signs,
  pavements,
  umbrellaY: 0,
  umbrellaTone: "teal",
  umbrellas: [
    { u: -626.0, w: -92.0 },
    { u: -626.0, w: -86.5 },
    { u: -626.0, w: -81.0 },
    { u: -629.5, w: -89.0 },
    { u: -629.5, w: -83.5 },
  ],
};
