import type { FittedBeam, Massing, Slab, SlabTone, Tube, Volume } from "./buildingSpecs";
import { PLANT_GRID, plantFence, plantGates, bar, box, boards, plainWindow, rim, skin, steelStair, truss, unit } from "./plantKit";

// Power House (way/544662573), the university's boiler plant on the alley south of Sarratt. Photos: data/reference/power-house
// (Google Earth October 2025, Street View January 2025 and March 2026). Eave heights are lidar, openings are measured from Street View.

const BRICK = "brick_law_plain", TAN = "metal_plant_tan", DARK = "metal_plant_dark", SHUTTER = "shutter_plant";
const STEEL: SlabTone = "sportsplexBlue"; // blue grey painted steel of the cooling tower
const RUST: SlabTone = "zerfossRust";
const { east } = plantGates;
const ALLEY = 172.9; // north wall line of the brick block

type Span = [number, number];
const flat = (u: Span, w: Span, eave: number, extra: Partial<Volume> = {}): Volume =>
  ({ u, w, eave, roof: "flat", facade: BRICK, bands: [], roofColor: "adeliciaRoof", ...extra });

const BOILER = { u: [-234.7, -215.4] as Span, w: [172, 195.2] as Span, top: 19.6 };
const TALL = { u: [-215.4, -192.4] as Span, w: [184.3, 192.7] as Span, top: 22.1 };
const SOUTH = { u: [-215.3, -192.9] as Span, w: [192.7, 203.8] as Span, top: 13 }; // eave estimated between the lidar 12.1 and 13.6 beside it
const DECK = { u: [-214.6, -198.3] as Span, w: [203.8, 223.6] as Span, roof: 8.3, top: 12.1 };
const EAST = { u: [-198.3, -186.1] as Span, w: [211, 223.6] as Span };
const GREY = { u: [-182.5, -177.4] as Span, w: [195, 200.9] as Span, low: 6.2, top: 14.6 };
const TOWER = { u: [-226, -219.4] as Span, w: [204.8, 223] as Span, low: 10.5, top: 18.6 }; // four cell cooling tower
const APRON = { u: [-229.6, -216] as Span, w: [203.6, 224] as Span }; // raised deck around it

const volumes: Volume[] = [
  // West boiler house: ribbed tan cladding over a 4 m brick base.
  flat(BOILER.u, BOILER.w, 4.2),
  flat(BOILER.u, BOILER.w, BOILER.top, { y0: 4.2, facade: TAN, roofColor: "aertsonRoof" }),
  flat([-215.4, -193.1], [ALLEY, 184.3], 16),
  flat([-193.1, -183.9], [178.8, 192.4], 16.2),
  flat(TALL.u, TALL.w, TALL.top, { roofColor: "gravel" }),
  flat(SOUTH.u, SOUTH.w, SOUTH.top, { roofColor: "recWhite" }),
  flat([-211.5, -196.5], [194.6, 198.4], SOUTH.top + 1.7, { y0: SOUTH.top, solidWall: "stadiumWhite", roofColor: "aertsonRoof" }),
  flat([-234.5, -224.7], [195.2, 198.4], 5.8, { solidWall: "stadiumTan", roofColor: "wesleyCream" }), // lean-to under the pipes
  flat(DECK.u, DECK.w, DECK.roof),
  flat([-198.3, -192.4], [203.8, 211], 10.8, { roofColor: "gravel" }),
  flat(EAST.u, EAST.w, 5.2),
  flat(EAST.u, EAST.w, 10.3, { y0: 5.2, facade: DARK, roofColor: "plantMaroon", slopeW: 0.5, smoothRoof: false }),
  flat(GREY.u, GREY.w, GREY.top, { y0: GREY.low, facade: DARK, roofColor: "wesleyCream" }),
  flat(TOWER.u, TOWER.w, TOWER.top, { y0: TOWER.low, facade: "louvre_plant", roofColor: "adeliciaRoof" }),
];

