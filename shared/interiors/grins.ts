// Grins Cafe in the Ben Schulman Center, one public floor, in its look from before the 2024 renovation. There is no floor plan: the outer
// walls come from the fitted footprint (shared/fitBenSchulmanCenterForJewishLife.ts), the rest from one private 360 photo taken inside the
// glass entry in 2012. North-west (-w) is up. Coordinates are centimeters from (u -484, w 146).
// Seen in the photo: the glazing, floor, ducts, lamps, white bulkheads, desk, stair underside with shelves, sage wall, cafe with its counter,
// bins and side door, and the front of the lounge. Guessed: every distance, the back of the cafe, the west half of the lounge, and what is
// outside the glass. Pictures, boards and notices are made up. Kitchen, stair and the rooms behind the desk are shut doors.
import type { InteriorPlan, PlanBackdrop, PlanBeam, PlanFixture, PlanOpening, PlanPoint, PlanPrism, PlanRect, PlanTube, PlanWall } from "../interiorPlan";
import type { PlanFurniture } from "../interiorFurniture";

type Color = PlanFixture["color"];
const cream: Color = [0.9, 0.88, 0.8, 1], mauve: Color = [0.47, 0.42, 0.48, 1], sage: Color = [0.47, 0.57, 0.5, 1], plum: Color = [0.15, 0.09, 0.14, 1], lounge: Color = [0.66, 0.64, 0.53, 1];
const frame: Color = [0.36, 0.34, 0.32, 1], duct: Color = [0.68, 0.61, 0.52, 1], oak: Color = [0.78, 0.6, 0.36, 1], greyTop: Color = [0.4, 0.43, 0.45, 1], cobalt: Color = [0.14, 0.07, 0.78, 1];
const white: Color = [0.88, 0.88, 0.86, 1], black: Color = [0.05, 0.05, 0.055, 1], steel: Color = [0.62, 0.63, 0.64, 1], wood: Color = [0.36, 0.21, 0.12, 1], navy: Color = [0.09, 0.1, 0.27, 1];
const lime: Color = [0.68, 0.82, 0.45, 1], orange: Color = [0.9, 0.52, 0.1, 1], bulb: Color = [1, 0.88, 0.66, 1], gold: Color = [0.55, 0.38, 0.15, 1], paper: Color = [0.88, 0.87, 0.82, 1], grout: Color = [0.4, 0.39, 0.37, 1];
const slate: readonly Color[] = [[0.27, 0.3, 0.33, 1], [0.3, 0.32, 0.34, 1], [0.34, 0.3, 0.27, 1], [0.29, 0.29, 0.3, 1], [0.36, 0.32, 0.28, 1], [0.27, 0.31, 0.34, 1]];
const stone: readonly Color[] = [[0.66, 0.57, 0.43, 1], [0.58, 0.5, 0.39, 1], [0.71, 0.63, 0.5, 1], [0.52, 0.46, 0.37, 1], [0.63, 0.52, 0.38, 1]];

/** Heights in meters: structure, entry ceiling, cafe ceiling and bulkheads, top of the doors under the entry's cross beam. */
const STOREY = 4.35, HIGH = 4.1, LOW = 2.8, BEAM = 2.55;
const T = 20;
/** Inner faces of the outer walls: west, lounge north, entry north and east, cafe north, east and south. The entry and east ones are the outside door planes. */
const X = { west: 90, tower: 1200, entry: 2060, cafe: 2300 } as const, Y = { lounge: 130, entry: 620, cafe: 1340, back: 2600 } as const;
/** Doors, matching "vestibule" and "east-hall" outside. */
const FRONT = [1780, 1980] as const, SIDE = [1650, 1830] as const;
const TOWER = { at: [1180, 530], radius: 230 } as const;

const box = (rect: PlanRect, y: number, top: number, color: Color, surface: PlanFixture["surface"] = "detail"): PlanFixture => ({ rect, y, h: top - y, color, surface });
const solid = (rect: PlanRect, y: number, top: number, color: Color): PlanFixture => box(rect, y, top, color, "solid");
const row = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "x", at, from, to, t: T, openings });
const column = (at: number, from: number, to: number, ...openings: PlanOpening[]): PlanWall => ({ dir: "y", at, from, to, t: T, openings });
const pane = (a: number, b: number): PlanOpening => ({ kind: "fullGlass", a, b });
const pick = (colors: readonly Color[], i: number, j: number): Color => colors[(i * 7 + j * 11 + ((i * j) % 5)) % colors.length]!;
const polar = ([x, y]: PlanPoint, r: number, deg: number): PlanPoint => [x + r * Math.cos(deg * Math.PI / 180), y + r * Math.sin(deg * Math.PI / 180)];

