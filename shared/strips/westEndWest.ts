import { awning, box, cornice, row, shopfront, sills, type Lot, type Op, type Sign, type Tone, type Wall, type Win } from "../broadway/kit";
import type { Strip } from "./index";

// West End Avenue from 25th to 29th Avenue, west of campus and across from Centennial Park: drive-throughs, a filling station and low shops
// behind parking lots, the row at 28th and the Park Place center. The mapped outlines give the plans, Google Earth's October 2025 scan the looks,
// and where the lidar grid stops short of this block (most of the north side) heights are measured in those pictures. Tenants looked up December 2026.
const join = (...parts: { windows?: readonly Win[]; ops?: readonly Op[] }[]): { windows: Win[]; ops: Op[] } => ({ windows: parts.flatMap((p) => [...(p.windows ?? [])]), ops: parts.flatMap((p) => [...(p.ops ?? [])]) });
const unit = (x: number, y: number, back: number, w: number, h: number, d: number, tone: Tone = "roofTin"): Op => ({ k: "unit", x, y, back, w, h, d, tone });
/** A roof with four slopes: x is its middle, back where it starts. */
const hip = (x: number, y: number, w: number, h: number, back: number, depth: number, tone: Tone): Op => ({ k: "gable", x, y, w, h, depth, back, tone });
/** A roof with its ridge running back from the street over a pointed wall. */
const roofBack = (x0: number, x1: number, y: number, h: number, from: number, to: number, roof: Tone, wall: Tone, over = 0.35): Op[] => {
  const m = (x0 + x1) / 2, low = y - (h * over) / (m - x0), top = y + h;
  return [{ k: "poly", pts: [[x0, y], [x1, y], [m, top]], out: -from + 0.02, thick: to - from, tone: wall },
    { k: "poly", pts: [[x0 - over, low], [m, top], [m, top + 0.22], [x0 - over, low + 0.22]], out: -from + over, thick: to - from + over * 2, tone: roof }, { k: "poly", pts: [[x1 + over, low], [x1 + over, low + 0.22], [m, top + 0.22], [m, top]], out: -from + over, thick: to - from + over * 2, tone: roof }];
};
const letters = (x: number, y: number, w: number, h: number, line: string, ink: string, out = 0.12, tube = ink): Sign => ({ x, y, w, h, lines: [line], shape: "letters", bg: "transparent", ink, tube, out, neon: 0.8 });
type Spot = NonNullable<NonNullable<Lot["extra"]>["windows"]>[number];
/** The same windows along a wall the front and flank do not cover, at the given places along it. */
const wall = (face: "N" | "S" | "E" | "W", fixed: number, along: readonly number[], ys: readonly number[], w: number, h: number, more: Partial<Win> = {}): Spot[] =>
  ys.flatMap((y) => along.map((p): Spot => ({ face, ...(face === "E" || face === "W" ? { u: fixed, at: p } : { u: p, at: fixed }), x: 0, y, w, h, cols: 1, panes: "pane", frame: "iron", trim: 0.08, ...more })));
const spread = (a: number, b: number, n: number): number[] => Array.from({ length: n }, (_, i) => +(a + ((i + 0.5) * (b - a)) / n).toFixed(2));
const dark: Partial<Win> = { panes: "pane", frame: "iron", trim: 0.08 };

// ------------------------------------------------------------------------------------------------------------------------- north side, 27th to 29th

// 2818: a white box with a round corner on 29th, three black panels over deep window bays and black letters along the top.
const liDoors = [{ x: 10.2, w: 1.9, h: 2.3, name: "West End Discount Liquors & Wines" }];
const liquor: Lot = {
  id: "way/704700702", name: "West End Discount Liquors & Wines", side: "N", u: [-179.2, -157.8], front: -32.1, depth: 18.1, height: 4.8, wall: "white",
  windows: [{ x: 4.1, y: 0.75, w: 4.6, h: 1.65, cols: 4, ...dark }, { x: 8.2, y: 0.75, w: 1.2, h: 1.65, cols: 1, ...dark }, { x: 12.2, y: 0.75, w: 1.2, h: 1.65, cols: 1, ...dark }, { x: 15.4, y: 0.75, w: 2.4, h: 1.65, cols: 2, ...dark }],
  doors: liDoors,
  ops: [box(4.1, 2.55, 5.2, 1.25, 0.5, "ink"), box(10.25, 2.55, 5.6, 1.25, 0.5, "ink"), box(16.6, 2.55, 5.0, 1.25, 0.5, "ink"), ...[0.7, 7.05, 13.6].map((x) => box(x, 0, 0.8, 4.7, 0.4, "white")), box(20.3, 0, 2.2, 4.75, 0.3, "white"), box(10.7, 4.65, 21.5, 0.25, 0.34, "steel"),
    unit(17.6, 0, -0.75, 2.0, 1.9, 1.0, "white"), box(17.6, 0.7, 1.5, 0.8, 1.29, "ink", -1.24), unit(5, 4.8, 9, 2.0, 1.3, 1.8), unit(13.5, 4.8, 9.5, 1.5, 1.4, 1.5), unit(4.2, 4.8, 15.8, 1.3, 0.8, 1.2),
    // the pole sign by the corner
    unit(1.6, 0, -17.2, 0.3, 5.0, 0.3, "steel")],
  signs: [letters(10.6, 3.84, 13.6, 0.72, "LIQUOR · WINE · BEER", "#1c1c1f", 0.1, "#fff1d0"), { x: 4.1, y: 2.75, w: 4.4, h: 0.8, lines: ["WEST END DISCOUNT"], bg: "#17181b", ink: "#e8543a", tube: "#ff6a4a", out: 0.56, neon: 0.8 }, { x: 17.6, y: 1.55, w: 1.5, h: 0.3, lines: ["ICE"], bg: "#2a68b0", ink: "#ffffff", out: 1.32, neon: 0.2 },
    { x: 1.6, y: 5.0, w: 2.6, h: 1.8, lines: ["LIQUORS", "& WINES", "park here, not there"], bg: "#17181b", ink: "#f4efe2", tube: "#ff6a4a", out: 17.4, neon: 0.8 }],
  flank: { at: "left", windows: [], ops: [box(9, 0, 18.1, 0.5, 0.08, "concrete"), box(9, 4.65, 18.1, 0.25, 0.2, "steel")] },
};
// 2816: a dark flat roof, a little glass box and a white fascia, with a two sided billboard standing on it.
const miDoors = [{ x: 9.2, w: 1.2, h: 2.4, name: "2816 West End Avenue" }];
const middle: Lot = {
  id: "strip/2816-west-end", name: "2816 West End Avenue", side: "N", u: [-157.7, -138.95], front: -29.2, depth: 21.6, height: 4.5, wall: "white",
  ...join(shopfront(18.75, 3.0, "ink", 3, miDoors, { x0: 5.0, x1: 10.2, base: 0.4 }), { windows: [{ x: 12.6, y: 0.5, w: 3.6, h: 2.2, cols: 3, ...dark }, { x: 16.4, y: 0.5, w: 3.2, h: 2.2, cols: 3, ...dark }],
    ops: [box(14.1, 2.95, 9.2, 1.45, 0.9, "trimWhite"), box(14.1, 2.8, 9.3, 0.16, 0.95, "ink"), box(7.6, 0, 5.2, 0.42, 0.24, "deckWood"), ...[10.4, 14.5, 18.4].map((x) => box(x, 0, 0.4, 2.8, 0.3, "stone")), unit(2.3, 0, -1.3, 4.5, 3.0, 2.6, "slate"), unit(2.3, 3.0, -1.3, 4.7, 0.18, 2.8, "trimWhite"), box(9.4, 4.4, 18.75, 0.2, 0.14, "ink"),
      ...[4, 11, 17].map((b) => unit(2.2, 4.5, b, 0.35, 2.4, 0.35, "brown")), ...[1.5, 2.9].map((x) => unit(x, 6.6, 10.5, 0.2, 4.3, 14.6, "steel")), unit(2.2, 6.4, 10.5, 2.3, 0.15, 15, "brown"), unit(3.04, 6.9, 10.5, 0.1, 3.7, 14, "navy"), unit(1.36, 6.9, 10.5, 0.1, 3.7, 14, "trimWhite"),
      unit(12.5, 4.5, 15, 1.7, 1.4, 1.7), unit(8.5, 4.5, 15.4, 1.0, 0.9, 1.0), unit(17, 4.5, 14, 1.4, 0.5, 1.2, "steel")] }),
  doors: miDoors, signs: [{ x: 13.6, y: 3.2, w: 3.6, h: 0.9, lines: ["2816"], bg: "#e79a76", ink: "#ffffff", out: 0.96, neon: 0.5 }],
  note: "The fascia sign is too coarse to read in the scan and no listing names a tenant: it shows the number",
};
// 2804: the filling station, a white shop with a red base, a red and white fascia, and a big canopy over the pumps.
const kwDoors = [{ x: 14.2, w: 1.9, h: 2.3, name: "Kwik Sak" }], CX = 18.65, CB = -15.6;
const kwikSak: Lot = {
  id: "way/704700694", name: "Kwik Sak", side: "N", u: [-138.9, -119.4], front: -36.2, depth: 14.8, height: 4.5, wall: "white",
  windows: [{ x: 11.2, y: 0.7, w: 3.2, h: 1.8, cols: 3, ...dark }, { x: 17.2, y: 0.7, w: 3.2, h: 1.8, cols: 3, ...dark }], doors: kwDoors,
  ops: [box(9.75, 0, 19.5, 0.95, 0.12, "redPaint"), box(3.3, 1.6, 5.2, 1.7, 0.1, "roofTin"), box(13.3, 2.75, 12.4, 0.4, 1.35, "redPaint"), box(13.3, 3.15, 12.4, 0.75, 1.3, "trimWhite"), box(13.3, 3.9, 12.4, 0.4, 1.35, "redPaint"), unit(8, 4.5, 9, 1.7, 1.5, 1.4), unit(15.4, 4.5, 9, 1.6, 1.5, 1.4), unit(12, 4.5, 8.2, 0.9, 0.6, 0.9, "steel"),
    // the canopy: red ribs over a white fascia, two posts, two pumps on yellow kerbs
    unit(CX, 4.55, CB, 11.3, 0.3, 15.8, "brown"), ...[-5.7, 5.7].flatMap((d): Op[] => [unit(CX + d, 4.45, CB, 0.25, 0.95, 16.1, "trimWhite"), unit(CX + d * 1.012, 4.4, CB, 0.27, 0.24, 16.2, "redPaint")]), ...[-7.95, 7.95].flatMap((d): Op[] => [unit(CX, 4.45, CB + d, 11.6, 0.95, 0.25, "trimWhite"), unit(CX, 4.4, CB + d * 1.008, 11.7, 0.24, 0.27, "redPaint")]),
    ...Array.from({ length: 13 }, (_, i) => unit(CX, 4.85, CB - 7.2 + i * 1.2, 11.1, 0.12, 0.35, "copperRed")), ...[-2.9, 2.9].flatMap((d): Op[] => [unit(CX + d, 0, CB - 0, 0.4, 4.5, 0.4, "steel"), unit(CX + d, 0, CB, 1.3, 0.18, 9, "yellow"), ...[-2.7, 2.7].flatMap((b): Op[] => [unit(CX + d, 0.18, CB + b, 0.8, 1.75, 0.6, "redPaint"), unit(CX + d, 1.0, CB + b, 0.84, 0.6, 0.62, "ink")])]),
    // the price sign at the drive
    unit(1.4, 0, -18.5, 0.35, 3.2, 0.35, "steel")],
  signs: [letters(13.3, 3.24, 3.0, 0.56, "KWIK SAK", "#b3221f", 1.38, "#ff5a4a"), letters(CX - 3.6, 4.62, 3.0, 0.6, "KWIK SAK", "#b3221f", 23.75, "#ff5a4a"), { x: 1.4, y: 3.2, w: 1.9, h: 3.2, lines: ["KWIK SAK", "REGULAR", "2.79", "cheaper than", "parking"], bg: "#b3221f", ink: "#ffffff", out: 18.75, neon: 0.8 }],
  flank: { at: "right", windows: [], ops: [box(4, 2.75, 8, 1.55, 0.5, "trimWhite"), box(4, 2.75, 8, 0.4, 0.55, "redPaint"), box(4, 3.9, 8, 0.4, 0.55, "redPaint"), box(7.4, 0, 14.8, 0.95, 0.08, "redPaint")] },
  note: "The pump price is made up",
};
// The gyro trailer beside it on a strip of green turf.
const gyDoors = [{ x: 6.0, w: 1.0, h: 2.2, name: "Daddy's Gyro" }];
const gyro: Lot = {
  id: "way/1392200196", name: "Daddy's Gyro", side: "N", u: [-111.3, -104.4], front: -47.0, depth: 2.6, height: 3.1, wall: "redPaint", outline: [[-111.3, -47], [-104.4, -47], [-104.4, -49.6], [-111.3, -49.6]],
  windows: [{ x: 3.4, y: 1.15, w: 1.9, h: 1.0, cols: 2, ...dark }], doors: gyDoors,
  ops: [awning(3.4, 2.1, 2.3, "green", 0.9, 0.45), box(3.4, 0.95, 2.1, 0.12, 0.35, "steel"), box(3.45, 2.9, 7.0, 0.3, 0.15, "trimWhite"), box(3.45, 0, 7.0, 0.35, 0.1, "ink"), { k: "deck", x0: -0.4, x1: 7.2, from: -3.0, to: -0.1, y: 0.05, tone: "turf", turf: true }, ...[0.9, 4.0].map((x): Op => ({ k: "umbrella", x, y: 0.05, back: -1.9, r: 1.0, tone: "awningRed" })), unit(6.4, 3.1, 1.3, 0.7, 0.5, 0.7)],
  signs: [{ x: 1.25, y: 1.0, w: 1.9, h: 1.5, lines: ["DADDY'S", "GYRO"], bg: "#c43a30", ink: "#fff3dc", tube: "#ff7a5a", out: 0.12, neon: 0.8 }, { x: 5.0, y: 1.3, w: 0.75, h: 1.0, lines: ["EXTRA", "SAUCE: YES"], bg: "#f6eedb", ink: "#8d1f19", out: 0.1, neon: 0.2 }],
};
// A small white house with a blue gray roof behind the station, now an office.
const coDoors = [{ x: 9.9, w: 1.0, h: 2.15, name: "28th Avenue office" }], sash: Partial<Win> = { panes: "sash", frame: "white", trim: 0.1, cols: 1 };
const cottage: Lot = {
  id: "way/771352753", name: "28th Avenue office", side: "N", u: [-123.2, -111.4], front: -55.7, depth: 9.7, height: 3.0, wall: "white",
  outline: [[-123.2, -55.7], [-111.4, -55.7], [-111.4, -65.4], [-123.2, -65.4]],
  windows: [{ x: 1.4, y: 0.9, w: 0.9, h: 1.4, ...sash }], doors: coDoors,
  ops: [...roofBack(0, 8.6, 3.0, 2.7, 0, 9.7, "slate", "white"), { k: "ridge", x0: 6.0, x1: 12.1, y: 2.85, from: 2.0, to: 7.6, h: 1.8, tone: "slate" }, box(9.9, 2.3, 1.6, 0.12, 0.8, "trimWhite"), unit(11.0, 3.0, 8.4, 0.6, 2.6, 0.6, "red"), box(5.9, 0, 11.8, 0.35, 0.08, "copperRed")],
  signs: [letters(4.6, 1.5, 4.4, 0.95, "OFFICE", "#3c4750", 0.08)],
  flank: { at: "right", windows: [{ x: 3.2, y: 0.9, w: 1.0, h: 1.4, ...sash }, { x: 7.4, y: 0.9, w: 1.0, h: 1.4, ...sash }] },
  note: "Two painted words on the gable cannot be read in the scan and no tenant was found",
};

