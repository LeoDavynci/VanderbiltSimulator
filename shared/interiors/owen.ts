// Owen Graduate School of Management (way/285022929): the two storey lounge along the north east of the round court, its balcony, and the link
// to the porch. The rest of the building waits for floor plans, so every way on is a shut door. The curve is the fitted court ring of OWEN in
// shared/campusFitsCore.ts. Heights, finishes and furniture are read off one virtual tour panorama; the stair, the south end and the upper
// link are inferred. Company names, portraits, plaques and national flags in the panorama are left out on purpose.
// Plan pixels are centimeters, east to the right and south down.
import type { GuardFinish, InteriorPlan, PlanBeam, PlanFixture, PlanFloor, PlanGuard, PlanOpening, PlanPoint, PlanPoint3, PlanPrism, PlanTube } from "../interiorPlan";
import type { PlanFurniture } from "../interiorFurniture";
import { owenBackdrop } from "./owenCourt";
import { count, onRing, px, quad, ringPoint, RING, type Color } from "./owenFrame";

const white: Color = [0.93, 0.93, 0.91, 1], cream: Color = [0.88, 0.87, 0.77, 1], plaster: Color = [1.2, 1.2, 1.2, 1], oak: Color = [0.68, 0.48, 0.28, 1], darkWood: Color = [0.15, 0.1, 0.08, 1];
const black: Color = [0.035, 0.035, 0.04, 1], slat: Color = [0.3, 0.27, 0.23, 1], red: Color = [0.4, 0.07, 0.06, 1], steel: Color = [0.66, 0.67, 0.68, 1];
const marble: Color = [0.8, 0.78, 0.72, 1], drum: Color = [0.1, 0.075, 0.07, 1], orange: Color = [0.76, 0.36, 0.1, 1], bell: Color = [1, 1, 1, 1];
const plaid: Color = [0.27, 0.21, 0.2, 1], striped: Color = [0.47, 0.39, 0.28, 1], leather: Color = [0.11, 0.075, 0.085, 1];

/** Balcony floor. Together with the top storey it reaches the head of the court glass outside. */
const DECK = 4.2, STOREY = 4.5, SOFFIT = 3.6;
const { from: A0, to: A1, step: STEP, glass: GLASS, wall: WALL } = RING;
/** Balcony edge, and the inner edge of the wider landing at the head of the stair. */
const EDGE = 21, LANDING = 19.1;
const knots = count((A1 - A0) / STEP + 1).map((i) => A0 + i * STEP);
const bays = knots.slice(1).map((b): [number, number] => [b - STEP, b]);

// --- Shell -----------------------------------------------------------------------------------------------------------
// The link between the old hall and the north wing. `UW` corners: its west and east walls, the glass over the porch and the lounge wall.
const WEST = 258.2, EAST = 265.08, NORTH = 56.1, BEND = 63.4;
const [NX0, NY0] = px(WEST, NORTH), [NX1, NY1] = px(EAST, ringPoint(WALL, A0)[1]);
const linkEnd: PlanPoint[] = [[NX0, NY1], onRing(WALL, A0), onRing(GLASS, A0), px(WEST, BEND)];
const floorSlab = (points: PlanPoint[]): PlanPrism => ({ points, y: -0.15, h: 0.15, color: darkWood, solid: true, walkable: true });
const slabRect = [NX0 - 10, NX1 + 10, NY0 - 10, NY1] as const;

