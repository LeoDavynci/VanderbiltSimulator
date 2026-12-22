import type { Massing, Pavement, Slab, Volume } from "./buildingSpecs";

// Baker Building (way/544413699) on the 59 deg lidar grid (+u ~ NE, +w ~ SE).
// Round 2 fixes from docs/fit-reports/baker-building.md (initial score 42/100, rubric-only):
// - NE and SW sides now carry full-width vertical fin + square window grids (no blank shear slabs).
// - Lower 5 floors (4.5-18.5 m) render solid off-white fluted precast panels (baker_lower).
// - Flat roof deck switched to rusty-brown tar/gravel membrane (bakerRoof) with off-white coping.
// - Penthouse shrunk to ~25% of roof (compact stepped L-shape on SE-center keeping lidar 48.9 / 52.5 m)
//   with exposed silver HVAC chillers and ducts on the flat roof.
// - Added SE storefront awning, SW entry canopy, concrete perimeter apron, and low planter beds.
// Heights kept from USGS lidar CHM: main roof 44.1 m, penthouse 48.9 m, core 52.5 m.

const U0 = 266.55;
const U1 = 302.98;
const W0 = -74.50;
const W1 = -26.00;
const BAYS_U = 10; // 10 bays across 36.43 m (~3.64 m) matching sv-se.png
const BAY_U = (U1 - U0) / BAYS_U;
const BAYS_W = 13; // 13 bays across 48.5 m (~3.73 m) matching ge-ne.png & ge-sw.png
const BAY_W = (W1 - W0) / BAYS_W;

const finSlabs = (): Slab[] => {
  const out: Slab[] = [];
  // Full-height vertical white precast fins on SE front (+w) and NW back (-w).
  for (let i = 0; i <= BAYS_U; i++) {
    const u = U0 + i * BAY_U;
    const hw = i === 0 || i === BAYS_U ? 0.36 : 0.22;
    out.push({ u: [u - hw, u + hw], w: [W1 - 0.1, W1 + 0.78], y0: 4.5, h: 34.0, tone: "bakerWhite" });
    out.push({ u: [u - hw, u + hw], w: [W0 - 0.78, W0 + 0.1], y0: 4.5, h: 34.0, tone: "bakerWhite" });
  }
  // Full-width vertical white precast fins on NE (+u) and SW (-u) sides (fixes round 1 blank center wall).
  for (let i = 0; i <= BAYS_W; i++) {
    const w = W0 + i * BAY_W;
    const hw = i === 0 || i === BAYS_W ? 0.36 : 0.22;
    out.push({ u: [U1 - 0.1, U1 + 0.68], w: [w - hw, w + hw], y0: 4.5, h: 34.0, tone: "bakerWhite" });
    out.push({ u: [U0 - 0.68, U0 + 0.1], w: [w - hw, w + hw], y0: 4.5, h: 34.0, tone: "bakerWhite" });
  }
  return out;
};

const volumes: Volume[] = [
  // Ground storey: dark glazed storefront lobby and recessed parking entry (right bay on SE front).
  { u: [U0, U1], w: [W0, W1], y0: 0, eave: 4.5, roof: "flat", floors: 1, bayWidth: BAY_U, facade: "baker_ground" },
  // Lower tower (floors 2-5): solid off-white fluted precast panels between vertical fins.
  { u: [U0, U1], w: [W0, W1], y0: 4.5, eave: 18.5, roof: "flat", floors: 4, bayWidth: BAY_U, facade: "baker_lower" },
  // Upper tower (floors 6-11): crisp white precast spandrels with dark square windows on all 4 sides.
  { u: [U0, U1], w: [W0, W1], y0: 18.5, eave: 38.5, roof: "flat", floors: 6, bayWidth: BAY_U, facade: "baker_tower" },
  // Crisp white concrete frieze under the glazed top ribbon floor.
  { u: [U0, U1], w: [W0, W1], y0: 38.5, eave: 40.0, roof: "flat", facade: "baker_plain" },
  // Top floor (12): continuous blue-grey glazed ribbon band with slim mullions.
  { u: [U0, U1], w: [W0, W1], y0: 40.0, eave: 43.2, roof: "flat", floors: 1, bayWidth: BAY_U, facade: "baker_top" },
  // Solid white precast parapet framing rusty-brown tar/gravel roof membrane (ge-top.png, ge-ne.png).
  { u: [U0, U1], w: [W0, W1], y0: 43.2, eave: 44.1, roof: "flat", roofColor: "bakerRoof", coping: true, facade: "baker_plain" },
  // Compact stepped L-shape penthouse (~22% of roof, SE-center), keeping lidar peaks 48.9 / 52.5 m.
  { u: [276.0, 290.5], w: [-39.0, -27.5], y0: 44.1, eave: 48.9, roof: "flat", roofColor: "bakerRoof", coping: true, facade: "baker_plain" },
  { u: [276.5, 283.0], w: [-44.5, -39.0], y0: 44.1, eave: 52.5, roof: "flat", roofColor: "bakerRoof", coping: true, facade: "baker_plain" },
];

