import type { Fence, FittedDoor, FittedSign, GroundPaint, Massing, Pavement, Slab, Stair, Volume, FeatureWindow } from "./buildingSpecs";
import {
  arc, block, box, cutOut, floodlight, frame, letters, offsetLine, onGrid, paint, paintLine, paintRect, paintVee, pane, runs, stand, standCore, wallAlong, type Pt,
} from "./sportsKit";
import { veeSign } from "./veeMark";

// Hawkins Field, the baseball park, as it stands once the right field project opens (2027 season), with no construction site.
// Plan: Google Earth 3D of October 2025. Right field building on 25th Avenue: the architect's renderings (Vanderbilt Athletics, October 2025,
// and the two shown at the topping out ceremony, Vanderbilt News, June 2026) for its look, with sizes fitted to the lot between the outfield wall and the sidewalk.
// Line work is in world meters (x east, z north); heights are above the building bases, which sit 0.1 to 0.2 m under the turf.

// ------------------------------------------------------------------------------------------------ infield, grandstand, clubhouse
const G = 17.5; // third base line bearing
const HOME: Pt = [-471.1, -558.4];
const D = frame(G, HOME[0], HOME[1], G); // a runs up the third base line, b up the first base line

const BASE = 27.43, MOUND = 18.44 * Math.SQRT1_2, SKIN = 28.96, LINE = 0.18;
const inD = (points: readonly Pt[]): Pt[] => points.map(([x, z]) => {
  const s = Math.sin(G * Math.PI / 180), c = Math.cos(G * Math.PI / 180), dx = x - HOME[0], dz = z - HOME[1];
  return [dx * s + dz * c, dx * c - dz * s];
});

/** Outfield wall from the left field corner round to the right field corner (world). */
export const HAWKINS_WALL: readonly Pt[] = [
  [-441.6, -467.9], [-433.8, -471.2], [-423.8, -473.0], [-413.9, -472.1], [-406.1, -468.6], [-393.9, -474.1], [-380.6, -481.9], [-370.6, -491.6],
  [-364.0, -504.1], [-359.6, -517.8], [-358.9, -533.3], [-360.7, -551.1], [-364.0, -568.8], [-370.6, -586.5], [-374.4, -590.5],
];
const GRASS_EDGE: readonly Pt[] = [
  [-438.3, -475.7], [-427.2, -477.9], [-416.1, -477.5], [-402.8, -479.0], [-387.3, -485.7], [-375.1, -496.7], [-367.3, -511.2], [-363.5, -528.9],
  [-365.1, -551.1], [-368.4, -568.8], [-375.7, -586.5],
];
const TURF_FOUL: readonly Pt[] = [[-458.0, -514.2], [-482.4, -553.8], [-482.6, -560.0], [-478.8, -566.4], [-470.2, -570.8], [-421.4, -575.6]];
const TURF: readonly Pt[] = [...GRASS_EDGE, ...[...TURF_FOUL].reverse()];
/** Front of the seats, from the left field end round the plate to the right field end (world, OSM). */
const BOWL: readonly Pt[] = [[-459.7, -511.4], [-485.6, -553.4], [-486.0, -562.1], [-481.9, -569.0], [-475.9, -573.3], [-470.6, -574.0], [-421.1, -578.8]];

const edge = MOUND + Math.sqrt(SKIN ** 2 - (MOUND + 1.2) ** 2); // where the skinned arc meets the foul lines
const from = Math.atan2(-1.2 - MOUND, edge - MOUND) * 180 / Math.PI;
const box90 = (a: number, b: number): Pt[] => [[a - 0.19, b - 0.19], [a + 0.19, b - 0.19], [a + 0.19, b + 0.19], [a - 0.19, b + 0.19]];
const SKINNED: Pt[] = [...arc(MOUND, MOUND, SKIN, from, 90 - from, 36), [-1.2, 19], [2.6, 19], [4.2, 25], [25, 25], [25, 4.2], [19, 2.6], [19, -1.2]];
const infield: GroundPaint[] = [
  // turf, and the warning track as a band round it: side by side, so they never shimmer when seen from the air
  paint(D, cutOut(inD(TURF), SKINNED), "hawkTurf", 0),
  paint(D, SKINNED, "hawkClay", 0),
  paint(D, inD([...HAWKINS_WALL, ...[...GRASS_EDGE].reverse()]), "hawkTrack", 0),
  paint(D, inD([...BOWL, ...[...TURF_FOUL].reverse()]), "hawkTrack", 0),
  paint(D, arc(0, 0, 4.0, 0, 360, 28).slice(0, -1), "hawkClay", 1),
  paint(D, arc(MOUND, MOUND, 2.75, 0, 360, 24).slice(0, -1), "hawkClay", 1),
  paintRect(D, [3.5, 19.5], [-0.7, 0.9], "hawkClay", 1),
  paintRect(D, [-0.7, 0.9], [3.5, 19.5], "hawkClay", 1),
  paintLine(D, [0.6, 0], [91.5, 0], LINE, "recLine", 2),
  paintLine(D, [0, 0.6], [0, 99.5], LINE, "recLine", 2),
  ...[box90(BASE - 0.19, 0.19), box90(0.19, BASE - 0.19), box90(BASE, BASE), box90(MOUND, MOUND), box90(0.1, 0.1)].map((p) => paint(D, p, "recLine", 2)),
  // batter's boxes and coach's boxes
  ...[-1, 1].flatMap((s) => [
    paintLine(D, [-1.5 + s * 0.9, 0.7 + s * 0.9 + 0.8], [0.8 + s * 0.9 - 0.8, -1.5 + s * 0.9 + 0.6], 0.08, "recLine", 2),
  ]),
  ...[[[21, -4.6], [27.4, -4.6]], [[21, -4.6], [21, -7.6]], [[27.4, -4.6], [27.4, -7.6]]].map(([p, q]) => paintLine(D, p as Pt, q as Pt, 0.1, "recLine", 2)),
  ...[[[-4.6, 21], [-4.6, 27.4]], [[-4.6, 21], [-7.6, 21]], [[-4.6, 27.4], [-7.6, 27.4]]].map(([p, q]) => paintLine(D, p as Pt, q as Pt, 0.1, "recLine", 2)),
  paintVee(D, 13.5, -6.6, 3.1, "-b", "hawkGold", 1),
  paintVee(D, -6.6, 13.5, 3.1, "+a", "hawkGold", 1),
];