const backBay = 200 * WALL * Math.sin(STEP * Math.PI / 360);
/** An opening `width` meters wide in the curved back wall. */
const onBack = (deg: number, width: number): PlanOpening => {
  const at = (deg - A0) / STEP * backBay;
  return { kind: "shut", a: at - width * 50, b: at + width * 50 };
};
const across = (deg: number, r0 = GLASS, r1 = WALL): PlanPoint[] => [onRing(r0, deg), onRing(r1, deg)];
const DOOR: [number, number] = [px(260.4, 0)[0], px(262.2, 0)[0]];
/** Back wall, south end and link walls of one storey. */
const shell = (back: PlanOpening[], south: PlanOpening[], north: PlanOpening[]): Pick<PlanFloor, "walls" | "paths"> => ({
  walls: [
    { dir: "x", at: NY0, from: NX0, to: NX1, t: 16, openings: north },
    { dir: "y", at: NX0, from: NY0, to: px(0, BEND)[1], t: 20, openings: [{ kind: "shut", a: NY0 + 260, b: NY0 + 360 }] },
    { dir: "y", at: NX1, from: NY0, to: NY1, t: 20 },
  ],
  paths: [
    { points: knots.map((deg) => onRing(WALL, deg)), t: 20, openings: back },
    { points: across(A1), t: 20, openings: south },
    { points: [px(WEST, BEND), onRing(GLASS, A0)], t: 20 },
  ],
});

/** The court glass runs past the balcony in one height: wide panes on a low heater curb, in a white frame. */
const CURB = 0.34, TOP = DECK + STOREY - 0.15;
const courtGlass = bays.map(([a, b]): PlanPrism => ({ points: quad(GLASS - 0.02, GLASS + 0.02, a, b), y: CURB, h: TOP - CURB, color: [0.8, 0.88, 0.9, 1], glass: true }));
const courtFrame: PlanBeam[] = [
  ...knots.map((deg): PlanBeam => ({ from: [...onRing(GLASS, deg), CURB], to: [...onRing(GLASS, deg), TOP], size: [0.1, 0.16], color: white })),
  ...[CURB + 0.03, 1.05, 2.9, 4.75, 6.6, TOP - 0.05].flatMap((y) => bays.map(([a, b]): PlanBeam => ({ from: [...onRing(GLASS, a), y], to: [...onRing(GLASS, b), y], size: [0.13, 0.09], color: white }))),
];

const rail: GuardFinish = { cap: oak, post: white, band: white };
const guard = (points: PlanPoint[]): PlanGuard => ({ ...rail, points, y: 0 });

// --- Stair, inferred: one straight flight along the balcony edge at the south end, climbing south ------------------------
const RISERS = 24, FLIGHT = RISERS * 0.28, WIDTH = 1.3;
const [ringU, ringW] = RING.centre;
const flightU = ringU + 19.3, foot = ringW - FLIGHT / 2, head = ringW + FLIGHT / 2;
const HEAD: [PlanPoint, PlanPoint] = [px(flightU, head), px(flightU + WIDTH, head)];
const headDeg = Math.asin((head - ringW) / EDGE) * 180 / Math.PI;
const headKnot = knots.find((deg) => deg > headDeg)!;
const landing = bays.filter(([a]) => a >= headKnot);

