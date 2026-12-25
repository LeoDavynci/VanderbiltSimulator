import { awning, box, cornice, hoods, row, shopfront, sills, type Lot, type Op, type Tone, type Win } from "../broadway/kit";
import type { Strip } from "./index";

// Hillsboro Village: 21st Avenue South between Acklen and Children's Way, and the row of small houses on Belcourt Avenue behind it.
// Widths and set backs are the mapped outlines, heights the 2022 lidar roof grid, windows and colors Google Earth's October 2025 scan,
// signs the Maps photos and tenant lists of 2026.
const join = (...parts: { windows?: readonly Win[]; ops?: readonly Op[] }[]): { windows: Win[]; ops: Op[] } => ({ windows: parts.flatMap((p) => [...(p.windows ?? [])]), ops: parts.flatMap((p) => [...(p.ops ?? [])]) });
const plant = (x: number, y: number, back: number, w = 1.8, h = 1.1, d = 1.4): Op => ({ k: "unit", x, y, back, w, h, d, tone: "roofTin" });
/** A beam, post or rail standing free with its face `out` meters off the wall. Unlike a box it is not cut round the doors and windows behind it. */
const bar = (x: number, y: number, w: number, h: number, out: number, tone: Tone, d = 0.18): Op => ({ k: "unit", x, y, back: d / 2 - out, w, h, d, tone });
const posts = (xs: readonly number[], y: number, h: number, out: number, tone: Tone, w = 0.2): Op[] => xs.map((x) => bar(x, y, w, h, out, tone, w));

/** The roof of a house with its ridge along the street, eaves at height `eave` over the walls at `from` and `to`, and its two gable ends filled in. */
function houseRoof(x0: number, x1: number, eave: number, from: number, to: number, rise: number, roof: Tone, wall: Tone, over = 0.45): Op[] {
  const half = (to - from) / 2, drop = (rise / half) * over, n = Math.ceil(rise / 0.32), step = rise / n;
  const ends = Array.from({ length: n - 1 }, (_, i) => ({ k: "unit" as const, x: (x0 + x1) / 2, y: eave + i * step - 0.03, back: (from + to) / 2, w: x1 - x0 - 0.1, h: step + 0.03, d: 2 * half * (1 - ((i + 1) * step + 0.08) / rise), tone: wall }));
  return [{ k: "ridge", x0: x0 - 0.35, x1: x1 + 0.35, y: eave - drop, from: from - over, to: to + over, h: rise + drop, tone: roof }, ...ends.filter((e) => e.d > 0.2)];
}
/** A gable that faces the street: a triangle of wall with two roof slopes running back from it. */
function peak(x: number, y: number, w: number, h: number, out: number, depth: number, roof: Tone, wall: Tone, over = 0.3, thick = 0.2): Op[] {
  const half = w / 2 + over, low = y - (h * over) / (w / 2);
  return [{ k: "poly", pts: [[x - w / 2, y], [x + w / 2, y], [x, y + h]], out, thick: depth, tone: wall },
    { k: "poly", pts: [[x - half, low], [x, y + h], [x, y + h + thick], [x - half, low + thick]], out: out + over, thick: depth + over, tone: roof },
    { k: "poly", pts: [[x + half, low], [x + half, low + thick], [x, y + h + thick], [x, y + h]], out: out + over, thick: depth + over, tone: roof }];
}
const parasols = (at: readonly (readonly [number, number])[], tone: Tone, r = 1.25): Op[] => at.map(([x, out]) => ({ k: "umbrella", x, y: 0.05, back: -out, r, tone }));

// ---------------------------------------------------------------------------------------------------------------- Belcourt Avenue, south side

const block2111 = [5.3, 8.05, 10.75, 18.6, 21.4, 24.1, 35.6, 38.4, 41.1, 52.5, 55.3, 58.1].map((x): Win => ({ x, y: 6.1, w: 1.5, h: 2.0, cols: 2, panes: "sash", frame: "iron", trim: 0.08 }));
const white2111 = [27.9, 48.8].flatMap((x): Win[] => [{ x, y: 5.6, w: 1.6, h: 2.5, cols: 2, panes: "grid", frame: "iron", trim: 0.08 }, { x, y: 1.0, w: 1.7, h: 2.7, cols: 2, panes: "grid", frame: "iron", trim: 0.08 }]);
const shop2111: Win[] = [[36.3, 3.0], [40.4, 3.0], [52.9, 3.0], [57.2, 3.0]].map(([x, w]): Win => ({ x: x!, y: 0.9, w: w!, h: 3.4, cols: 2, panes: "pane", frame: "iron", trim: 0.1, bar: 0.72 }));
const dark2111: Win[] = [[4.8, 3.2], [10.2, 3.4], [18.9, 3.0], [24.0, 2.6], [33.3, 0.9], [43.6, 0.9], [46.3, 0.7]].map(([x, w]): Win => ({ x: x!, y: 0.5, w: w!, h: 3.3, cols: w! > 2 ? 2 : 1, panes: "pane", frame: "iron", trim: 0.07 }));
const loft = [[9.4, 1.5], [17.2, 1.5], [24.5, 1.9], [27.2, 1.4], [30.1, 1.4], [32.7, 1.9], [40.3, 1.5], [47.9, 1.5], [52, 1.5]], lofts = [10.75, 13.75].flatMap((y) => [
  ...loft.map(([x, w]): Win => ({ x: x!, y: y + 0.6, w: w!, h: 1.5, cols: 2, panes: "pane", frame: "iron", deep: -16.4, trim: 0.08 })),
  ...[13.4, 20.8, 36.3, 44.1, 57.7].map((x): Win => ({ x, y, w: 2.2, h: 2.2, cols: 2, panes: "pane", frame: "iron", deep: -16.4, trim: 0.08 }))]);
const doors2111 = [{ x: 7.4, w: 1.1, h: 2.5, name: "Vanderbilt Health Belcourt" }, { x: 21.5, w: 1.5, h: 2.5, name: "Blo Blow Dry Bar" }, { x: 32.0, w: 1.2, h: 2.5, name: "2111 Belcourt lobby" }, { x: 45.0, w: 1.4, h: 2.5, name: "AB Hillsboro Village" }];
const belcourt2111: Lot = {
  follow: true, id: "way/683936770", name: "2111 Belcourt", side: "S", u: [-35.4, 25.4], front: 7.9, depth: 40.5, frontDepth: 27, height: 10.1, wall: "brown",
  blocks: [{ x: [7.2, 60.8], back: [16.4, 27], y0: 10.1, top: 16.7, wall: "stone" }, { x: [1.4, 60.8], back: [27, 40.5], top: 16.7, wall: "stone" }, { x: [0, 6.4], back: [20.3, 27], y0: 10.1, top: 19.9, wall: "stone" }],
  outline: [[-35.3, 7.9], [25.4, 7.9], [25.4, 34.9], [24, 34.9], [24, 44.8], [19.5, 44.8], [19.5, 48.4], [-24.2, 48.4], [-24.2, 42.7], [-35.4, 42.7]],
  windows: [...block2111, ...white2111, ...shop2111, ...dark2111, { x: 1.7, y: 5.4, w: 2.4, h: 3.6, cols: 3, panes: "grid", frame: "iron", trim: 0.08 }, { x: 1.6, y: 0.5, w: 2.2, h: 3.5, cols: 2, panes: "pane", frame: "iron", trim: 0.08 }, ...lofts],
  ops: [
    // brick, black and white panels in turn, the ground floor black under the first two brick ones
    box(1.55, 0, 3.1, 10.6, 0.1, "ink"), box(8.3, 0, 10.4, 4.6, 0.1, "ink"), box(15.25, 0, 3.5, 10.3, 0.1, "ink"), box(21.35, 0, 8.7, 4.6, 0.1, "ink"), box(27.95, 0, 4.5, 10.7, 0.22, "trimWhite"), box(32.1, 0, 3.8, 10.5, 0.1, "ink"), box(44.85, 0, 3.9, 10.3, 0.1, "ink"), box(49, 0, 4.4, 10.7, 0.22, "trimWhite"),
    ...[8.3, 21.35, 38.45, 56].flatMap((x, i) => [box(x, 10.0, [10.4, 8.7, 8.9, 9.6][i]!, 0.75, 0.16, "brown"), box(x, 10.7, [10.5, 8.8, 9, 9.7][i]!, 0.14, 0.24, "stone")]),
    ...sills(block2111, "stone"), ...hoods(block2111, "stone", 0.18, 0.12), box(8.3, 4.6, 10.4, 0.24, 0.2, "steel"), box(21.35, 4.6, 8.7, 0.24, 0.2, "steel"), ...[36.3, 40.4, 52.9, 57.2].map((x) => box(x, 4.4, 3.3, 0.22, 0.12, "stone")),
    awning(8.3, 3.5, 9.6, "ink", 1.3, 0.35), awning(21.35, 3.5, 8.0, "ink", 1.3, 0.35), awning(32, 3.1, 3.2, "steel", 1.4, 0.3), awning(45, 3.1, 3.0, "steel", 1.4, 0.3),
    { k: "deck", x0: 10.5, x1: 50, from: 0.9, to: 6.5, y: 10.15, tone: "turf", turf: true, rail: "steel" }, { k: "deck", x0: 0.6, x1: 10.2, from: 0.9, to: 12, y: 10.15, tone: "stone", rail: "steel", tables: 3 }, { k: "deck", x0: 50.4, x1: 60.3, from: 0.9, to: 12, y: 10.15, tone: "stone", rail: "steel", tables: 3, umbrellas: { tone: "trimWhite", n: 2 } },
    ...[13.4, 20.8, 36.3, 44.1, 57.7].flatMap((x) => [bar(x, 13.5, 3.0, 0.16, -15, "ink", 1.4), bar(x, 14.5, 3.0, 0.08, -15, "ink", 0.08), ...[-1.4, -0.7, 0, 0.7, 1.4].map((d) => bar(x + d, 13.6, 0.06, 0.95, -15, "ink", 0.06))]),
    { k: "unit", x: 30, y: 16.7, back: 27, w: 15, h: 3.0, d: 3.4, tone: "steel" }, ...[12, 16, 20, 40.5, 44.5, 48.5].map((x) => plant(x, 16.7, 24, 2.6, 1.2, 1.6)),
  ],
  doors: doors2111,
  signs: [
    { x: 8.3, y: 8.75, w: 5.6, h: 0.7, lines: ["VANDERBILT HEALTH"], bg: "transparent", ink: "#e9e4d8", out: 0.18, neon: 0.5 }, { x: 21.5, y: 3.9, w: 3.2, h: 0.62, lines: ["BLO BLOW DRY BAR"], bg: "#17181b", ink: "#ff7ab0", out: 1.42, neon: 0.7 },
    { x: 45, y: 3.45, w: 2.6, h: 0.6, lines: ["AB", "LIVE MUSIC & EVENTS"], bg: "#17181b", ink: "#f3ead2", out: 1.46, neon: 0.5 }, { x: 32, y: 3.42, w: 1.6, h: 0.5, lines: ["2111"], bg: "#17181b", ink: "#ffffff", out: 1.46, neon: 0.4 },
  ],
  flank: { at: "right", windows: [...[4, 8, 12].map((x): Win => ({ x, y: 6.1, w: 1.5, h: 2.0, cols: 2, panes: "sash", frame: "iron", trim: 0.08 })), ...[11.6, 14.4].flatMap((y) => [20, 25, 31, 36].map((x): Win => ({ x, y, w: 1.5, h: 1.5, cols: 2, panes: "pane", frame: "iron", trim: 0.08 })))], ops: [box(8.2, 10.0, 16.4, 0.75, 0.16, "brown")] },
  note: "Suite 100 Blo and suite 101 AB (the former Anzie Blue) from listings of 2020 to 2026, which door is whose is a guess",
};

// The Salty Burrito: one storey, dark shingles down to a deep porch with a little gable, parasols and a pergola on a walled patio in front.
const saltyDoors = [{ x: 4.4, w: 1.4, h: 2.3, name: "The Salty Burrito" }];
const salty: Lot = {
  id: "way/764679392", name: "The Salty Burrito", side: "S", u: [-49.3, -37.7], front: 18.4, depth: 15.1, height: 3.1, wall: "slate",
  windows: [{ x: 1.7, y: 0.9, w: 1.9, h: 1.4, cols: 2, panes: "sash", frame: "white", trim: 0.12 }, { x: 7.4, y: 0.9, w: 1.9, h: 1.4, cols: 2, panes: "sash", frame: "white", trim: 0.12 }, { x: 10.1, y: 0.9, w: 1.7, h: 1.4, cols: 2, panes: "sash", frame: "white", trim: 0.12 }],
  ops: [...houseRoof(0, 11.6, 3.05, 0, 14.8, 2.75, "slate", "slate"), awning(5.8, 2.45, 12.2, "slate", 2.1, 0.6), ...peak(4.4, 2.75, 4.8, 1.75, 2.3, 4.5, "slate", "trimWhite"), bar(4.4, 2.5, 4.8, 0.26, 2.34, "trimWhite"), ...posts([0.2, 2.1, 6.7, 11.4], -0.5, 3.05, 2.2, "trimWhite"), bar(4.4, 3.35, 1.0, 0.55, 2.36, "slate", 0.1),
    { k: "deck", x0: 0, x1: 11.6, from: -9.0, to: 0, y: 0.0, tone: "stone" }, bar(1.75, -0.9, 3.5, 1.3, 9.1, "trimWhite", 0.2), bar(8.45, -0.9, 6.3, 1.3, 9.1, "trimWhite", 0.2), ...[0, 11.6].map((x): Op => ({ k: "unit", x, y: -0.9, back: -5.6, w: 0.14, h: 1.35, d: 7, tone: "trimWhite" })),
    ...parasols([[1.7, 7.4], [1.8, 4.6]], "steel"), ...parasols([[6.2, 7.2], [6.4, 4.4]], "trimWhite"), { k: "unit", x: 9.6, y: 2.5, back: -6.3, w: 3.9, h: 0.12, d: 4.2, tone: "wood" }, ...[7.9, 11.3].flatMap((x) => [bar(x, 0, 0.16, 2.5, 8.3, "plank", 0.16), bar(x, 0, 0.16, 2.5, 4.4, "plank", 0.16)]), ...[8, 9, 10, 11].map((x): Op => ({ k: "unit", x, y: 2.62, back: -6.3, w: 0.1, h: 0.14, d: 4.6, tone: "plank" })),
    { k: "deck", x0: 7.8, x1: 11.2, from: -7.9, to: -4.6, y: 0.02, tone: "stone", tables: 2 }, plant(3, 5.0, 11, 1.4, 0.9), { k: "unit", x: 8.6, y: 5.2, back: 9, w: 0.7, h: 1.4, d: 0.7, tone: "brown" }],
  doors: saltyDoors,
  signs: [{ x: 9.5, y: 1.75, w: 3.6, h: 0.72, lines: ["THE SALTY BURRITO"], bg: "#14110f", ink: "#f6f1e4", tube: "#ff4f3d", out: 8.45, neon: 0.8 }, { x: 4.4, y: 2.49, w: 3.2, h: 0.3, lines: ["CALIFORNIAN MEXICAN FOOD"], bg: "#b3271e", ink: "#fff4dc", out: 2.42, neon: 0.2 }, { x: 1.75, y: -0.35, w: 1.9, h: 0.5, lines: ["MORE SALT", "THAN ADVICE"], bg: "#f1ead9", ink: "#7a2a20", out: 9.16, neon: 0 }],
  extra: { windows: [19.8, 24, 28.5].map((at) => ({ u: -37.7, at, face: "E" as const, x: 0, y: 1.0, w: 1.1, h: 1.4, cols: 1, panes: "sash" as const, frame: "white" as const })) },
  note: "House, porch, parasols and pergola are the photo; only the inside was in the Maps photos, so the sign is plain lettering",
};