// Seats: thirteen rows of dark chairs. The end wall by left field stops short of the stadium's east stand.
const ROWS = 12, TREAD = 0.85, RISE = 0.42, FRONT = 1.15, TOP = FRONT + (ROWS - 1) * RISE;
const bowl = stand(G, BOWL, { rows: ROWS, tread: TREAD, rise: RISE, front: FRONT, step: "hawkRiser", seat: "hawkSeat", seatHeight: 0.42, seatDepth: 0.4, aisle: 1.2, section: 9 });
const bowlCore = standCore(G, BOWL, { rows: ROWS, tread: TREAD, rise: RISE, front: FRONT }, 4, { solidWall: "stadiumCharcoal", roofColor: "stadiumCharcoal" });
const FIRST = runs(G, BOWL)[5]!, THIRD = runs(G, BOWL)[0]!;
const back = ROWS * TREAD; // 10.2 m from the first row to the rear walk
const deckLine = (b0: number, b1: number) => { // flat rear walk behind the last row, level with it
  const mid = offsetLine(BOWL, (b0 + b1) / 2);
  return runs(G, mid).map(({ f, length }) => box(f, [-length / 2 - 0.5, length / 2 + 0.5], [-(b1 - b0) / 2, (b1 - b0) / 2], 0, TOP, "rowConcrete"));
};

// First base side along the Jess Neely walk: brick piers, dark gates between them and tall piers with caps.
const JN = FIRST.f, jn = FIRST.length / 2, WALL = back + 1.9;
const piers = Array.from({ length: 10 }, (_, i) => -jn + 1.2 + i * (FIRST.length - 2) / 9);
const STAIR_A = -2; // where the stair from the Jess Neely walk lands on the rear walk (JN frame)
const streetWall: Slab[] = [
  box(JN, [-jn, jn], [WALL - 0.45, WALL], TOP - 1.0, TOP, "recBrick"),
  ...[[-jn, STAIR_A], [STAIR_A + 1.4, jn]].flatMap((a) => [ // parapet, open where the street stair arrives
    box(JN, a as Pt, [WALL - 0.45, WALL], TOP, TOP + 1.0, "recBrick"), box(JN, a as Pt, [WALL - 0.5, WALL + 0.05], TOP + 1.0, TOP + 1.18, "recStone"),
  ]),
  box(JN, [-jn, jn], [WALL - 0.1, WALL + 0.04], -0.4, TOP - 1.0, "hawkSeat"),
  ...piers.flatMap((a, i): Slab[] => i % 3 === 1
    ? [box(JN, [a - 0.7, a + 0.7], [WALL - 0.7, WALL + 0.25], -0.6, 10.2, "recBrick"), box(JN, [a - 0.85, a + 0.85], [WALL - 0.85, WALL + 0.4], 10.2, 10.6, "recStone")]
    : [box(JN, [a - 0.45, a + 0.45], [WALL - 0.55, WALL + 0.12], -0.6, TOP - 1.0, "recBrick")]),
  // solid brick length beside the clubhouse that carries the script sign
  box(JN, [-jn - 7, -jn + 1], [WALL - 0.6, WALL + 0.15], -0.6, 8.6, "recBrick"),
  box(JN, [-jn - 7.1, -jn + 1.1], [WALL - 0.7, WALL + 0.25], 8.6, 8.85, "recStone"),
  ...[-5.6, -3.0, -0.4].map((da) => box(JN, [-jn + da - 0.95, -jn + da + 0.95], [WALL + 0.1, WALL + 0.2], 0.6, 3.4, "hawkSeat")),
];
// Brick outside wall round the corner behind the plate, where the rear walk meets the clubhouse.
const cornerWall = wallAlong(G, offsetLine(BOWL, WALL + 0.1).slice(1, 6), 0.4, -0.8, TOP + 1.05, "recBrick").concat(wallAlong(G, offsetLine(BOWL, WALL + 0.1).slice(1, 6), 0.5, TOP + 1.05, TOP + 1.2, "recStone"));
// Rail along the rear walk on the third base side.
const thirdRail: Slab[] = [box(THIRD.f, [-THIRD.length / 2, THIRD.length / 2], [WALL - 0.12, WALL], TOP, TOP + 1.1, "recIron")];