// --- Balcony edge and ceilings --------------------------------------------------------------------------------------
/** The three white bands that step back up the balcony front, and the one round the landing. */
const fascia = [
  ...[[20.74, 3.35, 0.45], [20.86, 3.8, 0.35], [20.96, 4.15, 0.3]].flatMap(([r = 0, y = 0, h = 0]) =>
    [...bays.filter(([, b]) => b <= headKnot - STEP), [headKnot - STEP, headDeg] as const].map(([a, b]): PlanPrism => ({ points: quad(r, EDGE + 0.06, a, b), y, h, color: white }))),
  ...landing.map(([a, b]): PlanPrism => ({ points: quad(LANDING - 0.06, LANDING + 0.06, a, b), y: 3.35, h: 0.95, color: white })),
];
const slats = (y: number, inner: (deg: number) => number): PlanBeam[] => count(Math.floor((A1 - A0 - 1) / 1.1)).map((i): PlanBeam => {
  const deg = A0 + 1 + i * 1.1;
  return { from: [...onRing(inner(deg), deg), y], to: [...onRing(WALL - 0.12, deg), y], size: [0.05, 0.2], color: slat };
});
const downlight = (r: number, deg: number, y: number): PlanTube[] => {
  const [x, z] = onRing(r, deg);
  return [{ from: [x, z, y + 0.25], to: [x, z, y], radius: 0.09, color: white }, { from: [x, z, y], to: [x, z, y - 0.01], radius: 0.075, color: bell, glow: true }];
};
/** A bell shade on a cord from the high ceiling. */
const pendant = (r: number, deg: number, y: number): PlanTube[] => {
  const [x, z] = onRing(r, deg), at = (h: number): PlanPoint3 => [x, z, h];
  return [
    { from: at(y + 0.42), to: at(DECK + STOREY - 0.15), radius: 0.008, color: black }, { from: at(y + 0.3), to: at(y + 0.42), radius: 0.03, color: steel },
    { from: at(y + 0.08), to: at(y + 0.3), radius: 0.1, endRadius: 0.075, color: bell, glow: true }, { from: at(y), to: at(y + 0.08), radius: 0.14, endRadius: 0.1, color: bell, glow: true },
  ];
};
/** Plain pennants in school colors where the panorama has national flags. */
const pennants = count(7).map((i) => {
  const deg = -54 + i * 6.5, y = 4.5;
  const cloth = quad(20.1, 20.65, deg - 0.03, deg + 0.03);
  return {
    pole: { from: [...onRing(20, deg), y + 0.12], to: [...onRing(20.96, deg), y - 0.1], size: [0.025, 0.025], color: steel } satisfies PlanBeam,
    cloth: { points: cloth, y: y - 0.85, h: 0.88, color: i % 2 ? [0.72, 0.58, 0.3, 1] : [0.06, 0.06, 0.07, 1] } satisfies PlanPrism,
  };
});

// --- Furniture --------------------------------------------------------------------------------------------------------
const disc = ([x, z]: PlanPoint, radius: number, sides = 20): PlanPoint[] =>
  count(sides).map((i): PlanPoint => [x + radius * 100 * Math.cos(i / sides * 2 * Math.PI), z + radius * 100 * Math.sin(i / sides * 2 * Math.PI)]);
/** A plan point `away` meters from another, `bearing` degrees clockwise from the top of the plan. */
const off = ([x, z]: PlanPoint, bearing: number, away: number): PlanPoint =>
  [x + Math.sin(bearing * Math.PI / 180) * away * 100, z - Math.cos(bearing * Math.PI / 180) * away * 100];

const RUG: Color = [0.55, 0.5, 0.42, 1], RUG_INKS: Color[] = [[0.72, 0.6, 0.24, 1], [0.12, 0.09, 0.1, 1], [0.72, 0.68, 0.58, 1]];
/** Overlapping rings on a warm ground. Rings of one color share a height, so crossings of two colors never flicker. */
const rug = (deg: number, r: number): PlanPrism[] => {
  const half = 1.75, at = (s: number, t: number): PlanPoint => onRing(r + t, deg + s / r * 180 / Math.PI);
  return [
    { points: [at(-half, -half), at(half, -half), at(half, half), at(-half, half)], y: 0.002, h: 0.016, color: RUG },
    ...count(25).flatMap((i): PlanPrism[] => {
      const middle = at((i % 5 - 2) * 0.6 + (i % 3 - 1) * 0.07, (Math.floor(i / 5) - 2) * 0.6 + (i % 2 ? 0.07 : -0.07)), size = 0.3 + (i * 7 % 5) * 0.025, ink = i % 3, sides = 14;
      const outer = disc(middle, size + 0.045, sides), inner = disc(middle, size, sides);
      return count(sides).map((k): PlanPrism => {
        const n = (k + 1) % sides;
        return { points: [outer[k]!, outer[n]!, inner[n]!, inner[k]!], y: 0.024 + ink * 0.003, h: 0, color: RUG_INKS[ink]! };
      });
    }),
  ];
};
const drumTable = (at: PlanPoint): PlanPrism[] => [
  { points: disc(at, 0.55), y: 0.06, h: 0.38, color: drum, solid: true }, { points: disc(at, 0.6), y: 0.44, h: 0.035, color: marble, solid: true }, { points: disc(at, 0.04, 8), y: 0.475, h: 0.004, color: black },
];
const ottoman = (at: PlanPoint): PlanPrism[] => [{ points: disc(at, 0.23, 16), y: 0, h: 0.38, color: [0.6, 0.27, 0.08, 1], solid: true }, { points: disc(at, 0.25, 16), y: 0.38, h: 0.06, color: orange, solid: true }];