// The lounge windows line up with the piered north and west fronts.
const NORTH_BAYS = [320, 650, 980] as const, WEST_BAYS = [[290, 470], [650, 950]] as const;
const BAY = 95;
const walls: PlanWall[] = [
  row(Y.entry - 10, 1385, X.entry + 10, pane(1410, 1765), { kind: "exit", name: "Vanderbilt Place doors", a: FRONT[0], b: FRONT[1], out: "top", glazed: true }, pane(1995, 2050)),
  column(X.entry + 10, Y.entry - 10, Y.cafe - 10, pane(640, 1310)),
  row(Y.cafe - 10, 1540, X.cafe + 10, { kind: "door", a: 1562, b: 2048, head: LOW }),
  column(X.cafe + 10, Y.cafe - 10, Y.back + 10, { kind: "exit", name: "Parking lot doors", a: SIDE[0], b: SIDE[1], out: "right", glazed: true }),
  row(Y.back + 10, 1540, X.cafe + 10, { kind: "shut", a: 1590, b: 1680 }), column(1540, Y.cafe - 10, Y.back + 10),
  // Behind the desk: shelves under the stair, and a short passage to a shut door.
  row(1570, 1220, 1540, { kind: "shut", a: 1235, b: 1322 }), column(1335, 1420, 1570), column(1220, 1400, 1570),
  // Lounge.
  row(Y.lounge - 10, X.west - 10, 1210, ...NORTH_BAYS.map((x) => pane(x - BAY, x + BAY))), column(1210, Y.lounge - 10, 312),
  column(X.west - 10, Y.lounge - 10, 1350, ...WEST_BAYS.map(([a, b]) => pane(a, b))), row(1350, X.west - 10, 990, { kind: "shut", a: 700, b: 790 }), column(990, 1170, 1350),
];
/** The sage wall bulges into the way to the lounge. */
const SAGE = { at: [990, 1400], radius: 230 } as const;
const sageWall = Array.from({ length: 10 }, (_, i): PlanPoint => polar(SAGE.at, SAGE.radius, -90 + i * 10));

/** Frame members of a glazed wall: `at` its middle line, posts [middle, width] along it, rails [bottom, top] in meters. */
const mullions = (along: "x" | "y", at: number, a: number, b: number, posts: readonly (readonly [number, number])[], rails: readonly (readonly [number, number])[], top: number, color = frame): PlanFixture[] => {
  const part = (p: number, q: number, y0: number, y1: number, half: number): PlanFixture => box(along === "x" ? [p, q, at - half, at + half] : [at - half, at + half, p, q], y0, y1, color);
  return [...posts.map(([p, w]) => part(p - w / 2, p + w / 2, 0, top, 11)), ...rails.map(([y0, y1]) => part(a, b, y0, y1, y1 - y0 > 0.2 ? 12 : 8))];
};
/** A pair of glazed leaves in a grey frame, with push bars inside. `inn` is the way indoors along the other axis. */
const pair = (along: "x" | "y", at: number, [a, b]: readonly [number, number], inn: 1 | -1): PlanFixture[] => {
  const mid = (a + b) / 2, part = (p: number, q: number, y0: number, y1: number, near = -4, far = 4, color = frame): PlanFixture =>
    box(along === "x" ? [p, q, at + near, at + far] : [at + near, at + far, p, q], y0, y1, color);
  return [part(a, a + 9, 0, BEAM), part(b - 9, b, 0, BEAM), part(mid - 9, mid - 0.5, 0, BEAM), part(mid + 0.5, mid + 9, 0, BEAM), part(a, b, 0, 0.24), part(a, b, 1.55, 1.61), part(a, b, 2.3, BEAM),
    ...[[a + 9, mid - 9], [mid + 9, b - 9]].map(([p, q]) => part(p!, q!, 0.98, 1.05, Math.min(5 * inn, 11 * inn), Math.max(5 * inn, 11 * inn), black))];
};
const RAILS = [[0, 0.1], [0.72, 0.77], [1.58, 1.63], [BEAM, 2.85], [HIGH - 0.12, HIGH]] as const;
const glazing: PlanFixture[] = [
  ...mullions("x", Y.entry - 10, 1395, 1770, [[1402, 16], [1590, 6], [1772, 18]], RAILS, HIGH), ...mullions("x", Y.entry - 10, 1990, X.entry, [[1987, 16], [2052, 18]], RAILS, HIGH),
  box([1770, 1990, 598, 622], BEAM, 2.85, frame), box([1770, 1990, 602, 618], HIGH - 0.12, HIGH, frame), box([1877, 1883, 602, 618], 2.85, HIGH, frame), ...pair("x", Y.entry - 10, FRONT, 1),
  ...mullions("y", X.entry + 10, Y.entry, Y.cafe - 20, [[630, 22], [830, 22], [1313, 14]], RAILS, HIGH),
  box([X.cafe - 2, X.cafe + 22, SIDE[0] - 8, SIDE[1] + 8], BEAM, STOREY - 0.2, mauve), ...pair("y", X.cafe + 10, SIDE, -1), box([X.cafe - 10, X.cafe - 1, SIDE[0], SIDE[1]], 2.42, 2.54, black),
  box([2082, X.cafe + 20, 1314, 1319], 0, STOREY, [0.57, 0.53, 0.49, 1]), // the metal wall outside, seen through the east glass
  ...NORTH_BAYS.flatMap((x) => [solid([x - BAY, x + BAY, 110, 131], 0, 0.45, lounge), ...mullions("x", Y.lounge - 10, x - BAY, x + BAY, [[x - BAY + 3, 6], [x, 5], [x + BAY - 3, 6]], [[0.45, 0.52], [2.7, 2.92]], STOREY - 0.17)]),
  ...WEST_BAYS.flatMap(([a, b]) => [solid([70, 91, a, b], 0, 0.45, lounge), ...mullions("y", X.west - 10, a, b, [[a + 3, 6], [(a + b) / 2, 5], [b - 3, 6]], [[0.45, 0.52], [2, 2.45]], STOREY - 0.17)]),
];