// Alley front, east to west: wide shutter, man door under the infilled opening, louvre, second shutter, then the tan block.
const alley: Slab[] = [
  skin([-200.8, -194.4], [ALLEY - 0.08, ALLEY], -0.3, 5.6, SHUTTER),
  box([-201, -194.2], [ALLEY - 0.5, ALLEY], 5.6, 6.5, "deck"),
  box([-201.1, -200.8], [ALLEY - 0.25, ALLEY], -0.3, 5.6, "recSlot"),
  box([-194.4, -194.1], [ALLEY - 0.25, ALLEY], -0.3, 5.6, "recSlot"),
  skin([-207.5, -201.9], [ALLEY - 0.06, ALLEY], 4.6, 15.6, "stone_law_base"), // concrete block infill
  box([-207.8, -207.5], [ALLEY - 0.2, ALLEY], 4.4, 15.8, "calhounRust"),
  box([-201.9, -201.6], [ALLEY - 0.2, ALLEY], 4.4, 15.8, "calhounRust"),
  box([-207.5, -201.9], [ALLEY - 0.14, ALLEY], 7.6, 7.85, "calhounRust"),
  box([-205.5, -202.9], [ALLEY - 1.3, ALLEY], -0.3, 0.62, "rowConcrete"), // door stoop
  box([-204.9, -203.5], [ALLEY - 0.16, ALLEY], 3.1, 3.55, "blairGlass"), // transom and hooded door light
  box([-204.5, -203.9], [ALLEY - 0.42, ALLEY], 3.62, 3.78, "recIron"),
  box([-204.43, -203.97], [ALLEY - 0.39, ALLEY - 0.1], 3.54, 3.62, "recWhite"),
  ...[-207.9, -201.55].map((u) => box([u - 0.08, u + 0.08], [ALLEY - 0.23, ALLEY], 4.3, 15.84, "recIron")),
  skin([-209.5, -207.7], [ALLEY - 0.08, ALLEY], 0.5, 6.3, SHUTTER),
  skin([-214.2, -209.7], [ALLEY - 0.08, ALLEY], 0, 5.6, SHUTTER),
  box([-214.4, -207.6], [ALLEY - 0.2, ALLEY], 5.6, 6.4, "deck"),
  skin([-233.4, -231.4], [BOILER.w[0] - 0.06, BOILER.w[0]], 4.4, 7, SHUTTER),
  box([-234.7, -215.4], [BOILER.w[0] - 0.08, BOILER.w[0]], -0.3, 0.45, "rowConcrete"),
  box([-215.4, -193.1], [ALLEY - 0.06, ALLEY], 15.75, 16.05, "olinConcrete"),
];

const westFace: Slab[] = [
  box([-234.95, -234.7], [182.4, 182.75], 0.2, 19.6, "recIron"), // downpipe between the two halves of the cladding
  skin([-234.78, -234.7], [190.3, 193.2], -0.3, 3.2, SHUTTER),
  box([-234.76, -234.7], [186.4, 187.6], -0.2, 2.4, "recIron"),
  box([-234.76, -234.7], [172, 195.2], 4.1, 4.25, "recSlot"),
  // White weathering on the south corner of the cladding.
  box([-234.74, -234.7], [190.2, 195.2], 4.25, 11.6, "stadiumWhite"), box([-234.74, -234.7], [193.7, 195.2], 11.6, 19.5, "stadiumWhite"),
];

const drums = [176.7, 183.7, 190.3];
const roofs: Slab[] = [
  ...rim(BOILER.u, BOILER.w, BOILER.top, "oldCentralRidge", 0.18, 0.2),
  ...rim(TALL.u, TALL.w, TALL.top, "stadiumWhite", 0.35, 0.4),
  ...rim(SOUTH.u, SOUTH.w, SOUTH.top, "recWhite", 0.45, 0.35),
  ...rim([-198.3, -192.4], [203.8, 211], 10.8, "recWhite", 0.3, 0.3),
  ...rim([-215.4, -193.1], [ALLEY, 184.3], 16, "recUnit", 0.25, 0.25),
  ...rim([-193.1, -183.9], [178.8, 192.4], 16.2, "recUnit", 0.25, 0.25),
  ...[-213.4, -206.8].map((u) => box([u - 1, u + 1], [176.8, 179.5], 16, 16.6, "recUnit")),
  box([-233.6, -231.6], [drums[0]!, drums[2]!], 20.5, 22.4, "olinConcrete"), // duct joining the three drums
  ...unit(-217.5, 175.8, BOILER.top, 1.9, 4.2, 1.6),
  box([-211.5, -196.5], [198.4, 198.46], SOUTH.top + 0.5, SOUTH.top + 1.4, "libraryDarkGlass"), // monitor glazing
  box([-214.4, -212], [195.3, 197.4], SOUTH.top, SOUTH.top + 0.35, "garlandCurtain"),
];

