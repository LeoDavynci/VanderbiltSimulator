import { noRoofKit, shell, type Wallside } from "./commonsEdge";
import { dark, tree } from "./kitParts";
import type { Strip } from "./index";
import { awning, box, cornice, row, shopfront, sills, type Lot, type Op, type Tone, type Win } from "../broadway/kit";

// West End Avenue across from campus, 20th to 24th Avenue North, all on the north side. x runs from the west end of each front to the east.
// Outlines are from the map, heights from the lidar scan, looks from Google Earth of October 2025. Tenants were looked up in December 2026.
const join = (...parts: { windows?: readonly Win[]; ops?: readonly Op[] }[]): { windows: Win[]; ops: Op[] } => ({ windows: parts.flatMap((p) => [...(p.windows ?? [])]), ops: parts.flatMap((p) => [...(p.ops ?? [])]) });
const unit = (x: number, y: number, back: number, w: number, h: number, d: number, tone: Extract<Op, { k: "unit" }>["tone"] = "roofTin"): Op => ({ k: "unit", x, y, back, w, h, d, tone });
/** Evenly spaced positions. */
const steps = (from: number, count: number, by: number): number[] => Array.from({ length: count }, (_, i) => +(from + i * by).toFixed(2));
/** A gable roof with its ridge running back from the street: a slab with a pointed face. from: meters behind the front. */
const roofBack = (x0: number, x1: number, y: number, h: number, from: number, to: number, tone: Extract<Op, { k: "poly" }>["tone"]): Op => ({ k: "poly", pts: [[x0, y], [x1, y], [(x0 + x1) / 2, y + h]], out: -from, thick: to - from, tone });
const hip = (x: number, y: number, w: number, h: number, back: number, depth: number, tone: Extract<Op, { k: "gable" }>["tone"] = "steel"): Op => ({ k: "gable", x, y, w, h, depth, back, tone });

// 2322: a low chain restaurant with a long band of white windows under a brown sloping roof, hedges in front, a flat roof full of machines behind.
const chDoors = [{ x: 20.2, w: 1.9, h: 2.4, name: "Chili's" }], chWin = row(0.7, 17.5, 12, 0.85, 1.2, 1.95, { cols: 1, panes: "pane", frame: "white", trim: 0.1 });
const chilis: Lot = {
  id: "way/778188935", name: "Chili's", side: "N", u: [-538.6, -516.4], front: -20.6, depth: 32.5, frontDepth: 3.2, height: 3.1, wall: "cream", outline: [[-538.6, -20.6], [-516.4, -20.6], [-516.4, -38.6], [-513.6, -38.6], [-513.6, -53.1], [-538.6, -53.1]],
  blocks: [{ x: [0, 22.2], back: [3.2, 18], top: 5.0, wall: "cream" }, { x: [0, 25], back: [18, 32.5], top: 4.6, wall: "cream" }],
  windows: chWin, doors: chDoors,
  ops: [box(8.9, 0, 17.8, 0.7, 0.16, "red"), box(9.1, 2.85, 17.9, 0.25, 0.22, "trimWhite"), awning(11.1, 2.95, 22.8, "brown", -0.01, 2.4), box(18.0, 0, 0.5, 3.0, 0.2, "trimWhite"), box(20.2, 2.55, 3.6, 0.5, 0.3, "awningRed"), awning(20.2, 2.55, 3.8, "navy", 1.5, 0.7),
    box(4.6, 0, 8.0, 0.55, 2.2, "red", -1.7), box(13.6, 0, 7.6, 0.55, 2.2, "red", -1.7), box(4.6, 0.02, 7.8, 0.8, 1.7, "green", -1.0), box(13.6, 0.02, 7.4, 0.8, 1.7, "green", -1.0),
    ...[[4, 8], [9, 9], [14, 7.5], [18.5, 10], [6, 14], [12, 14.5], [17, 15]].map(([x, b]) => unit(x!, 5.05, b!, 2.2, 1.5, 2.0)), unit(5, 4.65, 24, 2, 1.2, 2), unit(13, 4.65, 26, 2.6, 1.3, 2)],
  signs: [{ x: 9.0, y: 3.75, w: 6.4, h: 1.25, lines: ["CHILI'S"], bg: "#8f1a1c", ink: "#ffffff", tube: "#ff5a4d", out: -1.1, neon: 0.9 }, { x: 14.2, y: 3.75, w: 3.4, h: 0.6, lines: ["GRILL & BAR"], bg: "#1d5a32", ink: "#ffffff", out: -1.1, neon: 0.6 }],
};
const cwDoors = [{ x: 4.5, w: 1.1, h: 2.2, name: "Chili's" }];
const chilisWing: Lot = {
  id: "strip/chilis-wing", name: "Chili's (24th Avenue side)", side: "N", u: [-544.3, -538.7], front: -24.9, depth: 13, height: 3.1, wall: "cream", outline: [[-544.3, -24.9], [-538.7, -24.9], [-538.7, -37.9], [-544.3, -37.9]],
  windows: row(0.3, 3.7, 3, 0.85, 0.85, 1.95, { cols: 1, panes: "pane", frame: "white", trim: 0.1 }), doors: cwDoors,
  ops: [box(1.9, 0, 3.7, 0.7, 0.14, "red"), box(2.8, 2.85, 5.6, 0.25, 0.18, "trimWhite"), { k: "poly", pts: [[-0.5, 3.05], [5.6, 3.05], [5.6, 5.3]], out: 0.4, thick: 13.4, tone: "brown" }],
  flank: { at: "left", windows: row(0.8, 12.4, 6, 0.85, 1.3, 1.85, { cols: 1, panes: "pane", frame: "white", trim: 0.1 }), ops: [box(6.5, 0, 13, 0.7, 0.12, "red"), box(6.5, 2.85, 13, 0.22, 0.4, "trimWhite")] },
  signs: [],
};

// 2318 and 2316: two old houses with gray hipped roofs and white dormers. Shops were added in front, apartments are upstairs.
const h18Doors = [{ x: 7.4, w: 1.5, h: 2.3, name: "West End Building Apartments" }];
const h18Up = row(0.9, 13.9, 4, 6.0, 1.15, 1.9, { cols: 1, panes: "sash", frame: "white", trim: 0.14, deep: -3.4 });
const house2318: Lot = {
  id: "way/778188939", name: "West End Building Apartments", side: "N", u: [-513.3, -498.55], front: -22.6, depth: 22.2, frontDepth: 3.4, height: 5.0, wall: "white", outline: [[-513.3, -22.6], [-498.55, -22.6], [-498.55, -44.8], [-513.3, -44.8]],
  blocks: [{ x: [0, 14.75], back: [3.4, 17], top: 9.5, wall: "white" }, { x: [0.4, 14.3], back: [17, 22.2], top: 8.2, wall: "white" }],
  ...join(shopfront(14.75, 3.5, "trimWhite", 5, h18Doors, { base: 0.6, frame: "white", x0: 0.3, x1: 14.45 }), {
    windows: [...h18Up, { x: 7.4, y: 10.45, w: 1.0, h: 1.25, cols: 1, panes: "sash", frame: "white", trim: 0.12, deep: -3.75 }],
    ops: [box(7.37, 3.5, 14.75, 1.2, 0.2, "trimWhite"), cornice(4.7, "steel", 0.3, 0.3), box(7.37, 9.2, 15.2, 0.3, -3.0, "trimWhite", 3.4), hip(7.37, 9.45, 15.7, 4.5, 2.9, 14.5), unit(7.4, 10.0, 5.0, 2.0, 1.85, 2.5, "white"), hip(7.4, 11.8, 2.5, 1.2, 3.75, 3.0),
      ...[0.9, 13.85].flatMap((x): Op[] => [unit(x, 9.4, 10.2, 1.7, 2.3, 3.2, "white"), hip(x, 11.65, 2.2, 1.1, 8.4, 3.9)]), unit(2.6, 10, 7.0, 0.8, 3.2, 0.9, "white"), unit(12.2, 10, 13.6, 0.8, 3.4, 0.9, "red")] }),
  doors: h18Doors,
  signs: [{ x: 7.4, y: 3.72, w: 8.6, h: 0.78, lines: ["WEST END BUILDING", "apartments upstairs, ask about the stairs"], bg: "#2f3b46", ink: "#f4f1e8", out: 0.26, neon: 0.4 }],
};
const h16Doors = [{ x: 4.85, w: 1.5, h: 2.25, name: "2316 West End Avenue (for lease)" }, { x: 10.4, w: 1.1, h: 2.3, name: "Apartments, 2316 West End Avenue" }];
const h16Up = row(0.7, 11.0, 4, 4.9, 1.15, 1.8, { cols: 1, panes: "sash", frame: "white", trim: 0.14 });
const house2316: Lot = {
  id: "way/778188936", name: "2316 West End Avenue", side: "N", u: [-496.9, -485.2], front: -17.8, depth: 22.6, frontDepth: 8.8, height: 7.7, wall: "white", outline: [[-496.9, -17.8], [-485.2, -17.8], [-485.2, -26.6], [-484.5, -26.6], [-484.5, -40.4], [-498.3, -40.4], [-498.3, -26.6], [-496.9, -26.6]],
  blocks: [{ x: [-1.4, 12.4], back: [8.8, 22.6], top: 8.5, wall: "white" }],
  ...join(shopfront(11.7, 3.4, "trimWhite", 3, h16Doors, { base: 0.6, frame: "white", x0: 0.3, x1: 9.4 }), {
    windows: [...h16Up, { x: 5.5, y: 8.95, w: 2.3, h: 1.4, cols: 2, panes: "sash", frame: "white", trim: 0.12, deep: -8.65 }],
    ops: [...sills(h16Up, "trimWhite"), box(5.85, 3.4, 11.7, 0.9, 0.16, "trimWhite"), awning(4.85, 2.65, 8.8, "green", 1.2, 0.85), awning(10.4, 2.6, 1.7, "green", 1.0, 0.6), cornice(7.35, "trimWhite", 0.4, 0.3),
      hip(5.5, 8.45, 14.9, 4.2, 8.3, 14.7), unit(5.5, 8.5, 10.6, 3.4, 2.1, 3.8, "white"), hip(5.5, 10.55, 4.1, 1.6, 8.5, 5.0), ...[-0.5, 11.5].flatMap((x): Op[] => [unit(x, 8.4, 15.6, 1.8, 2.2, 3.4, "white"), hip(x, 10.55, 2.4, 1.1, 13.7, 4.0)]), unit(0.9, 9, 12.6, 0.8, 3.0, 0.9, "white")] }),
  doors: h16Doors,
  signs: [{ x: 4.85, y: 3.52, w: 6.2, h: 0.66, lines: ["SPACE FOR LEASE"], bg: "#1f6b4c", ink: "#ffffff", out: 0.22, neon: 0.4 }, { x: 1.0, y: 4.2, w: 1.7, h: 2.4, lines: ["2316", "WEST END"], blade: 0.3, bg: "#e9efe9", ink: "#1f6b4c", neon: 0.5 }],
};

