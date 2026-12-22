import type { Fence, Massing, Pavement, Slab, Volume } from "./buildingSpecs";

// The Adelicia (relation/9110352) on the 6.7 deg lidar grid
// (+u ~ N, +w ~ E, -u ~ S toward Grand Ave, -w ~ W toward 20th Ave S).
// Round 2 fixes from docs/fit-reports/adelicia.md (initial score 56/100, rubric-only):
// - Added missing 4-storey north parking podium wing (u: [119.5, 125.5], w: [462.0, 526.9]) with
//   open/screened garage bays, east podium garage grid on north half, and SE roll-up garage door.
// - Rebuilt Grand Ave podium rhythm: 3-bay warmer tan connector (w: 452-463), 5 tall glass bays raised
//   to y0: 5.5..19.5 m, lowered solid piers flush to 21.5 m, and moved 24.3 m LiDAR hits onto 3 open
//   rooftop pergola frames along the pool terrace.
// - Populated terrace site parts: 1.1 m perimeter glass/metal guardrail, expanded raised planters,
//   sun loungers, central glazed clubhouse overhang, SW rotunda iron fence & hedge, and street curbs.
// - Articulated main glass tower: 18 floors, vertical stone pilasters every ~15 m, top stone band,
//   and smooth curved west bow parapet ring.
// - Refined SW rotunda: recessed ground storefront, curved awning, cornice band, warmer tan-ochre tone,
//   and fixed Grand Ave awnings with diagonal tie rods to stop floating appearance.
// Heights preserved from USGS lidar CHM: rotunda canopy 26.1 m, podium 21.5 m, pergolas 24.3 m, tower 65.2 m.

const POD_H = 21.5;
const TWR_H = 65.2;

const circleRing = (cu: number, cw: number, r: number, segs: number): [number, number][] => {
  const pts: [number, number][] = [];
  for (let i = 0; i < segs; i++) {
    const a = (2 * Math.PI * i) / segs;
    pts.push([+(cu + Math.cos(a) * r).toFixed(2), +(cw + Math.sin(a) * r).toFixed(2)]);
  }
  return pts;
};

// Curved west nose of the main tower traced directly from the OSM relation footprint.
const towerOutline: [number, number][] = [
  [90.1, 526.8],
  [119.7, 526.8],
  [119.7, 459.8],
  [116.9, 459.8],
  [116.6, 457.3],
  [115.4, 453.5],
  [113.4, 449.6],
  [110.8, 446.4],
  [107.6, 443.5],
  [104.0, 441.2],
  [100.1, 439.6],
  [95.9, 438.8],
  [90.1, 438.8],
];

// Rotunda drum at SW corner (20th Ave S & Grand Ave) and flared circular disc canopy.
const rotundaDrum = circleRing(79.1, 445.6, 6.5, 20);
const rotundaAwning = circleRing(79.1, 445.6, 7.6, 20);
const rotundaCanopy = circleRing(79.1, 445.6, 7.3, 20);

const rotundaColumns = (): Slab[] => {
  const out: Slab[] = [];
  for (let i = 0; i < 8; i++) {
    const a = (2 * Math.PI * i) / 8;
    const cu = 79.1 + Math.cos(a) * 5.6;
    const cw = 445.6 + Math.sin(a) * 5.6;
    out.push({ u: [cu - 0.35, cu + 0.35], w: [cw - 0.35, cw + 0.35], y0: 21.8, h: 3.7, tone: "adeliciaStone" });
  }
  return out;
};

// Curved stone parapet segments tracing the west bow of the main tower.
const westBowParapet = (): Slab[] => {
  const bow: [number, number][] = [
    [116.9, 459.8], [116.6, 457.3], [115.4, 453.5], [113.4, 449.6],
    [110.8, 446.4], [107.6, 443.5], [104.0, 441.2], [100.1, 439.6],
    [95.9, 438.8], [90.1, 438.8],
  ];
  const out: Slab[] = [];
  for (let i = 0; i < bow.length - 1; i++) {
    const [u0, w0] = bow[i]!;
    const [u1, w1] = bow[i + 1]!;
    const len = Math.hypot(u1 - u0, w1 - w0);
    const turn = (Math.atan2(w1 - w0, u1 - u0) * 180) / Math.PI;
    const cu = (u0 + u1) / 2, cw = (w0 + w1) / 2;
    out.push({ u: [cu - len / 2 - 0.3, cu + len / 2 + 0.3], w: [cw - 0.7, cw + 0.7], y0: TWR_H - 0.5, h: 1.4, turn, tone: "adeliciaStone" });
  }
  return out;
};