// Set the supports inboard of the deck edge so the diagonal drive clears the southwest corner.
const westPosts = -228.1;
const coolingTower: Slab[] = [
  box(APRON.u, APRON.w, 10.1, 10.5, STEEL),
  ...[westPosts, -222.8, -216.3].flatMap((u) => [203.9, 213.8, 223.7].filter((w) => u !== -222.8 || w !== 213.8)
    .map((w) => box([u - 0.22, u + 0.22], [w - 0.22, w + 0.22], 0, 10.1, STEEL))),
  ...[TOWER.low, 13.1, 15.8, TOWER.top - 0.2].flatMap((y) =>
    rim([TOWER.u[0] - 0.12, TOWER.u[1] + 0.12], [TOWER.w[0] - 0.12, TOWER.w[1] + 0.12], y, "sportsplexBlue", 0.22, 0.14)),
  ...[TOWER.u[0], TOWER.u[1]].map((u) => box([u - 0.1, u + 0.1], [213.6, 214.2], TOWER.low, TOWER.top, "recSlot")),
];

const bridge = { w: [198.7, 200.1] as Span, low: 8.8, top: 10.35 }; // pipe bridge to the plant across the yard
const bents = [-247, -235.8];
const bridgeParts: Slab[] = [
  skin([-254.6, -223.5], bridge.w, bridge.low, bridge.top, DARK),
  box([-254.6, -223.5], bridge.w, bridge.top - 0.05, bridge.top, "recSlot"),
  box([-254.6, -223.5], bridge.w, bridge.low, bridge.low + 0.05, "recSlot"),
  ...bents.flatMap((u) => bridge.w.map((w) => box([u - 0.18, u + 0.18], [w - 0.18, w + 0.18], 0, bridge.low, RUST))),
];

const yard: Slab[] = [
  // Process yard east of the tall block: a steel platform with plant on it.
  box([-192.6, -182.8], [196, 203.8], 4.6, 4.85, "recIron"),
  ...[-192.4, -187.7, -183].flatMap((u) => [196.3, 203.5].map((w) => box([u - 0.13, u + 0.13], [w - 0.13, w + 0.13], 0.5, 4.6, "recIron"))),
  box([-191.6, -189.4], [197, 199.6], 4.85, 7.3, "zerfossUnit"), box([-188.4, -186.4], [200.4, 203], 4.85, 6.6, "recSlot"),
  box([-186.2, -184.6], [196.8, 200], 4.85, 6.9, "bakerMetal"), box([-192.6, -186], [193, 195.6], 0.5, 3.6, "recSlot"),
  // Grey clad box on black stilts.
  ...GREY.u.flatMap((u, i) => GREY.w.map((w, j) => box([u - (i ? 0.4 : 0), u + (i ? 0 : 0.4)], [w - (j ? 0.4 : 0), w + (j ? 0 : 0.4)], 0.4, GREY.low, "recIron"))),
  ...rim(GREY.u, GREY.w, GREY.low - 0.35, "recIron", 0.35, 0.3),
  // Black board fence on the alley and round the stilts.
  ...boards([-196.4, -187.5], [165.55, 165.67], -0.3, 4.7, DARK, "recIron"), ...boards([-187.5, -178.6], [165.55, 165.67], -0.3, 5.1, DARK, "recIron"),
  ...boards([-178.7, -178.58], [165.6, 186], -0.3, 5.1, DARK, "recIron"), ...boards([-178.7, -176.8], [186, 186.12], -0.3, 5.1, DARK, "recIron"),
  ...boards([-176.92, -176.8], [186.1, 203], -0.3, 5.1, DARK, "recIron"),
  // Dumpster enclosure at the yard gate.
  ...[[[-245.5, -245.2], [153.5, 161]], [[-238.3, -238], [153.5, 161]], [[-245.5, -238], [153.2, 153.5]]].map(([u, w]): Slab =>
    ({ u: u as Span, w: w as Span, h: 2.3, onGround: true, tone: "brick", cap: true, capTone: "rowConcrete" })),
  { u: [-244.6, -241.9], w: [154.4, 160], h: 1.7, onGround: true, tone: "recTurf" }, { u: [-241.2, -238.9], w: [154.4, 160], h: 1.6, onGround: true, tone: "recSlot" },
  // White service trailers on the yard's north edge.
  { u: [-258.2, -254.8], w: [165.2, 173], h: 3, onGround: true, tone: "recWhite" }, { u: [-265.4, -262.6], w: [166, 172.4], h: 2.5, onGround: true, tone: "stadiumFrosted" },
  skin([-189.7, -187.5], [EAST.w[1], EAST.w[1] + 0.06], 1.4, 4.4, SHUTTER),
];

