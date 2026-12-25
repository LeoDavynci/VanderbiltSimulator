import { ARENA } from "./landmarks";
import { GARAGE_DOORS } from "../garagePlan";
import { awning, box, cornice, hoods, row, type Lot, type Op, type Sign, type SignFont, type Win } from "./kit";

// The block between 6th and Rep. John Lewis Way (5th): Fifth + Broadway on the north side, Bridgestone Arena on the south. Sources as in north.ts.

const plMid = [10.4, 13.7, 17.0, 20.3, 23.5].flatMap((y): Win[] => [...row(4.6, 27.2, 4, y, 5.2, 2.6, { cols: 5, panes: "pane", frame: "iron", trim: 0.07, bar: 0.36 }), ...row(29, 44, 3, y, 4.6, 2.6, { cols: 4, panes: "pane", frame: "iron", trim: 0.07, bar: 0.36 })]);
const plDoors = [{ x: 29.4, w: 2.6, h: 2.8, name: "Eddie V's" }, { x: 12.8, w: 1.4, h: 2.4, name: GARAGE_DOORS.broadway }, { x: 6.4, w: 8.6, h: 2.9, name: GARAGE_DOORS.mouth, unseen: true as const, y: 0.93, back: 5, walkIn: true as const }];
// The lane side: shops under a steel balcony with more behind it, then flats. After a photo of February 2026; the shop names are ours.
const LANE = Array.from({ length: 8 }, (_, i) => 4.9 + i * 9.2), laneShops: readonly (readonly [string, SignFont, string, string])[] = [
  ["BOOTS WITH OPINIONS", "west", "#1d1a18", "#ffcf7a"], ["PARKING", "sans", "#1c4c8c", "#ffffff"], ["Hat Therapy", "script", "#1b2a3a", "#8fd0ff"], ["DENIM CONFESSIONAL", "slab", "#16324f", "#f4efe2"],
  ["SNEAKERS, MOSTLY WHITE", "tall", "#f2efe6", "#17181a"], ["Pie Before Noon", "script", "#5a1f2a", "#ffe1b8"], ["RECORDS & REGRETS", "west", "#201426", "#ffb0dc"], ["LAST CHANCE SOCKS", "slab", "#24462f", "#f4efe2"]];