// 2714: an empty restaurant, a long cream wall between square piers with white caps and a taller portal over the door.
const deDoors = [{ x: 25.2, w: 2.0, h: 2.5, name: "2714 West End Avenue (for lease)" }];
const eatery: Lot = {
  closed: true, id: "way/766403576", name: "2714 West End Avenue", side: "N", u: [-87.2, -54.0], front: -33.8, depth: 15.2, height: 6.0, wall: "cream",
  windows: [{ x: 2.6, y: 1.2, w: 2.4, h: 1.0, cols: 2, ...dark }, ...[6.2, 7.8, 9.4, 11.0].map((x): Win => ({ x, y: 1.2, w: 0.85, h: 1.1, cols: 1, ...dark })), { x: 16.5, y: 0.35, w: 5.8, h: 2.15, cols: 4, ...dark }, { x: 21.2, y: 0.35, w: 1.0, h: 2.15, cols: 1, ...dark }, { x: 29.4, y: 0.35, w: 1.7, h: 2.3, cols: 2, ...dark }], doors: deDoors,
  ops: [...[0.45, 13.0, 20.0, 32.75].flatMap((x): Op[] => [box(x, 0, 0.9, 6.3, 0.35, "cream"), box(x, 6.3, 1.1, 0.35, 0.45, "trimWhite")]), box(16.6, 0, 33.2, 0.3, 0.12, "trimWhite"), box(16.6, 5.75, 33.2, 0.35, 0.22, "trimWhite"), box(6.7, 3.0, 11, 1.9, 0.08, "trimCream"), box(16.5, 3.0, 5.6, 1.9, 0.08, "trimCream"), box(29.9, 3.0, 4.2, 1.9, 0.08, "trimCream"),
    box(25.2, 2.9, 5.6, 3.7, 0.5, "cream"), ...[22.8, 27.6].map((x) => box(x, 0, 0.8, 6.4, 0.6, "cream")), cornice(6.5, "trimWhite", 0.55, 0.75, 0, 22.1, 28.3), box(25.2, 2.75, 5.6, 0.22, 0.65, "trimWhite"), awning(25.2, 2.55, 3.4, "ink", 1.3, 0.75),
    { k: "unit", x: 28.6, y: 6.0, back: 7.6, w: 8.0, h: 0.12, d: 13.8, tone: "brown" }, ...[[3.4, 11], [9.7, 13], [9.7, 6.5], [15.8, 13], [15.8, 6.4], [18.5, 9], [19, 4], [21.4, 12.8]].map(([x, b]) => unit(x!, 6.0, b!, 1.2, 1.0, 1.5)), unit(28.3, 6.1, 5.2, 0.8, 0.8, 1.8), unit(28.3, 6.1, 9, 0.8, 0.8, 1.8)],
  signs: [{ x: 25.2, y: 3.6, w: 3.9, h: 1.5, lines: ["FOR LEASE", "2714"], bg: "#efe3c4", ink: "#4a4335", out: 0.56, neon: 0.1 }, { x: 16.5, y: 1.1, w: 1.5, h: 0.7, lines: ["SEATS 200", "currently 0"], bg: "#f6f1e2", ink: "#4a4335", out: 0.1, neon: 0 }],
  flank: { at: "left", windows: [{ x: 2.6, y: 1.2, w: 1.6, h: 1.4, cols: 1, ...dark }, { x: 6.0, y: 1.2, w: 1.6, h: 1.4, cols: 1, ...dark }, { x: 9.4, y: 1.2, w: 1.6, h: 1.4, cols: 1, ...dark }], ops: [box(7.6, 5.75, 15.2, 0.35, 0.2, "trimWhite"), box(0.4, 0, 0.8, 6.3, 0.3, "cream"), box(14.8, 0, 0.8, 6.3, 0.3, "cream")] },
  note: "Listed for lease since 2024, the old sign has been taken off the portal",
};

// McDonald's: black front with three lit window bands under a thin yellow brow, white flat roof, gray side toward the garage.
const mcDoors = [{ x: 12.9, w: 1.5, h: 2.3, name: "McDonald's" }];
const mcdonalds: Lot = {
  id: "way/633818717", name: "McDonald's", side: "N", u: [-36.5, -21.5], front: -61.1, depth: 31, frontDepth: 28, height: 5.3, wall: "black", outline: [[-36.5, -61.1], [-21.5, -61.1], [-21.5, -89.2], [-24.4, -89.2], [-24.4, -92.1], [-32.1, -92.1], [-32.1, -89.2], [-36.5, -89.2]],
  blocks: [{ x: [4.4, 12.1], back: [28, 31], top: 3.6, wall: "concrete" }],
  windows: [{ x: 3.6, y: 0.8, w: 3.2, h: 1.3, cols: 2, ...dark }, { x: 7.5, y: 0.8, w: 3.4, h: 1.3, cols: 2, ...dark }, { x: 11.0, y: 0.8, w: 1.4, h: 1.3, cols: 1, ...dark }], doors: mcDoors,
  ops: [box(3.6, 2.45, 3.4, 1.05, 0.12, "trimCream"), box(7.6, 2.45, 3.6, 1.05, 0.12, "trimCream"), box(11.5, 2.45, 3.0, 1.05, 0.12, "trimCream"), box(0.6, 0, 1.2, 5.1, 0.25, "roofTin"), box(14.6, 0, 0.7, 5.1, 0.2, "ink"),
    { k: "poly", pts: [[-0.6, 5.0], [7.5, 5.45], [15.6, 5.0], [15.6, 5.25], [7.5, 5.8], [-0.6, 5.25]], out: 1.1, thick: 1.4, tone: "yellow" }, unit(8.2, 5.25, 14, 12.6, 0.2, 26, "trimWhite"), ...[[4, 21, 2.4], [9.5, 23, 1.6], [10.5, 14, 2.6], [6, 11.5, 1.4], [5.2, 7, 1.4]].map(([x, b, w]) => unit(x!, 5.4, b!, w!, 1.2, 1.8)), unit(0.7, 5.3, 8, 1.3, 1.3, 12, "roofTin"),
    // the order boards of the drive-through
    ...[-12.5, -5.5].flatMap((b): Op[] => [unit(19.6, 0, -b + 0, 0.5, 2.1, 1.5, "ink"), unit(19.6, 2.5, -b, 2.6, 0.2, 2.2, "yellow"), unit(20.6, 0, -b + 0.9, 0.18, 2.5, 0.18, "steel")]), unit(8.0, 0, -45.6, 0.45, 5.4, 0.45, "steel")],
  signs: [{ x: 8.0, y: 5.3, w: 3.6, h: 1.5, lines: ["McDonald's", "DRIVE THRU"], bg: "#7d1a20", ink: "#ffffff", tube: "#ffc72c", out: 45.9, neon: 0.8 }, letters(7.6, 3.75, 6.4, 0.95, "McDonald's", "#ffffff", 0.14), { x: 13.2, y: 3.75, w: 1.6, h: 0.9, lines: ["DRIVE", "THRU"], bg: "#17181b", ink: "#ffc72c", tube: "#ffc72c", out: 0.24, neon: 0.7 }],
  flank: { at: "right", windows: [...row(1, 13, 4, 0.8, 2.3, 1.6, { cols: 2, ...dark }), { x: 18.5, y: 1.0, w: 1.4, h: 1.3, cols: 1, ...dark }, { x: 23.5, y: 1.0, w: 1.4, h: 1.3, cols: 1, ...dark }], ops: [box(14, 3.0, 28, 0.9, 0.12, "trimCream"), box(14, 5.05, 28, 0.3, 0.2, "yellow"), box(18.5, 2.5, 2.4, 0.18, 0.9, "yellow"), box(23.5, 2.5, 2.4, 0.18, 0.9, "yellow")], signs: [letters(8, 4.0, 5.0, 0.85, "McDonald's", "#ffffff", 0.12)] },
};