// Open rooftop pergola frames along the pool deck (explaining the 24.3 m LiDAR hits).
const pergola = (w0: number, w1: number): Slab[] => [
  { u: [74.0, 77.5], w: [w0, w1], y0: POD_H + 2.5, h: 0.3, tone: "adeliciaBronze" },
  { u: [74.1, 74.4], w: [w0 + 0.1, w0 + 0.4], y0: POD_H, h: 2.5, tone: "adeliciaBronze" },
  { u: [77.1, 77.4], w: [w0 + 0.1, w0 + 0.4], y0: POD_H, h: 2.5, tone: "adeliciaBronze" },
  { u: [74.1, 74.4], w: [w1 - 0.4, w1 - 0.1], y0: POD_H, h: 2.5, tone: "adeliciaBronze" },
  { u: [77.1, 77.4], w: [w1 - 0.4, w1 - 0.1], y0: POD_H, h: 2.5, tone: "adeliciaBronze" },
];

const garageBays = (): Slab[] => {
  const out: Slab[] = [];
  // North garage wing open/screened deck openings (4 tiers x 7 bays).
  for (let fl = 0; fl < 4; fl++) {
    const y0 = 1.4 + fl * 4.8;
    for (let i = 0; i < 7; i++) {
      const w0 = 465.0 + i * 8.4;
      out.push({ u: [125.4, 125.7], w: [w0, w0 + 6.4], y0, h: 3.1, tone: "adeliciaBronze" });
    }
  }
  // East garage return openings on north half (u: 92..123, 4 tiers).
  for (let fl = 0; fl < 4; fl++) {
    const y0 = 1.4 + fl * 4.8;
    for (let i = 0; i < 3; i++) {
      const u0 = 93.0 + i * 10.2;
      out.push({ u: [u0, u0 + 7.8], w: [526.7, 527.1], y0, h: 3.1, tone: "adeliciaBronze" });
    }
  }
  return out;
};

const volumes: Volume[] = [
  // Main soaring seafoam curtain-glass residential tower (curved west bow, 18 floors, lidar 65.2 m).
  { u: [90.1, 119.7], w: [438.8, 526.8], outline: towerOutline, y0: 0, eave: TWR_H, roof: "flat", floors: 18, bayWidth: 4.1, facade: "adelicia_glass", roofColor: "adeliciaRoof" },

  // 4-storey warm tan/taupe precast limestone podium facing Grand Ave (lidar 21.3-21.7 m).
  { u: [72.5, 90.2], w: [452.0, 526.8], y0: 0, eave: POD_H, roof: "flat", floors: 4, bayWidth: 4.5, facade: "adelicia_podium", roofColor: "adeliciaRoof", coping: true },
  // 4-storey north parking podium wing behind main tower.
  { u: [119.5, 125.5], w: [462.0, 526.9], y0: 0, eave: POD_H, roof: "flat", floors: 4, bayWidth: 4.5, facade: "adelicia_plain", roofColor: "adeliciaRoof", coping: true },
  // Solid east end podium return (south half blank precast; north half has garage bay grid).
  { u: [72.5, 90.2], w: [524.0, 526.9], y0: 0, eave: POD_H, roof: "flat", facade: "adelicia_plain", roofColor: "adeliciaRoof" },

  // 5 tall recessed seafoam glass storefront bays along the Grand Ave podium face (-u), raised to y0: 5.5..19.5 m.
  { u: [72.2, 73.1], w: [466.5, 474.5], y0: 5.5, eave: 19.5, roof: "flat", floors: 3, bayWidth: 3.8, facade: "adelicia_glass", roofColor: "adeliciaRoof" },
  { u: [72.2, 73.1], w: [478.5, 486.5], y0: 5.5, eave: 19.5, roof: "flat", floors: 3, bayWidth: 3.8, facade: "adelicia_glass", roofColor: "adeliciaRoof" },
  { u: [72.2, 73.1], w: [490.5, 498.5], y0: 5.5, eave: 19.5, roof: "flat", floors: 3, bayWidth: 3.8, facade: "adelicia_glass", roofColor: "adeliciaRoof" },
  { u: [72.2, 73.1], w: [502.5, 510.5], y0: 5.5, eave: 19.5, roof: "flat", floors: 3, bayWidth: 3.8, facade: "adelicia_glass", roofColor: "adeliciaRoof" },
  { u: [72.2, 73.1], w: [514.5, 522.5], y0: 5.5, eave: 19.5, roof: "flat", floors: 3, bayWidth: 3.8, facade: "adelicia_glass", roofColor: "adeliciaRoof" },

  // SW corner curved cylindrical drum rotunda (warmer tan-ochre podium, lidar canopy top 26.1 m).
  { u: [72.6, 85.6], w: [439.1, 452.1], outline: rotundaDrum, y0: 0, eave: 22.0, roof: "flat", floors: 4, bayWidth: 3.6, facade: "adelicia_podium", roofColor: "adeliciaRoof" },
  // Curved rotunda ground-level canopy awning.
  { u: [71.5, 86.7], w: [438.0, 453.2], outline: rotundaAwning, y0: 4.3, eave: 4.6, roof: "flat", facade: "adelicia_plain", roofColor: "adeliciaRoof" },
  // Flared flat circular disc canopy crowning the drum rotunda.
  { u: [71.8, 86.4], w: [438.3, 452.9], outline: rotundaCanopy, y0: 25.4, eave: 26.1, roof: "flat", facade: "adelicia_plain", roofColor: "adeliciaRoof" },

  // Central glazed clubhouse overhang projecting from the tower onto the pool deck.
  { u: [87.5, 90.2], w: [484.0, 496.0], y0: POD_H, eave: POD_H + 4.0, roof: "flat", floors: 1, bayWidth: 4.0, facade: "adelicia_glass", roofColor: "adeliciaRoof", coping: true },

  // Central rooftop elevator core penthouse on the main tower.
  { u: [98.0, 108.0], w: [478.0, 491.0], y0: TWR_H, eave: 68.4, roof: "flat", facade: "adelicia_plain", roofColor: "adeliciaRoof", coping: true },
];

