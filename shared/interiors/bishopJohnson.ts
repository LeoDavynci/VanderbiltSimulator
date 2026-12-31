// The gallery of the Bishop Joseph Johnson Black Cultural Center: the L-shaped hallway around the courtyard. There is no floor plan.
// The glass lines come from the footprint (shared/fitBishopJohnson.ts), the layout and finishes from one private 2021 photo sphere taken
// at the inside corner. True north is up. Coordinates are centimeters from (u -61, w 262).
// Seen: slate tile, pilasters, columns, glazing, niche, drinking fountain, recessed door wall, benches, plant, entry window.
// Guessed: distances to about 0.3 m and what hangs in the far bays. All art here is made up. The house, offices and
// rooms of the south wing are shut doors.
import type { InteriorPlan, PlanBackdrop, PlanBeam, PlanFixture, PlanOpening, PlanPoint, PlanPrism, PlanRect, PlanTube, PlanWall } from "../interiorPlan";

type Color = PlanFixture["color"];
const cream: Color = [0.88, 0.84, 0.72, 1], white: Color = [0.93, 0.92, 0.88, 1], navy: Color = [0.12, 0.17, 0.23, 1], sill: Color = [0.1, 0.13, 0.17, 1];
const bronze: Color = [0.3, 0.27, 0.24, 1], black: Color = [0.06, 0.06, 0.065, 1], steel: Color = [0.6, 0.62, 0.63, 1], oak: Color = [0.58, 0.31, 0.14, 1];
const leather: Color = [0.36, 0.17, 0.12, 1], frame: Color = [0.13, 0.08, 0.06, 1], grout: Color = [0.27, 0.27, 0.27, 1], lamp: Color = [1, 0.96, 0.86, 1];
const SLATE: readonly Color[] = [[0.17, 0.19, 0.22, 1], [0.21, 0.23, 0.26, 1], [0.25, 0.26, 0.27, 1], [0.2, 0.19, 0.19, 1], [0.27, 0.215, 0.185, 1], [0.245, 0.185, 0.17, 1], [0.225, 0.215, 0.195, 1]];

/** Meters: ceiling, soffit over the recess, niche head, window sill, slate tile. */
const CEILING = 2.7, SOFFIT = 2.45, NICHE = 2.35, SILL = 0.45, TILE = 30;
const T = 20, BAY = 160;
// Wall middles. The glass stands on `glass` (north leg, x) and `south` (south leg, y); columns stand 40 cm inside it.
const W = { west: 120, glass: 395, south: 2105, pier: 2330, recess: 2450, east: 1530, end: 1340 } as const;
const COLUMN = { north: 345, south: 2155, size: 0.17 } as const;

const box = (rect: PlanRect, y: number, top: number, color: Color, surface: PlanFixture["surface"] = "detail"): PlanFixture => ({ rect, y, h: top - y, color, surface });
const row = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "x", at, from, to, t: T, openings });
const column = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "y", at, from, to, t: T, openings });
const gap = (a: number, b: number): PlanOpening => ({ kind: "open", a, b });
const shut = (a: number, b: number): PlanOpening => ({ kind: "shut", a, b });
const steps = (from: number, to: number, step: number): number[] => Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

const walls: PlanWall[] = [
  // North leg: the way to the house, the picture wall with the fountain alcove, the glass.
  row(90, W.west, W.glass, shut(178, 334)), column(W.west, 90, 1850), row(1850, 50, W.west), column(50, 1850, 2010), row(2010, 50, W.west), column(W.west, 2010, W.pier),
  column(W.glass, 90, W.south, gap(110, W.south - 10)),
  // South leg: glass and door, the pier line with the niche, the recessed wall of doors, the entry window.
  row(W.south, W.glass, 1350, gap(405, W.end)), { ...row(W.south, 1350, W.east, { kind: "exit", name: "Gallery door", a: 1395, b: 1505, out: "top", glazed: true }), height: CEILING },
  row(W.pier, W.west, 410, gap(170, 310)), column(160, W.pier, 2430), row(2430, 160, 320), column(320, W.pier, 2430),
  column(410, W.pier, W.recess), row(W.recess, 410, W.end, shut(555, 645), shut(660, 750), shut(1225, 1315)), column(W.end, W.pier, W.recess),
  row(W.pier, W.end, W.east), column(W.east, W.south, W.pier, gap(2130, 2305)),
];

