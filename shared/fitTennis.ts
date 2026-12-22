import type { Fence, GroundPaint, Massing, Slab } from "./buildingSpecs";
import { block, box, floodlight, frame, letters, paintLine, paintRect, pane, stand, type Frame, type Pt } from "./sportsKit";
import { gridPoint } from "./grid";
import { veeSign } from "./veeMark";

// Tennis: the Currey indoor center (way/544413697) and the outdoor courts north of it, finished (the aerials of October 2025 show the
// court site cleared and terraced for the rebuild; Vanderbilt announced twelve courts, a courtyard, fan seating and a videoboard).
// The hall comes from Google Earth 3D and 2022 lidar. The court layout is an estimate: twelve courts fitted to the retaining walls.
const G = 6.2;
const F = frame(G, 0, 0, G); // a = u (north), b = w (east)

const hall: Slab[] = [
  // white metal siding of the west gable end over a brick base, brick piers on the east end
  ...Array.from({ length: 6 }, (_, i) => box(F, [-797 + i * 7.4, -796.1 + i * 7.4], [-278.2, -277.5], 0, 8.6, "recBrick")),
  box(F, [-797, -759], [-355.3, -355.0], 0, 4.2, "recBrick"),
  // north range: brick buttresses with stone caps between the high windows, and rows of solar panels on its roof
  ...[-354, -346, -324.5, -316.5, -308.5, -300.5, -292.5, -285].map((w) => box(F, [w > -320 ? (w > -305 ? -757.1 : -755.1) : -752.2, w > -320 ? (w > -305 ? -756.1 : -754.1) : -751.2], [w - 0.6, w + 0.6], 0, 8.4, "recBrick")),
  ...[-354, -346, -324.5, -316.5, -308.5, -300.5, -292.5, -285].map((w) => box(F, [w > -320 ? (w > -305 ? -757.2 : -755.2) : -752.3, w > -320 ? (w > -305 ? -755.9 : -753.9) : -751.0], [w - 0.75, w + 0.75], 8.4, 8.8, "recStone")),
  ...[[-353.5, -341.5], [-325, -314], [-302, -293]].flatMap(([w0, w1]) => [-758.4, -756.6].map((u) => box(F, [u, u + 1.5], [w0!, w1!], 9.0, 9.12, "recScreen"))),
  box(F, [-742.4, -741.8], [-338.3, -327.7], 9.8, 10.6, "recStone"), box(F, [-753, -742], [-338.4, -337.9], 9.8, 10.6, "recStone"), box(F, [-753, -742], [-328.1, -327.6], 9.8, 10.6, "recStone"),
  box(F, [-742.1, -740.3], [-336.4, -329.6], 4.2, 4.45, "recIron"), // entrance canopy
  ...[-336.2, -329.8].map((w) => box(F, [-740.6, -740.45], [w - 0.08, w + 0.08], 0, 4.2, "recIron")),
];