// Slate-look tile, 45 cm, blue and brown mixed, over a grout colored slab. A pale pebble strip marks the way into the cafe.
const CARPET: readonly PlanRect[] = [[70, 1400, 110, 1580], [1400, 1530, 1080, 1580]];
const tiles = ([x0, x1, y0, y1]: PlanRect): PlanFixture[] => Array.from({ length: Math.ceil((x1 - x0) / 45) }, (_, i) => Array.from({ length: Math.ceil((y1 - y0) / 45) }, (_, j) =>
  box([x0 + i * 45, Math.min(x1, x0 + i * 45 + 44), y0 + j * 45, Math.min(y1, y0 + j * 45 + 44)], 0, 0.008, pick(slate, i, j)))).flat();
const mats = [[1755, 1870], [1890, 2005]].map(([a, b]) => box([a!, b!, 640, 810], 0.008, 0.02, [0.09, 0.06, 0.06, 1]));
const flooring: PlanFixture[] = [...tiles([1400, X.entry, Y.entry, 1080]), ...tiles([1530, X.entry, 1080, 1300]), ...tiles([1550, X.cafe, 1345, Y.back]), box([1530, X.entry, 1302, 1343], 0, 0.009, [0.62, 0.6, 0.54, 1]), ...mats];

// White bulkhead over the desk: it steps out to a corner above the counter, with a lower mauve soffit under it.
const BULKHEAD: readonly PlanPoint[] = [[1000, 740], [1400, 740], [1640, 1040], [1550, 1340], [1210, 1340], [1000, 1170]];

// V-shaped desk: the corner points north-east into the entry, one arm runs west and the other south.
const APEX: PlanPoint = [1600, 1060], ARMS: readonly { dir: PlanPoint; length: number; in: PlanPoint }[] = [
  { dir: [-0.987, -0.159], length: 314, in: [-0.159, 0.987] }, { dir: [-0.359, 0.933], length: 279, in: [-0.933, -0.359] },
];
/** Both arms of the desk between two distances in from its front, in centimeters. The factor puts the corner where the two lines cross. */
const desk = (near: number, far: number, y: number, top: number, color: Color, blocks = false): PlanPrism[] => ARMS.map(({ dir, length, in: n }) => {
  const corner = (d: number): PlanPoint => [APEX[0] - d * 1.375, APEX[1] + d * 0.791], end = (d: number): PlanPoint => [APEX[0] + dir[0] * length + n[0] * d, APEX[1] + dir[1] * length + n[1] * d];
  return { points: [corner(near), end(near), end(far), corner(far)], y, h: top - y, color, solid: blocks };
});

/** A panel on the sage wall `deg` round it, standing off its face by `near` to `far`. */
const onSage = (deg: number, across: readonly [number, number], near: number, far: number, y: number, top: number, color: Color): PlanPrism => {
  const at = polar(SAGE.at, SAGE.radius + 10, deg), out = polar([0, 0], 1, deg), p = (a: number, d: number): PlanPoint => [at[0] + out[0] * d - out[1] * a, at[1] + out[1] * d + out[0] * a];
  return { points: [p(across[0], near), p(across[1], near), p(across[1], far), p(across[0], far)], y, h: top - y, color };
};
const print: PlanPrism[] = [
  onSage(-45, [-62, 62], -6, 4, 0.95, 2.35, gold), onSage(-45, [-55, 55], 4, 4.8, 1.02, 2.28, paper), onSage(-45, [-42, 42], 4.8, 5.6, 1.15, 2.15, [0.14, 0.36, 0.5, 1]),
  onSage(-45, [-42, -8], 5.6, 6.4, 1.15, 1.5, [0.2, 0.5, 0.45, 1]), onSage(-45, [-20, 22], 5.6, 6.4, 1.62, 1.9, [0.8, 0.66, 0.32, 1]), onSage(-45, [10, 36], 5.6, 6.4, 1.25, 1.56, [0.72, 0.3, 0.24, 1]),
];