const steel = "bakerMetal" as const;
const lines = { u: [-214.4, -210.4, -206.4, -202.4, -198.5], w: [204.1, 208, 211.9, 215.8, 219.7, 223.4] };
const beams: FittedBeam[] = [
  // Open steel deck south of the plant: a grid of beams over ducts, on short posts.
  ...lines.u.map((u) => bar([u, 204, DECK.top], [u, 223.5, DECK.top], steel, 0.3)),
  ...lines.w.map((w) => bar([-214.5, w, DECK.top], [-198.4, w, DECK.top], steel, 0.26)),
  ...lines.u.flatMap((u) => [lines.w[0]!, lines.w[2]!, lines.w[5]!].map((w) => bar([u, w, DECK.roof], [u, w, DECK.top], steel, 0.24))),
  ...lines.u.slice(1).map((u, i) => bar([lines.u[i]!, lines.w[i % 2 ? 4 : 0]!, DECK.top], [u, lines.w[i % 2 ? 5 : 1]!, DECK.top], steel, 0.18)),
  // Cooling tower bracing under the raised deck, and its access stair.
  ...[westPosts, -216.3].flatMap((u) => truss([u, 203.9], [u, 223.7], 7.2, 10, 8, STEEL, 0.26)),
  ...[203.9, 223.7].flatMap((w) => truss([westPosts, w], [-216.3, w], 7.2, 10, 4, STEEL, 0.26)),
  bar([westPosts, 203.9, 0.8], [-222.8, 203.9, 7.4], STEEL, 0.16), bar([-216.3, 203.9, 0.8], [-222.8, 203.9, 7.4], STEEL, 0.16),
  ...steelStair([-223, 202.9, 0.8], [-229.6, 202.9, 5.4], 0.9, STEEL), ...steelStair([-229.6, 202, 5.4], [-223, 202, 10.3], 0.9, STEEL),
  ...bents.flatMap((u) => [bar([u, bridge.w[0], 1], [u, bridge.w[1], 4.8], RUST, 0.14), bar([u, bridge.w[1], 4.8], [u, bridge.w[0], 8.6], RUST, 0.14)]),
  bar([GREY.u[1] - 0.2, GREY.w[0], 4.2], [GREY.u[1] - 0.2, GREY.w[0] + 1.8, 6], "recIron", 0.22), bar([GREY.u[1] - 0.2, GREY.w[1], 4.2], [GREY.u[1] - 0.2, GREY.w[1] - 1.8, 6], "recIron", 0.22),
  ...steelStair([-181.6, 206, 1.2], [-186.4, 206, 4.8], 1, "recSlot"),
];

const pale = "stadiumFrosted" as const;
const pipe = (from: Tube["from"], to: Tube["to"], radius: number, tone: SlabTone = pale): Tube => ({ from, to, radius, tone });
const loop: Tube["from"][] = [[-254.6, 199.8, 10.75], [-224.3, 199.8, 10.75], [-224.3, 195.8, 10.75], [-222.6, 195.8, 10.75], [-222.6, 199.8, 10.75], [-215.3, 199.8, 10.75]];
const tubes: Tube[] = [
  ...drums.map((w): Tube => ({ from: [-232.6, w, BOILER.top], to: [-232.6, w, 23.2], radius: 1.65, tone: "towerConcrete", mouth: "recSlot" })),
  ...([[-213.4, 178.4], [-206.8, 177.8]] as const).map(([u, w]): Tube => ({ from: [u, w, 16], to: [u, w, 25.8], radius: 0.55, tone: "bakerMetal", mouth: "recIron" })),
  ...([[-208.7, 180.6], [-196, 180.4], [-187.2, 188.6]] as const).map(([u, w]): Tube => ({ from: [u, w, 16], to: [u, w, 17.1], radius: 0.6, endRadius: 0.75, tone: "recUnit", mouth: "recSlot" })),
  ...[206.8, 211.5, 216.4, 221].map((w): Tube => ({ from: [-222.7, w, TOWER.top], to: [-222.7, w, 20.2], radius: 2.05, endRadius: 2.2, tone: "adeliciaRoof", mouth: "recSlot" })),
  pipe([-254.6, 199, 10.75], [-215.3, 199, 10.75], 0.24),
  ...loop.slice(1).map((to, i) => pipe(loop[i]!, to, 0.24)),
  pipe([-218.3, 214, 0.8], [-218.3, 214, 10.2], 0.6, "sportsplexBlue"),
  { from: [-184.3, 212.9, 1], to: [-184.3, 212.9, 5.2], radius: 1.3, endRadius: 1.15, tone: "stadiumTan" }, // tank by the east lane
  // Ducts on the open deck and in the process yard.
  ...[206, 209.8, 213.8, 217.6, 221.4].map((w) => pipe([-213.6, w, 10], [-199, w, 10], 0.55, "adeliciaRoof")),
  pipe([-185.6, 198.4, 5.4], [-179.6, 198.4, 5.4], 0.35, "bakerMetal"), pipe([-179.6, 198.4, 5.4], [-179.6, 198.4, 1.2], 0.35, "bakerMetal"),
  pipe([-184, 193.6, 13], [-181.2, 193.6, 13], 0.25, "recUnit"), pipe([-181.2, 193.6, 13], [-181.2, 195, 11.5], 0.25, "recUnit"),
];

