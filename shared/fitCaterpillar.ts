import type { FittedSign, Massing, Pavement, Slab, Volume } from "./buildingSpecs";

// Caterpillar Financial Center (way/592153817) on the 58.8 deg lidar grid (+u ~ NE toward 21st Ave S, +w ~ SE toward West End Ave).
// Round 2 fixes from docs/fit-reports/caterpillar.md (initial score 42/100, rubric-only):
// - Narrowed SE center reflective blue glass bay to ~13 m (~27% of tower width), widened flanking
//   neutral off-white precast ribbon-window wings (matches ge-se.png and sv-s.png).
// - Added centered dark CATERPILLAR sign on the SE parapet crown.
// - Recolored tower roof to dark charcoal (catRoof), SW wing roof to light tan/buff (catWingRoof),
//   and podium terrace roof to medium-dark gray (catPodiumRoof).
// - Replaced boxy cream penthouse with chamfered/stepped dark-charcoal mechanical enclosure + HVAC well.
// - Added 10 m x 3.5 m SE entry canopy, buff/tan front plaza pavement, circular drive curb ring & island,
//   tiered NE light-stone fountain with curved seat walls & 2 white flagpoles.
// Heights kept from USGS lidar CHM: podium 14.7 m, tower 53.0 m, penthouse 58.0 m.

const POD_EAVE = 14.7;
const TWR_EAVE = 53.0;

const podiumPilasters = (): Slab[] => {
  const out: Slab[] = [];
  for (let u = 28.4; u <= 65.4; u += 4.6) {
    out.push({ u: [u - 0.36, u + 0.36], w: [-160.58, -159.9], y0: 0, h: POD_EAVE, tone: "catBrick" });
  }
  for (let w = -224.2; w <= -182.0; w += 5.2) {
    out.push({ u: [114.3, 114.95], w: [w - 0.36, w + 0.36], y0: 0, h: POD_EAVE, tone: "catBrick" });
  }
  return out;
};

const towerPiers = (): Slab[] => {
  const out: Slab[] = [];
  // Neutral off-white precast corner & glass-framing piers (narrowing SE center glass bay to ~13 m).
  const piers: [number, number, number, number][] = [
    [45.8, 48.2, -189.2, -186.8],
    [70.2, 72.4, -189.2, -186.8],
    [84.6, 86.8, -189.2, -186.8],
    [111.8, 114.5, -186.2, -183.8],
    [45.8, 48.2, -217.5, -215.2],
    [111.8, 114.5, -217.5, -215.2],
  ];
  for (const [u0, u1, w0, w1] of piers) {
    out.push({ u: [u0, u1], w: [w0, w1], y0: POD_EAVE, h: TWR_EAVE - POD_EAVE + 0.8, tone: "catWhite" });
  }
  return out;
};

const volumes: Volume[] = [
  // Front SE brick podium wing directly along West End Ave (light tan/buff membrane roof per ge-se.png).
  { u: [28.2, 65.6], w: [-181.5, -160.5], eave: POD_EAVE, roof: "flat", floors: 3, bayWidth: 4.6, roofColor: "catWingRoof", parapet: true, facade: "cat_podium" },
  // Brick podium block beneath the soaring tower (medium-dark gray terrace roof per ge-top.png).
  { u: [43.0, 114.5], w: [-224.8, -181.3], eave: POD_EAVE, roof: "flat", floors: 3, bayWidth: 5.2, roofColor: "catPodiumRoof", parapet: true, facade: "cat_podium" },
  // Side SW low brick wing connector.
  { u: [32.7, 43.2], w: [-192.8, -181.3], eave: POD_EAVE, roof: "flat", floors: 3, bayWidth: 4.6, roofColor: "catWingRoof", parapet: true, facade: "cat_podium" },
  // Soaring tower spine (north-west back bar, dark charcoal roof per ge-top.png).
  { u: [50.0, 108.0], w: [-224.7, -215.5], y0: POD_EAVE, eave: TWR_EAVE, roof: "flat", floors: 10, bayWidth: 4.6, roofColor: "catRoof", coping: true, facade: "cat_tower" },
  // West/SE-left tower wing (~24 m wide precast ribbon wing, matching ge-se.png & sv-s.png).
  { u: [46.1, 71.5], w: [-216.0, -187.5], y0: POD_EAVE, eave: TWR_EAVE, roof: "flat", floors: 10, bayWidth: 4.6, roofColor: "catRoof", coping: true, facade: "cat_tower" },
  // Narrow central reflective blue curtain-wall atrium (~13 m wide, ~27% of SE face per ge-se.png!).
  { u: [71.5, 85.5], w: [-216.0, -189.2], y0: POD_EAVE, eave: TWR_EAVE, roof: "flat", floors: 10, bayWidth: 4.2, roofColor: "catRoof", coping: true, facade: "cat_glass" },
  // East/SE-right tower wing (~18 m wide precast ribbon wing facing SE).
  { u: [85.5, 103.5], w: [-216.0, -187.5], y0: POD_EAVE, eave: TWR_EAVE, roof: "flat", floors: 10, bayWidth: 4.6, roofColor: "catRoof", coping: true, facade: "cat_tower" },
  // East/NE full-height reflective blue curtain-wall face wrapping toward 21st Ave S (sv-e.png).
  { u: [103.5, 113.8], w: [-216.5, -184.5], y0: POD_EAVE, eave: TWR_EAVE, roof: "flat", floors: 10, bayWidth: 4.2, roofColor: "catRoof", coping: true, facade: "cat_glass" },
  // Dark-charcoal stepped mechanical penthouse (~22 m x 11 m, lidar 58.0 m) with light coping.
  { u: [67.0, 89.0], w: [-212.0, -201.0], y0: TWR_EAVE, eave: 57.6, roof: "flat", roofColor: "catRoof", coping: true, facade: "stadium_charcoal_plain" },
  { u: [71.5, 85.0], w: [-209.5, -203.0], y0: 57.6, eave: 58.0, roof: "flat", roofColor: "catRoof", facade: "stadium_charcoal_plain" },
];