// Round tower of coursed stone, half in the lounge and half outside the entry's glass.
const COURSES = 15, BLOCKS = 20;
const tower: PlanPrism[] = [
  { points: Array.from({ length: BLOCKS }, (_, i) => polar(TOWER.at, TOWER.radius - 5, i * 360 / BLOCKS)), y: 0, h: STOREY - 0.16, color: [0.36, 0.32, 0.27, 1], solid: true },
  ...Array.from({ length: COURSES }, (_, c) => Array.from({ length: BLOCKS }, (_, i): PlanPrism => {
    const step = 360 / BLOCKS, a = (i + (c % 2) / 2) * step + 0.3, b = a + step - 0.6 - (pick(stone, i, c) === stone[0] ? 1.2 : 0), h = (STOREY - 0.17) / COURSES, r = TOWER.radius - 7;
    return { points: [polar(TOWER.at, r, a), polar(TOWER.at, r, b), polar(TOWER.at, TOWER.radius, b), polar(TOWER.at, TOWER.radius, a)], y: c * h + 0.01, h: h - 0.02, color: pick(stone, i, c) };
  })).flat(),
];

// Desk, what stands on it, and the shelves under the stair behind it.
const reception: PlanFixture[] = [
  box([1478, 1522, 1095, 1101], 1.2, 1.5, black), box([1492, 1508, 1096, 1104], 1.09, 1.22, black), box([1340, 1378, 1050, 1078], 1.09, 1.22, [0.62, 0.42, 0.22, 1]), box([1420, 1450, 1060, 1082], 1.09, 1.12, paper),
  ...[0.75, 1.15, 1.5].flatMap((y) => [solid([1345, 1530, 1520, 1560], y, y + 0.04, oak), ...(y < 1.5 ? [solid([1490, 1530, 1400, 1520], y, y + 0.04, oak)] : [])]),
  ...[1360, 1384, 1410, 1433, 1462].map((x, i) => box([x, x + 11, 1532, 1543], 1.54, 1.68 + (i % 3) * 0.05, i % 2 ? gold : steel)), ...[1365, 1420, 1462].map((x, i) => box([x, x + 32, 1528, 1552], 1.19, 1.36, i === 1 ? wood : paper)),
  box([1360, 1415, 1525, 1555], 0.79, 1.04, [0.1, 0.18, 0.62, 1]), box([1425, 1478, 1525, 1555], 0.79, 1.06, [0.6, 0.45, 0.28, 1]), box([1345, 1400, 1525, 1555], 0, 0.4, [0.6, 0.45, 0.28, 1]),
];

