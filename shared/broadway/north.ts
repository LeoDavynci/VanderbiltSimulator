import { silverEscape } from "./silverEscape";
import { CASA_UMBRELLAS } from "../casaRosaPlan";
import { TOOTSIES_SPLIT } from "../tootsiesPlan";
import { DEPTH as LUCKY_DEPTH, SALOON_WIDTH } from "../luckyClubPlan";
import { awning, bothWays, box, cornice, hoods, row, shopfront, sills, type Lot, type Op, type Sign, type Tone, type Win } from "./kit";

// North side of Broadway, from Rep. John Lewis Way (5th) down to 1st. Widths are the mapped lot lines, heights the 2022 lidar, window counts,
// colors and signs Google Earth's October 2025 scan and the Maps photos listed in docs/broadway.md.
const join = (...parts: { windows?: readonly Win[]; ops?: readonly Op[] }[]): { windows: Win[]; ops: Op[] } => ({ windows: parts.flatMap((p) => [...(p.windows ?? [])]), ops: parts.flatMap((p) => [...(p.ops ?? [])]) });
const plant = (x: number, y: number, back: number, w = 1.8, h = 1.1, d = 1.4): Op => ({ k: "unit", x, y, back, w, h, d, tone: "roofTin" });

// Legends Corner, after Google Earth of October 2025 and a photo from 5th Avenue: the bar behind red panels at the corner, its cream board and the
// mural round on 5th, and a gift shop on the rest of the Broadway side with half its stock hung outside.
const legendsDoors = [{ x: 4.5, w: 1.5, h: 2.4, name: "Legends Corner" }, { x: 14.6, w: 1.6, h: 2.4, name: "Legends Gifts" }];
const TEES: readonly Tone[] = ["awningRed", "navy", "trimWhite", "gold", "teal", "ink", "rose", "orangePaint"];
const shirts = (x: number, y: number, n: number, k: number): Op[] => Array.from({ length: n }, (_, i): Op[] => { const c = TEES[(i * 3 + k) % TEES.length]!, at = x + i * 0.56; return [box(at, y, 0.34, 0.5, 0.2, c, -0.08), box(at, y + 0.34, 0.5, 0.16, 0.2, c, -0.08)]; }).flat();
const redPanels = (a: number, b: number): Op[] => [
  box((a + b) / 2, 0, b - a, 0.46, 0.14, "red"),
  box((a + b) / 2, 0.43, b - a, 0.07, 0.19, "maroon"),
  box((a + b) / 2, 2.72, b - a, 0.4, 0.14, "maroon"),
  ...[a + 0.1, b - 0.1].map(x => box(x, 0, 0.2, 3.1, 0.18, "maroon")),
  box((a + b) / 2, 2.25, b - a, 0.075, 0.045, "ink"),
];
const legends: Lot = {
  id: "way/464661822", name: "Legends Corner", side: "N", u: [-119.2, -98.3], depth: 39.2, frontDepth: 34, blocks: [{ x: [0, 10.38], back: [34, 39.2], top: 4.6, wall: "red" }], height: 4.6, wall: "red", cover: 0,
  windows: [{ x: 2.1, y: 0.56, w: 2.6, h: 2.1, cols: 4, panes: "pane", frame: "iron", trim: 0.08 }, { x: 6.95, y: 0.56, w: 2.6, h: 2.1, cols: 4, panes: "pane", frame: "iron", trim: 0.08 }, { x: 12.2, y: 0.6, w: 2.2, h: 2.1, cols: 2, panes: "pane", frame: "iron" }, { x: 17.0, y: 0.6, w: 2.2, h: 2.1, cols: 2, panes: "pane", frame: "iron" }],
  ops: [box(10.45, 4.53, 20.9, 0.14, 0.16, "maroon"),
    box(4.5, 2.43, 1.8, 0.28, 0.25, "ink"),
    ...[8.85, 20.42].flatMap((x): Op[] => [
      box(x, 4.13, 0.05, 0.05, 0.59, "ink"),
      { k: "tank", x, y: 3.96, back: -0.56, r: 0.21, top: 0.045, h: 0.18, tone: "ink" },
      { k: "tank", x, y: 3.935, back: -0.56, r: 0.15, h: 0.03, tone: "trimCream" },
    ]),
    box(14.6, 2.95, 7.86, 1.2, 0.23, "ink"),
    box(13.31, 0.01, 0.06, 2.35, 2.65, "steel", -2.64),
    box(13.31, 2.28, 0.45, 0.56, 2.68, "trimWhite", -2.66), ...redPanels(0.5, 3.6), ...redPanels(5.4, 8.5), box(4.5, 2.55, 1.6, 0.55, 0.1, "ink"),
    ...[9.35, 10.4, 13.6, 15.65, 18.55, 20.4].map((x) => box(x, 0, 0.24, 2.85, 0.16, "ink")), box(14.9, 2.72, 11.6, 0.2, 0.2, "ink"), box(12.2, 0, 2.4, 0.5, 0.14, "ink"), box(17.0, 0, 2.4, 0.5, 0.14, "ink"),
    // shirts on rails either side of the glass, a rack of hats and a bin of magnets on the sidewalk
    ...shirts(9.62, 1.95, 1, 1), ...shirts(9.88, 1.2, 1, 4), ...shirts(9.88, 0.5, 1, 6), ...shirts(18.85, 1.95, 3, 2), ...shirts(18.85, 1.2, 3, 5), ...shirts(18.85, 0.5, 3, 0),
    box(12.2, 0, 1.6, 0.62, 0.75, "brown", -0.2), ...[11.6, 12.0, 12.4, 12.8].map((x, i): Op => ({ k: "tank", x, y: 0.62, back: -0.5, r: 0.15, h: 0.13, tone: TEES[i]! })), box(17.2, 0, 1.4, 0.7, 0.7, "steel", -0.2), box(17.2, 0.7, 1.3, 0.1, 0.62, "gold", -0.25),
    plant(5, 4.6, 24, 2.2, 1.0, 1.8), plant(7, 4.6, 18, 2.0), plant(13, 4.6, 14, 1.6, 0.7), plant(16, 4.6, 26, 1.8)],
  doors: legendsDoors,
  signs: [
    { x: 4.5, y: 2.7, w: 1.86, h: 3.5, blade: 0.19, shape: "guitar", art: "legendsBlade",
      body: [0.07, 0.75, 0.1, 0.84], lines: ["LEGENDS", "CORNER"], bg: "transparent", ink: "#ffda7d", neon: 1.2 },
    ...[1, 2.45, 3.42, 5.72, 7.35].map((x, i): Sign => ({ x, y: 3.03 + i % 2 * 0.37, w: 0.95, h: 0.84,
      lines: [i % 2 ? "♫" : "♪"], font: "sans", bg: "transparent", ink: "#ffdc87", tube: "#ffa939", out: 0.16, neon: 1.1 })),
    { x: 4.5, y: 2.45, w: 1.6, h: 0.24, lines: ["LEGENDS CORNER"], font: "west", bg: "#fff1c5", ink: "#391f15", out: 0.28 },
    { x: 10.4, y: 4.37, w: 20.7, h: 0.08, lines: [], bg: "#ed4924", ink: "#ee4021", neon: 1.1, out: 0.19 },
    { x: 14.6, y: 2.98, w: 7.6, h: 1.62, lines: ["LEGENDS GIFTS"], art: "legendsGifts", bg: "#141212", ink: "#e23a2c", bulbs: true, out: 0.27, neon: 0.9 },
    { x: 2.1, y: 1.7, w: 1.15, h: 0.5, lines: ["COLD BEER"], font: "script", bg: "#160d0d", ink: "#ff8a4c", tube: "#ff5a2e", out: 0.21, neon: 1.3 }, { x: 6.95, y: 1.7, w: 1.2, h: 0.5, lines: ["LIVE MUSIC"], font: "tall", bg: "#0f1418", ink: "#8fd0ff", tube: "#4aa3ff", out: 0.21, neon: 1.3 },
    { x: 17.0, y: 1.3, w: 1.1, h: 0.6, lines: ["3 SHIRTS", "1 REGRET"], font: "slab", bg: "#f3e23c", ink: "#17120e", out: 0.06, neon: 0 },
  ],
  flank: { at: "left", windows: [{ x: 2.7, y: 0.56, w: 3.0, h: 2.1, cols: 4, panes: "pane", frame: "iron", trim: 0.08 }], ops: [...redPanels(0.7, 4.7), box(19.6, 4.53, 39.2, 0.14, 0.14, "maroon"), box(13.2, 0.64, 14.6, 3.37, 0.12, "ink"), box(29, 0.8, 0.8, 2.2, 0.1, "steel"), box(29, 3.1, 1.0, 0.3, 0.3, "ink")],
    signs: [{ x: 13.2, y: 0.71, w: 14.45, h: 3.21, lines: ["LEGENDS CORNER"], art: "legendsMural", bg: "#b58a5e", ink: "#2a1510", out: 0.2, neon: 0.5 }, { x: 2.7, y: 3.0, w: 3.7, h: 1.95, lines: ["LEGENDS", "CORNER"], art: "legendsSign", bg: "#f3e4bd", ink: "#c8281c", tube: "#ff5a3c", out: 0.3, neon: 1 }] },
};

const tootsWin = row(0.35, 7.95, 4, 4.75, 1.0, 2.5, { arch: 0.5, round: true, cols: 1, panes: "sash", frame: "white" });
const tootsDoors = [{ x: 3.75, w: 1.3, h: 2.45, name: "Tootsies Orchid Lounge" }, { x: 7.2, w: 1.1, h: 2.4, name: "Tootsies Orchid Lounge" }];
// Thin details at an offset from Broadway, including the bar wall behind the terrace.
const tootsTrim = (x: number, y: number, w: number, h: number, out: number, tone: Tone, depth = 0.04): Op =>
  box(x, y, w, h, out, tone, depth - out - 0.06);
const portraits = (cx: number, y: number, back: number): Op[] => [
  tootsTrim(cx, y, 5.2, 0.84, 0.12 - back, "ink", 0.14),
  ...Array.from({ length: 8 }, (_, i): Op[] => {
    const x = cx + (i - 3.5) * 0.63, head = x + (i % 3 - 1) * 0.045, hat = i % 3 === 1;
    const cut = (pts: [number, number][], tone: Tone, out: number): Op => ({
      k: "poly", pts: pts.map(([u, v]) => [head + u, y + v]), tone, out: out - back, thick: 0.018,
    });
    return [
      tootsTrim(x, y + 0.09, 0.61, 0.66, 0.14 - back, i % 2 ? "steel" : "gray"),
      cut([[-0.25, 0.08], [-0.19, 0.21], [0, 0.31], [0.18, 0.22], [0.25, 0.08]], "ink", 0.16),
      cut([[-0.16, 0.44], [-0.11, 0.62], [0.08, 0.65], [0.16, 0.48], [0.1, 0.29], [0, 0.22], [-0.12, 0.3]], "trimWhite", 0.18),
      cut([[-0.17, 0.42], [-0.15, 0.62], [0, 0.72], [0.15, 0.65], [0.17, hat ? 0.54 : 0.45], [0.02, 0.57]], "ink", 0.2),
      tootsTrim(head, y + 0.42, 0.19, 0.04, 0.21 - back, "ink"),
      ...(hat ? [tootsTrim(head, y + 0.53, 0.49, 0.06, 0.23 - back, "ink")] : []),
    ];
  }).flat(),
];
const tootsTables = (back: number): Op[] => (back === 9 ? [1.65] : [1.65, 6.65]).flatMap((x): Op[] => [
  { k: "umbrella", x, back, y: 9.32, r: 1.29, tone: back === 5.6 && x < 4 ? "trimCream" : "awningRed" },
  { k: "tank", x, y: 10.24, back, r: 0.48, h: 0.06, tone: "steel" },
  tootsTrim(x, 9.32, 0.09, 0.93, 0.045 - back, "ink", 0.09),
  ...[-0.75, 0.75].flatMap((offset) => [
    tootsTrim(x + offset, 9.32, 0.07, 0.65, 0.035 - back, "ink", 0.07),
    tootsTrim(x + offset, 9.97, 0.39, 0.07, 0.2 - back, "ink", 0.4),
    tootsTrim(x + offset + Math.sign(offset) * 0.18, 10.04, 0.04, 0.39, 0.18 - back, "ink", 0.36),
  ]),
]);
// The terrace photo looks toward Broadway. The serving station and stairs
// sit on the viewer's left, on the east side of the deck.
const boardDepth = (TOOTSIES_SPLIT - 0.7) / 78;
const terraceFit: Op[] = [
  ...Array.from({ length: 78 }, (_, i) => tootsTrim(4.15, 9.29, 7.6, 0.03, -0.7 - i * boardDepth,
    i % 3 === 1 ? "deckWood" : "wood", boardDepth)),
  tootsTrim(6.15, 9.32, 0.52, 0.73, -7.46, "black", 0.55),
  tootsTrim(6.15, 10.05, 0.55, 0.08, -7.44, "steel", 0.59),
  tootsTrim(6.15, 9.32, 0.8, 1, -8.12, "ink", 2.22),
  tootsTrim(6.15, 10.32, 0.94, 0.08, -8.05, "steel", 2.36),
  tootsTrim(5.73, 9.61, 0.05, 0.5, -8.32, "plum", 1.82),
  ...[8.41, 8.72, 9.05].map(b => tootsTrim(6.13, 10.4, 0.21, 0.17, -b, "trimCream", 0.2)),
  ...Array.from({ length: 10 }, (_, i) => {
    const y = 9.32 + 0.18 * i, b = 9.5 + 0.3 * i;
    return [
      tootsTrim(7.25, y, 1.1, 0.18, -b, "ink", 0.3),
      tootsTrim(6.72, y + 0.18, 0.04, 0.91, -b, "steel", 0.04),
    ];
  }).flat(),
  { k: "ramp", pts: [[6.69, -9.5], [6.75, -9.5], [6.75, -12.5], [6.69, -12.5]],
    tops: [10.47, 10.47, 12.27, 12.27], deep: 0.07, tone: "ink" },
  tootsTrim(7.25, 11.12, 1.12, 1.96, 0.1 - TOOTSIES_SPLIT, "steel", 0.12),
];
const terraceFlag: Op[] = [
  ...Array.from({ length: 13 }, (_, i) => tootsTrim(9.4, 8.64 + i * 0.083, 1.94, 0.083, 0.09,
    i % 2 ? "trimWhite" : "awningRed", 0.05)),
  tootsTrim(9.88, 9.14, 0.96, 0.58, 0.12, "navy"),
  ...Array.from({ length: 15 }, (_, i) => tootsTrim(9.51 + i % 5 * 0.18, 9.22 + Math.floor(i / 5) * 0.17, 0.055, 0.055, 0.14, "trimWhite")),
  ...[8.46, 10.34].map(x => tootsTrim(x, 9.67, 0.05, 0.05, 0.09, "steel", 0.49)),
];