const placeLane: NonNullable<Lot["flank"]> = {
  at: "right",
  windows: [...LANE.flatMap((c, i): Win[] => [...[-2.75, 2.75].map((d): Win => ({ x: +(c + d).toFixed(2), y: 0.45, w: 3.0, h: 3.2, cols: 2, panes: "pane", frame: "iron", trim: 0.08 })), ...(i % 2 === 1 && i !== 1 ? [{ x: c, y: 0.45, w: 1.7, h: 3.2, cols: 1, panes: "pane" as const, frame: "iron" as const, trim: 0.08 }] : [])]),
    ...LANE.flatMap((c) => [-2.3, 2.3].map((d): Win => ({ x: +(c + d).toFixed(2), y: 5.5, w: 3.9, h: 2.7, cols: 3, panes: "pane", frame: "iron", trim: 0.07 }))), ...[10.4, 13.7, 17.0, 20.3, 23.5].flatMap((y) => row(2, 84, 12, y, 5.2, 2.6, { cols: 4, panes: "pane", frame: "iron", trim: 0.07, bar: 0.36 }))],
  doors: LANE.flatMap((x, i) => (i === 1 ? [{ x, w: 1.6, h: 2.5, name: GARAGE_DOORS.lane }] : i % 2 === 0 ? [{ x, w: 1.7, h: 2.6, name: laneShops[i]![0].replace(/\b(\w)(\w*)/g, (_, a: string, b: string) => a + b.toLowerCase()) }] : [])),
  ops: [box(37.4, 3.95, 74.8, 0.75, 0.3, "steel"), box(37.4, 4.7, 74.8, 0.12, 0.6, "ink"), box(37.4, 5.0, 74.8, 0.26, 1.75, "steel"), box(37.4, 8.5, 74.8, 0.3, 0.9, "steel"), box(37.4, 9.3, 75, 0.4, 0.24, "red"),
    ...[5.75, 6.05, 6.35].map((y, i) => box(37.4, y, 74.8, i === 2 ? 0.08 : 0.04, 1.74, "ink", -1.68)), ...LANE.flatMap((c) => [c - 4.6, c]).map((x) => box(Math.max(0.2, x), 5.26, 0.06, 1.1, 1.74, "ink", -1.66)),
    ...LANE.map((c) => box(Math.max(0.3, c - 4.6), 0, 0.26, 5.0, 1.62, "steel", -1.34)), ...LANE.filter((_, i) => i % 2 === 0).map((c): Op => ({ k: "awning", x: c, y: 3.5, w: 2.6, h: 0.4, out: 1.2, tone: "copperRed" })),
    ...LANE.flatMap((c) => [-3.2, -1.1, 1.1, 3.2].map((d) => box(c + d, 5.26, 1.3, 0.62, 1.6, "green", -1.2))), ...LANE.map((c) => box(c, 9.9, 0.7, 16.2, 0.24, "red"))],
  signs: LANE.map((c, i): Sign => ({ x: c, y: 4.0, w: i === 1 ? 3.6 : 5.4, h: 0.64, lines: [laneShops[i]![0]], font: laneShops[i]![1], bg: laneShops[i]![2], ink: laneShops[i]![3], out: 0.66, neon: 0.9 })),
};
// The drive into the garage: up from the slanting sidewalk to a level floor, with a curb along each wall. Heights are from the floor of the lot.
const MOUTH_TOP = 1.92, mouthFoot = [[1.72, 1.53], [4, 1.27], [6.4, 0.93], [8.6, 0.55], [11.08, 0.5]] as const;
const MOUTH_FLOOR: Op[] = [
  ...mouthFoot.slice(1).map(([x1, y1], i): Op => { const [x0, y0] = mouthFoot[i]!; return { k: "ramp", pts: [[x0, 0], [x1, 0], [x1, -4.2], [x0, -4.2]], tops: [y0, y1, MOUTH_TOP, MOUTH_TOP], deep: 1.4, tone: "gray" }; }),
  { k: "ramp", pts: [[1.72, -4.2], [11.08, -4.2], [11.08, -5.6], [1.72, -5.6]], tops: [MOUTH_TOP, MOUTH_TOP, MOUTH_TOP, MOUTH_TOP], deep: 1.4, tone: "gray" },
  ...([[1.72, 3.2], [10.5, 11.08]] as const).flatMap(([a, b], side): Op[] => [0, 1, 2, 3, 4].map((k) => { const z = -1 - k * 0.92, low = side ? 1.1 + k * 0.3 : MOUTH_TOP + 0.3, top = Math.min(MOUTH_TOP + 0.3, low); return { k: "ramp", pts: [[a, z], [b, z], [b, z - 0.92], [a, z - 0.92]], tops: [top, top, top, top], deep: 1.4, tone: k % 2 ? "ink" : "yellow" }; })),
];
const thePlace: Lot = {
  flank: placeLane,
  follow: true, id: "way/828131426", name: "The Place at Fifth + Broadway", side: "N", u: [-275.8, -230.6], front: -16.8, depth: 86, frontDepth: 28, height: 26.8, wall: "red", notch: { x: [1.72, 11.08], back: 5.6, h: 4.72 },
  blocks: [{ x: [1.5, 43.6], back: [30, 86], y0: 26.8, top: 113.5, wall: "tower" }, { x: [0, 45.2], back: [28, 86], top: 26.8, wall: "red" }],
  windows: [...plMid, ...row(16.4, 26, 2, 0.8, 4.2, 3.4, { cols: 3, panes: "pane" }), ...row(33, 43.6, 2, 0.8, 4.4, 3.4, { cols: 3, panes: "pane" })],
  ops: [...MOUTH_FLOOR, ...[1.79, 11.01].map((x) => box(x, 0, 0.14, 4.7, -0.1, "gray", 5.5)), box(6.4, 4.58, 9.3, 0.14, -0.1, "steel", 5.5), ...[4.2, 8.6].flatMap((x) => [0.8, 2.9].map((z) => box(x, 4.5, 0.2, 0.08, -z, "trimWhite", z + 1.5))),
    box(29.9, 0, 30.6, 9.2, 0.35, "cream"), box(29.9, 9.2, 30.6, 0.5, 0.6, "trimCream"), box(6.4, 4.35, 9.8, 0.4, 0.3, "yellow"), box(6.4, 4.75, 9.4, 2.0, 0.16, "steel"), ...[1.55, 11.25].map((x) => box(x, 0, 0.34, 4.45, 0.34, "yellow")), ...[0.5, 1.3, 2.1, 2.9, 3.7].flatMap((y) => [1.55, 11.25].map((x) => box(x, y, 0.36, 0.36, 0.35, "ink"))), awning(21.2, 4.3, 9.8, "trimCream", 1.8, 0.7), awning(38.4, 4.3, 10.6, "trimCream", 1.8, 0.7), box(29.4, 0, 5.8, 6.8, 0.42, "wood"), ...[27.4, 28.4, 30.4, 31.4].map((x) => box(x, 3.0, 0.24, 3.6, 0.5, "ink")),
    ...[3.6, 28.1, 44.6].map((x) => box(x, 9.7, 1.1, 16.6, 0.3, "red")), box(22.6, 26.0, 45.2, 1.3, 0.34, "red"), ...[13.2, 16.5, 19.8, 23.0].map((y) => box(24, y, 41, 0.34, 0.1, "ink")), ...[11.2, 14.5, 17.8, 21.1].flatMap((y) => [box(5.2, y, 3.4, 0.16, 1.5, "steel"), box(5.2, y + 1.1, 3.4, 0.06, 1.5, "steel"), box(34.4, y, 2.8, 0.16, 1.4, "steel"), box(34.4, y + 1.1, 2.8, 0.06, 1.4, "steel")]),
    { k: "deck", x0: 0.8, x1: 44.4, from: 1, to: 27, y: 26.8, tone: "deckWood", rail: "steel", umbrellas: { tone: "trimWhite", n: 6, rows: 2 }, tables: 10 }, { k: "unit", x: 26, y: 27.1, back: 8, w: 22, h: 0.12, d: 5, tone: "blue" }],
  doors: plDoors,
  signs: [{ x: 6.4, y: 1.29, w: 9.2, h: 2.66, lines: ["PARKING"], art: "garageMouth", bg: "#101114", ink: "#f2c21b", tube: "#dff1ff", out: -5.5, neon: 1.2 }, { x: 6.4, y: 5.05, w: 7.4, h: 1.4, lines: ["CLEARANCE 8'2\"", "PUBLIC PARKING, $42 AND YOUR PATIENCE"], fonts: ["sans", "tall"], sizes: [1, 0.7], bg: "#17191c", ink: "#f2c21b", tube: "#f2c21b", out: 0.2, neon: 0.8 },
    { x: 0.8, y: 1.0, w: 1.1, h: 6.6, lines: ["5TH+B"], stacked: true, bg: "transparent", ink: "#ffffff", out: 0.2, neon: 0.7 }, { x: 12.8, y: 3.2, w: 3.4, h: 1.5, lines: ["PUBLIC", "PARKING"], bg: "transparent", ink: "#ffffff", out: 0.2, neon: 0.6 }, { x: 29.4, y: 7.1, w: 5.4, h: 1.4, lines: ["EDDIE V'S"], bg: "transparent", ink: "#5c4a34", tube: "#fff0c8", out: 0.5, neon: 0.8 }],
};