// Cafe: counter across the back with a display case, blank menu boards over it, and stations along the side walls.
const COUNTER = 2230;
const pastries = [0.5, 0.78, 1.04].flatMap((y, r) => [box([1850, 2040, COUNTER + 6, COUNTER + 60], y, y + 0.015, steel), ...Array.from({ length: 8 }, (_, i) => box([1856 + i * 23, 1871 + i * 23, COUNTER + 14, COUNTER + 34], y + 0.015, y + 0.07 + ((i + r) % 3) * 0.015, (i + r) % 4 === 0 ? wood : (i + r) % 2 ? [0.78, 0.52, 0.24, 1] : [0.86, 0.72, 0.48, 1]))]);
const counter: PlanFixture[] = [
  solid([1690, 1845, COUNTER, COUNTER + 65], 0, 1, wood), box([1686, 1845, COUNTER - 4, COUNTER + 69], 1, 1.05, greyTop), solid([2045, X.cafe, COUNTER, COUNTER + 65], 0, 1, wood), box([2045, X.cafe, COUNTER - 4, COUNTER + 69], 1, 1.05, greyTop),
  solid([1845, 2045, COUNTER, COUNTER + 65], 0, 0.42, steel), solid([1845, 2045, COUNTER, COUNTER + 65], 1.32, 1.37, steel), box([1846, 2044, COUNTER + 1, COUNTER + 3], 0.42, 1.32, [0.85, 0.9, 0.92, 1], "glass"), ...[1845, 2041].map((x) => box([x, x + 4, COUNTER, COUNTER + 65], 0.42, 1.32, steel)),
  box([1850, 2040, COUNTER + 60, COUNTER + 64], 0.42, 1.32, [0.75, 0.72, 0.66, 1]), box([1852, 2038, COUNTER + 5, COUNTER + 8], 1.29, 1.315, bulb, "glow"), ...pastries,
  box([1760, 1800, COUNTER + 18, COUNTER + 45], 1.05, 1.12, black), box([1762, 1798, COUNTER + 26, COUNTER + 30], 1.12, 1.42, black), ...[2085, 2125].map((x, i) => box([x, x + 22, COUNTER + 16, COUNTER + 38], 1.05, 1.27 + i * 0.05, i ? paper : [0.6, 0.45, 0.28, 1])),
  // Canopy with the boards, nothing written on them.
  box([1690, X.cafe, 2262, 2290], 2.12, LOW, white), ...[1720, 1868, 2016, 2164].map((x) => box([x, x + 126, 2259, 2262], 2.18, 2.72, black)), ...[1720, 1868, 2016, 2164].map((x) => box([x + 5, x + 121, 2258, 2259], 2.23, 2.67, [0.13, 0.15, 0.15, 1])),
  // Behind the counter: work bench, coffee machine, shelves of bags and cups.
  solid([1760, X.cafe, 2535, Y.back], 0, 0.92, steel), box([1830, 1925, 2545, Y.back], 0.92, 1.42, darken(steel)), box([1838, 1917, 2541, 2545], 1.04, 1.18, black), box([1960, 1990, 2555, 2590], 0.92, 1.45, black),
  ...[1.55, 1.95].flatMap((y, r) => [box([1960, 2290, 2568, Y.back], y, y + 0.03, wood), ...Array.from({ length: 12 }, (_, i) => box([1968 + i * 27, 1986 + i * 27, 2576, 2594], y + 0.03, y + 0.22 + ((i + r) % 2) * 0.05, pick([[0.6, 0.2, 0.14, 1], paper, wood, gold], i, r)))]),
];
const stations: PlanFixture[] = [
  // East wall: cork board with blank sheets, chalk board, urns on a cabinet.
  box([2296, 2300, 1395, 1580], 1.15, 2.1, gold), ...[0, 1, 2, 3, 4, 5, 6].map((i) => box([2294.5, 2296, 1405 + i * 24, 1421 + i * 24], 1.3 + ((i * 3) % 4) * 0.14, 1.52 + ((i * 3) % 4) * 0.14, i % 3 ? paper : [0.6, 0.68, 0.75, 1])),
  box([2295, 2300, 1880, 2130], 1.25, 2.25, wood), box([2293.5, 2295, 1887, 2123], 1.32, 2.18, [0.12, 0.14, 0.14, 1]), solid([2235, X.cafe, 1890, 2120], 0, 0.9, wood), box([2232, X.cafe, 1886, 2124], 0.9, 0.94, greyTop),
  // West wall: a framed board of colored bars, small frames, a drinks cooler with plain bottles.
  box([1550, 1555, 1420, 1610], 1.35, 2.1, white), ...Array.from({ length: 9 }, (_, r) => Array.from({ length: 7 }, (_, i) => box([1555, 1556, 1430 + i * 25, 1451 + i * 25], 1.42 + r * 0.07, 1.46 + r * 0.07, pick([navy, [0.7, 0.35, 0.3, 1], [0.8, 0.68, 0.4, 1], steel], i, r)))).flat(),
  ...[1700, 1790, 1880].flatMap((y, i) => [box([1550, 1553, y, y + 42], 1.4, 1.95, black), box([1553, 1554, y + 5, y + 37], 1.46, 1.89, pick([lime, orange, sage], i, 1))]),
  solid([1550, 1618, 2130, 2205], 0, 1.95, black), box([1618, 1619, 2137, 2198], 0.3, 1.8, [0.65, 0.85, 1, 1], "glow"), ...[0.32, 0.68, 1.04, 1.4].flatMap((y, r) => Array.from({ length: 6 }, (_, i) => box([1619, 1621, 2140 + i * 10, 2146 + i * 10], y, y + 0.24, pick([orange, lime, navy, [0.6, 0.12, 0.1, 1]], i, r)))),
];
const bins: PlanFixture[] = [[1978, 2028], [2006, 2052]].map(([a, b], i) => solid([a!, b!, 1255 - i * 62, 1305 - i * 62], 0, 0.95, black));

// Lounge: abstract flowers on the west wall, trusses with track lights under the open ceiling.
const PAINTING = 1130, flower: readonly Color[] = [[0.86, 0.28, 0.06, 1], [0.94, 0.5, 0.1, 1], [0.7, 0.12, 0.08, 1]];
const FLOWERS = [[1085, 1.62, 0.2], [1150, 1.95, 0.17], [1192, 1.52, 0.15]] as const;
const TRUSSES = [430, 830] as const, TRUSS = [110, 990] as const;
const loungeDecor: PlanFixture[] = [box([X.west, X.west + 5, PAINTING - 108, PAINTING + 108], 1.18, 2.3, gold), box([X.west + 5, X.west + 6, PAINTING - 101, PAINTING + 101], 1.25, 2.23, [0.12, 0.2, 0.12, 1]),
  solid([850, 900, 170, 215], 0, 0.95, black)];