// 2304 to 2312: the strip mall. One long white wall with a deep blank fascia over bays of dark glass, a pale ribbed metal roof, parking in front.
const mallRoof = (W: number): Op[] => [{ k: "ridge", x0: 0, x1: W, y: 5.1, from: 0, to: 26.5, h: 0.32, tone: "silver" }, ...Array.from({ length: Math.round(W / 1.9) }, (_, i): Op => unit(0.95 + i * 1.9, 5.12, 13.2, 0.07, 0.37, 26, "trimWhite")), box(W / 2, 4.95, W, 0.2, 0.42, "slate")];
/** Bays of glass between white piers: posts, glass band with a low rail, wall lamps on the fascia. */
function mall(W: number, piers: readonly number[], doors: readonly { x: number; w: number; h: number }[]): { windows: Win[]; ops: Op[] } {
  const windows: Win[] = [], ops: Op[] = [box(W / 2, 2.95, W, 2.0, 0.34, "trimWhite"), ...piers.map((x) => box(x, 0, 0.9, 2.95, 0.3, "trimWhite")), ...piers.slice(1, -1).map((x) => box(x, 4.35, 0.26, 0.24, 0.6, "ink")), ...mallRoof(W)];
  for (let i = 1; i < piers.length; i++) {
    const a = piers[i - 1]! + 0.5, b = piers[i]! - 0.5, d = doors.find((q) => q.x > a && q.x < b), spans = d ? [[a, d.x - d.w / 2 - 0.2], [d.x + d.w / 2 + 0.2, b]] : [[a, b]];
    ops.push(...spans.map(([p, q]) => box((p! + q!) / 2, 0, q! - p!, 0.25, 0.14, "trimWhite")));
    windows.push(...spans.filter(([p, q]) => q! - p! > 0.6).map(([p, q]): Win => ({ x: +((p! + q!) / 2).toFixed(2), y: 0.28, w: +(q! - p! - 0.06).toFixed(2), h: 2.55, cols: Math.max(1, Math.round((q! - p!) / 0.9)), panes: "pane", bar: 0.8, frame: "white", trim: 0.07 })));
  }
  return { windows, ops };
}
const red = (x: number, y: number, w: number, h: number, line: string): Lot["signs"][number] => ({ x, y, w, h, lines: [line], shape: "letters", bg: "transparent", ink: "#c8161d", tube: "#ff3b3b", out: 0.38, neon: 0.8 });
const odDoors = [{ x: 18.4, w: 2.0, h: 2.45, name: "Office Depot" }, { x: 21.2, w: 2.0, h: 2.45, name: "Office Depot" }];
const withOps = <T extends { ops: Op[] }>(m: T, more: readonly Op[]): T => ({ ...m, ops: [...m.ops, ...more] });
/** The same parts measured from another lot: x and back moved by dx, dz and the height by dy. */
const moveTo = (ops: readonly Op[], dx: number, dz: number, dy: number): Op[] => ops.map((o): Op => (o.k === "ramp" ? { ...o, pts: o.pts.map(([x, z]) => [x + dx, z - dz] as const), tops: o.tops.map((y) => y + dy) } : o.k === "unit" || o.k === "tank" ? { ...o, x: o.x + dx, back: o.back + dz, y: o.y + dy } : o));
/** Measured from the store's floor, but they hang on the bank's lot: the store's own front follows the slope and would sink them. Round the store: the black billboard at its corner in a V, the red sign on a pole, the canopy and doors behind, trees in the car park. */
const odYard: readonly Op[] = [
  { k: "ramp", pts: [[-3.4, 12], [-3, 12], [-2.2, -3], [-2.6, -3]], tops: [9.4, 9.4, 9.4, 9.4], deep: 5, tone: "ink" }, { k: "ramp", pts: [[-3.4, 12], [-3, 12], [-6.6, -2.4], [-7, -2.4]], tops: [9.4, 9.4, 9.4, 9.4], deep: 5, tone: "ink" }, { k: "ramp", pts: [[-2.95, 11.4], [-2.9, 11.4], [-2.15, -2.4], [-2.2, -2.4]], tops: [9, 9, 9, 9], deep: 4.2, tone: "trimWhite" }, ...[[-2.9, -9], [-2.6, -3], [-4.4, -4], [-6, 1]].map(([x, b]) => unit(x!, -1, b!, 0.4, 9.6, 0.4, "slate")),
  unit(11, -0.6, -14.6, 0.35, 5, 0.35, "steel"), unit(11, 4, -14.6, 0.55, 3.4, 4.4, "awningRed"), unit(11, 5.2, -14.6, 0.6, 0.9, 3.6, "trimWhite"), { k: "ramp", pts: [[-3.5, 12.1], [-2.9, 12.1], [-6.5, -2.5], [-7.1, -2.5]], tops: [4.9, 4.9, 4.9, 4.9], deep: 0.5, tone: "rust" },
  // the planter with steps at the south corner, curbed islands in the front car park
  unit(-3, -1.7, -1.4, 3.8, 1.6, 5.4, "stone"), unit(-3, -0.1, -1.4, 3.2, 0.4, 4.8, "moss"), ...[0, 1, 2].map((i) => unit(-0.6, -1.7, -3.4 + i * 0.4, 1.4, 0.7 + i * 0.25, 0.4, "concrete")), ...[[5, -0.7], [30, -0.4], [45, -0.3], [77, -0.2]].flatMap(([x, y]): Op[] => [unit(x!, y! - 0.4, -10.6, 2.6, 0.75, 4.8, "stone"), unit(x!, y! + 0.3, -10.6, 2.1, 0.18, 4.3, "turf"), ...tree(x!, -10.6, y! + 0.3, 3.4)]),
  // behind: service doors, ducts, machines, poles in the alley, the garbage bins, the low wall down the middle lot
  ...[3, 14, 24, 36, 45, 58, 69, 83].flatMap((x) => [unit(x, -3.2, 26.55, 1.3, 2.3, 0.2, "slate"), unit(x + 1.6, -1, 26.8, 1, 0.8, 0.6, "steel")]), ...[20, 50, 76].flatMap((x) => [unit(x, -3.2, 26.8, 0.55, 8.9, 0.6, "roofTin"), unit(x, 5.5, 25.8, 0.55, 0.5, 2.6, "roofTin")]), ...[22, 62].flatMap((x) => [unit(x, -3.6, 33.4, 0.3, 11, 0.3, "plank"), unit(x, 6.4, 33.4, 2.2, 0.15, 0.15, "plank")]),
  unit(80.4, -4, 62, 2.5, 1.7, 1.8, "green"), ...[78.6, 82.2].map((x) => unit(x, -4.2, 62, 0.2, 2.3, 3, "plank")), unit(80.4, -4.2, 63.6, 3.8, 2.3, 0.2, "plank"), unit(36, -3.1, 39.4, 2.5, 1.7, 1.8, "green"), unit(57, -4.6, 57.8, 40, 0.95, 2.4, "turf"), unit(57, -4.6, 58.9, 40, 1.5, 0.4, "stone"), ...steps(39, 2.9, 13).flatMap((x) => [unit(x, -4.4, 56.2, 1.8, 0.85, 0.22, "trimWhite"), unit(x, -4.6, 60.2, 1.8, 0.75, 0.22, "trimWhite")]), ...steps(20, 2.9, 6).map((x) => unit(x, -3.7, 88, 1.8, 0.4, 0.2, "trimWhite")), unit(49, 0.4, 28.2, 9, 0.3, 3.2, "trimWhite"), ...[6, 17, 28, 39, 52].flatMap((x) => [unit(x, -3.2, 26.6, 3, 3, 0.2, "steel"), unit(x + 4, -3.2, 26.7, 0.4, 7.4, 0.3, "trimWhite")]), unit(33, -3.2, 28, 7, 1.4, 2.6, "concrete"), ...tree(1.6, -12.4, -0.5, 4.4), ...tree(-1.4, 27, -3, 5)];
const officeDepot: Lot = {
  id: "strip/office-depot", name: "Office Depot", side: "N", u: [-471.7, -416], front: -31.7, depth: 26.5, height: 5.1, wall: "white", follow: true,
  ...mall(55.7, [0.45, 7.7, 15.7, 23.7, 31.7, 39.7, 47.7, 55.25], [{ x: 19.8, w: 4.9, h: 2.45 }]), doors: odDoors,
  signs: [red(19.7, 3.2, 11.2, 1.5, "OFFICE DEPOT"), red(35.8, 3.45, 3.6, 0.8, "FURNITURE"), red(43.8, 3.45, 3.4, 0.8, "SUPPLIES"), red(51.7, 3.45, 4.0, 0.8, "TECHNOLOGY"), { x: 26.2, y: 1.2, w: 1.1, h: 0.7, lines: ["TONER", "you will need it"], bg: "#f6f3ea", ink: "#c8161d", out: 0.16, neon: 0 }],
  flank: { at: "left", windows: [], ops: [box(13.2, 0, 26.5, 0.6, 0.08, "concrete"), box(13.2, 4.8, 26.5, 0.3, 0.3, "slate")] },
};
const fxDoors = [{ x: 5.0, w: 1.9, h: 2.45, name: "FedEx Office" }];
const fedex: Lot = {
  id: "strip/fedex-office", name: "FedEx Office", side: "N", u: [-416, -396], front: -31.7, depth: 26.5, height: 5.1, wall: "white", follow: true,
  ...mall(20, [0.45, 6.9, 13.4, 19.55], [{ x: 5.0, w: 1.9, h: 2.45 }]), doors: fxDoors,
  signs: [{ x: 3.6, y: 3.3, w: 2.8, h: 1.2, lines: ["FEDEX"], shape: "letters", bg: "transparent", ink: "#4d2a86", tube: "#b89aff", out: 0.38, neon: 0.8 }, { x: 6.6, y: 3.3, w: 2.8, h: 1.2, lines: ["OFFICE"], shape: "letters", bg: "transparent", ink: "#8a8f94", tube: "#ffffff", out: 0.38, neon: 0.7 }, { x: 14.8, y: 3.5, w: 4.4, h: 0.7, lines: ["PRINT & SHIP"], shape: "letters", bg: "transparent", ink: "#4d2a86", out: 0.38, neon: 0.5 }],
};
const vaDoors = [{ x: 9.7, w: 1.9, h: 2.45, name: "2304 West End Avenue (for lease)" }];
const vaK = shell("N", [-396, -376.6], -31.7); for (const p of [3, 7, 12, 16]) vaK.back(26.5).win(p, -1.4, 1.6, 1.1, { cols: 2, panes: "pane", frame: "iron", deep: 0.1 });
const vacant: Lot = {
  closed: true, id: "strip/2304-west-end", name: "2304 West End Avenue", side: "N", u: [-396, -376.6], front: -31.7, depth: 26.5, height: 5.1, wall: "white", follow: true,
  ...withOps(mall(19.4, [0.45, 6.5, 12.9, 18.95], [{ x: 9.7, w: 1.9, h: 2.45 }]), vaK.ops), extra: { windows: vaK.windows }, doors: vaDoors,
  signs: [{ x: 9.7, y: 3.35, w: 7.4, h: 1.15, lines: ["SPACE AVAILABLE", "5,527 sq ft, ghosts not included"], bg: "#f2efe6", ink: "#24415f", out: 0.38, neon: 0.2 }],
};

