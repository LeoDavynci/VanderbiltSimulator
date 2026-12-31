import { drop } from "./slope";
import { ARENA } from "./landmarks";
import { GARAGE_DOORS } from "../garagePlan";
import { awning, box, cornice, row, type Lot, type Op, type Sign, type SignFont, type Tone, type Win } from "./kit";

// The block between 6th and Rep. John Lewis Way (5th): Fifth + Broadway on the north side, Bridgestone Arena on the south. Sources as in north.ts.

const plMid = [10.4, 13.7, 17.0, 20.3, 23.5].flatMap((y): Win[] => [...row(4.6, 27.2, 4, y, 5.2, 2.6, { cols: 5, panes: "pane", frame: "iron", trim: 0.07, bar: 0.36 }), ...row(29, 44, 3, y, 4.6, 2.6, { cols: 4, panes: "pane", frame: "iron", trim: 0.07, bar: 0.36 })]);
const plDoors = [{ x: 29.4, w: 2.6, h: 2.8, name: "Eddie V's" }, { x: 12.8, w: 1.4, h: 2.4, name: GARAGE_DOORS.broadway }, { x: 6.4, w: 8.6, h: 2.9, name: GARAGE_DOORS.mouth, unseen: true as const, y: 0.9, back: 5, walkIn: true as const }];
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
  blocks: [{ x: [19, 44], back: [30, 84], y0: 26.8, top: 110, wall: "glass" }, { x: [21, 42], back: [38, 77], y0: 110, top: 113.5, wall: "concrete" }, { x: [0, 45.2], back: [28, 86], top: 26.8, wall: "red" }],
  windows: [...plMid, ...row(16.4, 26, 2, 0.8, 4.2, 3.4, { cols: 3, panes: "pane" }), ...row(33, 43.6, 2, 0.8, 4.4, 3.4, { cols: 3, panes: "pane" })],
  ops: [...MOUTH_FLOOR, ...[1.79, 11.01].map((x) => box(x, 0, 0.14, 4.7, -0.1, "gray", 5.5)), box(6.4, 4.58, 9.3, 0.14, -0.1, "steel", 5.5), ...[4.2, 8.6].flatMap((x) => [0.8, 2.9].map((z) => box(x, 4.5, 0.2, 0.08, -z, "trimWhite", z + 1.5))),
    box(29.9, 0, 30.6, 9.2, 0.18, "cream"), box(29.9, 9.2, 30.6, 0.5, 0.6, "trimCream"), box(6.4, 4.35, 9.8, 0.4, 0.3, "yellow"), box(6.4, 4.75, 9.4, 2.0, 0.16, "steel"), ...[1.55, 11.25].map((x) => box(x, 0, 0.34, 4.45, 0.34, "yellow")), ...[0.5, 1.3, 2.1, 2.9, 3.7].flatMap((y) => [1.55, 11.25].map((x) => box(x, y, 0.36, 0.36, 0.35, "ink"))), awning(21.2, 4.3, 9.8, "trimCream", 1.8, 0.7), awning(38.4, 4.3, 10.6, "trimCream", 1.8, 0.7), box(29.4, 2.8, 5.8, 4, 0.42, "wood"), ...[27.4, 28.4, 30.4, 31.4].map((x) => box(x, 3.0, 0.24, 3.6, 0.5, "ink")),
    ...[3.6, 28.1, 44.6].map((x) => box(x, 9.7, 1.1, 16.6, 0.3, "red")), box(22.6, 26.0, 45.2, 1.3, 0.34, "red"), ...[13.2, 16.5, 19.8, 23.0].map((y) => box(24, y, 41, 0.34, 0.1, "ink")), ...[11.2, 14.5, 17.8, 21.1].flatMap((y) => [box(5.2, y, 3.4, 0.16, 1.5, "steel"), box(5.2, y + 1.1, 3.4, 0.06, 1.5, "steel"), box(34.4, y, 2.8, 0.16, 1.4, "steel"), box(34.4, y + 1.1, 2.8, 0.06, 1.4, "steel")]),
    { k: "deck", x0: 0.8, x1: 44.4, from: 1, to: 27, y: 26.8, tone: "concrete", rail: "steel" }],
  doors: plDoors,
  signs: [{ x: 6.4, y: 1.29, w: 9.2, h: 2.66, lines: ["PARKING"], art: "garageMouth", bg: "#101114", ink: "#f2c21b", tube: "#dff1ff", out: -5.5, neon: 1.2 }, { x: 6.4, y: 5.05, w: 7.4, h: 1.4, lines: ["CLEARANCE 8'2\"", "PUBLIC PARKING"], fonts: ["sans", "tall"], sizes: [1, 0.7], bg: "#17191c", ink: "#f2c21b", tube: "#f2c21b", out: 0.2, neon: 0.8 },
    { x: 0.8, y: 1.0, w: 1.1, h: 6.6, lines: ["5TH+B"], stacked: true, bg: "transparent", ink: "#ffffff", out: 0.2, neon: 0.7 }, { x: 12.8, y: 3.2, w: 3.4, h: 1.5, lines: ["PUBLIC", "PARKING"], bg: "transparent", ink: "#ffffff", out: 0.2, neon: 0.6 }, { x: 29.4, y: 7.1, w: 5.4, h: 1.4, lines: ["Eddie V’s"], font: "script", bg: "transparent", ink: "#fff9ed", tube: "#fff0c8", out: 0.5, neon: 0.8 }],
};