const tootsies: Lot = {
  id: "way/464661786", name: "Tootsies Orchid Lounge", side: "N", u: [-98.3, -90], depth: 40, frontDepth: TOOTSIES_SPLIT, height: 9.2, wall: "purple",
  cover: 1, blocks: [{ x: [0, 8.3], back: [TOOTSIES_SPLIT, 40], top: 13.7, wall: "purple" }],
  ...join({ windows: [...tootsWin] },
    { ops: [...hoods(tootsWin, "plum", 0.2, 0.18), ...sills(tootsWin, "plum", 0.1, 0.14),
      // two thin cornices with brackets at the ends
      box(4.15, 3.92, 7.9, 0.12, 0.3, "plum"), box(4.15, 4.04, 8.0, 0.16, 0.36, "purple"), box(4.15, 8.2, 8.0, 0.1, 0.12, "plum"), box(4.15, 8.5, 8.1, 0.14, 0.34, "plum"), box(4.15, 8.64, 8.2, 0.2, 0.42, "purple"), ...row(0.6, 7.7, 22, 8.34, 0.14, 0.16).map((w) => box(w.x, 8.34, 0.14, 0.16, 0.22, "plum")),
      ...[0.2, 8.1].map((x) => box(x, 7.95, 0.3, 1.05, 0.46, "plum")), ...[5.95, 8.1].map((x) => box(x, 3.45, 0.26, 0.75, 0.4, "plum")),
      ...tootsWin.flatMap(({ x }) => [5.8, 6.73].map((y) => box(x, y, 1, 0.055, 0.07, "plum"))),
      ...[2.25, 4.15, 6.05].flatMap((x) => [
        box(x, 4.2, 0.06, 0.4, 0.46, "steel"),
        ...[-0.13, 0.13].flatMap((d) => [tootsTrim(x + d, 4.51, 0.25, 0.19, 0.55, "steel", 0.24), tootsTrim(x + d, 4.54, 0.19, 0.13, 0.57, "trimCream")]),
      ]),
      ...portraits(3.2, 2.82, 0),
      ...[2.04, 5.35].flatMap((x) => [
        box(x, 0.68, 1.66, 1.99, 0.09, "maroon"),
        ...[-0.69, 0.69].flatMap((d) => [0.89, 1.36, 1.83, 2.3].map((y, i) => box(x + d, y, 0.2, 0.26, 0.12, i % 2 ? "steel" : "trimCream"))),
      ]),
      { k: "poly", pts: Array.from({ length: 13 }, (_, i) => [7.2 + 0.67 * Math.cos(i * Math.PI / 12), 2.4 + 0.67 * Math.sin(i * Math.PI / 12)]), out: 0.09, thick: 0.11, tone: "ink" },
      { k: "arch", x: 7.2, y: 2.4, w: 1.5, band: 0.2, out: 0.2, tone: "plum" },
      ...tootsDoors.map(({ x, w, h }) => box(x, h, w + 0.22, 0.17, 0.48, "steel")),
      { k: "deck", x0: 0.35, x1: 7.95, from: 0.7, to: TOOTSIES_SPLIT, y: 9.2, tone: "deckWood", rail: "ink" },
      ...Array.from({ length: 37 }, (_, i) => tootsTrim(0.55 + i * 0.2, 9.32, 0.03, 0.95, -0.685, "ink", 0.03)),
      ...[0.35, 7.95].flatMap((x) => Array.from({ length: Math.floor((TOOTSIES_SPLIT - 0.7) * 4) }, (_, i) => tootsTrim(x, 9.32, 0.03, 0.95, -0.935 - i * 0.25, "ink", 0.03))),
      ...terraceFit,
      { k: "umbrella", x: 5.36, y: 0, back: -1.08, r: 0.98, tone: "awningRed" },
      tootsTrim(5.36, 0, 0.72, 1.03, 1.34, "ink", 0.52),
      tootsTrim(5.36, 1.03, 0.78, 0.06, 1.38, "steel", 0.6),
      ...[2.3, 5.6, 9].flatMap(tootsTables),
      tootsTrim(4.15, 9.32, 7.1, 2.56, 0.07 - TOOTSIES_SPLIT, "ink", 0.1), ...portraits(4.15, 12.24, TOOTSIES_SPLIT),
      ...[21, 24, 27, 30, 34, 37].map((back) => plant(6.4, 13.7, back, 1.95, 0.95, 1.7))] }),
  doors: tootsDoors,
  signs: [
    ...[2.04, 5.35].map((x): Sign => ({ x, y: 1, w: 1.12, h: 1.6, lines: ["WORLD FAMOUS", "Tootsies", "ORCHID", "LOUNGE"], fonts: ["tall", "script", "sans", "sans"], inks: ["#ebbe63", "#ffffff", "#f789b8", "#ffffff"], sizes: [1, 2, 1, 1], bg: "#190f1b", ink: "#ffffff", out: 0.16, neon: 0.5 })),
    ...tootsWin.map((w): Sign => ({ x: w.x, y: w.y + 1.27, w: 0.72, h: 0.42, shape: "oval", lines: ["COLD", "BEER"], bg: "#10131c", ink: "#dfe8ff", tube: "#7fb2ff", out: 0.08, neon: 1.1 })),
  ],
  flank: { at: "left", windows: [
    { x: 16.6, y: 10.35, w: 3.3, h: 1.65, cols: 3, panes: "pane", frame: "iron", trim: 0.1 },
    { x: 35.9, y: 6.1, w: 1.1, h: 3.6, panes: "sash", frame: "iron" },
  ], ops: [...terraceFlag, ...[15.8, 20.2, 22.9].map(x => box(x, 6.13, 1.06, 0.53, 0.12, "plum"))], signs: [
    { x: 3.95, y: 5.35, w: 5.8, h: 3.3, shape: "letters", lines: ["Tootsies", "ORCHID", "LOUNGE"], fonts: ["script", "sans", "slab"], sizes: [2.4, 1, 1], bg: "transparent", ink: "#fff8ee", out: 0.13, neon: 0.8 },
  ] },
};

// The Second Fiddle retains its crossed instruments after closing.
const fiddleDoors = [{ x: 1.75, w: 1.5, h: 2.35, back: 0.48, name: "The Second Fiddle (closed)" }];
const secondFiddle: Lot = {
  closed: true, id: "way/464661799", name: "The Second Fiddle", side: "N", u: [-90, -82.3], depth: 34, frontDepth: 16, height: 9.7, wall: "brown",
  blocks: [{ x: [0, 7.7], back: [16, 34], top: 14.1, wall: "gray" }],
  notch: { x: [0.98, 2.52], back: 0.48, h: 2.43 },
  windows: [{ x: 3.85, y: 5.6, w: 1.6, h: 2.0, cols: 2, panes: "colonial", frame: "white" }, ...[4.02, 5.1, 6.18].map((x): Win => ({ x, y: 1.0, w: 0.96, h: 2.04, cols: 1, panes: "pane", frame: "white", trim: 0.1 })), { x: 1.75, y: 2.5, w: 1.4, h: 0.46, cols: 2, panes: "pane", frame: "iron", trim: 0.06 }],
  ops: [...[1.6, 6.1].flatMap((x) => [box(x, 5.6, 1.6, 2.0, 0.05, "ink"), box(x, 5.42, 1.9, 0.18, 0.16, "trimCream"), box(x, 7.6, 1.9, 0.2, 0.12, "brown")]), box(3.85, 5.42, 1.9, 0.18, 0.18, "trimCream"), box(3.85, 7.6, 1.9, 0.2, 0.12, "brown"),
    // The canvas valance projects over the whole shop, including the recessed left entry.
    box(3.85, 3.28, 7.66, 0.59, 1.25, "ink"), box(3.85, 3.24, 7.56, 0.04, 1.2, "trimCream"),
    box(5.1, 0, 3.6, 0.98, 0.16, "trimCream"), box(5.1, 0, 3.64, 0.14, 0.2, "awningRed"),
    ...[4.02, 5.1, 6.18].map(x => box(x, 0.22, 1, 0.66, 0.19, "awningRed")),
    ...[0.76, 2.96, 6.89].flatMap(x => [
      box(x, 0, 0.53, 3.24, 0.21, "trimCream"), box(x, 0.2, 0.41, 0.69, 0.24, "awningRed"),
      box(x, 1, 0.41, 2.21, 0.24, "maroon"),
    ]),
    box(5.1, 3.06, 3.24, 0.18, 0.16, "trimCream"), box(1.75, 2.97, 1.5, 0.27, 0.16, "trimCream"),
    ...[1.6, 3.85, 6.1].flatMap(x => [-0.83, 0.83].map(dx => box(x+dx, 5.6, 0.07, 2, 0.1, "maroon"))),
    cornice(9.35, "brown", 0.35, 0.23, 16),
    { k: "deck", x0: 0.3, x1: 7.4, from: 0.8, to: 15.6, y: 9.7, tone: "deckWood", rail: "ink", tables: 4 }, { k: "awning", x: 3.85, y: 13.2, w: 7.6, h: 1.3, out: -12.8, tone: "maroon" }, plant(3.8, 14.1, 26)],
  doors: fiddleDoors,
  signs: [
    { x: 2.96, y: 1.2, w: 0.4, h: 1.97, lines: ["ROOFTOP BAR"], stacked: true, font: "slab", bg: "#721817", ink: "#fff3dd", out: 0.26 },
    { x: 5.1, y: 1.5, w: 1.3, h: 0.5, lines: ["LAST CALL WAS", "NEW YEAR'S 2026"], bg: "#f4efe2", ink: "#7a1f1c", out: 0.11, neon: 0 },
    { x: 2.75, y: 4.35, w: 1.9, h: 3.24, lines: ["THE SECOND", "FIDDLE", "MUSIC HONKY TONK CITY"], blade: 0.35, art: "fiddleBlade", body: [0.08, 0.92, 0.405, 0.645], bg: "transparent", ink: "#ff483b", neon: 0.35, px: 76 },
  ],
  note: "Closed 1 January 2026",
};

const laylaDoors = [{ x: 1.14, w: 1.08, h: 2.29, name: "Layla's Honky Tonk", matDepth: 0.54 }];
const laylas: Lot = {
  id: "way/464661768", name: "Layla's Honky Tonk", side: "N", u: [-82.3, -76], depth: 37.2, height: 9.6, wall: "brown",
  windows: [
    ...row(0.6, 5.7, 5, 5.74, 0.9, 1.87, { cols: 1, panes: "pane", frame: "iron", bar: 0.59 }),
    ...row(0.6, 5.7, 5, 4.92, 0.85, 0.5, { cols: 1, panes: "pane", frame: "iron", trim: 0.06 }),
    { x: 2.28, y: 0.82, w: 0.83, h: 1.69, cols: 1, panes: "pane", frame: "iron", trim: 0.05 },
    { x: 4.23, y: 0.82, w: 2.65, h: 1.69, cols: 1, panes: "pane", frame: "iron", trim: 0.06 },
  ],
  ops: [
    box(3.15, 5.55, 5.47, 0.14, 0.18, "ink"), box(3.15, 7.69, 5.47, 0.26, 0.22, "ink"),
    ...[0.6,1.62,2.64,3.66,4.68,5.7].map(x => box(x,5.69,0.1,2,0.15,"teal")),
    box(3.15, 9.51, 6.3, 0.1, 0.16, "ink"),
    // the marquee: a wedge with its ends slanted back to the wall, on three hangers
    { k: "wedge", pts: [[0.08, 0.02], [0.98, 1.42], [5.32, 1.42], [6.22, 0.02]], y: 3.4, h: 1.3, tone: "ink" }, { k: "wedge", pts: [[0.02, 0], [0.95, 1.5], [5.35, 1.5], [6.28, 0]], y: 4.7, h: 0.1, tone: "steel" }, { k: "wedge", pts: [[0.02, 0], [0.95, 1.5], [5.35, 1.5], [6.28, 0]], y: 3.32, h: 0.08, tone: "teal" },
    // The far left entry and the service counter share a single teal frame.
    ...[0.49,1.76,2.81,5.67].map(x => box(x,0,0.16,2.61,0.17,"teal")),
    box(3.08,2.59,5.34,0.12,0.21,"teal"), box(1.14,2.34,1.08,0.24,0.14,"teal"),
    box(3.7,0,3.86,0.79,0.14,"teal"), box(4.23,0.73,2.84,0.085,0.38,"ink"),
    ...[2.28,3.25,4.2,5.15].map(x => box(x,0.09,0.83,0.58,0.17,"ink")),
    plant(3,9.6,12), plant(4,9.6,22)],
  doors: laylaDoors,
  signs: [
    { x: 3.15, y: 3.42, w: 4.4, h: 1.26, lines: ["LAYLA'S", "HONKY TONK"], art: "laylaFront", bg: "#1d2430", ink: "#c8371f", tube: "#ffcf73", out: 1.44, neon: 1.2 },
    ...([[0.53, -57.3], [5.77, 57.3]] as const).map(([x, cant]): Sign => ({ x, y: 3.42, w: 1.66, h: 1.26, lines: ["WELCOME TO", "NASHVILLE &", "LAYLA’S"], art: "laylaWing", cant, bg: "#1d2430", ink: "#17181c", tube: "#ffcf73", out: 0.75, neon: 1.1 })),
    { x: 4.2, y: 2.69, w: 0.94, h: 0.51, lines: ["LAYLA'S", "HONKY TONK"], art: "laylaBlade", blade: 0.2, bg: "#0d2f38", ink: "#c8371f", tube: "#ffcf73", neon: 1.1 },
    { x: 0.22, y: 1.52, w: 0.42, h: 0.38, lines: ["THE", "ROBERT MOORE", "BLDG."], bg: "#c9c0b5", ink: "#191918", out: 0.19, neon: 0 },
    ...["LIVE", "LAYLA’S", "MUSIC", "LAYLA’S", "BEER"].map((word,i): Sign => ({ x: 1.11+i*1.02, y: 7.03, w: 0.72, h: 0.36, lines: [word], font:"script", bg:"#1a263e", ink:"#f0dcb9", out:0.15, neon:0.52 })),
    { x: 1.14, y: 2.36, w: 0.68, h: 0.18, lines: ["418"], bg: "transparent", ink: "#ece2bb", out: 0.17 },
    { x: 2.28, y: 1.04, w: 0.69, h: 0.27, lines: ["OPEN"], bg: "#10131c", ink: "#ffd0e4", tube: "#ff5fa2", out: 0.08, neon: 1.1 },
  ],
};

// Robert's: plain orange brick with a thin coping, three plaid windows, red timber below with five low lights over the shop windows. No board on
// the wall: the name hangs out over the sidewalk, a red neon boot on top of it.
const robertsDoors = [{ x: 5.55, w: 1.2, h: 2.35, name: "Robert's Western World" }], robertsWin: Win[] = [[1.42, 1.72], [3.25, 1.2], [5.12, 1.72]].map(([x, w]): Win => ({ x: x!, y: 5.7, w: w!, h: 1.72, cols: x === 3.25 ? 2 : 4, panes: "grid", frame: "iron" }));
const robertsArt = { neon: 1.3, bg: "#17131f", ink: "#f1f0f6" } as const, robertsBody = [0, 0.8, 0.02, 0.97] as const, bootBody = [0.1, 0.5, 0.05, 0.95] as const;
const roberts: Lot = {
  id: "way/464661782", name: "Robert's Western World", side: "N", u: [-76, -69.5], depth: 35.8, height: 9.9, wall: "orange",
  windows: [...robertsWin, ...[0.98, 2.12, 3.26, 4.4, 5.54].map((x): Win => ({ x, y: 3.22, w: 0.86, h: 0.42, cols: 1, panes: "pane", frame: "iron", trim: 0.05 })), { x: 1.35, y: 0.62, w: 1.85, h: 1.72, cols: 2, panes: "pane", frame: "iron", trim: 0.05 }, { x: 3.6, y: 0.62, w: 2.0, h: 1.72, cols: 2, panes: "pane", frame: "iron", trim: 0.05 }],
  ops: [
    ...robertsWin.flatMap((q) => [box(q.x, q.y - 0.14, q.w + 0.3, 0.14, 0.14, "trimCream"), box(q.x, q.y + q.h, q.w + 0.2, 0.12, 0.06, "orange")]), box(3.25, 9.74, 6.5, 0.16, 0.16, "trimCream"), box(3.25, 8.5, 6.5, 0.08, 0.05, "orange"),
    // timber front: posts, a rail over and under the low lights, a painted panel, kick plates
    box(3.25, 3.86, 6.5, 0.26, 0.24, "rose"), box(3.25, 3.74, 6.5, 0.12, 0.17, "maroon"), box(3.25, 3.02, 6.3, 0.14, 0.14, "rose"), box(3.25, 2.42, 6.3, 0.6, 0.08, "rose"), ...[0.13, 1.55, 2.69, 3.83, 4.97, 6.37].map((x, i) => box(x, i === 0 || i === 5 ? 0 : 3.02, 0.24, i === 0 || i === 5 ? 3.86 : 0.72, 0.18, "rose")),
    ...[2.45, 4.78].map((x) => box(x, 0, 0.2, 2.42, 0.16, "rose")), box(1.35, 0, 2.0, 0.58, 0.12, "maroon"), box(3.6, 0, 2.15, 0.58, 0.12, "maroon"),
    // Street notices below a continuous waist rail. Keep the interior's two window openings.
    box(2.5, 1.34, 4.65, 0.06, 0.18, "steel"),
    ...[0.73, 1.39, 2.03, 2.96, 3.64, 4.28].flatMap((x, i) => [0.21, 0.72].map((y, row) =>
      box(x, y, 0.56, row ? 0.54 : 0.43, 0.19, (i + row) % 3 === 1 ? "tan" : "trimCream"))),
    // The queue ends before the right-hand doorway.
    ...[2.97, 4.53].flatMap((x): Op[] => [
      { k: "tank", x, back: -1.06, y: 0, h: 0.08, r: 0.17, tone: "ink" },
      { k: "tank", x, back: -1.06, y: 0.06, h: 0.89, r: 0.036, tone: "ink" },
    ]),
    box(3.75, 0.86, 1.56, 0.06, 1.08, "maroon", -1.1),
    ...[0.73, 1.19].map(out => box(1.76, 0, 0.66, 0.92, out, "brown", -out + 0.02)),
    box(1.76, 0.9, 0.66, 0.05, 1.2, "brown", -0.7),
    ...[5, 6.12].map(x => box(x, 0, 0.07, 2.38, 0.29, "ink")),
    box(5.56, 2.38, 1.29, 0.08, 0.3, "ink"),
    plant(2.4, 9.8, 14, 2.2), plant(4.4, 9.6, 24)],
  doors: robertsDoors,
  signs: [
    ...([1, -1] as const).flatMap((only): Sign[] => [
      { x: 3.3, y: 2.95, w: 2.45, h: 3.05, lines: ["ROBERT'S", "WESTERN WORLD", "HONKY TONK GRILL"], art: "roberts", blade: 0.3, only, ...(only === 1 ? { flip: true } : {}), body: robertsBody, tube: "#2f8dff", ...robertsArt },
      { x: 3.3, y: 5.96, w: 2.0, h: 2.3, lines: ["(a boot)"], art: "robertsBoot", blade: 0.45, only, ...(only === 1 ? { flip: true } : {}), body: bootBody, tube: "#ff2c22", ...robertsArt }]),
    { x: 1.76, y: 0.12, w: 0.56, h: 0.74, lines: ["LIVE", "MUSIC", "TODAY"], font: "west", bg: "#181820", ink: "#fff5d1", out: 1.22 },
    ...[0.73, 1.39, 2.03, 2.96, 3.64, 4.28].map((x, i): Sign => ({
      x, y: 0.98, w: 0.52, h: 0.29, out: 0.21, bg: i % 2 ? "#efdfbc" : "#dad9cf", ink: "#291f26",
      lines: [["LIVE", "COUNTRY"], ["NIGHTLY", "★"], ["MUSIC", "CITY"], ["HONKY", "TONK"], ["ROBERT'S", "NASHVILLE"], ["SHOWS", "DAILY"]][i]!, font: "slab",
    })),
    ...[0.98, 2.12, 4.4, 5.54].map((x, i): Sign => ({ x, y: 3.27, w: 0.72, h: 0.26, lines: [i % 2 ? "Cold Beer" : "Live"], font: "script",
      bg: "#251b23", ink: i % 2 ? "#ff9490" : "#98e7ff", tube: i % 2 ? "#fa3344" : "#2677f7", out: 0.15, neon: 1.1 })),
    ...[0.98, 4.4, 5.54].map((x): Sign => ({ x, y: 2.54, w: 0.35, h: 0.35, shape: "oval", lines: ["★"], bg: "#ae3637", ink: "#ffdb9c", out: 0.16 })),
    { x: 1.31, y: 1.54, w: 1.24, h: 0.6, lines: ["LIVE", "COUNTRY"], font: "tall", bg: "#111422", ink: "#8bd2ff", tube: "#1c80ff", out: 0.14, neon: 1.15 },
    { x: 3.58, y: 1.57, w: 1.42, h: 0.55, lines: ["Live Music"], font: "script", bg: "#181424", ink: "#ffb668", tube: "#ff3445", out: 0.14, neon: 1.1 },
  ],
};