/** Glass from the sill to the ceiling on a low wall with a dark ledge. It runs along x or y at `at`, with the room on side `inside`. */
function glazing(along: "x" | "y", at: number, inside: 1 | -1, a: number, b: number, low: number, deep: number, panes: number): PlanFixture[] {
  const part = (p: number, q: number, near: number, far: number, y: number, top: number, color: Color, surface?: PlanFixture["surface"]): PlanFixture => {
    const [c, d] = inside > 0 ? [at + near, at + far] : [at - far, at - near];
    return box(along === "x" ? [p, q, c, d] : [c, d, p, q], y, top, color, surface);
  };
  const pitch = (b - a) / panes, bar = (p: number): PlanFixture => part(p - 3, p + 3, -5, 5, low, CEILING, bronze);
  return [
    part(a, b, -T / 2, deep, 0, low - 0.03, cream, "solid"), part(a, b, -T / 2, deep + 3, low - 0.03, low, sill, "solid"), part(a, b, deep, deep + 1.5, 0, 0.1, navy),
    part(a, b, -1, 1, low, CEILING, [0.85, 0.9, 0.92, 1], "glass"), part(a, b, -5, 5, low, low + 0.06, bronze), part(a, b, -5, 5, CEILING - 0.08, CEILING, bronze),
    ...steps(0, panes, 1).map((i) => bar(a + i * pitch)),
  ];
}

const columnsNorth = steps(130, 2050, BAY), columnsSouth = steps(440, 1240, BAY);
/** Pilasters stand opposite the columns up to the fountain, then one on each side of it. */
const PILASTERS: readonly (readonly [number, number])[] = [...columnsNorth.filter((y) => y < 1800).map((y) => [y - 17, y + 17] as const), [1822, 1860], [2000, 2050]];
const pilasters = PILASTERS.flatMap(([a, b]) => [box([130, 150, a, b], 0, CEILING, cream, "solid"), box([130, 152, a - 2, b + 2], 0, 0.1, navy)]);

const PALETTES: readonly (readonly [Color, Color, Color, Color])[] = [
  [[0.83, 0.62, 0.2, 1], [0.55, 0.13, 0.1, 1], [0.1, 0.24, 0.34, 1], [0.9, 0.86, 0.76, 1]],
  [[0.12, 0.34, 0.33, 1], [0.86, 0.45, 0.16, 1], [0.94, 0.88, 0.72, 1], [0.26, 0.1, 0.2, 1]],
  [[0.9, 0.87, 0.8, 1], [0.16, 0.16, 0.18, 1], [0.7, 0.24, 0.14, 1], [0.4, 0.46, 0.5, 1]],
];
/** A framed abstract of flat color blocks on the picture wall, centred at `mid`. */
function picture(mid: number, wide: number, y: number, tall: number, n: number): PlanFixture[] {
  const [ground, a, b, c] = PALETTES[n % PALETTES.length]!, x = 130, from = mid - wide / 2, flip = n % 2 === 1;
  const block = (p: number, q: number, low: number, high: number, off: number, color: Color): PlanFixture =>
    box([x, x + off, from + wide * (flip ? 1 - q : p), from + wide * (flip ? 1 - p : q)], y + tall * low, y + tall * high, color);
  return [block(-0.06, 1.06, -0.06, 1.06, 3, frame), block(0, 1, 0, 1, 3.4, ground), block(0.08, 0.42, 0.12, 0.9, 3.8, a), block(0.34, 0.92, 0.55, 0.8, 4.2, b), block(0.55, 0.7, 0.1, 0.94, 4.6, c), block(0.62, 0.95, 0.18, 0.36, 5, a)];
}
// One picture or a column of small ones in every bay, and the large one at the corner.
const pictures = [
  ...steps(210, 1650, BAY).flatMap((y, i) => (i % 3 === 1 ? [0.85, 1.35, 1.85].flatMap((h, k) => picture(y, 34, h, 0.36, i + k)) : picture(y, i % 3 ? 70 : 84, 1.1, i % 3 ? 0.95 : 0.7, i))),
  ...picture(2190, 150, 0.85, 1.25, 4),
];