const PENDANTS: readonly PlanPoint[] = [[1500, 790], [1700, 720], [1940, 930], [1730, 1000], [1990, 1130], [1760, 1230]];
const CONES: readonly PlanPoint[] = [[1505, 1230], [1450, 1072], [1340, 1056]];
const SPOTS: readonly (readonly [number, number, number])[] = [...TRUSSES.flatMap((y) => [230, 420, 610, 800].map((x) => [x, y, 3.22] as const)), ...[1450, 1700, 1950].map((y) => [1610, y, LOW - 0.02] as const), ...[1450, 1950].map((y) => [2240, y, LOW - 0.02] as const), [1290, 880, LOW - 0.02], [1130, 960, LOW - 0.02]];
const tubes: PlanTube[] = [
  // Big round duct out of the cafe bulkhead, and a thinner one that turns down to a round vent.
  { from: [1770, 1322, 3.55], to: [1770, 860, 3.55], radius: 0.24, color: duct }, ...[1240, 1120, 1000, 880].map((y): PlanTube => ({ from: [1770, y, 3.55], to: [1770, y - 2, 3.55], radius: 0.247, color: darken(duct) })),
  { from: [1770, 900, 3.6], to: [1770, 900, 3.2], radius: 0.24, endRadius: 0.4, color: duct }, { from: [1770, 900, 3.2], to: [1770, 900, 3.18], radius: 0.2, color: darken(frame) },
  { from: [1985, 1322, 3.45], to: [1985, 1010, 3.45], radius: 0.16, color: duct }, { from: [1985, 1018, 3.45], to: [1985, 970, 3.3], radius: 0.16, color: duct }, { from: [1985, 975, 3.33], to: [1985, 965, 3.02], radius: 0.16, color: duct },
  { from: [1985, 965, 3.06], to: [1985, 965, 3], radius: 0.18, endRadius: 0.27, color: duct }, { from: [1985, 965, 3], to: [1985, 965, 2.99], radius: 0.15, color: darken(frame) },
  { from: [700, 150, 3.9], to: [700, 1330, 3.9], radius: 0.2, color: duct },
  // Small white pendants on stems.
  ...PENDANTS.flatMap(([x, y]): PlanTube[] => [{ from: [x, y, 3.2], to: [x, y, HIGH], radius: 0.008, color: white }, { from: [x, y, HIGH - 0.03], to: [x, y, HIGH], radius: 0.07, color: white }, { from: [x, y, 3.04], to: [x, y, 3.22], radius: 0.085, endRadius: 0.035, color: white }, { from: [x, y, 3.05], to: [x, y, 3.02], radius: 0.065, color: bulb, glow: true }]),
  // Cobalt cones over the desk.
  ...CONES.flatMap(([x, y]): PlanTube[] => [{ from: [x, y, 2.3], to: [x, y, LOW], radius: 0.008, color: black }, { from: [x, y, LOW - 0.03], to: [x, y, LOW], radius: 0.07, color: black }, { from: [x, y, 1.98], to: [x, y, 2.32], radius: 0.1, endRadius: 0.04, color: cobalt }, { from: [x, y, 1.99], to: [x, y, 1.97], radius: 0.075, color: [0.5, 0.45, 1, 1], glow: true }]),
  // Black spot heads, on the cafe ceiling and under the lounge trusses.
  ...SPOTS.flatMap(([x, y, h]): PlanTube[] => [{ from: [x, y, h - 0.12], to: [x, y, h], radius: 0.03, color: black }, { from: [x, y, h - 0.1], to: [x + 8, y + 5, h - 0.25], radius: 0.05, color: black }, { from: [x + 8, y + 5, h - 0.25], to: [x + 8.6, y + 5.4, h - 0.262], radius: 0.042, color: bulb, glow: true }]),
  // Clock by the shelves.
  { from: [1335, 1420, 2], to: [1335, 1417, 2], radius: 0.13, color: steel }, { from: [1335, 1417, 2], to: [1335, 1416, 2], radius: 0.11, color: white },
  // Coffee urns, bins and trophies are round.
  ...[1925, 1970, 2015].map((y): PlanTube => ({ from: [2268, y, 0.94], to: [2268, y, 1.38], radius: 0.11, color: steel })), { from: [2268, 2070, 0.94], to: [2268, 2070, 1.12], radius: 0.05, color: white },
  ...FLOWERS.flatMap(([y, h, r], f) => [...Array.from({ length: 6 }, (_, i): PlanTube => { const a = i * Math.PI / 3 + f, d = 0.2 + (i % 3) * 0.35; return { from: [X.west + 5, y + Math.cos(a) * r * 75, h + Math.sin(a) * r * 0.75], to: [X.west + 6.4 + d, y + Math.cos(a) * r * 75, h + Math.sin(a) * r * 0.75], radius: r * 0.62, color: flower[(i + f) % 3]! }; }),
    { from: [X.west + 5, y, h] as const, to: [X.west + 8, y, h] as const, radius: r * 0.28, color: [0.95, 0.8, 0.3, 1] as const }]),
];
const beams: PlanBeam[] = [
  // The mullion that leans across the east glazing.
  { from: [X.entry + 10, 1130, 0], to: [X.entry + 10, 1210, HIGH], size: [0.16, 0.07], color: frame },
  // Underside of the stair over the shelves, climbing to the west.
  { from: [1545, 1455, 1.9], to: [1325, 1455, 2.78], size: [2.3, 0.1], color: mauve },
  ...TRUSSES.flatMap((y) => [
    ...[3.25, 3.65].map((h): PlanBeam => ({ from: [TRUSS[0], y, h], to: [TRUSS[1], y, h], size: [0.07, 0.07], color: darken(frame) })),
    ...Array.from({ length: 22 }, (_, i): PlanBeam => ({ from: [TRUSS[0] + i * 40, y, i % 2 ? 3.65 : 3.25], to: [TRUSS[0] + (i + 1) * 40, y, i % 2 ? 3.25 : 3.65], size: [0.03, 0.03], color: darken(frame) })),
  ]),
];