// Landing at the left field end of the bowl, for the stair down to the field gate.
const END = -THIRD.length / 2;
const endLanding: Slab[] = [
  box(THIRD.f, [END - 2.4, END - 0.4], [back, WALL], -0.6, TOP, "rowConcrete"),
  box(THIRD.f, [END - 2.5, END - 2.4], [back, WALL], TOP, TOP + 1.05, "recIron"), box(THIRD.f, [END - 2.4, END], [WALL - 0.12, WALL], TOP, TOP + 1.05, "recIron"),
];
const stairAt = (f: typeof JN, a: number, b: number, rest: Omit<Stair, "u" | "w" | "turn">): Stair => { const [u, w] = f.at(a, b); return { u, w, turn: f.turn, bare: true, rails: true, tone: "patio", ...rest }; };
const bowlStairs: Stair[] = [
  stairAt(JN, STAIR_A, WALL + 1.4, { width: 1.8, minW: 1.8, y0: 0.7, rise: TOP - 0.7, tread: 0.29, risers: 28, landing: 1.4 }), // up from the Jess Neely walk
  stairAt(THIRD.f, END - 1.4, back, { axis: "w", flip: true, width: 1.8, minW: 1.8, y0: 0.35, rise: TOP - 0.35, tread: 0.29, risers: 30, landing: 0.4 }), // up from the left field gate
];

// Padded wall in front of the seats with the dugouts let into it.
const padding = wallAlong(G, offsetLine(BOWL, -0.12), 0.2, 0, FRONT + 0.05, "hawkWall");
const dugout = ({ f, length }: typeof FIRST, at: number): Slab[] => {
  const a: Pt = [-length / 2 + at, -length / 2 + at + 17];
  return [
    box(f, a, [-2.7, -0.1], 2.35, 2.55, "hawkWall"),
    box(f, a, [-0.35, -0.2], 0, 2.35, "hawkSeat"),
    box(f, [a[0] + 0.4, a[1] - 0.4], [-0.95, -0.45], 0.15, 0.6, "woodOrange", { sit: { face: "-w", height: 0.45 } }),
    ...[0.1, 4.3, 8.5, 12.7, 16.9].map((d) => box(f, [a[0] + d - 0.07, a[0] + d + 0.07], [-2.65, -2.5], 0, 2.35, "recIron")),
    box(f, a, [-2.62, -2.55], 1.0, 1.08, "recIron"),
  ];
};
// Tall poles that carry the netting round the plate.
const netPoles = offsetLine(BOWL, 0.1).flatMap((p) => { const f = frame(G, p[0], p[1], G); return [box(f, [-0.09, 0.09], [-0.09, 0.09], 0, 11, "recIron")]; });

// Clubhouse and main gate at the corner of the grandstand: brick, two storeys, arched mouths, a white barrel canopy (Earth, October 2025).
const C = frame(G, -503.2, -569.6, 158); // a runs south along the front, +b faces the plaza
const FLOOR = 0.75, EAVE = 11.4;
const club: Volume[] = [
  block(C, [-12.6, 12.6], [-4.8, 4.4], -0.4, EAVE, { facade: "brick_rec", floors: 2, roofColor: "slate" }),
  block(C, [-4.3, 4.3], [4.4, 5.2], -0.4, 12.2, { facade: "brick_rec", floors: 2, roofColor: "slate" }),
];
const cornice = (a: Pt, b: Pt, y: number) => box(C, a, b, y, y + 0.75, "recStone");
const barrel = Array.from({ length: 17 }, (_, i) => {
  const t = (i - 8) / 8, a = t * 4.1, y = 12.7 + 1.9 * Math.sqrt(1 - (t * 0.93) ** 2);
  return box(C, [a - 0.27, a + 0.27], [-3.2, 6.3], y - 0.42, y + 0.14, "stadiumWhite");
});
const clubSlabs: Slab[] = [
  cornice([-12.9, -4.3], [4.2, 4.7], EAVE), cornice([4.3, 12.9], [4.2, 4.7], EAVE), cornice([-12.9, 12.9], [-5.1, -4.6], EAVE),
  cornice([-12.9, -12.4], [-5.1, 4.7], EAVE), cornice([12.4, 12.9], [-5.1, 4.7], EAVE),
  ...barrel,
  box(C, [-4.4, 4.4], [5.15, 5.4], 6.0, 6.35, "recStone"),
  // center gate: a dark arched mouth with bars, the door stands in the middle of it
  box(C, [-3.1, 3.1], [5.1, 5.26], FLOOR - 0.3, 3.9, "recIron"),
  ...Array.from({ length: 13 }, (_, i) => { const a = (i - 6) * 0.477; return box(C, [a - 0.24, a + 0.24], [5.1, 5.26], 3.8, 3.9 + 0.95 * (1 - (a / 3.2) ** 2), "recIron"); }),
  ...[-2.7, -2.25, -1.8, 1.8, 2.25, 2.7].map((a) => box(C, [a - 0.035, a + 0.035], [5.24, 5.31], FLOOR, 4.0, "recPole")),
  ...[-1, 1].map((s) => box(C, [s * 3.45 - 0.35, s * 3.45 + 0.35], [5.1, 5.34], -0.4, 5.0, "recBrick")),
];
const clubWindows: FeatureWindow[] = [
  pane(C, 0, 5.2, "+b", 6.7, 6.6, 5.0, { arch: 1.0, columns: 5, trimTone: "stadiumWhite", glassTone: "stadiumGlass" }),
  pane(C, -8.4, 4.4, "+b", 6.9, 6.0, 2.9, { columns: 5, trimTone: "recStone", glassTone: "stadiumGlass" }),
  pane(C, -8.4, 4.4, "+b", FLOOR, 5.2, 4.5, { arch: 0.9, columns: 4, trimTone: "recBrick", glassTone: "recIron" }),
  pane(C, 12.6, 0, "+a", 6.6, 6.2, 3.3, { columns: 5, trimTone: "recStone", glassTone: "stadiumGlass" }),
  pane(C, 12.6, 0, "+a", 1.1, 5.0, 4.4, { arch: 0.9, columns: 4, trimTone: "recBrick", glassTone: "recIron" }),
  pane(C, -4, -4.8, "-b", 7.2, 12, 2.6, { columns: 7, trimTone: "recStone", glassTone: "stadiumGlass" }),
];

