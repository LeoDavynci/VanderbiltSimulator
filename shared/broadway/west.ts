import { awning, box, cornice, row, type Lot, type Op, type Win } from "./kit";

// The block between 6th and Rep. John Lewis Way (5th): Fifth + Broadway on the north side, Bridgestone Arena on the south. Sources as in north.ts.
const plant = (x: number, y: number, back: number, w: number, h: number, d: number, tone: "roofTin" | "brown" = "roofTin"): Op => ({ k: "unit", x, y, back, w, h, d, tone });

const plMid = [10.4, 13.7, 17.0, 20.3, 23.5].flatMap((y): Win[] => [...row(4.6, 27.2, 4, y, 5.2, 2.6, { cols: 5, panes: "pane", frame: "iron", trim: 0.07, bar: 0.36 }), ...row(29, 44, 3, y, 4.6, 2.6, { cols: 4, panes: "pane", frame: "iron", trim: 0.07, bar: 0.36 })]);
const plDoors = [{ x: 29.4, w: 2.6, h: 2.8, name: "Eddie V's" }, { x: 12.8, w: 1.4, h: 2.4, name: "Fifth + Broadway parking" }];
const thePlace: Lot = {
  follow: true, id: "way/828131426", name: "The Place at Fifth + Broadway", side: "N", u: [-275.8, -230.6], front: -16.8, depth: 86, frontDepth: 28, height: 26.8, wall: "red",
  blocks: [{ x: [1.5, 43.6], back: [30, 86], y0: 26.8, top: 113.5, wall: "tower" }, { x: [0, 45.2], back: [28, 86], top: 26.8, wall: "red" }],
  windows: [...plMid, ...row(16.4, 26, 2, 0.8, 4.2, 3.4, { cols: 3, panes: "pane" }), ...row(33, 43.6, 2, 0.8, 4.4, 3.4, { cols: 3, panes: "pane" })],
  ops: [box(29.9, 0, 30.6, 9.2, 0.35, "cream"), box(29.9, 9.2, 30.6, 0.5, 0.6, "trimCream"), box(6.4, 0.1, 9.4, 4.4, 0.05, "ink"), box(6.4, 4.7, 9.4, 2.0, 0.16, "steel"), awning(21.2, 4.3, 9.8, "trimCream", 1.8, 0.7), awning(38.4, 4.3, 10.6, "trimCream", 1.8, 0.7), box(29.4, 0, 5.8, 6.8, 0.42, "wood"), ...[27.4, 28.4, 30.4, 31.4].map((x) => box(x, 3.0, 0.24, 3.6, 0.5, "ink")),
    ...[3.6, 28.1, 44.6].map((x) => box(x, 9.7, 1.1, 16.6, 0.3, "red")), box(22.6, 26.0, 45.2, 1.3, 0.34, "red"), ...[13.2, 16.5, 19.8, 23.0].map((y) => box(24, y, 41, 0.34, 0.1, "ink")), ...[11.2, 14.5, 17.8, 21.1].flatMap((y) => [box(5.2, y, 3.4, 0.16, 1.5, "steel"), box(5.2, y + 1.1, 3.4, 0.06, 1.5, "steel"), box(34.4, y, 2.8, 0.16, 1.4, "steel"), box(34.4, y + 1.1, 2.8, 0.06, 1.4, "steel")]),
    { k: "deck", x0: 0.8, x1: 44.4, from: 1, to: 27, y: 26.8, tone: "deckWood", rail: "steel", umbrellas: { tone: "trimWhite", n: 6, rows: 2 }, tables: 10 }, { k: "unit", x: 26, y: 27.1, back: 8, w: 22, h: 0.12, d: 5, tone: "blue" }],
  doors: plDoors,
  signs: [{ x: 1.4, y: 1.0, w: 1.5, h: 6.6, lines: ["5TH+B"], stacked: true, bg: "transparent", ink: "#ffffff", out: 0.2, neon: 0.7 }, { x: 12.8, y: 3.2, w: 3.4, h: 1.5, lines: ["PUBLIC", "PARKING"], bg: "transparent", ink: "#ffffff", out: 0.2, neon: 0.6 }, { x: 29.4, y: 7.1, w: 5.4, h: 1.4, lines: ["EDDIE V'S"], bg: "transparent", ink: "#5c4a34", tube: "#fff0c8", out: 0.5, neon: 0.8 }],
};