type Seat = readonly [kind: "sofa" | "armchair", bearing: number, color: Color];
/** A drum table on a rug with seats facing it. Bearings count from the way out of the ring. */
interface Group { deg: number; r: number; seats: readonly Seat[]; ottomans?: readonly number[] }
const GROUPS: readonly Group[] = [
  { deg: -52, r: 18.3, seats: [["sofa", 0, plaid], ["armchair", 95, leather], ["armchair", 180, striped], ["armchair", 265, striped]], ottomans: [48, 312] },
  { deg: -33, r: 18.3, seats: [["sofa", 90, plaid], ["armchair", 0, leather], ["armchair", 180, plaid], ["armchair", 270, plaid]] },
  { deg: 13, r: 17.7, seats: [["armchair", 0, striped], ["armchair", 90, leather], ["armchair", 180, leather], ["armchair", 270, striped]], ottomans: [45] },
];
const outward = (deg: number): number => deg + 90; // the bearing that points away from the court
const furniture: PlanFurniture[] = GROUPS.flatMap(({ deg, r, seats }) => seats.map(([kind, bearing, color]): PlanFurniture => {
  const way = outward(deg) + bearing;
  return { kind, at: off(onRing(r, deg), way, 1.35), turn: way + 180, size: kind === "sofa" ? [1.6, 0.8] : [0.82, 0.8], color, trim: color, ...(kind === "sofa" ? { count: 2 } : {}) };
}));
const groupPrisms = GROUPS.flatMap(({ deg, r, ottomans = [] }) => [...rug(deg, r), ...drumTable(onRing(r, deg)), ...ottomans.flatMap((b) => ottoman(off(onRing(r, deg), outward(deg) + b, 1.12)))]);

/** Round columns: under the balcony edge, and along the glass with a black standing counter round the foot. */
const EDGE_COLUMNS = [-53, -38, -23, -8, 7, 19], COURT_COLUMNS = [-42.5, -24, -10.5, 3];
const counters = COURT_COLUMNS.map((deg) => onRing(16.55, deg));
const columns: PlanFloor["columns"] = [
  ...EDGE_COLUMNS.map((deg) => ({ at: onRing(EDGE + 0.4, deg), size: 0.5, round: true, color: white, base: darkWood })),
  ...counters.map((at) => ({ at, size: 0.5, round: true, color: white })), // no skirting: they pass the balcony in mid air
];
const counterTubes = counters.flatMap(([x, z]): PlanTube[] => {
  const cone = (y: number, h: number, out: number, color: Color): PlanTube => {
    const radius = (at: number): number => 0.42 + at * 0.21 + out;
    return { from: [x, z, y], to: [x, z, y + h], radius: radius(y), endRadius: radius(y + h), color };
  };
  return [cone(0, 0.08, 0.006, steel), cone(0.08, 0.96, 0, black), cone(0.4, 0.025, 0.006, white), cone(0.75, 0.025, 0.006, white)];
});