const grandSigns: FittedSign[] = [
  letters(C, 0, 5.45, "+b", 5.15, 5.4, 0.8, "HAWKINS FIELD", { fg: "#1a1a1c" }),
  letters(C, -2, -4.9, "-b", 10.3, 15, 0.95, "VANDERBILT  COMMODORES", { fg: "#1a1a1c" }),
  letters(JN, -jn - 3, WALL + 0.24, "+b", 5.0, 7.0, 1.9, "VandyBoys", { fg: "#101113" }),
  // names laid over the lower rows, as in the aerials
  letters(JN, -3, 0.75, "-b", FRONT + 0.5, 25, 3.3, "HAWKINS FIELD", { tiltDeg: -63.7 }),
  letters(THIRD.f, 4, 0.75, "-b", FRONT + 0.5, 17, 3.3, "VandyBoys", { tiltDeg: -63.7 }),
];

const LAMPS = [frame(G, -484.5, -528.5, 118), frame(G, -474.5, -600.2, 5), frame(G, -420.0, -606.4, 5), frame(G, -371.0, -610.2, 340)];

// Batting tunnels: turf between the seats and each foul pole.
const cages: GroundPaint[] = [
  paint(D, inD([[-452.4, -474.0], [-446.8, -474.0], [-456.0, -503.6], [-461.6, -502.6]]), "hawkTurf", 0),
  paint(D, inD([[-420.3, -580.6], [-376.0, -590.6], [-378.2, -595.0], [-420.3, -589.0]]), "hawkTurf", 0),
];
const RF_WALK: Pt[] = [[-420.8, -590.6], [-400, -593.6], [-377.0, -597.2]];

// Jess Neely Drive as the car free greenway (Vanderbilt's rendering): pavers from the stadium's south plaza to 25th Avenue, with curved
// stone seat walls round planted beds and shade trees on the side away from the ballpark. Bed positions are estimates.
const GREENWAY: Pavement[] = [
  { tone: "promenade", points: onGrid(G, [[-503.5, -583.5], [-496, -574], [-480, -583.5], [-421, -590.4], [-377, -598.2], [-344, -601.2], [-343, -612.8], [-400, -607.6], [-446, -603.2], [-503.5, -597.6]]) },
];
const BEDS = [[-490, -598.6, 6.5], [-456, -602, 5.5], [-431, -604.4, 7], [-409, -606.6, 7], [-384, -609, 7]] as const;
const bedRing = (x: number, z: number, half: number): Pt[] => arc(0, 0, 1, 0, 360, 20).slice(0, -1).map(([c, s]) => [x + c * half, z + s * 2.3 - c * half * 0.09]);
const seatWall = (x: number, z: number, half: number): Slab[] => runs(G, arc(0, 0, 1, 170, 10, 9).map(([c, s]): Pt => [x + c * (half + 0.4), z + s * 2.7 - c * half * 0.09]))
  .map(({ f, length }): Slab => { const { u, w, turn } = box(f, [-length / 2 - 0.05, length / 2 + 0.05], [-0.28, 0.28], 0, 0.5, "stone"); return { u, w, turn, h: 0.5, tone: "stone", onGround: true, sit: { face: "-w" } }; });
const beds: Pavement[] = BEDS.map(([x, z, half]) => ({ tone: "groundcover", points: onGrid(G, bedRing(x, z, half)) }));
const bedTrees = BEDS.flatMap(([x, z, half], i) => [-0.5, 0.5].map((t, j) => { const [u, w] = onGrid(G, [[x + t * half, z]])[0]!; return { kind: "greenTree" as const, u, w, h: 6.5 + ((i + j) % 3) * 0.6, r: 2.4, seed: 510 + i * 7 + j }; }));

export const HAWKINS_GRANDSTAND: Massing = {
  grid: G, baseH: 0,
  volumes: [...club, ...bowlCore],
  slabs: [
    ...bowl, ...deckLine(back, WALL), ...streetWall, ...cornerWall, ...thirdRail, ...endLanding, ...padding, ...dugout(FIRST, 8), ...dugout(THIRD, 18), ...netPoles, ...clubSlabs,
    ...LAMPS.flatMap((f) => floodlight(f, 0, 0, 30)), ...BEDS.flatMap(([x, z, half]) => seatWall(x, z, half)),
    // low padded wall along the right field foul ground with the yellow line on top, and the foul poles
    // both start a gate's width short of the seats, so players and visitors can walk onto the field
    ...wallAlong(G, [[-417.4, -580.3], [-374.6, -590.4]], 0.3, 0, 1.5, "hawkWall"),
    ...wallAlong(G, [[-417.4, -580.3], [-374.6, -590.4]], 0.34, 1.5, 1.62, "recYellow"),
    ...wallAlong(G, [[-457.6, -506.6], [-442.0, -468.4]], 0.3, 0, 1.5, "hawkWall"),
    box(D, [91.2, 91.5], [-0.15, 0.15], 0, 14, "recYellow"), box(D, [-0.15, 0.15], [99.2, 99.5], 0, 14, "recYellow"),
  ],
  featureWindows: clubWindows,
  signs: grandSigns,
  fences: [{ points: onGrid(G, RF_WALK), height: 1.9, pitch: 0.16, tone: "recIron" }],
  groundPaint: [...infield, ...cages],
  pavements: [...GREENWAY, ...beds],
  plants: bedTrees,
  doors: [
    { name: "Hawkins Field", u: C.at(0, 5.32)[0], w: C.at(0, 5.32)[1], turn: C.turn, axis: "w", y: FLOOR, width: 2.0, height: 2.7, storefront: "double" } satisfies FittedDoor,
  ],
  stairs: [
    ...bowlStairs,
    { u: C.at(0, 5.3)[0], w: C.at(0, 5.3)[1], turn: C.turn, axis: "w", width: 8.2, minW: 8.2, y0: 0.28, rise: FLOOR - 0.28, bare: true, tone: "patio" } satisfies Stair,
  ],
};