// Former Jack's, after the sale to Robert's. The left arch contains the entrance.
// Keep the upper wall blank where the projecting flying-pig sign was removed.
const jackWindow = (x: number, y: number, spring: number): Win => ({
  x, y, w: 2, h: spring + 1 - y, arch: 1, round: true, cols: 1, panes: "pane", frame: "iron", trim: 0.07,
});
const jacks: Lot = {
  closed: true, id: "way/464661765", name: "Jack's Bar-B-Que (closed)", side: "N", u: [-69.5, -62.8], depth: 30, height: 9.9, wall: "white",
  notch: { x: [0.6, 2.6], back: 0.62, h: 2.12 },
  doors: [{ x: 1.6, w: 1.94, h: 2.06, back: 0.62, name: "Jack's Bar-B-Que (closed)" }],
  windows: [jackWindow(5.1, 0.65, 2.12), jackWindow(1.6, 5.28, 6.55), jackWindow(5.1, 5.28, 6.55)],
  ops: [
    // A dark fanlight above the recessed doors, sharing the glass bays' radius.
    { k: "poly", tone: "ink", out: 0.035, thick: 0.06, pts: Array.from({ length: 17 }, (_, i) => {
      const angle = i * Math.PI / 16;
      return [1.6 + Math.cos(angle), 2.12 + Math.sin(angle)];
    }) },
    box(3.35, 5.16, 6.7, 0.12, 0.17, "green"), box(5.1, 0.55, 2.25, 0.1, 0.15, "brown"),
    box(3.35, 9.78, 6.7, 0.12, 0.09, "trimWhite"),
    box(3.35, 1.26, 0.6, 0.78, 0.07, "ink"),
    plant(2, 9.7, 10), plant(4.6, 9.4, 17, 2.4), plant(3, 8.6, 24),
  ],
  signs: [{ x: 3.35, y: 1.3, w: 0.53, h: 0.69, lines: ["JACK'S", "BAR-B-QUE", "CLOSED"], font: "slab", bg: "#f1ece0", ink: "#752921", out: 0.09, neon: 0 }],
  note: "Jack's Bar-B-Que closed here August 2025, bought by Robert's",
};


// The Stage, after a photo: red brick upstairs with iron rails on the sills, a tall band of brown planks, and two rows of glass in cream frames
// between brick piers.
const stageWin = row(0.5, 11.9, 6, 5.75, 1.1, 1.95, { cols: 1, panes: "sash", frame: "limestone" });
const glassRows = (xs: readonly number[], w: number, low = 0.62, frame: Win["frame"] = "limestone"): Win[] => xs.flatMap((x): Win[] => [{ x, y: low, w, h: 2.32 - low, cols: 1, panes: "pane", frame, trim: 0.14 }, { x, y: 2.72, w, h: 0.72, cols: 1, panes: "pane", frame, trim: 0.14 }]);
const stageDoors = [1.1, 11.3].map((x) => ({ x, w: 1.56, h: 2.32, matDepth: 1.03, name: "The Stage on Broadway" }));
const stageGlass = [
  ...glassRows([3.02, 4.98, 7.42, 9.38], 1.67, 0.73),
  ...stageDoors.map(({ x }): Win => ({ x, y: 2.72, w: 1.03, h: 0.72, cols: 1, panes: "pane", frame: "limestone", trim: 0.12 })),
];
const planks = (x0: number, x1: number, y: number, h: number, out: number): Op[] => [box((x0 + x1) / 2, y, x1 - x0, h, out, "brown"), ...Array.from({ length: Math.round((x1 - x0) / 0.42) - 1 }, (_, i): Op => box(x0 + (i + 1) * 0.42, y, 0.035, h, out + 0.012, "ink"))];
const rails = (l: readonly Win[]): Op[] => l.flatMap((w) => [box(w.x, w.y + 0.34, w.w + 0.1, 0.05, 0.24, "ink", -0.2), ...[-0.5, -0.25, 0, 0.25, 0.5].map((d) => box(w.x + d * w.w, w.y - 0.02, 0.035, 0.38, 0.24, "ink", -0.2))]);
const stage: Lot = {
  id: "way/464661803", name: "The Stage on Broadway", side: "N", u: [-62.8, -50.4], depth: 39, frontDepth: 9, height: 10.8, wall: "red",
  blocks: [{ x: [0, 12.4], back: [9, 39], top: 15.7, wall: "white" }],
  ...join({ windows: [...stageWin, ...stageGlass, ...row(0.8, 11.6, 3, 12, 2.6, 2.2, { cols: 2, panes: "pane", deep: -9.0 })],
    ops: [...rails(stageWin),
      ...stageWin.flatMap(({ x, w }) => [
        box(x, 5.42, w, 0.32, 0.07, "trimCream"), box(x, 5.47, w - 0.14, 0.21, 0.09, "tan"),
        box(x, 5.31, w + 0.22, 0.11, 0.22, "red"),
      ]),
      ...planks(0, 12.4, 3.68, 1.5, 0.2), box(6.2, 3.56, 12.4, 0.14, 0.3, "trimCream"), box(6.2, 5.18, 12.4, 0.12, 0.3, "trimCream"),
      // Leave the brick exposed between the two pairs of display windows and below their cream aprons.
      ...[4, 8.4].flatMap(x => [
        box(x, 0.46, 3.9, 0.16, 0.11, "trimCream"), box(x, 2.44, 3.9, 0.16, 0.08, "brown"),
        box(x, 0.62, 0.11, 2.92, 0.1, "trimCream"),
      ]),
      box(6.2, 0, 0.46, 3.56, 0.14, "red"), box(10.25, 0, 0.21, 3.56, 0.16, "red"),
      ...stageDoors.map(({ x }) => box(x, 2.52, 1.76, 0.97, 0.07, "brown")),
      // Sidewalk board and bin sit inside the bollards, to the left of the busker.
      { k: "tank", x: 2.32, back: -3.64, y: -0.2, h: 1.15, r: 0.31, tone: "ink" },
      { k: "tank", x: 2.32, back: -3.64, y: 0.95, h: 0.07, r: 0.35, dome: 0.08, tone: "steel" },
      ...[3.41, 3.86].map(out => box(3.56, 0, 0.74, 0.82, out, "brown", 0.02 - out)),
      box(3.56, 0.82, 0.82, 0.08, 3.88, "brown", -3.37),
      cornice(10.0, "red", 0.8, 0.35, 16), { k: "deck", x0: 0.3, x1: 12.1, from: 0.7, to: 8.8, y: 10.8, tone: "copperRed", rail: "ink", tables: 6 }, plant(3, 15.7, 18, 2.6), plant(8, 15.7, 24, 2.4)] }),
  doors: stageDoors,
  signs: [
    { x: 1.1, y: 2.49, w: 0.4, h: 0.19, lines: ["412"], bg: "#eadaba", ink: "#211910", out: 0.13 },
    ...[1.1, 3.02, 4.98, 7.42, 9.38, 11.3].map((x, i): Sign => ({
      x, y: 2.89, w: i === 0 || i === 5 ? 0.76 : 1.05, h: 0.38, lines: [["OPEN"], ["Cold Beer"], ["Live"], ["On Tap"], ["Beer"], ["Rooftop"]][i]!,
      font: i === 0 ? "slab" : "script", bg: "#111720", ink: i % 2 ? "#a3d6fc" : "#ffd0a3", tube: i % 2 ? "#4aa3ff" : "#ff5144", out: 0.09, neon: 1.2,
    })),
    { x: 9.38, y: 0.89, w: 1.22, h: 1.27, lines: ["ROOFTOP", "BAR", "LIVE MUSIC", "ENTER HERE →"], font: "tall", bg: "#b83e1c", ink: "#fff1d0", out: 0.07, neon: 0.4 },
    { x: 10.25, y: 2.36, w: 0.71, h: 0.65, lines: ["ROOFTOP", "ENTRANCE"], font: "west", bg: "#31201a", ink: "#f6e6c9", blade: 0.2 },
    { x: 3.56, y: 0.16, w: 0.66, h: 0.63, lines: ["THE", "STAGE", "LIVE MUSIC"], font: "west", bg: "#e8dac1", ink: "#322018", out: 3.89 },
    { x: 3.56, y: 0.89, w: 0.76, h: 0.53, shape: "guitar", lines: ["★"], bg: "#7c4930", ink: "#edd5a0", out: 3.86 },
    { x: 6.2, y: 3.9, w: 3.2, h: 4.8, lines: ["THE STAGE", "ON BROADWAY"], art: "stage", blade: 0.35, body: [0.12, 0.88, 0.06, 0.5], bg: "#1f1712", ink: "#f7e6b4", tube: "#ffb347", neon: 1.2 },
  ],
};

// 410 Broadway. The two red posts frame a deep entry under the three sign panels.
const bigWin = row(0.15, 6.15, 3, 5.58, 1.16, 2.52, { cols: 1, panes: "sash", frame: "door", trim: 0.06 });
const bigBays = [0.86, 5.44];
const bigTime: Lot = {
  id: "way/464661778", name: "Big Time Boots", side: "N", u: [-50.4, -44.1], depth: 39, height: 10.9, wall: "red",
  notch: { x: [1.68, 4.62], back: 1.2, h: 2.86 },
  windows: [
    ...bigWin,
    ...bigBays.flatMap((x): Win[] => [
      { x, y: 0.56, w: 1.38, h: 2.22, panes: "pane", frame: "limestone", trim: 0.07 },
      { x, y: 3.85, w: 1.38, h: 0.85, panes: "pane", frame: "limestone", trim: 0.08 },
    ]),
    { x: 3.15, y: 3.85, w: 2.5, h: 0.85, panes: "pane", frame: "limestone", trim: 0.08 },
  ],
  ops: [
    ...sills(bigWin, "steel", 0.1, 0.14),
    box(3.15, 5.51, 6.3, 0.06, 0.04, "trimCream"), box(3.15, 9.31, 6.3, 0.08, 0.1, "brown"),
    cornice(10.74, "brown", 0.16, 0.14), plant(3, 10.6, 13),
    box(3.15, 2.86, 6.3, 0.99, 0.15, "awningRed"),
    box(3.15, 2.86, 6.3, 0.065, 0.19, "trimCream"),
    box(3.15, 4.7, 6.3, 0.53, 0.17, "maroon"),
    ...[4.71, 5.17].map(y => box(3.15, y, 6.3, 0.065, 0.24, "trimCream")),
    ...[0.075, 6.225].map(x => box(x, 0, 0.15, 4.71, 0.19, "awningRed")),
    ...[1.68, 4.62].flatMap(x => [
      box(x, 0, 0.23, 4.71, 0.29, "awningRed"),
      ...[0.02, 0.84, 2.8, 4.64].map(y => box(x, y, 0.28, 0.06, 0.32, "trimCream")),
    ]),
    ...bigBays.flatMap(x => [
      box(x, 0, 1.45, 0.55, 0.17, "awningRed"), box(x, 0.1, 1.3, 0.35, 0.19, "trimCream"),
      box(x, 0.14, 1.21, 0.27, 0.21, "maroon"), box(x, 0.51, 1.45, 0.055, 0.25, "trimCream"),
      box(x, 2.78, 1.45, 0.08, 0.16, "awningRed"),
    ]),
  ],
  doors: [{ x: 3.15, w: 1.65, h: 2.68, back: 1.2, name: "Big Time Boots" }],
  signs: [
    { x: 3.15, y: 3.97, w: 2.26, h: 0.62, lines: ["Hats ★ Boots", "• APPAREL •"], font: "slab", bg: "#423935", ink: "#f3c787", out: 0.13, px: 60 },
    { x: 3.15, y: 3.09, w: 2.37, h: 0.59, lines: ["BIG TIME", "BOOTS"], font: "west", bg: "#fff2d4", ink: "#302e39", out: 0.2, px: 60 },
    ...bigBays.map((x, i): Sign => ({ x, y: 3.1, w: 1.21, h: 0.57, lines: i ? ["DAN POST", "LUCCHESE", "BOOTS"] : ["STETSON", "HATS"], font: "slab", bg: "#fff2d4", ink: "#8b312b", out: 0.2, px: 54 })),
    { x: 4.62, y: 1.58, w: 0.16, h: 0.52, lines: ["410"], stacked: true, bg: "#a33429", ink: "#ffe0b9", out: 0.31, px: 56 },
    { x: 4.04, y: 5.21, w: 1.93, h: 1.85, lines: ["BIG TIME", "BOOTS"], art: "bootClock", blade: 0.24, body: [0.22, 0.78, 0.02, 0.84], bg: "#17130f", ink: "#ffd35a", tube: "#ff7043", neon: 1.1, px: 86 },
  ],
};


