import type { FeatureWindow, FittedDoor, Massing, Override, Slab, SlabTone, Volume } from "../buildingSpecs";

const beams: NonNullable<Massing["beams"]> = [];
const slabs: Slab[] = [];
const windows: FeatureWindow[] = [];
const doors: FittedDoor[] = [];
const shrubs: NonNullable<Massing["shrubs"]> = [];
const porch = 3.55,
  court = 0.17;
function box(u: number, w: number, y0: number, du: number, dw: number, h: number, tone: SlabTone) {
  slabs.push({ u: [u - du / 2, u + du / 2], w: [w - dw / 2, w + dw / 2], y0, h, tone });
}
function sash(u: number, w: number, y: number, width: number, height: number, axis: "u" | "w", flip = false, columns = 2) {
  windows.push({ u, w, y, width, height, axis, flip, columns, transomFraction: 0.22, trimTone: "white", glassTone: "garlandCurtainDark" });
}
function wing(
  u: [number, number],
  w: [number, number],
  eave: number,
  ridge: number,
  ridgeAlong: "u" | "w",
  roof: "hip" | "gable" = "gable",
): Volume {
  return {
    u,
    w,
    eave,
    ridge,
    ridgeAlong,
    roof,
    solidWall: "garlandMetal",
    roofSoffit: true,
    rakeTone: "white",
    plainRoof: true,
    gableTone: "white",
    roofColor: "slate",
    eaveOver: 0.24,
  };
}
// Keep the surveyed roof heights. The street meets the upper floor, the rear walk meets the basement.
const volumes = [
  wing([-347, -323.9], [14.3, 29.5], 7.3, 3.1, "u"),
  wing([-324.6, -315.8], [14.3, 29.5], 7.3, 3.1, "u", "hip"),
  wing([-328, -320.5], [13.1, 31], 7.3, 2.76, "w"),
  wing([-346.5, -339.7], [10.9, 17.6], 6.87, 1.14, "w"),
  { ...wing([-332.96, -328.26], [11.55, 17.6], 7.12, 1.13, "w"), y0: 3.36 },
];
box(-321.43, 31.29, 0, 0.96, 0.83, 10.21, "garlandMetal");
box(-321.43, 31.29, 10.21, 1.07, 0.98, 0.16, "stone");
box(-321.43, 31.29, 10.37, 0.92, 0.8, 0.09, "slate");
for (const [u, w, width, y] of [
  [-330.61, 11.5, 5.1, 7.12],
  [-343.1, 10.85, 7.2, 6.87],
  [-324.25, 13.04, 7.92, 7.3],
  [-324.25, 31.07, 7.92, 7.3],
  [-336, 14.24, 7.5, 7.3],
] as const)
  box(u, w, y - 0.16, width, 0.22, 0.21, "white");

// The lower hall has paired leaves and fixed sidelights. Service openings are single flush doors.
function lowerDoor(u: number, w: number, y: number, flip: boolean, service = false) {
  const side = flip ? -1 : 1;
  const width = service ? 1.04 : 1.78,
    height = service ? 2.22 : 2.3;
  doors.push({ u, w, y, axis: "w", flip, width, height, visual: false });
  const span = service ? 1.16 : 3.62,
    top = service ? 2.3 : 2.79;
  box(u, w, y, span, 0.085, top, "olinGlass");
  if (service) {
    box(u, w + side * 0.052, y, width, 0.036, height, "slate");
    box(u + 0.32, w + side * 0.095, y + 1, 0.18, 0.07, 0.045, "iron");
  } else {
    for (const dx of [-1.78, -0.9, 0, 0.9, 1.78]) box(u + dx, w + side * 0.064, y, 0.075, 0.084, dx === 0 ? height : top, "white");
    for (const h of [0.075, height, top - 0.04]) box(u, w + side * 0.07, y + h - 0.04, span, 0.09, h < 1 ? 0.15 : 0.08, "white");
    for (const dx of [-0.09, 0.09]) box(u + dx, w + side * 0.15, y + 0.84, 0.036, 0.075, 0.48, "iron");
  }
  box(u, w + side * 0.09, y + top + 0.08, 0.4, 0.24, 0.12, "slate");
  box(u, w + side * 0.15, y + top + 0.035, 0.33, 0.22, 0.045, "white");
}

