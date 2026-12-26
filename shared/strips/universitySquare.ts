// University Square on 19th Avenue at Chet Atkins: two arms of six sided white bays, stepping down from the tall inner corner to their ends. Outlines from the
// 2026 aerial, heights from the laser scan. x runs along the south arm, back across it; the north arm lies at negative x and back.
import { type Lot, type Op, type Tone, type Win } from "../broadway/kit";
import { unit, walls } from "./belcourtEast";
import { type P2 } from "./campusRoofs";
import { noRoofKit, shell } from "./commonsEdge";
import { arc, steps, tree } from "./kitParts";

type Pt = readonly [number, number]; // x, back
/** The scan measures from the lowest ground under the walls, which lies this far under the lot's floor. */
const BASE = 4.9, FLOOR = 3.02;
const BAYS: readonly { top: number; tone: Tone; ring: readonly Pt[] }[] = [
  { top: 15.5, tone: "copperRed", ring: [[39.76, 0.32], [34.99, 4.44], [34.99, 15.24], [39.76, 19.49], [44.53, 14.92], [44.53, 5.08]] }, // end of the south arm
  { top: 26.4, tone: "trimWhite", ring: [[30.22, -0.13], [26.21, 4.44], [26.21, 16.19], [30.22, 19.24], [34.99, 14.92], [34.99, 4.44]] }, // its second bay
  { top: 34.7, tone: "stone", ring: [[17.49, -0.32], [13.04, 4], [13.04, 14.29], [17.62, 19.05], [22.26, 16.19], [22.26, 2.22]] }, // its deck
  { top: 34.7, tone: "stone", ring: [[22.26, 2.22], [22.26, 16.19], [26.21, 16.19], [26.21, 2.22]] },
  { top: 37.7, tone: "brown", ring: [[7.95, -0.76], [3.18, 3.49], [3.18, 14.29], [7.95, 18.73], [13.04, 14.29], [13.04, 4.13]] }, // the main roof, south half
  { top: 37.7, tone: "brown", ring: [[0, 1.9], [-4.77, 5.71], [-4.13, 9.84], [3.18, 14.29], [3.18, 3.49]] },
  { top: 37.7, tone: "brown", ring: [[13.04, 7.94], [13.04, 13.65], [17.81, 13.65], [17.81, 7.94]] },
  { top: 37.7, tone: "brown", ring: [[-13.04, -2.54], [-4.77, 6.03], [0, 1.9], [-5.41, -5.4]] }, // the main roof, north half
  { top: 37.7, tone: "brown", ring: [[-15.27, -15.05], [-20.04, -9.52], [-13.04, -2.54], [-5.41, -5.4], [-0.64, -9.84], [-5.28, -15.05]] },
  { top: 37.7, tone: "brown", ring: [[-15.27, -20.13], [-15.27, -15.05], [-9.22, -15.05], [-9.22, -20.13]] },
  { top: 34.7, tone: "stone", ring: [[-15.27, -24.13], [-19.4, -19.68], [-15.27, -15.05], [-5.28, -15.05], [-0.64, -19.49], [-4.45, -24.13]] }, // deck of the north arm
  { top: 34.7, tone: "stone", ring: [[-15.59, -28.25], [-15.59, -24.13], [-4.45, -24.13], [-4.45, -28.25]] },
  { top: 26.4, tone: "roofTin", ring: [[-15.27, -37.14], [-20.04, -32.38], [-15.59, -28.25], [-4.13, -28.25], [-0.45, -31.87], [-4.77, -37.27]] }, // its second bay
  { top: 15.6, tone: "slate", ring: [[-15.59, -46.03], [-19.4, -41.59], [-15.27, -37.14], [-4.77, -37.14], [-0.45, -40.83], [-4.77, -46.03]] }, // its end
];
/** Stair towers, white with brown caps: top, x from and to, back from and to. */
const TOWERS: readonly (readonly [number, number, number, number, number])[] = [[39.6, 22.26, 26.21, -0.9, 4.76], [38.6, 22.26, 25.95, 13.9, 19.5], [38.6, -20.2, -15, -28.06, -24.57], [39.8, -5.6, 0.1, -27.94, -24]];
/** Slanting faces with a balcony on every floor: from, to, the scan's heights at foot and head, and whether the sun is on it. */
const LOGGIAS: readonly (readonly [Pt, Pt, number, number, boolean])[] = [
  [[39.76, 19.49], [44.53, 14.92], 7.4, 15.2, true], [[44.53, 5.08], [39.76, 0.32], 7.4, 15.2, false], [[30.22, 19.24], [34.99, 14.92], 7.4, 26, true], [[34.99, 4.44], [30.22, -0.13], 7.4, 26, false], [[17.62, 19.05], [22.26, 16.19], 7.4, 34.2, true], [[22.26, 2.22], [17.49, -0.32], 7.4, 34.2, false],
  [[7.95, 18.73], [13.04, 14.29], 7.4, 35.4, true], [[13.04, 4.13], [7.95, -0.76], 7.4, 35.4, false], [[-0.64, -9.84], [-5.28, -15.05], 4.6, 35.4, false], [[-15.27, -15.05], [-20.04, -9.52], 4.6, 35.4, false], [[-0.64, -19.49], [-4.45, -24.13], 4.6, 34.2, false], [[-15.27, -24.13], [-19.4, -19.68], 4.6, 34.2, false],
  [[-0.45, -31.87], [-4.77, -37.27], 4.6, 26, false], [[-15.27, -37.14], [-20.04, -32.38], 4.6, 26, false], [[-0.45, -40.83], [-4.77, -46.03], 4.6, 15.2, false], [[-15.59, -46.03], [-19.4, -41.59], 4.6, 15.2, false],
];
const prism = (ring: readonly Pt[], from: number, to: number, tone: Tone): Op => ({ k: "ramp", pts: ring.map(([x, b]): [number, number] => [x, -b]), tops: ring.map(() => +(to - BASE).toFixed(2)), deep: +(to - from).toFixed(2), tone });
/** The outline drawn in a little toward its middle, by share. */
const inset = (ring: readonly Pt[], share: number): Pt[] => { const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cb = ring.reduce((s, p) => s + p[1], 0) / ring.length; return ring.map(([x, b]) => [+(x + (cx - x) * share).toFixed(3), +(b + (cb - b) * share).toFixed(3)]); };
/** A flat panel on a slanting wall from a to b: its part from s to t of the way, from y0 to y1 in the scan's heights, standing `out` proud on the side away from c. */
function panel(a: Pt, b: Pt, s: number, t: number, y0: number, y1: number, out: number, c: Pt, tone: Tone): Op {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), at = (q: number): Pt => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q]; let n: Pt = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
  if ((a[0] - c[0]) * n[0] + (a[1] - c[1]) * n[1] < 0) n = [-n[0], -n[1]];
  const p = at(s), q = at(t); return prism([p, q, [q[0] + n[0] * out, q[1] + n[1] * out], [p[0] + n[0] * out, p[1] + n[1] * out]].map(([x, d]): Pt => [+x!.toFixed(3), +d!.toFixed(3)]), y0, y1, tone);
}
const centers = BAYS.map((b) => inset(b.ring, 1)[0]!), nearest = (a: Pt, b: Pt): Pt => { const m: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return centers.reduce((best, c) => (Math.hypot(c[0] - m[0], c[1] - m[1]) < Math.hypot(best[0] - m[0], best[1] - m[1]) ? c : best)); };
/** A stack of balconies: a dark opening the height of the wall, a white slab and a pale rail on every floor. */
const loggia = ([a, b, y0, y1, sun]: (typeof LOGGIAS)[number]): Op[] => { const c = nearest(a, b), n = Math.floor((y1 - y0 - 0.4) / FLOOR), from = y1 - n * FLOOR; return [panel(a, b, 0.14, 0.86, from, y1 - 0.3, 0.1, c, sun ? "wood" : "plank"), ...steps(from, FLOOR, n).flatMap((y) => [panel(a, b, 0.13, 0.87, y - 0.3, y + 0.25, 0.3, c, "chalk"), panel(a, b, 0.14, 0.86, y + 0.25, y + 1.1, 0.2, c, "stone")])]; };
/** Glass from top to bottom in two panes a floor, on a slanting wall. */
const glazed = (a: Pt, b: Pt, s: number, t: number, y0: number, y1: number, c: Pt): Op[] => { const n = Math.floor((y1 - y0) / FLOOR), m = (s + t) / 2; return [panel(a, b, s, t, y0, y1, 0.16, c, "indigo"), ...steps(y0, FLOOR, n + 1).map((y) => panel(a, b, s, t, y - 0.12, y + 0.22, 0.24, c, "chalk")), panel(a, b, m - 0.02, m + 0.02, y0, y1, 0.24, c, "chalk")]; };