// 2300: the bank at the corner of 23rd, a low wing that comes out to the sidewalk beside the strip mall.
const piDoors = [{ x: 9.6, w: 2.0, h: 2.6, name: "Pinnacle Financial Partners" }], piWin = [...row(0.6, 7.8, 3, 0.7, 1.9, 3.0, { cols: 2, panes: "pane", frame: "iron", bar: 0.24 }), { x: 12.1, y: 0.7, w: 1.6, h: 3.0, cols: 1, panes: "pane", frame: "iron", bar: 0.24 } as Win];
const pinnacle: Lot = {
  id: "way/837516258", name: "Pinnacle Financial Partners", side: "N", u: [-376.5, -363.1], front: -15.1, depth: 39.6, frontDepth: 5.5, height: 5.9, wall: "tan",
  blocks: [{ x: [0, 10.8], back: [5.5, 39.6], top: 4.9, wall: "tan" }],
  windows: piWin, doors: piDoors,
  ops: [...moveTo(odYard, -95.2, 16.6, 0.3),
    // islands in the car park behind, the street bed with its brick wall
    ...([[7.3, 73, 3, 1.6, -3.85], [-6.4, 73, 7, 1.6, -3.9], [-7.2, 67, 1.6, 8, -3.75]] as const).flatMap(([x, b, w, d, y]) => [unit(x, y - 0.4, b, w, 0.72, d, "stone"), unit(x, y + 0.3, b, w - 0.4, 0.2, d - 0.4, "turf")]), { k: "ramp", pts: [[11.6, -51], [11.9, -51], [11.9, -74], [11.6, -74]], tops: [-2.4, -2.4, -3, -3], deep: 1.6, tone: "red" }, { k: "ramp", pts: [[10.2, -51], [11.6, -51], [11.6, -74], [10.2, -74]], tops: [-2.8, -2.8, -3.4, -3.4], deep: 1, tone: "moss" },
    unit(5.4, 4.9, 22.6, 10.6, 0.1, 33.8, "trimWhite"), unit(6.7, 5.9, 2.75, 13.2, 0.1, 5.3, "trimWhite"), ...[12, 20, 29].map((b) => unit(5 + (b % 3), 5, b, 2, 1.1, 1.8, "steel")), { k: "ramp", pts: [[7.8, 1.4], [13.6, 1.4], [13.6, -5], [7.8, -5]], tops: [5.2, 5.2, 6.6, 6.6], deep: 0.3, tone: "sky" }, ...tree(-2.4, 3, 0, 6.6), ...tree(12.6, 44, -1.4, 7), unit(14.6, -0.4, 20, 1, 1, 26, "moss"), box(3.9, 0, 7.8, 0.6, 0.14, "stone"), box(6.7, 4.0, 13.4, 1.5, 0.2, "stone"), cornice(5.5, "stone", 0.4, 0.4), ...[0.3, 8.1, 11.1, 13.1].map((x) => box(x, 0, 0.6, 4.0, 0.3, "stone")), awning(9.6, 3.0, 2.8, "navy", 1.4, 0.7)],
  signs: [{ x: 6.7, y: 4.25, w: 9.4, h: 0.95, lines: ["PINNACLE FINANCIAL PARTNERS"], bg: "#17324f", ink: "#ffffff", out: 0.26, neon: 0.7 }],
  flank: { at: "right", windows: row(0.7, 5.1, 2, 0.7, 1.6, 3.0, { cols: 2, panes: "pane", frame: "iron", bar: 0.24 }), ops: [box(2.75, 4.0, 5.5, 1.5, 0.16, "stone")] },
  extra: { windows: [24, 29, 34, 39, 44, 49].map((w): Win & { u: number; at: number; face: "E" } => ({ u: -365.7, at: -w, face: "E", x: 0, y: 0.8, w: 2.2, h: 2.2, cols: 2, panes: "pane", frame: "iron" })) },
  note: "No photo shows this front clearly: colors and window layout are a guess",
};