// 5914, 5916–18 and 5921. Off-centre portico, lettered frieze and low white porch walls.
// Narrow paired front doors, divided transom and sidelights inside the porch.
doors.push({ u: -315.76, w: 19.15, y: porch, axis: "u", width: 1.72, height: 2.26, visual: false });
box(-315.75, 19.15, porch, 0.09, 2.98, 2.76, "olinGlass");
for (const offset of [-1.46, -0.86, 0, 0.86, 1.46]) box(-315.68, 19.15 + offset, porch, 0.085, 0.081, offset === 0 ? 2.26 : 2.76, "white");
for (const y of [0.08, 2.26, 2.72]) box(-315.68, 19.15, porch + y - 0.04, 0.085, 3, 0.09, "white");
for (const offset of [-0.09, 0.09]) box(-315.59, 19.15 + offset, porch + 0.86, 0.07, 0.04, 0.45, "iron");
for (const w of [15.83, 22.9, 26.65]) sash(-315.76, w, 3.85, 1.6, 2.38, "u", false, 3);
for (const w of [16.17, 25.83]) {
  const span = w < 19 ? 3.65 : 6.65;
  box(-312.98, w, 2.41, 0.28, span, 1.83, "stadiumWhite");
  box(-312.98, w, 4.24, 0.36, span + 0.04, 0.09, "white");
}
for (const w of [14.46, 29.33]) box(-314.3, w, 2.21, 3, 0.23, 2.04, "stadiumWhite");
// Projecting cornice, gutters, and the masonry retaining edge by the magnolia.
box(-319.9, 14.21, 7.13, 8.15, 0.2, 0.19, "white");
box(-320.48, 13.07, 2.04, 0.14, 0.14, 5.19, "white");
box(-327.93, 13.02, 0.62, 0.14, 0.14, 6.63, "white");
box(-315.73, 21.9, 7.15, 0.22, 15.43, 0.17, "white");
box(-347.04, 21.9, 7.16, 0.18, 15.48, 0.16, "white");
box(-338, 29.56, 7.16, 18.23, 0.18, 0.16, "white");
box(-316.21, 10.86, 1.06, 0.36, 5.69, 1.67, "stone");
box(-316.21, 10.86, 2.73, 0.45, 5.76, 0.12, "limestone");
// The third porch bay sits between the two tall street windows.
box(-313.59, 24.77, porch, 0.32, 0.32, 3.02, "white");
for (const y of [porch, 6.26]) box(-313.59, 24.77, y, 0.5, 0.5, 0.22, "white");
box(-312.67, 19.15, 6.5, 0.18, 4.34, 0.49, "white");
for (const w of [22.3, 23.5, 25.6, 26.8, 28]) {
  for (const a of [-0.25, 0.25]) for (const b of [-0.23, 0.23]) box(-314.4 + a, w + b, porch, 0.055, 0.055, 0.46, "iron");
  box(-314.4, w, 3.99, 0.61, 0.58, 0.06, "iron");
  for (let i = 0; i < 4; i++) box(-314.68 - i * 0.035, w, 4.08 + i * 0.126, 0.06, 0.58, 0.095, "iron");
}
// Pole and folded stripes beside the steps.
box(-309.15, 21.47, 2.48, 0.077, 0.077, 8.5, "recPole");
box(-309.15, 21.47, 10.98, 0.12, 0.12, 0.12, "stadiumGold");
for (let i = 0; i < 13; i++) {
  box(-309.15, 21.85, 10.02 + i * 0.07, 0.045, 0.76, 0.071, i % 2 ? "white" : "divinityBrick");
  box(-309.12, 22.53, 10.02 + i * 0.07, 0.045, 0.64, 0.071, i % 2 ? "white" : "divinityBrick");
}
box(-309.15, 21.75, 10.45, 0.07, 0.56, 0.48, "signBlue");

// 5919–20. Recessed north entrance, glazed lower hall and projecting end bay.
lowerDoor(-330.61, 14.25, 0.33, true);
lowerDoor(-341.06, 10.85, 0.15, true, true);
sash(-336.44, 14.25, 0.4, 4.58, 2.31, "w", true, 6);
sash(-330.61, 11.5, 4.34, 1.98, 1.83, "w", true);
for (const u of [-334.67, -337.94, -343.16]) sash(u, u < -340 ? 10.85 : 14.25, 4.34, 1.58, 1.83, "w", true);
box(-326.45, 12.95, 0.25, 3.62, 0.32, 1.47, "garlandMetal");
box(-326.45, 12.95, 1.72, 3.67, 0.39, 0.09, "white");
box(-331.6, 10.47, 0.23, 1.66, 0.88, 1.66, "ivy");
box(-331.6, 10.47, 1.89, 1.72, 0.92, 0.07, "deck");
box(-331.6, 10.02, 0.37, 0.025, 0.025, 1.52, "deck");
for (const u of [-331.68, -331.52]) box(u, 9.99, 1.11, 0.04, 0.05, 0.14, "iron");
for (const u of [-339.55, -333.1]) box(u, 14.17, 0.14, 0.13, 0.14, 7.12, "white");
box(-339.51, 12.23, 0.98, 0.38, 0.93, 0.76, "slate");
box(-339.61, 12.23, 0.21, 0.12, 0.1, 0.79, "deck");
box(-336.48, 13.59, 0.13, 6.04, 1.29, 0.1, "mulch");