const slabs: Slab[] = [
  ...finSlabs(),
  // 25 m x 1.8 m dark storefront awning across SE lobby entrance (sv-se.png).
  { u: [U0 + 1.0, U0 + 26.0], w: [W1 - 0.1, W1 + 1.8], y0: 3.45, h: 0.42, tone: "bakerDark" },
  // Dark parking garage drive-in recess on SE right corner (sv-se.png).
  { u: [U1 - 6.8, U1 - 0.6], w: [W1 - 0.08, W1 + 0.14], y0: 0, h: 3.45, tone: "bakerDark" },
  // 7 m x 2.5 m SW entry canopy along 21st Ave S side.
  { u: [U0 - 2.5, U0 + 0.1], w: [-48.0, -41.0], y0: 3.3, h: 0.35, tone: "bakerDark" },
  // Crisp white coping strips around the top perimeter (leaving the rusty-brown tar roof exposed).
  { u: [U0 - 0.22, U1 + 0.22], w: [W0 - 0.22, W0 + 0.35], y0: 43.8, h: 0.48, tone: "bakerWhite" },
  { u: [U0 - 0.22, U1 + 0.22], w: [W1 - 0.35, W1 + 0.22], y0: 43.8, h: 0.48, tone: "bakerWhite" },
  { u: [U0 - 0.22, U0 + 0.35], w: [W0 - 0.22, W1 + 0.22], y0: 43.8, h: 0.48, tone: "bakerWhite" },
  { u: [U1 - 0.35, U1 + 0.22], w: [W0 - 0.22, W1 + 0.22], y0: 43.8, h: 0.48, tone: "bakerWhite" },
  // Crisp white sill band under the glazed top ribbon floor (outside wall face only).
  { u: [U0 - 0.18, U1 + 0.18], w: [W0 - 0.18, W0 + 0.12], y0: 39.8, h: 0.28, tone: "bakerWhite" },
  { u: [U0 - 0.18, U1 + 0.18], w: [W1 - 0.12, W1 + 0.18], y0: 39.8, h: 0.28, tone: "bakerWhite" },
  { u: [U0 - 0.18, U0 + 0.12], w: [W0 - 0.18, W1 + 0.18], y0: 39.8, h: 0.28, tone: "bakerWhite" },
  { u: [U1 - 0.12, U1 + 0.18], w: [W0 - 0.18, W1 + 0.18], y0: 39.8, h: 0.28, tone: "bakerWhite" },
  // Dark louver vent slots on the compact white penthouse front (sv-se.png).
  ...[278.0, 282.5, 286.8].map((u): Slab => ({
    u: [u, u + 2.8], w: [-27.58, -27.38], y0: 46.2, h: 0.85, tone: "bakerDark",
  })),
  // Exposed silver rooftop HVAC chillers & ductwork (ge-top.png, ge-ne.png).
  { u: [272.0, 276.0], w: [-52.0, -47.0], y0: 44.1, h: 1.8, tone: "bakerMetal" },
  { u: [284.5, 289.5], w: [-50.5, -46.0], y0: 44.1, h: 1.6, tone: "bakerMetal" },
  { u: [278.0, 284.0], w: [-59.0, -54.0], y0: 44.1, h: 1.4, tone: "bakerMetal" },
  // Low concrete planter beds along the SE & SW sidewalk edge.
  { u: [U0 + 1.5, U0 + 10.5], w: [W1 + 0.5, W1 + 2.0], y0: 0, h: 0.42, tone: "mulch", cap: true },
  { u: [U0 - 1.8, U0 - 0.3], w: [-64.0, -50.0], y0: 0, h: 0.42, tone: "mulch", cap: true },
];

const pavements: Pavement[] = [
  // Concrete perimeter sidewalk apron around SE, SW, and NW sides.
  { points: [[U0 - 3.2, W0 - 3.0], [U1 + 0.5, W0 - 3.0], [U1 + 0.5, W1 + 3.4], [U0 - 3.2, W1 + 3.4]], tone: "paving" },
];

export const BAKER_BUILDING: Massing = {
  grid: 59,
  baseH: 0,
  bayWidth: BAY_U,
  closedEaves: true,
  volumes,
  slabs,
  pavements,
};