// Carl Wood's Garage, 108 28th Avenue: a tan block with a red band, a deep yard with the shop doors, a second white roof beside McDonald's.
const caDoors = [{ x: 16.2, w: 1.1, h: 2.2, name: "Carl Wood's Garage" }], shed: Partial<Win> = { cols: 2, ...dark };
const garage: Lot = {
  id: "way/771279712", name: "Carl Wood's Garage", side: "N", u: [-81.0, -62.6], front: -74.7, depth: 27.4, frontDepth: 12, height: 4.4, wall: "tan",
  outline: [[-81, -74.7], [-62.6, -74.7], [-62.6, -79.1], [-53.1, -79.1], [-53.1, -87.6], [-54, -99.5], [-64, -101.8], [-78.6, -101.8], [-78.6, -94.1], [-81, -94.1]],
  blocks: [{ x: [18.4, 27.9], back: [4.4, 13], top: 4.2, wall: "tan" }, { x: [2.4, 26.8], back: [12, 25], top: 4.8, wall: "brown" }],
  windows: [{ x: 5.4, y: 1.4, w: 1.2, h: 1.2, ...shed }, { x: 9.2, y: 1.4, w: 1.2, h: 1.2, ...shed }, { x: 12.8, y: 1.4, w: 1.2, h: 1.2, ...shed }, { x: 21.2, y: 1.6, w: 1.6, h: 1.2, cols: 3, ...dark, deep: -4.4 }], doors: caDoors,
  ops: [box(9.2, 3.35, 18.4, 0.85, 0.14, "redPaint"), box(9.2, 4.2, 18.4, 0.25, 0.2, "trimWhite"), box(9.2, 0, 18.4, 0.3, 0.06, "concrete"), { k: "ridge", x0: 0, x1: 18.4, y: 4.4, from: -0.1, to: 12.1, h: 0.7, tone: "trimWhite" },
    box(25.7, 0, 3.4, 2.9, -4.32, "roofTin", 4.4), ...[0.7, 1.4, 2.1].map((y) => box(25.7, y, 3.4, 0.07, -4.28, "steel", 4.4)), box(23.0, 0, 0.6, 3.4, -4.1, "tan", 4.4), { k: "ridge", x0: 18.4, x1: 27.9, y: 4.2, from: 4.0, to: 13, h: 0.5, tone: "trimWhite" }, unit(14.6, 4.8, 18.4, 24.2, 0.14, 12.8, "steel"), unit(23, 4.9, 16, 2.6, 1.6, 2.2), unit(8, 4.9, 15, 0.9, 0.7, 0.9)],
  signs: [{ x: 8.4, y: 3.42, w: 3.0, h: 0.7, lines: ["CARL WOOD'S"], bg: "#f4f1ea", ink: "#b3221f", out: 0.2, neon: 0.4 }, letters(12.2, 3.44, 3.6, 0.6, "GARAGE", "#ffffff", 0.18), { x: 7.3, y: 1.5, w: 1.6, h: 0.7, lines: ["IT MADE THAT", "NOISE AT HOME"], bg: "#f4f1ea", ink: "#4a4335", out: 0.1, neon: 0 }],
  extra: { windows: wall("W", -81, [-78, -82], [1.4], 1.1, 1.2) },
  note: "The scan shows a red band with two short words, the name comes from the listing at this address",
};
const gaDoors = [{ x: 2.0, w: 1.0, h: 2.2, name: "Garage annex" }];
const annex: Lot = {
  id: "strip/garage-annex", name: "Garage annex", side: "N", u: [-53.0, -42.1], front: -71.9, depth: 15.8, height: 3.9, wall: "tan", windows: [{ x: 5.6, y: 1.5, w: 1.2, h: 1.0, ...shed }], doors: gaDoors,
  ops: [{ k: "ridge", x0: -0.2, x1: 11.1, y: 3.85, from: -0.25, to: 16, h: 0.8, tone: "trimWhite" }, box(5.45, 0, 10.9, 0.3, 0.06, "concrete"), ...Array.from({ length: 8 }, (_, i) => unit(0.8 + i * 1.35, 4.2, 7.9, 0.07, 0.48, 14, "roofTin"))],
  signs: [{ x: 8.0, y: 2.0, w: 2.2, h: 1.2, lines: ["McDONALD'S", "THAT WAY"], bg: "#e9dcc0", ink: "#a8791c", out: 0.1, neon: 0.1 }],
};

// ------------------------------------------------------------------------------------------------------------------------- south side, 26th to 29th

// 2801: a two storey red brick corner with the corner cut off for the door. Dark shop glass below, white windows above.
const brDoors = [{ x: 5.3, w: 1.1, h: 2.4, name: "2801 West End Avenue (for lease)" }, { x: 7.4, w: 1.0, h: 2.4, name: "2801 West End Avenue upstairs" }];
const corner: Lot = {
  id: "way/446534677", name: "2801 West End Avenue", side: "S", u: [-65.0, -56.7], front: 14.7, depth: 20.4, height: 8.6, wall: "red", outline: [[-65, 14.7], [-56.7, 14.7], [-56.7, 35.1], [-65, 35.1]],
  windows: [{ x: 2.3, y: 0.7, w: 3.8, h: 2.1, cols: 3, ...dark }, { x: 2.0, y: 4.9, w: 1.0, h: 1.7, ...sash }, { x: 4.9, y: 4.9, w: 1.7, h: 1.7, ...sash, cols: 2 }], doors: brDoors,
  ops: [box(4.15, 2.95, 8.3, 0.45, 0.2, "ink"), box(4.15, 8.3, 8.3, 0.35, 0.16, "steel"), box(4.15, 0, 8.3, 0.55, 0.1, "ink"), awning(2.4, 3.0, 4.4, "ink", 1.0, 0.7), unit(4.5, 8.6, 9, 1.2, 1.0, 1.2)],
  signs: [{ x: 4.4, y: 3.65, w: 4.2, h: 0.75, lines: ["FOR LEASE", "corner of 28th, 2,006 sq ft"], bg: "#f0eadc", ink: "#7a241b", out: 0.12, neon: 0.1 }],
  flank: { at: "left", windows: [{ x: 1.9, y: 0.7, w: 2.6, h: 2.1, cols: 2, ...dark }, ...[2.6, 7.2, 11.8, 16.6].map((x): Win => ({ x, y: 4.9, w: 1.1, h: 1.7, ...sash })), { x: 17.6, y: 1.1, w: 1.1, h: 1.5, ...sash } as Win], ops: [box(2.1, 2.95, 4.2, 0.45, 0.2, "ink"), box(10.2, 8.3, 20.4, 0.35, 0.16, "steel"), awning(2.0, 3.0, 3.2, "ink", 0.9, 0.7), box(12.4, 0.0, 15.6, 4.2, 0.05, "black")], signs: [letters(11.4, 1.6, 5.4, 2.0, "150", "#ffffff", 0.1)] },
  note: "2801 is listed for lease since May 2026. The 150 on the 28th Avenue wall is in the scan. The real corner is cut off, here it is square",
};
const beDoors = [{ x: 9.7, w: 1.2, h: 2.4, name: "Begonia Labs" }];
const begonia: Lot = {
  id: "way/446534674", name: "Begonia Labs", side: "S", u: [-77.9, -65.1], front: 14.6, depth: 23.8, height: 4.8, wall: "black",
  ...join(shopfront(12.8, 3.1, "ink", 3, beDoors, { x0: 0.3, x1: 12.5, base: 0.35, beam: 0.3 }), { ops: [box(6.4, 3.0, 12.8, 1.8, 0.24, "ink"), unit(4, 4.8, 9, 2.2, 1.4, 1.8), unit(8.6, 4.8, 8, 0.8, 0.5, 0.8), unit(6.4, 4.8, 12, 12.4, 0.12, 23.2, "trimWhite")] }), doors: beDoors,
  signs: [letters(6.3, 3.5, 6.6, 0.8, "BEGONIA LABS", "#ffffff", 0.28), { x: 2.6, y: 1.0, w: 1.8, h: 0.7, lines: ["ART INSIDE", "please look at it"], bg: "#efe9dc", ink: "#26262b", out: 0.12, neon: 0.1 }],
  note: "Vanderbilt's art space, read off the sign in the scan",
};
const grDoors = [{ x: 8.2, w: 1.6, h: 2.35, name: "2807 West End Avenue" }];
const gray2807: Lot = {
  id: "way/446534679", name: "2807 West End Avenue", side: "S", u: [-94.6, -78.0], front: 15.0, depth: 37, height: 4.6, wall: "gray",
  windows: [{ x: 4.1, y: 0.8, w: 5.0, h: 1.75, cols: 4, ...dark }, { x: 11.5, y: 0.8, w: 3.0, h: 1.75, cols: 3, ...dark }, { x: 14.7, y: 0.8, w: 1.5, h: 1.75, cols: 1, ...dark }], doors: grDoors,
  ops: [awning(8.2, 2.75, 3.2, "deckWood", 1.8, 1.5), box(8.2, 4.35, 3.4, 0.45, 0.4, "brass"), box(8.3, 4.45, 16.6, 0.25, 0.14, "steel"), ...sills([{ x: 4.1, y: 0.8, w: 5, h: 1 }, { x: 13, y: 0.8, w: 5, h: 1 }], "concrete"), unit(8.3, 4.6, 18.5, 16.2, 0.12, 36.4, "trimWhite"), unit(5, 4.7, 10, 0.8, 0.5, 0.6), unit(6.6, 4.7, 10, 0.8, 0.5, 0.6), unit(7, 4.7, 27, 2.2, 1.3, 1.6)],
  signs: [{ x: 8.2, y: 3.0, w: 2.2, h: 0.6, lines: ["2807"], bg: "#3b3128", ink: "#f0dcae", out: 1.86, neon: 0.4 }],
  note: "No readable sign and no listing: number only, the number itself is inferred from its neighbours",
};
const tbDoors = [{ x: 7.6, w: 1.1, h: 2.35, name: "Three Brothers Coffee" }, { x: 14.6, w: 1.2, h: 2.35, name: "2815 West End Avenue" }];
const brothers: Lot = {
  id: "strip/2813-west-end", name: "Three Brothers Coffee", side: "S", u: [-112.6, -94.8], front: 15.4, depth: 26, height: 4.8, wall: "slate",
  windows: [{ x: 1.6, y: 0.7, w: 1.4, h: 1.9, cols: 1, ...dark }, { x: 4.6, y: 0.7, w: 3.0, h: 1.9, cols: 2, ...dark }, { x: 10.4, y: 0.7, w: 3.6, h: 1.9, cols: 3, ...dark }, { x: 16.4, y: 0.7, w: 1.4, h: 1.9, cols: 1, ...dark }], doors: tbDoors,
  ops: [box(8.9, 4.6, 17.8, 0.25, 0.2, "trimWhite"), box(8.9, 0, 17.8, 0.4, 0.08, "steel"), box(14.9, 2.65, 4.6, 0.28, 0.4, "steel"), box(14.9, 3.0, 4.6, 1.4, 0.1, "ink"), unit(8.9, 4.8, 13, 17.4, 0.14, 25.4, "trimWhite"), unit(6, 4.9, 8, 0.7, 0.8, 0.7, "red"), unit(9.6, 4.9, 12, 0.7, 0.8, 0.7, "red"), unit(9, 4.9, 6, 1.3, 1.0, 1.0)],
  signs: [{ x: 5.0, y: 3.15, w: 6.0, h: 0.95, lines: ["THREE BROTHERS", "COFFEE"], bg: "#20282e", ink: "#f3e3c0", tube: "#ffd9a0", out: 0.12, neon: 0.7 }, { x: 14.9, y: 3.2, w: 3.6, h: 0.9, lines: ["2815"], bg: "#17181b", ink: "#e9e4d6", out: 0.16, neon: 0.4 }],
  note: "This building is missing on the map: its outline is measured in the scan. The coffee shop is listed at 2813, its place in the row is a guess",
};