// ------------------------------------------------------------------------------- outfield: wall, bleachers, videoboard, right field building
const O = 7; // 25th Avenue
const N = frame(O, -344.6, -594.2, O); // a runs north along the sidewalk, b = 0 is the street face, the field is toward -b
const S1 = 27, STAIR = 36.5, TOWER = 41.5, NORTH = 79; // south brick block, stair mouth, gate tower, metal clad hall
const FIELD = -21.2, DECK = 9.0, STREET = 1.45, ROOF2 = 12.8;

const rfVolumes: Volume[] = [
  // brick block at the Jess Neely corner under the open patio, and the same storeys behind the stair and hall
  block(N, [0, S1], [-15.2, 0], -0.4, DECK, { facade: "brick_rec", floors: 2, roofColor: "membrane" }),
  block(N, [S1, STAIR], [-15.2, -13.2], -0.4, DECK, { facade: "brick_rec", floors: 2, roofColor: "membrane" }),
  block(N, [STAIR, TOWER], [-15.2, 0.35], -0.4, 13.6, { facade: "brick_rec", floors: 2, roofColor: "stadiumCharcoal" }),
  block(N, [TOWER, NORTH], [-15.2, 0], -0.4, ROOF2, { solidWall: "stadiumFrosted", roofColor: "membrane" }),
  block(N, [STAIR - 0.3, STAIR + 13.5], [-11.6, -0.5], 13.6, 17.4, { solidWall: "stadiumCharcoal", roofColor: "stadiumCharcoal" }),
];
const cap = (a: Pt, b: Pt, y: number) => box(N, a, b, y, y + 0.16, "recStone");
const UPPER = 11; // south end of the upper deck, which runs on over the open concourse
const slits = [58, 62.4, 66.8, 71.2, 75.6];
// Seats over the outfield wall: seven rows up to the patio level, then an upper deck over the hall.
const seatFront: Pt[] = onWorld([[0.6, FIELD + 0.5], [NORTH, FIELD + 0.5]]);
const upperFront: Pt[] = onWorld([[UPPER, -14.6], [NORTH, -14.6]]);
function onWorld(points: Pt[]): Pt[] { // frame N back to world meters
  const s = Math.sin(O * Math.PI / 180), c = Math.cos(O * Math.PI / 180);
  return points.map(([a, b]) => [-344.6 + a * s + b * c, -594.2 + a * c - b * s]);
}
const rfSlabs: Slab[] = [
  // patio parapet, its coping, and the brick field wall with the concourse slot
  box(N, [0, S1], [-0.35, 0], DECK, DECK + 1.05, "recBrick"), cap([0, S1], [-0.4, 0.06], DECK + 1.05),
  ...[[FIELD, -3.5], [-1.3, 0]].flatMap((b) => [box(N, [0, 0.35], b as Pt, DECK, DECK + 1.05, "recBrick"), cap([-0.06, 0.4], b as Pt, DECK + 1.05)]), // gap at the outside stair
  box(N, [0, NORTH], [FIELD, FIELD + 0.5], -0.4, 6.1, "recBrick"), cap([0, NORTH], [FIELD - 0.06, FIELD + 0.56], 6.1),
  box(N, [8, 64], [FIELD - 0.03, FIELD + 0.02], 4.0, 5.2, "stadiumGlass"),
  box(N, [0, 0.45], [FIELD, -15.2], -0.4, DECK, "recBrick"), box(N, [NORTH - 0.45, NORTH], [FIELD, -15.2], -0.4, DECK, "recBrick"),
  ...stand(O, seatFront, { rows: 7, tread: 0.82, rise: 0.4, front: 6.6, foot: 5.6, step: "rowConcrete", seat: "hawkSeat", seatHeight: 0.42, seatDepth: 0.4, aisle: 1.3, section: 9.5 }),
  // upper deck over the concourse and the hall, on pale columns with a dark fascia
  ...stand(O, upperFront, { rows: 8, tread: 0.82, rise: 0.42, front: ROOF2 + 0.1, foot: ROOF2 - 0.4, step: "rowConcrete", seat: "hawkSeat", seatHeight: 0.42, seatDepth: 0.4, aisle: 1.3, section: 9 }),
box(N, [UPPER, NORTH], [-14.85, -14.6], ROOF2 - 0.7, ROOF2 + 1.0, "stadiumCharcoal"),
  ...[UPPER + 0.5, 16, 23, 30, 36].map((a) => box(N, [a - 0.25, a + 0.25], [-14.2, -13.7], DECK, ROOF2 - 0.3, "recUnit")),
  ...[UPPER + 0.5, 16, 23, 30].map((a) => box(N, [a - 0.2, a + 0.2], [-8.7, -8.3], DECK, ROOF2 - 0.3, "recUnit")),
  // landing at the south end of the upper deck, for the stair up from the patio
  box(N, [UPPER - 1.8, UPPER], [-14.6, -11.4], ROOF2 - 0.5, ROOF2 + 0.1, "rowConcrete"),
  box(N, [UPPER - 1.8, UPPER], [-11.5, -11.4], ROOF2 + 0.1, ROOF2 + 1.1, "recIron"), box(N, [UPPER - 1.8, UPPER], [-14.6, -14.5], ROOF2 + 0.1, ROOF2 + 1.1, "recIron"),
  box(N, [UPPER, TOWER], [-14.6, -8.0], ROOF2 - 0.7, ROOF2 - 0.4, "stadiumCharcoal"),
  // thin dark roof over the back of the upper deck, further down
  // open steel pergola over the patio and the stair: edge beams with slats between them
  ...[-7.6, -4.4, -1.4].map((b) => box(N, [3, STAIR + 0.5], [b - 0.17, b + 0.17], 13.6, 14.15, "stadiumCharcoal")),
  ...Array.from({ length: 24 }, (_, i) => box(N, [3 + i * 1.45, 3.22 + i * 1.45], [-7.6, -1.4], 13.75, 14.1, "stadiumCharcoal")),
  box(N, [STAIR + 13.5, NORTH - 1], [-11.6, -0.4], 18.3, 18.7, "stadiumCharcoal"),
  ...[56, 62, 68, 74, 77.5].map((a) => box(N, [a - 0.14, a + 0.14], [-1.0, -0.72], ROOF2, 18.3, "recIron")),
  box(N, [STAIR + 13.5, NORTH], [-0.12, -0.04], ROOF2, ROOF2 + 1.1, "recIron"),
  ...[7, 14, 21, 28].flatMap((a) => [-7.6, -1.4].map((b) => box(N, [a - 0.16, a + 0.16], [b - 0.16, b + 0.16], DECK, 13.7, "recIron"))),
  box(N, [13.5, 22], [-12.6, -9.4], DECK, 11.9, "stadiumCharcoal"), // concourse bar
  box(N, [13.5, 22], [-9.2, -8.7], DECK, DECK + 1.1, "woodOrange"),
  // the grand stair's side walls
  box(N, [S1 - 0.4, S1], [-13.2, 0], -0.4, DECK + 1.05, "recBrick"), box(N, [STAIR, STAIR + 0.4], [-13.2, 0], -0.4, 13.6, "recBrick"),
  box(N, [S1, STAIR], [-13.2, 0.2], -0.4, STREET + 0.03, "patio"), // floor of the stair mouth
  ...[[S1, S1 + 0.8], [STAIR - 0.8, STAIR]].flatMap((a) => Array.from({ length: 12 }, (_, i) => box(N, a as Pt, [-13.2 + i * 1.1, -12.1 + i * 1.1], -0.4, DECK + 0.1 - i * 0.62, "recBrick"))),
  box(N, [TOWER - 1.4, TOWER - 0.1], [0.3, 0.58], 6.1, 13.5, "hawkGold"), // gold blade sign
  // full height glass slot between the gate tower and the metal wall
  box(N, [TOWER + 0.1, TOWER + 4.3], [0, 0.14], STREET + 0.4, ROOF2 - 0.2, "stadiumGlass"),
  ...[0.1, 2.2, 4.3].map((d) => box(N, [TOWER + d - 0.07, TOWER + d + 0.07], [0, 0.22], STREET + 0.2, ROOF2 - 0.1, "recIron")),
  ...[STREET + 0.4, 5.4, 9.0].map((y) => box(N, [TOWER + 0.1, TOWER + 4.3], [0, 0.22], y, y + 0.16, "recIron")),
  // roll-up door from the pitching lab to the field
  box(N, [66, 73], [FIELD - 0.06, FIELD + 0.02], 2.9, 5.6, "recIron"),
  // gates folded back at the foot of the stair
  ...[S1 + 0.2, S1 + 3.3, STAIR - 3.3, STAIR - 0.2].map((a) => box(N, [a - 0.12, a + 0.12], [-0.4, -0.1], 0, STREET + 3.2, "recIron")),
  box(N, [S1, STAIR], [-0.35, -0.15], STREET + 3.0, STREET + 3.2, "recIron"),
  // bronze jambs of the tall slots in the metal wall
  ...slits.flatMap((a) => [box(N, [a - 0.55, a + 0.55], [0, 0.06], 2.4, ROOF2 - 0.3, "recIron"), box(N, [a + 0.55, a + 0.75], [0, 0.28], 2.2, ROOF2, "stadiumGold")]),
  box(N, [TOWER, NORTH], [-0.05, 0.12], ROOF2 - 0.1, ROOF2 + 0.25, "stadiumCharcoal"),
  ...Array.from({ length: 62 }, (_, i) => TOWER + 0.3 + i * 0.6).filter((a) => a > TOWER + 4.5 && !slits.some((s) => Math.abs(s - a) < 0.8)).map((a) => box(N, [a - 0.07, a + 0.07], [0, 0.1], 2.9, ROOF2 - 0.1, "recUnit")),
  box(N, [TOWER, NORTH], [0, 0.1], 0, 2.9, "rowConcrete"),
  // outside stair on the Jess Neely side: brick under and along the flight, a sloped coping, and the landing at the patio level
  ...Array.from({ length: 16 }, (_, i) => box(N, [-3.25, -2.9], [-17.4 + i * 0.86, -17.4 + (i + 1) * 0.86], -0.6, 1.0 + i * 0.53, "recBrick")),
  box(N, [-3.25, 0], [-3.7, -0.9], -0.6, DECK - 0.03, "recBrick"), box(N, [-3.25, -2.9], [-3.7, -0.9], DECK, DECK + 1.05, "recBrick"), box(N, [-3.25, 0], [-1.25, -0.9], DECK, DECK + 1.05, "recBrick"),
];
const rfWindows: FeatureWindow[] = [
  ...[0, 1, 2, 3, 4, 5].flatMap((i) => [1.9, 5.5].map((y) => pane(N, 4.6 + i * 3.5, 0, "+b", y, 1.9, 2.3, { columns: 2, trim: 0.1, trimTone: "recIron", glassTone: "stadiumGlass" }))),
  pane(N, (STAIR + TOWER) / 2, 0.35, "+b", STREET + 0.35, 2.9, 5.2, { columns: 2, trim: 0.14, trimTone: "stadiumGold", glassTone: "bcmAmber" }),
  pane(N, 0, -17.8, "-a", 0.4, 2.6, 3.4, { columns: 1, trim: 0.12, trimTone: "recIron", glassTone: "recIron" }),
];
const rfSigns: FittedSign[] = [
  ...[14, 26, 38, 50, 62, 74].map((a) => ({ ...veeSign({ u: N.at(a, -14.92)[0], w: N.at(a, -14.92)[1], y0: ROOF2 - 0.4, height: 1.0, axis: "w", flip: true }), turn: N.turn })),
  letters(N, STAIR - 0.06, -5.0, "-a", 9.6, 8.6, 3.0, "VandyBoys", { fg: "#f6f3ea" }),
  letters(N, 26.5, -1.2, "+b", 14.2, 11.5, 1.35, "HAWKINS FIELD"),
  letters(N, TOWER - 0.75, 0.62, "+b", 6.2, 1.2, 7.2, "GATE1", { layout: "stacked", fg: "#17191d", bg: "#cfae52", fontScale: 0.8 }),
  letters(N, 13.5, 0.06, "+b", DECK - 1.0, 9, 0.7, "HOME OF THE VANDYBOYS"),
];