// Dumpling House: a white cottage with two enclosed porch rooms under flat roofs, one each side of a gabled entry.
const dumplingDoors = [{ x: 7.35, w: 1.5, h: 2.3, name: "Dumpling House" }];
const dumpling: Lot = {
  id: "way/764679393", name: "Dumpling House", side: "S", u: [-65.4, -50.7], front: 12.2, depth: 17.3, height: 3.75, wall: "white",
  blocks: [{ x: [0, 5.2], back: [-3.5, 0], top: 3.65, wall: "white" }, { x: [9.7, 14.7], back: [-3.5, 0], top: 3.65, wall: "white" }],
  outline: [[-65.4, 8.7], [-60.4, 8.7], [-60.4, 12.2], [-55.9, 12.2], [-55.9, 8.7], [-50.7, 8.7], [-50.7, 29.5], [-60.4, 29.6], [-65.4, 26.4]],
  windows: [{ x: 5.8, y: 0.9, w: 0.7, h: 1.4, cols: 1, panes: "sash", frame: "white" }, { x: 8.95, y: 0.9, w: 0.7, h: 1.4, cols: 1, panes: "sash", frame: "white" }],
  ops: [...houseRoof(0.4, 14.3, 3.75, 2, 11.4, 2.5, "slate", "white"), ...[[2.6, 5.5], [12.2, 5.3]].map(([x, w]): Op => ({ k: "unit", x: x!, y: 3.65, back: -1.75, w: w!, h: 0.14, d: 3.9, tone: "steel" })), ...[[2.6, 5.4], [12.2, 5.2]].map(([x, w]) => bar(x!, 3.35, w!, 0.3, 3.6, "trimWhite", 0.12)),
    ...peak(7.35, 3.2, 4.0, 1.35, 1.7, 4.2, "slate", "trimWhite"), bar(7.35, 2.95, 4.0, 0.28, 1.74, "trimWhite"), ...posts([5.55, 6.35, 8.35, 9.15], -0.6, 3.6, 1.7, "trimWhite", 0.18), bar(7.45, -0.6, 1.9, 0.72, 3.0, "concrete", 1.3), bar(7.45, -0.6, 2.4, 0.55, 3.7, "concrete", 0.7),
    { k: "gable", x: 3.4, y: 3.7, w: 6.2, h: 1.6, depth: 6.4, tone: "slate", back: 11 }, { k: "gable", x: 11, y: 3.7, w: 6, h: 1.5, depth: 6.4, tone: "slate", back: 11 }, { k: "unit", x: 1.6, y: 4.6, back: 6.7, w: 0.7, h: 2.4, d: 0.7, tone: "brown" }, plant(8, 4.6, 12.6, 1.4, 0.9)],
  doors: dumplingDoors,
  signs: [{ x: 7.35, y: 3.3, w: 2.2, h: 0.6, lines: ["DUMPLING", "HOUSE"], bg: "transparent", ink: "#a5231d", out: 1.8, neon: 0.5 }, { x: 12.2, y: 2.8, w: 3.8, h: 0.5, lines: ["DUMPLINGS * BOBA"], bg: "#a5231d", ink: "#fff3d6", tube: "#ffb347", out: 3.72, neon: 0.7 }],
  extra: { windows: [{ u: -52.4, at: 8.7, face: "N", x: 0, y: 1.1, w: 2.6, h: 1.55, cols: 2, panes: "pane", frame: "white", trim: 0.12 }, { u: -54.9, at: 8.7, face: "N", x: 0, y: 1.1, w: 1.1, h: 1.55, cols: 1, panes: "pane", frame: "white", trim: 0.12 }, { u: -62.75, at: 8.7, face: "N", x: 0, y: 1.1, w: 3.5, h: 1.45, cols: 5, panes: "sash", frame: "white", trim: 0.12 }, { u: -50.7, at: 10.4, face: "E", x: 0, y: 1.1, w: 1.8, h: 1.5, cols: 2, panes: "pane", frame: "white" }, { u: -65.4, at: 10.4, face: "W", x: 0, y: 1.1, w: 1.8, h: 1.5, cols: 2, panes: "pane", frame: "white" }, ...[17, 20.5].map((at) => ({ u: -50.7, at, face: "E" as const, x: 0, y: 1.0, w: 1.0, h: 1.6, cols: 1, panes: "sash" as const, frame: "white" as const }))] },
  note: "2117. Shape and windows are the photo, the sign's place and lettering a guess",
};

// Sushi & Pho 88: a white house with a brown roof behind a long black timber porch under an orange canvas canopy, steps at the left end.
const sushiDoors = [{ x: 0.9, w: 1.2, h: 2.2, name: "Sushi & Pho 88" }];
const sushi: Lot = {
  id: "way/764679394", name: "Sushi & Pho 88", side: "S", u: [-79.7, -67.3], front: 13.2, depth: 19.7, frontDepth: 13.6, height: 4.2, wall: "white",
  blocks: [{ x: [0.2, 12.4], back: [13.6, 19.7], top: 4.2, wall: "white" }, { x: [12.4, 14.0], back: [2.2, 7.2], top: 3.7, wall: "white" }, { x: [4, 7.2], back: [3.1, 9], y0: 4.2, top: 7.05, wall: "white" }, { x: [0, 12.4], back: [3.7, 9.9], y0: 4.2, top: 6.0, wall: "white" }],
  windows: [{ x: 4.6, y: 0.9, w: 2.2, h: 1.5, cols: 2, panes: "sash", frame: "white" }, { x: 9.6, y: 0.9, w: 2.2, h: 1.5, cols: 2, panes: "sash", frame: "white" }, { x: 5.6, y: 6.0, w: 1.9, h: 0.9, cols: 2, panes: "sash", frame: "white", deep: -3.1 }],
  ops: [...houseRoof(0, 12.4, 4.2, 0, 13.6, 3.85, "wood", "white"), ...peak(5.6, 7.0, 3.4, 1.0, -3.05, 3.6, "wood", "trimWhite", 0.35), ...peak(5.6, 4.2, 5.4, 2.2, -13, 6.6, "wood", "white"), { k: "unit", x: 9.9, y: 6.4, back: 7.6, w: 0.8, h: 2.6, d: 0.8, tone: "brown" },
    awning(6.3, 2.55, 16.2, "orangePaint", 4.7, 1.55), ...[-1.2, 2.3, 5.8, 9.3, 12.8].map((x): Op => ({ k: "unit", x, y: 2.55, back: -2.3, w: 0.1, h: 0.1, d: 4.5, tone: "ink" })), bar(6.3, 2.4, 16, 0.2, 4.5, "ink"),
    { k: "deck", x0: -1.6, x1: 14.2, from: -4.3, to: 0, y: 0.05, tone: "plank" }, ...posts([-1.6, 1.4, 3.8, 6.2, 8.6, 11, 14.1], -0.7, 3.2, 4.5, "ink"), bar(7.8, -0.7, 12.7, 1.65, 4.42, "ink", 0.22), bar(7.8, 0.95, 12.7, 0.5, 4.36, "orangePaint", 0.06), bar(7.8, 1.45, 12.7, 0.1, 4.5, "ink"), ...[2.6, 5, 7.4, 9.8, 12.4].map((x) => bar(x, 1.5, 0.1, 0.95, 4.46, "ink", 0.1)), bar(8.1, 0.1, 12, 0.2, 4.75, "ink", 0.35),
    ...[0, 1, 2, 3, 4].map((i): Op => ({ k: "unit", x: -1.62, y: 0.1 + i * 0.32, back: -2.2, w: 0.08, h: 0.2, d: 4.2, tone: "ink" })), bar(-0.1, -0.7, 2.6, 0.62, 4.85, "ink", 0.45), ...[-1.35, 1.2].flatMap((x): Op[] => [{ k: "unit", x, y: 0.9, back: -4.65, w: 0.06, h: 0.06, d: 0.5, tone: "steel" }, bar(x, -0.5, 0.06, 1.4, 4.9, "steel", 0.06)]),
    ...[2.4, 11.2].map((x): Op => ({ k: "tank", x, y: 1.95, back: -4.62, r: 0.13, h: 0.55, tone: "yellow" }))],
  doors: sushiDoors,
  signs: [{ x: 2.7, y: 0.35, w: 1.7, h: 2.0, lines: ["Sushi", "& Pho", "88"], bg: "#f6f3ea", ink: "#1c1a18", out: 4.6, neon: 0.2 }, { x: -1.6, y: 0.6, w: 0.34, h: 1.7, lines: ["2119"], stacked: true, bg: "#15161a", ink: "#ff7a3c", out: 4.62, neon: 0.3 }, { x: 4.6, y: 1.95, w: 1.2, h: 0.46, lines: ["OPEN"], shape: "oval", bg: "#1a1012", ink: "#ff5a4a", tube: "#ff3b30", out: 4.58, neon: 1.2 }, { x: 10.2, y: 0.05, w: 3.0, h: 0.62, lines: ["PHO * BENTO * ROLLS"], bg: "#f0e6c6", ink: "#2b231c", out: 4.82, neon: 0 }],
  extra: { windows: [17.6, 21.8].flatMap((at) => [4.6, 1.2].map((y) => ({ u: -67.3, at, face: "E" as const, x: 0, y, w: 0.9, h: 1.3, cols: 1, panes: "sash" as const, frame: "white" as const }))) },
};

// Meet Noodles: a white two storey box with a dark red front, a covered timber porch with a tin roof, red doors, and red tin canopies at both sides.
const meetDoors = [{ x: 4.5, w: 1.8, h: 2.25, name: "Meet Noodles" }];
const meetUp = [1.9, 4.75, 7.9].map((x): Win => ({ x, y: 5.15, w: 1.5, h: 0.75, cols: 2, panes: "pane", frame: "iron", trim: 0.08 }));
const meet: Lot = {
  id: "way/764679395", name: "Meet Noodles", side: "S", u: [-93.7, -83.8], front: 19, depth: 19.2, height: 7.6, wall: "white",
  windows: [...meetUp, { x: 8.0, y: 1.05, w: 2.2, h: 1.2, cols: 2, panes: "pane", frame: "iron", trim: 0.1 }, { x: 3.05, y: 0.35, w: 0.5, h: 1.8, cols: 1, panes: "grid", frame: "commonsRed", trim: 0.06 }],
  ops: [box(4.95, 3.1, 9.9, 4.9, 0.12, "maroon"), box(4.95, 0, 9.9, 3.1, 0.08, "ink"), ...Array.from({ length: 16 }, (_, i) => box(0.3 + i * 0.62, 0, 0.07, 2.4, 0.12, "slate")), box(4.95, 7.95, 10.1, 0.16, 0.24, "ink"), ...[3.35, 6.3, 9.3, 0.5].map((x) => box(x, 5.05, 0.85, 1.0, 0.16, "redPaint")), box(4.95, 4.85, 9.9, 0.1, 0.2, "ink"),
    // the porch: tin on orange timbers, black posts, low rails of olive boards
    awning(4.95, 2.75, 10.8, "maroon", 5.6, 0.75), ...[0.4, 2.7, 5, 7.3, 9.5].map((x): Op => ({ k: "unit", x, y: 2.72, back: -2.75, w: 0.16, h: 0.2, d: 5.4, tone: "copperRed" })), bar(4.95, 2.55, 10.6, 0.26, 5.5, "ink", 0.2), ...posts([0.1, 3.0, 6.2, 9.8], -0.8, 3.4, 5.5, "ink", 0.22), { k: "deck", x0: 0, x1: 9.9, from: -5.5, to: 0, y: 0.04, tone: "plank" },
    bar(1.55, -0.8, 2.8, 1.7, 5.45, "plank", 0.12), bar(8, -0.8, 3.5, 1.7, 5.45, "plank", 0.12), bar(4.6, -0.8, 3.2, 0.66, 5.9, "concrete", 0.6), ...posts([6.6], 0, 2.75, 0.5, "ink", 0.24), { k: "deck", x0: 0.3, x1: 2.6, from: -4.6, to: -1.8, y: 0.06, tone: "plank", tables: 1 }, { k: "deck", x0: 6.6, x1: 9.6, from: -4.6, to: -1.8, y: 0.06, tone: "plank", tables: 2 },
    awning(-1.0, 2.6, 2.0, "awningRed", 2.4, 1.1), ...posts([-1.9], -0.6, 3.2, 2.3, "ink", 0.12), box(3.5, 0, 0.1, 2.3, 0.14, "awningRed"), box(5.52, 0, 0.1, 2.3, 0.14, "awningRed"), plant(3, 7.6, 9), plant(6.4, 7.6, 14, 2.2)],
  doors: meetDoors,
  signs: [
    { x: 4.5, y: 2.42, w: 4.4, h: 0.64, lines: ["MEET NOODLES"], bg: "#1a1918", ink: "#ff6a3c", tube: "#fff4e0", out: 0.2, neon: 1.1 }, { x: 4.95, y: 3.75, w: 6.0, h: 0.95, lines: ["MEET NOODLES"], bg: "#2a1414", ink: "#ff6a3c", tube: "#ff8a5c", out: 0.2, neon: 1 },
    { x: 1.4, y: 1.55, w: 1.1, h: 0.62, lines: ["OPEN"], shape: "oval", bg: "#2a1030", ink: "#ff7ad0", tube: "#7a5cff", out: 0.2, neon: 1.3 }, { x: 4.8, y: 6.35, w: 3.6, h: 1.05, lines: ["CHONGQING NOODLES", "PICKLED FISH IS THE ANSWER"], bg: "#e9b9c4", ink: "#7d1f33", out: 0.2, neon: 0.2 }, { x: 8, y: 0.1, w: 2.4, h: 0.6, lines: ["BLOWING ON IT", "IS ALLOWED"], bg: "#5d5538", ink: "#f0e6c8", out: 5.52, neon: 0 },
  ],
  flank: { at: "right", windows: [...[4, 9, 14].map((x): Win => ({ x, y: 4.9, w: 1.1, h: 1.2, cols: 1, panes: "sash", frame: "iron" })), { x: 10, y: 1.1, w: 1.2, h: 1.2, cols: 1, panes: "sash", frame: "iron" }], ops: [awning(2.6, 2.6, 5.2, "awningRed", 2.6, 1.3), ...posts([0.2, 5], -0.4, 3.0, 2.5, "ink", 0.12)] },
  extra: { windows: [22, 26.5, 31, 35].map((at) => ({ u: -83.8, at, face: "E" as const, x: 0, y: 4.9, w: 1.1, h: 0.9, cols: 1, panes: "sash" as const, frame: "iron" as const })) },
  note: "2121 Belcourt, suite 100. The letters over the door are red sticks on a black board in the photo; the wide board and the banner upstairs are there too, their words are a guess",
};