// 2609: J. Alexander's. Blue gray walls, a wide brown metal roof sloping down to the front, a flat white roof full of machines behind.
const jaDoors = [{ x: 15.4, w: 1.9, h: 2.45, name: "J. Alexander's" }];
const alexanders: Lot = {
  id: "way/765336721", name: "J. Alexander's", side: "S", u: [73.4, 103.9], front: 14.6, depth: 53.6, frontDepth: 36, height: 5.0, wall: "slate", outline: [[73.4, 14.6], [103.9, 14.6], [103.9, 50.6], [94.9, 50.6], [94.9, 68.2], [73.4, 68.2]],
  blocks: [{ x: [9, 30.5], back: [36, 53.6], top: 5.0, wall: "slate" }, { x: [9, 16.8], back: [53.6, 59.6], top: 3.4, wall: "slate" }],
  windows: [...row(6.0, 13.6, 3, 0.7, 2.1, 2.0, { cols: 2, ...dark }), ...row(17.2, 25.4, 3, 0.7, 2.2, 2.0, { cols: 2, ...dark })], doors: jaDoors,
  ops: [box(15.25, 0, 30.5, 0.6, 0.12, "stone"), box(2.4, 4.7, 4.8, 0.35, 0.2, "trimWhite"), box(28.4, 4.7, 4.2, 0.35, 0.2, "trimWhite"), box(15.5, 3.35, 20.4, 0.5, 0.7, "deckWood"), ...[5.3, 9.9, 13.9, 16.9, 21.2, 25.6].map((x) => box(x, 0, 0.5, 3.4, 0.6, "stone")), awning(15.4, 2.75, 3.2, "ink", 1.6, 0.5),
    ...[[12, 15, 3.4], [18, 17, 2.6], [9, 21, 2.0], [7.5, 27, 3.0], [16, 27, 2.6], [22, 31, 1.6], [14, 42, 1.8], [20, 44, 2.0], [25, 41, 2.0], [13, 48, 4.0]].map(([x, b, w]) => unit(x!, 5.0, b!, w!, 1.3, 1.9)), ...[[17, 13.2, 25.8, 0.3], [17, 35.6, 28, 0.3]].map(([x, b, w, d]) => unit(x!, 5.0, b!, w!, 0.7, d!, "steel")), unit(15.4, 5.0, 25, 30, 0.1, 21, "trimWhite")],
  signs: [letters(15.4, 3.42, 7.6, 0.42, "J. ALEXANDER'S", "#f2e6c8", 0.76, "#ffe2a8"), { x: 28.4, y: 1.2, w: 1.4, h: 1.5, lines: ["J. ALEXANDER'S", "WOOD-FIRED", "STEAKS"], bg: "#2a2420", ink: "#f2e6c8", out: 0.16, neon: 0.3 }],
  flank: { at: "left", windows: row(9.5, 17, 3, 1.6, 1.8, 2.3, { cols: 1, ...dark }), ops: [box(18, 0, 36, 0.5, 0.1, "stone"), box(18, 4.75, 36, 0.3, 0.16, "trimWhite"), { k: "poly", pts: [[-1.0, 4.2], [11.0, 6.9], [11.0, 7.12], [-1.0, 4.42]], out: -4.9, thick: 21.4, tone: "brown" }, { k: "poly", pts: [[0.05, 4.4], [10.8, 4.4], [10.8, 6.86]], out: -5.1, thick: 21, tone: "slate" }, ...Array.from({ length: 21 }, (_, i): Op => ({ k: "poly", pts: [[-1.0, 4.42], [11.0, 7.12], [11.0, 7.2], [-1.0, 4.5]], out: -5.4 - i, thick: 0.08, tone: "plank" }))] },
};

// ------------------------------------------------------------------------------------------------------------------------- off the avenue: 27th, 28th and 29th Avenue

// Springwater, 115 27th Avenue North: a long low bar with two gabled ends toward the street, a porch between them and a tin roofed lean-to with a sun painted on it.
const spDoors = [{ x: 14.3, w: 1.2, h: 2.15, name: "Springwater Supper Club" }];
const springwater: Lot = {
  id: "way/633672434", name: "Springwater Supper Club", side: "N", u: [113.7, 132.7], front: -10.2, depth: 16.4, height: 2.9, wall: "white", outline: [[107.5, -10.2], [132.7, -10.2], [132.7, -29.6], [118.1, -29.6], [118.1, -27.9], [107.5, -27.9]],
  blocks: [{ x: [-6.2, 0], back: [3.5, 16.5], top: 2.7, wall: "redPaint" }, { x: [4.4, 19], back: [16.4, 19.4], top: 2.8, wall: "white" }],
  windows: [{ x: 2.0, y: 0.95, w: 1.3, h: 1.0, cols: 2, ...dark }, { x: 7.0, y: 0.95, w: 1.7, h: 1.0, cols: 2, ...dark, deep: -0.05 }, { x: 10.6, y: 0.95, w: 1.7, h: 1.0, cols: 2, ...dark, deep: -0.05 }, { x: 17.0, y: 0.95, w: 1.0, h: 1.0, cols: 1, ...dark }], doors: spDoors,
  ops: [{ k: "ridge", x0: 0.1, x1: 18.9, y: 2.75, from: -0.5, to: 16.8, h: 2.7, tone: "slate" }, ...roofBack(0, 4.2, 2.9, 2.3, -1.4, 7, "slate", "white", 0.3), ...roofBack(14.9, 19.0, 2.9, 2.3, -1.4, 7, "slate", "white", 0.3), box(2.1, 0, 4.2, 2.9, 1.42, "white", -0.02), box(17.0, 0, 4.1, 2.9, 1.42, "white", -0.02), box(9.5, 2.45, 10.7, 0.2, 1.3, "steel"), ...[6.6, 9.5, 12.4].map((x) => unit(x, 0, -1.2, 0.14, 2.5, 0.14, "ink")), box(2.1, 0.95, 1.5, 1.05, 1.46, "ink", -1.4), box(17.0, 0.95, 1.2, 1.05, 1.46, "ink", -1.4),
    // the lean-to: rusty sheets, posts, the painted wall
    unit(-3.0, 2.55, 2.0, 6.6, 0.16, 4.6, "copperRed"), ...Array.from({ length: 9 }, (_, i) => unit(-5.9 + i * 0.75, 2.7, 2.0, 0.08, 0.1, 4.6, "red")), unit(-3.0, 2.72, 8.2, 6.4, 0.12, 6.4, "steel"), unit(-3.0, 2.72, 13.8, 6.4, 0.14, 5.0, "copperRed"), ...[-6.0, -3.0, -0.2].map((x) => unit(x, 0, 0, 0.16, 2.6, 0.16, "brown")), unit(-3.0, 0, 0.1, 6.0, 0.95, 0.12, "redPaint"),
    unit(1.6, 4.6, 7.6, 1.3, 0.9, 1.3), unit(16.4, 4.6, 7.6, 1.3, 0.9, 1.3)],
  signs: [letters(9.5, 2.68, 7.0, 0.7, "SPRINGWATER", "#f3e7c9", 1.4, "#ff8a4a"), { x: 11.9, y: 1.0, w: 1.4, h: 0.9, lines: ["LIVE MUSIC", "also dead music"], bg: "#7a1f18", ink: "#ffe9b0", out: 0.1, neon: 0.5 }, { x: -3.0, y: 0.98, w: 4.6, h: 1.4, lines: ["SPRINGWATER", "SUPPER CLUB & LOUNGE"], bg: "#a8341f", ink: "#ffd34d", tube: "#ffb13a", out: -3.3, neon: 0.7 }],
};

// The long white hall on 28th at Poston Avenue under a dark blue ribbed roof, with a taller white wing and an outside stair behind.
const haDoors = [{ x: 11.4, w: 2.2, h: 2.5, name: "28th Avenue hall" }];
const barn: Lot = {
  id: "way/771352752", name: "28th Avenue hall", side: "S", u: [105.2, 144.6], front: 10.7, depth: 28, frontDepth: 15.6, height: 3.6, wall: "white", outline: [[105.2, 10.7], [144.6, 10.7], [144.6, 26.3], [137.7, 26.3], [137.7, 36.6], [132, 36.6], [132, 38.5], [105.2, 38.5]],
  blocks: [{ x: [7, 39.4], back: [15.6, 25.8], top: 6.4, wall: "white" }, { x: [12.6, 39.4], back: [25.8, 27.8], top: 3.2, wall: "white" }],
  windows: [3.0, 7.6, 18.4, 25.4, 32.4].map((x): Win => ({ x, y: 1.2, w: 1.0, h: 1.3, cols: 1, ...dark })), doors: haDoors,
  ops: [{ k: "ridge", x0: -0.4, x1: 39.8, y: 3.45, from: -0.5, to: 16.2, h: 3.1, tone: "slate" }, ...Array.from({ length: 32 }, (_, i): Op => ({ k: "ridge", x0: -0.3 + i * 1.29, x1: -0.2 + i * 1.29, y: 3.52, from: -0.5, to: 16.2, h: 3.12, tone: "steel" })), box(19.7, 0, 39.4, 0.5, 0.1, "stone"), ...[1, 6, 14, 22, 29, 36, 38.6].map((x) => box(x, 0, 0.18, 3.5, 0.1, "trimCream")), box(11.4, 2.55, 2.8, 0.2, 0.3, "ink"),
    { k: "ridge", x0: 6.8, x1: 39.6, y: 6.35, from: 15.4, to: 26.2, h: 1.9, tone: "brown" }],
  signs: [{ x: 14.6, y: 1.4, w: 1.7, h: 0.8, lines: ["28TH AVENUE", "HALL"], bg: "#2b3540", ink: "#f0ead8", out: 0.1, neon: 0.2 }],
  extra: { windows: wall("W", 105.2, [30, 34.5], [3.9], 1.1, 1.6, { panes: "sash", frame: "white" }) }, note: "No sign to read and no listing found: the name is generic",
};
/** The two tall gabled houses behind it, with two storey porches. */
const gabled = (id: string, name: string, u: readonly [number, number], front: number, depth: number, tone: Wall, no: string): Lot => {
  const W = u[1] - u[0], m = W / 2, doors = [{ x: m + 1.6, w: 1.0, h: 2.2, name }];
  const up = [...row(0.6, W - 0.6, 4, 3.9, 0.95, 1.5, sash), ...row(0.6, W - 0.6, 4, 6.8, 0.95, 1.4, sash)];
  return {
    id, name, side: "N", u, front, depth, height: 8.6, wall: tone, windows: [...up, { x: 1.8, y: 0.9, w: 1.4, h: 1.5, ...sash, cols: 2 }, { x: W - 1.8, y: 0.9, w: 1.4, h: 1.5, ...sash, cols: 2 }], doors,
    ops: [...roofBack(0, W, 8.6, 3.2, 0, depth, "slate", tone, 0.4), ...sills(up, "trimWhite", 0.1, 0.1), ...[0.12, W - 0.12].map((x) => box(x, 0, 0.24, 8.6, 0.06, "trimWhite")), box(m, 0, W, 0.4, 0.08, "concrete"), unit(m, 3.0, -1.0, 7.4, 0.2, 2.0, "trimWhite"), ...[-3.5, -1.2, 1.2, 3.5].map((d) => unit(m + d, 0, -1.85, 0.18, 5.7, 0.18, "trimWhite")), unit(m, 3.2, -1.9, 7.2, 0.95, 0.08, "trimWhite"), ...roofBack(m - 3.8, m + 3.8, 5.6, 1.5, -2.0, 0, "slate", tone, 0.3)],
    signs: [{ x: m + 0.4, y: 2.45, w: 0.8, h: 0.3, lines: [no], bg: "#22282e", ink: "#f2eee2", out: 0.1, neon: 0 }], flank: { at: "left", windows: [0.9, 3.9, 6.8].flatMap((y) => row(1, depth - 1, 4, y, 0.95, 1.5, sash)) },
    extra: { windows: [...wall("E", u[1], spread(front - 1, front - depth + 1, 4), [0.9, 3.9, 6.8], 0.95, 1.5, { panes: "sash", frame: "white" }), ...wall("N", front - depth, spread(u[0] + 1, u[1] - 1, 3), [0.9, 3.9], 1.6, 1.6, { cols: 2, panes: "sash", frame: "white" })] }, note: "House numbers are inferred, the porch side is mirrored to the street",
  };
};
const grayHouse = gabled("way/771400605", "28th Avenue house", [117.7, 130.6], -17.4, 14.6, "gray", "115"), blueHouse = gabled("way/771400607", "28th Avenue house, blue", [132.4, 145.4], -17.5, 14.6, "slate", "117");