// 2200: West End United Methodist Church. Tan sandstone gothic: the sanctuary with one great window, a cloister of five arches, the hall.
const buttress = (x: number, w: number, h: number, out: number): Op[] => [box(x, 0, w, h, out, "sandstone"), box(x, 0, w + 0.24, 0.9, out + 0.14, "sandstone"), box(x, h, w + 0.16, 0.3, out + 0.08, "trimCream"), box(x, h * 0.55, w + 0.1, 0.18, out + 0.06, "trimCream")];
const far = (x: number, y: number, w: number, h: number, wall: number, out: number, tone: "sandstone" | "trimCream"): Op => box(x, y, w, h, out - wall, tone, wall); // on a wall that stands behind the front one
const gothic = (w: Partial<Win> & Pick<Win, "x" | "y" | "w" | "h">): Win => ({ panes: "slim", frame: "limestone", trim: 0.22, ...w });
const saDoors = [{ x: 9.05, w: 2.2, h: 2.7, name: "West End United Methodist Church" }];
// the long sides of the church, and the school block behind on all three open sides: tall traceried windows between buttresses, square ones in groups below
const saK = shell("N", [-316.2, -298.1], -15.2), clK = shell("N", [-298.05, -279.95], -17.7);
{
  const tall = { panes: "slim", frame: "limestone", trim: 0.26, cols: 4, bar: 0.4, arch: 1.1, deep: 0.16 } as const, small = { panes: "slim", frame: "limestone", trim: 0.2, cols: 2, deep: 0.14 } as const;
  for (const [up, low] of [[saK.left(2.3), saK.left()], [saK.right(15.9), saK.right(18.1)]] as const) for (const b of [4.4, 8.6, 12.8, 17, 21.4]) { up.win(b, 7.7, 2.3, 5.6, tall); up.op(b + 2.1, 6.8, 0.8, 7.2, 0.7, "sandstone"); for (const y of [1.1, 4]) low.win(b, y, 1.7, 1.7, small); }
  for (const w of [saK.left(-3.4), saK.right(21.5)]) for (const b of [28.4, 34.4]) { w.win(b, 6.6, 2.3, 5.6, tall); w.win(b, 1.4, 1.9, 2.2, small); w.op(b + 3, 0, 0.9, 12, 0.7, "sandstone"); }
  const l = clK.left(-7), r = clK.right(35.4), b = clK.back(68), rows = [1.4, 4.9, 8.6];
  for (const y of [4.6, 8.4]) { l.win(62.2, y, 2.5, 2.3, { ...small, cols: 3 }); for (const p of [50.2, 53.2, 56.2]) l.win(p, y, 2.8, 2.3, { ...small, cols: 4 }); } for (const y of rows) for (const p of [48, 53, 58, 63]) r.win(p, y, 1.8, 2, small); for (const y of [-2.1, ...rows]) for (const p of [2.9, 8.9, 14.9, 20.9, 27.4]) b.win(p, y - 0.2, 2.8, 2.4, { ...small, cols: 4 });
  for (const p of [46, 59.2, 66]) { l.op(p, -4, 1.2, 16.9, 0.6, "sandstone"); r.op(p, 0, 1.2, 12.9, 0.6, "sandstone"); } for (const p of [-6.2, 5.9, 18, 34.6]) b.op(p, -5, 1.2, 18, 0.6, "sandstone");
}
const sanctuary: Lot = {
  id: "strip/west-end-umc-sanctuary", name: "West End United Methodist Church", side: "N", u: [-316.2, -298.1], front: -15.2, depth: 47, frontDepth: 1.3, height: 6.0, wall: "sandstone", outline: [[-316.2, -15.2], [-298.1, -15.2], [-298.1, -53.2], [-300.3, -53.2], [-300.3, -61.8], [-313.9, -61.8], [-313.9, -53.2], [-319.6, -53.2], [-319.6, -40.2], [-316.2, -40.2]],
  blocks: [{ x: [0, 18.1], back: [1.3, 25], top: 6.9, wall: "sandstone" }, { x: [2.3, 15.9], back: [1.3, 38], top: 15.0, wall: "sandstone" }, { x: [-3.4, 21.5], back: [25, 38], top: 13.7, wall: "sandstone" }, { x: [2.3, 15.9], back: [38, 47], top: 12.0, wall: "sandstone" }],
  windows: [gothic({ x: 9.05, y: 7.3, w: 6.2, h: 7.0, arch: 2.3, cols: 6, bar: 0.45, trim: 0.36, deep: -1.3 }), gothic({ x: 5.6, y: 2.9, w: 0.5, h: 1.6, cols: 1 }), gothic({ x: 12.5, y: 2.9, w: 0.5, h: 1.6, cols: 1 }), ...[-1.6, 19.7].map((x) => gothic({ x, y: 7.6, w: 2.0, h: 4.6, arch: 1.1, cols: 3, bar: 0.4, deep: -25 }))],
  doors: saDoors,
  ops: [...saK.ops, ...[1.1, 17].map((x) => unit(x, 6.9, 13.2, 2.2, 0.12, 23.4, "slate")), ...tree(-13, 32, -0.2, 11.5), ...tree(-9, 9, 0, 9.5), ...tree(-15, 43, -0.4, 10), ...tree(-6.6, 24, -0.2, 6), ...buttress(4.3, 1.5, 6.9, 0.7), ...buttress(13.8, 1.5, 6.9, 0.7), ...buttress(0.6, 1.1, 5.4, 0.45), ...buttress(17.5, 1.1, 5.4, 0.45), box(9.05, 0, 18.1, 0.7, 0.2, "sandstone"), box(9.05, 5.75, 18.3, 0.35, 0.3, "steel"),
    box(9.05, 2.86, 2.5, 1.3, 0.05, "maroon"), { k: "arch", x: 9.05, y: 2.9, w: 3.0, band: 0.4, out: 0.24, tone: "trimCream", flat: 2.9 }, { k: "arch", x: 9.05, y: 2.9, w: 4.1, band: 0.5, out: 0.4, tone: "sandstone", flat: 2.9 }, { k: "arch", x: 9.05, y: 2.9, w: 4.9, band: 0.24, out: 0.5, tone: "trimCream" },
    ...[[3.2, 1.5, 15.6], [14.9, 1.5, 15.6], [4.9, 0.9, 13.4], [13.2, 0.9, 13.4]].flatMap(([x, w, top]): Op[] => [far(x!, 6.0, w!, top! - 6.0, 1.3, 0.5, "sandstone"), far(x!, top!, w! + 0.16, 0.3, 1.3, 0.6, "trimCream"), far(x!, 10.2, w! + 0.1, 0.2, 1.3, 0.58, "trimCream")]), far(9.05, 6.9, 7.4, 0.3, 1.3, 0.3, "trimCream"),
    { k: "poly", pts: [[2.2, 14.9], [15.9, 14.9], [15.9, 15.9], [9.05, 18.5], [2.2, 15.9]], out: -1.1, thick: 0.7, tone: "sandstone" }, { k: "poly", pts: [[2.0, 15.85], [9.05, 18.45], [9.05, 18.75], [2.0, 16.15]], out: -1.0, thick: 0.9, tone: "trimCream" }, { k: "poly", pts: [[16.1, 15.85], [16.1, 16.15], [9.05, 18.75], [9.05, 18.45]], out: -1.0, thick: 0.9, tone: "trimCream" },
    roofBack(1.9, 16.3, 14.9, 2.9, 1.6, 38, "steel"), { k: "ridge", x0: -3.0, x1: 21.1, y: 13.6, from: 24.7, to: 38.3, h: 2.3, tone: "steel" }, roofBack(1.9, 16.3, 11.9, 2.8, 37.8, 47.2, "steel"),
    ...[-3.3, 21.4].flatMap((x): Op[] => [unit(x, 13.4, 31.5, 0.5, 2.9, 5.2, "sandstone"), unit(x, 13.4, 31.5, 0.5, 1.5, 13.2, "sandstone"), unit(x, 0, 25.0, 1.1, 14.2, 1.1, "sandstone")]), ...[4, 9.4, 14.8, 20.2].flatMap((b): Op[] => [unit(-0.4, 0, b, 1.1, 5.6, 0.9, "sandstone"), unit(-0.4, 5.6, b, 1.3, 0.24, 1.1, "trimCream")]),
    // beds along the walls, the canopy at the parking side
    unit(-1.6, -0.3, 13, 1.4, 1.3, 20, "moss"), unit(4, -0.3, -1.8, 5.4, 1, 1.1, "moss"), unit(14.4, -0.3, -1.8, 5.4, 1, 1.1, "moss"),
    // steps up to the door, the round turret at the corner toward the cloister
    ...[0, 1, 2, 3].map((i) => unit(9.05, -0.6, -2.4 + i * 0.45, 5.2 - i * 0.4, 0.5 + i * 0.13, 0.45, "trimCream")), { k: "tank", x: 17.2, y: -0.4, back: 0.9, r: 1.5, h: 8.4, tone: "sandstone" }, { k: "tank", x: 17.2, y: 8, back: 0.9, r: 1.65, h: 0.3, tone: "trimCream" }, { k: "tank", x: 17.2, y: 8.3, back: 0.9, r: 1.5, h: 1.8, tone: "slate", top: 0.15 },
    ...[4, 9.4, 14.8, 20.2].map((b): Op => ({ k: "tank", x: -0.4, y: 5.84, back: b, r: 0.62, h: 0.9, tone: "trimCream", top: 0.05 }))],
  signs: [{ x: 4.3, y: 1.7, w: 1.25, h: 2.3, lines: ["WEST END", "UNITED", "METHODIST", "all welcome"], bg: "#17181b", ink: "#f0ead8", out: 0.76, neon: 0.4 }],
  flank: { at: "left", windows: [], ops: saK.side },
  extra: { windows: saK.windows, doors: saK.doors },
};
const clArch = [1.85, 5.45, 12.65, 16.25], clDoors = [{ x: 9.05, w: 2.0, h: 2.5, name: "West End United Methodist Church cloister" }];
const cloister: Lot = {
  id: "strip/west-end-umc-cloister", name: "West End United Methodist Church cloister", side: "N", u: [-298.05, -279.95], front: -17.7, depth: 4.8, height: 4.3, wall: "sandstone", outline: [[-298.05, -17.7], [-279.95, -17.7], [-279.95, -61.9], [-262.65, -61.9], [-262.65, -85.7], [-305.05, -85.7], [-305.05, -61.9], [-298.05, -61.9]],
  blocks: [{ x: [0, 18.1], back: [23, 44.2], top: 12.4, wall: "sandstone" }, { x: [-7, 35.4], back: [44.2, 68], top: 12.5, wall: "sandstone" }],
  windows: [...clArch.map((x) => gothic({ x, y: 0.5, w: 2.3, h: 3.0, arch: 1.15, cols: 1, panes: "pane", trim: 0.26 })), ...[5.2, 8.6].flatMap((y) => [...row(1.4, 7.2, 3, y, 1.0, 1.9, { cols: 2, panes: "slim", frame: "limestone", deep: -23 }), ...row(10.0, 17.2, 4, y, 1.1, 1.9, { cols: 2, panes: "slim", frame: "limestone", deep: -23 })])],
  doors: clDoors,
  ops: [...clK.ops,
    // the turned stone canopy over the drive at the parking side
    { k: "ramp", pts: [[-24.3, -49.8], [-18.3, -43.8], [-12.3, -49.8], [-18.3, -55.8]], tops: [1.1, 1.1, 1.1, 1.1], deep: 1.3, tone: "sandstone" }, { k: "ramp", pts: [[-23.6, -49.8], [-18.3, -44.5], [-13, -49.8], [-18.3, -55.1]], tops: [1.16, 1.16, 1.16, 1.16], deep: 0.2, tone: "steel" },
    ...([[-24.3, 49.8, -18.3, 43.8], [-18.3, 43.8, -12.3, 49.8], [-12.3, 49.8, -18.3, 55.8], [-18.3, 55.8, -24.3, 49.8]] as const).flatMap(([a, b, c, d]): Op[] => { const mx = -18.3, mb = 49.8, inn = (x: number, z: number, q: number): [number, number] => [x + (mx - x) * q, -(z + (mb - z) * q)]; return [{ k: "ramp", pts: [inn(a, b, 0), inn(c, d, 0), inn(c, d, 0.09), inn(a, b, 0.09)], tops: [1.75, 1.75, 1.75, 1.75], deep: 1.9, tone: "sandstone" }, { k: "ramp", pts: [inn(a, b, -0.01), inn(c, d, -0.01), inn(c, d, 0.1), inn(a, b, 0.1)], tops: [1.95, 1.95, 1.95, 1.95], deep: 0.2, tone: "trimCream" }]; }), ...[[-23.2, 49.8], [-18.3, 44.9], [-13.4, 49.8], [-18.3, 54.7]].map(([x, b]) => unit(x!, -5, b!, 1.7, 5.4, 1.7, "sandstone")),
    // the walled garden on the far side: a stone wall that follows the slope, green pads in mulch, an inner fence
    ...([[36, 2, 55, 2, -1.93, -0.59], [55, 2, 55, 20, -0.59, -1.71], [55, 20, 55, 45, -1.71, -3.27], [55, 45, 55, 72, -3.27, -4.74], [36, 72, 55, 72, -5.29, -4.74]] as const).map(([x0, b0, x1, b1, y0, y1]): Op => { const [e, f] = b0 === b1 ? [0, 0.4] : [0.4, 0]; return { k: "ramp", pts: [[x0, -b0], [x1, -b1], [x1 + e, -(b1 + f)], [x0 + e, -(b0 + f)]], tops: [y0 + 1.2, y1 + 1.2, y1 + 1.2, y0 + 1.2], deep: 1.9, tone: "stone" }; }),
    { k: "ramp", pts: [[37, -3], [54.6, -3], [54.6, -20], [37, -20]], tops: [-1.6, -0.35, -1.45, -2], deep: 0.8, tone: "brown" }, { k: "ramp", pts: [[37, -20], [54.6, -20], [54.6, -45], [37, -45]], tops: [-2, -1.45, -3, -2.8], deep: 0.8, tone: "brown" }, { k: "ramp", pts: [[37, -45], [54.6, -45], [54.6, -71.6], [37, -71.6]], tops: [-2.8, -3, -4.5, -5], deep: 0.8, tone: "brown" },
    ...([[45, 31.2, -2.1], [45, 62.2, -3.95], [46, 11, -1]] as const).flatMap(([x, b, y]): Op[] => [{ k: "tank", x, y: y - 0.8, back: b, r: 5.6, h: 1.35, tone: "turf" }]), ...[0.4, 0.9, 1.4].map((h) => unit(45.6, -2.1 + h, 22.6, 17, 0.06, 0.06, "slate")), ...[37.4, 41.5, 45.6, 49.7, 53.8].map((x) => unit(x, -2.6, 22.6, 0.12, 2, 0.12, "slate")), ...([[38.4, 19, 52, 24.5], [52.6, 25, 51.8, 44], [51, 45, 39, 54]] as const).map(([a, b, c, d]): Op => { const n = Math.hypot(c - a, d - b), ox = (-(d - b) / n) * 0.8, ob = ((c - a) / n) * 0.8, y = (z: number): number => -1.55 - z * 0.034; return { k: "ramp", pts: [[a - ox, -(b - ob)], [c - ox, -(d - ob)], [c + ox, -(d + ob)], [a + ox, -(b + ob)]], tops: [y(b), y(d), y(d), y(b)], deep: 0.7, tone: "concrete" }; }), ...([[40, 8, 0], [51, 24, 0], [39, 40, -0.4], [52, 50, -0.4], [40, 68, -0.6]] as const).flatMap(([x, b, d]) => tree(x, b, -1.6 - b * 0.04 + d, 7)),
    // hedge along the drive on the 23rd Avenue side, a planted island in the car park
    unit(-35, -4.6, 43.2, 18, 1.7, 1, "moss"), { k: "tank", x: -26, y: -5, back: 63, r: 2.6, h: 0.75, tone: "maroon" }, ...tree(-26, 63, -4.3, 4.6), unit(3.3, -0.3, -2.8, 6, 0.7, 3.4, "turf"), unit(14.8, -0.3, -2.8, 6, 0.7, 3.4, "turf"), unit(3.3, -0.3, -0.7, 6, 0.95, 0.8, "moss"), unit(14.8, -0.3, -0.7, 6, 0.95, 0.8, "moss"), ...[0, 1, 2].map((i) => unit(9.05, -0.6, -1.5 + i * 0.45, 3.6 - i * 0.3, 0.5 + i * 0.16, 0.45, "trimCream")), ...tree(2.4, 8.4, 0.2, 5), ...tree(6.9, 8.2, 0.2, 5.4), ...tree(-11, 50, -0.4, 6), ...tree(-11, 63, -0.6, 7), ...[0.3, 3.65, 7.25, 10.85, 14.45, 17.8].flatMap((x): Op[] => [box(x, 0, 0.6, 3.9, 0.4, "sandstone"), box(x, 3.9, 0.7, 0.24, 0.46, "trimCream")]), box(9.05, 0, 18.1, 0.4, 0.2, "trimCream"), { k: "arch", x: 9.05, y: 2.65, w: 2.5, band: 0.32, out: 0.18, tone: "trimCream", flat: 2.6 }, box(9.05, 4.1, 18.1, 0.3, 0.3, "trimCream"), unit(9.05, 4.35, 2.35, 18.1, 0.12, 5, "brown"), ...[-0.1, 4.8].map((b) => unit(9.05, 4.3, b, 18.1, 0.5, 0.35, "sandstone")),
    { k: "ridge", x0: -0.5, x1: 18.6, y: 12.3, from: 22.7, to: 35.5, h: 2.2, tone: "steel" }, { k: "poly", pts: [[10.6, 12.2], [16.6, 12.2], [16.6, 13.2], [13.6, 14.5], [10.6, 13.2]], out: -22.8, thick: 0.6, tone: "sandstone" }, unit(3.8, 12, 41.4, 3.4, 2.4, 3.4, "red"), { k: "tank", x: 3.8, y: 14.2, back: 41.4, r: 1.15, h: 7.4, tone: "sandstone" }, { k: "tank", x: 3.8, y: 21.6, back: 41.4, r: 1.6, h: 0.9, tone: "trimCream" }, unit(-1, 12.4, 37, 3, 2.9, 3, "roofTin"), unit(8.6, 12.4, 28, 1.6, 3.4, 1.4, "sandstone"), unit(15.4, 12.4, 35.7, 5, 0.9, 7.2, "steel"), hip(15.4, 13.3, 4.6, 1.5, 32.3, 6.8, "verdigris"), unit(15.4, 14.7, 35.7, 0.16, 0.16, 2.6, "trimWhite"), ...[33.2, 34.6, 36, 37.4, 38.6].flatMap((b) => [-1, 1].map((e): Op => ({ k: "ramp", pts: [[15.4, -(b - 0.06)], [15.4 + e * 2.3, -(b - 0.06)], [15.4 + e * 2.3, -(b + 0.06)], [15.4, -(b + 0.06)]], tops: [14.7, 13.38, 13.38, 14.7], deep: 0.1, tone: "trimWhite" }))), unit(9.2, 12.4, 39.8, 18, 0.16, 8.8, "slate"), unit(2.8, 12.56, 39.8, 5.6, 0.06, 8.8, "brown"), ...[24.6, 30.4].map((b) => unit(17.4, 12.3, b, 1, 2.4, 0.9, "sandstone")),
    unit(9, -0.2, 14, 17, 0.35, 17, "stone"), unit(1.9, 0, 14.2, 2.2, 0.75, 10, "stone"), unit(1.9, 0.75, 14.2, 1.8, 0.6, 9.6, "moss"), { k: "tank", x: 9.9, y: 0.1, back: 20.2, r: 1.6, h: 1.3, tone: "moss", top: 0.8 }, unit(9, 0.1, 14, 2, 0.9, 2, "stone"), ...[[0, 50], [8, 62], [20, 48], [28, 60]].map(([x, b]) => unit(x!, 12.6, b!, 1.8, 1.1, 1.6, "roofTin")),
    unit(14.2, 12.5, 56.1, 42.0, 0.12, 23.4, "ochre"), ...[44.4, 67.8].map((b) => unit(14.2, 12.4, b, 42.6, 0.9, 0.5, "sandstone")), ...[-6.8, 35.2].map((x) => unit(x, 12.4, 56.1, 0.5, 0.9, 23.8, "sandstone"))],
  signs: [],
  flank: { at: "left", windows: [], ops: clK.side },
  extra: { windows: clK.windows, doors: clK.doors },
};
// the hall's side to the court: three rows of windows in groups, on a bay under its own gable
const hlK = shell("N", [-279.85, -266.95], -17.4);
{ const l = hlK.left(-3), w = hlK.left(0), pane = { panes: "slim", frame: "limestone", trim: 0.2, deep: 0.14 } as const; for (const y of [1.4, 5.2, 9]) { for (const p of [7.6, 11.35, 15.1]) l.win(p, y, 2.6, 2.3, { ...pane, cols: 4 }); w.win(20.4, y, 1.8, 2.3, { ...pane, cols: 3 }); } for (const p of [5.8, 9.5, 13.2, 16.9]) l.op(p, 0, 0.8, 12.6, 0.5, "sandstone"); l.op(11.35, 13, 11.9, 0.5, 0.2, "trimCream"); }
const haDoors = [{ x: 6.45, w: 1.9, h: 2.6, name: "West End United Methodist Church hall" }];
const lights = (y: number, h: number, more: Partial<Win> = {}): Win[] => [[3.55, 1.45, 2], [6.45, 2.4, 3], [9.35, 1.45, 2]].map(([x, w, cols]) => gothic({ x: x!, y, w: w!, h, cols: cols!, bar: 0.36, ...more }));
const hall: Lot = {
  id: "strip/west-end-umc-hall", name: "West End United Methodist Church hall", side: "N", u: [-279.85, -266.95], front: -17.4, depth: 44, height: 13.4, wall: "sandstone",
  blocks: [{ x: [-3, 0], back: [5.4, 17.3], top: 13.2, wall: "sandstone" }, { x: [12.9, 16.1], back: [5.4, 18.8], top: 13.2, wall: "sandstone" }, { x: [12.9, 15.8], back: [23, 44], top: 12.8, wall: "sandstone" }],
  windows: [...lights(5.5, 2.3), ...lights(9.0, 3.0).map((w, i) => ({ ...w, h: i === 1 ? 3.7 : 3.1, arch: i === 1 ? 0.7 : 0.5 }))], doors: haDoors,
  ops: [...hlK.ops, unit(-2.9, 13, 11.35, 0.5, 1.6, 12.2, "sandstone"), unit(-2.9, 13, 11.35, 0.5, 2.9, 4.6, "sandstone"), ...[0, 1, 2, 3].map((q) => unit(6.45, -0.6, -2 + q * 0.45, 4.4 - q * 0.4, 0.5 + q * 0.13, 0.45, "trimCream")), ...([[24, 4, 6], [27, 14, 10], [31, 25, 12], [25, 34, 9], [32, 42, 11], [26, 52, 10], [30, 62, 9]] as const).flatMap(([x, b, s]) => tree(x, b, -0.3, s)), ...buttress(0.65, 1.2, 12.6, 0.5), ...buttress(12.25, 1.2, 12.6, 0.5), ...buttress(2.1, 0.9, 11.2, 0.35), ...buttress(10.8, 0.9, 11.2, 0.35), box(6.45, 4.5, 8.4, 0.3, 0.75, "trimCream"), box(3.2, 0, 1.0, 5.0, 0.8, "sandstone"), box(9.7, 0, 1.0, 5.0, 0.8, "sandstone"), box(6.45, 0, 12.9, 0.7, 0.16, "sandstone"),
    { k: "arch", x: 6.45, y: 2.75, w: 2.7, band: 0.4, out: 0.3, tone: "trimCream", flat: 2.7 }, { k: "arch", x: 6.45, y: 2.75, w: 3.5, band: 0.36, out: 0.45, tone: "sandstone", flat: 2.7 }, ...[4.5, 8.4].map((x) => box(x, 1.2, 0.5, 2.0, 0.12, "trimCream")), box(6.45, 8.1, 8.0, 0.24, 0.14, "trimCream"), { k: "arch", x: 6.45, y: 11.3, w: 8.2, band: 0.34, out: 0.2, tone: "trimCream" },
    { k: "poly", pts: [[0, 13.2], [12.9, 13.2], [12.9, 14.0], [6.45, 16.4], [0, 14.0]], out: 0.08, thick: 0.7, tone: "sandstone" }, { k: "poly", pts: [[-0.2, 13.95], [6.45, 16.35], [6.45, 16.65], [-0.2, 14.25]], out: 0.18, thick: 0.9, tone: "trimCream" }, { k: "poly", pts: [[13.1, 13.95], [13.1, 14.25], [6.45, 16.65], [6.45, 16.35]], out: 0.18, thick: 0.9, tone: "trimCream" },
    roofBack(-0.4, 13.3, 13.3, 2.0, 0.4, 44, "steel"), { k: "ridge", x0: -3.2, x1: 16.2, y: 13.3, from: 5.2, to: 19.0, h: 2.0, tone: "steel" }, unit(16.0, 13.0, 12.1, 0.5, 1.5, 13.4, "sandstone"), unit(16.0, 13.0, 12.1, 0.5, 2.9, 5, "sandstone"), { k: "ridge", x0: 6.4, x1: 15.9, y: 12.8, from: 23, to: 42, h: 2.2, tone: "steel" }, unit(18.4, -0.3, 21, 2.6, 1.5, 38, "moss"), ...[1.8, 11].map((x) => unit(x, -0.3, -1.8, 3.4, 1.1, 1.3, "moss")), ...[27, 33, 39].map((b) => unit(16.3, 0, b, 0.9, 12.4, 0.8, "sandstone"))],
  signs: [],
  flank: { at: "left", windows: [], ops: hlK.side },
  extra: { windows: [...hlK.windows, ...[26.5, 31.0, 43.5, 49, 54.5].flatMap((w) => [1.6, 5.4, 9.2].map((y): Win & { u: number; at: number; face: "E" } => ({ u: w < 36 ? -263.75 : -264.05, at: -w, face: "E", x: 0, y, w: 1.7, h: 2.1, cols: 2, panes: "slim", frame: "limestone", trim: 0.2 })))] },
};