// Slice of Italy: a white cottage with slate shingles and a gabled porch on the left.
const sliceDoors = [{ x: 3.4, w: 1.3, h: 2.25, name: "Slice of Italy" }];
const slice: Lot = {
  id: "way/764679396", name: "Slice of Italy", side: "S", u: [-110.4, -98.8], front: 15.3, depth: 14.6, height: 4.1, wall: "white", blocks: [{ x: [0, 11.6], back: [6, 8.6], y0: 4.1, top: 6.15, wall: "white" }],
  windows: [{ x: 1.4, y: 0.9, w: 1.3, h: 1.5, cols: 1, panes: "sash", frame: "white" }, { x: 5.5, y: 0.9, w: 1.4, h: 1.5, cols: 1, panes: "sash", frame: "white" }, { x: 9.3, y: 0.9, w: 2.6, h: 1.6, cols: 3, panes: "sash", frame: "white" }],
  ops: [...houseRoof(0, 11.6, 4.1, 0, 14.4, 3.15, "slate", "white"), ...peak(3.4, 3.05, 6.6, 2.4, 2.5, 6.5, "steel", "trimWhite"), bar(3.4, 2.75, 6.7, 0.3, 2.52, "trimWhite"), ...posts([0.3, 2.3, 4.5, 6.5], -0.6, 3.4, 2.5, "trimWhite"), awning(9.2, 2.5, 5.0, "steel", 2.3, 0.7), ...posts([9.2, 11.4], -0.6, 3.2, 2.2, "trimWhite"),
    { k: "deck", x0: 0.1, x1: 11.5, from: -2.5, to: 0, y: 0.05, tone: "concrete" }, bar(1.3, -0.6, 2.0, 1.45, 2.46, "trimWhite", 0.08), bar(5.5, -0.6, 2.0, 1.45, 2.46, "trimWhite", 0.08), bar(9, -0.6, 4.8, 1.45, 2.2, "trimWhite", 0.08), { k: "unit", x: 9.4, y: 5.5, back: 3.6, w: 0.9, h: 0.3, d: 0.8, tone: "glass" }, ...parasols([[8.6, 4.4], [1.2, 4.6]], "awningRed", 1.15)],
  doors: sliceDoors,
  signs: [{ x: 3.4, y: 3.2, w: 2.9, h: 0.95, lines: ["SLICE OF", "ITALY"], bg: "#f7f2e4", ink: "#a4221c", tube: "#4fae5a", out: 2.6, neon: 0.7 }, { x: 9.2, y: 0.05, w: 3.2, h: 0.55, lines: ["PIZZA * PASTA * LATE ON WEEKENDS"], bg: "#1f5c34", ink: "#fff6e2", out: 2.28, neon: 0.2 }],
  flank: { at: "left", windows: [{ x: 7.2, y: 4.6, w: 1.1, h: 1.3, cols: 1, panes: "sash", frame: "white" }, { x: 4, y: 1, w: 1.1, h: 1.5, cols: 1, panes: "sash", frame: "white" }, { x: 10, y: 1, w: 1.1, h: 1.5, cols: 1, panes: "sash", frame: "white" }] },
  note: "The front is under a tree in every photo: roof, gable and porch are measured, windows and sign boards are guesses",
};

/** The two big shingled houses past the driveway: a full width porch under the roof, a gabled dormer, a chimney on the right. */
const bungalow = (W: number, o: { eave: number; rise: number; depth: number; porch: number; wall: Tone; trim: Tone; dormer: number; dw: number; dy: number; dh: number; back: number }): Op[] => [
  ...houseRoof(0, W, o.eave, -o.porch, o.depth, o.rise, "slate", o.wall, 0.4), ...peak(o.dormer, o.dy + 1.45, o.dw + 0.4, o.dh, -o.back + 0.15, 5, "slate", o.trim, 0.45),
  { k: "unit", x: W * 0.87, y: o.eave + 1, back: o.depth * 0.32, w: 0.75, h: o.rise + 0.6, d: 0.75, tone: "red" }, { k: "deck", x0: 0.1, x1: W - 0.1, from: -o.porch, to: 0, y: 0.05, tone: "concrete" }, bar(W / 2, o.eave - 0.75, W, 0.35, o.porch, o.trim, 0.25),
];
const oakDoors = [{ x: 5.6, w: 1.2, h: 2.3, name: "2125 Belcourt" }];
const house2125: Lot = {
  id: "way/1027124119", name: "2125 Belcourt", side: "S", u: [-125, -114.3], front: 16.6, depth: 15.2, height: 3.75, wall: "slate",
  blocks: [{ x: [0, 10.7], back: [9.8, 15.2], top: 7.5, wall: "slate" }, { x: [3.6, 7.2], back: [1.5, 9], y0: 3.75, top: 7.05, wall: "slate" }],
  windows: [{ x: 2.3, y: 0.9, w: 2.2, h: 1.6, cols: 2, panes: "sash", frame: "white" }, { x: 8.7, y: 0.9, w: 2.2, h: 1.6, cols: 2, panes: "sash", frame: "white" }, { x: 5.4, y: 5.95, w: 3.0, h: 0.85, cols: 4, panes: "sash", frame: "white", deep: -1.5, trim: 0.1 }],
  ops: [...bungalow(10.7, { eave: 3.75, rise: 4.75, depth: 16.6, porch: 2.5, wall: "slate", trim: "trimWhite", dormer: 5.4, dw: 3.6, dy: 5.6, dh: 1.35, back: 1.5 }), ...[0.4, 3.5, 7.2, 10.3].flatMap((x) => [bar(x, -0.6, 0.65, 1.7, 2.5, "red", 0.65), bar(x, 1.1, 0.34, 2.1, 2.36, "trimWhite", 0.34)]), bar(1.95, -0.6, 2.5, 1.35, 2.4, "slate", 0.14), bar(8.75, -0.6, 2.5, 1.35, 2.4, "slate", 0.14), bar(5.35, -0.7, 2.6, 0.62, 3.4, "copperRed", 0.9), { k: "unit", x: 11.4, y: -0.5, back: 6, w: 1.0, h: 1.6, d: 5, tone: "steel" }],
  doors: oakDoors, signs: [{ x: 5.6, y: 2.5, w: 1.1, h: 0.34, lines: ["2125"], bg: "#20262c", ink: "#f4efe2", out: 0.14, neon: 0 }],
  flank: { at: "right", windows: [{ x: 11, y: 5.2, w: 1.2, h: 1.5, cols: 1, panes: "sash", frame: "white" }, { x: 13.4, y: 5.2, w: 1.2, h: 1.5, cols: 1, panes: "sash", frame: "white" }, { x: 3.4, y: 1, w: 1.1, h: 1.5, cols: 1, panes: "sash", frame: "white" }, { x: 11, y: 1, w: 1.1, h: 1.5, cols: 1, panes: "sash", frame: "white" }] },
  note: "A house on a lawn with no sign to read and no listing: number only",
};
const chickenDoors = [{ x: 5.0, w: 1.3, h: 2.25, name: "Only Chicken" }];
const onlyChicken: Lot = {
  id: "way/764679397", name: "Only Chicken", side: "S", u: [-139.4, -129.5], front: 16.6, depth: 13.5, height: 3.3, wall: "brown",
  blocks: [{ x: [4.2, 9.9], back: [9.2, 13.5], top: 6.4, wall: "brown" }, { x: [2.6, 5.6], back: [1.9, 9], y0: 3.3, top: 6.05, wall: "brown" }],
  windows: [{ x: 2.2, y: 0.9, w: 2.0, h: 1.5, cols: 2, panes: "sash", frame: "white" }, { x: 7.9, y: 0.9, w: 2.0, h: 1.5, cols: 2, panes: "sash", frame: "white" }, { x: 4.1, y: 5.0, w: 1.6, h: 0.9, cols: 2, panes: "sash", frame: "iron", deep: -1.9, trim: 0.1 }],
  ops: [...bungalow(9.9, { eave: 3.3, rise: 3.9, depth: 16.0, porch: 2.4, wall: "brown", trim: "ink", dormer: 4.1, dw: 3.0, dy: 4.6, dh: 1.35, back: 1.9 }), ...[0.4, 3.4, 6.7, 9.5].map((x) => bar(x, -0.6, 0.45, 3.4, 2.4, "brown", 0.45)), bar(1.9, -0.6, 2.6, 1.35, 2.36, "red", 0.2), bar(8.1, -0.6, 2.5, 1.35, 2.36, "red", 0.2),
    bar(5.05, -0.7, 2.6, 0.62, 3.4, "copperRed", 1.0), { k: "deck", x0: 0.2, x1: 9.7, from: -5.6, to: -2.5, y: -0.05, tone: "copperRed" }, bar(1.9, -0.7, 3.4, 1.2, 5.6, "red", 0.2), bar(8.1, -0.7, 3.4, 1.2, 5.6, "red", 0.2), ...parasols([[2.0, 4.3], [8.7, 3.9]], "awningRed", 1.35), ...[0.7, 8.8].map((x): Op => ({ k: "tank", x, y: -0.7, back: -6.5, r: 0.8, h: 1.7, tone: "green", dome: 0.8 }))],
  doors: chickenDoors,
  signs: [{ x: 5.0, y: 2.5, w: 4.2, h: 0.55, lines: ["ONLY CHICKEN"], bg: "#1a1512", ink: "#ffd34d", tube: "#ff7a3c", out: 2.52, neon: 0.9 }, { x: 8.1, y: -0.15, w: 2.0, h: 0.5, lines: ["NOT ONLY", "CHICKEN"], bg: "#f3ead4", ink: "#a32a1d", out: 5.66, neon: 0 }],
  flank: { at: "right", windows: [{ x: 11, y: 4.2, w: 1.1, h: 1.4, cols: 1, panes: "sash", frame: "white" }, { x: 4, y: 1, w: 1.1, h: 1.4, cols: 1, panes: "sash", frame: "white" }, { x: 9, y: 1, w: 1.1, h: 1.4, cols: 1, panes: "sash", frame: "white" }] },
  note: "2127, inspected in September 2026. Red parasols, red steps, dormer and chimney are the photo, the sign's place a guess",
};

// 2129: a white two storey box with three arched windows and one big dark awning.
const arch3 = [1.95, 4.65, 7.35].map((x): Win => ({ x, y: 5.15, w: 1.0, h: 1.55, arch: 0.5, round: true, cols: 2, panes: "sash", frame: "iron", trim: 0.1 }));
const door2129 = [{ x: 4.65, w: 1.2, h: 2.3, name: "2129 Belcourt" }];
const white2129: Lot = {
  id: "way/1027124120", name: "2129 Belcourt", side: "S", u: [-154.4, -145.1], front: 20.2, depth: 17.8, height: 7.5, wall: "white",
  windows: [...arch3, { x: 2.6, y: 0.8, w: 1.7, h: 1.6, cols: 2, panes: "pane", frame: "iron" }, { x: 6.7, y: 0.8, w: 1.7, h: 1.6, cols: 2, panes: "pane", frame: "iron" }],
  ops: [...hoods(arch3, "trimWhite", 0.2, 0.12), ...sills(arch3, "trimWhite"), box(4.65, 7.45, 9.4, 0.35, 0.14, "trimWhite"), awning(4.6, 2.75, 6.5, "ink", 1.5, 2.1), box(1.2, 0, 0.5, 2.8, 0.7, "trimWhite"), box(8.1, 0, 0.5, 2.8, 0.7, "trimWhite"), plant(5.6, 7.5, 6, 1.0, 0.9), plant(7.6, 7.5, 9, 1.6), ...[0.4, 8.9].map((x): Op => ({ k: "tank", x, y: -0.3, back: -1.2, r: 0.75, h: 1.3, tone: "green", dome: 0.7 }))],
  doors: door2129, signs: [{ x: 4.6, y: 2.76, w: 2.4, h: 0.44, lines: ["2129 BELCOURT"], bg: "#1b1d22", ink: "#e7e2d4", out: 1.56, neon: 0.2 }],
  flank: { at: "left", windows: [...[3.5, 9, 14].map((x): Win => ({ x, y: 5.0, w: 1.0, h: 1.4, arch: 0.4, round: true, cols: 1, panes: "sash", frame: "iron" })), { x: 9, y: 1.1, w: 1.0, h: 1.4, cols: 1, panes: "sash", frame: "iron" }] },
  note: "The awning carries a script name that the photo is too coarse to read, so it shows the number",
};
const door2131 = [{ x: 5.9, w: 1.1, h: 2.2, name: "Belcourt Avenue cottage" }];
const cottage: Lot = {
  id: "way/1132353501", name: "Belcourt Avenue cottage", side: "S", u: [-169.2, -158.4], front: 17.2, depth: 11, height: 3.3, wall: "gray",
  windows: [{ x: 2.0, y: 0.8, w: 1.9, h: 1.5, cols: 2, panes: "sash", frame: "white" }, { x: 9.2, y: 0.8, w: 1.7, h: 1.5, cols: 2, panes: "sash", frame: "white" }],
  ops: [...houseRoof(0, 10.8, 3.3, 0, 10.6, 1.95, "slate", "gray"), ...peak(5.9, 2.75, 4.8, 1.35, 2.0, 5, "slate", "trimWhite", 0.35), bar(5.9, 2.5, 4.8, 0.24, 2.04, "trimWhite"), ...posts([3.7, 8.1], -0.6, 3.15, 1.95, "trimWhite", 0.24), { k: "deck", x0: 3.5, x1: 8.3, from: -2, to: 0, y: 0.05, tone: "concrete" }, bar(5.9, -0.7, 1.6, 0.6, 2.7, "concrete", 0.7)],
  doors: door2131, signs: [{ x: 5.9, y: 2.52, w: 1.3, h: 0.22, lines: ["2131"], bg: "#f2ede0", ink: "#3b4046", out: 2.1, neon: 0 }],
  flank: { at: "left", windows: [{ x: 3, y: 0.9, w: 1.0, h: 1.4, cols: 1, panes: "sash", frame: "white" }, { x: 7.6, y: 0.9, w: 1.0, h: 1.4, cols: 1, panes: "sash", frame: "white" }] },
  note: "A small blue gray house, number 2131 is inferred from its neighbours",
};

// ---------------------------------------------------------------------------------------------------------------- Belcourt Avenue, north side