// 29th Avenue: a restaurant with a stone tower under a red cap, four brick storeys of doctors, and seven storeys of white and blue panels opposite.
const inDoors = [{ x: 13.7, w: 1.6, h: 2.35, name: "Indian Cuisine" }];
const towered: Lot = {
  id: "way/771400613", name: "Indian Cuisine", side: "S", u: [68.4, 84.0], front: 11.4, depth: 30, height: 4.2, wall: "cream", outline: [[67.9, 11.0], [73.2, 11.0], [73.2, 8.6], [84.0, 8.6], [84.0, 41.6], [78.2, 41.6], [78.2, 36], [69.8, 36], [68.4, 31.4]],
  blocks: [{ x: [0, 5.8], back: [24.6, 30], top: 3.4, wall: "cream" }],
  windows: [], doors: inDoors,
  ops: [// the glass room under a tile roof along the street
    unit(5.4, 0, -1.2, 10.6, 2.5, 2.3, "glass"), ...Array.from({ length: 9 }, (_, i) => unit(0.3 + i * 1.28, 0, -2.36, 0.14, 2.5, 0.14, "trimWhite")), ...[0.05, 1.2, 2.4].map((y) => unit(5.4, y, -2.38, 10.7, 0.14, 0.12, "trimWhite")), awning(5.4, 2.5, 11.0, "copperRed", 2.7, 1.5),
    // the tower on the corner
    unit(13.7, 2.7, 1.1, 5.0, 6.3, 5.2, "stone"), ...[11.35, 16.05].map((x) => unit(x, 0, 1.1, 0.7, 2.8, 5.2, "stone")), hip(13.7, 9.0, 5.4, 2.6, -1.7, 5.6, "copperRed"), unit(6, 4.2, 12, 11, 0.12, 22, "trimWhite"), unit(11.6, 4.3, 20, 2.4, 1.5, 2.2), unit(9.4, 4.3, 20, 1.5, 1.2, 1.6), unit(3, 4.3, 9, 1.2, 0.9, 1.2), unit(3, 4.3, 16, 1.4, 0.8, 1.2)],
  signs: [{ x: 13.7, y: 6.6, w: 3.6, h: 0.9, lines: ["INDIAN CUISINE"], bg: "#22406e", ink: "#ffffff", tube: "#9cc4ff", out: 1.56, neon: 0.8 }],
  flank: { at: "right", windows: [6, 10.5, 15, 20, 24.5].map((x): Win => ({ x, y: 0.9, w: 1.5, h: 1.4, cols: 2, panes: "pane", frame: "iron" })), ops: [box(14.5, 0, 24.4, 0.4, 0.1, "deckWood"), { k: "awning", x: 11, y: 2.6, w: 16.8, h: 1.1, out: 0.9, tone: "copperRed" }], signs: [{ x: 0.9, y: 6.6, w: 3.6, h: 0.9, lines: ["INDIAN CUISINE"], bg: "#22406e", ink: "#ffffff", tube: "#9cc4ff", out: 0.36, neon: 0.8 }] },
  note: "The tower sign reads Indian Cuisine in the scan, the restaurant's own name cannot be read or confirmed",
};
const meDoors = [{ x: 18.0, w: 1.9, h: 2.4, name: "29th Avenue medical offices" }], ribbon = [0.7, 4.3, 7.9, 11.5];
const medical: Lot = {
  id: "way/771400608", name: "29th Avenue medical offices", side: "S", u: [84.5, 131.2], front: 11.2, depth: 28, frontDepth: 17.4, height: 14.6, wall: "red", blocks: [{ x: [18.6, 46.7], back: [17.4, 28], top: 14.6, wall: "red" }], outline: [[84.5, 11.2], [112.6, 11.2], [112.6, 12.4], [131.2, 12.4], [131.2, 29.3], [115.6, 29.3], [115.6, 39.2], [84.5, 39.2]],
  windows: [...ribbon.flatMap((y): Win[] => [{ x: 36.2, y, w: 11.6, h: 1.9, cols: 9, ...dark }, { x: 25.6, y, w: 8.0, h: 1.9, cols: 6, ...dark }, { x: 8.4, y, w: 13.0, h: 1.9, cols: 9, ...dark }]), ...[4.2, 7.9, 11.5].map((y): Win => ({ x: 18.0, y, w: 4.6, h: 2.4, cols: 4, ...dark }))], doors: meDoors,
  ops: [box(23.4, 14.1, 46.7, 0.6, 0.2, "red"), box(23.4, 14.7, 46.8, 0.15, 0.24, "ink"), ...[0.6, 15.3, 20.7, 30.2, 42.6, 46.1].map((x) => box(x, 0, 1.0, 14.4, 0.7, "red")), ...ribbon.slice(1).flatMap((y) => [box(23.4, y - 1.35, 46.7, 1.3, 0.55, "red"), box(36.2, y, 11.6, 0.12, 0.6, "steel"), box(25.6, y, 8, 0.12, 0.6, "steel")]),
    ...[3.7, 7.3, 10.9].flatMap((y): Op[] => [{ k: "poly", pts: [[16.0, y - 2.2], [20.0, y], [20.0, y + 0.3], [16.0, y - 1.9]], out: 0.9, thick: 0.25, tone: "trimWhite" }, { k: "poly", pts: [[16.0, y - 1.3], [20.0, y + 0.9], [20.0, y + 0.98], [16.0, y - 1.22]], out: 0.9, thick: 0.08, tone: "trimWhite" }]), awning(18, 2.7, 4.4, "ink", 1.6, 0.4),
    unit(28, 14.8, 14, 6, 2.6, 4.5, "steel"), unit(17, 14.8, 12, 3.6, 2.2, 3.0), unit(34, 14.8, 17, 3.5, 1.6, 2.4, "red"), unit(10, 14.8, 10, 2.4, 1.2, 2.0)],
  signs: [{ x: 24.0, y: 2.75, w: 5.4, h: 0.6, lines: ["MEDICAL OFFICES"], bg: "#f0eadc", ink: "#4a2a22", out: 0.62, neon: 0.2 }], flank: { at: "left", windows: ribbon.flatMap((y) => row(2, 15, 3, y, 2.8, 1.9, { cols: 3, ...dark })) },
  note: "The scan labels two doctors here. Four storeys with ribbon windows and open stairs are seen, the glass between them is simplified",
};
const hoDoors = [{ x: 24.4, w: 2.2, h: 2.7, name: "29th Avenue North residences" }], HF = Array.from({ length: 6 }, (_, i) => 5.3 + i * 3.15), HX = [2.4, 6.8, 11.6, 16.0, 20.6, 25.2, 29.6, 33.6, 37.6];
const panels: Lot = {
  id: "way/704700706", name: "29th Avenue North residences", side: "N", u: [104.6, 144.0], front: -8.8, depth: 42, frontDepth: 17, height: 24.0, wall: "white", outline: [[104.6, -8.8], [144, -8.8], [144, -50.6], [128, -50.6], [128, -26], [104.6, -26]],
  blocks: [{ x: [23.4, 39.4], back: [17, 41.8], top: 24, wall: "white" }],
  windows: [...HF.flatMap((y) => HX.map((x): Win => ({ x, y, w: 1.75, h: 1.75, cols: 2, panes: "pane", frame: "white", trim: 0.12 }))), { x: 6.8, y: 0.5, w: 7.6, h: 2.9, cols: 5, ...dark }, { x: 15.6, y: 0.5, w: 6.6, h: 2.9, cols: 5, ...dark }, { x: 31.0, y: 0.5, w: 4.0, h: 2.9, cols: 3, ...dark }, { x: 36.4, y: 0.5, w: 4.0, h: 2.9, cols: 3, ...dark }], doors: hoDoors,
  ops: [box(19.7, 3.7, 39.4, 0.9, 0.4, "brown"), box(19.7, 0, 39.4, 0.4, 0.2, "brown"), ...[1.6, 11.2, 20.6, 28.6, 33.7, 38.9].map((x) => box(x, 0, 1.0, 3.7, 0.35, "brown")), awning(24.4, 3.0, 4.0, "ink", 1.8, 0.4), ...[4.6, 13.8, 22.9, 31.6].map((x) => box(x, 4.7, 0.9, 19.2, 0.1, "slate")), ...[1, 3, 5].map((i) => box(19.7, 4.75 + i * 3.15 + 3.15, 39.4, 0.2, 0.14, "slate")), box(19.7, 23.6, 39.6, 0.7, 0.3, "trimWhite"), unit(-0.9, 0, 8.6, 1.8, 24.6, 9, "brown")],
  signs: [{ x: 24.4, y: 3.85, w: 4.2, h: 0.6, lines: ["29TH AVENUE NORTH"], bg: "#2f3338", ink: "#ffffff", out: 0.46, neon: 0.6 }],
  flank: { at: "right", windows: HF.flatMap((y) => row(1, 41, 9, y, 1.75, 1.75, { cols: 2, panes: "pane", frame: "white", trim: 0.12 })), ops: [box(20.9, 3.7, 41.8, 0.9, 0.3, "brown"), ...[5.5, 14.4, 23.3, 32.2].map((x) => box(x, 4.7, 0.9, 19.2, 0.1, "slate"))] },
  extra: { windows: [...wall("N", -50.6, spread(129, 143, 3), HF, 1.75, 1.75, { cols: 2, frame: "white" }), ...wall("N", -25.8, spread(106, 127, 5), HF, 1.75, 1.75, { cols: 2, frame: "white" }), ...wall("W", 128, spread(-28, -49, 4), HF, 1.75, 1.75, { cols: 2, frame: "white" })] },
  note: "Seven storeys are seen, the name could not be found: street name only",
};