// 5898–5901. Rear ribbon windows, vent and brick-ended bicycle racks.
sash(-347.06, 21.7, 1.05, 8.4, 1.49, "u", true, 10);
sash(-347.06, 18.75, 4.61, 1.55, 1.67, "u", true);
for (const w of [14.52, 29.26]) box(-347.09, w, 0, 0.16, 0.15, 7.31, "white");
// Projecting exhaust hoods on the rear and patio walls.
for (const axis of ["u", "w"] as const) {
  const u = axis === "u" ? -347.12 : -343.28,
    w = axis === "u" ? 21.7 : 29.62;
  windows.push({ u, w, axis, flip: axis === "u", width: 0.8, height: 0.8, y: 2.68, round: true, trimTone: "slate", glassTone: "towerConcrete" });
}
for (const w of [10.9, 16.92]) {
  box(-349.18, w, 0, 0.57, 0.57, 1.98, "brick");
  box(-349.18, w, 0, 0.68, 0.68, 0.55, "stone");
  box(-349.18, w, 1.98, 0.65, 0.65, 0.08, "stone");
}
for (let i = 0; i < 8; i++) {
  const w = 11.55 + i * 0.67;
  for (const u of [-350.17, -349.26]) box(u, w, 0.04, 0.055, 0.06, 0.91, "slate");
  box(-349.715, w, 0.94, 0.97, 0.06, 0.06, "slate");
}
// 5902–03. The bar sits inside the gate. Keep the route to both sets of glass doors unobstructed.
lowerDoor(-338.3, 29.55, court, false);
lowerDoor(-326.1, 31.05, court, false);
for (const u of [-345.15, -329.14]) lowerDoor(u, 29.55, court, false, true);
for (const u of [-339.65, -335.44, -326.53, -323.48]) sash(u, u < -328 ? 29.55 : 31.05, 4.28, u < -328 ? 1.65 : 1.21, 1.86, "w");
for (const u of [-346.88, -328.16]) box(u, 29.62, court, 0.12, 0.15, 7.12, "white");
box(-337.52, 29.54, 3.51, 18.89, 0.08, 0.075, "towerConcrete");
for (const u of [-341.95, -340.78]) {
  box(u, 37.17, 0.08, 1.04, 1.05, 1.04, "slate");
  box(u, 37.17, 1.12, 1.08, 1.09, 0.06, "towerConcrete");
  for (let i = 0; i < 9; i++) box(u - 0.44 + i * 0.11, 37.706, 0.19, 0.045, 0.025, 0.81, "deck");
}
// The festoon cable spans two posts above the bar in 5903.
for (const u of [-345.17, -341.43]) box(u, 34.6, court, 0.09, 0.09, 3.85, "stripDeck");
box(-343.3, 34.6, 3.94, 3.76, 0.035, 0.035, "iron");
for (let i = 0; i < 9; i++) box(-344.92 + i * 0.4, 34.6, 3.83, 0.075, 0.075, 0.12, "festoon");
box(-343.3, 34.6, court, 3.5, 0.84, 1.01, "stripDeck");
for (let i = 0; i < 20; i++) box(-344.95 + i * 0.174, 35.035, court, 0.156, 0.055, 1, "woodOrange");
box(-343.3, 34.6, 1.18, 3.72, 1.04, 0.09, "stripGreen");
for (const u of [-334.2, -330.56]) {
  for (const a of [-0.81, 0.81]) for (const b of [-0.34, 0.34]) box(u + a, 33.95 + b, court, 0.075, 0.075, 0.72, "iron");
  box(u, 33.95, 0.89, 2.16, 0.96, 0.09, "stripDeck");
  for (const side of [-1, 1]) {
    box(u, 33.95 + side * 0.83, 0.6, 2.16, 0.35, 0.08, "stripDeck");
    for (const a of [-0.81, 0.81]) box(u + a, 33.95 + side * 0.83, court, 0.08, 0.1, 0.43, "iron");
  }
}
lowerDoor(-319.54, 29.55, porch, false);
for (const u of [-321, -319.6, -318.2]) box(u, 33.53, 0.12, 0.21, 0.21, 3.44, "stripDeck");
for (const [u, w] of [
  [-348, 30.3],
  [-348, 31.3],
  [-348, 35.7],
  [-346.2, 37.17],
  [-344.8, 37.17],
  [-348.6, 18.2],
  [-349, 19.5],
  [-349, 21],
  [-317, 12],
  [-315, 12.5],
] as const)
  shrubs.push({ u, w, size: [1.12, 0.88, 1.06] });