const careStrips = [[4.85, 1.9], [11.75, 1.7], [17.15, 1.9]].flatMap(([x, w]): Win[] => [{ x: x!, y: 0.5, w: w!, h: 2.8, cols: 2, panes: "pane", frame: "iron", trim: 0.08, bar: 0.6 }, { x: x!, y: 4.0, w: w!, h: 2.8, cols: 2, panes: "pane", frame: "iron", trim: 0.08, bar: 0.4 }]);
const careDoors = [{ x: 25.1, w: 1.9, h: 2.4, name: "Vanderbilt Home Care Services" }];
const homeCare: Lot = {
  id: "way/734884685", name: "Vanderbilt Home Care Services", side: "N", u: [-75.4, -47.3], front: -16.2, depth: 15.1, height: 7.0, wall: "stone",
  windows: [...careStrips, { x: 25.1, y: 4.0, w: 5.2, h: 2.7, cols: 5, panes: "pane", frame: "iron", trim: 0.1, bar: 0.4 }, { x: 23.0, y: 0.4, w: 1.4, h: 2.9, cols: 1, panes: "pane", frame: "iron" }, { x: 27.1, y: 0.4, w: 1.2, h: 2.9, cols: 1, panes: "pane", frame: "iron" }],
  ops: [box(11, 3.45, 22, 0.14, 0.1, "steel"), ...[3.7, 6.0, 10.7, 12.8, 16, 18.3, 22.1, 27.95].map((x) => box(x, 0, 0.26, 7.1, 0.28, "trimWhite")), box(14.05, 7.0, 28.3, 0.45, 0.16, "trimWhite"), box(25.1, 3.5, 5.8, 0.45, 0.2, "ink"), awning(25.1, 2.75, 5.8, "ink", 1.7, 0.8), ...[22.4, 23.7, 25.1, 26.5, 27.8].map((x) => bar(x, 4.05, 0.05, 1.1, 0.55, "steel", 0.05)), bar(25.1, 5.1, 5.5, 0.06, 0.55, "steel", 0.05), plant(8, 7.1, 8, 2.2), plant(20, 7.1, 5, 1.8)],
  doors: careDoors, signs: [{ x: 25.1, y: 2.77, w: 5.0, h: 0.26, lines: ["VANDERBILT HOME CARE SERVICES"], bg: "#17181b", ink: "#e8dcb0", out: 1.76, neon: 0.2 }, { x: 14.45, y: 1.2, w: 1.6, h: 0.5, lines: ["2120"], bg: "transparent", ink: "#5d5a52", out: 0.1, neon: 0 }],
  flank: { at: "right", windows: [0.9, 4.4].flatMap((y) => row(2, 14.5, 4, y, 1.1, 1.5, { cols: 1, panes: "sash", frame: "iron" })), ops: [box(7.55, 7.0, 15.1, 0.45, 0.16, "trimWhite")] },
};
const officeDoors = [{ x: 12.8, w: 1.5, h: 2.3, name: "Belcourt offices" }];
const offices: Lot = {
  id: "way/734884686", name: "Belcourt offices", side: "N", u: [-125.9, -104.1], front: -13.2, depth: 16, height: 4.7, wall: "brown",
  windows: [{ x: 3.4, y: 0.7, w: 1.8, h: 2.4, cols: 1, panes: "pane", frame: "limestone" }, { x: 7.8, y: 0.7, w: 1.8, h: 2.4, cols: 1, panes: "pane", frame: "limestone" }, { x: 18, y: 0.7, w: 1.8, h: 2.4, cols: 1, panes: "pane", frame: "limestone" }],
  ops: [box(10.9, 4.35, 22, 0.75, 0.2, "ink"), bar(12.85, 2.75, 4.6, 0.4, 2.5, "ink", 2.5), ...posts([10.8, 14.9], -0.6, 3.4, 2.4, "brown", 0.4), ...[3.4, 7.8, 18].map((x) => box(x, 0, 1.9, 0.6, 0.06, "trimCream")), plant(8, 4.8, 8, 2, 1), plant(14, 4.8, 5, 1.6, 1)],
  doors: officeDoors, signs: [{ x: 12.85, y: 2.78, w: 2.6, h: 0.32, lines: ["OFFICES"], bg: "#191a1c", ink: "#ded6c4", out: 2.58, neon: 0.1 }],
  flank: { at: "left", windows: row(1.5, 15, 5, 1.0, 1.9, 1.9, { cols: 2, panes: "pane", frame: "iron" }), ops: [box(8, 4.35, 16, 0.75, 0.2, "ink")] },
  note: "A low brown brick office with a black roof edge, no sign to read in the photos",
};
const kidDoors = [{ x: 29.6, w: 2.0, h: 2.4, name: "Vanderbilt Medical Center Child Care" }];
const childCare: Lot = {
  follow: true, id: "way/830622037", name: "Vanderbilt Medical Center Child Care", side: "N", u: [-204, -154.5], front: -12.5, depth: 21, height: 4.0, wall: "stone",
  blocks: [{ x: [0, 14.35], back: [-1, 9.4], top: 4.4, wall: "cream" }, { x: [0, 14.35], back: [10, 19.6], top: 4.4, wall: "cream" }],
  outline: [[-154.6, -33.5], [-189.7, -33.3], [-189.7, -32.2], [-204, -32.1], [-204, -13.5], [-189.7, -13.5], [-189.7, -12.5], [-154.5, -12.5]],
  windows: [...row(15, 27, 4, 0.6, 2.4, 1.9, { cols: 2, panes: "pane", frame: "iron" }), ...row(32.6, 48.8, 5, 0.6, 2.6, 1.9, { cols: 2, panes: "pane", frame: "iron" })],
  ops: [...[3.6, 10.75].flatMap((x) => [...peak(x, 4.4, 7.0, 3.4, 1.0, 10.4, "brown", "cream", 0.35, 0.25), ...peak(x, 4.4, 7.0, 3.4, -10, 9.6, "brown", "cream", 0.35, 0.25)]), bar(32, 2.75, 35, 1.35, 0.9, "trimCream", 0.9), bar(32, 4.05, 35.2, 0.2, 1.0, "trimWhite", 0.9), ...[26.9, 32.3].map((x) => bar(x, -0.4, 0.5, 3.2, 0.85, "trimCream", 0.5)), ...row(15, 26, 4, 0, 1, 1).map((w): Op => ({ k: "tank", x: w.x, y: -0.3, back: -2.2, r: 0.8, h: 0.7, tone: "green", dome: 0.6 })), plant(22, 4.1, 6), plant(27, 4.1, 12), plant(38, 4.1, 7, 2.2), plant(44, 4.1, 13), plant(18, 4.1, 14)],
  doors: kidDoors, signs: [{ x: 29.6, y: 3.0, w: 4.6, h: 0.8, lines: ["MEDICAL CENTER", "CHILD CARE"], bg: "transparent", ink: "#3b3a36", out: 0.98, neon: 0.2 }],
  extra: { windows: [3.6, 10.75].map((x) => ({ u: -204 + x, at: -11.5, face: "S" as const, x: 0, y: 0.35, w: 3.5, h: 3.9, arch: 1.5, round: true as const, cols: 3, panes: "pane" as const, frame: "iron" as const, trim: 0.2 })) },
  flank: { at: "left", windows: row(1, 20, 4, 1.0, 1.8, 2.0, { cols: 2, panes: "pane", frame: "iron" }) },
};

// ---------------------------------------------------------------------------------------------------------------- 21st Avenue South, east side

const MURAL: readonly Tone[] = ["rose", "maroon", "trimWhite", "awningRed"];
const beeDoors = [{ x: 7.1, w: 1.2, h: 2.4, name: "The Bee Charmer" }];
const beeCharmer: Lot = {
  id: "strip/21st-1814", name: "The Bee Charmer", side: "S", u: [-47.6, -39.3], front: 10.3, depth: 18.2, height: 5.0, wall: "white",
  windows: [{ x: 3.4, y: 0.5, w: 4.9, h: 2.9, cols: 4, panes: "pane", frame: "iron", trim: 0.1, bar: 0.75 }], ops: [box(3.4, 3.45, 5.3, 0.16, 0.14, "ink"), box(4.15, 4.95, 8.4, 0.35, 0.16, "ink"), awning(3.4, 3.0, 5.2, "yellow", 1.1, 0.8), { k: "poly", pts: [[7.1, 3.55], [7.62, 3.85], [7.62, 4.45], [7.1, 4.75], [6.58, 4.45], [6.58, 3.85]], out: 0.12, thick: 0.1, tone: "awningRed" }, plant(3, 5.0, 6), plant(6, 5.0, 12)],
  doors: beeDoors, signs: [{ x: 3.4, y: 3.95, w: 4.6, h: 0.72, lines: ["THE BEE CHARMER"], bg: "#1c1a16", ink: "#f6c84c", out: 0.14, neon: 0.6 }],
  flank: { at: "left", windows: [], ops: [box(9, 0.3, 17.4, 4.4, 0.06, "rose"), ...Array.from({ length: 44 }, (_, i): Op => { const c = i % 22, r = Math.floor(i / 22); return box(0.9 + c * 0.78 + (r ? 0.3 : 0), 0.7 + r * 2.1 + ((c * 5) % 4) * 0.25, 0.42, 0.9 + ((c * 3 + r) % 3) * 0.35, 0.09, MURAL[(c * 3 + r * 2) % 4]!); })], signs: [{ x: 9, y: 2.9, w: 7, h: 1.2, lines: ["THE PAINT DRIED", "THE LEOPARD DID NOT"], bg: "#f0b7bd", ink: "#1c1417", out: 0.12, neon: 0 }] },
  note: "1814, opened July 2026, after the photos: the white front with its wide window and red badge and the pink alley mural are the photo, the awning and name are new",
};
const ualDoors = [{ x: 3.7, w: 1.5, h: 2.4, name: "United Apparel Liquidators" }];
const apparel: Lot = {
  id: "strip/21st-1816", name: "United Apparel Liquidators", side: "S", u: [-55, -47.6], front: 10.3, depth: 18.2, height: 5.0, wall: "white",
  ...join(shopfront(7.4, 3.5, "ink", 3, ualDoors, { base: 0.5 }), { ops: [box(3.7, 4.95, 7.5, 0.35, 0.16, "ink"), plant(4, 5.0, 8, 2.2)] }), doors: ualDoors,
  signs: [{ x: 3.7, y: 3.65, w: 6.0, h: 0.9, lines: ["UNITED APPAREL", "LIQUIDATORS"], bg: "#f4f1ea", ink: "#171717", out: 0.16, neon: 0.4 }], note: "Named as a tenant of 1814 to 1818 in a 2026 listing, its exact door is a guess. The front is behind trees in the photos",
};
const nigelDoors = [{ x: 2.6, w: 1.2, h: 2.4, name: "Nigel's Bananas" }, { x: 6.6, w: 1.2, h: 2.4, name: "Luxe Nails" }];
const nigels: Lot = {
  id: "strip/21st-1818", name: "Nigel's Bananas", side: "S", u: [-63.9, -55], front: 10.3, depth: 22.3, height: 4.3, wall: "white",
  ...join(shopfront(8.9, 3.2, "trimWhite", 4, nigelDoors, { base: 0.55 }), { ops: [box(4.45, 4.25, 9, 0.8, 0.16, "trimWhite"), awning(2.4, 2.65, 4.2, "yellow", 1.2, 0.8, "trimWhite"), awning(6.7, 2.65, 4.0, "rose", 1.2, 0.8), plant(3, 4.3, 12)] }), doors: nigelDoors,
  signs: [{ x: 2.4, y: 3.6, w: 4.0, h: 0.75, lines: ["NIGEL'S BANANAS"], bg: "#fff3c4", ink: "#3f6b2c", out: 0.2, neon: 0.6 }, { x: 6.8, y: 3.6, w: 3.4, h: 0.75, lines: ["LUXE NAILS"], bg: "#f6e6ea", ink: "#a5486a", out: 0.2, neon: 0.5 }],
  flank: { at: "right", windows: row(2, 14, 3, 1.4, 1.2, 1.4, { cols: 1, panes: "sash", frame: "iron" }) }, note: "Nigel's opened September 2026 at 1818. Luxe Nails is a listed tenant of the building, its door is a guess",
};
const garageDoors = [{ x: 5.4, w: 1.1, h: 2.3, name: "Corner garage" }];
const garage: Lot = {
  id: "strip/21st-corner-garage", name: "Corner garage", side: "S", u: [-70.8, -64.3], front: 25.6, depth: 20, frontDepth: 8, height: 4.0, wall: "white", blocks: [{ x: [0.2, 6.5], back: [8, 20], top: 4.8, wall: "white" }],
  windows: [{ x: 2.3, y: 0.2, w: 3.0, h: 2.7, cols: 4, panes: "grid", frame: "white", trim: 0.12 }], ops: [box(3.25, 3.2, 6.6, 0.95, 0.35, "awningRed"), box(3.25, 4.15, 6.7, 0.1, 0.4, "trimWhite"), plant(3, 4.1, 4)],
  doors: garageDoors, signs: [{ x: 3.25, y: 3.35, w: 4.6, h: 0.62, lines: ["ACKLEN CORNER GARAGE"], bg: "transparent", ink: "#fff6e8", out: 0.4, neon: 0.2 }],
  flank: { at: "right", windows: [], ops: [box(4, 3.2, 8, 0.95, 0.35, "awningRed"), box(14, 3.9, 12, 1.2, 0.35, "awningRed")] },
  note: "The white building with a red band behind the old filling station canopy at Acklen. It is in the photos but not on the map, so its place is read off the photo to about 2 m and its name is made up",
};

const fidoDoors = [{ x: 4.5, w: 1.8, h: 2.5, name: "Fido" }];
const fido: Lot = {
  id: "strip/21st-1812", name: "Fido", side: "S", u: [-34.2, -25.1], front: 9.8, depth: 21.4, height: 4.8, wall: "red",
  ...join(shopfront(9.1, 3.5, "ink", 4, fidoDoors, { base: 0.6, frame: "commonsRed" }), { ops: [box(4.55, 3.5, 9.1, 1.5, 0.14, "ink"), box(4.55, 5.0, 9.2, 0.35, 0.22, "ink"), awning(4.55, 2.75, 8.4, "ink", 1.0, 0.6), box(0.2, 0, 0.35, 3.5, 0.26, "gold"), box(8.9, 0, 0.35, 3.5, 0.26, "gold"), plant(3, 4.9, 7, 2.2), plant(6.4, 4.9, 13), plant(5, 4.9, 17, 1.4), { k: "unit", x: 4.55, y: 2.9, back: 22.7, w: 8.8, h: 0.14, d: 2.7, tone: "roofTin" }, bar(4.55, 2.6, 8.6, 0.3, -23.6, "yellow", 0.2), ...posts([0.4, 3.0, 3.7, 8.7], -0.3, 3.0, -23.6, "yellow", 0.26), bar(4.55, -0.3, 8.6, 0.75, -23.9, "ink", 0.4)] }), doors: fidoDoors,
  signs: [{ x: 4.55, y: 3.65, w: 4.4, h: 1.15, lines: ["FIDO"], bg: "#12161a", ink: "#ffd25a", tube: "#ff5a3c", out: 0.2, neon: 1.1 }, { x: 0.9, y: 3.6, w: 1.3, h: 1.6, lines: ["COFFEE", "FOOD"], blade: 0.3, bg: "#1f8fae", ink: "#ffffff", tube: "#7fe0ff", neon: 1 }],
  flank: { at: "right", windows: [{ x: 5, y: 1.0, w: 1.6, h: 1.6, cols: 2, panes: "sash", frame: "commonsRed" }, { x: 12, y: 1.0, w: 1.6, h: 1.6, cols: 2, panes: "sash", frame: "commonsRed" }], ops: [box(10.7, 4.4, 21.2, 0.35, 0.12, "ink")], signs: [{ x: 9, y: 2.0, w: 3.4, h: 1.2, lines: ["ONCE A PET SHOP", "GOOD BOYS STILL WELCOME"], bg: "#1fa5d0", ink: "#0c1a22", out: 0.12, neon: 0 }] },
  note: "1812. The street front is half behind a tree: black band and wide glass are the photo, the sign lettering is a guess. The yellow timber porch at the parking lot behind is the Maps photo",
};
const giftDoors = [{ x: 6.4, w: 1.4, h: 2.4, name: "Village shop (1808)" }], deskDoors = [{ x: 4.05, w: 1.4, h: 2.4, name: "Village shop (1806)" }], spiceDoors = [{ x: 4.6, w: 1.5, h: 2.5, name: "The Spice & Tea Exchange" }];
const shop1808: Lot = {
  id: "strip/21st-1808", name: "1808 21st Avenue South", side: "S", u: [-25.1, -16.1], front: 9.8, depth: 21.4, height: 4.8, wall: "gray",
  ...join(shopfront(9, 3.3, "ink", 4, giftDoors, { base: 0.5 }), { ops: [box(4.5, 4.75, 9.1, 0.65, 0.18, "ink"), box(3.4, 3.4, 5.6, 1.2, 0.3, "steel"), awning(3.4, 2.7, 5.6, "steel", 1.2, 0.7), plant(4, 4.9, 6, 2.4, 1.5, 1.8), plant(6.6, 4.9, 10, 2.2)] }), doors: giftDoors,
  signs: [{ x: 3.4, y: 3.6, w: 4.0, h: 0.8, lines: ["GIFTS & CARDS"], bg: "#565a5e", ink: "#f4f0e6", out: 0.36, neon: 0.3 }], note: "Tenant not confirmed, generic sign. The grey board over the front is in the photo",
};
const shop1806: Lot = {
  id: "strip/21st-1806", name: "1806 21st Avenue South", side: "S", u: [-16.1, -8], front: 9.6, depth: 25.3, height: 5.0, wall: "cream",
  ...join(shopfront(8.1, 3.4, "green", 3, deskDoors, { base: 0.6 }), { ops: [box(4.05, 4.85, 8.2, 0.75, 0.18, "ink"), awning(4.05, 2.7, 7.6, "green", 1.2, 0.9, "trimCream"), plant(4, 5.0, 12)] }), doors: deskDoors,
  signs: [{ x: 4.05, y: 3.55, w: 4.6, h: 0.85, lines: ["VILLAGE BOUTIQUE"], bg: "#1f4a30", ink: "#f5ecd2", out: 0.16, neon: 0.4 }], note: "Tenant not confirmed, generic sign. The front is behind trees in every photo",
};
const spice: Lot = {
  id: "strip/21st-1802", name: "The Spice & Tea Exchange", side: "S", u: [-8, 0], front: 9.6, depth: 25.3, height: 5.0, wall: "white",
  ...join(shopfront(8, 3.5, "trimWhite", 3, spiceDoors, { x0: 1.3, base: 0.6 }), { ops: [box(4, 4.85, 8.1, 0.75, 0.18, "trimWhite"), box(0.65, 0, 1.2, 5.6, 0.14, "trimWhite"), awning(4.6, 2.85, 6.4, "maroon", 1.1, 0.7), plant(3, 5.0, 8), plant(5, 5.0, 18)] }), doors: spiceDoors,
  signs: [{ x: 4.6, y: 3.65, w: 5.8, h: 0.8, lines: ["THE SPICE & TEA EXCHANGE"], bg: "#4a1f1c", ink: "#f3dfae", out: 0.16, neon: 0.4 }], note: "1802, still listed in August 2025; the building was offered for sale in October 2026",
};