// 28th Avenue South: a two storey brick office with two long bands of glass, and the low brick home of the campus police.
const ofDoors = [{ x: 12.9, w: 1.7, h: 2.4, name: "111 28th Avenue South" }];
const office28: Lot = {
  id: "way/446534675", name: "111 28th Avenue South", side: "N", u: [-100.8, -75.0], front: -10.9, depth: 18.6, height: 7.7, wall: "orange",
  windows: [...[0.8, 4.4].flatMap((y) => [6.6, 19.2].map((x): Win => ({ x, y, w: 9.4, h: 2.0, cols: 8, ...dark }))), { x: 12.9, y: 4.4, w: 2.0, h: 2.0, cols: 2, ...dark }], doors: ofDoors,
  ops: [box(12.9, 7.2, 25.8, 0.55, 0.3, "concrete"), box(12.9, 3.3, 25.8, 0.75, 0.2, "orange"), ...[0.6, 11.5, 14.3, 25.2].map((x) => box(x, 0, 0.7, 7.2, 0.35, "orange")), ...[4.1, 9.0, 16.8, 21.7].map((x) => box(x, 0, 0.2, 7.2, 0.2, "ink")), awning(12.9, 2.6, 3.0, "ink", 1.3, 0.4), unit(12.9, 7.7, 9.3, 25.4, 0.12, 18.2, "roofTin"), unit(9, 7.8, 10, 2.6, 1.0, 1.6), unit(9.4, 7.8, 6.6, 3.0, 1.0, 1.6), unit(17, 7.8, 9, 1.6, 0.9, 1.4)],
  signs: [{ x: 12.9, y: 3.35, w: 2.4, h: 0.6, lines: ["111"], bg: "#2a2420", ink: "#f2e6c8", out: 0.26, neon: 0.3 }], extra: { windows: wall("N", -29.5, spread(-98, -78, 5), [1.0, 4.6], 1.6, 1.5, { cols: 2 }) },
};
const poDoors = [{ x: 11.4, w: 1.8, h: 2.3, name: "Vanderbilt University Police Department" }];
const police: Lot = {
  id: "way/771280089", name: "Vanderbilt University Police Department", side: "N", u: [-142.9, -120.0], front: -14.4, depth: 20.0, height: 4.4, wall: "orange",
  windows: [...row(1.2, 9.6, 3, 0.8, 1.9, 1.7, { cols: 2, ...dark }), ...row(13.4, 21.8, 3, 0.8, 1.9, 1.7, { cols: 2, ...dark })], doors: poDoors,
  ops: [box(11.45, 3.4, 22.9, 0.9, 0.5, "trimWhite"), box(11.45, 4.3, 22.9, 0.14, 0.55, "steel"), box(11.45, 0, 22.9, 0.45, 0.1, "brown"), ...[0.5, 9.9, 13.0, 22.4].map((x) => box(x, 0, 0.6, 3.4, 0.3, "orange")), unit(10, 4.4, 10, 19.5, 0.35, 18, "trimWhite"), unit(21.2, 4.4, 13, 1.8, 1.1, 1.8), unit(11.4, -0.02, -3.0, 2.0, 0.06, 5.4, "concrete"), unit(6, 0, -5.2, 0.12, 7.5, 0.12, "roofTin")],
  signs: [{ x: 5.4, y: 3.5, w: 8.4, h: 0.66, lines: ["VANDERBILT UNIVERSITY POLICE"], bg: "#17181b", ink: "#d8b45a", out: 0.56, neon: 0.6 }, { x: 14.0, y: 2.6, w: 1.0, h: 0.35, lines: ["be nice"], bg: "#f4f1ea", ink: "#33343a", out: 0.12, neon: 0 }],
  flank: { at: "right", windows: row(2, 18, 5, 0.9, 1.4, 1.5, { cols: 1, ...dark }), ops: [box(10, 3.7, 20, 0.6, 0.2, "trimWhite")] }, extra: { windows: wall("W", -142.9, spread(-16, -33, 5), [0.9], 1.4, 1.5) },
};

// 2611: three storeys of blank gray stucco with ivy on it, a rust brown gravel roof and big machine boxes on top.
const clDoors = [{ x: 4.2, w: 1.8, h: 2.4, name: "Vanderbilt Primary Care West End" }];
const clinic: Lot = {
  id: "way/662567312", name: "Vanderbilt Primary Care West End", side: "S", u: [28.6, 48.6], front: 14.6, depth: 44.2, height: 11.4, wall: "concrete", outline: [[28.6, 14.6], [48.6, 14.6], [48.6, 58.8], [37.6, 58.8], [37.6, 62.5], [31.4, 62.5], [31.4, 58.8], [28.6, 58.8]],
  blocks: [{ x: [11, 17.2], back: [44.2, 47.9], top: 12.6, wall: "concrete" }],
  windows: [{ x: 1.6, y: 0.5, w: 1.6, h: 2.2, cols: 2, ...dark }], doors: clDoors,
  ops: [box(10, 11.1, 20, 0.35, 0.12, "brown"), awning(4.2, 2.7, 3.4, "ink", 1.5, 0.5), unit(10, 11.4, 22, 19.4, 0.12, 43.4, "brown"), unit(8, 11.4, 8, 5.2, 2.8, 4.6, "concrete"), unit(9, 11.4, 20, 4.4, 1.8, 3.4), unit(10, 11.4, 30, 5.6, 2.2, 5.4, "trimWhite"), unit(15.5, 11.4, 31, 2.2, 1.3, 2.0), ...[[17.2, 0, 4.4, 5.4], [18.7, 0, 2.4, 7.6], [15.2, 0, 2.2, 3.2]].map(([x, y, w, h]) => box(x!, y!, w!, h!, 0.14, "green"))],
  signs: [letters(8.6, 5.2, 2.8, 1.0, "2611", "#2f3236", 0.1, "#dfe6ea"), { x: 9.6, y: 3.3, w: 5.4, h: 1.1, lines: ["VANDERBILT", "PRIMARY CARE WEST END"], bg: "#f4f1ea", ink: "#2b2b2b", out: 0.1, neon: 0.4 }],
  flank: { at: "left", windows: [], ops: [box(22, 11.1, 44.2, 0.35, 0.1, "brown"), ...[[7, 6, 5], [13.5, 7, 7.4], [21, 8, 6.2], [28, 6, 4]].map(([x, w, h]) => box(x!, 0, w!, h!, 0.12, "green"))] },
  extra: { windows: [...wall("W", 28.6, spread(18, 56, 7), [1.0, 4.7, 8.2], 2.2, 1.6, { cols: 2 }), ...wall("S", 58.8, [43.2], [4.7, 8.2], 2.2, 1.6, { cols: 2 })] },
  note: "The street wall and the east wall have no windows in the scan. The windows on the parking side are a guess",
};

// The funeral home at 25th and West End, 201 25th Avenue North: pale stucco, a two storey block with deep eaves, a long low middle, a second tower at the park end.
const fuDoors = [{ x: 15.0, w: 1.6, h: 2.4, name: "Marshall-Donnelly-Combs Funeral Home" }];
const funeral: Lot = {
  id: "way/544658966", name: "Marshall-Donnelly-Combs Funeral Home", side: "N", u: [-18.6, 18.5], front: -15.0, depth: 15.1, height: 4.0, wall: "cream", outline: [[-18.6, -15], [18.5, -15], [18.5, -19.1], [22.1, -19.1], [22.1, -25.5], [18.5, -25.5], [18.5, -30.1], [-18.6, -30.1]],
  blocks: [{ x: [0, 7.6], back: [0.05, 13], y0: 4.0, top: 7.2, wall: "cream" }, { x: [24.6, 37.1], back: [0.05, 14], y0: 4.0, top: 7.8, wall: "cream" }, { x: [37.1, 40.7], back: [4.1, 10.5], top: 3.2, wall: "stone" }],
  windows: [{ x: 2.2, y: 1.0, w: 1.0, h: 1.6, ...sash }, { x: 5.6, y: 1.0, w: 1.0, h: 1.6, ...sash }, { x: 2.2, y: 4.6, w: 1.0, h: 1.6, ...sash, deep: -0.05 }, { x: 18.4, y: 1.1, w: 1.2, h: 2.1, arch: 0.6, round: true, ...sash, cols: 2 }, { x: 22.2, y: 1.1, w: 1.2, h: 2.1, arch: 0.6, round: true, ...sash, cols: 2 }, { x: 27.4, y: 1.0, w: 1.0, h: 1.8, ...sash }, { x: 30.8, y: 1.0, w: 1.0, h: 1.8, ...sash }, { x: 34.4, y: 1.7, w: 1.9, h: 0.9, ...sash, cols: 2 }, ...[29.2, 32.0, 34.8].map((x): Win => ({ x, y: 5.4, w: 1.3, h: 1.6, arch: 0.65, round: true, cols: 2, ...dark, deep: -0.05 }))], doors: fuDoors,
  ops: [box(3.8, 3.9, 7.6, 0.18, 0.12, "trimWhite"), box(30.85, 0, 12.5, 0.7, 0.14, "trimWhite"), box(18.8, 3.75, 11.6, 0.3, 0.3, "trimWhite"), box(30.85, 7.45, 13.4, 0.35, 0.8, "trimWhite", -0.75), box(3.8, 6.95, 8.2, 0.3, 0.45, "trimWhite", -0.4),
    hip(3.8, 7.2, 8.6, 2.6, -0.5, 14, "ink"), hip(30.85, 7.8, 14.4, 2.9, -1.0, 16, "steel"), hip(18.8, 4.0, 12.4, 2.0, -0.4, 13, "steel"), unit(10.2, 4.0, 4.6, 5.0, 0.16, 8.4, "green"), box(10.2, 0, 4.6, 3.0, 0.06, "slate"), unit(38.9, 3.2, 7.3, 4.6, 0.5, 7.4, "ink"), hip(38.9, 3.6, 3.6, 1.1, 5.4, 3.8, "ink"), ...[37.5, 40.4].map((x) => unit(x, 0, 3.6, 0.4, 3.2, 0.4, "stone")), awning(15.0, 2.7, 3.0, "green", 1.6, 0.6)],
  signs: [letters(31.0, 4.15, 9.4, 0.5, "MARSHALL-DONNELLY-COMBS", "#2f2b26", 0.14, "#ffe9c0"), letters(31.0, 3.55, 4.2, 0.42, "FUNERAL HOME", "#2f2b26", 0.14, "#ffe9c0")],
  flank: { at: "right", windows: [{ x: 2.2, y: 1.0, w: 1.1, h: 1.8, ...sash }, ...[2.6, 7.0, 11.4].map((x): Win => ({ x, y: 5.4, w: 1.3, h: 1.6, arch: 0.65, round: true, cols: 2, ...dark }))] },
};

// Wendy's, 2601: turned to face the corner of Natchez Trace. Dark walls, one red tower with the name, white flat roof.
const weDoors = [{ x: 5.9, w: 1.6, h: 2.35, name: "Wendy's" }];
const wendys: Lot = {
  id: "way/544597253", name: "Wendy's", side: "S", u: [-5.5, 5.6], front: 20.0, depth: 26.8, height: 4.7, wall: "black", outline: [[-5.5, 20], [5.6, 20], [5.6, 46.8], [1.8, 46.8], [1.8, 52.9], [-2.4, 52.9], [-2.4, 46.8], [-5.5, 46.8]],
  blocks: [{ x: [3.8, 8.0], back: [26.8, 32.9], top: 3.4, wall: "slate" }],
  windows: [{ x: 2.4, y: 0.9, w: 1.5, h: 2.1, cols: 1, ...dark }], doors: weDoors,
  ops: [box(1.15, 0.5, 0.6, 2.9, 0.16, "trimWhite"), box(3.65, 0.5, 0.6, 2.9, 0.16, "trimWhite"), box(2.4, 3.1, 3.1, 0.45, 0.16, "trimWhite"), box(2.4, 0.5, 3.1, 0.35, 0.16, "trimWhite"), box(9.0, 0, 4.2, 5.2, 0.45, "redPaint"), box(9.0, 5.2, 4.3, 0.14, 0.5, "awningRed"), box(3.5, 4.45, 7.0, 0.3, 0.2, "steel"), unit(5.5, 4.7, 13.4, 10.6, 0.14, 26, "trimWhite"), unit(4.8, 4.8, 9, 3.2, 1.7, 2.6), unit(4, 4.8, 18.5, 2.0, 1.4, 1.6, "steel"), unit(7.6, 4.8, 20, 1.6, 0.9, 1.6, "brown"), unit(3.4, 4.8, 22, 1.0, 1.2, 1.0, "redPaint"), awning(5.9, 2.6, 1.7, "ink", 1.0, 0.4)],
  signs: [letters(9.0, 3.6, 3.5, 0.95, "Wendy's", "#ffffff", 0.5, "#ffffff"), { x: 4.5, y: 1.4, w: 0.7, h: 0.8, lines: ["TODAY:", "SQUARE"], bg: "#f4f1ea", ink: "#a81e22", out: 0.1, neon: 0.1 }],
  flank: { at: "right", windows: [...[4.6, 6.8, 9.0, 11.2].map((x): Win => ({ x, y: 0.7, w: 1.6, h: 2.2, cols: 1, ...dark })), { x: 17.5, y: 1.0, w: 1.4, h: 1.3, cols: 1, ...dark }], ops: [box(1.5, 0, 3.0, 5.2, 0.12, "ink"), box(2.6, 1.2, 1.0, 1.3, 0.2, "redPaint"), box(19.5, 0, 14.6, 4.5, 0.1, "brown"), box(12.6, 0, 0.8, 4.7, 0.2, "stone"), unit(8, 0, -1.2, 12, 0.1, 2.2, "concrete")], signs: [letters(6.4, 3.35, 4.4, 0.9, "Wendy's", "#ffffff", 0.16, "#ffffff")] },
  extra: { windows: [{ face: "E", u: 5.6, at: 34, x: 0, y: 1.0, w: 1.6, h: 1.4, cols: 1, ...dark }, { face: "E", u: 5.6, at: 25, x: 0, y: 0.7, w: 2.0, h: 2.2, cols: 2, ...dark }, { face: "E", u: 5.6, at: 28.5, x: 0, y: 0.7, w: 2.0, h: 2.2, cols: 2, ...dark }] },
};