const slabs: Slab[] = [
  ...rotundaColumns(),
  ...westBowParapet(),
  ...garageBays(),
  ...pergola(470.0, 476.0),
  ...pergola(491.0, 497.0),
  ...pergola(513.0, 518.0),

  // Thick warm limestone/taupe picture-frame parapet & edge piers on the main glass tower.
  { u: [89.8, 91.6], w: [438.5, 527.1], y0: TWR_H - 0.5, h: 1.4, tone: "adeliciaStone" },
  { u: [118.2, 120.0], w: [459.5, 527.1], y0: TWR_H - 0.5, h: 1.4, tone: "adeliciaStone" },
  { u: [89.8, 120.0], w: [525.3, 527.2], y0: TWR_H - 0.5, h: 1.4, tone: "adeliciaStone" },
  // Top horizontal stone cornice band on south & north tower faces.
  { u: [89.7, 90.4], w: [438.8, 526.8], y0: 61.5, h: 0.9, tone: "adeliciaStone" },
  { u: [119.3, 120.0], w: [459.8, 526.8], y0: 61.5, h: 0.9, tone: "adeliciaStone" },
  // Vertical stone pilasters every ~15 m breaking up the south and north glass walls.
  ...[454.0, 470.0, 486.0, 502.0, 518.0].flatMap((w): Slab[] => [
    { u: [89.7, 90.5], w: [w - 0.7, w + 0.7], y0: POD_H - 0.5, h: TWR_H - POD_H + 0.9, tone: "adeliciaStone" },
    ...(w > 460 ? [{ u: [119.2, 120.0] as [number, number], w: [w - 0.7, w + 0.7] as [number, number], y0: POD_H - 0.5, h: TWR_H - POD_H + 0.9, tone: "adeliciaStone" as const }] : []),
  ]),
  // Full-height precast corner piers flanking the glass curtain wall.
  { u: [89.8, 92.2], w: [524.8, 527.2], y0: POD_H - 0.5, h: TWR_H - POD_H + 1.0, tone: "adeliciaStone" },
  { u: [117.6, 120.0], w: [524.8, 527.2], y0: 0, h: TWR_H + 0.8, tone: "adeliciaStone" },
  { u: [89.8, 92.2], w: [438.4, 441.2], y0: POD_H - 0.5, h: TWR_H - POD_H + 1.0, tone: "adeliciaStone" },

  // SE roll-up garage entrance door.
  { u: [72.2, 72.7], w: [515.0, 522.0], y0: 0, h: 3.8, tone: "adeliciaBronze" },

  // Flush Grand Ave podium stone belt band & cornice.
  { u: [72.2, 72.9], w: [452.0, 526.8], y0: 4.8, h: 0.7, tone: "adeliciaTan" },
  { u: [72.3, 73.1], w: [452.0, 527.0], y0: POD_H - 0.2, h: 1.1, tone: "adeliciaStone" },

  // Ground-floor bronze entrance awnings anchored close to doorways with angled tie rods.
  ...[467.0, 480.0, 492.0, 504.0].flatMap((w): Slab[] => [
    { u: [70.8, 72.6], w: [w, w + 5.6], y0: 3.6, h: 0.24, tone: "adeliciaBronze" },
    { u: [71.1, 72.6], w: [w + 0.4, w + 0.48], y0: 4.15, h: 0.08, tone: "adeliciaBronze" },
    { u: [71.1, 72.6], w: [w + 5.12, w + 5.2], y0: 4.15, h: 0.08, tone: "adeliciaBronze" },
  ]),

  // Warm stone terrace deck pavers + turquoise rectangular swimming pool.
  { u: [73.0, 90.0], w: [452.2, 526.6], y0: POD_H - 0.08, h: 0.14, tone: "adeliciaDeck" },
  { u: [79.0, 84.5], w: [478.0, 504.5], y0: POD_H, h: 0.22, tone: "villagePool" },
  // Expanded west and east raised planters with stone curbs and shrubs.
  { u: [76.5, 81.2], w: [452.5, 470.5], y0: POD_H, h: 0.7, tone: "adeliciaTan" },
  { u: [77.1, 80.6], w: [453.2, 469.8], y0: POD_H + 0.7, h: 0.5, tone: "ivy" },
  { u: [76.5, 81.2], w: [507.0, 524.5], y0: POD_H, h: 0.7, tone: "adeliciaTan" },
  { u: [77.1, 80.6], w: [507.7, 523.8], y0: POD_H + 0.7, h: 0.5, tone: "ivy" },
  // Poolside sun loungers lined along the south and north deck edges.
  ...[479.0, 483.0, 487.0, 491.0, 495.0, 499.0, 503.0].flatMap((w): Slab[] => [
    { u: [77.0, 78.4], w: [w, w + 0.8], y0: POD_H + 0.06, h: 0.35, tone: "homewoodCream" },
    { u: [85.2, 86.6], w: [w, w + 0.8], y0: POD_H + 0.06, h: 0.35, tone: "homewoodCream" },
  ]),

  // Darker penthouse cap & 5 organized multi-unit rooftop HVAC condenser banks.
  { u: [98.0, 108.0], w: [478.0, 491.0], y0: 68.3, h: 0.35, tone: "adeliciaRoofDark" },
  { u: [97.5, 113.5], w: [450.0, 461.0], y0: TWR_H, h: 1.4, tone: "adeliciaRoofDark" },
  { u: [97.5, 113.5], w: [464.0, 474.5], y0: TWR_H, h: 1.4, tone: "adeliciaRoofDark" },
  { u: [97.5, 113.5], w: [494.0, 504.0], y0: TWR_H, h: 1.4, tone: "adeliciaRoofDark" },
  { u: [97.5, 113.5], w: [507.0, 514.5], y0: TWR_H, h: 1.3, tone: "adeliciaRoofDark" },
  { u: [97.5, 113.5], w: [517.0, 522.5], y0: TWR_H, h: 1.2, tone: "adeliciaRoofDark" },

  // SW corner rotunda perimeter hedge ring arc.
  { u: [70.9, 71.7], w: [442.0, 449.2], y0: 0, h: 0.8, tone: "ivy" },
  { u: [75.5, 82.5], w: [437.4, 438.2], y0: 0, h: 0.8, tone: "ivy" },
];

const fences: Fence[] = [
  // 1.1 m glass/metal perimeter guardrail on all 4 podium terrace edges.
  { points: [[73.1, 452.2], [73.1, 526.6], [89.8, 526.6], [89.8, 452.2], [73.1, 452.2]], y: POD_H + 0.06, height: 1.1, pitch: 0.45, tone: "adeliciaBronze" },
  // SW rotunda iron street fence arc.
  { points: circleRing(79.1, 445.6, 8.6, 16).filter(([u, w]) => u < 82 && w < 450), height: 1.0, pitch: 0.18, tone: "adeliciaBronze" },
];

const pavements: Pavement[] = [
  // Sidewalk aprons along Grand Ave (-u) and 20th Ave S (-w).
  { points: [[66.5, 437.5], [73.0, 437.5], [73.0, 527.5], [66.5, 527.5]], tone: "paving" },
  { points: [[66.5, 433.5], [119.5, 433.5], [119.5, 439.5], [66.5, 439.5]], tone: "paving" },
];

export const ADELICIA: Massing = {
  grid: 6.7,
  baseH: 0,
  bayWidth: 4.3,
  closedEaves: true,
  volumes,
  slabs,
  fences,
  pavements,
};