const slabs: Slab[] = [
  ...podiumPilasters(),
  ...towerPiers(),
  // Brick podium cornice lip along West End Ave & 21st Ave return.
  { u: [27.9, 66.0], w: [-181.7, -159.9], y0: POD_EAVE - 0.5, h: 0.75, tone: "catBrick" },
  { u: [42.8, 114.9], w: [-225.0, -181.1], y0: POD_EAVE - 0.5, h: 0.75, tone: "catBrick" },
  // Light limestone belt trim above podium ground floor.
  { u: [28.0, 65.8], w: [-160.62, -159.95], y0: 4.5, h: 0.34, tone: "stone" },
  // 10 m x 3.5 m light-gray SE main entry canopy facing circular drive (ge-se.png, sv-s.png).
  { u: [73.0, 83.0], w: [-181.5, -177.8], y0: 4.2, h: 0.42, tone: "catWhite" },
  // Dark parapet fascia cap around the NW/SE crown & stepped center crown accent.
  { u: [64.0, 93.0], w: [-189.2, -187.0], y0: TWR_EAVE - 0.1, h: 2.3, tone: "catWhite" },
  { u: [69.0, 88.0], w: [-189.2, -187.0], y0: TWR_EAVE + 2.2, h: 0.9, tone: "catWhite" },
  // Narrow central dark-glass curtain strip rising on the NW rear face.
  { u: [71.0, 86.0], w: [-224.85, -224.5], y0: POD_EAVE, h: TWR_EAVE - POD_EAVE, tone: "catBlueGlass" },
  // Tiered light-stone NE fountain plaza & curved-look seat walls (sv-e.png, ge-top.png).
  { u: [116.0, 125.0], w: [-215.0, -200.0], y0: 0, h: 0.95, tone: "stone" },
  { u: [116.8, 124.2], w: [-214.2, -200.8], y0: 0.3, h: 0.55, tone: "catBlueGlass" },
  // 2 white flagpoles flanking the NE plaza walk (sv-e.png).
  { u: [118.2, 118.5], w: [-194.2, -193.9], y0: 0, h: 13.0, tone: "white" },
  { u: [122.4, 122.7], w: [-194.2, -193.9], y0: 0, h: 13.0, tone: "white" },
  // Raised planted island inside the SE circular drive.
  { u: [75.2, 81.2], w: [-174.5, -168.5], y0: 0, h: 0.45, tone: "mulch", cap: true },
  // Rooftop light-gray HVAC unit beside the dark penthouse well.
  { u: [60.5, 65.5], w: [-209.5, -204.5], y0: TWR_EAVE, h: 2.0, tone: "bakerMetal" },
];

const signs: FittedSign[] = [
  // Centered dark CATERPILLAR sign on the SE crown parapet (ge-se.png, sv-s.png).
  { u: 78.5, w: -186.9, y0: TWR_EAVE + 0.15, width: 15.0, height: 2.1, axis: "w", flip: false, text: "CATERPILLAR", bg: "#dcddd9", fg: "#181a1d", fontScale: 0.72 },
];

const pavements: Pavement[] = [
  // Warm buff/tan paved SE front plaza wrapping around the circular drive and West End Ave sidewalk.
  { points: [[64.0, -182.0], [118.0, -182.0], [128.0, -218.0], [115.0, -218.0], [115.0, -158.0], [64.0, -158.0]], tone: "patio" },
  // Wide concrete sidewalk apron along the SW wing West End Ave front.
  { points: [[26.5, -161.0], [65.5, -161.0], [65.5, -156.5], [26.5, -156.5]], tone: "paving" },
];

export const CATERPILLAR: Massing = {
  grid: 58.8,
  baseH: 0,
  bayWidth: 4.6,
  closedEaves: true,
  volumes,
  slabs,
  signs,
  pavements,
};