// The front stands 13.6 m over the middle of its sidewalk; roofs, decks and the 5th Avenue side are in landmarks.ts.
// Hattie B's takes the corner on the lane (photo of March 2021): a red script on a steel canopy, a roll-up front and a door behind a railed patio.
const hbDoor = { x: 3.6, w: 1.4, h: 2.6, y: 0.3, name: "Hattie B's Hot Chicken" };
const fbDoors = [{ x: 8.2, w: 2.2, h: 2.7, name: "Hattie B's Hot Chicken" }, { x: 34, w: 2.4, h: 3.0, name: "The Twelve Thirty Club" }];
const laneDoors = [hbDoor, { x: 30, w: 3.0, h: 3.0, name: "Assembly Food Hall" }, { x: 52, w: 2.0, h: 2.7, name: "Assembly Food Hall" }];
const fifthBroadway: Lot = {
  follow: true, id: "way/828131424", name: "Fifth + Broadway", side: "N", u: [-215, -159.4], front: -16.8, depth: 75.2, frontDepth: 21.6, height: 13.6, wall: "stone",
  blocks: [{ x: [0, 78], back: [21.6, 75.2], top: 13.6, wall: "black" }],
  windows: [...row(1, 6.6, 2, 0.7, 2.4, 3.0, { cols: 2, panes: "pane", frame: "iron" }), ...row(9.8, 17.6, 2, 0.7, 3.0, 3.0, { cols: 2, panes: "pane", frame: "iron" }), { x: 4.6, y: 7.7, w: 8.4, h: 4.8, cols: 5, panes: "grid", frame: "iron", trim: 0.12 }, ...[[12.6, 1.1], [14.4, 1.1], [16.2, 1.1]].map(([x, w]): Win => ({ x: x!, y: 8.4, w: w!, h: 3.0, cols: w! > 2 ? 3 : 1, panes: "pane", frame: "iron", trim: 0.1 })),
    ...row(20, 31.8, 3, 0.6, 3.2, 3.5, { cols: 3, panes: "pane", frame: "iron" }), ...row(36.2, 48.4, 3, 0.6, 3.2, 3.5, { cols: 3, panes: "pane", frame: "iron" }), ...[5.6, 9.6].flatMap((y) => row(19.4, 54.4, 7, y, 4.4, 2.9, { cols: 4, panes: "pane", frame: "iron", trim: 0.07 }))],
  ops: [box(9.2, 4.6, 18.4, 0.7, 0.3, "ink"), awning(4, 3.7, 7, "copperRed", 1.6, 0.4), awning(13.8, 3.7, 7.4, "copperRed", 1.6, 0.4), box(9.2, 12.9, 18.4, 0.7, 0.24, "trimWhite"), box(18.5, 0, 0.5, 13.6, 0.3, "ink"),
    box(37, 0, 36.4, 4.9, 0.12, "ink"), ...[4.9, 8.9, 12.9].map((y, i) => box(37, y, 36.8, 0.34, i === 2 ? 1.6 : 2.7, "steel")), ...[19.2, 25.2, 31.2, 37.2, 43.2, 49.2, 55].map((x) => box(x, 4.9, 0.24, 8.3, 2.6, "steel", -2.36)), ...[5.24, 9.24].flatMap((y) => [box(37, y + 0.95, 36.4, 0.07, 2.62, "steel", -2.5), box(37, y + 0.5, 36.4, 0.05, 2.62, "steel", -2.5)]),
    ...[22, 28.5, 40.5, 46.5, 52].map((x): Op => ({ k: "umbrella", x, y: 0.05, back: -1.9, r: 1.15, tone: x > 35 ? "awningRed" : "trimCream" }))],
  doors: fbDoors,
  signs: [
    { x: 7.4, y: 5.6, w: 6.6, h: 2.1, lines: ["Hattie B's"], font: "script", bg: "#1b1613", ink: "#ff4a36", tube: "#ff4a36", out: 0.36, neon: 1.3 },
    { x: 34, y: 4.2, w: 1.35, h: 6.8, lines: ["THE TWELVE THIRTY CLUB"], art: "twelveThirty", blade: 2.8, body: [0.13, 0.87, 0.06, 0.94], bg: "#17302b", ink: "#f2e7c6", tube: "#ffe2a0", neon: 1 },
    { x: 45, y: 13.0, w: 8.4, h: 1.0, lines: ["FIFTH + BROADWAY"], bg: "transparent", ink: "#1d2126", tube: "#ffffff", out: 1.66, neon: 1 },
  ],
  flank: { at: "left", windows: [{ x: 7.5, y: 0.75, w: 4.8, h: 2.5, cols: 4, panes: "grid", frame: "iron", trim: 0.14 }, { x: 2.2, y: 0.5, w: 0.95, h: 2.6, cols: 1, panes: "pane", frame: "iron" }, { x: 6.2, y: 4.15, w: 7.4, h: 0.85, cols: 5, panes: "pane", frame: "iron" }, { x: 6.0, y: 7.7, w: 11.2, h: 4.8, cols: 7, panes: "grid", frame: "iron", trim: 0.12 }, ...row(13.4, 26, 2, 0.7, 4.6, 3.4, { cols: 3, panes: "pane", frame: "iron" }), ...row(34, 49, 3, 0.7, 4.0, 3.4, { cols: 3, panes: "pane", frame: "iron" }), ...row(56, 74, 4, 0.7, 3.6, 3.4, { cols: 3, panes: "pane", frame: "iron" }), ...row(15.2, 73, 9, 7.6, 4.2, 3.0, { cols: 3, panes: "pane", frame: "iron", trim: 0.08 })],
    ops: [box(44.1, 4.6, 62.2, 0.5, 0.3, "steel"), box(10.8, 6.35, 21.6, 0.75, 0.24, "ink"), box(10.8, 12.9, 21.6, 0.7, 0.24, "trimWhite"), box(6.2, 3.45, 9.2, 0.36, 1.7, "ink"), box(6.2, 3.55, 9.26, 0.12, 1.73, "awningRed"), ...[1.9, 10.5].map((x) => box(x, 3.8, 0.06, 2.6, 0.3, "ink")), ...[1.3, 11.4].map((x) => box(x, 2.4, 0.16, 0.42, 0.18, "ink")),
      { k: "deck", x0: 0.1, x1: 12, from: -3.3, to: 0, y: 2.0, tone: "red", rail: "steel", open: "right", tables: 4 }, { k: "wedge", pts: [[0, 0], [12.1, 0], [12.1, 3.4], [0, 3.4]], y: 0.4, h: 1.68, tone: "concrete" }, ...[16.6, 22.9, 37, 42, 60, 69].map((x, i) => awning(x, 3.5, 4.6, i % 3 ? "ink" : "copperRed", 1.3, 0.8)), box(30, 5.1, 9, 8.4, 0.5, "copperRed"), ...[26.6, 33.4].map((x) => box(x, 0, 0.8, 5.1, 0.6, "copperRed"))],
    doors: laneDoors, signs: [{ x: 30, y: 6.2, w: 8, h: 3.4, lines: ["ASSEMBLY", "FOOD HALL"], bg: "#17191c", ink: "#f7f1e4", tube: "#ff9a4a", bulbs: true, out: 0.62, neon: 1.3 }, { x: 6.2, y: 3.86, w: 6.6, h: 2.1, lines: ["Hattie B's"], font: "script", shape: "letters", bg: "transparent", ink: "#ff3a28", tube: "#ff3a28", out: 1.55, neon: 1.4 }, { x: 16.6, y: 4.62, w: 4.4, h: 0.46, lines: ["BOOTS & RECORDS"], bg: "#1b1b1b", ink: "#f0e4c8", out: 0.34, neon: 0.8 }, { x: 65, y: 4.62, w: 5, h: 0.46, lines: ["COFFEE THAT KNOWS YOU"], bg: "#1b1b1b", ink: "#f0e4c8", out: 0.34, neon: 0.8 }] },
  extra: { doors: [{ u: -137.4, at: -47.6, face: "E", x: 0, w: 2.6, h: 2.9, y: -1.7, name: "Assembly Food Hall" }] },
};