// Open steel stair. Each tread is also the walk surface so the half landing and porch meet exactly.
const halfRise = (porch - court) / 2;
const turn = -325.1,
  run = 0.31,
  flightWidth = 1.24;
function tread(u: number, w: number, top: number, length: number, width: number) {
  slabs.push({
    u: [u - length / 2, u + length / 2],
    w: [w - width / 2, w + width / 2],
    y0: top - 0.095,
    h: 0.095,
    tone: "deck",
    facadeGrade: true,
  });
}
tread(turn - 0.62, 33.49, court + halfRise, 1.24, 2.58);
for (const upper of [false, true]) {
  const w = upper ? 32.82 : 34.16;
  const level = (i: number) => court + halfRise * (1 + ((upper ? 1 : -1) * i) / 10);
  for (let i = 0; i < 10; i++) tread(turn + (i + 0.5) * run, w, level(upper ? i + 1 : i), run + 0.002, flightWidth);
  for (const edge of [w - 0.59, w + 0.59]) {
    for (const h of [-0.08, 0.98])
      beams.push({ from: [turn, edge, level(0) + h], to: [-322, edge, level(10) + h], width: 0.06, depth: h < 0 ? 0.16 : 0.06, tone: "iron" });
    for (let i = 0; i <= 10; i++) box(turn + i * run, edge, level(i) - 0.1, 0.04, 0.04, 1.1, "iron");
  }
}
for (const w of [32.23, 34.75]) {
  box(turn - 1.2, w, court, 0.09, 0.09, halfRise + 1, "iron");
  box(turn - 0.6, w, court + halfRise + 0.95, 1.24, 0.055, 0.06, "iron");
}
box(turn - 1.2, 33.49, court + halfRise + 0.95, 0.055, 2.56, 0.06, "iron");
// Guard the turn and the exposed end of the upper deck.
for (let i = 1; i < 16; i++) box(turn - 1.2, 32.23 + i * 0.1575, court + halfRise, 0.032, 0.032, 0.98, "iron");
for (const w of [32.23, 34.75]) for (let i = 1; i < 8; i++) box(turn - i * 0.15, w, court + halfRise, 0.032, 0.032, 0.98, "iron");
box(-322, 33.54, porch, 0.07, 0.07, 0.98, "iron");
box(-322, 33.62, porch + 0.95, 0.07, 0.45, 0.06, "iron");
box(-322, 31.61, porch + 0.95, 0.07, 1.24, 0.06, "iron");
for (let i = 0; i < 8; i++) box(-322, 31.07 + i * 0.15, porch, 0.04, 0.04, 0.98, "iron");
// Flat upper rail and pitched centre rail on the street stairs in 5916.
for (const w of [17.68, 19.15, 20.62]) {
  box(-311.35, w, porch + 0.9, 0.85, 0.05, 0.055, "iron");
  beams.push({ from: [-310.94, w, porch + 0.93], to: [-309.34, w, 2.52 + 0.93], width: 0.055, depth: 0.055, tone: "iron" });
  for (const [u, y] of [
    [-311.76, porch],
    [-310.94, porch],
    [-309.38, 2.52],
  ] as const)
    box(u, w, y, 0.055, 0.055, 0.94, "iron");
}