// 408 Broadway. The paired arches narrow into a triplet under the curved metal crown.
const luckyArches = [
  ...row(2.49, 6.21, 3, 12.45, 0.78, 2.48, { arch: 0.39, round: true, frame: "iron", panes: "sash" }),
  ...[5, 8.8].flatMap(y => row(2.49, 6.21, 2, y, 1.05, 2.95, { arch: 0.525, round: true, frame: "iron", panes: "sash" })),
];
const luckySides = [1.35, 7.35].flatMap((x): Win[] => [5, 8.8, 12.45].map((y): Win => ({
  x, y, w: 0.88, h: y === 12.45 ? 2.48 : 2.75, frame: "iron", panes: "sash",
  ...(y === 12.45 ? { arch: 0.44, round: true } : { arch: 0.14 }),
})));
const luckyDoors = [{ x: 4.35, w: 1.9, h: 2.6, matDepth: 1.15, name: "Lucky Bastard Saloon" }];
const luckyCrown: Op = {
  k: "poly", out: 0.41, thick: 0.5, tone: "ink",
  pts: [[2.3, 16.36], [6.4, 16.36], ...Array.from({ length: 13 }, (_, i) =>
    [6.4 - i * 4.1 / 12, 16.62 + 0.48 * (1 - ((i - 6) / 6) ** 2)] as const)],
};
const lucky: Lot = {
  id: "way/464661816", name: "Lucky Bastard Saloon", side: "N", u: [-44.1, -35.4], depth: LUCKY_DEPTH, height: 16.8, wall: "brown",
  // The mapped rear wall widens behind the annex. The club rooms stay inside the main span.
  blocks: [{ x: [SALOON_WIDTH, 10.6], back: [20.6, LUCKY_DEPTH], top: 16.8, wall: "brown" }],
  ...join(shopfront(8.7, 3.8, "ink", 3, luckyDoors, { base: 0.58, beam: 0.4, transom: 0.72, cols: 0.8 }), {
    windows: [...luckyArches, ...luckySides],
    ops: [
      ...sills(luckySides, "brown", 0.12, 0.14),
      ...[5, 8.8, 12.45].map(y => box(4.35, y - 0.11, 3.93, 0.11, 0.15, "brown")),
      ...luckyArches.flatMap(({ x, y, w, h }): Op[] => {
        const top = y + h - w / 2, span = w < 1 ? 1.08 : 1.63;
        return [
          { k: "arch", x, y: top, w: w + 0.13, band: 0.09, out: 0.14, tone: "tan" },
          { k: "arch", x, y: top, w: span, band: 0.15, out: 0.21, tone: "trimCream", flat: 0.12 },
          ...[-1, 1].flatMap(side => [
            box(x + side * (w / 2 + 0.09), y, 0.09, h - w / 2, 0.14, "tan"),
            box(x + side * span / 2, top - 0.14, 0.22, 0.08, 0.23, "trimCream"),
          ]),
        ];
      }),
      ...[0.29, 2.27, 6.43, 8.41].map(x => box(x, 4.19, 0.22, 11.64, 0.14, "brown")),
      ...[1.35, 7.35].flatMap(x => [
        ...[8.04, 11.84].map(y => box(x, y, 0.82, 0.31, 0.07, "brown")),
        ...[-0.52, 0, 0.52].map(dx => box(x + dx, 15.16, 0.24, 0.32, 0.24, "brown")),
      ]),
      cornice(15.57, "ink", 0.6, 0.4, 23), box(4.35, 16.17, 8.7, 0.17, 0.44, "trimCream"),
      box(4.35, 16.34, 8.7, 0.33, 0.35, "ink"), luckyCrown,
      ...[0.15, 2.33, 6.37, 8.55].map(x => box(x, 16.31, 0.26, 0.48, 0.47, "ink")),
      // Riveted lintel, post casings and the two shop window bases.
      box(4.35, 3.44, 8.7, 0.32, 0.27, "steel"), box(4.35, 3.76, 8.7, 0.44, 0.28, "ink"),
      box(4.35, 4.0, 8.7, 0.15, 0.5, "ink"),
      ...[1.45, 4.35, 7.25].flatMap(x => [-0.6, -0.2, 0.2, 0.6].map(dx => box(x + dx, 3.55, 0.09, 0.09, 0.32, "ink"))),
      ...[3.14, 5.56].map(x => box(x, 0, 0.27, 3.42, 0.18, "ink")),
      ...[1.45, 7.25].map(x => box(x, 0.5, 2.54, 0.08, 0.19, "steel")),
      plant(3, 16.6, 12), plant(6, 16.4, 20),
    ],
  }),
  doors: luckyDoors,
  signs: [
    { x: 4.35, y: 4.16, w: 8.16, h: 0.72, lines: ["LUCKY BASTARD SALOON"], font: "west", shape: "letters", bg: "#121212", ink: "#ffedbd", out: 0.42, neon: 1.25 },
    ...[1.35, 3.42, 5.28, 7.35].map((x, i): Sign => ({
      x, y: 5.12, w: 0.3, h: 2.17, stacked: true, lines: [["HOTCHICKEN", "LUCKYBASTARD", "ROOFTOPBAR", "LIVEMUSIC"][i]!],
      shape: "letters", font: "slab", bg: "transparent", ink: "#f0dec0", out: 0.08, neon: 0.36,
    })),
    { x: 1.45, y: 0.92, w: 1.5, h: 1.08, lines: ["HOT", "CHICKEN  ↑"], font: "tall", bg: "#321813", ink: "#ffcb5a", tube: "#ff4019", neon: 1.35, out: 0.13 },
    { x: 5.56, y: 2.4, w: 0.66, h: 0.53, lines: ["LUCKY", "BASTARD", "SALOON"], font: "west", blade: 0.2, bg: "#141316", ink: "#fff0cd", neon: 0.6 },
  ],
};
// Lucky Bastard's east hall. Keep the central playable opening aligned with EXITS.
const annexBays = [1.39, 3.47, 7.73, 9.81];
const annexLow = [1.79, 4.33, 6.87, 9.41].map((x): Win => ({
  x, y: 4.48, w: 1.68, h: 2.76, arch: 0.24, round: true, cols: 1, panes: "pane", bar: 0.81, frame: "iron", trim: 0.075,
}));
const annexUp = [1.88, 4.64, 6.56, 9.32].map((x, i): Win => {
  const middle = i === 1 || i === 2;
  return { x, y: 8.27, w: middle ? 1.29 : 1.04, h: middle ? 2.86 : 2.71, arch: middle ? 0.645 : 0.19,
    round: true, cols: 1, panes: "sash", frame: "iron", trim: 0.075 };
});
const luckyEast: Lot = {
  id: "way/464661770", name: "Lucky Bastard Saloon annex", side: "N", u: [-35.4, -24.2], depth: 20, height: 12.0, wall: "brown",
  brickFinish: "brick_rect",
  windows: [
    ...annexLow, ...annexUp,
    ...annexBays.map((x): Win => ({ x, y: 0.84, w: 1.68, h: 2.72, panes: "pane", frame: "iron", trim: 0.08 })),
    { x: 5.6, y: 2.57, w: 1.7, h: 0.99, panes: "pane", frame: "iron", trim: 0.08 },
  ],
  ops: [
    ...sills(annexLow, "trimCream", 0.11, 0.15),
    box(5.6, 8.15, 9.1, 0.12, 0.14, "trimCream"),
    ...[0.32, 2.43, 4.51, 6.69, 8.77, 10.88].flatMap(x => [
      box(x, 0, 0.4, 3.6, 0.21, "ink"), box(x, 0.04, 0.26, 3.5, 0.245, "steel"),
    ]),
    ...annexBays.flatMap(x => [
      box(x, 0, 1.7, 0.84, 0.16, "ink"), box(x, 0.14, 1.36, 0.53, 0.19, "steel"),
      box(x, 0.2, 1.24, 0.41, 0.21, "ink"), box(x, 0.78, 1.72, 0.065, 0.25, "steel"),
    ]),
    box(5.6, 3.56, 11.2, 0.6, 0.28, "steel"), box(5.6, 3.56, 11.2, 0.085, 0.36, "ink"),
    box(5.6, 4.05, 11.2, 0.11, 0.39, "ink"), box(5.6, 4.16, 11.2, 0.1, 0.46, "steel"),
    ...[0.2, 11].map(x => box(x, 4.26, 0.4, 7.74, 0.13, "brown")),
    ...[1.88, 9.32].map(x => cornice(11.53, "brown", 0.15, 0.17, 6, x-1.06, x+1.06)),
    box(5.6, 11.93, 5.55, 0.42, 0.13, "brown"),
    box(5.6, 12.35, 5.63, 0.105, 0.2, "trimCream"),
    ...[1.41, 9.79].map(x => box(x, 12, 2.82, 0.1, 0.18, "trimCream")),
    plant(4, 12, 7), plant(8, 12, 12),
  ],
  doors: [{ x: 5.6, w: 1.7, h: 2.5, name: "Lucky Bastard Saloon", matDepth: 1.2, matTone: "plantMaroon" }],
  signs: [{ x: 3.08, y: 4.43, w: 1.48, h: 4.8, lines: ["LUCKY", "SALOON", "BASTARD"], art: "luckyAnnex", blade: 0.29,
    body: [0.06, 0.94, 0.06, 0.94], bg: "transparent", ink: "#fff4d8", tube: "#dbfaff", neon: 1.1, px: 65 }],
};


// The two storefronts have different upper windows. The square steel grids stop at the Whiskey Row blade.
const drFar = [4.78, 8.68, 12.58].flatMap(y => row(0.35, 7.23, 2, y, 2.68, 2.89, { cols: 4, panes: "grid", trim: 0.1, frame: "iron" }));
const drArch = (xs: number[]): Win[] => [4.72, 8.62, 12.52].flatMap(y => xs.map((x): Win => ({
  x, y, w: 1.24, h: 2.99, arch: 0.62, round: true, cols: 2, panes: "sash", frame: "iron", trim: 0.09,
})));
const drNear = drArch([9, 11.39, 13.78]), drFourth = drArch([9.65, 14.94, 20.52]);
const drTrim = (wins: Win[]): Op[] => [...hoods(wins, "red", 0.25, 0.15), ...hoods(wins, "brass", 0.095, 0.2), ...sills(wins, "trimCream", 0.15, 0.21)];
const drDoors = [7.4, 14].map(x => ({ x, w: 2, h: 2.6, name: "Dierks Bentley's Whiskey Row" }));
const drSideDoors = [1.38, 16].map(x => ({ x, w: 1.7, h: 2.45, name: "Dierks Bentley's Whiskey Row" }));
// Ochre panels set within the iron stiles, with the transom rail and cornice wrapping the corner.
function drShop(x0: number, x1: number, posts: number[], panels: number[]): Op[] {
  const mid = (x0 + x1) / 2, w = x1 - x0;
  return [
    box(mid, 3.57, w, 0.19, 0.35, "ink"), box(mid, 3.76, w, 0.28, 0.26, "brass"),
    cornice(4.04, "ink", 0.21, 0.52, 0, x0, x1),
    box(mid, 2.68, w, 0.1, 0.26, "ink", -0.16),
    ...posts.flatMap(x => [box(x, 0, 0.29, 3.56, 0.23, "ink"), box(x, 0.18, 0.16, 2.44, 0.27, "gold")]),
    ...panels.map(x => box(x, 0.15, 1.91, 0.31, 0.2, "gold")),
  ];
}
const drFourthShop = shopfront(10.8, 3.92, "ink", 4, drSideDoors, { base: 0.57, beam: 0.37, transom: 0.72, cols: 0.83 });
const whiskeyRow: Lot = {
  id: "way/464661811", name: "Dierks Bentley's Whiskey Row", side: "N", u: [-24.2, -8.9], depth: 23.5, height: 17, wall: "red",
  frontDepth: 20.6,
  outline: [[-24.2,-16.1], [-8.9,-16.1], [-8.9,-39.6], [-16.7,-39.6], [-16.7,-36.7], [-24.2,-36.7]],
  blocks: [
    { x: [7.5, 15.3], back: [20.6, 23.5], top: 17, wall: "red" },
    { x: [1.2, 11.8], back: [8.55, 20.4], y0: 17, top: 21.2, wall: "white" },
  ],
  extra: { windows: row(1.42, 11.58, 4, 17.38, 2.33, 2.91, { cols: 2, panes: "pane", frame: "iron" })
    .map(w => ({ ...w, u: -24.2 + w.x, at: -24.65, face: "S" as const })) },
  ...join(shopfront(15.3, 3.92, "ink", 5, drDoors, { base: 0.57, beam: 0.37, transom: 0.72, cols: 0.88 }), { windows: [...drFar, ...drNear],
    ops: [
      ...sills(drFar, "trimCream"), ...drTrim(drNear),
      ...[0.21, 7.55, 15.08].map(x => box(x, 4.28, 0.41, 12.27, 0.23, "red")),
      ...[8.45, 12.35].map(y => box(11.4, y, 7.24, 0.14, 0.17, "trimCream")),
      ...[8.1, 12].flatMap(y => Array.from({ length: 8 }, (_, i) => box(10.37 + 0.29 * i, y, 0.15, 0.25, 0.21, "red"))),
      ...drShop(0, 15.3, [3.06, 6.12, 9.18, 12.24, 15.13], [1.53, 4.59, 10.71]),
      cornice(16.43, "red", 0.46, 0.32, 21), box(7.65, 16.89, 15.3, 0.11, 0.36, "ink"),
      { k: "deck", x0: 0.45, x1: 14.85, from: 0.55, to: 8.55, y: 17, tone: "trimWhite", rail: "ink" },
    ] }),
  doors: drDoors,
  signs: [
    { x: 7.55, y: 4.65, w: 1.95, h: 6.4, lines: ["DIERKS BENTLEY’S", "WHISKEY", "Row", "NASHVILLE"], art: "whiskeyBlade", blade: 0.4, body: [0.21, 0.79, 0.09, 0.91], bg: "#171418", ink: "#fff5df", neon: 1.15 },
  ],
  flank: {
    at: "right", doors: drSideDoors,
    signs: [{ x: 3.75, y: 4.6, w: 6.1, h: 11.65, lines: ["USED GUITARS", "BANJOS & MANDOLINS"], art: "instrumentAd", bg: "#587782", ink: "#efd798", out: 0.045, px: 32, neon: 0 }],
    windows: [...drFourthShop.windows, ...drFourth],
    ops: [
      ...drFourthShop.ops, ...drShop(0, 10.8, [0.15, 2.7, 5.4, 8.1, 10.65], [4.05, 6.75, 9.45]),
      ...drTrim(drFourth),
      ...[0.29, 7.19, 12.29, 17.66, 23.24].map(x => box(x, 4.32, 0.42, 12.12, 0.21, "red")),
      ...[12.48, 20.52].flatMap(x => [box(x, 0, 1.73, 2.93, 0.09, "brown"), box(x, 0.07, 1.47, 2.69, 0.13, "brass")]),
      box(13.1, 0, 4.6, 0.38, 0.24, "stone"), box(20.25, 0, 6.5, 0.38, 0.24, "stone"),
      cornice(16.52, "red", 0.37, 0.29, 0), box(11.75, 16.89, 23.5, 0.11, 0.36, "ink"),
    ],
  },
};

// 322 Broadway. Six recessed arches beside the narrower stone-trimmed building.
const mgA = [5.1, 9.3].flatMap(y => row(0.65, 12.95, 6, y, 1.29, 2.92, { arch: 0.63, round: true, cols: 1, panes: "sash", frame: "white", trim: 0.09 }));
const mgB = [5.1, 9.3].flatMap((y) => [{ x: 14.9, y, w: 1.35, h: 2.7, cols: 1, panes: "sash" as const, frame: "limestone" as const }, { x: 17.1, y, w: 1.5, h: 2.7, cols: 2, panes: "slim" as const, frame: "limestone" as const }, { x: 19.3, y, w: 1.35, h: 2.7, cols: 1, panes: "sash" as const, frame: "limestone" as const }]);
const mgBays: readonly (readonly [number, number])[] = [[1.75, 2.4], [4.55, 2.4], [7.35, 2.4], [14.6, 1.9], [16.95, 1.9], [19.3, 1.9]];
const mgLow = mgBays.flatMap(([x, w]): Win[] => [
  { x, y: 0.64, w, h: 2.02, cols: 1, panes: "pane", frame: "white", trim: 0.075 },
  { x, y: 2.84, w, h: 0.59, cols: 3, panes: "pane", frame: "white", trim: 0.07 },
]);
const mgDoors = [{ x: 10.9, w: 1.85, h: 2.24, back: 0.65, name: "Margaritaville" }];
const mgSide = [5.1,9.3].flatMap(y => row(0.7,39.4,10,y,1.4,2.88,
  { arch: 0.66, round: true, cols: 1, panes: "sash", frame: "iron", trim: 0.1 }));