/** A square cafe table with chairs above, right of, below and left of it. */
const table = (x: number, y: number, chairs: readonly (Color | undefined)[], top: Color = [0.36, 0.33, 0.36, 1]): PlanFurniture[] => [
  { kind: "pedestalTable", at: [x, y], size: [0.75, 0.75], color: top, trim: steel },
  ...chairs.flatMap((color, i): PlanFurniture[] => color ? [{ kind: "diningChair", at: [x + [0, 58, 0, -58][i]!, y + [-58, 0, 58, 0][i]!], turn: 180 + i * 90, color, trim: color }] : []),
];
const armchair = (x: number, y: number, turn: number): PlanFurniture => ({ kind: "armchair", at: [x, y], turn, color: navy });
const furniture: PlanFurniture[] = [
  ...table(1985, 895, [white, undefined, white, white]), ...table(1985, 1100, [lime, undefined, undefined, white]),
  ...table(1665, 1450, [white, white, lime, undefined]), ...table(1665, 1740, [white, white, white, undefined]), ...table(1665, 2010, [white, orange, white, undefined]),
  ...table(1930, 1470, [white, white, orange, white]), ...table(1925, 1990, [white, white, white, lime]), ...table(2140, 2080, [orange, undefined, undefined, white]),
  { kind: "officeChair", at: [1420, 1180], turn: 30 }, { kind: "pedestalTable", at: [1420, 985], turn: 9, size: [1.3, 0.5], color: [0.55, 0.52, 0.52, 1], trim: black },
  { kind: "bin", at: [2262, 1370], color: steel }, { kind: "bin", at: [2222, 1370], color: steel },
  // Two groups of armchairs round low white tables, and white tables with pale blue chairs along the west side.
  ...[[640, 400], [640, 790]].flatMap(([x, y]): PlanFurniture[] => [armchair(x! - 135, y! - 45, 90), armchair(x! - 135, y! + 55, 90), armchair(x! + 135, y! - 45, 270), armchair(x! + 135, y! + 55, 270), { kind: "coffeeTable", at: [x!, y!], size: [0.6, 1.1], color: white, trim: steel }]),
  { kind: "sofa", at: [330, 1285], size: [1.95, 0.85], color: navy }, armchair(520, 1230, 300),
  ...[250, 610, 930].flatMap((y) => table(235, y, [[0.6, 0.72, 0.82, 1], white, [0.6, 0.72, 0.82, 1], undefined], white)),
];

// Outside: plaza, the row of parked cars and a brick front across Vanderbilt Place, the hedge and the lot to the east, brick across 25th Avenue.
function outside(): PlanBackdrop {
  const boxes: PlanBackdrop["boxes"][number][] = [], add = (rect: PlanRect, y: number, top: number, color: Color): void => { boxes.push({ rect, y, h: top - y, color }); };
  const brick: Color = [0.55, 0.33, 0.26, 1], glass: Color = [0.3, 0.37, 0.44, 1], asphalt: Color = [0.33, 0.33, 0.35, 1], sky: Color = [0.75, 0.9, 1.15, 1];
  add([-9000, 9000, -9000, 9000], -0.9, -0.8, asphalt); add([1200, 2430, -100, 2700], -0.3, -0.12, [0.72, 0.68, 0.6, 1]); add([-150, 1200, -150, 110], -0.3, -0.12, [0.3, 0.42, 0.2, 1]); add([-300, 60, -150, 1500], -0.3, -0.12, [0.3, 0.42, 0.2, 1]);
  add([2380, 2425, 40, 600], -0.12, 0.65, [0.72, 0.66, 0.55, 1]); add([2200, 2370, 980, 1290], -0.12, 1.75, [0.13, 0.26, 0.12, 1]); add([2110, 2230, 900, 1000], -0.12, 1.2, [0.17, 0.31, 0.14, 1]);
  add([-600, 1150, -30, 10], -0.3, 0.2, [0.62, 0.56, 0.45, 1]);
  for (const [i, x] of [-500, 100, 700, 1300, 1900, 2500].entries()) { const paint = pick([[0.13, 0.13, 0.15, 1], [0.7, 0.71, 0.72, 1], [0.2, 0.26, 0.4, 1]], i, 1); add([x, x + 440, -700, -520], -0.6, 0.05, paint); add([x + 90, x + 340, -685, -535], 0.05, 0.55, [0.16, 0.19, 0.23, 1]); }
  for (const [i, y] of [300, 850, 1400, 1950].entries()) { const paint = pick([[0.5, 0.1, 0.1, 1], [0.75, 0.75, 0.74, 1], [0.16, 0.17, 0.2, 1]], i, 2); add([2560, 3000, y, y + 180], -0.6, 0.05, paint); add([2640, 2890, y + 15, y + 165], 0.05, 0.55, [0.16, 0.19, 0.23, 1]); }
  add([-2500, 5200, -2700, -2500], -1, 11, brick); add([-3000, -2800, -2300, 5000], -1, 11, brick); add([5600, 5800, -2300, 5000], -1, 9, [0.68, 0.6, 0.5, 1]);
  for (const h of [0.6, 4, 7.4]) {
    for (let x = -2200; x < 5000; x += 420) add([x, x + 200, -2500, -2490], h, h + 2, glass);
    for (let y = -2000; y < 4800; y += 420) { add([-2800, -2790, y, y + 200], h, h + 2, glass); if (h < 7) add([5590, 5600, y, y + 200], h, h + 2, glass); }
  }
  add([-9200, -9000, -9000, 9000], -2, 60, sky); add([9000, 9200, -9000, 9000], -2, 60, sky); add([-9000, 9000, -9200, -9000], -2, 60, sky); add([-9000, 9000, 9000, 9200], -2, 60, sky);
  return { boxes, sun: [0.5, 0.6, 0.8], shade: 0.72 };
}