// Courts: two rows of six, ends to the north and south, with a raised viewing walk between the rows.
const C = frame(G, -398.6, -650.5, 7.2); // a runs north, b east
const PITCH = 15.4, HALF_L = 11.885, HALF_W = 5.485, SINGLES = 4.115, SERVICE = 6.4, ROW = 20.6, WALK = 3.2;
const cols = Array.from({ length: 6 }, (_, i) => (i - 2.5) * PITCH);
const EDGE_B = 47.2, EDGE_A = 37.6;
const L = 0.09;
const court = (a: number, b: number): GroundPaint[] => {
  const line = (p: Pt, q: Pt) => paintLine(C, [a + p[0], b + p[1]], [a + q[0], b + q[1]], L, "recLine", 2);
  return [
    paintRect(C, [a - HALF_L, a + HALF_L], [b - HALF_W, b + HALF_W], "courtBlue", 0),
    ...[-1, 1].flatMap((s) => [
      line([-HALF_L, s * HALF_W], [HALF_L, s * HALF_W]), line([-HALF_L, s * SINGLES], [HALF_L, s * SINGLES]),
      line([s * HALF_L, -HALF_W], [s * HALF_L, HALF_W]), line([s * SERVICE, -SINGLES], [s * SERVICE, SINGLES]), line([s * HALF_L, 0], [s * (HALF_L - 0.3), 0]),
    ]),
    line([-SERVICE, 0], [SERVICE, 0]),
  ];
};
/** Box on the ground under it (the courts follow the terrain). */
const ground = (f: Frame, a: Pt, b: Pt, h: number, tone: Slab["tone"], rise?: number): Slab => {
  const { u, w, turn } = box(f, a, b, 0, h, "patio");
  return { u, w, turn, h, tone, onGround: true, ...(rise === undefined ? {} : { rise }) };
};
const net = (a: number, b: number): Slab[] => [
  ground(C, [a - 0.02, a + 0.02], [b - 6.2, b + 6.2], 0.84, "recIron", 0.08), ground(C, [a - 0.03, a + 0.03], [b - 6.2, b + 6.2], 0.08, "recLine", 0.9),
  ...[-6.4, 6.4].map((d) => ground(C, [a - 0.05, a + 0.05], [b + d - 0.05, b + d + 0.05], 1.1, "recIron")),
];
const fence = (points: Pt[]): Fence => ({ points: points.map(([a, b]) => C.at(a, b)), height: 3.0, pitch: 0.75, tone: "recIron" });
const screens: Slab[] = [ // dark windscreens, in short panels that follow the ground
  ...[-EDGE_A, EDGE_A].flatMap((a) => Array.from({ length: 24 }, (_, i) => ground(C, [a - 0.03, a + 0.03], [-EDGE_B + i * 3.933, -EDGE_B + (i + 1) * 3.933], 1.9, "recScreen", 0.1))),
  ...[-EDGE_B, EDGE_B].flatMap((b) => [[-EDGE_A, -WALK], [WALK, EDGE_A]].flatMap(([a0, a1]) => Array.from({ length: 9 }, (_, i) => {
    const s = (a1! - a0!) / 9;
    return ground(C, [a0! + i * s, a0! + (i + 1) * s], [b - 0.03, b + 0.03], 1.9, "recScreen", 0.1);
  }))),
];
const [ox, oz] = [-398.6, -650.5];
const world = (a: number, b: number): Pt => { const [x, z] = gridPoint(7.2, a, b); return [ox + x, oz + z]; };
const DECK = 1.5; // viewing walk above the building base's court level (courts sit about 0.9 m below the base of the hall)
const viewing: Slab[] = [
  ...cols.flatMap((b) => [
    ...stand(G, [world(-2.9, b + 5.6), world(-2.9, b - 5.6)], { rows: 3, tread: 0.8, rise: 0.4, front: DECK - 1.2, foot: -2.6, step: "rowConcrete", seat: "recBench", seatHeight: 0.4, seatDepth: 0.36, aisle: 0.9, section: 6 }),
    ...stand(G, [world(2.9, b - 5.6), world(2.9, b + 5.6)], { rows: 3, tread: 0.8, rise: 0.4, front: DECK - 1.2, foot: -2.6, step: "rowConcrete", seat: "recBench", seatHeight: 0.4, seatDepth: 0.36, aisle: 0.9, section: 6 }),
    // shade roof over the seats
    box(C, [-2.7, 2.7], [b - 5.2, b + 5.2], DECK + 3.0, DECK + 3.18, "stadiumCharcoal"),
    ...[-4.9, 4.9].map((d) => box(C, [-0.12, 0.12], [b + d - 0.12, b + d + 0.12], -2.6, DECK + 3.0, "recIron")),
  ]),
];
const B = frame(G, ...world(EDGE_A - 0.6, 24), 187.2); // videoboard at the Jess Neely end, facing the courts
const board: Slab[] = [
  ...[-3.4, 3.4].map((b) => box(B, [-0.25, 0.25], [b - 0.25, b + 0.25], -2.6, 4.5, "recBrick")),
  box(B, [-0.3, 0.3], [-5, 5], 4.4, 9.6, "stadiumCharcoal"), box(B, [0.3, 0.36], [-4.7, 4.7], 4.7, 9.3, "stadiumScreen"),
];