// Wall: dark pads with a yellow line all the way round, 10.7 m tall in the left field corner.
const high = HAWKINS_WALL.slice(0, 5), low = HAWKINS_WALL.slice(4);
const wall: Slab[] = [
  ...wallAlong(O, low, 0.4, -0.3, 2.75, "hawkWall"), ...wallAlong(O, low, 0.46, 2.75, 2.9, "recYellow"),
  ...wallAlong(O, offsetLine(high, 2.2), 0.5, -0.3, 3.2, "hawkWall"), ...wallAlong(O, offsetLine(high, 2.2), 0.5, 3.2, 10.7, "hawkTeal"),
  ...wallAlong(O, offsetLine(high, 2.2), 0.56, 10.7, 10.9, "recYellow"),
];
// Bleachers in left center, six shallow aluminium rows that end level with the plaza behind them.
const LEFT_CENTER: Pt[] = [[-367.6, -497.2], [-370.6, -491.6], [-380.6, -481.9], [-393.9, -474.1], [-404.0, -469.6]];
const bleachers = stand(O, offsetLine(LEFT_CENTER, 0.6), { rows: 6, tread: 0.95, rise: 0.17, front: 2.1, step: "rowConcrete", seat: "recBench", seatHeight: 0.4, seatDepth: 0.35, aisle: 1.3, section: 10 });
// Batter's eye in dead center.
const eye: Slab[] = [
  ...wallAlong(O, [[-365.4, -499.4], [-358.4, -514.6]], 0.8, 0, 9.4, "hawkTeal"),
  ...wallAlong(O, [[-364.4, -498.9], [-357.4, -514.1]], 1.6, 0, 8.9, "recIron"),
];
// Videoboard over the outfield plaza, facing the plate: brick piers, the board, a lettered crown and the V.
const V = frame(O, -389.5, -461.5, 221); // a faces the plate, b runs along the board
const board: Slab[] = [
  ...[-10.5, -7.5, -4.5, -1.5, 1.5, 4.5, 7.5, 10.5].flatMap((b) => [
    box(V, [-0.8, 0.8], [b - 0.55, b + 0.55], 0, 6.2, "recBrick"), box(V, [-0.95, 0.95], [b - 0.7, b + 0.7], 6.2, 6.5, "recStone"),
  ]),
  box(V, [-0.9, 0.7], [-10.6, 10.6], 8.0, 18.6, "stadiumCharcoal"), box(V, [0.7, 0.85], [-10.1, 10.1], 8.6, 18.0, "stadiumScreen"),
  ...[-7.5, -1.5, 1.5, 7.5].map((b) => box(V, [-0.4, 0.2], [b - 0.3, b + 0.3], 6.2, 8.1, "recIron")),
  box(V, [-0.2, 0.2], [-9, 9], 18.6, 18.9, "recIron"),
];
const boardSigns: FittedSign[] = [
  letters(V, 0.3, 0, "+a", 18.9, 19, 2.6, "HAWKINS FIELD", { twoSided: true, fontScale: 1.25 }),
  letters(V, 0.95, -3.2, "+a", 12.6, 12, 3.6, "VANDYBOYS", { fg: "#dccb93" }),
  letters(V, 0.95, 0, "+a", 9.0, 19, 2.4, "1 2 3 4 5 6 7 8 9   R H E", { fg: "#f4f1e6" }),
  { ...veeSign({ u: V.at(0.95, 6.6)[0], w: V.at(0.95, 6.6)[1], y0: 12.4, height: 4.4, axis: "u" }), turn: V.turn },
  letters(V, -1.0, 0, "-a", 11, 16, 4.2, "VandyBoys"),
];
const wallSigns: FittedSign[] = [ // distances, painted on the pads
  ...([[0.55, 0, "310"], [0.5, 3, "375"], [0.5, 6, "400"], [0.5, 9, "330"]] as const).map(([t, i, text]) => {
    const { f, length } = runs(O, low)[i]!;
    return letters(f, (t - 0.5) * length, 0.28, "+b", 0.45, 5.2, 2.0, text, { fg: "#e8c64a" });
  }),
];