export const POWER_HOUSE: Massing = {
  grid: PLANT_GRID,
  baseH: 0,
  volumes,
  doors: [{ name: "Power House", u: -204.2, w: ALLEY, axis: "w", flip: true, width: 1.1, height: 2.4, y: 0.64, buttrick: "metal", paint: "black" }],
  featureWindows: [
    ...[-221.5, -224.4, -227.3].map((u) => plainWindow({ u, w: BOILER.w[0], axis: "w", flip: true }, 10.6, 2.3, 2.6)),
    plainWindow({ u: BOILER.u[0], w: 178.8, flip: true }, 5, 1.3, 1.5),
    ...[-212, -208, -204, -200].map((u) => plainWindow({ u, w: SOUTH.w[1], axis: "w" }, 11, 1, 1)),
    { ...plainWindow({ u: -188.6, w: 192.4, axis: "w" }, 8.6, 3, 3.4, "recWhite"), columns: 4 },
    ...[-195, -190.6].map((u) => plainWindow({ u, w: EAST.w[1], axis: "w" }, 6.4, 1.4, 1.1)),
  ],
  slabs: [...alley, ...westFace, ...roofs, ...coolingTower, ...bridgeParts, ...yard],
  beams,
  tubes,
  signs: [-206.5, -202.55].map((u) => ({ u, w: ALLEY - 0.04, axis: "w", flip: true,
    y0: 1.55, width: 0.53, height: 0.48, text: "NO", subtitle: "PARKING", fg: "#a43123", bg: "#f5f2e8" })),
  fences: [
    { ...plantFence, points: [[-193.3, ALLEY], [-193.3, 165.6]] },
    { ...plantFence, points: [[-176.86, 202.9], [east.u, 206], [east.u, east.start]] },
    { ...plantFence, points: [[east.u, east.end], [east.u, 230], [-198, 230], [-218, 230], [-240.2, 229.2]] },
  ],
  groundPaint: [
    { points: [[-257.2, 165], [-233, 165], [-233, 195], [-215, 195], [-215, 203.8], [-198, 203.8], [-198, 231.5], [-240.1, 231.5], [-240.1, 211.6], [-254.4, 211.6], [-254.4, 195.4], [-257.2, 195.4]], tone: "paving", layer: 0, paved: true },
    { points: [[-198, 223.6], [-186, 223.6], [-186, 206], [-180.5, 206], [-180.5, 226], [-184, 229.6], [-198, 231.5]], tone: "paving", layer: 0, paved: true },
    { points: [[-232.9, 159.6], [-176.7, 159.6], [-176.7, 184.1], [-178.8, 184.1], [-178.8, 192.4], [-184.2, 192.4], [-184.2, 179], [-193.4, 179], [-193.4, 173], [-232.9, 173]], tone: "recTrack", layer: 1, paved: true },
    // Painted parking bays along the boiler wall and beside the cooling deck, clear of the drive.
    ...[174, 176.7, 179.4, 182.1, 184.8, 187.5, 190.2, 192.9, 205, 207.7, 210.4, 213.1].map((w) => {
      const edge = w < 200 ? -235 : -230;
      return { points: [[edge - 4.8, w], [edge, w], [edge, w + 0.1], [edge - 4.8, w + 0.1]] as Span[], tone: "recLine" as const, layer: 2 };
    }),
  ],
};