const apDoors = [{ x: 11.75, w: 2.8, h: 3.0, name: "Apple Downtown Nashville" }];
const apple: Lot = {
  follow: true, id: "way/959201343", name: "Apple Downtown Nashville", side: "N", u: [-159.3, -135.8], front: -18.6, depth: 19, height: 8.6, wall: "glass",
  windows: [...row(0.1, 10.2, 3, 0.1, 3.3, 8.3, { cols: 1, panes: "pane", frame: "iron", trim: 0.04 }), ...row(13.3, 23.4, 3, 0.1, 3.3, 8.3, { cols: 1, panes: "pane", frame: "iron", trim: 0.04 }), { x: 11.75, y: 3.1, w: 3.0, h: 5.3, cols: 1, panes: "pane", frame: "iron", trim: 0.04 }],
  ops: [{ k: "unit", x: 11.75, y: 8.6, back: 8.4, w: 27, h: 0.34, d: 24, tone: "trimWhite" }, { k: "unit", x: 11.75, y: 8.94, back: 9, w: 22, h: 0.2, d: 17, tone: "turf" }],
  doors: apDoors, signs: [{ x: 11.75, y: 6.6, w: 5.4, h: 0.8, lines: ["APPLE STORE"], shape: "letters", bg: "transparent", ink: "#f4f4f2", tube: "#ffffff", out: 0.12, neon: 0.9 }],
  flank: { at: "right", windows: row(0.1, 18.9, 5, 0.1, 3.68, 8.3, { cols: 1, panes: "pane", frame: "iron", trim: 0.04 }) },
};