const margaritaville: Lot = {
  id: "way/267480813", name: "Margaritaville", side: "N", u: [5.6, 26.4], front: -15.8, depth: 40.3, frontDepth: 38.2, height: 15.2, wall: "orange",
  notch: { x: [9.93,11.87], back: 0.65, h: 2.35 },
  blocks: [{ x: [0,13.3], back: [38.2,40.3], top: 15.2, wall: "orange" }],
  outline: [[5.6,-15.8],[26.4,-15.8],[26.4,-54],[18.9,-54],[18.9,-56.1],[5.6,-56.1]],
  windows: [...mgA, ...mgB, ...mgLow, { x: 10.9, y: 2.4, w: 1.87, h: 0.46, cols: 1, panes: "pane", frame: "iron" }],
  ops: [
    ...sills(mgA, "trimCream", 0.11, 0.16),
    ...mgBays.flatMap(([x,w]): Op[] => [
      awning(x,2.68,w+0.12,"navy",0.89,0.13),
      box(x,3.48,w+0.08,0.68,0.14,"blue"), box(x,0,w+0.08,0.6,0.14,"navy"),
      ...[x-w/2-0.09,x+w/2+0.09].map(e => box(e,0,0.16,4.15,0.21,"trimCream")),
    ]),
    box(10.4,4.16,20.8,0.27,0.32,"trimCream"),
    box(10.9,2.87,2.25,0.11,0.17,"plank"),
    ...[9.83,11.97].map(x => box(x,0,0.17,2.87,0.18,"plank")),
    box(17.1,8.25,7.3,0.5,0.34,"trimCream"), box(17.1,12.3,7.3,0.55,0.4,"trimCream"),
    ...[13.75,16,18.2,20.45].flatMap(x => [5.1,9.3].flatMap(y => [
      box(x,y-0.26,0.38,3.12,0.24,"trimCream"), box(x,y+2.8,0.59,0.34,0.36,"trimCream"),
    ])),
    cornice(14.8,"orange",0.4,0.21,0,0,13.3), cornice(13.75,"red",0.4,0.37,15,13.3,20.8),
    plant(4,15.2,8,2.4,1.4), plant(8,15.2,14,2.4,1.4), plant(14,15.2,10,3,1.6,2), plant(12,15.2,26,3,1.4,2),
  ],
  doors: mgDoors,
  signs: [
    { x: 10.95, y: 2.88, w: 3.92, h: 1.7, lines: ["Jimmy Buffett’s", "MARGARITAVILLE", "RESTAURANT BAR"], art: "margEntry", bg: "transparent", ink: "#7be04f", out: 0.4, neon: 1.16, px: 70 },
    { x: 12.56, y: 1.05, w: 0.82, h: 1.28, lines: ["MENU", "FROZEN", "DRINKS"], font: "tall", bg: "#f7f3e6", ink: "#1b2a3a", out: 0.15, px: 38 },
    { x: 2.73, y: 4.78, w: 1.22, h: 5.75, lines: ["MARGARITAVILLE"], art: "margBlade", blade: 0.4, body: [0.28,0.72,0.07,0.88], bg: "#142438", ink: "#76fc63", neon: 1.25, px: 78 },
  ],
  flank: {
    at: "left", windows: [...mgSide, { x: 1.66, y: 0.6, w: 2.11, h: 2.52, cols: 1, panes: "pane", frame: "white" }],
    ops: [box(1.65,4.16,3.3,0.27,0.32,"trimCream"), box(1.66,3.33,2.2,0.8,0.13,"blue"),
      ...sills(mgSide,"dark",0.12,0.15),
      ...row(4.57,39.4,9,0,1.35,2).flatMap((w): Op[] => [box(w.x,0.45,1.35,2.44,0.075,"dark"),
        { k: "arch", x: w.x, y: 3.13, w: 1.47, band: 0.13, out: 0.16, tone: "red" }])],
  },
};

// 320 and 318 share a sign across the lot line.
const barnLettering = (x: number, word: string): Sign => ({
  x, y: 3.65, w: 2.19, h: 0.7, lines: [word], shape: "letters", font: "slab",
  bg: "transparent", ink: "#ffa5a6", tube: "#ff414c", out: 0.33, neon: 1.05,
});
const barnBays = [1.25, 3.45, 5.65];
const bootBarnWest: Lot = {
  id: "way/465276089", name: "Boot Barn", side: "N", u: [26.4, 33.3], front: -15.8, depth: 37, height: 13.3, wall: "redPaint",
  brickFinish: "brick_house_crimson",
  windows: [
    ...[5, 8.84].flatMap(y => [1.32, 3.45, 5.58].map((x): Win => ({ x, y, w: 1.13, h: 2.34, cols: 1, panes: "sash", frame: y === 5 ? "door" : "white", trim: 0.07 }))),
    ...barnBays.map((x): Win => ({ x, y: 2.6, w: 1.98, h: 0.9, cols: 2, panes: "pane", frame: "commonsRed" })),
    ...barnBays.slice(1).map((x): Win => ({ x, y: 0.32, w: 1.98, h: 2.08, cols: 1, panes: "pane", frame: "commonsRed" })),
  ],
  doors: [{ x: 1.25, w: 1.82, h: 2.4, name: "Boot Barn" }],
  ops: [
    ...[0.16, 2.35, 4.55, 6.74].map(x => box(x, 0, 0.21, 3.5, 0.16, "awningRed")),
    box(4.55, 0, 4.4, 0.32, 0.15, "awningRed"), box(3.45, 2.4, 6.9, 0.2, 0.19, "awningRed"),
    box(3.45, 3.5, 6.9, 1, 0.24, "awningRed"),
    ...[3.5, 4.43].map(y => box(3.45, y, 6.9, 0.07, 0.29, "awningRed")),
    ...[0.1, 1.23, 2.36, 3.49, 4.62, 5.75, 6.8].map(x => box(x, 3.57, 0.06, 0.86, 0.27, "awningRed")),
    ...shirts(2.89, 1.1, 3, 1), ...shirts(5.09, 1.1, 3, 2),
    cornice(12.52, "redPaint", 0.42, 0.32, 24),
    ...[0.43, 3.45, 6.47].map(x => box(x, 13.26, x === 3.45 ? 1.6 : 0.86, 0.24, 0.12, "redPaint")),
    plant(3, 13.2, 14), { k: "unit", x: 4, y: 12.9, back: 24, w: 2, h: 0.6, d: 4, tone: "glass" },
  ],
  signs: [barnLettering(5.69, "BOOT"), { x: 4.55, y: 2.48, w: 0.7, h: 0.8, blade: 0.22, lines: ["BOOT", "BARN"], bg: "#a91a37", ink: "#ffe9df", font: "slab" }],
};
// 318 Broadway. The center sash is wider and shares the outer pair's lintel.
const bbUp: Win[] = [1.72, 3.85, 5.98].map(x => {
  const middle = x === 3.85, y = middle ? 5.62 : 5.05;
  return { x, y, w: middle ? 1.22 : 0.94, h: 7.56 - y, cols: 1, panes: "sash", frame: "commonsRed", trim: 0.07 };
});
const barnGlass = [{ x: 1.41, w: 1.56 }, { x: 3.45, w: 2.12 }, { x: 5.9, w: 2.38 }];
// The sidewalk drops 21 cm between lot origins. Carry the fascia across at one world height.
const barnDrop = 0.21;
const bootBarnEast: Lot = {
  id: "way/465276083", name: "Boot Barn (318)", side: "N", u: [33.3, 41], front: -15.7, depth: 38, height: 10.5, wall: "orange",
  brickFinish: "brick_house_orange",
  notch: { x: [2.39, 4.51], back: 0.7, h: 2.36 },
  doors: [{ x: 3.45, w: 1.9, h: 2.29, back: 0.7, name: "Boot Barn" }],
  windows: [
    ...bbUp,
    ...barnGlass.map((bay): Win => ({ ...bay, y: 2.56, h: 0.64, cols: 1, panes: "pane", frame: "commonsRed" })),
    ...barnGlass.filter(b => b.x !== 3.45).map((bay): Win => ({ ...bay, y: 0.32, h: 2.02, cols: 1, panes: "pane", frame: "commonsRed" })),
  ],
  ops: [
    ...sills(bbUp, "stone"), ...hoods(bbUp, "maroon", 0.08, 0.1),
    box(3.85, 10.22, 7.7, 0.28, 0.11, "redPaint"),
    box(0.66, 5.7, 0.41, 0.74, 0.14, "steel"), box(0.66, 6.04, 0.22, 0.66, 0.66, "ink"),
    ...[0.54, 2.29, 4.61, 7.18].map(x => box(x, 0, 0.18, 3.24, 0.16, "awningRed")),
    ...[barnGlass[0]!, barnGlass[2]!].map(b => box(b.x, 0, b.w, 0.32, 0.18, "awningRed")),
    ...shirts(1.12, 1.08, 2, 4), ...shirts(5.06, 1.06, 4, 0),
    box(3.86, 2.34, 6.8, 0.22, 0.18, "awningRed"),
    box(3.85, 3.2, 7.7, 1.3 + barnDrop, 0.24, "awningRed"),
    ...[3.2, 3.5 + barnDrop, 4.43 + barnDrop].map(y => box(3.85, y, 7.7, 0.07, 0.29, "awningRed")),
    ...Array.from({ length: 8 }, (_, i) => box(0.07 + i * 1.08, 3.25, 0.055, 1.39, 0.27, "awningRed")),
    plant(3, 10.3, 9), plant(5, 10, 16),
  ],
  signs: [
    { ...barnLettering(1.21, "BARN"), y: 3.65 + barnDrop },
    { x: 3.45, y: 2.37, w: 0.38, h: 0.15, lines: ["318"], shape: "letters", bg: "transparent", ink: "#fff2dd", out: 0.22 },
    { x: 0.66, y: 6.7, w: 1.55, h: 1.78, lines: ["Boot Barn"], art: "barnMonogram", blade: 0.48, spin: 9, shape: "letters",
      body: [0.15, 0.31, 0.34, 0.9], bg: "transparent", ink: "#ffb9c4", tube: "#ff2859", neon: 1.05 },
  ],
};

// 316 Broadway. Two openable storefront bays and the recessed right-hand
// entry share the same blue transom band. The rear spans behind 314.
const trWin = row(0.55, 7.15, 3, 5.22, 1.08, 3.72, { arch: 0.18, cols: 1, panes: "sash", frame: "iron", trim: 0.08 });
const trBays = [1.66, 3.96, 6.26];
const tinRoof: Lot = {
  id: "way/465276085", name: "Tin Roof", side: "N", u: [41, 48.7], front: -15.7, depth: 39.8, frontDepth: 10, height: 10.1, wall: "pink", paintedBrick: true,
  blocks: [
    { x: [0, 7.7], back: [10, 24.6], top: 13.4, wall: "redPaint" },
    { x: [0, 18.6], back: [24.6, 39.8], top: 10.1, wall: "brown" },
  ],
  notch: { x: [5.39, 7.13], back: 0.72, h: 2.7 },
  doors: [{ x: 6.26, w: 1.59, h: 2.55, back: 0.72, name: "Tin Roof" }],
  windows: [
    ...trWin,
    ...trBays.slice(0, 2).map((x): Win => ({ x, y: 0.61, w: 2.02, h: 1.96, panes: "pane", frame: "iron", trim: 0.08 })),
    ...trBays.map((x, i): Win => ({ x, y: 3.05, w: i === 2 ? 1.62 : 2.02, h: 1.14, cols: i === 2 ? 1 : 2, panes: "pane", frame: "iron", trim: 0.08 })),
  ],
  ops: [
    ...sills(trWin, "ink", 0.09, 0.13),
    cornice(9.47, "pink", 0.24, 0.17, 16), cornice(9.71, "ink", 0.39, 0.37),
    ...[0.24, 7.46].map(x => box(x, 4.54, 0.42, 5.16, 0.09, "pink")),
    ...[0.49, 2.81, 5.15, 7.21].map(x => box(x, 0, 0.19, 4.32, 0.21, "ink")),
    ...trBays.slice(0, 2).flatMap(x => [
      box(x, 0, 2.17, 0.55, 0.16, "ink"),
      ...[-0.51, 0.51].map(dx => box(x+dx, 0.15, 0.93, 0.25, 0.19, "sky")),
    ]),
    box(3.85, 2.69, 6.9, 0.31, 0.17, "ink"),
    ...trBays.map(x => box(x, 2.75, x > 6 ? 1.68 : 2.03, 0.19, 0.19, "sky")),
    box(3.85, 4.27, 7.62, 0.42, 0.31, "ink"), box(3.85, 4.63, 7.65, 0.08, 0.37, "steel"),
    ...[0.19, 7.51].map(x => box(x, 4.23, 0.29, 0.54, 0.39, "ink")),
    { k: "deck", x0: 0.3, x1: 7.4, from: 0.6, to: 9.85, y: 10.1, tone: "deckWood", rail: "ink", tables: 4 },
    { k: "awning", x: 3.85, y: 12.65, w: 7.4, h: 0.64, out: -6.8, tone: "roofTin" },
  ],
  signs: [
    { x: 6.26, y: 2.75, w: 0.56, h: 0.19, lines: ["316"], font: "slab", bg: "#88bbd5", ink: "#181a20", out: 0.22 },
    ...bothWays({ x: 7.37, y: 5.48, w: 1.45, h: 3.2, lines: ["Tin Roof", "A LIVE MUSIC JOINT"], art: "tinRoofBlade", blade: 0.26, body: [0.16,0.91,0.22,0.89], bg: "#192033", ink: "#fff2dc", tube: "#ff5252", neon: 1.1, px: 52 }),
  ],
};

// 312 Broadway retains The Valentine's three pairs of sash windows per floor.
// The current venue photos show a tall stage behind the street glass.
const kbWin = [4.85, 8.58].flatMap(y => row(0.7, 11.8, 3, y, 2.67, 2.68, {
  cols: 2, panes: "sash", frame: "iron", trim: 0.09,
}));
const kaneBrown: Lot = {
  id: "way/465276072", name: "Kane Brown's on Broadway", side: "N", u: [48.7, 61.2], front: -15.7, depth: 24.5, frontDepth: 10, height: 12.4, wall: "brown",
  // Reuse the muted red brick with pale mortar for the weathered street face.
  brickFinish: "brick_alumni_lawn",
  blocks: [{ x: [0, 12.5], back: [10, 24.5], top: 15.9, wall: "dark" }],
  notch: { x: [4.87, 7.63], back: 0.85, h: 3.22 },
  doors: [{ x: 6.25, w: 2.38, h: 2.94, back: 0.85, name: "Kane Brown's on Broadway" }],
  windows: [
    ...kbWin,
    ...[2.94, 9.56].map((x): Win => ({ x, y: 0.44, w: 3.03, h: 2.7, cols: 2, panes: "pane", bar: 0.62, frame: "iron", trim: 0.12 })),
  ],
  ops: [
    ...sills(kbWin, "trimCream", 0.1, 0.13),
    ...[2.94, 9.56].map(x => box(x, 0, 3.36, 0.38, 0.14, "ink")),
    ...[1.24, 4.69, 7.81, 11.26].flatMap(x => [
      box(x, 0, 0.3, 3.3, 0.21, "ink"), box(x, 0.16, 0.15, 3.04, 0.23, "brass"),
    ]),
    box(6.25, 3.23, 10.65, 0.61, 0.38, "ink"),
    box(6.25, 3.84, 10.78, 0.08, 0.46, "steel"),
    ...[1.22, 4.69, 7.81, 11.28].map(x => box(x, 3.97, 0.19, 0.29, 0.22, "ink")),
    cornice(12.19, "brown", 0.21, 0.13),
    { k: "deck", x0: 0.32, x1: 12.18, from: 0.48, to: 9.94, y: 12.4, tone: "deckWood", rail: "ink" },
    // Two-metre covered bar recess. The slab meets the scanned roof at 15.9 m.
    box(6.25, 15.42, 12.5, 0.48, -8, "dark", 10),
    ...[0.625, 11.875].map(x => box(x, 12.4, 1.25, 3.02, -8, "dark", 10)),
  ],
  signs: [
    { x: 6.25, y: 3.26, w: 6.7, h: 0.54, lines: ["KANE BROWN'S ON BROADWAY"], font: "tall", bg: "#101418", ink: "#e9f4ff", tube: "#2f8dff", out: 0.41, neon: 1.1 },
    { x: 8.16, y: 4.1, w: 1.9, h: 6.2, lines: ["KANE", "BROWN'S", "ON BROADWAY"], blade: 0.45, shape: "guitar", bg: "#12305c", ink: "#ffffff", tube: "#38a4ff", neon: 1.4 },
  ],
};

/** The roof deck's way in and out of Casa Rosa (src/world/casaRosaInterior.ts). */
export const CASA_DECK_DOOR = "Casa Rosa upstairs";
// Keep the upstairs exit and the view from the Broadway rail clear down the middle.
const casaParasols: Op[] = CASA_UMBRELLAS.map(([x, back]): Op =>
  ({ k: "umbrella", x, back, y: 9.72, r: 1.39, tone: "rose", tone2: "redPaint" }));