// The front stands 13.6 m over the middle of its sidewalk; roofs, decks and the 5th Avenue side are in landmarks.ts.
// Hattie B's takes the corner on the lane (photo of March 2021): a red script on a steel canopy, a roll-up front and a door behind a railed patio.
const hbDoor = { x: 3.6, w: 1.4, h: 2.6, y: 0.3, name: "Hattie B's Hot Chicken" };
const fbDoors = [{ x: 8.2, w: 2.2, h: 2.7, name: "Hattie B's Hot Chicken" }, { x: 34, w: 2.4, h: 3.0, name: "The Twelve Thirty Club" }];
const laneDoors = [hbDoor, { x: 30, w: 3.0, h: 3.0, name: "Assembly Food Hall" }, { x: 52, w: 2.0, h: 2.7, name: "Assembly Food Hall" }];
const fifthBroadway: Lot = {
  follow: true, id: "way/828131424", name: "Fifth + Broadway", side: "N", u: [-215, -159.4], front: -16.8, depth: 75.2, frontDepth: 21.6, height: 13.6, wall: "stone",
  blocks: [{ x: [0, 78], back: [21.6, 75.2], top: 13.6, wall: "black" }],
  windows: [
    ...row(.45,6.8,2,.58,2.99,2.75,{cols:3,panes:"pane",frame:"iron"}),
    ...row(9.6,17.8,2,.58,3.84,2.75,{cols:3,panes:"pane",frame:"iron"}),
    {x:4.35,y:7.1,w:8.3,h:4.85,cols:6,panes:"grid",frame:"iron",trim:.1},
    {x:12.3,y:7.1,w:4.6,h:4.85,cols:3,panes:"grid",frame:"iron",trim:.1},
    {x:16.55,y:7.1,w:1.15,h:4.85,cols:1,panes:"grid",frame:"iron",trim:.1},
    ...[23.6,44.4].map((x): Win => ({x,y:.24,w:8.48,h:4.55,cols:5,panes:"pane",frame:"iron",trim:.11})),
    ...[23.6,34,44.4].map((x): Win => ({x,y:7.06,w:8.44,h:4.74,cols:5,panes:"pane",frame:"iron",trim:.14,bar:.73})),
    ...[31.5,36.5].map((x): Win => ({x,y:.17,w:2.12,h:2.91,cols:2,panes:"pane",frame:"iron",trim:.075})),
    {x:51.6,y:7.06,w:2.65,h:4.74,cols:2,panes:"pane",frame:"iron"},
  ],
  ops: [
    box(9.2,6.32,18.4,.32,.32,"stone"), box(9.2,13.03,18.4,.48,.24,"trimWhite"),
    ...[4,13.77].flatMap(x => [box(x,4.32,7.95,.23,1.58,"ink"),box(x,4.55,8,.11,1.62,"awningRed")]),
    ...[.26,9.26,15.37,17.94].map(x => box(x,6.72,.24,5.7,.22,"trimCream")),
    // Three broad glazed bays behind one continuous balcony.
    ...[18.95,28.8,39.2,49.45,54.57].flatMap(x => [
      box(x,0,.89,12.85,.42,"trimCream"),box(x,0,.92,3.36,.48,"copperRed"),
      box(x,6.6,.19,6.04,2.7,"steel",-2.46),
    ]),
    ...[6.22,12.63].map(y => box(36.83,y,36.78,.39,2.78,"steel")),
    ...[6.89,7.72].map(y => box(36.83,y,36.78,.075,2.74,"steel",-2.62)),
    ...Array.from({length:75},(_,i) => box(18.55+i*.49,6.6,.043,1.12,2.71,"ink",-2.64)),
    ...Array.from({length:42},(_,i) => box(18.55+i*.88,12.38,.14,.24,2.74,"wood")),
    box(34,3.34,8.74,2.8,.29,"wood"),box(34,3.23,8.9,.18,1.73,"ink"),
    ...Array.from({length:29},(_,i) => box(30.16+i*.275,3.55,.055,2.35,.34,"brass")),
    ...[30.1,37.9].map(x=>box(x,0,.24,6.22,.58,"ink")),
    ...[21,26,42,47].flatMap(x=>[box(x,.05,3.18,.44,1.03,"steel"),box(x,.5,3.02,.33,.97,"green")]),
  ],
  doors: fbDoors,
  signs: [
    { x: 8.2, y: 4.28, w: 7.2, h: 1.76, lines: ["Hattie B's"], font: "script", shape: "letters", bg: "transparent", ink: "#ff4a36", tube: "#ff4a36", out: 1.7, neon: 1.3 },
    { x: 34, y: 5.91, w: 9.47, h: 1.54, lines: ["THE TWELVE THIRTY"], font: "slab", bg: "#282b27", ink: "#fbe7bd", tube: "#ffe6c3", out: 2.89, neon: 1.1 },
    { x: 1.72, y: 12.27, w: 3.45, h: .74, lines: ["THE 12/30 CLUB"], font: "slab", bg: "#20211f", ink: "#f4dabc", out: .36 },
    { x: 44.4, y: 4.08, w: 5.43, h: 1.17, lines: ["BLANCO"], font: "tall", bg: "#252627", ink: "#f5efdf", tube: "#fff8e9", out: .46, neon: .94 },
    { x: 28.8, y: 4.2, w: 1.35, h: 6.8, lines: ["THE TWELVE THIRTY CLUB"], art: "twelveThirty", blade: 3.04, body: [0.13, 0.87, 0.06, 0.94], bg: "#17302b", ink: "#f2e7c6", tube: "#ffe2a0", neon: 1 },
    { x: 45, y: 13.0, w: 8.4, h: 1.0, lines: ["FIFTH + BROADWAY"], bg: "transparent", ink: "#1d2126", tube: "#ffffff", out: 1.66, neon: 1 },
  ],
  flank: { at: "left", windows: [{ x: 7.5, y: 0.75, w: 4.8, h: 2.5, cols: 4, panes: "grid", frame: "iron", trim: 0.14 }, { x: 2.2, y: 0.5, w: 0.95, h: 2.6, cols: 1, panes: "pane", frame: "iron" }, { x: 6.2, y: 4.15, w: 7.4, h: 0.85, cols: 5, panes: "pane", frame: "iron" }, { x: 5.8, y: 7.1, w: 11.2, h: 4.85, cols: 7, panes: "grid", frame: "iron", trim: 0.12 }, ...row(13.4, 26, 2, 0.7, 4.6, 3.4, { cols: 3, panes: "pane", frame: "iron" }), ...row(34, 49, 3, 0.7, 4.0, 3.4, { cols: 3, panes: "pane", frame: "iron" }), ...row(56, 74, 4, 0.7, 3.6, 3.4, { cols: 3, panes: "pane", frame: "iron" }), ...row(15.2, 73, 9, 7.6, 4.2, 3.0, { cols: 3, panes: "pane", frame: "iron", trim: 0.08 })],
    ops: [box(44.1, 4.6, 62.2, 0.5, 0.3, "steel"), box(10.8, 6.35, 21.6, 0.75, 0.24, "ink"), box(10.8, 12.9, 21.6, 0.7, 0.24, "trimWhite"), box(6.2, 3.45, 9.2, 0.36, 1.7, "ink"), box(6.2, 3.55, 9.26, 0.12, 1.73, "awningRed"), ...[1.9, 10.5].map((x) => box(x, 3.8, 0.06, 2.6, 0.3, "ink")), ...[1.3, 11.4].map((x) => box(x, 2.4, 0.16, 0.42, 0.18, "ink")),
      { k: "deck", x0: 0.1, x1: 12, from: -3.3, to: 0, y: 2.0, tone: "red", rail: "steel", open: "right", tables: 4 }, { k: "wedge", pts: [[0, 0], [12.1, 0], [12.1, 3.4], [0, 3.4]], y: 0.4, h: 1.68, tone: "concrete" }, ...[16.6, 22.9, 37, 42, 60, 69].map((x, i) => awning(x, 3.5, 4.6, i % 3 ? "ink" : "copperRed", 1.3, 0.8)), box(30, 5.1, 9, 8.4, 0.5, "ink"), ...[26.6, 33.4].map((x) => box(x, 0, 0.8, 5.1, 0.6, "copperRed"))],
    doors: laneDoors, signs: [{ x: 30, y: 10.92, w: 15.8, h: 2.42, lines: ["ASSEMBLY FOOD HALL"], font: "tall", shape: "letters", bg: "transparent", ink: "#f7f1e4", tube: "#fff2ce", out: 1.56, neon: 1.3 }, { x: 6.2, y: 4.52, w: 6.6, h: 2.1, lines: ["Hattie B's"], font: "script", shape: "letters", bg: "transparent", ink: "#ff3a28", tube: "#ff3a28", out: 1.86, neon: 1.4 }, { x: 16.6, y: 4.62, w: 4.4, h: 0.46, lines: ["BOOTS & RECORDS"], bg: "#1b1b1b", ink: "#f0e4c8", out: 0.34, neon: 0.8 }, { x: 65, y: 4.62, w: 5, h: 0.46, lines: ["COFFEE THAT KNOWS YOU"], bg: "#1b1b1b", ink: "#f0e4c8", out: 0.34, neon: 0.8 }] },
  extra: { doors: [{ u: -137.4, at: -47.6, face: "E", x: 0, w: 2.6, h: 2.9, y: -1.7, name: "Assembly Food Hall" }] },
};