// Ruby Sunshine: dark red brick on the corner of Belcourt, three bays of three windows, a stone plaque in the raised middle.
const rubyUp = [1.7, 3.75, 5.6, 8.1, 10.15, 12.1, 14.75, 16.6, 18.5].map((x): Win => ({ x, y: 6.0, w: 1.45, h: 1.95, cols: 1, panes: "pane", frame: "iron", trim: 0.08 }));
const rubyDoors = [{ x: 10.1, w: 1.9, h: 2.6, name: "Ruby Sunshine" }];
const ruby: Lot = {
  id: "strip/21st-1800", name: "Ruby Sunshine", side: "S", u: [0.1, 20.4], front: 10.6, depth: 25, height: 10.0, wall: "brown", cover: 0,
  ...join(...[[0.75, 6.25], [7.35, 12.85], [13.95, 19.55]].map(([x0, x1]) => shopfront(20.3, 4.0, "ink", 3, rubyDoors, { x0, x1, base: 0.5 })), { windows: rubyUp,
    ops: [...[0.35, 6.8, 13.4, 19.95].flatMap((x, i) => [box(x, 0, i % 3 ? 1.0 : 0.7, 10.3, 0.26, "dark"), box(x, 4.05, i % 3 ? 1.1 : 0.8, 0.85, 0.36, "stone")]), ...[3.6, 10.1, 16.7].flatMap((x) => [box(x, 8.05, 5.7, 0.3, 0.22, "stone"), box(x, 5.7, 5.7, 0.28, 0.24, "stone"), box(x, 4.35, 5.5, 0.35, 0.3, "stone")]), box(3.4, 10.0, 6.8, 0.3, 0.18, "stone"), box(16.9, 10.0, 6.8, 0.3, 0.18, "stone"), box(10.1, 9.9, 7.6, 0.85, 0.24, "dark"), box(10.1, 10.75, 7.8, 0.16, 0.34, "stone"), box(10.1, 9.0, 1.9, 0.95, 0.24, "trimCream"), box(10.1, 4.72, 5.4, 0.95, 0.16, "ink"),
      awning(3.5, 3.0, 5.4, "ink", 1.3, 0.8), awning(16.8, 3.0, 5.4, "ink", 1.3, 0.8), plant(7, 10.0, 8, 2, 1.4), plant(12, 10.0, 8, 2, 1.4), plant(15.4, 10.0, 6.5, 2.8, 1.5, 1.6), plant(17.5, 10.0, 11)] }),
  doors: rubyDoors, signs: [{ x: 10.1, y: 4.78, w: 4.4, h: 0.82, lines: ["Ruby Sunshine"], shape: "script", bg: "#15151a", ink: "#ffffff", tube: "#fff2c8", out: 0.34, neon: 0.9 }, { x: 10.1, y: 9.2, w: 1.5, h: 0.5, lines: ["VILLAGE"], bg: "transparent", ink: "#6d6350", out: 0.3, neon: 0 }],
  flank: { at: "left", windows: [...[2.2, 4.4, 8.4, 10.6, 14.6, 16.8, 20.8, 22.8].map((x): Win => ({ x, y: 6.0, w: 1.3, h: 1.95, cols: 1, panes: "pane", frame: "iron", trim: 0.08 })), ...[3.3, 9.5].map((x): Win => ({ x, y: 0.8, w: 3.6, h: 2.8, cols: 3, panes: "pane", frame: "iron" }))], ops: [...[0.35, 6.4, 12.6, 18.8, 24.6].map((x) => box(x, 0, 0.7, 10.2, 0.24, "dark")), box(12.5, 5.7, 24.6, 0.26, 0.2, "stone"), box(12.5, 8.05, 24.6, 0.28, 0.18, "stone"), box(12.5, 10.0, 25, 0.3, 0.2, "stone")] },
  note: "1800. This corner building is in the photos and the lidar but missing from the map, so it has no way id",
};

// The Village Center building of 1995, next to the Pancake Pantry: three storeys of red brick, a glazed octagon at Wedgewood.
const vcUp = [5.0, 8.7].flatMap((y) => [...[9.1, 13.8, 18.1, 20.2, 24.4, 32.3, 34.9].map((x): Win => ({ x, y, w: 1.1, h: 1.7, cols: 1, panes: "sash", frame: "white" })), ...[11.4, 28.0].map((x): Win => ({ x, y: y - 0.7, w: 2.4, h: 2.4, cols: 3, panes: "pane", frame: "white" }))]);
const vcDoors = [{ x: 12.2, w: 1.5, h: 2.5, name: "A Village of Flowers" }, { x: 19.2, w: 1.6, h: 2.5, name: "Village Center Apartments" }, { x: 28.4, w: 1.5, h: 2.5, name: "Village Center shops" }];
const villageCenter: Lot = {
  follow: true, id: "way/683962486", name: "Village Center", side: "S", u: [54, 91.2], front: 13.55, depth: 23.4, height: 12.3, wall: "red",
  ...join(shopfront(37.2, 3.5, "green", 3, [vcDoors[0]!], { x0: 8.4, x1: 16.4, base: 0.6 }), shopfront(37.2, 3.5, "green", 4, [vcDoors[2]!], { x0: 22.2, x1: 36.7, base: 0.6 }), { windows: [...vcUp, { x: 17.6, y: 0.6, w: 0.9, h: 2.6, cols: 1, panes: "pane", frame: "white" }, { x: 20.9, y: 0.6, w: 0.9, h: 2.6, cols: 1, panes: "pane", frame: "white" }],
    ops: [{ k: "tank", x: 3.7, y: -0.6, back: 3.4, r: 4.15, h: 13.0, tone: "steel" }, { k: "tank", x: 3.7, y: 12.4, back: 3.4, r: 4.5, h: 1.2, top: 0.2, tone: "slate" }, ...[0.9, 4.6, 8.3].map((y): Op => ({ k: "tank", x: 3.7, y, back: 3.4, r: 4.24, h: 2.6, tone: "glass" })), ...Array.from({ length: 14 }, (_, i): Op => { const a = -0.3 + (i / 13) * 3.4; return { k: "unit", x: 3.7 + Math.cos(a) * 4.26, y: 0, back: 3.4 - Math.sin(a) * 4.26, w: 0.16, h: 12.3, d: 0.16, tone: "trimWhite" }; }),
      box(12.2, 3.5, 8.6, 0.8, 0.2, "stone"), box(29.4, 3.5, 15, 0.8, 0.2, "stone"), box(22.6, 12.2, 29, 0.95, 0.16, "red"), box(22.6, 13.1, 29.2, 0.14, 0.26, "stone"), ...[8.1, 16.7, 21.9, 37].map((x) => box(x, 0, 0.4, 13.1, 0.28, "red")), box(19.3, 4.4, 4.6, 7.8, 0.06, "dark"), ...sills(vcUp.filter((w) => w.w < 2), "stone"), ...hoods(vcUp.filter((w) => w.w < 2), "stone", 0.16, 0.1),
      ...[4.1, 7.8].flatMap((y) => [11.4, 28].flatMap((x) => [bar(x, y, 3.1, 0.18, 1.1, "trimWhite", 1.1), bar(x, y + 1.0, 3.1, 0.08, 1.1, "trimWhite", 0.08), ...[-1.45, -0.87, -0.29, 0.29, 0.87, 1.45].map((d) => bar(x + d, y + 0.18, 0.06, 0.85, 1.1, "trimWhite", 0.06))])), awning(19.2, 2.9, 4.2, "green", 1.4, 0.7), awning(12.4, 2.75, 7.6, "green", 1.1, 0.7), awning(29.4, 2.75, 14.2, "green", 1.1, 0.7), ...[8, 13, 18, 24, 30, 34].map((x, i) => plant(x, 12.4, 8 + (i % 3) * 5, 1.4, 1.1))] }),
  doors: vcDoors,
  signs: [{ x: 12.2, y: 3.58, w: 5.6, h: 0.62, lines: ["A VILLAGE OF FLOWERS"], bg: "#efe8d4", ink: "#2f5b36", out: 0.24, neon: 0.3 }, { x: 19.2, y: 3.62, w: 3.6, h: 0.6, lines: ["VILLAGE CENTER"], bg: "#efe8d4", ink: "#4b2a22", out: 0.24, neon: 0.2 }, { x: 29.4, y: 3.58, w: 6.4, h: 0.62, lines: ["SHOPS * UPSTAIRS SMELLS OF PANCAKES"], bg: "#efe8d4", ink: "#4b2a22", out: 0.24, neon: 0.2 }],
  flank: { at: "left", windows: [5.0, 8.7].flatMap((y) => row(8.6, 23, 5, y, 1.1, 1.7, { cols: 1, panes: "sash", frame: "white" })), ops: [box(15.6, 3.5, 15.4, 0.6, 0.16, "stone"), box(15.6, 12.2, 15.4, 0.95, 0.16, "red"), box(15.6, 13.1, 15.6, 0.14, 0.26, "stone")] },
  note: "Upper windows, balconies and the octagon are the photo. The ground floor is behind the credit union in every view: shop fronts are guesses, A Village of Flowers is listed at 1712",
};

// Village 21, south end at Wedgewood: a narrow white framed tower with a roof terrace at its north corner.
const endDoors = [{ x: 5.2, w: 1.6, h: 2.5, name: "1628 21st Avenue South" }];
const endTower: Lot = {
  id: "strip/21st-1628", name: "1628 21st Avenue South", side: "S", u: [117.2, 131.3], front: 11, depth: 45.7, frontDepth: 11.4, height: 10.8, wall: "slate",
  blocks: [{ x: [8.3, 13.6], back: [0, 11.4], y0: 10.8, top: 14.8, wall: "slate" }, { x: [0.6, 12.9], back: [11.4, 45.7], top: 13.8, wall: "gray" }],
  outline: [[117.2, 11], [131.3, 11], [131.3, 22], [130.7, 22], [130.7, 55.7], [118.4, 56.7], [118.4, 22.4], [117.2, 22.4]],
  windows: [{ x: 4.2, y: 4.8, w: 6.6, h: 3.3, cols: 4, panes: "pane", frame: "iron", trim: 0.1 }, { x: 10.9, y: 4.6, w: 3.8, h: 2.4, cols: 2, panes: "pane", frame: "iron", trim: 0.1 }, { x: 2.3, y: 0.4, w: 2.8, h: 3.4, cols: 2, panes: "pane", frame: "iron", trim: 0.1 }, { x: 7.0, y: 0.4, w: 1.4, h: 3.4, cols: 1, panes: "pane", frame: "iron", trim: 0.1 }, { x: 10.9, y: 0.4, w: 3.8, h: 3.4, cols: 3, panes: "pane", frame: "iron", trim: 0.1 }, { x: 4.6, y: 11.0, w: 5, h: 2.3, cols: 4, panes: "pane", frame: "iron", deep: -11.4 }, { x: 10.9, y: 11.4, w: 3.8, h: 2.4, cols: 2, panes: "pane", frame: "iron", trim: 0.1 }],
  ops: [box(0.25, 0, 0.5, 11, 0.6, "trimWhite"), box(8.4, 0, 0.5, 15.2, 0.6, "trimWhite"), box(4.3, 10.5, 8.4, 0.5, 0.7, "trimWhite"), box(4.3, 8.5, 5.6, 0.55, 0.5, "trimWhite"), box(11, 7.4, 5.4, 0.45, 1.5, "trimWhite"), box(11, 10.3, 5.2, 0.4, 0.6, "trimWhite"), box(11, 14.6, 5.8, 0.55, 0.8, "trimWhite"), box(11, 3.9, 5.4, 0.35, 1.2, "steel"), box(4.4, 3.9, 7.6, 0.4, 0.9, "steel"),
    { k: "deck", x0: 0.6, x1: 8, from: 0.4, to: 11, y: 10.85, tone: "deckWood", rail: "steel", umbrellas: { tone: "trimWhite", n: 2 }, tables: 3 }, { k: "unit", x: -4.6, y: 4.0, back: 20, w: 9.4, h: 0.6, d: 12, tone: "roofTin" }, ...[-7.6, -1.6].flatMap((x) => [bar(x, -0.5, 0.4, 4.6, -14.6, "steel", 0.4), bar(x, -0.5, 0.4, 4.6, -25, "steel", 0.4)]), plant(5, 13.8, 24, 4, 2, 5), plant(8.6, 13.8, 34, 2.6)],
  doors: endDoors, signs: [{ x: 4.3, y: 8.52, w: 4.4, h: 0.5, lines: ["ROOFTOP AT THE CORNER"], bg: "transparent", ink: "#22262b", tube: "#ffe2a8", out: 0.56, neon: 0.8 }],
  flank: { at: "right", windows: [...[4.8, 8.4].flatMap((y) => row(1, 11, 2, y, 3.0, 1.9, { cols: 3, panes: "pane", frame: "iron" })), ...row(1, 11, 2, 0.5, 3.6, 3.0, { cols: 3, panes: "pane", frame: "iron" })], ops: [box(5.6, 14.6, 11.4, 0.55, 0.6, "trimWhite"), box(5.7, 3.7, 11.4, 0.4, 0.5, "steel"), ...[0.3, 11.1].map((x) => box(x, 0, 0.5, 14.6, 0.4, "trimWhite"))] },
  extra: { windows: [0.6, 4.8, 8.4, 11.2].flatMap((y) => [24.5, 29.5, 34.5, 39.5, 44.5, 49.5].map((at) => ({ u: 118.4, at, face: "W" as const, x: 0, y, w: 2.8, h: y < 1 ? 2.8 : 1.7, cols: 3, panes: "pane" as const, frame: "iron" as const }))) },
  note: "A three storey restaurant with a rooftop bar is reported at 1628, its name was not in any source, so the sign is generic",
};