// The bowl, roof and tower are in landmarks.ts; this is the block wall along Broadway with its banners, the glass lobby and the back of house.
const baDoors = [{ x: 16, w: 3.2, h: 3.0, name: "Bridgestone Arena" }, { x: 46.5, w: 3.2, h: 3.0, name: "Bridgestone Arena" }], bays = [6.4, 25.5, 35.6, 57, 66.8, 77.4];
const arena: Lot = {
  follow: true, id: "broadway/arena-hall", name: "Bridgestone Arena", side: "S", u: [-257, -171], front: 20.4, depth: 34, height: 9.3, wall: "concrete", outline: ARENA.outline,
  blocks: [{ x: [54, 86], back: [31, 71.6], top: 9.3, wall: "concrete" }, { x: [-14, 11], back: [20.6, 37.6], top: 12.3, wall: "glass" }, { x: [-32, -11], back: [165, 221.4], top: 15.2, wall: "concrete" }, { x: [24, 95], back: [192, 221.4], top: 8.4, wall: "concrete" }],
  windows: bays.map((x): Win => ({ x, y: 1.0, w: 7.2, h: 5.6, cols: 4, panes: "pane", frame: "iron", trim: 0.16, bar: 0.6 })),
  ops: [...[1.2, 11.4, 20.6, 30.5, 41, 52, 61.9, 72.2, 82.6].flatMap((x): Op[] => [box(x, 0, 1.7, 9.3, 0.34, "concrete"), box(x, 2.2, 1.1, 6.2, 0.42, "yellow"), box(x, 8.7, 0.5, 0.35, 0.9, "ink")]), box(43, 8.7, 86, 0.75, 0.44, "concrete"), ...Array.from({ length: 5 }, (_, i) => box(43, 1.6 + i * 1.6, 86, 0.05, 0.03, "slate")), awning(16, 3.4, 6, "steel", 2.4, 0.4), awning(46.5, 3.4, 6, "steel", 2.4, 0.4)],
  doors: baDoors, signs: [{ x: 46.5, y: 5.0, w: 6.6, h: 1.9, lines: ["TICKETS", "and overpriced nachos"], bg: "#12284b", ink: "#ffc72c", tube: "#ffc72c", out: 0.2, neon: 1 }, { x: 16, y: 5.0, w: 6.2, h: 1.7, lines: ["HOCKEY TONIGHT"], bg: "#12284b", ink: "#ffc72c", tube: "#ffc72c", out: 0.2, neon: 1 },
    { x: 6.4, y: 1.3, w: 7.6, h: 5.4, lines: ["LOUDEST", "BUILDING", "IN TOWN", "bring earplugs"], bg: "#e9a91c", ink: "#14294d", out: 0.24, neon: 0.5 }, { x: 57, y: 1.3, w: 7.6, h: 5.4, lines: ["KEEP", "THE NOISE", "UP"], bg: "#14294d", ink: "#ffc72c", out: 0.24, neon: 0.5 }],
  flank: { at: "right", windows: row(2, 33, 3, 1.0, 6.6, 5.2, { cols: 4, panes: "pane", frame: "iron", trim: 0.16 }), ops: [box(17, 8.7, 34, 0.75, 0.3, "concrete"), ...[0.9, 12, 23, 33].map((x) => box(x, 2.4, 1.0, 6, 0.2, "yellow"))] },
  extra: { doors: [45, 49.5, 54].map((at) => ({ u: -157, at, face: "E" as const, x: 0, w: 2.6, h: 3.0, y: -4.4, name: "Bridgestone Arena" })) },
};