// 310 Broadway. The shop occupies the first three bays. The right-hand
// stair door, upper openings and terrace belong to Casa Rosa next door.
const candyWin = row(0.5, 8.1, 3, 5, 1.9, 2.85, { cols: 1, panes: "pane", frame: "iron", trim: 0.08 });
const candyDoors = [
  { x: 3.53, w: 1.77, h: 2.57, back: 0.5, name: "Savannah's Candy Kitchen" },
  { x: 7.7, w: 1.05, h: 2.35, name: "Miranda Lambert's Casa Rosa" },
];
const candy: Lot = {
  id: "way/465276098", name: "Savannah's Candy Kitchen", side: "N", u: [64.1, 72.7], depth: 33, frontDepth: 9.5, height: 9.6, wall: "red",
  blocks: [{ x: [0, 8.6], back: [9.5, 33], top: 14.5, wall: "red" }],
  notch: { x: [2.58, 4.48], back: 0.5, h: 2.66 },
  windows: [
    ...[1.45, 5.61].map((x): Win => ({ x, y: 0.36, w: 1.77, h: 2.59, bar: 0.83, panes: "pane", frame: "door", trim: 0.09 })),
    { x: 3.53, y: 2.71, w: 1.76, h: 0.29, panes: "pane", frame: "door", trim: 0.06 },
    ...candyWin,
    ...[1.8, 6.8].map((x): Win => ({ x, y: 9.91, w: 2.86, h: 2.17, cols: 2, panes: "pane", deep: -9.5, frame: "iron" })),
  ],
  ops: [
    ...[0.44, 2.46, 4.6, 6.62].flatMap(x => [
      box(x, 0, 0.18, 3.12, 0.17, "plank"), box(x, 2.89, 0.29, 0.17, 0.24, "trimCream"),
    ]),
    ...[1.45, 5.61].map(x => box(x, 0, 1.95, 0.28, 0.15, "brown")),
    awning(4.3, 2.98, 8, "awningRed", 0.88, 0.48),
    box(4.3, 3.46, 8.02, 0.99, 0.22, "maroon"),
    cornice(4.44, "maroon", 0.23, 0.36, 0, 0.22, 8.38),
    ...sills(candyWin, "trimCream", 0.11, 0.12),
    ...candyWin.flatMap(({ x }) => [
      ...[-0.94, 0, 0.94].map(dx => box(x + dx, 6.89, 0.08, 0.98, 0.19, "rose")),
      ...[6.85, 7.83].map(y => box(x, y, 1.98, 0.09, 0.2, "rose")),
      cornice(8.21, "red", 0.2, 0.19, 8, x - 1.04, x + 1.04),
    ]),
    ...[0.46, 3.035, 5.565, 8.14].map(x => box(x, 4.67, 0.44, 3.75, 0.14, "red")),
    box(4.3, 9.5, 8.6, 0.1, 0.11, "steel"),
    { k: "deck", x0: 0.3, x1: 8.3, from: 0.7, to: 9.2, y: 9.6, tone: "concrete", rail: "ink" }, ...casaParasols,
  ],
  doors: candyDoors,
  extra: { doors: [{ u: 68.4, at: -25.6, face: "S", x: 0, y: 9.7, w: 1.5, h: 2.3, name: CASA_DECK_DOOR }] },
  signs: [
    { x: 4.3, y: 3.55, w: 5.36, h: 0.8, lines: ["CANDY KITCHEN"], font: "slab", bg: "transparent", ink: "#fff3df", out: 0.26, neon: 0.45, px: 48 },
    { x: 3.035, y: 5.33, w: 2.25, h: 2.25, blade: 0.27, shape: "oval", art: "candyBlade", lines: ["SAVANNAH'S", "CANDY KITCHEN"], bg: "transparent", ink: "#ffefc4", tube: "#ff5242", neon: 1.15, px: 64 },
    ...[1.45, 5.61].map((x): Sign => ({ x, y: 1.12, w: 1.58, h: 0.58, lines: ["Savannah’s", "CANDY KITCHEN"], fonts: ["script", "slab"], bg: "transparent", ink: "#ffd492", out: 0.21, px: 48 })),
    { x: 4.3, y: 12.24, w: 5.55, h: 1.94, lines: ["Casa Rosa", "MIRANDA LAMBERT’S"], art: "casaPatio", bg: "transparent", ink: "#ff72b7", out: -9.39, neon: 1.2 },
  ],
};

/** The three matching brick fronts of 304 to 308: stepped cream hoods, a corbelled cornice. */
const trio = (W: number): { windows: Win[]; ops: Op[] } => {
  const lower = row(0.45, W - 0.45, 3, 5.0, 1.15, 2.7, { cols: 1, panes: "sash", frame: "white" }), upper = row(0.45, W - 0.45, 3, 9.6, 1.1, 2.3, { cols: 1, panes: "sash", frame: "white" });
  return { windows: [...lower, ...upper], ops: [...[...lower, ...upper].flatMap((w) => [box(w.x, w.y + w.h, w.w + 0.7, 0.42, 0.2, "trimCream"), box(w.x - w.w / 2 - 0.26, w.y + w.h - 0.5, 0.24, 0.5, 0.2, "trimCream"), box(w.x + w.w / 2 + 0.26, w.y + w.h - 0.5, 0.24, 0.5, 0.2, "trimCream")]), ...sills([...lower, ...upper], "trimCream", 0.2, 0.22), box(W / 2, 8.55, W, 0.2, 0.18, "trimCream"), box(0.18, 4.4, 0.36, 9.6, 0.18, "red"), box(W - 0.18, 4.4, 0.36, 9.6, 0.18, "red"), cornice(13.3, "red", 0.7, 0.24, 14), cornice(14.0, "trimCream", 0.24, 0.42), cornice(14.24, "red", 0.9, 0.5, 9), cornice(15.14, "gray", 1.0, 0.62)] };
};
const crDoors = [{ x: 4.25, w: 1.7, h: 2.5, name: "Miranda Lambert's Casa Rosa" }];
const casaRosa: Lot = {
  id: "way/465276092", name: "Miranda Lambert's Casa Rosa", side: "N", u: [72.7, 81.2], depth: 33, height: 16.2, wall: "red",
  ...join(trio(8.5), shopfront(8.5, 3.72, "ink", 3, crDoors, { base: 0.69, beam: 0.32, transom: 0.7 }), {
    ops: [
      box(4.25, 3.72, 8.5, 0.68, 0.26, "ink"), awning(4.25, 2.92, 8, "ink", 1.1, 0.63),
      ...[1.42, 7.08].map(x => box(x, 0.75, 2.53, 0.09, 0.32, "ink")),
      ...trio(8.5).windows.flatMap(w => [-1,1].map(side => box(w.x + side * (w.w / 2 + 0.04), w.y, 0.085, w.h, 0.13, "rose"))),
      { k: "unit", x: 4.2, y: 16.2, back: 14, w: 7.6, h: 1, d: 12, tone: "roofTin" },
      plant(4, 17.2, 14, 4, 1.2, 2),
    ],
  }),
  doors: crDoors,
  signs: [
    { x: 4.25, y: 3.75, w: 5.8, h: 0.61, lines: ["Casa Rosa"], font: "script", bg: "#191719", ink: "#ff9ccc", out: 0.3, neon: 1.1 },
    { x: 2.9, y: 4.58, w: 1.95, h: 5.3, lines: ["MIRANDA", "Casa Rosa"], art: "casaBlade", blade: 0.37, body: [0.27,0.72,0.12,0.88], bg: "#181719", ink: "#ffe7ad", neon: 1.1 },
  ],
};
const bentSash = [5, 9.6].flatMap(y => row(0.45, 8.35, 3, y, 1.32, y === 5 ? 2.84 : 2.68, { cols: 1, panes: "sash", frame: "door", trim: 0.1 }));
const bentDisplays = [1.82, 6.98];
const whiskeyBent: Lot = {
  id: "way/465276108", name: "Whiskey Bent Saloon", side: "N", u: [81.2, 90], depth: 33, height: 16.2, wall: "red", brickFinish: "brick_rect",
  notch: { x: [3.32, 5.48], back: 0.85, h: 2.6 },
  doors: [{ x: 4.4, w: 2.04, h: 2.5, back: 0.85, name: "Whiskey Bent Saloon" }],
  windows: [
    ...bentDisplays.map((x): Win => ({ x, y: 0.55, w: 2.32, h: 2.24, panes: "pane", frame: "door", trim: 0.09 })),
    ...[...bentDisplays, 4.4].map((x): Win => ({ x, y: 2.96, w: x === 4.4 ? 2.16 : 2.32, h: 0.56, panes: "pane", frame: "door", trim: 0.06 })),
    ...bentSash,
  ],
  ops: [
    ...bentDisplays.flatMap(x => [box(x, 0, 2.46, 0.54, 0.12, "maroon"), ...[-0.59, 0.59].map(dx => box(x + dx, 0.08, 1.1, 0.38, 0.14, "ink"))]),
    box(4.4, 2.8, 7.7, 0.15, 0.18, "maroon"), box(4.4, 2.61, 2.16, 0.19, 0.14, "wood"),
    cornice(3.55, "maroon", 0.23, 0.32), box(4.4, 3.78, 8.8, 0.51, 0.21, "ink"), cornice(4.29, "maroon", 0.23, 0.38),
    ...bentSash.flatMap(({ x, y, h }) => [
      box(x, y+h, 1.93, 0.32, 0.21, "trimCream"), box(x, y+h+0.32, 2.04, 0.1, 0.26, "trimCream"),
      ...[-0.84, 0.84].map(dx => box(x+dx, y+h-0.47, 0.25, 0.47, 0.19, "trimCream")),
    ]),
    ...sills(bentSash, "trimCream", 0.18, 0.23),
    ...[0.2, 8.6].map(x => box(x, 0, 0.4, 14, 0.15, "red")),
    cornice(8.85, "trimCream", 0.19, 0.27, 28), cornice(13.55, "red", 0.48, 0.28, 19),
    box(4.4, 14.03, 8.8, 0.83, 0.22, "ink"), cornice(14.86, "gold", 0.77, 0.49, 12),
    cornice(15.63, "wood", 0.27, 0.54), cornice(15.9, "gold", 0.3, 0.62),
    plant(3, 16.1, 16, 2.4), plant(6, 15.8, 22),
  ],
  signs: [
    { x: 3.05, y: 4.63, w: 1.72, h: 4.12, blade: 0.38, art: "bentBlade", body: [0.22, 0.78, 0.04, 0.94], lines: ["WHISKEY", "BENT", "Saloon"], bg: "#16121d", ink: "#fff8dd", tube: "#ff1939", neon: 1.2, px: 80 },
    { x: 6.98, y: 1.3, w: 1.9, h: 0.92, shape: "oval", lines: ["WHISKEY BENT", "S A L O O N"], font: "slab", bg: "#100d12", ink: "#fff4df", out: 0.11 },
    { x: 1.82, y: 3, w: 1.52, h: 0.46, lines: ["WHISKEY BENT", "SALOON"], font: "slab", bg: "#15100d", ink: "#f4ef3c", tube: "#f4ef3c", out: 0.1, neon: 1.3 },
  ],
};
// 304 Broadway. The same six neon panes repeat above the shop on both stories.
const bcDisplays = [1.85, 6.55];
const bcFloors = [5, 9.6];
const bcSash = bcFloors.flatMap(y => [1.64, 4.2, 6.76].map((x): Win => ({
  x, y, w: 1.24, h: 2.8, cols: 1, panes: "sash", frame: "door", trim: 0.08,
})));
function bcNeon(y: number): Sign[] {
  const pane = (x: number, dy: number, lines: string[], tube: string): Sign => ({
    x, y: y + dy, w: 0.94, h: 0.85, lines, font: "tall", shape: "letters", px: 64, bg: "#131923", ink: tube, tube, neon: 1.25, out: 0.12,
  });
  return [
    { ...pane(1.64, 0.27, ["BOOT"], "#37beff"), art: "bootBlue" }, pane(1.64, 1.68, ["BOOTS"], "#ff3020"),
    pane(4.2, 0.27, ["GET 2", "PAIR"], "#42bcff"), pane(4.2, 1.68, ["BUY 1", "PAIR"], "#42bcff"),
    pane(6.76, 0.27, ["FREE"], "#ff3020"), pane(6.76, 1.68, ["☆"], "#ffe32b"),
  ];
}
const bootCountry: Lot = {
  id: "way/465276088", name: "Boot Country", side: "N", u: [90, 98.4], depth: 33, height: 16.4, wall: "red", brickFinish: "brick_rect",
  notch: { x: [3.16, 5.24], back: 0.95, h: 3.14 },
  doors: [{ x: 4.2, w: 1.9, h: 2.65, back: 0.95, name: "Boot Country" }],
  windows: [
    ...bcSash,
    ...bcDisplays.map((x): Win => ({ x, y: 0.68, w: 1.98, h: 2.45, cols: 1, panes: "pane", frame: "door" })),
    ...[...bcDisplays, 4.2].map((x): Win => ({ x, y: 3.28, w: 1.98, h: 0.45, cols: 1, panes: "pane", frame: "door" })),
  ],
  ops: [
    ...bcDisplays.flatMap(x => [box(x, 0, 2.22, 0.66, 0.16, "green"), box(x, 0.61, 2.22, 0.07, 0.24, "trimCream"),
      ...[-0.75, -0.45, -0.15, 0.15, 0.45, 0.75].map(dx => box(x+dx, 0.05, 0.03, 0.53, 0.18, "ink"))]),
    ...[0.44, 7.96].flatMap(x => [box(x, 0, 0.76, 4.37, 0.16, "brown"), box(x, 0, 0.36, 3.49, 0.2, "green"), box(x, 0, 0.11, 3.35, 0.23, "trimCream")]),
    ...[3, 5.4].flatMap(x => [box(x, 0, 0.28, 3.8, 0.22, "trimCream"), box(x, 0.06, 0.32, 0.32, 0.3, "stone"),
      box(x, 3.08, 0.42, 0.2, 0.31, "gold")]),
    box(4.2, 3.14, 6.82, 0.14, 0.18, "green"), box(4.2, 3.74, 7, 0.64, 0.27, "wood"),
    cornice(4.38, "ink", 0.19, 0.41, 24),
    ...sills(bcSash, "trimCream", 0.16, 0.2),
    ...bcSash.flatMap(({x,y,h}): Op[] => [
      ...[-0.74, 0.74].map(dx => box(x + dx, y+h-0.53, 0.23, 0.54, 0.18, "trimCream")),
      y === 5 ? { k: "poly", pts: [[x-0.86,7.8],[x+0.86,7.8],[x+0.86,7.96],[x,8.24],[x-0.86,7.96]], out: 0.22, thick: 0.24, tone: "trimCream" }
        : box(x, y+h, 1.72, 0.24, 0.22, "trimCream"),
    ]),
    ...[0.24, 2.92, 5.48, 8.16].map(x => box(x, 4.6, 0.38, 9.66, 0.15, "brown")),
    cornice(8.69, "trimCream", 0.32, 0.34, 32),
    box(4.2, 14.27, 8.4, 0.64, 0.17, "wood"),
    ...Array.from({ length: 9 }, (_, i): Op => ({ k: "arch", x: 0.76 + i*0.86, y: 14.36, w: 0.84, band: 0.14, out: 0.33, tone: "gold" })),
    cornice(14.84, "gold", 0.78, 0.41), cornice(15.62, "wood", 0.28, 0.53), cornice(15.9, "gold", 0.3, 0.62),
    plant(2.6, 16.2, 12, 2.4), plant(5, 16, 18, 2, 1.5),
  ],
  signs: [
    { x: 4.2, y: 3.2, w: 4.8, h: 1.15, art: "bootRibbon", shape: "letters", px: 64, lines: ["BOOT COUNTRY"], bg: "transparent", ink: "#c72323", out: 0.55, neon: 0.65 },
    ...bcDisplays.map((x): Sign => ({ x, y: 1.72, w: 1.25, h: 1.25, lines: ["BUY ONE PAIR", "GET TWO PAIR FREE"], art: "bootOffer", shape: "letters", px: 64, bg: "transparent", ink: "#c72323", out: 0.13, neon: 0.65 })),
    ...bcFloors.flatMap(bcNeon),
    { x: 0.82, y: 0.04, w: 1.18, h: 2.1, art: "bootStanding", lines: ["BOOT"], shape: "letters", px: 64, bg: "transparent", ink: "#c72323", out: 0.42 },
    ...bothWays({ x: 7.85, y: 3.32, w: 1.78, h: 4, lines: ["BOOTS", "BUY ONE PAIR GET TWO PAIR FREE"], art: "bootCountry", px: 64, blade: 0.35, body: [0.12, 0.88, 0.02, 0.37], bg: "#f5f0e2", ink: "#b3281c", tube: "#ff6b3d", neon: 1.2 }),
  ],
};