// 2014 to 2034: one long block of shops from 21st Avenue east, one black roof behind five different fronts, seen in Google Earth of October 2025: the DGX
// in orange brick on the cut corner, black shop glass, a white front with a rounded sign wall, a sand colored gable, red brick with two awnings, and
// the T-Mobile corner in white. A two-sided billboard stands on the roof at the east end.
const wrRoof = 6.7;
/** The black roof of one shop with the machines standing on it, x from the west end of that shop. */
const wrTop = (from: number, w: number): Op[] => [unit(w / 2, wrRoof, 18.4, w + 0.9, 0.12, 36.4, "tar"), unit(w / 2, wrRoof, 36.5, w + 0.2, 0.5, 0.4, "ink"), ...steps(2.6, Math.floor((w - 3) / 3.4), 3.4).flatMap((x, i) => [unit(x, wrRoof + 0.12, 6 + ((i * 7) % 24), 0.6, 0.5, 0.6, i % 2 ? "steel" : "trimWhite"), unit(x + 1, wrRoof + 0.12, 30 - ((i * 5) % 20), 0.5, 0.35, 0.5, "steel")]), unit(w / 2, wrRoof + 0.12, 21, w - 2, 0.08, 0.1, "steel"), unit(w * 0.35, wrRoof + 0.12, 12, 0.1, 0.08, 16, "steel"),
  ...([[14, 27.4, 3.4, 2.4], [11, 17, 2.6, 2], [13.5, 14.4, 2.2, 2], [31, 19, 1.9, 1.7], [28.4, 17, 1.7, 1.7], [26, 19, 1.9, 1.7], [28.5, 23.4, 1.8, 1.6], [24.6, 24, 1.8, 1.6], [23, 27, 2, 1.6], [23, 8, 1.4, 4], [30.4, 4, 1.8, 1.6], [36.4, 31, 2, 1.7], [41, 19, 2, 1.7], [42.8, 32, 2, 1.7], [56, 13, 2.2, 1.9], [58.6, 16, 2.8, 2], [54, 5.5, 1.8, 2], [52.4, 18, 2, 1.7], [47, 9, 1.4, 1.2], [20, 14, 1.2, 1.2], [6, 22, 1.2, 1.2]] as const).filter(([x]) => x > from + 1 && x < from + w - 1).flatMap(([x, b, a, d], n) => [unit(x - from, wrRoof, b, a, 1.25, d, n % 3 ? "trimWhite" : "roofTin"), unit(x - from, wrRoof + 1.25, b, a * 0.5, 0.14, d * 0.6, "steel")])];