const FLOORS = [4.95, 8.35, 11.75] as const, bays21: readonly (readonly [number, number])[] = [[0.6, 3.3], [10.4, 13.9], [17.6, 21.4], [25.0, 28.4], [34.6, 37.8], [44.8, 48.3]];
const v21Win = FLOORS.flatMap((y): Win[] => [...[7.9, 15.5, 23.0, 32.4, 42.9, 54.2].map((x): Win => ({ x, y: y + 0.3, w: 1.9, h: 1.9, cols: 2, panes: "pane", frame: "iron", trim: 0.08 })), ...[4.6, 30.0, 39.4, 50.0].map((x): Win => ({ x, y, w: 1.6, h: 2.3, cols: 2, panes: "pane", frame: "iron", trim: 0.08 })), ...bays21.map(([a, b]): Win => ({ x: (a + b) / 2, y, w: b - a - 0.7, h: 2.3, cols: 2, panes: "pane", frame: "iron", trim: 0.08 })), { x: 60.1, y, w: 3.6, h: 2.3, cols: 3, panes: "pane", frame: "iron", trim: 0.08 }]);
const v21Doors = [{ x: 5.2, w: 1.7, h: 2.6, name: "Village 21 Apartments" }, { x: 17.4, w: 1.7, h: 2.6, name: "Taco Mama" }, { x: 29.4, w: 1.6, h: 2.6, name: "Village 21 shop" }, { x: 39.4, w: 1.6, h: 2.6, name: "The Urban Juicer" }, { x: 54.6, w: 1.8, h: 2.6, name: "Regions Bank" }];
const village21: Lot = {
  follow: true, id: "way/544658931", name: "Village 21", side: "S", u: [140.8, 203.5], front: 10.4, depth: 75, frontDepth: 23.1, height: 14.9, wall: "slate",
  blocks: [{ x: [0, 14.3], back: [23.1, 41.4], top: 14.8, wall: "slate" }, { x: [12.4, 20.4], back: [26.5, 48.5], top: 11.4, wall: "gray" }, { x: [38.9, 61.4], back: [23.1, 75], top: 14.7, wall: "slate" }, { x: [16.8, 38.9], back: [51.4, 75], top: 14.7, wall: "slate" }],
  outline: [[140.8, 10.4], [203.5, 10.4], [203.6, 51.8], [189.2, 51.8], [188.4, 61.9], [188.4, 78.7], [186.6, 85.3], [143.7, 85.3], [142.4, 74.7], [142.1, 36.2]],
  ...join(...[[0.6, 9.6, 0], [10.4, 24.2, 1], [25, 33.8, 2], [34.6, 44, 3], [44.8, 62.1, 4]].map(([x0, x1, i]) => shopfront(62.7, 4.1, "ink", Math.round((x1! - x0!) / 3.4), [v21Doors[i!]!], { x0, x1, base: 0.4, cols: 1.7 })), { windows: v21Win,
    ops: [...[0.25, 10, 24.6, 34.2, 44.4, 57.6, 62.45].map((x) => box(x, 4.2, 0.5, 11.1, 0.95, "trimWhite")), ...[[5.1, 9.9], [17.3, 14.7], [39.3, 10.3], [51, 13.3]].flatMap(([x, w]) => [box(x!, 14.7, w!, 0.6, 1.0, "trimWhite"), box(x!, 4.15, w!, 0.4, 1.0, "trimWhite")]), box(29.4, 14.4, 9.2, 0.6, 0.3, "gray"), box(60, 14.4, 4.6, 0.7, 1.3, "trimWhite"),
      ...FLOORS.flatMap((y) => [...bays21.flatMap(([a, b]) => [bar((a + b) / 2, y - 0.35, b - a, 0.22, 0.9, "trimWhite", 0.9), bar((a + b) / 2, y + 0.75, b - a, 0.08, 0.9, "ink", 0.08), ...Array.from({ length: 6 }, (_, i) => bar(a + 0.15 + (i * (b - a - 0.3)) / 5, y - 0.13, 0.05, 0.9, 0.9, "ink", 0.05))]), bar(60, y - 0.35, 4.2, 0.22, 1.3, "trimWhite", 1.3), bar(60, y + 0.75, 4.2, 0.08, 1.3, "ink", 0.08)]),
      ...[17.4, 39.4].map((x) => awning(x, 3.0, 6.4, x < 20 ? "awningRed" : "green", 1.4, 0.7)), awning(5.2, 3.1, 3.4, "steel", 1.6, 0.3), awning(54.6, 3.1, 7, "green", 1.4, 0.6), ...Array.from({ length: 9 }, (_, i) => plant(5 + i * 6.4, 14.9, 8 + (i % 2) * 7, 3.0, 1.0, 1.3))] }),
  doors: v21Doors,
  signs: [
    { x: 5.2, y: 3.45, w: 3.2, h: 0.5, lines: ["VILLAGE 21"], bg: "#1b1d20", ink: "#f2efe8", out: 1.68, neon: 0.5 }, { x: 17.4, y: 3.6, w: 4.4, h: 0.62, lines: ["TACO MAMA"], bg: "#c2371f", ink: "#fff0c9", tube: "#ffd34d", out: 1.06, neon: 1 }, { x: 29.4, y: 3.55, w: 3.6, h: 0.52, lines: ["SPACE TO LET"], bg: "#1b1d20", ink: "#cfcac0", out: 0.24, neon: 0.1 },
    { x: 39.4, y: 3.6, w: 4.4, h: 0.6, lines: ["THE URBAN JUICER"], bg: "#2f7a3a", ink: "#ffffff", out: 1.06, neon: 0.7 }, { x: 54.6, y: 3.58, w: 4.4, h: 0.6, lines: ["REGIONS BANK"], bg: "#f4f2ea", ink: "#2f7d32", out: 1.06, neon: 0.7 },
  ],
  flank: { at: "right", windows: [...FLOORS.flatMap((y) => row(1.4, 23, 4, y + 0.2, 2.0, 2.0, { cols: 2, panes: "pane", frame: "iron", trim: 0.08 })), ...row(1, 14, 3, 0.5, 3.2, 3.2, { cols: 2, panes: "pane", frame: "iron" })], ops: [...FLOORS.flatMap((y) => [6.8, 17.6].map((x) => bar(x, y - 0.3, 3.4, 0.2, 1.1, "trimWhite", 1.1))), ...[0.3, 11.5, 22.8].map((x) => box(x, 4.2, 0.5, 11, 0.5, "trimWhite"))] },
  extra: { windows: FLOORS.flatMap((y) => [38, 43.5, 49, 54.5, 60, 65.5, 71, 76.5, 82].map((at) => ({ u: 142.1, at, face: "W" as const, x: 0, y: y + 0.2, w: 2.0, h: 2.0, cols: 2, panes: "pane" as const, frame: "iron" as const, trim: 0.08 }))) },
  note: "Four storeys, 101 flats, opened about 2017. Taco Mama is at 1612 and Regions at 1624; the Urban Juicer was announced here and is not confirmed for 2026; South Boutique (1614) closed",
};

// Belmont United Methodist Church: grey limestone, the sanctuary behind arched windows with its temple front on Acklen, and a second small temple front on 21st.
const nave = [10.1, 12.9, 15.7, 18.4, 20.95].map((x): Win => ({ x, y: 3.2, w: 1.5, h: 6.2, arch: 0.75, round: true, cols: 2, panes: "grid", frame: "iron", trim: 0.2 }));
const umcDoors = [{ x: 7.85, w: 1.2, h: 2.4, name: "Belmont United Methodist Church" }];
const belmontUmc: Lot = {
  id: "way/1132353495", name: "Belmont United Methodist Church", side: "S", u: [-136.4, -114.4], front: 24.05, depth: 86.9, frontDepth: 26.6, height: 12.3, wall: "stone",
  blocks: [{ x: [0, 6.8], back: [-1.6, 2], top: 9.1, wall: "stone" }, { x: [22, 26.6], back: [1.2, 26.6], top: 9.0, wall: "stone" }, { x: [26.6, 44], back: [-6.05, 26.6], top: 11.4, wall: "stone" }, { x: [22.6, 39.3], back: [26.6, 74], top: 11.1, wall: "stone" }, { x: [5.3, 22.6], back: [31.6, 48.7], top: 8.0, wall: "stone" }, { x: [39.3, 45], back: [35, 47.7], top: 11.8, wall: "stone" }, { x: [6.8, 46.6], back: [74, 86.9], top: 8.0, wall: "stone" }],
  outline: [[-158.4, 50.2], [-158.4, 18], [-141, 18], [-141, 25.2], [-136.4, 25.2], [-136.4, 24.05], [-121.2, 24.05], [-121.2, 22.45], [-114.4, 22.45], [-114.4, 50.9], [-137, 50.7], [-137, 55.7], [-119.6, 55.9], [-119.7, 72.8], [-136.7, 72.6], [-137, 98.4], [-121.2, 98.6], [-121.4, 110.9], [-161, 110.4], [-160.8, 97.2], [-153.9, 97.3], [-153.7, 71.8], [-159.4, 71.8], [-159.3, 59.3], [-153.8, 59.4], [-153.7, 50.3]],
  windows: nave,
  ops: [
    ...houseRoof(-2.9, 22, 12.35, 1.6, 25.4, 3.1, "wood", "stone", 0.3), ...hoods(nave, "trimCream", 0.24, 0.14), ...nave.map((w): Op => box(w.x, 10.1, 0.8, 0.8, 0.12, "trimCream")), ...[8.8, 11.5, 14.3, 17.05, 19.65, 21.8].map((x) => box(x, 1.4, 0.45, 9.7, 0.22, "stone")), box(14.4, 0, 15.2, 1.3, 0.3, "stone"), cornice(11.3, "stone", 0.9, 0.7, 24, 6.9, 22), box(14.6, 12.2, 15, 1.1, 0.2, "stone"),
    { k: "poly", pts: [[13.2, 13.3], [17.2, 13.3], [16.6, 14.0], [15.2, 14.6], [13.8, 14.0]], out: 0.3, thick: 0.5, tone: "stone" }, bar(3.4, 9.0, 6.9, 0.35, 1.8, "stone", 0.3),
    // the hall with its own columned front on 21st Avenue
    ...peak(35.3, 11.4, 17.4, 2.1, 6.0, 32.6, "slate", "stone", 0.3), ...peak(33.5, 9.9, 13.4, 2.3, 9.4, 3.8, "stone", "trimCream", 0.35, 0.3), { k: "unit", x: 33.5, y: 8.9, back: -7.7, w: 13.6, h: 1.0, d: 3.6, tone: "stone" }, ...[28, 31.5, 35.5, 39].flatMap((x): Op[] => [{ k: "tank", x, y: 1.4, back: -8.7, r: 0.52, top: 0.44, h: 7.5, tone: "trimCream" }, bar(x, 1.35, 1.3, 0.3, 9.4, "stone", 1.3), bar(x, 8.6, 1.2, 0.34, 9.3, "stone", 1.2)]), ...[0, 1, 2].map((i): Op => ({ k: "unit", x: 33.5, y: -0.6, back: -7.9 - i * 0.45, w: 13.6 + i * 0.4, h: 2.0 - i * 0.3, d: 3.6, tone: "concrete" })),
    { k: "unit", x: 28.6, y: 8, back: 26.4, w: 1.7, h: 12.7, d: 1.7, tone: "concrete" }, plant(31, 11.1, 40, 2.4), plant(34, 11.1, 58, 2.4), plant(14, 8, 40, 2.6)],
  doors: umcDoors, signs: [],
  flank: { at: "left", windows: [{ x: 6.6, y: 1.6, w: 1.5, h: 4.4, arch: 0.6, round: true, cols: 2, panes: "grid", frame: "iron" }, { x: 18.8, y: 1.6, w: 1.5, h: 4.4, arch: 0.6, round: true, cols: 2, panes: "grid", frame: "iron" }], doors: [{ x: 12.7, w: 2.2, h: 2.8, name: "Belmont United Methodist Church" }],
    ops: [...[4, 7.45, 10.9, 14.5, 17.95, 21.4].flatMap((x): Op[] => [{ k: "tank", x, y: 0.2, back: -2.35, r: 0.52, top: 0.44, h: 10.7, tone: "trimCream" }, bar(x, 10.8, 1.2, 0.35, 2.95, "stone", 1.2), bar(x, -0.6, 1.3, 1.0, 3.0, "stone", 1.3)]), { k: "unit", x: 12.7, y: 11.15, back: -1.45, w: 20.4, h: 1.25, d: 2.9, tone: "stone" }, ...[0, 1, 2].map((i): Op => ({ k: "unit", x: 12.7, y: -1.3, back: -1.6 - i * 0.5, w: 20.4 + i * 0.4, h: 1.4 - i * 0.2, d: 3.4, tone: "concrete" })), box(12.7, 2.95, 3.0, 0.4, 0.3, "trimCream")],
    signs: [{ x: 12.7, y: 11.4, w: 14, h: 0.72, lines: ["BELMONT UNITED METHODIST CHURCH"], bg: "transparent", ink: "#4a463e", out: 2.96, neon: 0 }] },
  extra: {
    windows: [...[[-116.2, 6.2], [-119.2, 6.8], [-119.2, 3.2]].map(([u, y]) => ({ u: u!, at: 22.45, face: "N" as const, x: 0, y: y!, w: 1.0, h: 1.7, cols: 1, panes: "sash" as const, frame: "iron" as const })), ...[-143.4, -145.7, -150.1, -152.4].map((u) => ({ u, at: 18, face: "N" as const, x: 0, y: 3.3, w: 1.2, h: 4.4, cols: 2, panes: "grid" as const, frame: "iron" as const })), ...[1.4, 4.9].flatMap((y) => [58.5, 61.5, 64.5, 67.5, 70.5].map((at) => ({ u: -119.7, at, face: "E" as const, x: 0, y, w: 1.3, h: 1.9, cols: 2, panes: "sash" as const, frame: "white" as const }))), ...[1.6, 5, 8.2].flatMap((y) => [76, 80, 84, 88, 92, 95.5].map((at) => ({ u: -137, at, face: "E" as const, x: 0, y, w: 1.4, h: 1.8, cols: 2, panes: "sash" as const, frame: "white" as const }))), ...[1.6, 4.8].flatMap((y) => [103, 107].map((at) => ({ u: -121.2, at, face: "E" as const, x: 0, y, w: 1.4, h: 1.8, cols: 2, panes: "sash" as const, frame: "white" as const })))],
    doors: [{ u: -116.2, at: 22.45, face: "N", x: 0, w: 1.4, h: 2.4, y: -0.35 }, { u: -147.9, at: 18, face: "N", x: 0, w: 2.0, h: 2.7, y: 1.45 }],
  },
  note: "2007 Acklen. The sanctuary stands 2 m further back here than in life, which keeps the lawn: the kit paves the yard of anything nearer than 24 m",
};

// ---------------------------------------------------------------------------------------------------------------- 21st Avenue South, west side