// --- Back wall under the balcony --------------------------------------------------------------------------------------
/** A flat panel standing `out` meters off the back wall. */
const onWall = (a: number, b: number, y: number, h: number, out: number, color: Color): PlanPrism => ({ points: quad(WALL - 0.1 - out, WALL - 0.1, a, b), y, h, color });
const METER = 180 / Math.PI / WALL; // degrees along the back wall
// The glazed servery front: dark panes over pale lit panels in a white grid. Nothing is built behind it.
const servery = bays.filter(([a]) => a >= -8 && a < 7).flatMap(([a, b]): PlanPrism[] => {
  const wide = (b - a) / 3;
  return [
    onWall(a, b, 0.35, 0.6, 0.03, [0.86, 0.85, 0.72, 1]), onWall(a, b, 0.95, 1.3, 0.03, [0.13, 0.15, 0.16, 1]),
    ...[0.3, 0.92, 1.56, 2.22].map((y) => onWall(a, b, y, 0.06, 0.06, white)), ...count(4).map((i) => onWall(a + i * wide - 0.07, a + i * wide + 0.07, 0.3, 1.98, 0.06, white)),
  ];
});
const FOUNTAIN = -36;
const fountain: PlanPrism[] = [
  onWall(FOUNTAIN - 0.55 * METER, FOUNTAIN + 0.55 * METER, 0.15, 2.2, 0.03, steel), onWall(FOUNTAIN - 0.48 * METER, FOUNTAIN + 0.48 * METER, 0.15, 2.14, 0.045, [0.42, 0.16, 0.13, 1]),
  onWall(FOUNTAIN - 0.2 * METER, FOUNTAIN + 0.2 * METER, 0.25, 0.65, 0.2, steel), onWall(FOUNTAIN - 0.24 * METER, FOUNTAIN + 0.24 * METER, 0.84, 0.08, 0.36, steel),
];

// --- Link --------------------------------------------------------------------------------------------------------------
const LINK_CEILING = 3;
const linkBox = (x0: number, x1: number, y0: number, y1: number, y: number, h: number, color: Color): PlanFixture => ({ rect: [x0, x1, y0, y1], y, h, color });
const [D0, D1] = DOOR, MID = (D0 + D1) / 2;
/** Red frames over the clear leaves of the porch doors, a push bar on each, and the mat inside. */
const porchDoors: PlanFixture[] = [
  ...[[D0 - 6, D0 + 12], [MID - 12, MID + 12], [D1 - 12, D1 + 6]].map(([a = 0, b = 0]) => linkBox(a, b, NY0 - 12, NY0 + 12, 0, 2.3, red)),
  ...[[0, 0.3], [2.14, 0.16]].map(([y = 0, h = 0]) => linkBox(D0, D1, NY0 - 12, NY0 + 12, y, h, red)),
  ...[[D0 + 12, MID - 12], [MID + 12, D1 - 12]].map(([a = 0, b = 0]) => linkBox(a, b, NY0 + 12, NY0 + 16, 1, 0.05, black)),
  linkBox(D0 - 40, D1 + 40, NY0 + 14, NY0 + 200, 0.002, 0.014, [0.13, 0.09, 0.09, 1]),
];
/** Crossbars of the white grid beside the doors. */
const crossbars = (heights: readonly number[], spans: readonly (readonly [number, number])[]): PlanFixture[] =>
  heights.flatMap((y) => spans.map(([a, b]) => linkBox(a, b, NY0 - 6, NY0 + 6, y, 0.06, white)));

const northGlass = (doors: boolean): PlanOpening[] => doors
  ? [{ kind: "fullGlass", a: NX0 + 12, b: D0 - 8 }, { kind: "exit", name: "Porch doors", a: D0, b: D1, glazed: true, out: "top" }, { kind: "fullGlass", a: D1 + 8, b: NX1 - 12 }]
  : [{ kind: "fullGlass", a: NX0 + 12, b: NX1 - 12 }];
const lounge = shell([onBack(-50.5, 1.9), onBack(-27, 0.95), onBack(-13, 0.95), onBack(14.5, 1.9)], [{ kind: "shut", a: 640, b: 830 }], northGlass(true));

const finish: PlanFloor["finish"] = { floor: { kind: "wood", color: [0.2, 0.135, 0.11, 1] }, wall: { kind: "paint", color: white }, base: { color: darkWood, height: 0.15 } };