const fbDoors = [{ x: 8.2, w: 2.2, h: 2.7, name: "Hattie B's Hot Chicken" }, { x: 34, w: 2.4, h: 3.0, name: "The Twelve Thirty Club" }];
const fifthBroadway: Lot = {
  follow: true, id: "way/828131424", name: "Fifth + Broadway", side: "N", u: [-215, -159.4], front: -16.8, depth: 69, frontDepth: 16, height: 9.4, wall: "cream",
  blocks: [{ x: [0, 50], back: [16, 69], top: 15, wall: "dark" }, { x: [50, 55.6], back: [1, 16], top: 16.2, wall: "orange" }, { x: [10, 17], back: [24, 34], top: 22, wall: "brown" }, { x: [20, 34], back: [24, 36], top: 21, wall: "brown" }],
  windows: [...row(1, 6.6, 2, 0.7, 2.4, 2.7, { cols: 2, panes: "pane" }), ...row(9.8, 17.6, 2, 0.7, 3.0, 2.7, { cols: 2, panes: "pane" }), ...row(1, 17.6, 5, 5.4, 1.9, 2.6, { cols: 2, panes: "pane" }), ...row(20, 31.8, 3, 0.6, 3.2, 3.4, { cols: 3, panes: "pane" }), ...row(36.2, 48.4, 3, 0.6, 3.2, 3.4, { cols: 3, panes: "pane" }), ...row(19.6, 48.6, 5, 5.2, 5.0, 3.0, { cols: 4, panes: "pane" })],
  ops: [box(9.2, 4.2, 18.4, 0.6, 0.3, "ink"), awning(4, 3.3, 7, "copperRed", 1.6, 0.4), awning(13.8, 3.3, 7.4, "copperRed", 1.6, 0.4), box(34.2, 0, 31.4, 4.6, 0.12, "ink"), box(34.2, 4.6, 31.8, 0.3, 2.6, "steel"), ...[19.2, 26.6, 34.2, 41.8, 49.2].map((x) => box(x, 4.9, 0.26, 3.6, 2.5, "steel", -2.24)), box(34.2, 8.5, 31.8, 0.26, 2.7, "steel"), box(34.2, 5.9, 31.8, 0.08, 2.5, "steel"), box(27.8, 9.0, 55.6, 0.5, 0.3, "trimCream"),
    { k: "deck", x0: 0.6, x1: 49.4, from: 0.8, to: 15.6, y: 9.4, tone: "stone", rail: "steel", tables: 14 }, ...[8, 17.5, 27, 36.5, 46].map((x) => box(x, 9.4, 0.5, 5.4, -2.6, "copperRed", 3.1)), { k: "awning", x: 27, y: 14.8, w: 42, h: 2.6, out: -2.2, tone: "copperRed" }, { k: "unit", x: 27, y: 17.2, back: 8, w: 40, h: 0.3, d: 15, tone: "copperRed" }, box(52.8, 6.5, 3.6, 8.8, -0.8, "blue", 1.1), plant(44, 15, 30, 5, 2, 5)],
  doors: fbDoors,
  signs: [
    { x: 8.6, y: 4.9, w: 6.4, h: 1.9, lines: ["HATTIE B'S", "HOT CHICKEN"], shape: "script", bg: "#1b1613", ink: "#ff4a36", tube: "#ff4a36", out: 0.36, neon: 1.2 },
    { x: 31.2, y: 5.4, w: 1.2, h: 5.0, lines: ["TWELVE", "THIRTY", "CLUB"], blade: 2.8, shape: "arrow", bg: "#14342e", ink: "#f2e3bb", tube: "#ffe2a0", neon: 1 },
    { x: 44.4, y: 6.6, w: 7.2, h: 0.9, lines: ["FIFTH + BROADWAY"], bg: "transparent", ink: "#ffffff", tube: "#ffffff", out: 2.74, neon: 1 },
  ],
};

const apDoors = [{ x: 11.75, w: 2.8, h: 3.0, name: "Apple Downtown Nashville" }];
const apple: Lot = {
  follow: true, id: "way/959201343", name: "Apple Downtown Nashville", side: "N", u: [-159.3, -135.8], front: -18.6, depth: 19, height: 8.6, wall: "glass",
  windows: [...row(0.5, 10.1, 2, 0.15, 4.6, 7.6, { cols: 2, panes: "pane", frame: "limestone", trim: 0.05 }), ...row(13.4, 23, 2, 0.15, 4.6, 7.6, { cols: 2, panes: "pane", frame: "limestone", trim: 0.05 }), { x: 11.75, y: 3.2, w: 3.1, h: 4.5, cols: 1, panes: "pane", frame: "limestone", trim: 0.05 }],
  ops: [{ k: "unit", x: 11.75, y: 8.6, back: 8.4, w: 27, h: 0.55, d: 24, tone: "trimWhite" }, { k: "unit", x: 11.75, y: 9.15, back: 9, w: 22, h: 0.2, d: 17, tone: "turf" }],
  doors: apDoors, signs: [{ x: 11.75, y: 8.62, w: 5.2, h: 0.5, lines: ["APPLE STORE"], bg: "transparent", ink: "#6c6f73", out: 3.66, neon: 0.3 }],
  flank: { at: "right", windows: row(0.4, 18.6, 4, 0.15, 4.2, 7.6, { cols: 2, panes: "pane", frame: "limestone", trim: 0.05 }) },
};