// Hill Center Acklen, one building of 2014 in three parts: white stucco at Acklen, low shops in the middle, a brick tower at the alley.
const slope = (x: number, y: number, w: number): Op => awning(x, y, w, "tan", 0.9, 1.0);
const jeniDoors = [{ x: 3.4, w: 1.6, h: 2.5, name: "Jeni's Splendid Ice Creams" }, { x: 11.2, w: 1.5, h: 2.5, name: "Barista Parlor" }];
const jenis: Lot = {
  follow: true, id: "strip/21st-1819", name: "Jeni's Splendid Ice Creams", side: "N", u: [-102.4, -88.5], front: -10.4, depth: 62.6, frontDepth: 4.4, height: 9.4, wall: "stone",
  blocks: [{ x: [0, 7.6], back: [4.4, 16], top: 12.4, wall: "stone" }, { x: [7.6, 13.9], back: [1.2, 16], top: 11.6, wall: "stone" }, { x: [0, 13.9], back: [16, 62.6], top: 13.3, wall: "stone" }],
  ...join(shopfront(13.9, 3.7, "trimWhite", 2, jeniDoors, { x0: 0.6, x1: 7.2, base: 0.5 }), shopfront(13.9, 3.7, "trimWhite", 2, jeniDoors, { x0: 8, x1: 13.5, base: 0.5 }), { windows: [...[1.35, 3.1].flatMap((x): Win[] => [{ x, y: 5.2, w: 1.3, h: 1.0, cols: 2, panes: "pane", frame: "iron" }, { x, y: 8.0, w: 1.3, h: 0.5, cols: 1, panes: "pane", frame: "iron" }]), { x: 6.0, y: 5.3, w: 1.6, h: 1.5, cols: 3, panes: "grid", frame: "iron" }, { x: 11.7, y: 5.2, w: 1.7, h: 1.7, cols: 2, panes: "grid", frame: "iron" }, { x: 11.7, y: 7.5, w: 1.7, h: 1.4, cols: 2, panes: "grid", frame: "iron" }, { x: 5.4, y: 9.6, w: 1.0, h: 2.2, cols: 1, panes: "pane", frame: "iron", deep: -4.4 }, { x: 6.7, y: 10.4, w: 0.8, h: 1.2, cols: 1, panes: "pane", frame: "iron", deep: -4.4 }],
    ops: [box(3.8, 3.7, 7.6, 1.05, 0.2, "trimWhite"), box(10.75, 3.7, 6.3, 1.05, 0.14, "stone"), box(2.2, 9.3, 4.3, 0.5, 0.18, "trimWhite"), slope(1.35, 6.3, 1.6), slope(3.1, 6.3, 1.6), box(4.55, 4.75, 0.3, 4.6, 0.2, "stone"), box(7.6, 0, 0.5, 9.5, 0.3, "stone"), { k: "deck", x0: 4.6, x1: 7.4, from: 0.4, to: 4.2, y: 9.42, tone: "stone", rail: "ink" }, plant(5.6, 12.4, 9), plant(10.6, 11.6, 6, 2.6, 1.2), plant(6, 13.3, 26), plant(8, 13.3, 40, 2.4)] }),
  doors: jeniDoors,
  signs: [{ x: 3.7, y: 3.82, w: 5.2, h: 0.78, lines: ["JENI'S SPLENDID"], bg: "transparent", ink: "#c8301f", tube: "#ff5a3c", out: 0.26, neon: 0.8 }, { x: 10.75, y: 3.85, w: 4.4, h: 0.72, lines: ["BARISTA PARLOR"], bg: "#1a1b1d", ink: "#f2ead6", out: 0.2, neon: 0.5 }],
  flank: { at: "left", windows: [{ x: 2.2, y: 5.2, w: 1.5, h: 1.8, cols: 2, panes: "grid", frame: "iron" }, ...[5.2, 8.8].flatMap((y) => [6.6, 10.4, 19, 25, 31, 37, 43, 49, 55, 60].map((x): Win => ({ x, y, w: 1.5, h: 1.8, cols: 2, panes: "grid", frame: "iron" }))), { x: 2.2, y: 0.5, w: 2.8, h: 2.8, cols: 2, panes: "pane", frame: "iron" }, { x: 6.8, y: 0.5, w: 2.8, h: 2.8, cols: 2, panes: "pane", frame: "iron" }], ops: [box(31.3, 3.7, 62.6, 0.5, 0.16, "trimWhite"), ...[16, 28, 40, 52].map((x) => box(x, 0, 0.6, 12.9, 0.3, "trimWhite"))] },
  note: "Jeni's at 1819 is the red lettering in the photo. Barista Parlor's exact door, and whether it is still open, is not confirmed; 1817 is listed to let",
};
const hcDoors = [{ x: 3.6, w: 1.5, h: 2.5, name: "To let (1817)" }, { x: 11.2, w: 1.5, h: 2.5, name: "Nash Collection" }, { x: 19.2, w: 1.5, h: 2.5, name: "Hill Center shop (1813)" }];
const hillCenter: Lot = {
  follow: true, id: "strip/21st-1815", name: "Nash Collection", side: "N", u: [-88.5, -64.4], front: -10.4, depth: 62.7, frontDepth: 16.6, height: 9.2, wall: "stone",
  blocks: [{ x: [0, 24.1], back: [51.6, 62.7], top: 13.4, wall: "stone" }],
  ...join(...[[0.6, 7.4], [8.5, 14.9], [16, 23.6]].map(([x0, x1]) => shopfront(24.1, 3.7, "ink", 2, hcDoors, { x0, x1, base: 0.45 })), { windows: [{ x: 5.6, y: 5.6, w: 1.7, h: 1.5, cols: 3, panes: "grid", frame: "iron" }, ...[2.4, 9.7, 13.6].map((x): Win => ({ x, y: 5.4, w: 1.9, h: 1.1, cols: 3, panes: "grid", frame: "iron" })), { x: 16.8, y: 5.3, w: 1.0, h: 2.2, cols: 1, panes: "pane", frame: "iron" }, { x: 19.8, y: 5.5, w: 1.6, h: 1.5, cols: 2, panes: "grid", frame: "iron" }, { x: 23, y: 5.5, w: 1.6, h: 1.5, cols: 3, panes: "grid", frame: "iron" }],
    ops: [box(12.05, 3.7, 24.1, 1.25, 0.9, "trimCream"), ...[2.4, 9.7, 13.6].map((x) => slope(x, 6.6, 2.2)), ...[4.1, 7.7, 15.6, 18, 21.8].map((x) => box(x, 4.95, 0.35, 4.4, 0.24, "stone")), box(12.05, 9.1, 24.2, 0.4, 0.26, "trimWhite"), ...[7.95, 15.45].map((x) => box(x, 0, 0.8, 3.7, 0.3, "trimCream")), plant(6, 9.2, 8), plant(9, 9.2, 6), plant(15, 9.2, 9, 1.0, 1.4, 1.0), plant(21, 9.2, 10, 2.4)] }),
  doors: hcDoors,
  signs: [{ x: 11.7, y: 3.95, w: 5.0, h: 0.75, lines: ["NASH COLLECTION"], bg: "#f3ede0", ink: "#1d1c1a", out: 0.96, neon: 0.5 }, { x: 3.8, y: 3.95, w: 4.2, h: 0.75, lines: ["TO LET", "THE SMELL OF COFFEE STAYS"], bg: "#f3ede0", ink: "#6b6256", out: 0.96, neon: 0 }, { x: 19.6, y: 3.95, w: 4.2, h: 0.75, lines: ["VILLAGE GOODS"], bg: "#f3ede0", ink: "#3c4a3a", out: 0.96, neon: 0.3 }],
  note: "1815 Nash Collection is listed. 1813 (Native + Nomad) closed and 1817 is to let, so those two signs are generic",
};
const dogDoors = [{ x: 6.8, w: 1.8, h: 2.5, name: "Double Dogs" }];
const doubleDogs: Lot = {
  follow: true, id: "strip/21st-1807", name: "Double Dogs", side: "N", u: [-64.4, -55.1], front: -10.4, depth: 62.7, frontDepth: 16, height: 12.4, wall: "red",
  blocks: [{ x: [0, 9.3], back: [16, 62.7], top: 13.7, wall: "red" }],
  ...join(shopfront(9.3, 3.8, "ink", 3, dogDoors, { x0: 0.4, x1: 8.95, base: 0.5 }), { windows: [...[5.3, 8.7].map((y): Win => ({ x: 2.6, y, w: 1.8, h: 2.5, cols: 2, panes: "grid", frame: "iron", trim: 0.1 })), { x: 7.15, y: 5.6, w: 3.2, h: 1.7, cols: 4, panes: "grid", frame: "iron", trim: 0.1 }, { x: 7.1, y: 9.2, w: 2.9, h: 2.2, cols: 3, panes: "pane", frame: "iron", trim: 0.1 }],
    ops: [box(7.2, 5.4, 4.1, 3.2, 0.16, "trimWhite"), box(7.2, 8.6, 4.1, 3.6, 0.1, "stone"), box(2.6, 7.95, 1.9, 0.5, 0.1, "stone"), box(7.2, 3.85, 4.2, 1.45, 0.24, "brown"), box(2.6, 12.3, 5.2, 0.45, 0.18, "stone"), box(7.2, 12.2, 4.3, 0.5, 0.9, "trimWhite"), bar(7.2, 8.55, 4.2, 0.2, 1.2, "trimWhite", 1.2), bar(7.2, 9.6, 4.2, 0.08, 1.2, "ink", 0.08), ...[5.3, 6.25, 7.2, 8.15, 9.1].map((x) => bar(x, 8.75, 0.06, 0.9, 1.2, "ink", 0.06)), awning(2.6, 2.9, 4.6, "ink", 1.2, 0.7), plant(4, 12.5, 7, 2.4), plant(5, 13.7, 24, 3, 1.4), plant(4, 13.7, 40)] }),
  doors: dogDoors, signs: [{ x: 7.2, y: 3.95, w: 3.8, h: 1.2, lines: ["DOUBLE DOGS", "CHOW HOUSE"], bg: "#1a1512", ink: "#fbf6ea", tube: "#ffb347", out: 0.3, neon: 0.9 }],
  flank: { at: "right", windows: [...[5.3, 8.9].flatMap((y) => row(1, 62, 13, y, 1.6, 2.0, { cols: 2, panes: "grid", frame: "iron" })), { x: 4, y: 0.6, w: 4.4, h: 2.8, cols: 3, panes: "pane", frame: "iron" }], ops: [box(8, 12.3, 16, 0.45, 0.18, "stone"), box(39.3, 4.8, 46.6, 8.8, 0.08, "stone")] },
};

const hopUp = [2.5, 5.8, 8.9, 12.1].map((x): Win => ({ x, y: 5.9, w: 1.25, h: 1.7, cols: 2, panes: "sash", frame: "iron", trim: 0.1 }));
const hopDoors = [{ x: 7.3, w: 1.9, h: 2.5, name: "Hopdoddy Burger Bar" }];
const diamond = (x: number, y: number, w: number, h: number, out: number, tone: Tone): Op => ({ k: "poly", pts: [[x - w / 2, y], [x, y - h / 2], [x + w / 2, y], [x, y + h / 2]], out, thick: 0.08, tone });
const hopdoddy: Lot = {
  follow: true, id: "strip/21st-1805", name: "Hopdoddy Burger Bar", side: "N", u: [-49.5, -35], front: -10.3, depth: 39, height: 9.2, wall: "red",
  windows: [...hopUp, { x: 3.4, y: 0.8, w: 4.6, h: 2.5, cols: 4, panes: "pane", frame: "iron" }, { x: 11.2, y: 0.8, w: 4.6, h: 2.5, cols: 4, panes: "pane", frame: "iron" }],
  ops: [...hoods(hopUp, "red", 0.2, 0.1), ...sills(hopUp, "stone"), ...[2.5, 5.8, 8.9, 12.1].flatMap((x) => [diamond(x, 4.85, 2.5, 1.5, 0.1, "trimWhite"), diamond(x, 4.85, 1.75, 1.05, 0.13, "red"), diamond(x, 4.85, 0.95, 0.56, 0.16, "trimWhite")]), box(7.25, 9.1, 14.6, 0.55, 0.2, "red"), box(7.25, 9.6, 14.7, 0.14, 0.28, "ink"), box(0.35, 0, 0.7, 9.1, 0.2, "red"), box(14.15, 0, 0.7, 9.1, 0.2, "red"),
    // the covered patio
    awning(7.25, 2.9, 13.4, "ink", 2.2, 0.85), ...posts([0.9, 5.3, 9.3, 13.6], -0.3, 3.3, 2.1, "ink", 0.16), bar(3.1, -0.3, 4.3, 1.2, 2.1, "ink", 0.06), bar(11.45, -0.3, 4.2, 1.2, 2.1, "ink", 0.06), plant(4, 9.2, 10, 2.2), plant(5, 9.2, 24, 3, 1.5, 2), plant(9, 9.2, 27, 3.2, 1.6, 2.2), plant(11, 9.2, 21, 2.4), plant(8, 9.2, 33, 2.8)],
  doors: hopDoors, signs: [{ x: 7.25, y: 2.94, w: 5.4, h: 0.5, lines: ["HOPDODDY BURGER BAR"], bg: "#15161a", ink: "#a8d34a", tube: "#c8ff5a", out: 2.26, neon: 0.9 }],
  flank: { at: "right", windows: [], ops: [box(19.5, 6.1, 38, 2.7, 0.1, "ink"), box(19.5, 9.1, 39, 0.5, 0.18, "red")], signs: [{ x: 14.4, y: 6.3, w: 16.6, h: 2.3, lines: ["HOPE"], bg: "#1a1410", ink: "#e39a24", out: 0.16, neon: 0.3 }] },
  note: "1805. Two brick diamonds and two windows show in the photo, the other two are behind a tree and mirrored",
};
const altarDoors = [{ x: 6.6, w: 1.8, h: 2.5, name: "Altar'd State" }];
const altard: Lot = {
  follow: true, id: "strip/21st-1803", name: "Altar'd State", side: "N", u: [-35, -21.2], front: -10.3, depth: 39, height: 5.2, wall: "white",
  ...join(shopfront(13.8, 3.6, "ink", 4, altarDoors, { x0: 0.95, x1: 12.75, base: 0.45 }), { ops: [box(0.45, 0, 0.9, 6.1, 0.3, "trimWhite"), box(13.3, 0, 1.0, 6.1, 0.3, "trimWhite"), box(6.85, 3.6, 11.9, 2.4, 0.12, "trimWhite"), box(6.9, 5.95, 13.9, 0.25, 0.3, "trimWhite"), ...Array.from({ length: 6 }, (_, i): Op => ({ k: "arch", x: 2.6 + i * 1.7, y: 4.1, w: 2.6, band: 0.12, out: 0.2, tone: "stone", flat: 0.35 })),
    { k: "tank", x: 9, y: 5.2, back: 16, r: 3.1, h: 0.9, tone: "trimWhite" }, plant(7, 5.2, 9, 2), plant(4, 5.2, 21), plant(10, 5.2, 28, 2.6)] }),
  doors: altarDoors, signs: [{ x: 6.85, y: 2.98, w: 4.6, h: 0.56, lines: ["ALTAR'D STATE"], bg: "#1b1a18", ink: "#f3ede0", out: 0.3, neon: 0.5 }], note: "1803 is listed as Altar'd State, not confirmed for 2026. The plaster arches are the photo",
};
const saleDoors = [{ x: 5.4, w: 1.4, h: 2.4, name: "Posh sale room" }];
const poshSale: Lot = {
  follow: true, id: "strip/21st-1801b", name: "Posh sale room", side: "N", u: [-21.2, -14.2], front: -10.3, depth: 39, height: 4.9, wall: "white",
  ...join(shopfront(7, 3.4, "ink", 3, saleDoors, { x0: 0.4, x1: 6.7, base: 0.4 }), { ops: [box(3.5, 3.4, 7, 2.5, 0.12, "trimWhite"), box(3.5, 5.85, 7.1, 0.2, 0.22, "stone"), plant(4, 4.9, 22, 3, 1.4, 2.4), plant(3, 4.9, 12)] }), doors: saleDoors,
  signs: [{ x: 3.5, y: 4.0, w: 4.0, h: 0.8, lines: ["THE SALE ROOM"], bg: "transparent", ink: "#1b1b1b", out: 0.18, neon: 0.2 }], note: "The low white front between Altar'd State and Posh. Posh's sale room is in the listings, that it is this door is a guess",
};
const poshWin = [2.0, 5.7].map((x): Win => ({ x, y: 5.7, w: 1.6, h: 1.6, cols: 2, panes: "grid", frame: "iron", trim: 0.12 }));
const poshDoors = [{ x: 3.85, w: 1.7, h: 2.5, name: "Posh Boutique" }];
const posh: Lot = {
  follow: true, id: "strip/21st-1801", name: "Posh Boutique", side: "N", u: [-14.2, -6.5], front: -10.6, depth: 38.6, frontDepth: 16.8, height: 8.8, wall: "white",
  blocks: [{ x: [0, 7.7], back: [16.8, 38.6], top: 6.2, wall: "white" }],
  ...join(shopfront(7.7, 3.7, "ink", 3, poshDoors, { x0: 0.3, x1: 7.4, base: 0.4 }), { windows: poshWin, ops: [...sills(poshWin, "trimWhite"), ...[2.0, 5.7].map((x) => box(x, 7.75, 1.2, 0.55, 0.08, "steel")), box(3.85, 8.75, 7.8, 0.3, 0.12, "trimWhite"), awning(3.85, 2.95, 7.0, "ink", 1.0, 0.6), plant(4, 6.2, 26, 2.2)] }),
  doors: poshDoors, signs: [{ x: 4.4, y: 4.35, w: 3.2, h: 0.95, lines: ["POSH"], bg: "transparent", ink: "#141414", out: 0.1, neon: 0.4 }],
  // the dragon of 1995 along Belcourt
  flank: { at: "right", windows: [{ x: 2.0, y: 0.6, w: 2.4, h: 2.8, cols: 2, panes: "pane", frame: "iron" }], ops: [
    box(10.6, 0, 12.2, 5.4, 0.07, "teal"), box(27.6, 0, 21.4, 3.9, 0.07, "teal"), box(10.6, 0, 12.2, 1.3, 0.1, "turf"), box(27.6, 0, 21.4, 1.0, 0.1, "turf"), ...[[7.2, 3.4], [11, 3.0], [14.8, 3.2], [21, 2.6], [25.5, 2.6], [30, 2.4]].flatMap(([x, w]): Op[] => [{ k: "arch", x: x!, y: 1.1, w: w!, band: 1.0, out: 0.13, tone: "mint" }, { k: "arch", x: x!, y: 1.1, w: w! - 0.5, band: 0.3, out: 0.15, tone: "rose" }]),
    ...[7.2, 11, 14.8].flatMap((x, i): Op[] => [-0.6, 0, 0.6].map((d): Op => ({ k: "poly", pts: [[x + d - 0.24, 2.95 - Math.abs(d) * 0.4 - i * 0.1], [x + d + 0.24, 2.95 - Math.abs(d) * 0.4 - i * 0.1], [x + d, 3.6 - Math.abs(d) * 0.4 - i * 0.1]], out: 0.14, thick: 0.06, tone: "awningRed" }))),
    { k: "poly", pts: [[4.7, 2.5], [5.3, 1.9], [6.4, 2.1], [6.6, 3.0], [5.9, 3.7], [5.0, 3.4]], out: 0.16, thick: 0.08, tone: "mint" }, { k: "poly", pts: [[5.0, 3.35], [5.35, 3.4], [5.0, 4.0]], out: 0.17, thick: 0.08, tone: "yellow" }, { k: "poly", pts: [[5.6, 3.55], [5.95, 3.5], [5.95, 4.2]], out: 0.17, thick: 0.08, tone: "yellow" }, box(5.5, 2.95, 0.26, 0.26, 0.19, "trimWhite"), box(5.5, 3.0, 0.12, 0.14, 0.21, "ink"), { k: "poly", pts: [[33.5, 1.2], [37.6, 2.8], [37.9, 1.9], [34.2, 0.9]], out: 0.13, thick: 0.06, tone: "mint" }],
    signs: [{ x: 9.6, y: 5.9, w: 12.6, h: 1.9, lines: ["HILLSBORO VILLAGE", "EST 1928"], bg: "transparent", ink: "#1b1b1b", out: 0.1, neon: 0.2 }] },
  note: "1801. The dragon is a simple drawing of the mural that David Glick and Adam Randolph painted in 1995, not a copy",
};