export const kaGate = { u: -347.44, start: 32.08, end: 34.02, slide: 1 };
export const kaFence: NonNullable<Massing["fences"]> = [
  {
    points: [
      [-347, 29.5],
      [kaGate.u, 29.5],
      [kaGate.u, kaGate.start],
    ],
    y: court,
    height: 1.76,
    pitch: 0.13,
  },
  {
    points: [
      [kaGate.u, kaGate.end],
      [kaGate.u, 36.45],
      [-321, 36.45],
      [-321, 31],
    ],
    y: court,
    height: 1.76,
    pitch: 0.13,
  },
];
export const KA = {
  family: "F9",
  recipe: "greek-vandy",
  levels: 2,
  floorHeight: 3.4,
  wall: "greek_vandy_paint",
  trim: "white_column",
  roof: "gable",
  parapet: false,
  parts: [],
  confidence: "medium",
  needsPhoto: false,
  massing: {
    grid: 59.4,
    baseH: 0,
    volumes,
    slabs,
    beams,
    doors,
    shrubs,
    featureWindows: windows,
    porticos: [
      { u: -330.61, w: 14.3, axis: "w", flip: true, width: 4.75, depth: 2.85, base: 0.33, eave: 3.69, ridge: 0, columns: 2, columnScale: 0.43 },
      { u: -315.8, w: 21.9, width: 15.38, depth: 2.87, base: porch, eave: 7.03, ridge: 0, columns: 3, columnScale: 0.57, cornice: true },
      {
        u: -315.8,
        w: 19.15,
        width: 4.9,
        depth: 3.22,
        base: porch,
        eave: 7.07,
        ridge: 1.31,
        columns: 2,
        columnScale: 0.57,
        cornice: true,
        roofColor: "slate",
        gableTone: "white",
      },
      {
        u: -319.67,
        w: 29.5,
        axis: "w",
        width: 4.27,
        depth: 4.34,
        base: porch,
        eave: 7,
        ridge: 1.24,
        columns: 2,
        columnScale: 0.57,
        cornice: true,
        roofColor: "slate",
        gableTone: "white",
      },
    ],
    signs: [{ u: -312.55, w: 19.15, y0: 6.54, width: 4.02, height: 0.39, text: "KAPPA ALPHA ORDER", fg: "#302b26", bg: "#ede9de" }],
    pavements: [
      {
        points: [
          [-333.03, 11.34],
          [-328.19, 11.34],
          [-328.19, 14.3],
          [-333.03, 14.3],
        ],
        y: 0.33,
        foundation: true,
        tone: "patio",
      },
      {
        points: [
          [-315.8, 14.32],
          [-312.94, 14.32],
          [-312.94, 29.5],
          [-315.8, 29.5],
        ],
        y: porch,
        foundation: true,
        tone: "patio",
      },
      {
        points: [
          [-322, 29.5],
          [-317.46, 29.5],
          [-317.46, 33.83],
          [-322, 33.83],
        ],
        y: porch,
        foundation: true,
        tone: "patio",
        finish: "boards",
      },
      {
        points: [
          [-347.46, 29.5],
          [-328, 29.5],
          [-328, 31],
          [-321, 31],
          [-321, 36.45],
          [-347.46, 36.45],
        ],
        y: court,
        foundation: true,
        tone: "patio",
        finish: "jointed",
      },
      {
        points: [
          [-350.6, 10.6],
          [-347, 10.6],
          [-347, 17.3],
          [-350.6, 17.3],
        ],
        tone: "patio",
      },
    ],
    stairs: [{ u: -312.94, w: 19.15, width: 3.02, minW: 3.02, rise: 1.03, y0: 2.52, risers: 6, tread: 0.32, bare: true, tone: "patio" }],
    ramps: [{ axis: "w", u: [-312.94, -311.46], w: [20.66, 30.6], y: [porch, 3.06], foundation: true, tone: "patio" }],
    fences: [
      ...kaFence,
      {
        points: [
          [-311.49, 20.68],
          [-311.49, 30.6],
        ],
        height: 0.92,
        pitch: 0.13,
        y: [porch, 3.06],
      },
      {
        points: [
          [-322, 33.83],
          [-317.46, 33.83],
          [-317.46, 29.5],
        ],
        height: 1,
        pitch: 0.13,
        y: porch,
      },
    ],
    walks: [
      {
        points: [
          [-309.25, 19.15],
          [-308.2, 19.15],
          [-305.2, 18.6],
          [-300.05, 16.86],
        ],
        width: 2.17,
        tone: "sidewalk",
      },
      {
        points: [
          [-312.2, 30.52],
          [-309.5, 31.6],
          [-300.05, 31.6],
        ],
        width: 1.48,
        tone: "sidewalk",
      },
      {
        points: [
          [-352.63, 33.05],
          [-347.44, 33.05],
        ],
        width: 1.69,
        tone: "sidewalk",
      },
      {
        points: [
          [-341.06, 10.9],
          [-341.06, 7.98],
          [-346.5, 6.2],
          [-353, 7.22],
          [-359.7, 10.1],
        ],
        width: 1.52,
        tone: "sidewalk",
      },
      {
        points: [
          [-350, 13.8],
          [-357.4, 13.8],
        ],
        width: 1.59,
        tone: "sidewalk",
      },
    ],
  },
} satisfies Override;