/** A front wall with a curved top: from x0 to x1, y at the sides, rise in the middle. */
const wrCurve = (x0: number, x1: number, y: number, rise: number, out: number, thick: number, tone: Tone): Op => ({ k: "poly", pts: [[x0, y - 1.2], [x1, y - 1.2], [x1, y], ...Array.from({ length: 11 }, (_, n): [number, number] => { const s = 0.92 - n * 0.184; return [+((x0 + x1) / 2 + (s * (x1 - x0)) / 2).toFixed(2), +(y + rise * Math.sqrt(Math.max(0, 1 - s * s))).toFixed(2)]; }), [x0, y]], out, thick, tone });
const dgDoors = [{ x: 2.2, w: 2.0, h: 2.5, name: "DGX" }];
const dgx: Lot = {
  id: "strip/dgx", name: "DGX", side: "N", u: [7.3, 24], front: -13.8, depth: 36.7, height: wrRoof, wall: "red", cover: 0,
  windows: [{ x: 7.4, y: 0.5, w: 5.4, h: 3, cols: 4, panes: "pane", frame: "iron", deep: 0.5 }, { x: 13.4, y: 0.5, w: 5.4, h: 3, cols: 4, panes: "pane", frame: "iron", deep: 0.5 }], doors: dgDoors,
  ops: [noRoofKit, ...wrTop(0, 16.7), box(2.2, 0, 4.4, 7, 0.3, "sand"), box(2.2, 6.8, 4.7, 0.4, 0.45, "trimCream"), awning(2.2, 2.75, 3.4, "ink", 1.3, 0.9), box(10.5, 0, 12.4, 6.3, 0.3, "ink"), box(10.5, 6.3, 12.4, 0.4, 0.42, "slate"), ...[4.5, 10.4, 16.5].map((x) => box(x, 0, 0.5, 6.3, 0.42, "red")), ...[7.4, 13.4].map((x) => box(x, 5.95, 5.2, 0.1, 0.4, "steel")), unit(1.5, -1.4, 46, 0.4, 3.6, 17, "red"), unit(6.8, -1.4, 40.4, 0.4, 3.6, 7, "red"), ...[41, 45].map((b) => unit(4, -1, b, 3, 1.7, 2, "green")), { k: "ramp", pts: [[1, -61.4], [34, -61.4], [34, -61.8], [1, -61.8]], tops: [-0.5, -1.4, -1.4, -0.5], deep: 1.4, tone: "concrete" },],
  signs: [{ x: 2.2, y: 4.2, w: 4.2, h: 2.3, lines: ["DGX"], shape: "letters", bg: "transparent", ink: "#ffffff", tube: "#ffe45c", out: 0.36, neon: 1 }, { x: 7.4, y: 3.9, w: 5.2, h: 2.1, lines: ["DGX"], bg: "#17181b", ink: "#ffffff", tube: "#ffe45c", out: 0.38, neon: 0.9 }, { x: 13.4, y: 4.1, w: 4.6, h: 1.5, lines: ["GRAB AND GO", "SNACKS, CHARGERS"], bg: "#17181b", ink: "#f2b632", out: 0.38, neon: 0.6 }],
  flank: { at: "left", windows: [6.4, 10.6, 14.8].map((x): Win => ({ x, y: 0.5, w: 3.4, h: 4.6, cols: 2, panes: "pane", frame: "iron", deep: 0.4, bar: 0.4 })),
    ops: [box(1.8, 0, 3.6, 7, 0.3, "sand"), box(1.8, 6.8, 3.8, 0.4, 0.45, "trimCream"), box(10.6, 0, 13.4, 6.4, 0.24, "ink"), ...[4.1, 8.5, 12.7, 17].map((x) => box(x, 0, 0.6, 6.4, 0.36, "red")), box(20, 0, 5.4, 7, 0.3, "sand"), box(20, 6.8, 5.6, 0.4, 0.45, "trimCream"), box(20, 1.4, 3.8, 4.4, 0.36, "ink"), box(30, 6.3, 13.6, 0.4, 0.3, "trimCream"), box(28.6, 0, 3, 2.6, 0.1, "steel"), box(12.7, 2.6, 4, 1.2, 0.5, "ink")], signs: [{ x: 20, y: 2.3, w: 3.7, h: 2.4, lines: ["DGX"], bg: "#1b1c1f", ink: "#ffffff", tube: "#ffe45c", out: 0.42, neon: 0.9 }] },
};
const shop2028: Lot = {
  id: "strip/2028-west-end", name: "2028 West End Avenue", side: "N", u: [24, 42], front: -13.8, depth: 36.7, height: wrRoof, wall: "red", cover: 0,
  ...join({ windows: [...row(1.6, 14.4, 5, 0.6, 2.3, 2.7, { cols: 2, panes: "pane", frame: "iron", deep: 0.5 }), { x: 16.8, y: 0.3, w: 1.6, h: 2.4, cols: 1, panes: "pane", frame: "iron", deep: 0.4 }] }), doors: [{ x: 8, w: 1.8, h: 2.5, name: "2028 West End Avenue" }],
  ops: [noRoofKit, ...wrTop(16.7, 18), box(16.8, 4.6, 2.5, 1.5, 0.5, "fireRed"), wrCurve(15.6, 18, 6.8, 0.9, 0.5, 0.6, "red"), box(7.9, 0, 15.6, 0.6, 0.36, "brown"), box(7.9, 3.4, 15.6, 3.3, 0.34, "trimWhite"), wrCurve(0.3, 15.6, 6.9, 0.8, 0.4, 0.5, "trimWhite"), ...[0.4, 15.4].map((x) => box(x, 0, 0.7, 7.1, 0.42, "trimWhite")), awning(7.9, 3.35, 14, "navy", 1.5, 1.2), box(16.8, 0, 2.4, 6.9, 0.3, "red"), { k: "arch", x: 16.8, y: 2.8, w: 1.8, band: 0.3, out: 0.4, tone: "trimCream", flat: 0.9 }],
  signs: [{ x: 7.9, y: 5.3, w: 7.4, h: 1.5, lines: ["2028", "WEST END"], bg: "#e9e2d2", ink: "#7a4a2a", out: 0.5, neon: 0.4 }], note: "The name on its white sign wall cannot be read in the pictures",
};
/** The parapet of 2022 in its wave: up at both ends, a dip, a higher rise in the middle. thick: only a band that thick along the top. */
const wave = (y: number, out: number, tone: Tone, thick?: number): Op => { const top = Array.from({ length: 25 }, (_, i): [number, number] => { const s = i / 24; return [+(0.3 + 15.6 * s).toFixed(2), +(y + 1 + 0.75 * Math.cos(s * Math.PI * 4) + 0.5 * Math.sin(s * Math.PI)).toFixed(2)]; }); return { k: "poly", pts: [...top, ...(thick ? [...top].reverse().map(([x, h]): [number, number] => [x, +(h - thick).toFixed(2)]) : [[15.9, y - 0.4], [0.3, y - 0.4]] as [number, number][])], out, thick: 0.5, tone }; };
const s22K = shell("N", [42, 58.4], -13.8); for (const p of [2.4, 5.6, 10.8, 14]) s22K.back(36.7).win(p, 1.6, 1.5, 1.3, { cols: 2, panes: "pane", frame: "iron", deep: 0.1 });
const shop2022: Lot = {
  id: "strip/2022-west-end", name: "2022 West End Avenue (for lease)", closed: true, side: "N", u: [42, 58.4], front: -13.8, depth: 36.7, height: wrRoof, wall: "red", cover: 0,
  windows: [3.6, 6.6, 9.6, 12.6].map((x): Win => ({ x, y: 0.7, w: 2.7, h: 3.7, cols: 3, panes: "pane", frame: "iron", deep: 0.5, bar: 0.72 })), doors: [{ x: 8.1, w: 1.8, h: 2.5, name: "2022 West End Avenue (for lease)" }],
  ops: [noRoofKit, box(8.1, 0.6, 12.4, 3.9, 0.44, "ink"), ...s22K.ops, ...wrTop(34.7, 16.4), box(8.1, 0, 14.8, 6.6, 0.3, "sand"), wave(6.4, 0.5, "sand"), wave(7, 0.62, "trimWhite", 0.45), box(8.1, 4.6, 12.6, 0.3, 0.42, "trimCream"), ...[1.5, 14.7].map((x) => box(x, 0, 1.2, 6.8, 0.42, "sand")), box(8.1, 0, 12, 0.7, 0.4, "trimCream"), ...[3, 13.2].map((x) => box(x, 5.2, 0.3, 0.8, 0.6, "ink")), box(8.1, 7.3, 0.9, 0.9, 0.5, "trimCream")],
  signs: [{ x: 8.1, y: 5.2, w: 5.4, h: 1.1, lines: ["FOR LEASE", "great view of finals week"], bg: "#ece8de", ink: "#20324a", out: 0.5, neon: 0.1 }], note: "Its large windows were covered by a mural in October 2025",
  extra: { windows: s22K.windows },
};
const shop2014: Lot = {
  id: "strip/2014-west-end", name: "2014 West End Avenue", side: "N", u: [58.4, 78.6], front: -13.8, depth: 36.7, height: wrRoof, wall: "red", cover: 0,
  windows: [{ x: 4.1, y: 0.5, w: 2.8, h: 2.5, cols: 2, panes: "pane", frame: "iron", deep: 0.4 }, { x: 8.9, y: 0.5, w: 2.8, h: 2.5, cols: 2, panes: "pane", frame: "iron", deep: 0.4 }, { x: 16.2, y: 0.2, w: 4.6, h: 4, arch: 1.8, round: true, cols: 4, panes: "pane", frame: "white", deep: 0.5, bar: 0.6 }], doors: [{ x: 6.5, w: 1.6, h: 2.5, name: "2014 West End Avenue" }, { x: 16.2, w: 1.7, h: 2.4, name: "T-Mobile" }],
  ops: [noRoofKit, ...wrTop(51.1, 20.2), ...Array.from({ length: 5 }, (_, i): Op => ({ k: "ramp", pts: [[20.8, -(0.6 + i * 1.4)], [24.4, -(2 + i * 1.4)], [24.4, -(2.25 + i * 1.4)], [20.8, -(0.85 + i * 1.4)]], tops: [0.1, 0.1, 0.1, 0.1], deep: 0.5, tone: "yellow" })), ...[0, 1, 2, 3].map((q) => unit(21.2 + q * 0.95, -0.4, -4.4, 0.5, 0.48, 2.6, "trimWhite")), box(1.1, 0, 1.4, 6.4, 0.5, "red"), box(6.7, 6.1, 10.4, 0.5, 0.3, "trimCream"), awning(4.1, 5.4, 3.6, "awningRed", 1.6, 2.3), awning(8.9, 4.8, 3.4, "sage", 1.6, 1.8), box(16.2, 0, 8, 8.4, 0.4, "red"), box(16.2, 8.3, 8.6, 0.8, 0.75, "trimWhite"), box(16.2, 0, 5.8, 3.4, 0.46, "trimWhite"), { k: "arch", x: 16.2, y: 3.2, w: 4.6, band: 0.7, out: 0.5, tone: "trimWhite" }, box(16.2, 6.3, 7.4, 1.5, 0.5, "fireRed"),
    // the billboard: two panels in a V on a steel frame
    { k: "ramp", pts: [[17.6, -2.8], [18, -2.8], [17, -19.4], [16.6, -19.4]], tops: [14.8, 14.8, 14.8, 14.8], deep: 4.8, tone: "blue" }, { k: "ramp", pts: [[17.2, -2.8], [17.5, -2.8], [11.4, -18.4], [11, -18.4]], tops: [14.8, 14.8, 14.8, 14.8], deep: 4.8, tone: "blue" }, { k: "ramp", pts: [[18, -5], [18.05, -5], [17.2, -17.4], [17.15, -17.4]], tops: [13, 13, 13, 13], deep: 1.2, tone: "trimWhite" }, { k: "ramp", pts: [[16.35, -4.6], [16.4, -4.6], [11.75, -16.6], [11.7, -16.6]], tops: [13, 13, 13, 13], deep: 1.2, tone: "trimWhite" }, ...[[17.4, 4], [17, 9], [16.8, 14], [16.6, 19], [15.4, 7], [13.4, 12], [11.6, 17]].map(([x, b]) => unit(x!, wrRoof, b!, 0.25, 7.8, 0.25, "steel")), ...[7.6, 9].map((y) => unit(14.6, y, 12, 0.16, 0.16, 14, "steel")), { k: "ramp", pts: [[18, -7], [18.05, -7], [17.3, -15.4], [17.25, -15.4]], tops: [11.4, 11.4, 11.4, 11.4], deep: 0.6, tone: "trimWhite" }, { k: "ramp", pts: [[16.1, -6], [16.15, -6], [12.6, -14.6], [12.55, -14.6]], tops: [11.4, 11.4, 11.4, 11.4], deep: 0.6, tone: "trimWhite" }, ...[4, 8, 12, 16].map((q) => unit(15.4, 10.6, q, 0.16, 4.4, 0.16, "steel")), ...[10.4, 12.4, 14.4].map((y) => unit(14.2, y, 17.6, 5.4, 0.14, 0.14, "steel")), ...[2, 5, 8].map((q): Op => ({ k: "ramp", pts: [[14 + q, -51], [14.3 + q, -51], [15.8 + q, -55.4], [15.5 + q, -55.4]], tops: [0.6, 0.6, 0.6, 0.6], deep: 0.7, tone: "yellow" }))],
  signs: [{ x: 16.2, y: 6.5, w: 5.2, h: 1.1, lines: ["T-Mobile"], shape: "letters", bg: "transparent", ink: "#ffffff", tube: "#ff6aa8", out: 0.62, neon: 0.9 }, { x: 8.9, y: 5.4, w: 3.6, h: 0.6, lines: ["WEST END SHOPS"], bg: "#1f4a3a", ink: "#f3eee0", out: 0.4, neon: 0.4 }],
  flank: { at: "right", windows: [{ x: 3.2, y: 0.6, w: 3.4, h: 3, cols: 3, panes: "pane", frame: "white", deep: 0.4 }], ops: [box(3.4, 0, 6.8, 8.4, 0.3, "red"), box(3.4, 8.3, 7, 0.8, 0.6, "trimWhite"), box(21.8, 6.2, 29.8, 0.5, 0.2, "trimCream"), box(26, 0, 2.4, 2.8, 0.1, "steel")], signs: [{ x: 3.4, y: 5.6, w: 4, h: 0.9, lines: ["T-Mobile"], shape: "letters", bg: "transparent", ink: "#d6246e", tube: "#ff6aa8", out: 0.4, neon: 0.8 }] },
  note: "The shop between the two awnings is not known",
};