export function universitySquare(): Lot {
  const u: P2 = [-34.2, 11], front = 14.1, W = 45.2, D = 20, E = -45.8, k = shell("S", u, front), dark = { panes: "pane", frame: "iron", trim: 0.05, deep: 0.16, cols: 2, bar: 0.5 } as const, y = (h: number): number => +(h - BASE).toFixed(2);
  const pairs = (w: ReturnType<typeof k.front>, ps: readonly number[], y0: number, y1: number, wide = 1.1): void => { for (let h = y1 - FLOOR + 0.6; h > y0 + 0.3; h -= FLOOR) for (const p of ps) w.win(p, y(h), wide, 1.7, { ...dark, cols: 1 }); };
  // the blunt ends of the bays have two columns of small windows
  pairs(k.right(44.53), [7.4, 12.6], 7.4, 15.4); pairs(k.right(34.99), [6.6, 13], 15.6, 26.2); pairs(k.front(-46.03), [-13, -7.4], 4.6, 15.4); pairs(k.front(-37.2), [-13, -7.4], 15.6, 26.2);
  // stair towers: a tall double strip of glass outward, a narrow one toward the arm's end
  for (const [i, [top, x0, x1, b0, b1]] of TOWERS.entries()) {
    const south = i < 2, m = (x0 + x1) / 2, c = (b0 + b1) / 2, w = south ? (i ? k.back(b1) : k.front(b0)) : i === 2 ? k.left(x0) : k.right(x1), e = south ? k.right(x1) : k.front(b0);
    for (let h = top - FLOOR - 0.6; h > 8; h -= FLOOR) { w.win(south ? m : c, y(h), 2.3, 2.7, { ...dark, trim: 0.08 }); e.win(south ? c + (i ? 1.2 : -1.2) : m + (i === 2 ? -1.2 : 1.2), y(h), 1.1, 2.4, { ...dark, cols: 1 }); }
  }
  // the two long car decks at the foot, white with rows of slots
  const south = k.back(D), north = k.left(-20), nose = k.front(E), inner = k.front(0), court = k.right(0), end = k.right(W);
  for (const [w, a, b, ys] of [[south, 9, 44.6, [4, 6]], [end, 1, 19, [4.6, 6.2]], [inner, 12, 44, [4.2, 6]], [north, -45, -10, [1, 3]], [nose, -19, -1, [1, 3]], [court, -45, -13, [1, 3]]] as const) for (const h of ys) for (const q of steps(a + 1.6, 5, Math.floor((b - a) / 5))) w.op(q + 1, y(h), 4.2, 0.95, 0.12, "indigo");
  // the low hall in the corner with the front door under a white canopy
  const hall = k.front(-11.6); for (const p of [2.2, 5.6, 9]) hall.win(p, 0.4, 2.8, 2.7, { ...dark, cols: 3 }); hall.op(5.6, 3.3, 10.6, 0.5, 0.4, "chalk"); hall.op(4.6, 3.1, 7.4, 0.35, 4.4, "chalk"); for (const p of [1.4, 7.8]) hall.op(p, 0, 0.35, 3.1, 4.2, "chalk"); hall.door(4.2, 1.8, 2.3, "University Square");
  const lift: readonly Pt[] = [[-0.95, -3.37], [-4.45, 0.44], [-2.54, 2.54], [1.59, -1.59]], mid: readonly Pt[] = [[-11.45, 1.27], [-12.9, 3.0], [-5.3, 10.9], [-3.18, 8.89]], seg = (r: readonly Pt[], i: number): [Pt, Pt] => [r[i]!, r[(i + 1) % r.length]!], inside: Pt = [-2, 0];
  const garage = (s: number, t: number, a: Pt, b: Pt): Op => panel(a, b, s, t, 0, 7.6, 0.14, inside, "ink"), faceN: [Pt, Pt] = [[-20.04, -9.52], [-11.6, 0.3]], faceS: [Pt, Pt] = [[-3.6, 9.9], [7.95, 18.73]];
  const wins: Win[] = [];
  return { id: "way/592153812", name: "University Square Condos", side: "S", u, front, depth: D, height: y(7.4), tall: y(43), wall: "chalk", cover: 0,
    // plain boxes inside the slanting walls: what a player bumps into
    blocks: [{ x: [35.5, 44], back: [5.2, 14.8], top: y(15.2), wall: "chalk" }, { x: [26.4, 34.6], back: [4.6, 14.8], top: y(26), wall: "chalk" }, { x: [13.2, 26], back: [4.2, 14.2], top: y(34.4), wall: "chalk" }, { x: [3.4, 13], back: [3.6, 14.2], top: y(37.4), wall: "chalk" }, { x: [-15, -5.6], back: [-23.8, -5.6], top: y(34.4), wall: "chalk" }, { x: [-15, -4.8], back: [-37, -24], top: y(26), wall: "chalk" }, { x: [-15.4, -5], back: [-45.8, -37], top: y(15.2), wall: "chalk" },
      { x: [-20, 0], back: [E, -6], top: y(4.6), wall: "chalk" }, { x: [0.4, 11], back: [-11.6, 0], top: y(8.7), wall: "chalk" }, ...TOWERS.map(([top, x0, x1, b0, b1]) => ({ x: [x0, x1] as const, back: [b0, b1] as const, top: y(top), wall: "chalk" as const }))],
    outline: ([[-20, E], [0, E], [0, -11.6], [11, -11.6], [11, 0], [W, 0], [W, D], [8.4, D], [-5, 11], [-13, 3], [-20, -8.8]] as const).map(([x, b]): [number, number] => [u[1] - x, front + b]), windows: wins, doors: [],
    ops: [noRoofKit, ...k.ops, ...BAYS.flatMap(({ top, tone, ring }) => [prism(ring, 0.2, top + 0.45, "chalk"), prism(inset(ring, 0.05), top + 0.3, top + 0.52, tone)]), ...LOGGIAS.flatMap(loggia),
      ...TOWERS.flatMap(([top, x0, x1, b0, b1]) => [unit((x0 + x1) / 2, y(top), (b0 + b1) / 2, x1 - x0 + 0.1, 0.2, b1 - b0 + 0.1, "brown"), { k: "tank", x: (x0 + x1) / 2, y: y(top) + 0.2, back: (b0 + b1) / 2, r: 0.5, h: 0.6, tone: "trimWhite" } satisfies Op]),
      // the lift tower in the inner corner, its glass to the court; the tall bay in the middle of the long back wall
      prism(lift, 4, 43, "chalk"), prism(inset(lift, 0.08), 42.9, 43.15, "brown"), ...glazed(...seg(lift, 3), 0.22, 0.78, 10, 41.6, inside), prism(mid, 0.2, 39, "chalk"), ...glazed(mid[1]!, mid[2]!, 0.4, 0.6, 9, 36.4, inside),
      // the long white wall toward 18th: blank, a dark slot on each side of the bay, garage doors at the foot
      ...glazed(...faceN, 0.9, 0.99, 9, 36, inside), ...glazed(...faceS, 0.02, 0.09, 9, 36, inside), garage(0.84, 0.99, ...faceN), garage(0.03, 0.24, ...faceS), panel(...faceN, 0, 1, 37.6, 38.6, 0.2, inside, "chalk"), panel(...faceS, 0, 1, 37.6, 38.6, 0.2, inside, "chalk"),
      // metal roofs: over the car decks, over the link behind the hall
      unit(22.8, y(7.4), 10, 44.6, 0.1, 19.6, "trimWhite"), unit(-10, y(4.6), -25.6, 19.6, 0.1, 40, "roofTin"), prism([[0, -9.21], [-5.41, -4.76], [3.18, 3.49], [7.95, -0.32]], 4, 9.6, "roofTin"), unit(5.7, y(8.7), -5.8, 10.8, 0.1, 11.4, "slate"),
      // the gardens on top: turf and red tile at the south end, decks with planters, white sheds
      prism([[39.76, 1.4], [35.8, 5], [35.8, 8.6], [43.7, 8.6], [43.7, 5.6]], 15.6, 16.12, "turf"), ...[[36, 6.4], [36, 12.6]].map(([x, b]) => unit(x!, y(16), b!, 1.8, 2.2, 3.2, "chalk")), unit(39.6, y(16), 12, 2, 0.8, 1.4, "trimWhite"), ...[[-36.4, -13.4], [-36.4, -8]].map(([b, x]) => unit(x!, y(16.1), b! - 0.9, 3.4, 2.1, 1.8, "chalk")), ...[6.6, 11.4].flatMap((b) => [28, 30.2].map((x) => unit(x, y(26.9), b, 1.3, 1, 2, "steel"))), ...[-31, -33.4].map((b) => unit(-10, y(26.9), b, 3.4, 0.9, 1.4, "steel")),
      ...[[18, 3], [23.6, 5.4], [24, 11.4], [20, 14.6]].flatMap(([x, b]) => [unit(x!, y(35.1), b!, 1.6, 0.9, 1.2, "moss")]), ...[[-13.6, -22], [-7, -17], [-8, -21], [-12.4, -26]].flatMap(([x, b]) => [unit(x!, y(35.1), b!, 1.4, 0.8, 1.4, "plank")]), ...[[9, 1.6], [9, 16], [-17, -9], [-3.4, -10], [-2, 7]].map(([x, b]) => unit(x!, y(38.2), b!, 1.2, 1, 1.2, "trimWhite")),
      // the pool in its bend with tan paving behind a dark slat fence
      { k: "ramp", pts: [[45.3, -5], [55.4, -5], [58.4, -15.8], [45.3, -20.4]], tops: [-0.04, -0.04, -0.04, -0.04], deep: 1.2, tone: "tan" }, { k: "ramp", pts: [[37.4, -20.4], [54.4, -20.4], [46.4, -30.4], [37.4, -30.4]], tops: [-0.04, -0.04, -0.04, -0.04], deep: 1.6, tone: "tan" }, { k: "ramp", pts: [[45.3, -15], [58.4, -15.7], [54, -21], [45.3, -20.5]], tops: [-0.03, -0.03, -0.03, -0.03], deep: 1.2, tone: "tan" },
      ...(["trimWhite", "azure"] as const).flatMap((tone, i) => ([[[41, 22], [41, 27.6], [44.4, 28], [49.4, 23.6], [46.6, 21]], [[46.6, 21], [49.4, 23.6], [55, 17.4], [53, 14.6], [47.4, 15.6]]] as const).map((r) => prism(i ? inset(r, 0.07) : r, BASE - 0.4, BASE + 0.03 + i * 0.05, tone))), ...[[50, 9], [53, 9.6], [38.8, 23], [38.8, 25.6], [47.4, 11]].map(([x, b]) => unit(x!, 0, b!, 0.8, 0.4, 1.9, "trimWhite")),
      ...([[[37.3, 20.6], [37.3, 30.5]], [[37.3, 30.5], [46.6, 30.5]], [[46.6, 30.5], [58.6, 15.8]], [[58.6, 15.8], [55.5, 4.9]], [[55.5, 4.9], [45.4, 4.9]]] as const).flatMap(([a, b]) => [panel(a, b, 0, 1, BASE - 0.6, BASE + 1.3, 0.08, [48, 20], "slate")]),
      // planted edges, the walled bend of the drive, trees on the court
      unit(-10, -5, -48, 14, 1, 2.2, "moss"), unit(3.4, -3, -30, 1.6, 2, 9, "moss"), unit(26, -1, -2.6, 24, 1.3, 1.4, "moss"), { k: "ramp", pts: [[-23.4, 44.4], [-36.6, 44.4], [-36.6, 44], [-23.4, 44]], tops: [-3.3, -3.4, -3.4, -3.3], deep: 1.6, tone: "chalk" }, unit(-23.2, -5.2, -47.4, 0.4, 1.9, 6.4, "chalk"), // the walled drive down at the far corner
      unit(13.5, -2.4, -17.5, 3.2, 1.1, 3.2, "stone"), unit(13.5, -1.3, -17.5, 2.8, 0.6, 2.8, "moss"), unit(12.4, -1.6, -7, 1.8, 1.2, 9, "moss"), ...[[36.4, 21.8], [30, 21.6], [20, 21.4], [12, 21.2]].map(([x, b]) => unit(x!, -2.2, b!, 4.6, 1.5 + x! * 0.02, 1.6, "moss")), ...steps(31.4, 1, 5).map((x): Op => ({ k: "ramp", pts: [[x, -18.6], [x + 0.16, -18.6], [x + 2.4, -28], [x + 2.24, -28]], tops: [-0.85, -0.85, -0.95, -0.95], deep: 0.3, tone: "trimWhite" })), ...tree(14, -22, -1.6, 10), ...tree(20, -26, -1, 6), ...tree(-24, -44, -4.8, 6), ...tree(50, 4, -0.6, 6)],
    signs: [{ x: 4.6, y: 3.16, w: 6.4, h: 0.36, lines: ["UNIVERSITY SQUARE"], font: "tall", bg: "#e9e7e0", ink: "#2b2f33", out: 16.1, neon: 0.5 }], ...walls(k), note: "Its corner entry is hidden by a tree in every view" };
}