// Ole Red occupies the Broadway National Bank. The limestone colonnade ends before the Lookout entrance on Third.
const orDoors = [{ x: 1, w: 1.54, h: 2.5, name: "Ole Red" }, { x: 14.42, w: 2.3, h: 2.6, name: "Ole Red" }];
const orSideDoors = [{ x: 26.5, w: 2.2, h: 2.72, y: 0.38, name: "The Lookout at Ole Red" }];
const orFront = [3.57, 7.17, 10.82], orThird = [3, 6.5, 10, 13.5, 17];
function orUpper(length: number, n: number) {
  const windows = [9.58, 13.9].flatMap(y => row(0.97, length - 0.97, n, y, 1.57, 2.67, { cols: 1, panes: "sash", frame: "commonsRed", trim: 0.1 }));
  const ops: Op[] = [
    ...sills(windows, "stone", 0.13, 0.16),
    ...row(0.97, length - 0.97, n, 0, 1, 1).map(w => box(w.x, 17.04, 2.22, 0.14, 0.13, "cream")),
    ...Array.from({ length: n + 1 }, (_, i) => box(0.97 + (length - 1.94) * i / n, 8.6, 0.88, 9.57, 0.15, "cream")),
    cornice(18.15, "cream", 0.46, 0.37), cornice(18.61, "copperRed", 0.45, 0.62), box(length / 2, 19.1, length, 0.55, 0.16, "copperRed"),
  ];
  return { windows, ops };
}
function orBank(length: number, bays: number[], piers: number[]) {
  const windows: Win[] = bays.map(x => ({ x, y: 1.26, w: 2.4, h: 5.39, cols: 2, panes: "pane", bar: 0.54, frame: "commonsRed", trim: 0.09 }));
  const ops: Op[] = [
    box(length / 2, 0, length, 8.6, 0.1, "stone"), box(length / 2, 0, length, 1.14, 0.24, "stone"),
    box(length / 2, 7.1, length, 0.97, 0.36, "stone"), cornice(8.07, "stone", 0.53, 0.65, 25, 0, length),
    ...piers.flatMap((x): Op[] => [
      box(x, 0, 0.96, 1.39, 0.43, "stone"), box(x, 1.39, 0.81, 5.32, 0.33, "stone"),
      box(x, 6.71, 0.93, 0.24, 0.42, "stone"), box(x, 6.95, 1.24, 0.16, 0.49, "stone"),
      box(x, 4.73, 0.14, 0.32, 0.52, "ink"),
    ]),
    ...bays.flatMap((x): Op[] => [
      box(x, 1.11, 2.59, 0.13, 0.36, "stone"),
      ...Array.from({ length: 13 }, (_, i) => box(x - 1.14 + 0.19 * i, 1.24, 0.035, 0.54, 0.31, "ink", -0.26)),
      box(x, 1.77, 2.41, 0.05, 0.32, "ink", -0.24),
    ]),
  ];
  return { windows, ops };
}
const orShop = shopfront(33, 4.24, "brown", 5, orSideDoors, { x0: 20, x1: 33, base: 0.66, cols: 0.66, transom: 0.8, frame: "commonsRed" });
const oleRed: Lot = {
  id: "way/465276096", name: "Ole Red", side: "N", u: [98.4, 116.4], depth: 33, height: 19.6, wall: "cream",
  blocks: [{ x: [0.3, 13.4], back: [11.3, 32.7], y0: 19.6, top: 23.8, wall: "dark" }],
  extra: { windows: [
    ...row(0.52, 13.18, 5, 19.91, 2.36, 2.94, { cols: 2, panes: "pane", frame: "iron", bar: 0.8 }).map(w => ({ ...w, u: 98.4 + w.x, at: -27.3, face: "S" as const })),
    ...row(11.55, 22.9, 4, 19.91, 2.63, 2.94, { cols: 3, panes: "pane", frame: "iron", bar: 0.8 }).map(w => ({ ...w, u: 111.8, at: -16 - w.x, face: "E" as const })),
  ] },
  ...join(orUpper(18, 5), orBank(18, orFront, [2.02, 5.35, 9, 12.65, 16.2]), {
    windows: [1, 14.42].map(x => ({ x, y: 3.36, w: x === 1 ? 1.45 : 2.38, h: 3.27, cols: 2, panes: "pane", frame: "commonsRed", bar: 0.45 })),
    ops: [
      { k: "deck", x0: 0.52, x1: 17.5, from: 0.77, to: 23.1, y: 19.6, tone: "deckWood", rail: "ink" },
      ...[2.1, 5.55, 9, 12.45, 15.9].map((x): Op => ({ k: "umbrella", x, y: 19.72, back: 2.55, r: 1.51, tone: "tan", tone2: "trimCream" })),
      plant(3.5, 23.8, 26, 3, 1.15, 3), plant(9, 23.8, 29, 2.5, 1.16, 2.4),
      box(1, 2.7, 1.6, 0.55, 0.2, "brown"), box(15.52, 3.02, 4.94, 0.26, 1.72, "ink"), box(15.52, 3.28, 4.94, 0.07, 1.75, "brown")],
  }),
  doors: orDoors,
  signs: [
    { x: 9, y: 7.23, w: 10.9, h: 0.61, lines: ["BROADWAY NATIONAL BANK"], font: "sans", bg: "transparent", ink: "#514333", out: 0.41, neon: 0 },
    ...["LOVE", "GOT ME", "IN HERE"].map((word, i): Sign => ({ x: orFront[i]!, y: 4.9, w: 2.13, h: 0.88, lines: [word], font: "tall", bg: "#14181a", ink: "#baf4ff", out: 0.19, neon: 1.1, px: 60 })),
    { x: 17, y: 1.6, w: 1.05, h: 1.44, lines: ["OLE RED"], art: "oleRed", bg: "#141416", ink: "#ff4b3a", out: 0.39, neon: 1.2 },
  ],
  flank: {
    at: "right", doors: orSideDoors,
    ...join(orUpper(33, 9), orBank(20, orThird, [1.22, 4.75, 8.25, 11.75, 15.25, 18.75]), orShop, {
      windows: row(20, 33, 4, 5.02, 1.51, 2.55, { cols: 1, panes: "sash", frame: "commonsRed" }),
      ops: [box(0.88, 3.02, 1.76, 0.26, 1.12, "ink"), cornice(4.23, "brown", 0.27, 0.38, 0, 20, 33)],
    }),
    signs: [
      { x: 0.9, y: 3.7, w: 2, h: 5.4, lines: ["OLE RED"], art: "oleRed", blade: 0.5, body: [0.04, 0.96, 0.01, 0.99], bg: "#141416", ink: "#ff4b3a", neon: 1.3 },
      { x: 10, y: 7.23, w: 6.2, h: 0.58, lines: ["OLE RED"], font: "sans", bg: "#191519", ink: "#ff4638", out: 0.4, neon: 1.1, px: 42 },
      { x: 26.5, y: 5.35, w: 2, h: 0.91, blade: 0.18, lines: ["THE", "LOOKOUT"], sizes: [0.52, 1], font: "tall", bg: "#10131c", ink: "#fffcf0", tube: "#e83633", neon: 1.1 },
    ],
  },
};

// Raising Cane's, after a photo of April 2026 and Google Earth: orange brick, a narrow, a wide and a narrow window twice on every floor with white
// courses between them, two rows of glass under a cream beam, and the corner cut away behind a black column, with the door on the 3rd Avenue side.
const cnGroup = [4.0, 11.75], cnUp = (y: number, h: number, arch: number): Win[] => cnGroup.flatMap((c) => ([[-2.25, 0.85, 0.35], [0, 1.75, 0], [2.25, 0.85, 0.35]] as const).map(([d, w, less]): Win => ({ x: +(c + d).toFixed(2), y, w, h: h - less, cols: w > 1 ? 2 : 1, panes: "sash", frame: "iron", trim: 0.1, ...(arch ? { arch: +(w * arch).toFixed(2), round: true as const } : {}) })));
const cnLow = cnUp(5.5, 3.0, 0.5), cnMid = cnUp(9.75, 2.6, 0), cnTop = cnUp(13.7, 2.4, 0);
const cnGlass = (xs: readonly number[], w: number): Win[] => xs.flatMap((x): Win[] => [{ x, y: 0.5, w, h: 2.3, cols: 1, panes: "pane", frame: "iron", trim: 0.07 }, { x, y: 3.0, w, h: 0.86, cols: 1, panes: "pane", frame: "iron", trim: 0.07 }]);
const cnFront = (a: number, b: number): Op[] => [box((a + b) / 2, 0, b - a, 0.48, 0.14, "ink"), box((a + b) / 2, 2.8, b - a, 0.2, 0.16, "ink"), box((a + b) / 2, 3.88, b - a, 0.14, 0.16, "ink")];
const cnDoors = [{ x: 13.3, w: 1.5, h: 2.5, name: "Raising Cane's" }], cnSide = [1.7, 9.6, 13.3];
const cnBadge = (x: number, y: number, w: number, h: number): Sign => ({
  x, y, w, h, lines: ["Raising Cane's"], art: "canesBadge", shape: "letters", bg: "transparent", ink: "#fff", out: 0.15, neon: 1, px: 64,
});
// Stars and notes keep the red window lighting without the opening-week countdown.
const cnLight = (x: number, y: number, symbol: string): Sign => ({
  x, y, w: 0.62, h: 1.76, lines: [symbol, symbol], font: "sans", bg: "#870f21", ink: "#fff1e4", tube: "#ff1235", out: 0.08, neon: 1, px: 36,
});
const canes: Lot = {
  id: "way/464661046", name: "Raising Cane's", side: "N", u: [131.5, 147.2], front: -15.6, depth: 15.7, height: 17.8, wall: "orange", brickFinish: "brick_house_orange", notch: { x: [0, 1.9], back: 3.8, h: 4.05 },
  windows: [...cnLow, ...cnMid, ...cnTop, ...cnGlass([2.75, 4.25, 5.75, 7.0], 1.2), ...cnGlass([9.2, 10.7, 12.0], 1.2).filter((w) => w.x !== 12), ...cnGlass([14.75], 0.9), { x: 13.3, y: 3.0, w: 1.4, h: 0.86, cols: 1, panes: "pane", frame: "iron", trim: 0.07 }],
  ops: [...cnFront(1.9, 7.45), ...cnFront(8.3, 15.3), box(3.75, 4.02, 7.6, 0.82, 0.3, "trimCream"), box(3.75, 4.8, 7.7, 0.12, 0.42, "trimWhite"), box(11.8, 4.02, 7.0, 0.82, 0.3, "trimCream"), box(11.8, 4.8, 7.1, 0.12, 0.42, "trimWhite"),
    box(7.87, 0, 0.8, 5.0, 0.24, "orange"), ...[0.3, 7.87, 15.4].map((x) => box(x, 5.0, 0.6, 11.9, 0.14, "orange")), box(15.45, 0, 0.5, 5.0, 0.2, "orange"),
    // white courses at the feet and the shoulders of the windows, white panels over the third floor
    ...[5.3, 9.55, 13.5].map((y) => box(7.85, y, 15.7, 0.2, 0.18, "trimWhite")), ...cnGroup.flatMap((c) => [-3.05, -1.35, 1.35, 3.05].flatMap((d) => [box(c + d, 7.35, Math.abs(d) > 2 ? 0.75 : 0.9, 0.2, 0.13, "trimWhite"), box(c + d, 11.7, Math.abs(d) > 2 ? 0.75 : 0.9, 0.2, 0.13, "trimWhite")])), ...hoods(cnLow, "orange", 0.24, 0.12), ...cnGroup.map((c) => box(c, 12.6, 1.9, 0.62, 0.12, "trimWhite")), ...[...cnMid, ...cnTop].flatMap(w => [
      box(w.x, w.y+w.h, w.w+0.22, 0.22, 0.16, "trimCream"),
      box(w.x, w.y+w.h+0.22, w.w*0.48, 0.1, 0.17, "trimCream"),
    ]),
    { k: "tank", x: 0.28, y: 0, back: 0.02, r: 0.15, h: 4.02, tone: "ink" }, { k: "tank", x: 0.28, y: 0, back: -0.04, r: 0.21, h: 0.35, tone: "ink" }, { k: "tank", x: 0.28, y: 3.7, back: -0.04, r: 0.21, h: 0.3, tone: "ink" },
    cornice(16.9, "brown", 0.62, 0.42, 20), cornice(17.52, "ink", 0.28, 0.48), { k: "unit", x: 9, y: 17.8, back: 5, w: 8, h: 2.2, d: 7, tone: "gray" }, plant(9, 20, 6, 4, 1.2, 3)],
  doors: cnDoors,
  signs: [
    ...cnGroup.flatMap(c => [
      cnBadge(c+0.25, 3.04, 1.39, 0.77),
      cnBadge(c, 10.4, 1.48, 1.12),
      ...[-2.25, 2.25].flatMap(dx => [cnLight(c+dx, 9.9, "★"), cnLight(c+dx, 13.84, "♫")]),
      cnLight(c-0.4, 13.84, "★"), cnLight(c+0.4, 13.84, "♫"),
    ]),
    { ...cnBadge(7.87, 4.05, 1.68, 1.11), blade: 0.34, body: [0.14, 0.86, 0.18, 0.82] },
    { x: 5.75, y: 3.06, w: 1.13, h: 0.74, lines: ["Chicken", "Fingers"], font: "script", shape: "letters", bg: "transparent", ink: "#ffe14a", tube: "#ffe14a", out: 0.09, neon: 1.3 },
    { x: 9.2, y: 3.06, w: 1.12, h: 0.74, lines: ["ONE", "LOVE"], font: "slab", bg: "#1a0f0b", ink: "#ffb238", tube: "#ff9a2e", bulbs: true, out: 0.09, neon: 1.3 },
  ],
  flank: { at: "left", windows: [{ x: 14.5, y: 0.36, w: 1.16, h: 3.18, arch: 0.52, round: true, cols: 1, panes: "pane", frame: "iron" }, ...[5.6, 9.75, 13.7].flatMap((y) => cnSide.filter((x) => y > 6 || x !== 1.7).map((x): Win => ({ x, y, w: 0.95, h: 2.3, arch: 0.35, round: true, cols: 1, panes: "sash", frame: "iron", trim: 0.1 }))), ...cnGlass([4.85, 6.35, 7.85, 9.35], 1.3)],
    ops: [...cnFront(3.8, 10.2), box(5.15, 4.02, 10.3, 0.82, 0.3, "trimCream"), box(5.15, 4.8, 10.4, 0.12, 0.42, "trimWhite"), ...[5.6, 9.75, 13.7].flatMap((y) => cnSide.filter((x) => y > 6 || x !== 1.7).map((x) => box(x, y - 0.2, 1.25, 0.2, 0.2, "trimWhite"))), box(0.5, 6.2, 0.14, 0.14, 1.9, "ink"), box(0.5, 9.4, 0.14, 0.14, 1.9, "ink")],
    signs: [
      { x: 6.56, y: 5.1, w: 3.7, h: 1.52, lines: ["ONE LOVE", "NASHVILLE"], font: "slab", bg: "#a31619", ink: "#fff2db", out: 0.21, neon: 0.48 },
      { x: 6.56, y: 6.62, w: 1.56, h: 1.97, lines: ["MIC"], art: "canesMic", shape: "letters", bg: "transparent", ink: "#fff", out: 0.23, neon: 1 },
      { x: 0.5, y: 5.04, w: 1.3, h: 4.9, lines: ["RAISING CANE'S", "CHICKEN FINGERS"], art: "canesBlade", shape: "letters", blade: 0.5, body: [0.35, 0.88, 0.08, 0.9], bg: "transparent", ink: "#fff", neon: 1 },
      { ...cnBadge(0.5, 3.54, 2.27, 1.49), blade: 0.35, body: [0.12, 0.88, 0.21, 0.8] },
      cnBadge(7.12, 3, 2.12, 0.86),
      ...[1.7, 9.6].flatMap(x => [cnLight(x, 9.89, "♫"), cnLight(x, 13.84, "★")]),
      { x: 4.85, y: 3.06, w: 1.25, h: 0.74, lines: ["WINNER WINNER", "CHICKEN DINNER!"], font: "slab", inks: ["#ff4f8a", "#4a6dff"], bg: "#120d12", ink: "#ff4f8a", tube: "#ff4f8a", out: 0.09, neon: 1.3 },
    ] },
  extra: { doors: [{ u: 133.4, at: -17.7, face: "W", x: 0, w: 1.3, h: 2.5, name: "Raising Cane's" }], windows: [{ u: 133.4, at: -16.35, face: "W", x: 0, y: 0.5, w: 0.9, h: 2.3, cols: 1, panes: "pane", frame: "iron", trim: 0.07 }, { u: 133.4, at: -18.85, face: "W", x: 0, y: 0.5, w: 0.7, h: 2.3, cols: 1, panes: "pane", frame: "iron", trim: 0.07 }, { u: 133.4, at: -17.7, face: "W", x: 0, y: 3.0, w: 1.7, h: 0.8, cols: 2, panes: "pane", frame: "iron", trim: 0.07 }] },
};