const outfieldPaving: Pavement[] = [
  // Level deck behind the bleachers. The ground drops to field level at the center field end, which left a pit between seats and plaza.
  { y: 2.93, tone: "patio", foundation: true, points: onGrid(O, [...offsetLine([[-367.6, -497.2], [-370.6, -491.6], [-380.6, -481.9], [-393.9, -474.1], [-404.0, -469.6]], 6.2), [-399, -457], [-384, -458], [-371, -468], [-360, -480], [-355, -490], [-357, -495]]) },
  // plaza behind the bleachers, then the wide ramp down to 25th Avenue
  { tone: "patio", points: onGrid(O, [[-404, -466], [-398, -455], [-384, -455.5], [-371, -466], [-359, -480], [-350, -487], [-354, -496], [-363, -492], [-371, -483], [-384, -474], [-396, -467.4]]) },
  { tone: "patio", points: onGrid(O, [[-359, -480], [-350.5, -485], [-344, -498], [-338.6, -511], [-332.6, -521], [-331.6, -531], [-336.6, -531], [-341, -517], [-347, -503], [-354, -492]]) },
  // front walk along 25th Avenue and round the corner to Jess Neely
  { tone: "patio", points: [N.at(-10, -16), N.at(-10, 6.5), N.at(80, 6), N.at(80, 0), N.at(0, 0), N.at(0, -16)] },
  { tone: "mulch", points: [N.at(2, 0.4), N.at(2, 3.4), N.at(24, 3.4), N.at(25.5, 0.4)] },
  { tone: "mulch", points: onGrid(O, [[-372.8, -592], [-366.4, -581], [-365.4, -593.4]]) },
];
const shrub = (a: number, b: number, s = 1) => { const [u, w] = N.at(a, b); return { u, w, size: [1.5 * s, 1.1 * s, 1.5 * s] as [number, number, number] }; };