// 2010 West End, from the aerial of 2026 and Google Earth: a slim tower of dark glass in a white grid, four floors to a frame, over a base of brick frames
// with big shop windows. The base's roof is planted on both sides of the tower, with a garage deck behind; a pool lies beside the machines on top.
const TW = { w: 62.7, d: 50, base: 21.6, x: [12, 38.4], b: [1.5, 51.5], glass: 25, top: 81 } as const, twFl = steps(25.4, 19, 2.9), twK = shell("N", [83.2, 145.9], -16.5);
const twDoors = [{ x: 24.6, w: 2.8, h: 2.9, y: 0.12, name: "2010 West End" }, { x: 47, w: 1.9, h: 2.6, y: 0.12, name: "2006 West End Avenue (closed)" }];
const TG = { panes: "pane", frame: "iron", trim: 0.04, deep: 0.2, glass: "stripGlassDark" } as const;
/** One side of the tower: glass floor by floor, white posts at ps and a white beam every fourth floor from a to b. */
const twSide = (w: Wallside, from: number, to: number, ps: readonly number[], up = 72, end?: number): void => {
  const n = Math.round((to - from) / 4.4), l = (to - from) / n, a = Math.min(...ps), b = end ?? Math.max(...ps);
  for (const y of twFl) { for (let i = 0; i < n; i++) w.win(from + (i + 0.5) * l, y, +(l - 0.1).toFixed(2), 2.45, { ...TG, cols: 4 }); w.op((from + to) / 2, y - 0.4, to - from, 0.3, 0.26, "steel"); }
  for (const p of ps) w.op(p, TW.glass, 0.95, up - TW.glass, 0.6, "trimWhite"); for (const y of [25, 36.6, 48.2, 59.9, 71.5]) w.op((a + b) / 2, y - 0.4, b - a, 0.95, 0.6, "trimWhite");
  w.op((from + to) / 2, TW.top - 0.8, to - from, 0.8, 0.3, "slate"); for (let i = 1; i < n * 2; i++) w.op(from + (i * l) / 2, TW.top - 0.7, 0.12, 0.6, 0.36, "steel");
};
twSide(twK.front(TW.b[0]), 12, 38.4, [20, 30], 80.2, 38.4); twSide(twK.back(TW.b[1]), 12, 38.4, [12.5, 21.4, 30.6]); twSide(twK.left(TW.x[0]), 1.5, 51.5, [9.6, 20, 30.4, 40.8, 51]); twSide(twK.right(TW.x[1]), 1.5, 51.5, [11, 20.5, 30, 39.5], 86.4); twK.right(TW.x[1]).op(25.25, 85.5, 29.4, 0.95, 0.6, "trimWhite"); twK.right(TW.x[1]).op(25.25, 81.2, 28, 4.3, 0.12, "glass");
{ // the base: brick frames in three pieces on West End, dark glass between them, brick panels to the west, plain gray to the east and behind
  const f = twK.front(), l = twK.left(), r = twK.right(TW.w), b = twK.back(TW.d);
  const big = (p: number, w: number): void => { for (const y of [6.8, 13.8]) { f.op(p, y - 0.2, w + 0.3, 6.5, 0.46, "trimWhite"); f.win(p, y, w, 6.1, { ...TG, deep: 0.62, cols: Math.max(2, Math.round(w / 1.3)), bar: 0.5 }); } };
  for (const [a, e] of [[0, 15], [21.2, 32], [36.2, 62.7]] as const) { f.op((a + e) / 2, 5.6, e - a, 16, 0.4, "red"); f.op((a + e) / 2, 21.2, e - a, 0.6, 0.55, "trimWhite"); } big(3.9, 6.4); for (const p of [9.4, 13]) big(p, 2.6); for (const p of [24.2, 29]) big(p, 3); for (const p of [38.6, 42.4, 46.2, 50, 53.8]) big(p, 2.6); big(59.1, 6);
  for (const [a, e] of [[15, 21.2], [32, 36.2]] as const) { for (const y of [5.8, 11, 16.2]) f.win((a + e) / 2, y, e - a - 0.2, 5, { ...TG, cols: 4 }); f.op((a + e) / 2, 20.8, e - a, 0.8, 0.2, "steel"); }
  for (const p of [4, 11, 17.4, 31, 38.4, 44, 50.6, 57]) f.win(p, 0.4, 5.2, 4.4, { ...TG, cols: 4, bar: 0.72 }); f.op(31.3, 4.9, 62.7, 0.7, 0.3, "ink"); f.op(24.6, 3.5, 7, 0.35, 2.2, "steel");
  l.op(7, 1, 13.4, 20.4, 0.2, "red"); l.op(17.4, 5, 5, 16.6, 0.36, "tar"); l.win(2.2, 6.8, 3, 13, { ...TG, deep: 0.35, cols: 2, bar: 0.5 }); for (const p of [6.6, 11.2]) for (const y of [6.6, 13.6]) l.op(p, y, 3.6, 6, 0.26, "slate"); l.op(28.6, 3, 28.6, 18.4, 0.2, "orange"); for (let i = 0; i <= 6; i++) l.op(14.5 + i * 4.7, 3, 0.2, 18.4, 0.28, "tan"); for (const y of [7.4, 12, 16.6]) l.op(28.6, y, 28.6, 0.2, 0.28, "tan");
  for (const [w, a, e] of [[b, 0, 62.7], [r, 24, 50], [l, 43.5, 50]] as const) for (const y of [4, 7.4, 10.8, 14.2, 17.6]) w.op((a + e) / 2, y, e - a, 1.5, 0.12, "slate"); r.op(12, 0, 23.6, 21.2, 0.1, "roofTin"); r.op(4.4, 12, 5, 6, 0.16, "trimWhite"); r.op(4.4, 13, 3, 1, 0.2, "ink");
}
const twBed = (x: number, b: number, w: number, d: number, tone: "moss" | "turf" | "sedum" = "moss"): Op[] => [unit(x, TW.base, b, w, 0.55, d, "stone"), unit(x, TW.base + 0.55, b, w - 0.4, tone === "turf" ? 0.08 : 0.55, d - 0.4, tone)];
const tower: Lot = {
  id: "way/1390779602", name: "2010 West End", side: "N", u: [83.2, 145.9], front: -16.5, depth: TW.d, height: TW.base, tall: 87, wall: "ash",
  blocks: [{ x: TW.x, back: TW.b, y0: TW.base, top: TW.top, wall: "glass" }, { x: [19.5, 38.4], back: [10, 40], y0: TW.top, top: 86.4, wall: "chalk" }, { x: [19.5, 38.4], back: [40, 51.4], y0: TW.top, top: 86.4, wall: "slate" }],
  windows: [], doors: twDoors,
  ops: [noRoofKit, ...twK.ops, unit(25.2, TW.base, 26.5, 26.8, 3.4, 50.4, "roofTin"), ...steps(4, 8, 6.4).flatMap((b) => [12, 38.4].map((x) => unit(x, TW.base, b, 0.7, 3.4, 0.7, "slate"))),
    // terraces: pavers, long beds, a lawn on the west side, tables and grills on the east
    unit(6, TW.base, 21, 11.6, 0.08, 42, "stone"), unit(50.6, TW.base, 11, 23.6, 0.08, 21.6, "stone"), ...twBed(5.6, 30, 8.6, 13, "turf"), ...twBed(6, 20.6, 9, 3), ...twBed(6, 38.6, 9, 3), ...twBed(3, 13.4, 3.6, 8, "sedum"), ...twBed(8.6, 13.6, 4, 5), ...twBed(1, 5.6, 1.2, 6), ...[[4.6, 4], [8.4, 6], [5, 9]].flatMap(([x, b]) => [unit(x!, TW.base, b!, 1.6, 0.75, 1.2, "plank")]),
    ...twBed(51.4, 13.6, 17, 3, "sedum"), ...twBed(56, 18.6, 9, 5), ...twBed(44.6, 19, 5, 4), ...twBed(60.6, 8, 2, 4), ...steps(43, 5, 4).flatMap((x, i) => [unit(x, TW.base, 6 + (i % 2) * 2.4, 2.2, 0.75, 1.1, "plank"), unit(x, TW.base, 7.6 + (i % 2) * 2.4, 2, 0.45, 0.5, "slate")]), unit(42, TW.base, 14, 1.4, 1.1, 9, "steel"), unit(48.8, TW.base, 20.6, 3, 2.8, 4, "trimWhite"), ...[0.3, 62.4].map((x) => unit(x, TW.base, 21, 0.14, 1.1, 42, "sky")), unit(31.3, TW.base, 0.2, 62, 1.1, 0.14, "sky"),
    // the garage deck behind, sunk a floor below the terraces' rail
    unit(51, TW.base, 37, 23, 0.1, 25.6, "tan"), ...steps(41, 8, 2.7).map((x) => unit(x, TW.base + 0.1, 45, 0.12, 0.03, 5, "trimWhite")), unit(51, TW.base, 23.4, 23, 1, 0.3, "ash"), unit(62.4, TW.base, 37, 0.3, 1, 26, "ash"), unit(46, TW.base, 33, 0.3, 1, 8, "ash"),
    // on top: a terrace to the street, the pool and loungers down the west side, white roof with machines and a big fan
    unit(25.2, TW.top, 26.5, 26, 0.1, 49.6, "stone"), unit(15.6, TW.top + 0.1, 26, 3.2, 0.1, 10, "sky"), unit(16.2, TW.top + 0.1, 7, 3.4, 0.5, 4, "stone"), unit(16.2, TW.top + 0.55, 7, 2.4, 0.1, 3, "sky"), ...steps(33.4, 9, 1.8).map((b) => unit(14.4, TW.top + 0.1, b, 1.9, 0.45, 0.7, "slate")), ...steps(33.4, 5, 3.4).map((b) => unit(17.6, TW.top + 0.1, b, 1.5, 0.7, 1.4, "slate")),
    unit(28.7, 86.4, 25.5, 18.7, 0.2, 31.2, "trimWhite"), unit(28.95, 86.4, 45.7, 18.6, 0.1, 11, "tar"), ...[[23, 14], [33, 14], [28, 19], [34, 24], [23, 25], [29, 31], [35, 36], [23, 37]].map(([x, b]) => unit(x!, 86.6, b!, 2.4, 1.4, 2, "roofTin")), unit(31, 86.5, 45.6, 5.4, 1.1, 5.4, "steel"), { k: "tank", x: 31, y: 87.6, back: 45.6, r: 2.2, h: 0.3, tone: "slate" }, unit(23.4, 86.5, 45.6, 2.4, 1.3, 4, "roofTin"),
    ...[[12.2, 26.5, 0.12, 49.6], [38.2, 26.5, 0.12, 49.6], [25.2, 1.7, 26, 0.12]].map(([x, b, w, d]) => unit(x!, TW.top, b!, w!, 1.2, d!, "sky")), ...[21, 25, 29, 33, 36.4].flatMap((x, i) => [unit(x, TW.top + 0.1, 3.6, 2, 0.45, 0.8, "slate"), unit(x, TW.top + 0.1, 5.4, 1.1, 0.7, 1.1, "plank"), unit(x, TW.top + 0.1, 8, i % 2 ? 2.2 : 0.8, 0.45, 0.8, "trimWhite")]),
    // planters across the west terrace, its shrubs, turf on the far side of the tower
    ...[41, 28, 6].flatMap((b) => twBed(6.4, b, 10, 2)), ...twBed(3, 34.5, 4.6, 10), unit(2.3, TW.base, 17.4, 5.2, 0.14, 5, "tar"), { k: "ramp", pts: [[5.2, -22], [12, -22], [8.8, -15.6]], tops: [TW.base + 0.9, TW.base + 0.9, TW.base + 0.9], deep: 0.9, tone: "sedum" }, unit(40.4, TW.base, 36, 2.6, 0.14, 30, "turf"),
    // young trees' beds and bike racks on the walk
    ...steps(4, 7, 8.8).map((x) => unit(x, -0.3, -4.6, 1.5, 0.5, 1.5, "slate")), ...steps(34, 4, 1).map((x) => unit(x, -0.1, -3, 0.08, 0.95, 1.4, "steel"))],
  signs: [{ x: 24.6, y: 4.3, w: 5.4, h: 0.62, lines: ["2010 WEST END"], bg: "#17191c", ink: "#ffffff", tube: "#ffffff", out: 0.42, neon: 0.8 }, { x: 47, y: 4.95, w: 6.4, h: 0.6, lines: ["BEER HALL, CLOSED"], bg: "#2a2320", ink: "#c9b48a", out: 0.36, neon: 0.1 }],
  flank: { at: "left", windows: [], ops: twK.side }, extra: { windows: twK.windows, doors: twK.doors },
  note: "Newer than the laser scan: the heights are read from the photos and the listings, 25 storeys",
};