/** Mixed gray and rust slate over the grout, laid from a fixed pattern so it never changes. */
function slate([x0, x1, y0, y1]: PlanRect): PlanFixture[] {
  return steps(Math.floor(y0 / TILE), Math.ceil(y1 / TILE) - 1, 1).flatMap((j) => steps(Math.floor(x0 / TILE), Math.ceil(x1 / TILE) - 1, 1).map((i) =>
    box([Math.max(x0, i * TILE + 0.4), Math.min(x1, (i + 1) * TILE - 0.4), Math.max(y0, j * TILE + 0.4), Math.min(y1, (j + 1) * TILE - 0.4)], 0.01, 0.014, SLATE[(i * 13 + j * 29 + (i * j) % 11 + (i ^ j)) % SLATE.length]!)));
}
const floorTiles = [[130, 362, 100, 2130], [130, 1350, 2130, 2320], [420, 1330, 2320, 2440], [170, 310, 2320, 2375], [60, 130, 1860, 2000]].flatMap((r) => slate(r as unknown as PlanRect));

const benches = [640, 830].flatMap((x) => [
  ...[x, x + 72].map((a): PlanFixture => ({ ...box([a, a + 70, 2168, 2238], 0.14, SILL, leather, "solid"), seat: { faces: "bottom", rise: 0 } })),
  box([x + 4, x + 138, 2174, 2232], 0.02, 0.14, steel),
]);
const niche = [box([170, 310, 2375, 2420], 0, 0.41, oak, "solid"), box([170, 310, 2372, 2420], 0.41, SILL, [0.66, 0.38, 0.18, 1], "solid"), box([170, 310, 2370.5, 2375], 0, 0.1, navy)];
const fountain = [
  box([60, 62, 1885, 1975], 0.55, 1.05, steel), box([62, 98, 1900, 1960], 0.72, 0.9, steel, "solid"), box([66, 94, 1906, 1954], 0.9, 0.905, [0.35, 0.37, 0.38, 1]), box([62, 68, 1924, 1936], 0.9, 1.0, steel),
];
const ceilingParts = [
  // Three-lamp spots over the picture wall and the niche, and the long air slot beside the glass.
  ...[...steps(210, 1970, BAY * 2).map((y): PlanRect => [205, 225, y - 28, y + 28]), [212, 268, 2352, 2372] as const].flatMap((r) => {
    const across = r[1] - r[0] > r[3] - r[2], y = across ? NICHE : CEILING;
    return [box(r, y - 0.012, y - 0.002, black), ...[0.2, 0.8].map((f) => { const cx = across ? r[0] + 56 * f : (r[0] + r[1]) / 2, cy = across ? (r[2] + r[3]) / 2 : r[2] + 56 * f; return box([cx - 5, cx + 5, cy - 5, cy + 5], y - 0.018, y - 0.012, lamp, "glow"); })];
  }),
  ...columnsNorth.slice(1).map((y) => box([366, 374, y - BAY + 15, y - 15], CEILING - 0.008, CEILING - 0.002, black)),
  ...columnsSouth.slice(1).map((x) => box([x - BAY + 15, x - 15, 2126, 2134], CEILING - 0.008, CEILING - 0.002, black)),
];
const entry = [
  // The low wall and ledge turn the inside corner under the glass.
  box([362, 396, 2104, 2138], 0, SILL - 0.03, cream, "solid"), box([359, 396, 2104, 2141], SILL - 0.03, SILL, sill, "solid"), box([360.5, 396, 2104, 2139.5], 0, 0.1, navy),
  box([1352, 1518, 2118, 2318], 0.01, 0.016, [0.07, 0.07, 0.075, 1]), // walk-off mat
  box([150, 154, 2018, 2032], 1.5, 1.66, [0.72, 0.06, 0.05, 1]), // fire alarm on the corner pier
];