const railing = (points: Pt[], y: number): Fence => ({ points, height: 1.0, pitch: 0.4, y, tone: "recIron" });
export const HAWKINS_OUTFIELD: Massing = {
  grid: O, baseH: 0,
  volumes: rfVolumes,
  slabs: [...rfSlabs, ...wall, ...bleachers, ...eye, ...board, ...floodlight(frame(O, -345.2, -508.5, 175), 0, 0, 32), ...floodlight(frame(O, -375.5, -473.5, 140), 0, 0, 32), ...floodlight(frame(O, -410.5, -463.5, 100), 0, 0, 32)],
  stairs: [
    // the grand stair up to the patio, in two flights with a landing, and the outside stair on the Jess Neely side
    { u: N.at((S1 + STAIR) / 2, -5.6)[0], w: N.at((S1 + STAIR) / 2, -5.6)[1], turn: N.turn, axis: "w", width: 9.3, minW: 9.3, y0: STREET, rise: 3.75, tread: 0.27, risers: 21, landing: 1.2, bare: true, rails: true, tone: "patio" },
    { u: N.at((S1 + STAIR) / 2, -13.2)[0], w: N.at((S1 + STAIR) / 2, -13.2)[1], turn: N.turn, axis: "w", width: 9.3, minW: 9.3, y0: STREET + 3.75, rise: DECK - STREET - 3.75, tread: 0.29, risers: 21, landing: 1.6, bare: true, rails: true, tone: "patio" },
    { u: N.at(-1.45, -3.6)[0], w: N.at(-1.45, -3.6)[1], turn: N.turn, axis: "w", flip: true, width: 2.7, minW: 2.7, y0: 0.45, rise: DECK - 0.45, tread: 0.29, risers: 47, landing: 0.5, bare: true, rails: true, tone: "patio" },
    // from the patio to the upper deck
    { u: N.at(UPPER - 1.8, -13.4)[0], w: N.at(UPPER - 1.8, -13.4)[1], turn: N.turn, flip: true, width: 1.9, minW: 1.9, y0: DECK, rise: ROOF2 + 0.1 - DECK, tread: 0.28, risers: 22, landing: 0.4, bare: true, rails: true, tone: "patio" },
  ],
  beams: [{ from: [...N.at(-3.07, -17.4), 1.5], to: [...N.at(-3.07, -3.5), DECK + 1.0], width: 0.5, depth: 0.9, tone: "recBrick" }, { from: [...N.at(-3.07, -17.4), 2.0], to: [...N.at(-3.07, -3.5), DECK + 1.5], width: 0.62, depth: 0.14, tone: "recStone" }],
  featureWindows: rfWindows,
  signs: [...rfSigns, ...boardSigns, ...wallSigns],
  fences: [railing([N.at(NORTH - 0.2, -15), N.at(NORTH - 0.2, -0.2)], ROOF2)],
  pavements: outfieldPaving,
  patioTables: [[4, -4.0], [6.5, -9.2], [21.5, -4.2], [24, -6.4], [9.5, -3.6]].map(([a, b]) => { const [u, w] = N.at(a!, b!); return { u, w, y: DECK, tone: "recIron" as const, square: true as const, shade: "teal" as const }; }),
  shrubs: [
    ...[3, 6, 9, 12, 15, 18, 21, 24].map((a, i) => shrub(a, 1.9, i % 2 ? 0.8 : 1.1)),
    ...[[-2.5, -23.5], [1.5, -24.5], [5, -24]].map(([a, b]) => shrub(a!, b!, 1)),
  ],
  doors: [
    { name: "Hawkins Field Gate 1", u: N.at((STAIR + TOWER) / 2, 0.4)[0], w: N.at((STAIR + TOWER) / 2, 0.4)[1], turn: N.turn, axis: "w", y: STREET + 0.2, width: 2.2, height: 2.6, storefront: "double" },
  ],
};