const ground: PlanFloor = {
  id: "1", y: 0,
  finish,
  slabs: [slabRect],
  // The double height part. Its rectangle only tells the lamps that both storeys are seen at once.
  openAbove: [[NX1 + 10, onRing(WALL, 0)[0], NY1, onRing(WALL, A1)[1]]],
  walls: lounge.walls,
  // The end wall of the lounge, open below a header to the link.
  paths: [...lounge.paths!, { points: across(A0), t: 20, openings: [{ kind: "door", a: 100, b: 870, head: 2.9 }] }],
  prisms: [
    ...bays.map(([a, b]) => floorSlab(quad(GLASS - 0.1, WALL + 0.1, a, b))), floorSlab(linkEnd),
    ...courtGlass,
    // The curb, with its dark grille.
    ...bays.flatMap(([a, b]): PlanPrism[] => [{ points: quad(GLASS, GLASS + 0.24, a, b), y: 0, h: CURB, color: cream, solid: true }, { points: quad(GLASS + 0.09, GLASS + 0.18, a, b), y: CURB, h: 0.006, color: [0.24, 0.24, 0.23, 1] }]),
    // Cream paint on the end wall above the opening, and down its solid end beside the glass.
    { points: quad(GLASS + 0.1, WALL - 0.1, A0 + 0.25, A0 + 0.42), y: 2.9, h: DECK - 2.9, color: cream },
    // Dark board over the slats, under the balcony and the landing.
    ...bays.map(([a, b]): PlanPrism => ({ points: quad(a >= headKnot ? LANDING : EDGE, WALL, a, b), y: SOFFIT, h: 0.04, color: black })),
    { points: [HEAD[0], HEAD[1], onRing(EDGE, headKnot), onRing(LANDING, headKnot)], y: SOFFIT, h: 0.04, color: black },
    { points: [[NX0, NY0], [NX1, NY0], [NX1, NY1], [NX0, NY1]], y: LINK_CEILING, h: 0.05, color: plaster }, { points: linkEnd, y: LINK_CEILING, h: 0.05, color: plaster },
    ...fascia, ...pennants.map((p) => p.cloth), ...groupPrisms, ...servery, ...fountain,
    ...counters.flatMap((at): PlanPrism[] => [{ points: disc(at, 0.41), y: 0, h: 1.04, color: black, solid: true }, { points: disc(at, 0.72, 28), y: 1.04, h: 0.035, color: black, solid: true }]),
  ],
  beams: [...courtFrame, ...slats(SOFFIT - 0.12, (deg) => deg > headKnot ? LANDING + 0.1 : EDGE + 0.06), ...pennants.map((p) => p.pole)],
  tubes: [
    ...count(9).flatMap((i) => pendant(i % 2 ? 17.2 : 18.9, -53 + i * 4.8, 4.05 + (i % 3) * 0.35)), ...count(6).flatMap((i) => pendant(i % 2 ? 17 : 18.2, -8 + i * 5, 4.05 + (i % 3) * 0.35)),
    ...counterTubes, ...count(8).flatMap((i) => downlight(23, -53 + i * 10, SOFFIT - 0.3)),
  ],
  columns,
  fixtures: [...porchDoors, ...crossbars([0.72, 1.44, 2.16], [[NX0 + 12, D0 - 8], [D1 + 8, NX1 - 12]])],
  furniture: [...furniture, { kind: "bin", at: [D1 + 130, NY0 + 45], size: [0.9, 0.45, 1], color: black }],
  rooms: [{ name: "Porch link", at: px(261.3, 58.6) }, { name: "Court lounge", at: onRing(19.5, -20) }, { name: "Under the balcony", at: onRing(22.9, -18) }, { name: "South end", at: onRing(23, 18) }],
  hideLamps: true,
  lights: [
    [...px(261.6, 60.5), 2.8], ...[-48, -31, -14, 3, 17].map((deg): PlanPoint3 => [...onRing(22.8, deg), 3.2]), ...[-50, -36, -22, -8, 6, 18].map((deg): PlanPoint3 => [...onRing(18, deg), 3.7]),
  ],
};