// Jiffy Lube, 2428 Elliston Place: pinkish brick, three dark service bays you can see through, a lower office wing toward 25th.
const jiDoors = [{ x: 3.6, w: 1.0, h: 2.2, name: "Jiffy Lube" }];
const jiffy: Lot = {
  id: "way/662269007", name: "Jiffy Lube", side: "N", u: [350.9, 369.8], front: -84.7, depth: 9.7, height: 4.9, wall: "orange",
  windows: [{ x: 1.7, y: 0.9, w: 1.6, h: 1.3, cols: 2, ...dark }], doors: jiDoors,
  ops: [...[8.3, 11.9, 15.4].flatMap((x): Op[] => [box(x, 0, 2.8, 3.2, 0.03, "ink"), box(x, 3.2, 3.0, 0.14, 0.12, "brown"), box(x, 2.75, 1.0, 0.18, 0.1, "trimWhite"), box(x, 0.25, 1.9, 0.9, 0.05, "steel")]), box(4.7, 0, 0.35, 4.9, 0.5, "orange"), box(11.8, 4.75, 14.4, 0.22, 0.14, "brown"), box(2.4, 4.3, 4.6, 0.2, 0.12, "brown"), unit(9.45, 4.9, 4.9, 18.4, 0.12, 9.2, "trimWhite"), ...[6.4, 10.1, 13.6, 17.3].map((x) => box(x, 2.3, 0.22, 0.4, 0.2, "ink")), ...[8.3, 11.9, 15.4].map((x) => unit(x, 0.0, -3.4, 0.5, 0.03, 1.6, "yellow"))],
  signs: [letters(11.9, 3.75, 7.6, 0.8, "jiffy lube", "#ffffff", 0.12, "#ffffff"), { x: 1.4, y: 2.7, w: 2.2, h: 0.8, lines: ["JIFFY LUBE", "stay in your car"], bg: "#f6f3ea", ink: "#7c1f22", out: 0.12, neon: 0.5 }],
};

// Park Place, 2817: two storeys of arches under a green metal eave with a tall white portal in the middle, and a lower wing on each side of the parking.
const archRow = (a: number, b: number): Win[] => [...row(a, b, 8, 4.6, 2.5, 2.2, { arch: 0.7, round: true, cols: 2, ...dark }), ...row(a, b, 8, 0.5, 2.6, 2.6, { cols: 3, ...dark })];
const leaf = (x: number, w: number, top: number): Win => ({ x, y: 3.1, w, h: top - 3.1, arch: w / 2, round: true, cols: 4, ...dark, trim: 0.2, deep: 0.35 });
/** One of the two arcades beside the portal: eight arches over eight shop fronts. */
const arcade = (id: string, name: string, u: readonly [number, number], doorAt: readonly (readonly [number, string])[], signs: readonly Sign[], note?: string): Lot => {
  const W = u[1] - u[0], m = W / 2;
  return {
    id, name, side: "S", u, front: 104.3, depth: 20.4, height: 8.6, wall: "concrete", windows: archRow(0.4, W - 0.4), doors: doorAt.map(([x, n]) => ({ x, w: 1.4, h: 2.35, name: n })),
    ops: [awning(m, 7.5, W, "teal", 1.1, 1.5), box(m, 3.45, W, 0.75, 0.18, "slate"), box(m, 7.3, W, 0.22, 0.2, "trimCream"), box(m, 0, W, 0.4, 0.1, "stone"), unit(m, 8.6, 10.6, W - 0.5, 0.12, 19, "trimWhite"), ...[[6, 9], [13.5, 12], [15.6, 7], [21, 9], [26, 6], [9, 14]].map(([x, b], i) => unit(x!, 8.7, b!, 1.3 + (i % 3) * 0.5, 1.2, 1.6))],
    signs, extra: { windows: wall("S", 124.7, spread(u[0] + 1, u[1] - 1, 6), [1.2, 5.0], 1.6, 1.6, { cols: 2 }) }, ...(note ? { note } : {}),
  };
};
const parkArcadeEast = arcade("way/446534683", "Park Place, east arcade", [-143.7, -113.4], [[2.2, "Park Place"], [13.3, "Park Place"], [24.4, "Park Place"]], [{ x: 20.0, y: 3.52, w: 5.2, h: 0.6, lines: ["AVAILABLE, 2,942 SQ FT"], bg: "#1d2226", ink: "#f2efe6", out: 0.24, neon: 0.3 }], "The map has only this half of the center: the portal, the west arcade and the west wing are measured in the scan");
const parkArcadeWest = arcade("strip/park-place-arcade-west", "Park Place, west arcade", [-194.4, -163.7], [[2.2, "Subway"], [9.6, "The UPS Store"], [17.1, "Apex Nails"], [24.6, "Blood Assurance"]],
  [letters(4.3, 3.55, 3.4, 0.5, "SUBWAY", "#ffd23c", 0.22), letters(11.1, 3.55, 4.0, 0.48, "The UPS Store", "#ffffff", 0.22), letters(19.7, 3.55, 5.2, 0.5, "APEX NAILS", "#ffffff", 0.22), letters(12.3, 6.85, 6.0, 0.42, "BLOOD ASSURANCE", "#ffffff", 0.24)], "All four names are read off the signs in the scan; Blood Assurance is also in a 2026 listing, the others could not be confirmed");
const porDoors = [{ x: 9.95, w: 2.4, h: 2.7, name: "Park Place" }];
const portal: Lot = {
  id: "strip/park-place-portal", name: "Park Place", side: "S", u: [-163.65, -143.75], front: 104.1, depth: 20.4, frontDepth: 4, height: 10.4, wall: "white",
  blocks: [{ x: [0, 19.9], back: [4, 20.6], top: 8.6, wall: "concrete" }, { x: [6.3, 13.6], back: [0.02, 20.4], y0: 10.4, top: 12.8, wall: "white" }],
  windows: [leaf(9.95, 4.6, 10.1), leaf(3.1, 3.2, 8.4), leaf(16.8, 3.2, 8.4), ...[3.1, 16.8].map((x): Win => ({ x, y: 0.3, w: 3.2, h: 2.5, cols: 3, ...dark, deep: 0.35 })), ...[8.05, 11.85].map((x): Win => ({ x, y: 0.3, w: 0.9, h: 2.5, cols: 1, ...dark, deep: 0.35 }))], doors: porDoors,
  ops: [...[0.75, 5.5, 14.4, 19.15].map((x) => box(x, 0, 1.4, 10.4, 0.3, "white")), ...[7.0, 12.9].map((x) => box(x, 0, 1.3, 12.8, 0.6, "white")), box(9.95, 10.4, 7.2, 2.4, 0.6, "white"), box(9.95, 12.8, 7.5, 0.25, 0.75, "trimWhite"), box(3.1, 10.4, 6.4, 0.25, 0.4, "copperRed"), box(16.8, 10.4, 6.4, 0.25, 0.4, "copperRed"), unit(9.95, 12.8, 10.4, 6.8, 0.12, 19.6, "trimWhite")],
  signs: [letters(9.95, 2.95, 4.2, 0.55, "PARK PLACE", "#ffffff", 0.3)],
};
const ptDoors = [{ x: 4.6, w: 1.5, h: 2.4, name: "2817 West End Avenue" }], SIDE = 6.5;
const parkEast: Lot = {
  id: "way/446534673", name: "Park Place east wing", side: "S", u: [-129.5, -114.6], front: 24.2, depth: 74, height: 6.2, wall: "concrete", outline: [[-129.5, 24.2], [-114.6, 24.2], [-113.9, 54.2], [-115.2, 54.2], [-114, 98.2], [-129.5, 98.2], [-129.5, 62.6], [-136, 62.6], [-136, 29], [-129.5, 29]],
  blocks: [{ x: [14.9, 21.4], back: [4.8, 38.4], top: 6.2, wall: "concrete" }],
  windows: [{ x: 1.9, y: 0.5, w: 2.2, h: 2.4, cols: 2, ...dark }, ...row(6, 14.4, 3, 0.7, 2.4, 2.2, { cols: 2, ...dark })], doors: ptDoors,
  ops: [awning(7.45, 3.2, 14.9, "teal", 2.6, 1.7), awning(4.6, 2.7, 2.6, "teal", 3.6, 0.6), box(7.45, 5.95, 14.9, 0.3, 0.2, "trimWhite"), unit(18.2, 5.9, 4.7, 6.5, 0.3, 0.4, "trimWhite"), ...[5, 15, 25, 35, 45, 55, 65].map((b, i) => unit(4 + (i * 5) % 9, 6.2, b, 2.0 + (i % 2) * 0.8, 1.2, 1.7)), unit(7.4, 6.2, 37, 14.4, 0.12, 73, "trimWhite"), unit(18.1, 6.2, 21.6, 6.0, 0.12, 33, "trimWhite"),
    // the terrace: a low wall, a hedge and green parasols
    unit(18.2, 0, -0.6, 6.4, 0.95, 0.25, "brown"), unit(21.4, 0, 2.0, 0.25, 0.95, 5.2, "brown"), { k: "deck", x0: 15.1, x1: 21.3, from: -0.5, to: 4.7, y: 0.05, tone: "concrete" }, ...[16.9, 19.7].map((x): Op => ({ k: "umbrella", x, y: 0.05, back: 2.2, r: 1.2, tone: "mint" })), unit(8, 0, -6.4, 15.4, 0.6, 0.35, "brown"), unit(9.5, 0, -5.4, 9, 1.1, 1.0, "green")],
  signs: [{ x: 7.45, y: 4.98, w: 6.4, h: 0.85, lines: ["PARK PLACE", "shops this way"], bg: "#23282b", ink: "#f0ead8", out: 0.24, neon: 0.6 }],
  flank: { at: "right", windows: [], ops: [box(21.6, 3.0, 33.6, 0.95, SIDE + 0.2, "ink", -SIDE), ...[9.5, 16.5, 23.5, 30.5].map((x) => box(x, 2.6, 5.2, 0.5, SIDE + 1.4, "ink", -SIDE)), ...[4.95, 13, 20, 27, 34, 38.2].map((x) => box(x, 0, 0.6, 6.1, SIDE + 0.25, "trimCream", -SIDE)), box(56, 3.0, 35, 0.95, 0.2, "ink"), ...[42.5, 49.5, 56.5, 63.5, 70].map((x) => box(x, 2.6, 5.2, 0.5, 1.4, "ink")), ...[46, 53, 60, 67, 73.6].map((x) => box(x, 0, 0.6, 6.1, 0.25, "trimCream")),
      // the gate tower at the inner corner
      box(71.4, 0, 1.1, 8.2, 4.2, "white", -1.6), box(75.0, 0, 1.1, 8.2, 4.2, "white", -1.6), box(73.2, 3.4, 4.7, 4.8, 4.2, "white", -1.6), box(73.2, 8.2, 5.6, 0.5, 4.6, "trimWhite", -1.2)],
    signs: [letters(30, 3.2, 6.6, 0.55, "HAIR BLUE SALON", "#ffffff", SIDE + 0.24), letters(66.0, 3.2, 3.4, 0.55, "BRIDAL", "#ffffff", 0.24), { x: 73.2, y: 5.6, w: 3.4, h: 1.5, lines: ["PARK PLACE", "BRIDAL"], bg: "#1d2226", ink: "#ffffff", out: 4.26, neon: 0.6 }] },
  extra: { windows: [...wall("W", -136, [33.8, 40.7, 47.7, 54.7], [0.4], 4.6, 2.1, { cols: 4 }), ...wall("W", -129.5, [66.7, 73.7, 80.7, 87.7], [0.4], 4.6, 2.1, { cols: 4 })], doors: [[-136, 37.6, 1.6], [-136, 58.4, 1.6], [-129.5, 70.6, 1.6], [-129.5, 91.6, 1.8]].map(([u, at, y]) => ({ face: "W" as const, u: u!, at: at!, x: 0, y: y!, w: 1.2, h: 2.35, name: "Park Place shops" })) },
  note: "Hair Blue Salon is read off the wall, the bridal shop's first word and the restaurant sign over the terrace cannot be read. Ted's Montana Grill was here, a listing marks it closed",
};
const hbDoors = [{ x: 14.0, w: 1.5, h: 2.4, name: "Chipotle" }, { x: 34.0, w: 1.5, h: 2.4, name: "Park Place" }];
const parkWest: Lot = {
  id: "strip/park-place-west", name: "Park Place west wing", side: "S", u: [-230, -185.6], front: 69.0, depth: 19.2, height: 5.2, wall: "slate", outline: [[-230, 69], [-190.6, 69], [-187, 70.6], [-185.6, 74.4], [-185.6, 101], [-197.8, 101], [-197.8, 88.2], [-230, 88.2]],
  blocks: [{ x: [0, 12.2], back: [19.2, 32], top: 5.2, wall: "slate" }],
  windows: row(3, 44, 9, 0.5, 3.6, 2.4, { cols: 3, ...dark }), doors: hbDoors,
  ops: [box(22.2, 3.4, 44.4, 1.7, 0.5, "concrete"), box(22.2, 5.05, 44.4, 0.2, 0.6, "trimWhite"), box(22.2, 0, 44.4, 0.4, 0.1, "ink"), unit(23, 5.2, 9.6, 42.6, 0.12, 18.4, "trimWhite"), unit(6.1, 5.2, 25.4, 11.6, 0.12, 13, "trimWhite"), ...[[5, 21], [4, 26], [11, 12], [16, 8], [18.6, 12], [27, 9], [34, 13], [40, 8]].map(([x, b]) => unit(x!, 5.3, b!, 1.6, 1.0, 1.5))],
  signs: [letters(14.0, 3.8, 5.6, 0.85, "CHIPOTLE", "#ffffff", 0.56, "#ff9c7a"), { x: 34, y: 3.85, w: 4.4, h: 0.75, lines: ["PARK PLACE"], bg: "#2a3036", ink: "#f0ead8", out: 0.56, neon: 0.4 }],
  flank: { at: "left", windows: row(4, 31, 6, 0.5, 3.4, 2.4, { cols: 3, ...dark }), doors: [{ x: 8.0, w: 1.5, h: 2.4, name: "The Honey Baked Ham Company" }], ops: [box(16, 3.4, 32, 1.7, 0.5, "concrete"), box(16, 5.05, 32, 0.2, 0.6, "trimWhite"), box(16, 0, 32, 0.4, 0.1, "ink"), box(30, 0, 3.4, 6.2, 0.9, "stone")], signs: [letters(12, 3.85, 10.4, 0.8, "HONEYBAKED HAM", "#ffffff", 0.56, "#ffe1a0")] },
  note: "Not on the map: measured in the scan, the west end beyond the picture is a guess and the round corner is square. HoneyBaked Ham is read off the wall; Chipotle is named as a tenant of the center in 2024, its door here is a guess",
};