// 6th to 8th, where Broadway climbs away from the bars: four old stone and brick landmarks, simply drawn.
const huWin = [2.2, 7.0, 11.8].flatMap((y, i) => row(1, 69, 15, y, 2.6, i === 0 ? 2.6 : 3.3, { cols: 3, panes: "grid", frame: "iron", trim: 0.16 })), huDoors = [{ x: 35, w: 3.0, h: 3.2, name: "Hume-Fogg Academic Magnet High School" }];
const humeFogg: Lot = {
  follow: true, id: "broadway/hume-fogg", name: "Hume-Fogg Academic Magnet High School", side: "N", u: [-463, -393], front: -29, depth: 42, height: 17.2, wall: "stone", windows: huWin, doors: huDoors,
  ops: [...[0.7, 23.5, 46.5, 69.3].map((x) => box(x, 0, 1.4, 18.6, 0.5, "stone")), box(29, 0, 1.8, 21, 1.1, "stone"), box(41, 0, 1.8, 21, 1.1, "stone"), box(35, 16.6, 12, 3.4, 0.6, "stone"), { k: "arch", x: 35, y: 3.2, w: 4.2, band: 0.5, out: 0.4, tone: "stone", flat: 3.2 }, cornice(16.6, "stone", 0.7, 0.4, 0), ...Array.from({ length: 28 }, (_, i): Op => box(1.3 + i * 2.5, 17.2, 1.2, 0.9, 0.2, "stone", 0.3))],
  signs: [{ x: 35, y: 17.4, w: 9, h: 0.9, lines: ["HUME-FOGG"], bg: "#cfc7b4", ink: "#4d463a", out: 0.62, neon: 0 }],
};
const maWin = [6.2, 9.8].flatMap((y) => row(4, 45, 9, y, 1.9, 2.4, { cols: 2, panes: "sash", frame: "iron" })), maLow = row(4, 45, 9, 1.0, 2.0, 3.2, { cols: 2, panes: "pane", frame: "iron", arch: 1, round: true }).filter((_, i) => i !== 4), maDoors = [{ x: 24.5, w: 2.4, h: 3.0, name: "Grand Lodge of Tennessee" }];
const lodge: Lot = {
  follow: true, id: "way/402072582", name: "Free Mason's Lodge", side: "N", u: [-365, -316], front: -16.4, depth: 34, height: 14.6, wall: "stone", windows: [...maWin, ...maLow], doors: maDoors,
  ops: [box(24.5, 5.0, 49, 0.6, 0.4, "stone"), cornice(13.4, "stone", 1.2, 0.8, 30), ...Array.from({ length: 10 }, (_, i): Op => ({ k: "tank", x: 4 + i * 4.555, y: 5.6, back: -0.36, r: 0.42, h: 7.8, tone: "trimWhite" }))],
  signs: [{ x: 24.5, y: 4.0, w: 9, h: 0.8, lines: ["GRAND LODGE OF TENNESSEE"], bg: "#cdc5b1", ink: "#4a4337", out: 0.14, neon: 0 }],
};
const cuWin = [2.0, 7.4].flatMap((y) => row(1, 92, 16, y, 1.7, 3.6, { arch: 0.85, round: true, cols: 2, panes: "sash", frame: "iron", trim: 0.2 })), cuDoors = [{ x: 46.5, w: 2.8, h: 3.2, name: "US Customs House" }];
const customs: Lot = {
  follow: true, id: "way/130905910", name: "US Customs House", side: "S", u: [-491, -398], front: 25, depth: 38, height: 13.4, wall: "stone", windows: cuWin, doors: cuDoors,
  ops: [...hoods(cuWin, "stone", 0.3, 0.18), box(46.5, 6.4, 93, 0.35, 0.24, "stone"), cornice(12.4, "stone", 1.0, 0.5, 40), { k: "arch", x: 46.5, y: 3.0, w: 4, band: 0.5, out: 0.4, tone: "stone", flat: 3 }, { k: "unit", x: 46.5, y: 13.2, back: 5, w: 9, h: 16, d: 9, tone: "stone" }, { k: "gable", x: 46.5, y: 29.2, w: 9.6, h: 13, depth: 9.6, tone: "slate", back: 0.4 }, box(46.5, 23, 3.2, 3.2, -0.42, "trimWhite", 0.5),
    ...[8, 85].map((x): Op => ({ k: "gable", x, y: 13.4, w: 13, h: 9, depth: 12, tone: "slate", back: 1 })), { k: "gable", x: 27, y: 13.4, w: 24, h: 6, depth: 30, tone: "slate", back: 5 }, { k: "gable", x: 66, y: 13.4, w: 24, h: 6, depth: 30, tone: "slate", back: 5 }],
  signs: [{ x: 46.5, y: 11.2, w: 8, h: 0.8, lines: ["CUSTOMS HOUSE"], bg: "#cbc2ac", ink: "#4a4337", out: 0.2, neon: 0 }],
};
const chWin = row(2, 32, 6, 2.4, 2.2, 6.6, { arch: 1.1, round: true, cols: 2, panes: "grid", frame: "limestone", trim: 0.2 }), chDoors = [{ x: 40, w: 2.6, h: 3.2, name: "Nashville First Baptist Church" }];
const church: Lot = {
  follow: true, id: "way/464659519", name: "Nashville First Baptist Church", side: "S", u: [-377, -332], front: 21, depth: 48, frontDepth: 48, height: 11.5, wall: "red", windows: chWin, doors: chDoors, // the old tower of 1886 stands at 7th, the hall is from 1970
  ops: [...hoods(chWin, "stone", 0.3, 0.16), cornice(10.8, "stone", 0.7, 0.4, 0), { k: "gable", x: 17, y: 11.5, w: 32, h: 9, depth: 44, tone: "slate", back: 1 }, { k: "unit", x: 40.2, y: 11.4, back: 4.4, w: 8.4, h: 13, d: 8.4, tone: "red" }, { k: "arch", x: 40, y: 3.0, w: 3.8, band: 0.5, out: 0.4, tone: "stone", flat: 3 }, box(40.2, 14.6, 2.4, 6, -0.18, "ink", 0.4), { k: "gable", x: 40.2, y: 24.4, w: 9, h: 19, depth: 9, tone: "slate", back: 0.2 }, ...[36.4, 44].flatMap((x): Op[] => [0.7, 8.2].map((b): Op => ({ k: "gable", x, y: 24.4, w: 1.6, h: 5.5, depth: 1.6, tone: "stone", back: b })))],
  signs: [{ x: 17, y: 9.6, w: 9, h: 0.8, lines: ["FIRST BAPTIST CHURCH"], bg: "#d2c9b4", ink: "#4a3a30", out: 0.2, neon: 0 }],
};