const baDoors = [{ x: 12, w: 3.2, h: 3.0, name: "Bridgestone Arena" }, { x: 44, w: 3.2, h: 3.0, name: "Bridgestone Arena" }];
const arena: Lot = {
  follow: true, id: "broadway/arena-hall", name: "Bridgestone Arena", side: "S", u: [-257, -174], front: 20.4, depth: 122, frontDepth: 30, height: 9.6, wall: "concrete",
  blocks: [{ x: [-34, 83], back: [30, 122], top: 9.6, wall: "concrete" }],
  windows: [...[3.2, 20.6, 29.4, 38.2, 52.8, 61.4, 70, 78.4].map((x): Win => ({ x, y: 1.2, w: 6.2, h: 5.0, cols: 4, panes: "pane", frame: "iron", trim: 0.08, bar: 0.5 }))],
  ops: [...[7.4, 16.4, 25, 33.8, 42.4 - 3, 48.6, 57.1, 65.7, 74.2].map((x) => box(x, 2.6, 1.3, 6.0, 0.4, "yellow")), box(41.5, 8.7, 83, 0.9, 0.36, "concrete"), box(41.5, 0, 83, 1.0, 0.2, "concrete"), awning(12, 3.4, 6, "steel", 2.4, 0.4), awning(44, 3.4, 6, "steel", 2.4, 0.4), plant(20, 9.6, 6, 6, 1.6, 3), plant(44, 9.6, 6, 6, 1.6, 3), plant(66, 9.6, 8, 5, 1.6, 3),
    { k: "unit", x: 41.5, y: 9.62, back: 15, w: 82, h: 0.12, d: 29, tone: "copperRed" }, { k: "tank", x: 16, y: 9.6, back: 73, r: 50, h: 9, tone: "steel", dome: 13 }, { k: "tank", x: 16, y: 18.6, back: 73, r: 48.6, h: 0.6, tone: "trimWhite", dome: 13 },
    { k: "tank", x: -9, y: -1.5, back: 13.6, r: 6.8, h: 12.6, tone: "slate", bands: 5 }, { k: "tank", x: -9, y: 11.1, back: 13.6, r: 7.3, h: 1.6, tone: "awningRed" }, { k: "tank", x: -9, y: 12.7, back: 13.6, r: 5.2, h: 17, tone: "roofTin", top: 2.4, bands: 9 }, { k: "tank", x: -9, y: 29.7, back: 13.6, r: 1.1, h: 20, tone: "steel", top: 0.15, bands: 6 }],
  doors: baDoors,
  signs: [{ x: 29.4, y: 6.5, w: 6.2, h: 1.9, lines: ["HOCKEY TONIGHT"], bg: "#12284b", ink: "#ffc72c", tube: "#ffc72c", out: 0.1, neon: 1 }, { x: 70, y: 6.5, w: 6.2, h: 1.9, lines: ["GO PREDS"], bg: "#ffb81c", ink: "#12284b", out: 0.1, neon: 0.8 }, { x: 52.8, y: 6.5, w: 6.2, h: 1.9, lines: ["TICKETS"], bg: "#a31c22", ink: "#ffffff", out: 0.1, neon: 0.9 }],
};

// Behind the street, and only as shapes: the AT&T tower that everyone calls the Batman building.
const att: Lot = {
  id: "way/130910785", name: "AT&T Building", side: "N", u: [9, 117], front: -58, depth: 95, height: 17, wall: "stone", windows: [], signs: [], doors: [{ x: 54, w: 3, h: 3, name: "AT&T Building" }],
  blocks: [{ x: [26, 82], back: [26, 68], y0: 17, top: 128, wall: "tower" }, { x: [32, 76], back: [30, 64], y0: 128, top: 150, wall: "tower" }],
  ops: [cornice(16.2, "stone", 0.8, 0.5), { k: "gable", x: 36, y: 150, w: 8, h: 38, depth: 8, tone: "slate" }, { k: "gable", x: 72, y: 150, w: 8, h: 38, depth: 8, tone: "slate" }].map((o) => (o.k === "gable" ? { ...o, back: 43 } : o)) as Op[],
};

export const WEST: readonly Lot[] = [thePlace, fifthBroadway, apple, arena, att];