// 210 Broadway. Keep the door at the Cane's end and the paired cream panels below the glass.
const rrWin: Win[] = [4.42, 7.55].flatMap((y): Win[] => [
  { x: 1.49, y, w: 1.03, h: 2.21, cols: 1, panes: "colonial", frame: "white" },
  { x: 5.33, y, w: 2.95, h: 2.21, cols: 3, panes: "colonial", frame: "white" },
]);
const rrBays = [3.46, 5.99];
const redneckWest: Lot = {
  id: "way/464661037", name: "Redneck Riviera (210)", side: "N", u: [147.2, 154.9], front: -15.6, depth: 15.7, height: 11, wall: "brown", brickFinish: "brick_rect",
  blocks: [{ x: [0, 7.7], back: [3.8, 15.7], y0: 11, top: 13.8, wall: "dark", roof: "shed" }],
  notch: { x: [0.45, 2.05], back: 0.56, h: 2.57 },
  doors: [{ x: 1.25, w: 1.44, h: 2.46, back: 0.56, name: "Redneck Riviera" }],
  windows: [
    ...rrWin,
    ...rrBays.map((x): Win => ({ x, y: 0.72, w: 2.16, h: 1.85, cols: 2, panes: "pane", frame: "door" })),
    ...[1.25, ...rrBays].map((x): Win => ({ x, y: 2.72, w: x === 1.25 ? 1.55 : 2.16, h: 0.44, cols: 2, panes: "pane", frame: "iron" })),
  ],
  ops: [
    ...sills(rrWin, "trimCream"), ...hoods(rrWin, "brown", 0.13, 0.12),
    ...rrBays.flatMap(x => [box(x, 0, 2.44, 0.71, 0.17, "slate"), box(x, 0.14, 2.11, 0.44, 0.2, "trimCream"), box(x, 0.27, 1.53, 0.17, 0.23, "slate")]),
    ...[0.28, 2.21, 4.72, 7.23].flatMap(x => [box(x, 0, 0.29, 3.25, 0.21, "slate"), box(x, 0.12, 0.05, 3.08, 0.23, "trimCream")]),
    box(3.82, 2.57, 7.25, 0.15, 0.19, "slate"), cornice(3.2, "slate", 0.23, 0.33),
    cornice(10.52, "brown", 0.27, 0.22, 20), cornice(10.79, "ink", 0.21, 0.3),
  ],
  signs: [
    { x: 3.18, y: 4.55, w: 1.9, h: 3.8, lines: ["John Rich’s", "REDNECK", "BAR & BBQ", "RIVIERA"], art: "rivieraFlag", blade: 0.38, shape: "letters", body: [0.2,0.8,0.13,0.56], bg: "transparent", ink: "#fff", neon: 1.1 },
    { x: 4.1, y: 3.49, w: 5.86, h: 0.67, lines: ["★  HOME OF THE HEROES  ★"], font: "slab", bg: "#f3e8d0", ink: "#ac2327", out: 0.21 },
  ],
};
// 208 Broadway. The photograph taken from Chief’s shows red jambs and cream inset panels.
const rr2Win = [1.75, 3.9, 6.05].map((x): Win => ({ x, y: 4.35, w: 1.02, h: 1.96, cols: 1, panes: "colonial", frame: "white" }));
const rr2Bays = [1.69, 6.11];
const redneckEast: Lot = {
  id: "way/464661052", name: "Redneck Riviera", side: "N", u: [154.9, 162.7], front: -15.5, depth: 15.7, frontDepth: 11, height: 7.1, wall: "brown", brickFinish: "brick_rect",
  blocks: [{ x: [0, 7.8], back: [11, 15.7], top: 10.2, wall: "dark" }],
  windows: [...rr2Win,
    ...rr2Bays.map((x): Win => ({ x, y: 0.71, w: 2.18, h: 1.93, cols: 2, panes: "pane", frame: "door" })),
    ...[...rr2Bays, 3.9].map((x): Win => ({ x, y: 2.78, w: x === 3.9 ? 1.52 : 2.18, h: 0.42, cols: 1, panes: "pane", frame: "door" })),
  ],
  ops: [
    ...sills(rr2Win, "trimWhite", 0.1, 0.12),
    ...rr2Bays.flatMap(x => [box(x, 0, 2.35, 0.7, 0.16, "maroon"), box(x, 0.14, 2.09, 0.42, 0.2, "trimCream"), box(x, 0.27, 1.63, 0.16, 0.23, "maroon")]),
    ...[0.45, 2.97, 4.83, 7.35].flatMap(x => [box(x, 0, 0.27, 3.23, 0.2, "maroon"), box(x, 0.18, 0.06, 2.98, 0.22, "slate")]),
    box(3.9, 2.64, 7, 0.14, 0.2, "maroon"), cornice(3.21, "ink", 0.18, 0.31),
    { k: "deck", x0: 0.1, x1: 7.7, from: 0.1, to: 11, y: 7.1, tone: "turf", turf: true },
  ],
  doors: [{ x: 3.9, w: 1.52, h: 2.54, name: "Redneck Riviera" }],
  signs: [{ x: 5, y: 3.49, w: 1.9, h: 3.05, blade: 0.38, body: [0.16,0.84,0.15,0.86], art: "rivieraStar", shape: "letters",
    lines: ["John Rich’s", "REDNECK", "RIVIERA", "EAT • DRINK • PARTY"], bg: "transparent", ink: "#fff", neon: 1.1 }],
  flank: { at: "right", windows: [{ ...rr2Win[0]!, x: 5.65 }],
    ops: [box(5.65, 4.24, 1.26, 0.11, 0.14, "trimWhite")],
    signs: [{ x: 2.5, y: 2.36, w: 3.82, h: 2.44, out: 0.04, art: "rivieraMural", lines: ["WORK HARD", "PLAY HARD", "REDNECK RIVIERA"], bg: "#efece1", ink: "#204577", neon: 0, px: 48 }],
  },
};

// Chief's: three triplets and a narrow end bay. Two floors of colored glass above the marquee.
const chG = (y: number, h: number, arch = 0): Win[] =>
  [2.1,4.36,6.62,10.1,12.36,14.62,18.1,20.36,22.62,25].map(x => ({
    x, y, w: x === 25 ? 0.93 : 1.34, h, cols: 1, panes: "sash", frame: "iron", ...(arch ? { arch, round: true } : {}),
  }));
const chGlass = [...chG(8.5, 2.5, 0.22), ...chG(12.4, 2.5)];
const chDoors = [{ x: 9.2, w: 2.0, h: 2.6, name: "Chief's on Broadway" }, { x: 3.4, w: 1.5, h: 2.5, name: "Chief's on Broadway" }];
const chiefs: Lot = {
  id: "way/465276079", name: "Chief's on Broadway", side: "N", u: [166.9, 193], front: -16.4, depth: 13.4, height: 20.3, wall: "red",
  blocks: [{ x: [0, 23.6], back: [6.2, 13.4], y0: 20.3, top: 24.4, wall: "red" }],
  extra: { windows: row(7.2, 22.9, 4, 20.6, 3.45, 2.42, { cols: 3, panes: "pane", frame: "iron" })
    .map(w => ({ ...w, u: 166.9 + w.x, at: -22.6, face: "S" as const })) },
  ...join(shopfront(26.1, 3.77, "ink", 1, chDoors, { x0: 0.75, x1: 8.05, base: 0.47, beam: 0.24 }),
    shopfront(26.1, 3.77, "ink", 1, chDoors, { x0: 8.06, x1: 15.85, base: 0.47, beam: 0.24 }),
    shopfront(26.1, 3.77, "ink", 1, [], { x0: 16.85, x1: 25.25, base: 0.47, beam: 0.24 }), {
    windows: [...chG(4.9, 2.2), ...chGlass, ...chG(16.3, 2.4)],
    ops: [
      ...[0.45,8.36,16.36,23.86,25.86].flatMap(x => [
        box(x,3.87,0.48,16,0.22,"red"), box(x,18.9,0.78,1.78,0.38,"red"),
        ...[7.44,8.15,11.24,15.28,19].map(y => box(x,y,0.62,0.17,0.3,"trimCream")),
      ]),
      ...[7.44,8.15,11.24,15.28,19].map(y => box(13.05,y,26.1,0.16,0.15,"trimCream")),
      ...chGlass.filter(w => w.arch).map(w => box(w.x,11.03,0.29,0.38,0.22,"trimCream")),
      cornice(19.4, "red", 0.59, 0.33, 48), cornice(20, "slate", 0.4, 0.56),
      box(12.3,3.86,19.95,1.31,1.06,"maroon"),
      { k: "deck", x0: 0.47, x1: 25.63, from: 0.61, to: 6.19, y: 20.3, tone: "concrete", rail: "slate", tables: 9 },
      ...[4,7,10,13].map(x => plant(x,24.4,10,2.75,1.26,3.1)),
      ...[7.5,11.35,15.2,19.05,22.9].map((x): Op => ({ k: "unit", x, y: 23.38, back: 6, w: 0.85, d: 0.44, h: 0.23, tone: "ink" })),
    ],
  }),
  doors: chDoors,
  signs: [
    { x: 3.4, y: 2.76, w: 1.26, h: 0.51, lines: ["200"], font: "slab", bg: "transparent", ink: "#eee1bc", out: 0.23, neon: 0.4 },
    { x: 12.3, y: 3.32, w: 20, h: 2.45, lines: ["CHIEF'S"], art: "chiefMarquee", bg: "transparent", ink: "#fff3d8", out: 1.1, neon: 1.12 },
    { x: 25.65, y: 4.45, w: 1.7, h: 7.8, lines: ["CHIEF'S"], art: "chiefBlade", blade: 0.35, body: [0.25,0.75,0.08,0.9], bg: "#151515", ink: "#fff3d8", neon: 1.22 },
    { x: 3.62, y: 21.05, w: 6.16, h: 2.78, lines: ["NASHVILLE"], font: "west", bg: "#638596", ink: "#fff3df", out: -6.1, neon: 0, px: 32 },
    ...chGlass.map((w,i): Sign => ({ x:w.x, y:w.y+0.1, w:w.w-0.16, h:w.h-0.26, lines: [], art: i%2 ? "chiefGlass" : "chiefRose", bg:"transparent", ink:"#eab542", out:0.12, neon:0.66, px:32 })),
  ],
  flank: { at: "right", windows: [4.9, 8.5, 12.4, 16.3].flatMap((y) => row(1, 12.8, 4, y, 1.1, 2.3, { cols: 1, panes: "sash", frame: "iron" })), ops: [box(6.7, 20, 13.4, 0.4, 0.5, "slate")] },
};


// Former Silver Dollar Saloon at Second. The long wall faces Broadway.
const sdUp = [2.8, 6.6, 10.4].flatMap((x) => row(x - 1.26, x + 1.26, 2, 8.25, 0.96, 2.68, { panes: "sash", frame: "iron" }));
const sdArch = row(1.4, 11.6, 3, 4.24, 2.54, 3.05, { arch: 1.27, round: true, cols: 2, panes: "sash", frame: "iron" });
const sdSide = row(1.48, 5.68, 1, 4.24, 3, 3.05, { arch: 1.5, round: true, cols: 3, panes: "sash", frame: "iron" });
function silverBands(end: number, arches: Win[]): Op[] {
  const mid = (1.25 + end) / 2, span = end - 1.25;
  return [
    ...arches.flatMap((w) => [0.08, 0.27, 0.46].map((d): Op => ({
      k: "arch", x: w.x, y: w.y + w.h - w.arch!, w: w.w + d, band: 0.078, out: 0.13, tone: "brown",
    }))),
    box(mid, 4.08, span, 0.15, 0.21, "brown"), cornice(7.99, "brown", 0.23, 0.22, Math.round(span * 5), 1.25, end),
    box(mid, 10.96, span, 1.37, 0.1, "brown"), box(mid, 11.1, span, 0.06, 0.17, "steel"),
    ...Array.from({ length: Math.floor(span / 0.38) }, (_, i) => box(1.47 + i * 0.38, 11.25, 0.18, 0.78, 0.15, "plum")),
    cornice(12.2, "brown", 0.6, 0.38, Math.round(span * 4), 1.25, end),
  ];
}
const silverDollar: Lot = {
  id: "way/465276080", name: "Silver Dollar building", side: "N", u: [214.3, 227.5], front: -16, depth: 6, height: 12.8, wall: "red", brickFinish: "brick_rect",
  windows: [...sdUp, ...sdArch, { x: 2.98, y: 0.42, w: 3.04, h: 2.25, panes: "pane", cols: 2, frame: "iron" },
    ...[5.65, 9.02].map((x): Win => ({ x, y: 7.48, w: 0.43, h: 0.75, frame: "iron" }))],
  ops: [...silverBands(12.08, sdArch), ...silverEscape, awning(3, 2.55, 3.44, "ink", 1.22, 1.02),
    box(3, 0.31, 3.3, 0.13, 0.2, "steel"), { k: "arch", x: 8.36, y: 2.25, w: 1.64, band: 0.14, flat: 2.25, out: 0.12, tone: "brown" },
    box(12.15, 2.48, 1.77, 0.17, 0.15, "brown"), plant(8.5, 12.8, 2.6, 4, 1.4, 2.4)],
  doors: [{ x: 12.15, w: 1.42, h: 2.45, name: "Silver Dollar building" }],
  signs: [{ x: 3.72, y: 3.44, blade: 1.27, w: 0.46, h: 3.62, lines: [..."HARDROCKCAFE"], font: "tall", bg: "#51354a", ink: "#fff4de", neon: 0.35 }],
  flank: { at: "left", windows: [...sdSide, ...row(1.55, 5.6, 3, 8.25, 1, 2.68, { panes: "sash", frame: "iron" }),
    { x: 3.52, y: 0.42, w: 3.52, h: 2.22, cols: 3, panes: "pane", frame: "iron" }],
    ops: [...silverBands(6, sdSide), awning(3.52, 2.54, 3.92, "ink", 1.2, 1.02)] },
};

const hrArch = [...row(1.2, 12.4, 3, 0.9, 2.2, 2.6, { arch: 0.8, round: true, cols: 2, panes: "pane" }), ...row(22.6, 33.8, 3, 0.9, 2.2, 2.6, { arch: 0.8, round: true, cols: 2, panes: "pane" })];
const hrDoors = [{ x: 17.5, w: 2.6, h: 2.6, name: "Hard Rock Cafe" }];
const hardRock: Lot = {
  id: "broadway/hard-rock", name: "Hard Rock Cafe", side: "N", u: [231, 266], front: -38, depth: 7, height: 6.2, wall: "orange",
  blocks: [{ x: [-3.5, 44], back: [7, 44], top: 16.4, wall: "white" }, { x: [5.5, 27], back: [1.6, 6.8], y0: 6.2, top: 9.2, wall: "dark" }],
  windows: hrArch, ops: [...hrArch.map((w): Op => ({ k: "awning", x: w.x, y: 2.1, w: 2.6, h: 1.4, out: 1.1, tone: "ink", barrel: true })), { k: "awning", x: 17.5, y: 2.9, w: 6.4, h: 2.2, out: 3.2, tone: "ink", barrel: true }, box(17.5, 0, 8.4, 6.9, 0.3, "orange"), ...[13.6, 21.4].map((x) => box(x, 0, 0.9, 7.1, 0.5, "orange")), cornice(5.7, "trimWhite", 0.4, 0.3)],
  doors: hrDoors,
  signs: [{ x: 17.5, y: 3.1, w: 3.4, h: 1.7, lines: ["Hard Rock", "CAFE", "NASHVILLE"], fonts: ["script", "slab", "tall"], sizes: [1, 0.55, 0.4], inks: ["#c8281c", "#5a2a12", "#5a2a12"], shape: "oval", bg: "#f2b632", ink: "#c8281c", tube: "#ffb52e", out: 3.32, neon: 1 }, { x: 5.4, y: 3.4, w: 2.4, h: 5.2, lines: ["(a guitar, turning)"], art: "redGuitar", blade: 2.4, spin: 14, body: [0.32, 0.68, 0.04, 0.4], bg: "#c8201c", ink: "#ffe9b0", tube: "#ff3a2e", neon: 1.2 }, { x: 39.5, y: 4.4, w: 5.4, h: 11.0, lines: ["HARD ROCK"], shape: "guitar", font: "slab", bg: "#e8ddc6", ink: "#8d2c1c", out: -6.9, neon: 0.5 }, { x: 1.2, y: 9.4, w: 7.4, h: 6.4, lines: ["BISCUITS", "since the last batch"], bg: "#d8c39d", ink: "#6d4a2c", out: -6.92, neon: 0 }],
};

export const NORTH: readonly Lot[] = [legends, tootsies, secondFiddle, laylas, roberts, jacks, stage, bigTime, lucky, luckyEast, whiskeyRow, margaritaville, bootBarnWest, bootBarnEast, tinRoof, kaneBrown, candy, casaRosa, whiskeyBent, bootCountry, oleRed, canes, redneckWest, redneckEast, chiefs, silverDollar, hardRock];