// The Ryman stands right behind the bars: red brick, two rows of tall pointed-arch windows with pale bands, a big plain gable to 5th Avenue.
const ryLow = row(2, 48, 11, 1.4, 1.5, 3.4, { arch: 0.8, cols: 2, panes: "sash", frame: "limestone", trim: 0.18 }), ryHigh = row(2, 48, 11, 6.4, 1.7, 5.6, { arch: 1.0, cols: 2, panes: "sash", frame: "limestone", trim: 0.2 });
const ryman: Lot = {
  follow: true, id: "way/130905906", name: "Ryman Auditorium", side: "N", u: [-117, -67], front: -60.5, depth: 34, height: 13.6, wall: "red",
  windows: [...ryLow.filter((_, i) => i !== 5), ...ryHigh], doors: [{ x: 25, w: 2.4, h: 2.8, name: "Ryman Auditorium" }],
  ops: [...Array.from({ length: 12 }, (_, i): Op[] => [box(1.1 + i * 4.18, 0, 0.9, 13.0, 0.42, "red"), box(1.1 + i * 4.18, 12.4, 1.1, 0.35, 0.5, "trimCream")]).flat(), box(25, 5.4, 50, 0.4, 0.3, "trimCream"), box(25, 12.7, 50, 0.6, 0.6, "trimCream"), cornice(13.0, "red", 0.7, 0.5, 40),
    { k: "ridge", x0: -0.7, x1: 50.7, y: 13.5, from: -0.8, to: 34.8, h: 13.8, tone: "slate" }],
  signs: [],
  flank: { at: "left", windows: [...[6, 11.5, 22.5, 28].map((x): Win => ({ x, y: 6.4, w: 1.9, h: 5.6, arch: 1.1, cols: 2, panes: "sash", frame: "limestone", trim: 0.2 })), { x: 17, y: 6.6, w: 5.4, h: 8.6, arch: 3, cols: 4, panes: "sash", frame: "limestone", trim: 0.26 }, ...[5, 11, 23, 29].map((x): Win => ({ x, y: 1.2, w: 1.7, h: 3.4, arch: 0.8, cols: 2, panes: "sash", frame: "limestone" }))], doors: [{ x: 17, w: 2.6, h: 3.0, name: "Ryman Auditorium" }],
    ops: [...[1, 8.7, 14, 20, 25.3, 33].map((x) => box(x, 0, 0.9, 13.4, 0.4, "red")), box(17, 5.4, 34, 0.4, 0.26, "trimCream"), box(17, 13.2, 34, 0.5, 0.4, "trimCream"), { k: "poly", pts: [[0, 13.4], [34, 13.4], [17, 27.2]], out: 0.1, thick: 0.6, tone: "red" }, { k: "poly", pts: [[-0.8, 13.1], [17, 26.9], [17, 27.9], [-0.8, 14.1]], out: 0.42, thick: 0.5, tone: "trimCream" }, { k: "poly", pts: [[34.8, 13.1], [34.8, 14.1], [17, 27.9], [17, 26.9]], out: 0.42, thick: 0.5, tone: "trimCream" }, { k: "arch", x: 17, y: 18.2, w: 5, band: 0.5, out: 0.4, tone: "trimCream" }],
    signs: [{ x: 17, y: 3.7, w: 9, h: 1.0, lines: ["RYMAN AUDITORIUM"], bg: "#2b1b16", ink: "#f1dfb8", tube: "#ffcf7a", out: 0.5, neon: 1 }] },
};