export const GRINS_INTERIOR: InteriorPlan = {
  slug: "grins",
  buildingId: "way/544597208",
  landmark: "Ben Schulman Center for Jewish Life",
  entranceNames: ["vestibule", "east-hall"],
  grid: 59.4,
  elevation: 4700,
  storey: STOREY,
  frame: { px: [0, 0], uw: [-484, 146], pxPerM: 100, top: "-w" },
  finish: { floor: grout, ceiling: [0.72, 0.69, 0.63, 1], wall: mauve, door: wood, stair: steel, rail: frame },
  lightColor: [1, 0.93, 0.83],
  glass: { tint: [0.82, 0.88, 0.9], alpha: 0.12 },
  backdrop: outside(),
  floors: [{
    id: "1", y: 0,
    slabs: [[70, 1200, 110, 1360], [1200, 2080, 600, 1340], [1200, 1530, 1340, 1580], [1530, 2320, 1340, 2620]],
    walls,
    paths: [{ points: sageWall, t: T }],
    rooms: [{ name: "Entry", at: [1720, 900] }, { name: "Cafe", at: [1800, 1740] }, { name: "Lounge", at: [430, 1100] }, { name: "Front desk", at: [1360, 1250] }],
    lights: [[1700, 850, 3.5], [1900, 1150, 3.5], [1360, 1180, 2.6], [1800, 1600, 2.7], [1950, 2050, 2.7], [350, 450, 3.4], [350, 950, 3.4], [820, 650, 3.4]],
    hideLamps: true,
    areas: [
      ...CARPET.map((rect) => ({ rect, floor: { kind: "carpet", color: plum } as const })),
      { rect: [1200, 2070, 600, 1330], ceiling: { kind: "tile", height: HIGH, color: [0.86, 0.8, 0.71, 1] }, wall: { kind: "paint", color: cream } },
      ...([[1385, 2070, 600, 640], [2030, 2070, 600, 1318]] as const).map((rect) => ({ rect, wall: { kind: "paint", color: frame } as const })), // wall between the panes reads as frame
      { rect: [1540, 2320, 1330, 2620], ceiling: { kind: "tile", height: LOW, lights: { kind: "can", every: [1.83, 1.83] } }, wall: { kind: "paint", color: mauve }, base: { color: black } },
      { rect: [1200, 1540, 1340, 1580], ceiling: { kind: "plain", height: LOW, color: mauve }, wall: { kind: "paint", color: mauve }, base: { color: black } },
      { rect: [70, 1200, 110, 1360], wall: { kind: "paint", color: lounge }, base: { color: black } },
      { rect: [990, 1240, 1160, 1420], wall: { kind: "paint", color: sage }, base: { color: black } },
    ],
    fixtures: [...glazing, ...flooring, ...reception, ...counter, ...stations, ...bins, ...loungeDecor],
    prisms: [
      { points: BULKHEAD, y: LOW, h: 0.05, color: mauve }, { points: BULKHEAD, y: LOW + 0.05, h: STOREY - LOW - 0.21, color: white },
      ...tower, ...print,
      ...desk(6, 60, 0, 0.1, black), ...desk(0, 65, 0.1, 1.03, oak, true), ...[0.4, 0.72].flatMap((y) => desk(-0.6, 1, y, y + 0.012, greyTop)), ...desk(-4, 69, 1.03, 1.09, greyTop),
    ],
    furniture,
    beams,
    tubes,
  }],
};

function darken([r, g, b]: Color): Color { return [r * 0.72, g * 0.72, b * 0.72, 1]; }