export const TENNIS_CENTER: Massing = {
  grid: G, baseH: 0,
  volumes: [
    { u: [-797, -759], w: [-355, -278], eave: 8.8, roof: "gable", ridge: 5.9, ridgeAlong: "w", smoothRoof: true, solidWall: "white", roofColor: "recTeal", gableTone: "white" },
    block(F, [-759, -752.6], [-355, -319.3], -0.3, 8.9, { facade: "brick_rec", floors: 1, roofColor: "membrane" }),
    block(F, [-759, -756.4], [-319.3, -279], -0.3, 8.7, { facade: "brick_rec", floors: 1, roofColor: "membrane" }),
    block(F, [-753, -742], [-338, -328], -0.3, 10.2, { facade: "brick_rec", floors: 2, roofColor: "membrane" }),
    block(F, [-797, -759], [-278.6, -278], -0.3, 6.4, { facade: "brick_rec", floors: 1, roofColor: "slate" }),
  ],
  slabs: [
    ...hall, ...[-1, 1].flatMap((s) => cols.flatMap((b) => net(s * ROW, b))), ...screens, ...viewing, ...board,
    ...[-1, 1].flatMap((s) => [-46.4, -15.4, 15.4, 46.4].flatMap((b) => floodlight(C, s * 5.0, b, 11.5, -3, 0.1))),
    ...[-1, 1].flatMap((s) => cols.slice(1).map((b) => ground(C, [s * ROW - 0.9, s * ROW + 0.9], [b - PITCH / 2 - 0.2, b - PITCH / 2 + 0.2], 0.45, "woodOrange"))),
  ],
  featureWindows: [
    pane(F, -742, -333, "+a", 1.0, 4.2, 3.0, { columns: 4, trimTone: "recIron", glassTone: "stadiumGlass" }),
    pane(F, -742, -333, "+a", 5.8, 4.2, 3.2, { columns: 4, trimTone: "recIron", glassTone: "stadiumGlass" }),
    ...[-350, -342, -320.8].map((w) => pane(F, -752.6, w, "+a", 5.2, 4.6, 2.2, { columns: 3, trimTone: "recStone", glassTone: "stadiumGlass" })),
    ...[-312.5, -304.5, -296.5, -288.7].map((w) => pane(F, -756.4, w, "+a", 5.2, 4.6, 2.2, { columns: 3, trimTone: "recStone", glassTone: "stadiumGlass" })),
  ],
  signs: [
    letters(F, -778, -355.12, "-b", 7.2, 15, 1.2, "VANDERBILT COMMODORES", { fg: "#1b2536" }),
    veeSign({ u: -778, w: -355.14, y0: 8.8, height: 3.0, axis: "w", flip: true }),
    letters(F, -741.7, -333, "+a", 4.56, 6.4, 0.75, "TENNIS CENTER", { fg: "#1a1a1c", bg: "#e9e4d6" }),
    letters(B, 0.42, 0, "+a", 5.0, 9, 3.8, "VANDY\nTENNIS", { fg: "#dccb93" }),
  ],
  fences: [
    fence([[-WALK, -EDGE_B], [-EDGE_A, -EDGE_B], [-EDGE_A, EDGE_B], [-WALK, EDGE_B]]), fence([[WALK, -EDGE_B], [EDGE_A, -EDGE_B], [EDGE_A, EDGE_B], [WALK, EDGE_B]]),
  ],
  groundPaint: [
    // green surround laid between the courts, not under them, so the two never shimmer from the air
    ...[[-EDGE_A, -ROW - HALF_L], [HALF_L - ROW, ROW - HALF_L], [ROW + HALF_L, EDGE_A]].map((a) => paintRect(C, a as Pt, [-EDGE_B, EDGE_B], "courtGreen", 0)),
    ...[-1, 1].flatMap((s) => [-EDGE_B, ...cols.map((b) => b + HALF_W)].map((b, i) => paintRect(C, [s * ROW - HALF_L, s * ROW + HALF_L], [b, i < cols.length ? cols[i]! - HALF_W : EDGE_B], "courtGreen", 0))),
    ...[-1, 1].flatMap((s) => cols.flatMap((b) => court(s * ROW, b))),
  ],
  pavements: [
    { tone: "patio", points: [C.at(-WALK, -EDGE_B - 4), C.at(WALK, -EDGE_B - 4), C.at(WALK, EDGE_B + 9), C.at(-WALK, EDGE_B + 9)] }, // walk between the rows, out to 25th
    { tone: "patio", points: [F.at(-742, -352), F.at(-734.5, -352), F.at(-734.5, -312), F.at(-753, -312), F.at(-753, -327), F.at(-742, -327)] }, // courtyard at the hall
  ],
  doors: [{ name: "Currey Tennis Center", u: -741.95, w: -333, axis: "u", y: 0.95, width: 2.2, height: 2.6, storefront: "double" }],
};