const apple: Lot = {
  follow: true, id: "way/959201343", name: "Apple Downtown Nashville", side: "N", u: [-159.3, -135.8], front: -18.6, depth: 19, height: 8.6, wall: "glass",
  windows: [], ops: [],
  doors: [{ x: 14.1, w: 3.12, h: 3.23, name: "Apple Downtown Nashville", unseen: true }],
  signs: [{ x: 14.1, y: 4.5, w: 2.32, h: 2.75, lines: ["Apple"], art: "appleMark", bg: "transparent", ink: "#ffffff", tube: "#ffffff", out: .14, neon: 1.25, px: 60 }],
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
// The colonnaded portico faces Seventh. Broadway has blind upper panels between the end bays.
const lodgePane = { cols: 2, panes: "sash", frame: "iron" } as const;
// 29.1 m lidar roof above the lowest corner minus 1.5 m to the Broadway datum.
const lodge: Lot = {
  id: "way/402072582", name: "Free Mason's Lodge", side: "N", u: [-365, -316], front: -16.4, depth: 34, height: 27.6, wall: "stone",
  windows: [
    ...row(4.7, 44.3, 9, 3.55, 1.85, 3.15, lodgePane),
    ...row(4.7, 44.3, 9, 9.4, 1.65, 4.1, lodgePane),
    ...row(4.7, 44.3, 9, 18, 1.65, 3.8, lodgePane).filter((_, i) => i === 0 || i === 8),
    ...row(4.7, 44.3, 9, 0.05, 1.85, 1.8, lodgePane).slice(5),
  ],
  doors: [], signs: [], ops: [],
  flank: {
    at: "left",
    windows: [
      ...[9.4, 18].flatMap(y => row(4.4, 29.6, 7, y, 1.65, y === 9.4 ? 4.1 : 3.8, lodgePane)),
      ...[5, 13, 21, 29].map(x => ({ x, y: 2, w: 0.56, h: 1.65, frame: "iron" as const })),
    ],
    doors: [9, 17, 25].map(x => ({ x, w: 2, h: x === 17 ? 3.7 : 3.15, y: 1.2, name: "Grand Lodge of Tennessee" })),
    stairs: [{ x: 17, w: 23, count: 8 }],
    signs: [{ x: 17, y: 7.43, w: 3, h: 0.24, lines: ["GRAND LODGE OF TENNESSEE"], bg: "#d9cdae", ink: "#534c40", out: 0.72, neon: 0 }],
  },
};
const customsPane = { cols: 2, panes: "sash", frame: "limestone", trim: 0.14 } as const;
const cuWin: Win[] = [];
for (const center of [7, 41]) {
  for (let i = -2; i <= 2; i++) {
    const x = center + i * 2.08;
    cuWin.push({ x, y: 7.5, w: 1.4, h: 3.55, arch: 0.91, ...customsPane },
      { x, y: 13.45, w: 1.59, h: 5.58 - Math.abs(i) * 0.85, arch: 0.84, ...customsPane });
  }
  cuWin.push(...row(center - 5.5, center + 5.5, 3, 2.2, 2.2, 3.4, { arch: 0.85, ...customsPane }));
}
for (const center of [16.9, 31.1]) {
  cuWin.push(...row(center - 2.7, center + 2.7, 3, 7.5, 1.28, 3.5, { arch: 0.86, ...customsPane }),
    ...row(center - 2.7, center + 2.7, 3, 13.45, 1.18, 2.8, customsPane));
}
const customs: Lot = {
  id: "way/130905910", name: "US Customs House", side: "S", u: [-470, -422], front: 22, depth: 42, frontDepth: 14,
  height: 19.8, wall: "stone", blocks: [{ x: [-24, 69], back: [14, 42], top: 21.3, wall: "stone" }],
  windows: cuWin, doors: [{ x: 24, w: 3.2, h: 4.05, name: "US Customs House" }], ops: [],
  signs: [{ x: 24, y: 4.24, w: 3.16, h: 0.42, lines: ["CUSTOMS HOUSE"], bg: "#c8bba6", ink: "#413731", out: 0.86, neon: 0 }],
  extra: { windows: [2.2, 7.5, 13.45].flatMap(y => {
    const bays = (a: number, b: number, n: number) => row(a, b, n, y, 1.86, 3.6, { arch: 0.84, ...customsPane });
    return [
      ...[...bays(-491, -470, 5), ...bays(-422, -398, 6)].map(w => ({ ...w, face: "N" as const, u: w.x, at: 36 })),
      ...bays(22, 36, 3).flatMap(w => [{ ...w, face: "E" as const, u: -422, at: w.x }, { ...w, face: "W" as const, u: -470, at: w.x }]),
      ...bays(36, 64, 7).flatMap(w => [{ ...w, face: "E" as const, u: -398, at: w.x }, { ...w, face: "W" as const, u: -491, at: w.x }]),
    ];
  }) },
};
// OSM 464659519, squared at the tower so both Gothic portals face the streets.
// The 22.4 m lidar return is the sanctuary, not the steeple.
const church: Lot = {
  id: "way/464659519", name: "Nashville First Baptist Church", side: "S", u: [-377, -332], front: 21, depth: 48,
  outline: [[-344, 21], [-360, 21], [-360, 24], [-368, 24], [-368, 23.2], [-376.4, 23.2],
    [-376.4, 31.6], [-374, 31.6], [-374, 33], [-377, 33], [-377, 69], [-332, 69], [-332, 25], [-344, 25]],
  height: 18.51, wall: "red", windows: [],
  blocks: [{ x: [36, 44.4], back: [2.2, 10.6], y0: 18.51, top: 27.6, wall: "red" }],
  doors: [{ x: 40.2, back: 2.2, w: 2.42, h: 3.46, name: "Nashville First Baptist Church" }],
  extra: { doors: [{ x: 0, u: -376.4, at: 27.4, face: "W", y: 0.28, w: 2.42, h: 3.46, name: "Seventh Avenue" }] },
  ops: [],
  signs: [{ x: 25, y: 3.6, w: 5, h: 0.48, lines: ["FIRST BAPTIST CHURCH"], bg: "#84463a", ink: "#eadbbf", out: 0.12, neon: 0 }],
};

// Fifth Avenue. Two entrance arches sit below the central bank of lancets.
// The front of this lot is the alley, so the historic gable is its left flank.
const ryEntries = [13, 21];
const ryFlights = ryEntries.map(x => ({ x, w: 5, count: 3 }));
const lobbyFlight = { x: 19.3, w: 9, count: 4 };

// These extrusions already include the grade at the centre of each flight.
function stairDetails({ x, w, count }: typeof lobbyFlight, grade: number, plaza = false): Op[] {
  const pieces: Op[] = [];
  function block(cx: number, width: number, y: number, h: number, out: number, thick: number, tone: Tone) {
    const a = cx-width/2, b = cx+width/2;
    pieces.push({ k: "poly", pts: [[a,y],[b,y],[b,y+h],[a,y+h]], out, thick, tone });
  }
  for (const dx of (plaza ? [-w/2, 0, w/2] : [-w/2, w/2])) {
    for (let i = 0; i < count; i++) {
      const y = grade + (count-i)*.15;
      block(x+dx,.06,y-.1,1,i*.4+.32,.06,"ink");
      block(x+dx,.08,y+.88,.07,i*.4+.41,.42,"ink");
      if (i) block(x+dx,.08,y+.94,.16,i*.4+.04,.08,"ink");
    }
  }
  if (plaza) {
    for (let i=1; i<=count; i++) block(x,w-.1,grade+(count-i)*.15+.07,.045,i*.4+.02,.04,"trimWhite");
    for (const dx of [-1,1]) {
      const cx = x+dx*(w/2+.65);
      block(cx,1.15,grade-.35,1.17,2.55,2.48,"stone");
      block(cx,1.21,grade+.82,.09,2.58,2.54,"trimWhite");
      for (let i=0; i<5; i++) block(cx,.91,grade+.91,.32+.07*(i%2),2.43-i*.45,.45,i%2 ? "green" : "sage");
    }
  }
  return pieces;
}
const ryLancet = (x: number, y: number, h: number, w = 1.48): Win =>
  ({ x, y, h, w, arch: .85, cols: 2, panes: "sash", frame: "limestone", trim: .15 });
const ryBays = [1.98, 4.24, 6.5, 27.5, 29.76, 32.02];
const ryPiers = [.4, 8.1, 9.44, 24.56, 25.9, 33.6];
const ryPeak = 27.5;
// The two old portals share a spring line but have different sill heights.
// Use local panels so the white leaves follow the sloping Fifth Avenue walk.
function historicPortal(x: number): Op[] {
  const sill = drop("way/130905906", x, "left") + .45;
  const panel = (cx: number, y: number, w: number, h: number, out: number, tone: Tone): Op =>
    ({ k: "poly", pts: [[cx-w/2,y], [cx+w/2,y], [cx+w/2,y+h], [cx-w/2,y+h]], out, thick: .055, tone });
  const r = 1.98;
  return [
    { k: "poly", pts: Array.from({ length: 17 }, (_, i) => {
      const a = Math.PI * i / 16;
      return [x + r*Math.cos(a), 4.34 + r*Math.sin(a)] as const;
    }), out: .2, thick: .25, tone: "glass" },
    panel(x, 4.3, 4.02, .12, .3, "trimCream"),
    panel(x, 5.12, 3.6, .05, .27, "trimWhite"),
    ...[-2,-1,0,1,2].map(i => panel(x + i*.59, 4.39, .055, Math.sqrt(r*r - (i*.59)**2) - .05, .27, "trimWhite")),
    ...[-1.38,-.46,.46,1.38].flatMap(dx => [
      panel(x + dx, sill, .894, 4.3 - sill, .27, "trimWhite"),
      ...[.21, .84, 1.47, 2.1].map(dy => panel(x + dx, sill + dy, .69, .47, .31, "trimCream")),
      panel(x + dx, sill + 1.66, .38, .14, .35, "ink"),
    ]),
    ...[-.13,.13].map(dx => panel(x + dx, sill + .91, .062, .42, .37, "ink")),
  ];
}

const ryman: Lot = {
  follow: true, id: "way/130905906", name: "Ryman Auditorium", side: "N", u: [-117, -67], front: -60.5, depth: 34, height: 13.6, wall: "red",
  windows: [
    ...row(2, 48, 11, 1.4, 1.42, 3.6, { arch: .85, cols: 2, panes: "sash", frame: "limestone", trim: .15 }).filter((_, i) => i !== 5),
    ...row(2, 48, 11, 7, 1.52, 4.6, { arch: .9, cols: 2, panes: "sash", frame: "limestone", trim: .14 }),
  ],
  doors: [{ x: 25, w: 2.4, h: 2.8, name: "Ryman Auditorium" }],
  ops: [
    ...Array.from({ length: 12 }, (_, i) => box(2 + i * 46/11, 0, .72, 12.68, .42, "red")),
    ...[1.1, 5.87, 12.54].map(y => box(25, y, 50, .17, .45, "trimCream")),
    cornice(13.14, "red", .46, .5, 54),
    ...[2.3, 46.7].map((x): Op => ({ k: "unit", x, y: 12.8, back: 1.25, w: 1.12, d: 1.25, h: 4.65, tone: "red" })),
    { k: "ridge", x0: -.42, x1: 50.42, y: 13.5, from: -.37, to: 34.37, h: ryPeak - 13.5, tone: "slate" },
  ],
  signs: [],
  flank: {
    at: "left",
    stairs: ryFlights,
    doors: ryEntries.map(x => ({ x, y: .45, w: 3.68, h: 2.77, name: "Ryman Auditorium" })),
    windows: [
      ...ryBays.flatMap(x => [ryLancet(x, 2.26, 3.36), ryLancet(x, 7.41, 4.31)]),
      ...[10.98, 12.91, 14.84, 19.16, 21.09, 23.02].map(x => ryLancet(x, 7.65, 4.25, 1.42)),
      { x: 17, y: 7.74, w: .98, h: 3.76, arch: .52, frame: "limestone" },
      { x: 17, y: 15.75, w: 7.55, h: 6.93, arch: 3.65, round: true, cols: 8, panes: "pane", bar: .38, frame: "limestone", trim: .22 },
      ...[10.94,23.06].map((x): Win => ({ x, y: 15.79, w: 2.98, h: 2.46, cols: 5, frame: "limestone" })),
    ],
    ops: [
      { k: "poly", pts: [[0,13.4],[34,13.4],[17,ryPeak]], out: -.025, thick: .48, tone: "red" },
      ...[0,34].map((x): Op => ({ k: "poly", pts: [[x,13.34],[17,27.24],[17,27.66],[x,13.76]], out: .5, thick: .85, tone: "trimCream" })),
      ...ryPiers.map(x => box(x, 0, .76, 13.48, .41, "red")),
      ...[1.91, 6.32, 12.22, 13.32].map(y => box(17, y, 34, .19, .45, "trimCream")),
      ...[4.25,29.75].map(x => box(x, 0, 8.48, 1.89, .24, "stone")),
      ...Array.from({ length: 42 }, (_, i) => box(.6 + i*.8, 12.45, .31, .58, .26, "brown")),
      ...ryFlights.flatMap(f => stairDetails(f, drop("way/130905906", f.x, "left"))),
      ...ryEntries.flatMap((x): Op[] => [
        ...historicPortal(x),
        { k: "arch", x, y: 4.34, w: 4.41, band: .35, out: .42, tone: "brown", flat: 3.8 },
        ...[-1,1].map(s => box(x+s*2.21, 4.16, .65, .32, .5, "trimCream")),
        box(x, 6.21, .48, .44, .53, "trimCream"),
      ]),
      { k: "arch", x: 17, y: 18.99, w: 8.12, band: .22, out: .28, tone: "trimCream", flat: 3.22 },
      ...[14.52,17,19.48].map(x => box(x, 15.8, .11, 2.56, .18, "trimWhite")),
      ...[14.52,17,19.48].flatMap((x): Op[] => [-1,1].map((d): Op => ({
        k: "poly", pts: [[x,18.72],[x + d*1.24,17.63],[x + d*1.24,17.38],[x,18.47]], out: .32, thick: .17, tone: "trimCream",
      }))),
      box(17, 15.46, 15.44, .27, .34, "trimCream"),
      ...[9.48,24.52].map((x): Op => ({ k: "poly", pts: [[x,13.57],[17,15.51],[17,15.86],[x,13.92]], out: .5, thick: .6, tone: "trimCream" })),
    ],
    signs: [9.49,24.51].map((x): Sign => ({ x, y: 2.22, w: 1.18, h: 1.79, out: .51, lines: ["RYMAN", "AUDITORIUM", "TOURS"], font: "slab", ink: "#a12e23", bg: "#fff0d2", px: 54 })),
  },
};

// HASTINGS addition facing Fourth Avenue. Keep the recessed southwest
// corner where the back-of-house wing meets the original auditorium.
const ryLobby: Lot = {
  id: "way/464659484", name: "Ryman Auditorium Lobby", side: "N", follow: true,
  u: [-61.7, -31.2], front: -63.2, depth: 25.25, height: 13.6, wall: "red",
  blocks: [{ x: [-5.3, 0], back: [6, 25.25], top: 13.6, wall: "red" }],
  windows: [5.2, 9.1].flatMap(y => row(.6, 29.9, 7, y, 2.8, 2.61, { cols: 2, panes: "pane", frame: "iron" })),
  doors: [{ x: 13, w: 2.35, h: 2.78, name: "Ryman Auditorium Lobby" }],
  ops: [cornice(13.42,"steel",.22,.14), awning(13, 2.92, 3.65, "ink", 1.28, .38)],
  signs: [],
  flank: {
    at: "right",
    stairs: [lobbyFlight],
    doors: [16.51, 19.3, 22.09].map(x => ({ x, y: .6, w: 2.36, h: 2.4, name: "Ryman Auditorium" })),
    windows: [
      { x: 19.3, y: 5.18, w: 8.33, h: 1.02, cols: 6, frame: "iron" },
      ...row(4, 14.8, 6, 1.1, 1.22, 1.7, { frame: "iron" }),
    ],
    ops: [
      ...stairDetails(lobbyFlight, drop("way/464659484", lobbyFlight.x, "right"), true),
      box(13.29, 6.46, 20.8, 6.63, 1.32, "copperRed"),
      ...[2.15, 24.41].map(x => box(x, 0, 1.48, 13.77, 1.43, "red")),
      box(19.3, 6.3, 8.6, .14, 1.35, "ink"),
    ],
    signs: [
      { x: 13.29, y: 6.49, w: 20.74, h: 6.56, out: 1.33, art: "rymanScreen", lines: ["RYMAN AUDITORIUM"], bg: "#995f48", ink: "#15242b", neon: 1.4, px: 14 },
    ],
  },
};
const ryPavilion: Lot = {
  id: "way/683968785", name: "Ryman Auditorium Pavilion", side: "N", follow: true,
  u: [-29.38, -10.33], front: -63.66, depth: 13.17, height: 8.5, wall: "glass",
  windows: [4.4, 14.65].map((x): Win => ({ x, y: .44, w: 7.41, h: 6.62, cols: 5, bar: .44, frame: "iron" })),
  doors: [{ x: 9.52, w: 2.43, h: 3.03, name: "Ryman Auditorium Pavilion" }],
  extra: { windows: [4.91,14.14].map(x => ({
    x, u: -29.38 + x, at: -76.83, face: "N" as const, y: 1.52, w: 8.97, h: 5.4, cols: 6, frame: "iron" as const, bar: .42,
  })) },
  ops: [
    { k: "unit", x: 9.525, y: 7.14, back: 13.82, w: 19.05, d: 1.55, h: 1.39, tone: "ink" },
    box(9.525, 7.14, 19.05, 1.39, 1.53, "ink"), box(9.525, 3.31, 2.78, 3.77, .12, "steel")],
  signs: [{ x: 9.52, y: 7.35, w: 14, h: .92, out: 1.54, lines: ["WELCOME TO RYMAN AUDITORIUM"], font: "tall", bg: "transparent", ink: "#bfd6e9", neon: 1.3, px: 23 }],
  flank: {
    at: "right", windows: [{ x: 6.58, y: 2.31, w: 12.6, h: 4.64, cols: 8, frame: "iron", bar: .44 }],
    ops: [box(6.58, 7.14, 13.17, 1.39, 1.53, "ink"), box(6.58, 0, 13.17, 2.2, .48, "slate")],
    signs: [{ x: 6.58, y: 1.16, w: 9, h: .7, out: .49, lines: ["R Y M A N   A U D I T O R I U M"], font: "sans", bg: "#be8065", ink: "#1d1414", px: 25 }],
  },
};

// 333 Commerce. The diagonal curtain wall wraps the core in commerceTower.ts.
const att: Lot = {
  id: "way/130910785", name: "AT&T Building", side: "N", u: [9, 117], backLeftCut: 40, front: -58, depth: 95, height: 17, wall: "red", follow: true,
  windows: [1, 6.6, 11.3].flatMap(y => row(1,107,25,y,2.88,3.45,{ cols: 2, frame: "iron" }).filter((_,i) => y>1 || Math.abs(i-12)>1)),
  signs: [{ x: 54, y: 4.85, w: 8, h: 1, lines: ["333 COMMERCE"], ink: "#f7eee1", bg: "#232e33", font: "sans", out: .46 }],
  doors: [{ x: 54, w: 3, h: 3, name: "AT&T Building" }],
  blocks: [{ x: [20,42], back: [38,60], y0: 17, top: 117, wall: "tower" }],
  ops: [cornice(16.2,"stone",.8,.5), awning(54,3.52,9.8,"slate",2.32,.46),
    ...[49.45,58.55].map(x => box(x,0,.8,5.9,.5,"stone"))],
};

// Across the plaza behind Honky Tonk Central, seen down 4th Avenue from the strip.
const shWin = row(3, 81, 13, 3.4, 2.6, 8.4, { cols: 2, panes: "pane", frame: "limestone", trim: 0.2, bar: 0.3 }).filter((_, i) => i !== 6), shDoors = [{ x: 42, w: 3.4, h: 3.4, name: "Schermerhorn Symphony Center" }];
const symphony: Lot = {
  follow: true, id: "broadway/schermerhorn", name: "Schermerhorn Symphony Center", side: "S", u: [15.5, 99.5], front: 154.5, depth: 85, height: 14.5, wall: "stone", windows: shWin, doors: shDoors,
  blocks: [{ x: [10, 62], back: [22, 78], y0: 14.5, top: 27, wall: "stone" }],
  ops: [box(42, 0, 84, 1.4, 0.4, "stone"), cornice(12.9, "stone", 1.4, 0.9, 0), ...[26, 31.3, 36.6, 47.4, 52.7, 58].map((x): Op => ({ k: "tank", x, y: 0, back: -2.6, r: 0.62, h: 12.6, tone: "trimWhite" })), { k: "unit", x: 42, y: 12.6, back: -1.4, w: 36, h: 1.6, d: 3.6, tone: "stone" }, { k: "poly", pts: [[24, 14.2], [60, 14.2], [42, 18.6]], out: 3.2, thick: 0.6, tone: "stone" }],
  signs: [{ x: 42, y: 12.9, w: 14, h: 0.9, lines: ["SCHERMERHORN SYMPHONY CENTER"], bg: "#cbc3b0", ink: "#4a4337", out: 3.24, neon: 0 }],
};

export const WEST: readonly Lot[] = [thePlace, fifthBroadway, apple, arena, att, ryman, ryLobby, ryPavilion, humeFogg, lodge, customs, church, symphony];