// The side streets run at right angles to the avenue, so their frames do too: u goes north, w is meters to the right (toward 25th).
const SIDE_GRID = 329.2, lane = (): number => 3.6;
export const WEST_END_WEST: readonly Strip[] = [
  {
    id: "WestEndWest", name: "West End Avenue, 26th to 29th", frame: { grid: 59.2, x: -778.1, z: -300.6, curb: () => 10.8 },
    lots: [liquor, middle, kwikSak, gyro, cottage, eatery, garage, annex, mcdonalds, jiffy, parkWest, parkArcadeWest, portal, parkArcadeEast, parkEast, brothers, gray2807, begonia, corner, clinic, alexanders],
    replaces: ["way/771347531"], // the canopy of the filling station, drawn with its shop
    ground: [
      { id: "kwik-sak-forecourt", kind: "road", ring: [[-138.6, -13.2], [-101, -13.2], [-101, -53], [-119.2, -53], [-119.2, -36.1], [-138.6, -36.1]] },
      { id: "cottage-lot", kind: "road", ring: [[-111, -55.2], [-101, -55.2], [-101, -66.2], [-111, -66.2]] },
      { id: "park-place-lot", kind: "road", ring: [[-230, 38], [-186, 26], [-156, 21], [-138.6, 18.8], [-138.6, 62.8], [-131.8, 62.8], [-131.8, 101], [-185.4, 101], [-185.4, 74.6], [-188, 68.8], [-230, 68.8]] },
      { id: "park-place-walk", kind: "plaza", ring: [[-138.6, 29], [-136.1, 29], [-136.1, 62.8], [-138.6, 62.8]] },
      { id: "park-place-walk-south", kind: "plaza", ring: [[-131.8, 62.8], [-129.6, 62.8], [-129.6, 98.2], [-131.8, 98.2]] },
      { id: "park-place-arcade-walk", kind: "plaza", ring: [[-185.4, 101], [-113.6, 101], [-113.6, 104.2], [-185.4, 104.2]] },
      { id: "park-place-terrace", kind: "plaza", ring: [[-138.4, 18.8], [-125, 15.6], [-114.8, 15], [-114.8, 24.1], [-129.4, 24.1], [-129.4, 28.9], [-138.4, 28.9]] },
      { id: "staff-lot", kind: "road", ring: [[-112.8, 42], [-95, 42], [-95, 53], [-80.4, 53], [-80.4, 150], [-112.8, 150]] },
      { id: "staff-lot-north", kind: "road", ring: [[-80.4, 53], [-57, 53], [-57, 73.8], [-80.4, 73.8]] },
      { id: "police-lot", kind: "road", ring: [[-80.4, 102.2], [-57, 102.2], [-57, 118.6], [-80.4, 118.6]] },
    ],
    cars: [
      { from: [-85, -29.6], to: [-56, -29.6], every: 2.8, turn: 90, skip: [0, 1, 2, 3, 5, 6, 7, 9, 10] },
      { from: [-28, -46], to: [-28, -22], every: 3.2, turn: 0, skip: [2, 4, 6] }, { from: [-22.4, -44], to: [-22.4, -20], every: 3.2, turn: 0, skip: [1, 2, 3, 5, 6] }, { from: [-11, -45], to: [-11, -24], every: 3.4, turn: 0, skip: [2, 3, 4, 5] },
      { from: [-84, -59], to: [-62, -59], every: 3.2, turn: 90, skip: [0, 1, 2, 6] }, { from: [-83, -65.6], to: [-64, -65.6], every: 3.2, turn: 90, skip: [0, 2, 3, 4, 5] }, { from: [-79, -72.6], to: [-70, -72.6], every: 8.6, turn: 0 },
      { from: [-162, -28], to: [-162, -14], every: 2.9, turn: 0, skip: [1, 2, 4] }, { from: [-174.6, -26], to: [-174.6, -14], every: 2.9, turn: 0, skip: [0, 1, 3] }, { from: [-141.6, -27], to: [-141.6, -15], every: 2.9, turn: 0, skip: [0, 2, 3] }, { from: [-136.6, -32], to: [-136.6, -32], turn: 90 },
      { from: [-105, -60], to: [-105, -63.4], every: 3.2, turn: 0, skip: [1] },
      { from: [-181, 73], to: [-181, 95], every: 2.8, turn: 0, skip: [2] }, { from: [-168, 32], to: [-168, 86], every: 2.8, turn: 0, skip: [3, 9, 14] }, { from: [-162.4, 32], to: [-162.4, 86], every: 2.8, turn: 0, skip: [1, 6, 11, 17] }, { from: [-149.4, 28], to: [-149.4, 90], every: 2.8, turn: 0, skip: [2, 8, 15] }, { from: [-141.6, 34], to: [-141.6, 58], every: 3.4, turn: 0, skip: [0, 3, 4, 6] },
      { from: [-226, 48], to: [-190, 48], every: 2.8, turn: 90, skip: [2, 5, 9] },
      { from: [-110, 60], to: [-110, 148], every: 2.8, turn: 0, skip: [2, 13, 21, 26] }, { from: [-98, 70], to: [-98, 148], every: 2.8, turn: 0, skip: [5, 12, 19, 24] }, { from: [-76.5, 60.2], to: [-60, 60.2], every: 3, turn: 90, skip: [1, 4] }, { from: [-77, 105.4], to: [-60, 105.4], every: 3, turn: 90, skip: [2] },
      { from: [54.6, 24], to: [54.6, 58], every: 2.8, turn: 0, skip: [0, 1] }, { from: [70.0, 28], to: [70.0, 66], every: 2.8, turn: 0, skip: [0, 1] },
      { from: [107.4, 21], to: [107.4, 33], every: 3.2, turn: 0, skip: [2] }, { from: [98.4, 54], to: [98.4, 67], every: 3.2, turn: 0, skip: [1] },
      { from: [364.6, -96.6], to: [351, -96.6], every: 2.8, turn: 90, skip: [2] },
    ],
  },
  { id: "WestEndWendys", name: "West End Avenue at Natchez Trace", frame: { grid: 89, x: -651.02, z: -246.03, curb: () => 14, paved: false }, lots: [wendys], replaces: [], cars: [{ from: [4.4, 16.6], to: [-4.4, 16.6], every: 2.9, turn: 90, skip: [1, 2] }] },
  {
    id: "WestEndFuneral", name: "West End Avenue at 25th", frame: { grid: 46.6, x: -533.37, z: -108.84, curb: () => 0, paved: false }, lots: [funeral], replaces: [],
    ground: [{ id: "funeral-lot", kind: "road", ring: [[-27, -13.8], [4, -13.8], [4, -5.6], [-27, -5.6]] }, { id: "funeral-walk", kind: "plaza", ring: [[-18.6, -15], [18.5, -15], [18.5, -13.8], [-18.6, -13.8]] }],
    cars: [{ from: [-22, -11.2], to: [-10, -11.2], every: 3, turn: 90, skip: [1, 3] }],
  },
  { id: "TwentySeventhNorth", name: "27th Avenue North", frame: { grid: SIDE_GRID, x: -779.39, z: -301.37, curb: lane }, lots: [springwater], replaces: [] },
  {
    id: "TwentyEighthNorth", name: "28th Avenue North", frame: { grid: SIDE_GRID, x: -860.56, z: -349.76, curb: lane, paved: false }, lots: [barn, grayHouse, blueHouse], replaces: [],
    ground: [{ id: "hall-walk", kind: "plaza", ring: [[105.2, 7.4], [144.6, 7.4], [144.6, 10.6], [105.2, 10.6]] }],
  },
  { id: "TwentyNinthNorth", name: "29th Avenue North", frame: { grid: SIDE_GRID, x: -940.01, z: -397.12, curb: lane }, lots: [towered, medical, panels], replaces: ["way/771400610"], cars: [{ from: [56.6, 14], to: [56.6, 34], every: 2.9, turn: 90, skip: [1, 3, 4] }] },
  {
    id: "TwentyEighthSouth", name: "28th Avenue South", frame: { grid: SIDE_GRID, x: -820.19, z: -325.69, curb: lane, paved: false }, lots: [office28, police], replaces: [],
    ground: [{ id: "office-walk", kind: "plaza", ring: [[-90, -10.8], [-85.6, -10.8], [-85.6, -6.6], [-90, -6.6]] }, { id: "police-walk", kind: "plaza", ring: [[-132.6, -14.3], [-130.4, -14.3], [-130.4, -6.6], [-132.6, -6.6]] }],
  },
];