const cuRib = [[2.4, 3.2], [7.05, 3.9], [12.2, 4.0], [17.4, 3.9], [22.65, 3.9], [27.85, 3.9]].flatMap(([x, w]) => [0.9, 4.6, 8.3, 12.0].map((y): Win => ({ x: x!, y, w: w!, h: 1.75, cols: 4, panes: "pane", frame: "iron", trim: 0.08 })));
const cuDoors = [{ x: 14.8, w: 2.0, h: 2.5, name: "Cornerstone Financial Credit Union" }];
const cornerstone: Lot = {
  follow: true, id: "way/544397702", name: "Cornerstone Financial Credit Union", side: "N", u: [57.9, 94.1], front: -11.4, depth: 20.1, height: 14.6, wall: "stone",
  blocks: [{ x: [8.7, 26], back: [4.6, 14.6], y0: 14.6, top: 18.8, wall: "stone" }, { x: [31.4, 36.2], back: [-1.2, 4.4], top: 16.3, wall: "stone" }],
  windows: cuRib, doors: cuDoors,
  ops: [...[0.3, 4.55, 9.6, 14.8, 20, 25.3, 30.4].map((x) => box(x, 0, 0.75, 14.7, 0.4, "trimWhite")), ...[2.85, 6.55, 10.25, 13.95].map((y) => box(15.4, y, 30, 0.95, 0.2, "trimCream")), box(15.4, 14.55, 30.8, 0.85, 0.55, "trimWhite"), box(15.4, 0, 30, 0.8, 0.24, "red"), ...[2.4, 7.05, 12.2, 17.4, 22.65, 27.85].map((x) => box(x, 2.7, 3.8, 0.55, 0.26, "red")),
    { k: "gable", x: 33.8, y: 16.3, w: 6.4, h: 2.9, depth: 6.8, tone: "copperRed", back: -1.6 }, bar(33.8, 1.0, 1.6, 13.0, 1.3, "ink", 0.14), ...[31.65, 35.95].map((x) => bar(x, 0, 0.5, 16.2, 1.36, "trimWhite", 0.3)), bar(33.8, 15.4, 5.0, 0.8, 1.5, "trimWhite", 0.34), bar(14.8, -0.6, 4.4, 0.62, 3.0, "concrete", 2.9), awning(14.8, 2.9, 4.4, "copperRed", 1.6, 0.7), plant(28.8, 14.7, 9, 1.4, 2.0)],
  signs: [{ x: 14.8, y: 2.92, w: 4.0, h: 0.26, lines: ["CORNERSTONE"], bg: "transparent", ink: "#ffffff", out: 1.66, neon: 0.2 }, { x: 33.8, y: 14.2, w: 3.2, h: 0.9, lines: ["CORNERSTONE", "CREDIT UNION"], bg: "#f4f2ea", ink: "#1f3f77", out: 1.44, neon: 0.4 }],
  flank: { at: "right", windows: [4.6, 8.3, 12.0].flatMap((y) => [7.6, 12.2, 16.8].map((x): Win => ({ x, y, w: 1.5, h: 1.9, cols: 1, panes: "pane", frame: "iron" }))), ops: [box(12.4, 14.55, 15.6, 0.85, 0.45, "trimWhite")] },
  note: "The site has been for sale since November 2025. The entrance is behind a tree, its place is a guess",
};

const bankDoors = [{ x: 7.7, w: 1.9, h: 2.4, name: "Truist" }];
const truist: Lot = {
  id: "way/544658930", name: "Truist", side: "N", u: [166.8, 182.3], front: -11, depth: 28, height: 4.6, wall: "stone",
  blocks: [{ x: [3.4, 11.7], back: [1.2, 25.6], top: 6.8, wall: "stone" }],
  ...join(shopfront(15.5, 3.4, "steel", 6, bankDoors, { x0: 0.6, x1: 14.9, base: 0.5 }), { ops: [box(7.75, 3.4, 15.5, 1.35, 0.6, "stone"), box(7.75, 4.65, 15.7, 0.2, 0.75, "steel"), { k: "unit", x: 7.55, y: 6.8, back: 13.4, w: 8.9, h: 0.3, d: 25, tone: "steel" }, ...[1.6, 13.9].map((x): Op => ({ k: "unit", x, y: 4.6, back: 13, w: 3.0, h: 0.2, d: 25, tone: "roofTin" })), plant(13.6, 4.7, 8, 1.8, 1.4, 3)] }), doors: bankDoors,
  signs: [{ x: 7.75, y: 3.65, w: 4.4, h: 0.85, lines: ["TRUIST"], bg: "transparent", ink: "#4a2a6b", tube: "#b89af0", out: 0.66, neon: 0.8 }],
  flank: { at: "right", windows: [3.6, 8.4, 13.2, 18].map((x): Win => ({ x, y: 0.7, w: 3.2, h: 2.4, cols: 2, panes: "pane", frame: "iron" })), ops: [box(14, 3.4, 28, 1.35, 0.4, "stone")] },
  note: "Truist's Hillsboro Village branch is at 1605. The front was under trees in the photos, so glass and door are guesses; the low wings round a taller flat roof are measured",
};

export const VILLAGE: Strip = {
  id: "Village", name: "Hillsboro Village", frame: { grid: 5.9, x: 175, z: -1282, curb: () => 6.4 },
  lots: [belmontUmc, garage, nigels, apparel, beeCharmer, fido, shop1808, shop1806, spice, ruby, villageCenter, endTower, village21, jenis, hillCenter, doubleDogs, hopdoddy, altard, poshSale, posh, cornerstone, truist],
  replaces: ["relation/15320807", "way/681694335", "way/681694331", "way/681694328"],
  ground: [
    { id: "behind-fido", kind: "road", ring: [[-54, 33.4], [-33, 33.4], [-33, 32], [-11.5, 32], [-11.5, 36.2], [20.4, 36.2], [20.4, 43.5], [2, 43.5], [2, 71], [-54, 71]] },
    { id: "brick-court", kind: "plaza", ring: [[2, 43.5], [20.4, 43.5], [20.4, 72], [2, 72]] },
    { id: "behind-pancakes", kind: "road", ring: [[35.8, 38.4], [92, 38.4], [92, 78], [35.8, 78]] },
    { id: "filling-station", kind: "plaza", ring: [[-86.6, 10.2], [-64.4, 10.2], [-64.4, 25.3], [-71.1, 25.3], [-71.1, 51], [-86.6, 51]] },
    { id: "credit-union-lot", kind: "road", ring: [[66, -36.5], [92, -36.5], [92, -106], [66, -106]] },
    { id: "truist-lot", kind: "road", ring: [[184, -11.6], [203.5, -11.6], [203.5, -60], [184, -60]] },
  ],
  cars: [
    { from: [-51.5, 44], to: [-1, 44], turn: 90, skip: [2, 4, 5, 9, 13, 16] }, { from: [-51.5, 49.4], to: [-1, 49.4], turn: 90, skip: [0, 4, 5, 7, 11, 12, 15] }, { from: [-50, 67.6], to: [-2, 67.6], turn: 90, skip: [3, 6, 10, 14] },
    { from: [4.2, 39.2], to: [18.8, 39.2], turn: 90, skip: [3] }, { from: [39, 50], to: [89, 50], turn: 90, skip: [6, 13] }, { from: [39, 55.4], to: [89, 55.4], turn: 90, skip: [3, 10, 16] }, { from: [42, 74.4], to: [88, 74.4], turn: 90, skip: [2, 3, 8, 12] },
    { from: [70, -44], to: [70, -100], turn: 0, skip: [0, 1, 3, 4, 6, 7, 8, 10, 12, 13, 15, 16, 18] }, { from: [88.6, -44], to: [88.6, -100], turn: 0, skip: [1, 2, 3, 5, 6, 8, 9, 11, 12, 13, 14, 16, 17, 19] }, { from: [186, -57], to: [200.5, -57], turn: 90, skip: [2, 4] },
  ],
};
// paved: false keeps the lawns in front of the houses, the sidewalks here are on the map already.
export const BELCOURT: Strip = {
  id: "Belcourt", name: "Belcourt Avenue", frame: { grid: 96.5, x: 100, z: -1273, curb: () => 3, paved: false },
  lots: [cottage, white2129, onlyChicken, house2125, slice, meet, sushi, dumpling, salty, belcourt2111, childCare, offices, homeCare], replaces: [],
  ground: [
    { id: "theatre-lot", kind: "road", ring: [[-46.8, -8.4], [-4.8, -8.4], [-4.8, -17.2], [3.2, -17.2], [3.2, -50], [-46.8, -50]] }, { id: "theatre-trees", kind: "plaza", ring: [[-4.8, -8.4], [3.2, -8.4], [3.2, -17.2], [-4.8, -17.2]] },
    { id: "home-care-front", kind: "road", ring: [[-76, -8.2], [-47.4, -8.2], [-47.4, -14.6], [-76, -14.6]] }, { id: "home-care-walk", kind: "plaza", ring: [[-75.4, -14.6], [-47.4, -14.6], [-47.4, -16.2], [-75.4, -16.2]] },
    { id: "office-east", kind: "road", ring: [[-103.6, -12], [-91.2, -12], [-91.2, -34], [-103.6, -34]] }, { id: "office-west", kind: "road", ring: [[-149.6, -11.4], [-132.6, -11.4], [-132.6, -33.6], [-149.6, -33.6]] },
    { id: "salty-rear", kind: "road", ring: [[-82, 34], [-36.4, 34], [-36.4, 50], [-82, 50]] }, { id: "meet-apron", kind: "plaza", ring: [[-94, 8.9], [-84, 8.9], [-84, 13.2], [-94, 13.2]] },
    { id: "apron-2129", kind: "plaza", ring: [[-154.2, 8.9], [-145.3, 8.9], [-145.3, 14], [-154.2, 14]] }, { id: "stalls-2129", kind: "road", ring: [[-154.2, 14], [-145.3, 14], [-145.3, 19.6], [-154.2, 19.6]] }, { id: "lot-2133", kind: "road", ring: [[-189, 9], [-175, 9], [-175, 24.2], [-189, 24.2]] },
  ],
  cars: [
    { from: [-43.4, -13], to: [-43.4, -46], turn: 0, skip: [0, 1, 3, 4, 5, 7, 8, 10] }, { from: [-31.6, -20], to: [-31.6, -46], turn: 0, skip: [0, 2, 3, 5, 6, 8] }, { from: [-26.2, -20], to: [-26.2, -46], turn: 0, skip: [1, 2, 3, 4, 6, 7] }, { from: [-11.4, -21], to: [-11.4, -46], turn: 0, skip: [0, 1, 3, 4, 6, 8] },
    { from: [-71.5, -12], to: [-55, -12], every: 3.3, turn: 90, skip: [1, 3, 4] }, { from: [-100.6, -15], to: [-100.6, -31], turn: 0, skip: [2] }, { from: [-146.6, -15], to: [-146.6, -31], turn: 0, skip: [0, 1, 3, 4] }, { from: [-62.5, 39], to: [-47, 39], turn: 90 }, { from: [-42, 37], to: [-39, 37], turn: 90, skip: [1] }, { from: [-186.2, 13], to: [-186.2, 21], turn: 0, skip: [1, 2] },
  ],
};