// Behind the street, and only as shapes: the AT&T tower that everyone calls the Batman building.
const att: Lot = {
  id: "way/130910785", name: "AT&T Building", side: "N", u: [9, 117], front: -58, depth: 95, height: 17, wall: "stone", windows: [], signs: [], doors: [{ x: 54, w: 3, h: 3, name: "AT&T Building" }],
  blocks: [{ x: [26, 82], back: [26, 68], y0: 17, top: 128, wall: "tower" }, { x: [32, 76], back: [30, 64], y0: 128, top: 150, wall: "tower" }],
  ops: [cornice(16.2, "stone", 0.8, 0.5), { k: "gable", x: 36, y: 150, w: 8, h: 38, depth: 8, tone: "slate" }, { k: "gable", x: 72, y: 150, w: 8, h: 38, depth: 8, tone: "slate" }].map((o) => (o.k === "gable" ? { ...o, back: 43 } : o)) as Op[],
};

// Across the plaza behind Honky Tonk Central, seen down 4th Avenue from the strip.
const shWin = row(3, 81, 13, 3.4, 2.6, 8.4, { cols: 2, panes: "pane", frame: "limestone", trim: 0.2, bar: 0.3 }).filter((_, i) => i !== 6), shDoors = [{ x: 42, w: 3.4, h: 3.4, name: "Schermerhorn Symphony Center" }];
const symphony: Lot = {
  follow: true, id: "broadway/schermerhorn", name: "Schermerhorn Symphony Center", side: "S", u: [15.5, 99.5], front: 154.5, depth: 85, height: 14.5, wall: "stone", windows: shWin, doors: shDoors,
  blocks: [{ x: [10, 62], back: [22, 78], y0: 14.5, top: 27, wall: "stone" }],
  ops: [box(42, 0, 84, 1.4, 0.4, "stone"), cornice(12.9, "stone", 1.4, 0.9, 0), ...[26, 31.3, 36.6, 47.4, 52.7, 58].map((x): Op => ({ k: "tank", x, y: 0, back: -2.6, r: 0.62, h: 12.6, tone: "trimWhite" })), { k: "unit", x: 42, y: 12.6, back: -1.4, w: 36, h: 1.6, d: 3.6, tone: "stone" }, { k: "poly", pts: [[24, 14.2], [60, 14.2], [42, 18.6]], out: 3.2, thick: 0.6, tone: "stone" }],
  signs: [{ x: 42, y: 12.9, w: 14, h: 0.9, lines: ["SCHERMERHORN SYMPHONY CENTER"], bg: "#cbc3b0", ink: "#4a4337", out: 3.24, neon: 0 }],
};

export const WEST: readonly Lot[] = [thePlace, fifthBroadway, apple, arena, att, ryman, humeFogg, lodge, customs, church, symphony];