/** A square standing on one corner against the back of the niche: invented rings of warm color around a small blue heart. */
const diamond = ([[1, frame, 1], [0.94, [0.5, 0.06, 0.08, 1], 1.5], [0.7, [0.78, 0.12, 0.08, 1], 2], [0.46, [0.9, 0.36, 0.1, 1], 2.5], [0.24, [0.96, 0.7, 0.22, 1], 3], [0.1, [0.12, 0.24, 0.6, 1], 3.5]] as const)
  .map(([side, color, off]): PlanBeam => {
    const d = side * Math.SQRT1_2 / 2, y = 1.42;
    return { from: [240 - d * 100, 2420 - off, y - d], to: [240 + d * 100, 2420 - off, y + d], size: [0.02, side], color };
  });

// A leafy plant in a basket at the first bench.
const PLANT: PlanPoint = [575, 2190];
const plantTubes: PlanTube[] = [
  { from: [...PLANT, 0], to: [...PLANT, 0.3], radius: 0.13, endRadius: 0.17, color: [0.3, 0.18, 0.1, 1] }, { from: [...PLANT, 0.3], to: [...PLANT, 0.95], radius: 0.02, color: [0.3, 0.22, 0.13, 1] },
];
const leaves = steps(0, 33, 1).map((i): PlanBeam => {
  const turn = i * 2.4, y = 0.55 + (i % 9) * 0.075, near = 4 + (i % 3) * 5, far = near + 13;
  return { from: [PLANT[0] + Math.cos(turn) * near, PLANT[1] + Math.sin(turn) * near, y], to: [PLANT[0] + Math.cos(turn) * far, PLANT[1] + Math.sin(turn) * far, y - 0.03 + (i % 4) * 0.02], size: [0.07, 0.012], color: i % 3 ? [0.13, 0.3, 0.12, 1] : [0.2, 0.4, 0.16, 1] };
});

// The courtyard outside the glass: lawn, brick court, stone edge, trees, the house to the north and brick halls beyond.
function courtyard(): PlanBackdrop {
  const boxes: PlanBackdrop["boxes"][number][] = [], prisms: PlanPrism[] = [], add = (rect: PlanRect, y: number, top: number, color: Color) => boxes.push({ rect, y, h: top - y, color });
  const round = (x: number, y: number, radius: number, low: number, top: number, color: Color) => prisms.push({ points: steps(0, 9, 1).map((i): PlanPoint => [x + radius * Math.cos(i * Math.PI / 5), y + radius * Math.sin(i * Math.PI / 5)]), y: low, h: top - low, color });
  const brick: Color = [0.56, 0.3, 0.23, 1], pane: Color = [0.2, 0.27, 0.34, 1], stone: Color = [0.75, 0.71, 0.63, 1];
  add([406, 9000, -6000, 2094], -0.6, -0.4, [0.28, 0.42, 0.16, 1]); add([1541, 9000, 2094, 9000], -0.6, -0.4, [0.28, 0.42, 0.16, 1]);
  add([397, 406, 90, 2100], -0.6, 0, stone); add([397, 1541, 2094, 2103], -0.6, 0, stone); // foot of the glazed walls
  add([540, 1300, 400, 1900], -0.4, -0.38, [0.55, 0.36, 0.28, 1]); add([1380, 1520, 1500, 2094], -0.4, -0.02, stone); // court, and the walk up to the door
  add([406, 550, -160, 110], -0.6, 3.6, brick); add([550, 556, -120, 70], 0.8, 2.9, [0.86, 0.81, 0.72, 1]); // house and porch
  add([4200, 4400, -2500, 5200], -0.6, 13, brick); for (let y = -2300; y < 5000; y += 420) for (const h of [1, 4.6, 8.2]) add([4188, 4200, y, y + 210], h, h + 2, pane);
  add([700, 4200, -4400, -4200], -0.6, 11, [0.6, 0.36, 0.28, 1]); for (let x = 900; x < 4000; x += 420) for (const h of [1, 4.4, 7.8]) add([x, x + 200, -4200, -4188], h, h + 1.9, pane);
  for (const [x, y, r] of [[1450, 900, 26], [1900, 1030, 30], [1730, 1880, 32], [1220, 300, 16], [2500, 200, 24]] as const) { round(x, y, r, -0.5, 5, [0.42, 0.37, 0.31, 1]); round(x, y, r * 13, 4.2, 6.5, [0.27, 0.42, 0.15, 1]); round(x, y, r * 8, 6.5, 9, [0.35, 0.5, 0.2, 1]); }
  for (const [x, y, r] of [[620, 1990, 60], [800, 1995, 70], [1010, 1980, 65], [480, 1500, 45], [480, 1080, 50], [480, 620, 45], [1290, 1960, 60]] as const) round(x, y, r, -0.45, 0.25 + r / 200, [0.2, 0.36, 0.13, 1]);
  const sky: Color = [0.75, 0.9, 1.15, 1];
  add([9000, 9200, -6000, 9000], -2, 60, sky); add([-2000, 9000, -6200, -6000], -2, 60, sky); add([1541, 9000, 9000, 9200], -2, 60, sky);
  return { boxes, prisms, sun: [0.5, 0.4, 0.8], shade: 0.72 };
}