// Behind the strip mall on 23rd Avenue: the white center with a stair bay in the middle, newer than the lidar scan.
const caDoors = [{ x: 12.0, w: 1.4, h: 2.4, name: "Chabad at Vanderbilt University" }];
const caK = shell("N", [-390.1, -363.1], -94.9);
{ const b = caK.back(16), l = caK.left(); for (const y of [2.6, 5.8, 9.4]) for (const x of y > 9 ? [4, 8.4, 18, 23] : [6, 13.4, 21]) b.win(x, y, 0.85, 0.85, { ...dark, cols: 1, deep: 0.1 }); for (const y of [2.6, 5.8, 9.4]) for (const p of [4.5, 11]) l.win(p, y, 0.85, 0.85, { ...dark, cols: 1, deep: 0.1 }); for (const x of [1, 9.8, 16, 26]) b.op(x, 0, 0.16, 12.8, 0.14, "steel"); }
const chabad: Lot = {
  id: "way/1390777181", name: "Chabad at Vanderbilt University", side: "N", u: [-390.1, -363.1], front: -94.9, depth: 16, height: 13, wall: "chalk",
  windows: [5.6, 9.2].map((y): Win => ({ x: 13.4, y, w: 3.6, h: 1.0, cols: 4, panes: "pane", frame: "iron" })).concat(row(16.6, 24.4, 3, 0.8, 2.0, 1.3, { cols: 3, panes: "pane", frame: "iron" })), doors: caDoors,
  extra: { windows: caK.windows },
  ops: [noRoofKit, ...caK.ops, unit(13.5, 13, 8, 26.8, 0.1, 15.8, "trimWhite"), ...([[13.5, 0.15, 27.1, 0.3], [13.5, 15.85, 27.1, 0.3], [0.1, 8, 0.3, 16], [26.9, 8, 0.3, 16]] as const).map(([x, b, w, d]) => unit(x, 12.8, b, w, 0.7, d, "chalk")), unit(19.6, 13.4, 0.2, 14.4, 0.7, 0.4, "chalk"), unit(26.8, 13.4, 8, 0.4, 0.7, 15.6, "chalk"), ...[[4, 5], [7, 10], [10.6, 5.4], [14, 11], [17.4, 6], [20.6, 10.6], [23.4, 5]].map(([x, b]) => unit(x!, 13.1, b!, 1.3, 1.1, 1.3, "steel")), { k: "tank", x: -28, y: -0.6, back: 17, r: 2.3, h: 0.95, tone: "stone" }, { k: "tank", x: -28, y: -0.5, back: 17, r: 2, h: 0.95, tone: "turf" }, ...[-29, -28, -27].map((x, i): Op => ({ k: "tank", x, y: 0.4, back: 17 + (i % 2) * 0.9, r: 0.55, h: 1.1, tone: "moss" })), box(12.4, 0, 6.9, 13.3, 0.4, "chalk"), box(12.4, 13.2, 7.1, 0.2, 0.5, "ink"), box(13.5, 12.8, 27, 0.2, 0.12, "ink"), box(26.2, 0, 1.6, 13.3, 0.4, "chalk"), awning(12.0, 2.6, 2.2, "ink", 1.6, 0.4)],
  signs: [],
  flank: { at: "right", windows: [1.0, 4.6, 8.2].flatMap((y) => row(1, 9.4, 2, y, 2.6, 2.4, { cols: 2, panes: "pane", frame: "iron" })), ops: [...[3.4, 7].flatMap((y) => [box(5.2, y, 8.6, 0.3, 1.5, "chalk"), box(5.2, y + 0.3, 8.6, 1, 1.5, "copperRed")]), box(5.2, 10.8, 9, 0.3, 1.7, "deckWood"), ...[1, 9.4].map((x) => box(x, 0, 0.35, 11, 1.5, "plank")), box(5.2, 0.2, 8.6, 0.8, 1.6, "deckWood"),
    // the white slab beside the balconies with three tall slots, a dark opening at its foot
    box(12.9, 0, 6.1, 13.7, 1.7, "chalk"), ...[11.2, 12.9, 14.6].map((x) => box(x, 8, 0.7, 4.2, 1.74, "ink")), box(12.9, 0, 3.4, 2.9, 1.74, "ink")] },
};

export const WEST_END: Strip = {
  id: "WestEnd", name: "West End Avenue", frame: { grid: 58.9, x: 143, z: 251, curb: () => 10 },
  lots: [chilisWing, chilis, house2318, house2316, officeDepot, fedex, vacant, pinnacle, sanctuary, cloister, hall, dgx, shop2028, shop2022, shop2014, tower, chabad],
  replaces: ["way/764482820", "relation/10691845", "way/544658956", "way/682961621"],
  ground: [
    { id: "shops-walk", kind: "plaza", ring: [[4.6, -13.8], [83, -13.8], [83, -8.2], [4.6, -8.2]] }, { id: "shops-lot", kind: "road", ring: [[8, -50.9], [84, -50.9], [84, -75.4], [8, -75.4]] }, { id: "west-end-2010-alley", kind: "road", ring: [[84, -66.7], [146, -66.7], [146, -79], [84, -79]] },
    { id: "little-rey-lot", kind: "road", ring: [[8.6, 16.6], [60.6, 16.6], [60.6, 64.6], [8.6, 64.6]] }, { id: "little-rey-patio", kind: "slab", ring: [[32.7, 21.7], [17.1, 38.8], [25.3, 46.3], [40.9, 29.2]] }, { id: "little-rey-walks", kind: "plaza", ring: [[-1, 8], [60.6, 8], [60.6, 16.6], [8.6, 16.6], [8.6, 64.6], [-1, 64.6]] },
    { id: "west-end-2010-walk", kind: "plaza", ring: [[83.2, -16.4], [145.9, -16.4], [145.9, -8.6], [83.2, -8.6]] },
    { id: "umc-lot", kind: "road", ring: [[-306, -85.3], [-262, -85.3], [-262, -97], [-306, -97]] }, { id: "umc-drive", kind: "road", ring: [[-332, -56], [-304.9, -56], [-304.9, -97], [-332, -97]] }, { id: "umc-side-walk", kind: "plaza", ring: [[-342, -47.6], [-319.8, -47.6], [-319.8, -50.2], [-342, -50.2]] }, { id: "umc-forecourt", kind: "plaza", ring: [[-331, -16.4], [-316.4, -16.4], [-316.4, -29], [-331, -29]] },
    { id: "umc-front-walk", kind: "plaza", ring: [[-318, -9.4], [-262, -9.4], [-262, -11], [-318, -11]] }, { id: "bank-lot", kind: "road", ring: [[-359, -60], [-393, -60], [-393, -92], [-359, -92]] }, { id: "chabad-round", kind: "plaza", ring: [[-421, -108.4], [-414, -108.4], [-413, -112], [-414, -115.8], [-421, -115.8], [-422, -112]] }, { id: "chabad-lawn-walk", kind: "plaza", ring: [[-419, -115.6], [-416.6, -115.6], [-416.6, -128], [-419, -128]] }, { id: "chabad-yard", kind: "slab", ring: [[-391.5, -69.5], [-435.6, -69.5], [-435.6, -104], [-424, -108.6], [-408, -112], [-398, -116], [-391.5, -114]] }, { id: "chabad-lawn", kind: "lawn", ring: [[-397, -119], [-426, -105], [-428, -122], [-400, -130]] }, { id: "chabad-walk", kind: "plaza", ring: [[-362, -94], [-357, -94], [-357, -113], [-362, -113]] },
    { id: "strip-mall-parking", kind: "road", ring: [[-471.6, -14.2], [-377, -14.2], [-377, -28.8], [-471.6, -28.8]] },
    { id: "strip-mall-walk", kind: "plaza", ring: [[-471.6, -28.8], [-377, -28.8], [-377, -31.6], [-471.6, -31.6]] },
    { id: "strip-mall-verge", kind: "lawn", ring: [[-470, -13.3], [-378, -13.3], [-378, -14.2], [-470, -14.2]] },
    { id: "strip-mall-drive", kind: "road", ring: [[-482, -10.2], [-471.6, -10.2], [-471.6, -58.6], [-481.4, -58.6], [-481.4, -30], [-482, -22]] },
    { id: "strip-mall-alley", kind: "road", ring: [[-484, -58.3], [-377, -58.3], [-377, -62], [-362, -62], [-362, -70.5], [-484, -70.5]] },
    { id: "chilis-back-lot", kind: "road", ring: [[-542, -54], [-484, -54], [-484, -69], [-542, -69]] },
    { id: "chabad-drive", kind: "road", ring: [[-381, -72], [-362, -72], [-362, -92], [-381, -92]] },
    { id: "church-lawn-west", kind: "lawn", ring: [[-297.6, -14], [-290.6, -14], [-290.6, -17.2], [-297.6, -17.2]] },
    { id: "church-lawn-east", kind: "lawn", ring: [[-287.4, -14], [-280.4, -14], [-280.4, -17.2], [-287.4, -17.2]] },
    { id: "church-walk", kind: "plaza", ring: [[-341, -14], [-262, -14], [-262, -9], [-341, -9]] },
    { id: "church-path", kind: "plaza", ring: [[-327, -14], [-324.4, -14], [-324.4, -52], [-327, -52]] },
    { id: "church-side-lot", kind: "road", ring: [[-342, -60], [-320.4, -60], [-320.4, -106], [-342, -106]] },
    { id: "church-lot", kind: "road", ring: [[-318, -92], [-268, -92], [-268, -124], [-318, -124]] },
  ],
  stalls: [{ from: [10.3, 31.9], to: [19.4, 35.2], turn: 110, every: 1.1 }, { from: [20.4, 43.9], to: [23.8, 49.7], turn: -20, every: 1.1 }, { from: [48, 17.6], to: [48, 28.6], turn: 0, every: 2.7 }, { from: [13, 20.2], to: [33, 20.2], turn: 90 }, { from: [14, 60.6], to: [27, 60.6], turn: 90 }],
  cars: [{ from: [-478.7, -36.8], to: [-478.7, -53.6], every: 2.8, turn: 0, skip: [2, 5] }, { from: [-364, -66], to: [-380, -66], every: 2.9, turn: 90, skip: [1, 3] }, { from: [-398, -85.2], to: [-424, -85.2], every: 2.9, turn: 90, skip: [2, 3, 5, 6, 7] }, { from: [-405, -74], to: [-428, -74], every: 2.9, turn: 90, skip: [0, 2, 3, 5, 6] }, { from: [16, -66.4], to: [80, -66.4], every: 2.9, turn: 90, skip: [2, 5, 6, 10, 14, 15, 19] }, { from: [14, 22], to: [14, 46], every: 2.9, turn: 0, skip: [1, 4, 6] }, { from: [40, 60.6], to: [58, 60.6], every: 2.9, turn: 90, skip: [2, 4] }, 
    { from: [-461, -25.8], to: [-380, -25.8], every: 2.8, turn: 90, skip: [0, 1, 2, 4, 5, 6, 8, 9, 10, 11, 13, 14, 16, 17, 18, 20, 21, 23, 24, 26, 27] },
    { from: [-468, -17.2], to: [-380, -17.2], every: 2.8, turn: 90, skip: [1, 2, 3, 5, 7, 8, 9, 10, 12, 13, 15, 16, 17, 19, 20, 22, 23, 25, 27, 28, 30] },
    { from: [-396.6, -98], to: [-396.6, -110], every: 2.9, turn: 0, skip: [3] },
    { from: [-314, -94.8], to: [-272, -94.8], every: 2.9, turn: 90, skip: [0, 1, 3, 4, 6, 8, 9, 12, 14] },
    { from: [-312, -112], to: [-274, -112], every: 2.9, turn: 90, skip: [1, 2, 4, 5, 7, 8, 9, 11, 12] },
  ],
};