const deckGuard = [...knots.filter((deg) => deg < headDeg).map((deg) => onRing(EDGE + 0.08, deg)), onRing(EDGE + 0.08, headDeg)];
const roof = (r0: number, r1: number, color: Color): PlanPrism[] => bays.map(([a, b]) => ({ points: quad(r0, r1, a, b), y: STOREY - 0.15, h: 0.15, color, solid: true }));
const upper = shell([onBack(-46, 1.9), onBack(-25, 0.95), onBack(-10, 0.95), onBack(8, 1.9)], [{ kind: "shut", a: 660, b: 750 }], northGlass(false));
const balcony: PlanFloor = {
  id: "2", y: DECK,
  finish,
  slabs: [slabRect],
  walls: upper.walls,
  paths: upper.paths,
  prisms: [
    ...bays.map(([a, b]) => floorSlab(quad(EDGE, WALL + 0.1, a, b))), floorSlab(linkEnd),
    floorSlab([HEAD[0], HEAD[1], onRing(EDGE, headKnot), onRing(LANDING, headKnot)]), ...landing.map(([a, b]) => floorSlab(quad(LANDING, EDGE, a, b))),
    ...roof(GLASS - 0.1, EDGE, plaster), ...roof(EDGE, WALL + 0.1, black), { points: linkEnd, y: STOREY - 0.15, h: 0.15, color: plaster, solid: true },
  ],
  guards: [
    guard(deckGuard), guard([HEAD[0], ...knots.filter((deg) => deg >= headKnot).map((deg) => onRing(LANDING + 0.06, deg))]),
    guard([onRing(GLASS + 0.12, A0), onRing(EDGE + 0.08, A0)]),
  ],
  beams: slats(STOREY - 0.28, () => EDGE + 0.06),
  tubes: count(8).flatMap((i) => downlight(23, -53 + i * 10, STOREY - 0.45)),
  columns,
  fixtures: crossbars(count(9).map((i) => 0.4 + i * 0.42), [[NX0 + 12, NX1 - 12]]),
  rooms: [{ name: "Upper link", at: px(261.6, 59.5) }, { name: "Balcony", at: onRing(22.9, -30) }, { name: "Stair head", at: onRing(20.2, 17) }],
  hideLamps: true,
  lights: [[...px(261.6, 60.5), 3.6], ...[-48, -31, -14, 3, 17].map((deg): PlanPoint3 => [...onRing(22.8, deg), 3.7]), ...[-46, -26, -6, 14].map((deg): PlanPoint3 => [...onRing(18, deg), 3.4])],
};

export const OWEN_INTERIOR: InteriorPlan = {
  slug: "owen",
  buildingId: "way/285022929",
  // The south and west doors lead to wings that have no interior yet.
  entranceNames: ["owen-porch"],
  grid: 96.5,
  elevation: 4400,
  storey: STOREY,
  frame: { px: [0, 0], uw: [RING.origin[0], RING.origin[1]], pxPerM: 100, top: "-w" },
  finish: { floor: darkWood, ceiling: plaster, wall: white, door: [0.8, 0.8, 0.78, 1], stair: [0.3, 0.22, 0.18, 1], rail: white },
  lightColor: [1, 0.95, 0.86],
  glass: { tint: [0.85, 0.92, 0.92], alpha: 0.05 },
  floors: [ground, balcony],
  stairs: [{
    from: "1", to: "2", shape: "turning", openSteel: rail,
    rect: [HEAD[0][0], HEAD[1][0], px(0, foot)[1], px(0, head)[1]],
    runs: [{ start: [px(flightU, foot), px(flightU + WIDTH, foot)], end: HEAD, steps: RISERS }],
  }],
  backdrop: owenBackdrop,
};