export const BISHOP_JOHNSON_INTERIOR: InteriorPlan = {
  slug: "bishopJohnson",
  buildingId: "way/544597161",
  entranceNames: ["gallery"], // the porch door leads into the house, which stays closed
  spawnStep: 0.9,
  grid: 83.6,
  elevation: 4200,
  storey: 3.1,
  frame: { px: [0, 0], uw: [-61, 262], pxPerM: 100, top: "-w" },
  finish: { floor: grout, ceiling: white, wall: cream, door: oak, stair: steel, rail: navy },
  glass: { tint: [0.82, 0.9, 0.93], alpha: 0.12 },
  backdrop: courtyard(),
  floors: [{
    id: "1", y: 0,
    slabs: [[110, 405, 80, 2095], [110, 1540, 2095, 2340], [400, 1350, 2340, 2460], [150, 330, 2340, 2440], [40, 110, 1840, 2020]],
    walls,
    rooms: [{ name: "Corner", at: [290, 2210] }, { name: "North gallery", at: [240, 900] }, { name: "South gallery", at: [1000, 2330] }, { name: "Gallery entry", at: [1440, 2220] }],
    lights: [...steps(250, 1850, 320).map((y) => [240, y] as const), [250, 2210], [240, 2360], [600, 2280], [900, 2280], [1200, 2280], [1440, 2220], [95, 1930]],
    hideLamps: true,
    finish: { floor: { kind: "concrete", color: grout }, ceiling: { kind: "plain", height: CEILING, color: [1.12, 1.11, 1.08, 1] }, wall: { kind: "paint", color: cream }, base: { color: navy } },
    areas: [
      { rect: [410, W.end, 2120, 2320], ceiling: { kind: "plain", height: CEILING, color: [1.12, 1.11, 1.08, 1], lights: { kind: "can", every: [1.6, 1.0] } } },
      { rect: [410, W.end, 2320, W.recess], ceiling: { kind: "plain", height: SOFFIT } },
      { rect: [160, 320, 2320, 2430], ceiling: { kind: "plain", height: NICHE } },
      { rect: [50, 130, 1850, 2010], ceiling: { kind: "tile", height: SOFFIT } },
    ],
    columns: [...columnsNorth.map((y): PlanPoint => [COLUMN.north, y]), ...columnsSouth.map((x): PlanPoint => [x, COLUMN.south])].map((at) => ({ at, size: COLUMN.size, round: true, color: white })),
    fixtures: [
      ...floorTiles, ...glazing("y", W.glass, -1, 110, W.south, SILL, 33, 25), ...glazing("x", W.south, 1, W.glass, W.end, SILL, 25, 12), ...glazing("y", W.east, -1, 2130, 2305, 0.6, 10, 2),
      ...pilasters, ...pictures, ...benches, ...niche, ...fountain, ...ceilingParts, ...entry,
    ],
    furniture: [{ kind: "bin", at: [1300, 2165], size: [0.4, 0.4], color: black }],
    beams: [...diamond, ...leaves],
    tubes: plantTubes,
    signs: [{ at: [1450, 2116.5], faces: "bottom", y: 2.36, width: 0.36, height: 0.16, text: "EXIT", style: "exit" }],
  }],
};
