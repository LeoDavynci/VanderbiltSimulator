import { awning, box, row, sills, type Lot, type Op, type Tone, type Wall, type Win } from "../broadway/kit";
import { balconies, dark, floors, letters, pitched, steps, unit } from "./kitParts";
import type { Strip } from "./index";

// West of 29th Avenue North, between Centennial Park and 31st Avenue: Parthenon Towers over the park, the white and blue flats on Burch Avenue, and
// the old houses and brick walk-ups in between. Outlines are the map's, looks and heights Google Earth's October 2025 scan; there is no lidar here.
// u runs up 30th Avenue away from West End, w toward the park.
const join = (...parts: { windows?: readonly Win[]; ops?: readonly Op[] }[]): { windows: Win[]; ops: Op[] } => ({ windows: parts.flatMap((p) => [...(p.windows ?? [])]), ops: parts.flatMap((p) => [...(p.ops ?? [])]) });
const sash: Partial<Win> = { panes: "sash", frame: "white", trim: 0.1, cols: 1 };
type Far = NonNullable<NonNullable<Lot["extra"]>["windows"]>[number];
/** Windows on a wall the front and flank do not cover. */
const far = (face: Far["face"], fixed: number, along: readonly number[], ys: readonly number[], w: number, h: number, more: Partial<Win> = dark): Far[] =>
  ys.flatMap((y) => along.map((p): Far => ({ face, ...(face === "E" || face === "W" ? { u: fixed, at: p } : { u: p, at: fixed }), x: 0, y, w, h, cols: 1, ...more })));

// ------------------------------------------------------------------------------------------------ Parthenon Towers: two slabs set back from each other
const TF = steps(1.1, 2.75, 14), TOP = 39.6, bays = (a: number, n: number, every = 8): number[] => steps(a + every / 2, every, n), strip: Partial<Win> = { cols: 5, ...dark };
const towers: Lot = {
  id: "way/633674380", name: "Parthenon Towers", side: "N", u: [163, 219.2], front: -114.1, depth: 13.4, height: TOP, wall: "orange",
  outline: [[219.2, 114.1], [168.1, 114.1], [168.1, 127.1], [151.6, 127.1], [151.6, 113.6], [135.2, 113.6], [135.2, 101.5], [102.8, 101.5], [102.8, 89.1], [145.7, 89.1], [145.7, 66.4], [176.1, 66.4], [176.1, 92.5], [163, 92.5], [163, 100.7], [219.2, 100.7]],
  blocks: [{ x: [-60.2, 0], back: [12.6, 25], top: TOP, wall: "orange" }, { x: [-14, 0], back: [0.5, 12.6], top: TOP + 4.2, wall: "tan" }, { x: [-27.8, -14], back: [0.5, 12.6], top: 4.6, wall: "brown" }, { x: [-11.4, 5.1], back: [-13, -0.4], top: 4.4, wall: "brown" }, { x: [-17.3, 0], back: [25, 47.7], top: 4.8, wall: "orange" }, { x: [0, 13.1], back: [21.6, 47.7], top: 4.8, wall: "orange" }],
  windows: floors(bays(0.1, 7), TF, 5.6, 1.35, strip), doors: [],
  ops: [...[...steps(0.1, 8, 7), 55.9].map((x) => box(x, 0, 0.9, TOP, 0.3, "copperRed")), box(28.1, TOP - 0.5, 56.2, 0.6, 0.16, "trimCream"), ...[...steps(-60, 8, 7), -14.6].map((x) => box(x, 0, 0.9, TOP, -12.3, "copperRed", 12.6)),
    // panels for the sun on both roofs, and the grilles of the lift tower
    ...steps(4, 2.6, 18).map((x) => unit(x, TOP + 0.25, 6.6, 2.2, 0.2, 7.6, "navy")), ...steps(-56, 2.6, 15).map((x) => unit(x, TOP + 0.25, 18.8, 2.2, 0.2, 7.6, "navy")), ...steps(3, 2.9, 13).map((y) => box(-7, y, 7, 1.6, -0.3, "brown", 0.5)), unit(28, TOP, 6.7, 55.6, 0.2, 12.8, "roofTin"), unit(-30, TOP, 18.8, 59.6, 0.2, 11.8, "roofTin"),
    unit(-2.1, 4.8, 36, 29, 0.16, 22, "brown"), unit(4, 4.9, 30, 5, 2.4, 4), unit(-3.1, 4.4, -6.7, 17.2, 0.3, 13.2, "trimCream"), ...[-10.4, 4.1].flatMap((x) => [unit(x, 0, -13.4, 0.5, 4.4, 0.5, "trimCream")])],
  signs: [letters(-3.1, 3.2, 9, 0.8, "PARTHENON TOWERS", "#f4efe2", 13.15, 0.9)],
  extra: { doors: [{ face: "S", u: 160, at: 127.1, x: 0, w: 2.6, h: 2.5, name: "Parthenon Towers" }, { face: "N", u: 166, at: 66.4, x: 0, y: 0.25, w: 1.8, h: 2.4, name: "Parthenon Towers community room" }],
    windows: [...far("S", 101.5, bays(103, 4), TF, 5.6, 1.35, strip), ...far("N", 100.7, bays(163.1, 7), TF, 5.6, 1.35, strip), ...far("N", 89.1, bays(103, 5), TF, 5.6, 1.35, strip), ...far("S", 127.1, [154.6, 165.2], [0.9], 3.6, 2.4, { cols: 3, ...dark }), ...far("N", 66.4, [149, 156, 172], [1.2], 1.6, 1.9, { cols: 1, ...dark })] },
  note: "Fourteen floors are counted off the scan; the word over the door is on the map, not on the wall",
};

// ------------------------------------------------------------------------------------------- the flats on Burch: white over pale blue, shingle roofs
const F4 = [0.9, 4.0, 7.1, 10.2], EAVE = 13.0, SHINGLE: Tone = "wood";
/** A gabled bay with loggias one over another between white posts. */
const loggia = (x: number, w = 6.4): { windows: Win[]; ops: Op[] } => { const b = balconies(x, [0.4, 3.5, 6.6, 9.7], w - 1, 0.9); return { windows: b.windows, ops: [...b.ops, ...[-w / 2 + 0.3, 0, w / 2 - 0.3].map((d) => box(x + d, 0, 0.45, 12.6, 1.05, "trimWhite")), box(x, 12.4, w, 0.7, 1.1, "trimWhite"), ...pitched(x - w / 2 - 0.2, x + w / 2 + 0.2, EAVE, 2.7, -1.0, 6, SHINGLE, "trimWhite", 0.35), { k: "tank", x, y: EAVE + 0.9, back: -1.5, r: 0.42, h: 0.06, tone: "slate" }] }; };
const flats: Lot = (() => {
  const W = 86.9, bay = [9, 26, 43.5, 61, 78], pairs = [2.8, 15.4, 19.6, 32.4, 37.2, 50, 54.6, 67.4, 71.8, 84.2];
  const parts = join(...bay.map((x) => loggia(x)), { windows: floors(pairs, F4, 1.5, 1.7, { ...sash, cols: 2 }) });
  return {
    id: "way/778415510", name: "Burch Avenue flats", side: "N", u: [163, 249.9], front: -43.4, depth: 20.6, height: EAVE, wall: "white",
    outline: [[163, 43.4], [163, 2.8], [184.6, 2.8], [184.6, 22.8], [196.8, 22.8], [196.8, 2.8], [219.7, 2.8], [219.7, 22.8], [229.5, 22.8], [229.5, 2.8], [249.9, 2.8], [249.9, 43.4]],
    blocks: [{ x: [0, 21.6], back: [20.6, 40.6], top: EAVE, wall: "white" }, { x: [33.8, 56.7], back: [20.6, 40.6], top: EAVE, wall: "white" }, { x: [66.5, 86.9], back: [20.6, 40.6], top: EAVE, wall: "white" }],
    windows: parts.windows, doors: [{ x: 57.8, w: 1.8, h: 2.4, name: "Burch Avenue flats" }],
    ops: [box(W / 2, 0, W, 6.4, 0.07, "sky"), box(W / 2, 6.4, W, 0.2, 0.14, "trimWhite"), ...parts.ops, { k: "ridge", x0: -0.6, x1: W + 0.6, y: EAVE, from: -0.6, to: 21.2, h: 5.6, tone: SHINGLE }, ...([[0, 21.6], [33.8, 56.7], [66.5, 86.9]] as const).flatMap(([a, b]) => pitched(a, b, EAVE, 5.2, 11, 40.6, SHINGLE, "white", 0.5)), awning(57.8, 2.7, 3, "slate", 1.3, 0.6), ...steps(8, 2.2, 10).map((x) => unit(x + 28, EAVE + 0.4, 23, 1.2, 0.9, 1.2, "steel"))],
    signs: [{ x: 57.8, y: 3.5, w: 4.2, h: 0.7, lines: ["LEASING NOW", "and also forever"], bg: "#2c4a60", ink: "#ffffff", out: 0.16, neon: 0.3 }],
    flank: { at: "left", windows: floors([4, 8, 13, 17, 23, 27, 32, 36.5], F4, 1.5, 1.7, { ...sash, cols: 2 }), ops: [box(20.3, 0, 40.6, 6.4, 0.07, "sky"), box(20.3, 6.4, 40.6, 0.2, 0.14, "trimWhite"), { k: "poly", pts: [[-0.1, EAVE - 0.1], [20.7, EAVE - 0.1], [10.3, EAVE + 5.2]], out: 0.05, thick: 0.1, tone: "white" }, { k: "tank", x: 10.3, y: EAVE + 1.4, back: -0.1, r: 0.6, h: 0.06, tone: "slate" }], doors: [{ x: 30, w: 1.8, h: 2.4, name: "Burch Avenue flats, Burch side" }] },
    extra: { windows: [...far("E", 249.9, [38, 33, 27, 20, 14, 8], F4, 1.5, 1.7, { ...sash, cols: 2 }), ...far("N", 2.8, [168, 173.5, 179, 202, 208, 214.5, 234, 240, 245], F4, 1.5, 1.7, { ...sash, cols: 2 })] },
    note: "The name is ours; no listing was matched to the scan",
  };
})();
const corner: Lot = (() => {
  const parts = join(loggia(6.2), loggia(19), { windows: floors([12.6], F4, 1.5, 1.7, { ...sash, cols: 2 }) }), side = join(loggia(8), loggia(33), { windows: floors([14.5, 18.5, 23, 27.4], F4, 1.5, 1.7, { ...sash, cols: 2 }) });
  return {
    id: "way/778415509", name: "Burch Avenue flats, 31st Avenue", side: "S", u: [164.3, 189.2], front: -45, depth: 40.6, height: EAVE, wall: "white",
    outline: [[164.3, -45], [189.2, -45], [189.2, -26.8], [219, -26.8], [219, -4.4], [164.3, -4.4]], blocks: [{ x: [-29.8, 0], back: [18.2, 40.6], top: EAVE, wall: "white" }],
    windows: parts.windows, doors: [{ x: 12.6, w: 1.8, h: 2.4, name: "Burch Avenue flats, 31st Avenue" }],
    ops: [box(12.45, 0, 24.9, 6.4, 0.07, "sky"), box(12.45, 6.4, 24.9, 0.2, 0.14, "trimWhite"), ...parts.ops, ...pitched(0, 24.9, EAVE, 5.6, 0, 40.6, SHINGLE, "white", 0.5), { k: "ridge", x0: -30.4, x1: 8, y: EAVE, from: 17.6, to: 41.2, h: 5.6, tone: SHINGLE }],
    signs: [{ x: 12.6, y: 2.9, w: 2.0, h: 0.6, lines: ["2912"], bg: "#2c4a60", ink: "#ffffff", out: 0.14, neon: 0.4 }],
    flank: { at: "right", windows: side.windows, ops: [box(20.3, 0, 40.6, 6.4, 0.07, "sky"), box(20.3, 6.4, 40.6, 0.2, 0.14, "trimWhite"), ...side.ops], doors: [{ x: 21, w: 1.8, h: 2.4, name: "Burch Avenue flats, lobby" }] },
    extra: { windows: [...far("S", -4.4, [168, 174, 180, 187, 194, 201, 208, 215], F4, 1.5, 1.7, { ...sash, cols: 2 }), ...far("N", -26.8, [193, 199, 205, 211], F4, 1.5, 1.7, { ...sash, cols: 2 })] },
  };
})();

// --------------------------------------------------------------------------------------------------------------------------- brick walk-ups on 30th
const B6 = steps(1.3, 3.05, 6);
const brick6: Lot = {
  id: "way/778416309", name: "30th Avenue apartments", side: "S", u: [54.4, 96.9], front: -28.2, depth: 27.6, height: 19.4, wall: "red",
  windows: [...floors(steps(3, 4.55, 9), B6.slice(1), 1.15, 1.75, sash), ...floors([3, 7.5, 12.1, 30.3, 34.8, 39.4], [1.2], 1.15, 1.6, sash)], doors: [{ x: 21.2, w: 1.9, h: 2.5, name: "30th Avenue apartments" }],
  ops: [...sills(floors(steps(3, 4.55, 9), B6.slice(1), 1.15, 1.75), "trimCream", 0.16, 0.12), box(21.25, 18.7, 42.5, 0.75, 0.2, "trimCream"), box(21.25, 0, 42.5, 0.6, 0.12, "concrete"), awning(21.2, 2.7, 3.2, "maroon", 1.4, 0.7), ...steps(9, 3, 7).flatMap((x) => [unit(x, 19.4, 9, 1.5, 1.1, 1.5, "steel"), unit(x, 19.4, 18, 1.5, 1.1, 1.5, "steel")]), unit(33, 19.4, 14, 5, 2.4, 4, "red")],
  signs: [{ x: 21.2, y: 3.5, w: 4.4, h: 0.6, lines: ["NO ELEVATOR, NO REGRETS"], bg: "#efe6cf", ink: "#7a1d1a", out: 0.12, neon: 0.2 }],
  flank: { at: "right", windows: floors(steps(3, 4.3, 6), B6.slice(1), 1.15, 1.75, sash), ops: [box(13.8, 18.7, 27.6, 0.75, 0.2, "trimCream"), box(15, 0, 6.4, 3.0, 0.08, "ink"), box(15, 3.0, 7, 0.4, 0.2, "trimCream")] },
  extra: { windows: [...far("S", -0.6, steps(57.5, 4.55, 9), B6.slice(1), 1.15, 1.75, sash), ...far("E", 96.9, steps(-25, 4.3, 6), B6.slice(1), 1.15, 1.75, sash)] },
};
/** A long low brick house with a plain pitched roof, its ridge running back from the front. */
const bar = (id: string, name: string, side: "N" | "S", u: readonly [number, number], front: number, depth: number, h: number, rise: number, wall: Wall, roof: Tone, o: Partial<Lot> = {}): Lot => {
  const W = u[1] - u[0], ys = h > 5 ? [0.9, 3.8] : [0.9];
  return { id, name, side, u, front, depth, height: h, wall, windows: floors([W * 0.24, W * 0.76], ys, 1.1, 1.4, sash), doors: [{ x: W / 2, w: 1.0, h: 2.15, name }], ops: [...pitched(0, W, h, rise, 0, depth, roof, wall), box(W / 2, 2.35, 1.8, 0.14, 0.8, "trimWhite"), box(W / 2, 0, W, 0.35, 0.08, "concrete")], signs: [],
    flank: { at: "right", windows: floors(steps(2.6, 4.2, Math.floor((depth - 2) / 4.2)), ys, 1.1, 1.4, sash) }, extra: { windows: far("E", u[1], steps(side === "N" ? -front - depth + 2.4 : front + 2.4, 4.2, Math.floor((depth - 2) / 4.2)), ys, 1.1, 1.4, sash) }, ...o };
};
const poston: Lot = {
  ...bar("way/778486823", "Poston Avenue apartments", "S", [30.3, 45.7], -26.6, 40.2, 6.4, 3.6, "red", "slate"),
  flank: { at: "right", windows: [...floors([3.2, 14.8, 18.2, 21.8, 25.4, 36.9], [0.9, 3.8], 1.15, 1.6, sash), ...floors([9.2, 31.2], [3.9], 2.0, 1.5, { ...sash, cols: 2 })], doors: [{ x: 9.2, w: 1.7, h: 2.3, name: "Poston Avenue apartments" }, { x: 31.2, w: 1.7, h: 2.3, name: "Poston Avenue apartments" }],
    ops: [...[9.2, 31.2].flatMap((x, i): Op[] => [...pitched(x - 4.2, x + 4.2, 6.3, 2.9, -0.5, 7, "slate", "red", 0.35), box(x, 0, 6.6, 6.3, 0.5, "red"), { k: "arch", x, y: 5.5, w: 4.4, band: 0.3, out: 0.62, tone: "trimCream", flat: 2.6 }, i ? { k: "awning", x, y: 2.5, w: 2.8, h: 0.7, out: 1.7, tone: "maroon" } : { k: "awning", x, y: 2.5, w: 4.2, h: 0.9, out: 2.0, tone: "trimWhite", stripe: "awningRed" }]), box(20.1, 6.1, 40.2, 0.3, 0.2, "trimWhite")],
    signs: [{ x: 20, y: 2.9, w: 3.4, h: 0.6, lines: ["POSTON FLATS"], bg: "#efe6cf", ink: "#3a4650", out: 0.1, neon: 0.2 }] },
};
const burchBrick: Lot = {
  ...bar("way/778486804", "Burch Avenue walk-up", "S", [112.8, 129.9], -11.6, 30, 6.4, 3.4, "orange", SHINGLE),
  flank: { at: "left", windows: floors([2.4, 5.8, 13, 17, 24.2, 27.6], [0.9, 3.8], 1.15, 1.5, sash), doors: [{ x: 9.4, w: 1.1, h: 2.2, name: "Burch Avenue walk-up" }, { x: 20.6, w: 1.1, h: 2.2, name: "Burch Avenue walk-up" }], ops: [9.4, 20.6].flatMap((x): Op[] => [box(x, 0, 3.4, 6.3, 1.0, "orange"), ...pitched(x - 1.9, x + 1.9, 6.3, 1.5, -1.0, 5, SHINGLE, "orange", 0.3), box(x, 2.4, 2.0, 0.14, 1.8, "trimWhite")]) },
  extra: {},
};
const twins: Lot = {
  id: "way/778416298", name: "31st Avenue twin houses", side: "N", u: [118.5, 140.6], front: 47.6, depth: 31, frontDepth: 4.6, height: 3.3, wall: "red", outline: [[118.5, -47.6], [140.6, -47.6], [140.6, -78.5], [130.4, -78.5], [130.4, -52.2], [128.6, -52.2], [128.6, -78.5], [118.5, -78.5]],
  blocks: [{ x: [0, 10.1], back: [4.6, 30.9], top: 3.3, wall: "red" }, { x: [11.9, 22.1], back: [4.6, 30.9], top: 3.3, wall: "red" }],
  windows: floors([2.2, 7.9, 14.2, 19.9], [0.9], 1.1, 1.3, sash), doors: [5.05, 17].map((x) => ({ x, w: 1.0, h: 2.15, name: "31st Avenue twin houses" })),
  ops: [...pitched(0, 10.1, 3.3, 2.7, 0, 30.9, "slate", "red"), ...pitched(12, 22.1, 3.3, 2.7, 0, 30.9, "slate", "red"), ...[5.05, 17].map((x) => box(x, 2.35, 1.8, 0.14, 0.9, "trimWhite"))], signs: [],
  flank: { at: "right", windows: floors(steps(3, 4.4, 6), [0.9], 1.1, 1.3, sash) }, extra: { windows: [...far("W", 118.5, steps(-75, 4.4, 6), [0.9], 1.1, 1.3, sash), ...far("N", -78.5, [121, 126.2, 132.8, 138], [0.9], 1.1, 1.3, sash)] },
};

// ------------------------------------------------------------------------------------------------------------------------------- the houses on 29th
/** A house with a four sided roof and a porch along part of its front. */
const house = (id: string, name: string, side: "N" | "S", u: readonly [number, number], front: number, depth: number, h: number, wall: Wall, roof: Tone, rise: number, porch: "full" | "left" | "right", more: readonly Op[] = []): Lot => {
  const W = u[1] - u[0], two = h > 5, pw = porch === "full" ? W - 0.8 : W * 0.48, px = porch === "full" ? W / 2 : porch === "left" ? pw / 2 + 0.3 : W - pw / 2 - 0.3, open = porch === "full" ? W * 0.3 : porch === "left" ? W * 0.76 : W * 0.24;
  return { id, name, side, u, front, depth, height: h, wall, doors: [{ x: px, w: 1.0, h: 2.15, name }], signs: [],
    windows: [...floors(porch === "full" ? [open, W - open] : [open], [0.9], 1.3, 1.5, { ...sash, cols: 2 }), ...(two ? floors([W * 0.24, W * 0.5, W * 0.76], [3.9], 1.0, 1.4, sash) : [])],
    ops: [{ k: "gable", x: W / 2, y: h, w: W + 0.9, h: rise, depth: depth + 0.9, tone: roof, back: -0.25 }, box(W / 2, h - 0.2, W + 0.5, 0.25, 0.3, "trimWhite"), box(W / 2, 0, W, 0.4, 0.08, "concrete"), awning(px, 2.6, pw, roof, 2.2, 0.8), unit(px, 0, -1.05, pw, 0.16, 2.1, "concrete"), ...[-pw / 2 + 0.2, pw / 2 - 0.2, ...(porch === "full" ? [-pw / 6, pw / 6] : [])].map((d) => unit(px + d, 0.1, -1.95, 0.2, 2.6, 0.2, "trimWhite")), unit(W * 0.3, h + rise * 0.4, depth * 0.55, 0.7, rise * 0.8 + 0.6, 0.7, "red"), ...more],
    flank: { at: "right", windows: floors([depth * 0.22, depth * 0.52, depth * 0.8], two ? [0.9, 3.9] : [0.9], 1.0, 1.4, sash) }, extra: { windows: far("E", u[1], [0.22, 0.52, 0.8].map((q) => (side === "N" ? -front - depth * q : front + depth * q)), two ? [0.9, 3.9] : [0.9], 1.0, 1.4, sash) } };
};
const houses: readonly Lot[] = [
  house("way/778416300", "29th Avenue house, Burch corner", "N", [122.5, 139.4], -42.6, 13, 3.6, "white", "slate", 3.6, "full"),
  house("way/778416306", "29th Avenue hip-roof house", "N", [103.8, 114.4], -42.6, 14.7, 3.5, "white", "steel", 3.2, "left"),
  house("way/778416310", "29th Avenue brick house", "N", [84.6, 98.6], -43.7, 13.7, 6.0, "red", "slate", 3.4, "right"),
  house("way/778416301", "29th Avenue cream house", "N", [72.6, 82.8], -40, 15.6, 3.5, "cream", "steel", 3.1, "full", [unit(3, 0, 20.5, 5.4, 2.6, 5.2, "cream"), { k: "gable", x: 3, y: 2.6, w: 6, h: 1.8, depth: 5.8, tone: "steel", back: 17.9 }]),
  house("way/778416302", "29th Avenue white house", "N", [56.9, 66.9], -39.5, 18.6, 3.4, "white", "steel", 3.0, "right"),
  { ...bar("way/778486829", "Poston Avenue house", "S", [18, 40.3], 18.4, 11.2, 3.5, 3, "orange", SHINGLE), ops: [{ k: "ridge", x0: -0.4, x1: 22.7, y: 3.5, from: -0.4, to: 11.6, h: 3.1, tone: SHINGLE }], flank: { at: "right", windows: floors([2.2, 9], [0.9], 1.2, 1.4, sash), doors: [{ x: 5.6, w: 1.0, h: 2.15, name: "Poston Avenue house" }], ops: [{ k: "poly", pts: [[0, 3.4], [11.2, 3.4], [5.6, 6.4]], out: 0.04, thick: 0.1, tone: "orange" }, box(5.6, 2.4, 3.4, 0.14, 1.6, "trimWhite")] }, doors: [] },
  { ...bar("way/778486815", "Poston Avenue house, 29th corner", "S", [16.9, 40], 33.1, 9.6, 3.5, 3, "red", "slate"), ops: [{ k: "ridge", x0: -0.4, x1: 23.5, y: 3.5, from: -0.4, to: 10, h: 2.9, tone: "slate" }], flank: { at: "right", windows: floors([1.9, 7.7], [0.9], 1.2, 1.4, sash), doors: [{ x: 4.8, w: 1.0, h: 2.15, name: "Poston Avenue house, 29th corner" }], ops: [{ k: "poly", pts: [[0, 3.4], [9.6, 3.4], [4.8, 6.2]], out: 0.04, thick: 0.1, tone: "red" }, box(4.8, 2.4, 3, 0.14, 1.5, "trimWhite")] }, doors: [] },
  { ...bar("way/778486801", "2909 Burch Avenue", "S", [110.2, 131.9], -29, 11.8, 6.0, 3, "brown", SHINGLE), windows: floors([3, 7.4, 14.4, 18.7], [0.9, 3.7], 1.1, 1.4, sash), doors: [{ x: 10.9, w: 1.0, h: 2.15, name: "2909 Burch Avenue" }], ops: [{ k: "ridge", x0: -0.4, x1: 22.1, y: 6, from: -0.5, to: 12.3, h: 3.0, tone: SHINGLE }, box(10.9, 2.4, 2.4, 0.14, 1.0, "trimWhite")], flank: { at: "left", windows: floors([2.6, 9.2], [0.9, 3.7], 1.1, 1.4, sash), ops: [{ k: "poly", pts: [[0, 5.9], [11.8, 5.9], [5.9, 8.8]], out: 0.04, thick: 0.1, tone: "brown" }] }, extra: {} },
  bar("way/778486817", "213 30th Avenue", "N", [100.9, 110], 47.5, 19.1, 3.4, 2.6, "brown", "slate"),
  { ...bar("way/778415497", "31st Avenue white house", "S", [281.9, 293], 30.8, 13.4, 5.6, 4.2, "white", "copperRed"), windows: [{ x: 3, y: 0.9, w: 1.7, h: 1.7, cols: 2, ...dark }, { x: 8.4, y: 0.9, w: 1.7, h: 1.7, cols: 2, ...dark }, { x: 5.5, y: 4.3, w: 1.5, h: 1.6, cols: 2, ...sash }] },
  { ...bar("way/778415504", "31st Avenue green house", "S", [267.4, 277.4], 31.6, 12.4, 3.6, 3, "stone", "wood") },
];
// --------------------------------------------------------------------------------------------------------------------- brick offices south of Poston
const mansard: Lot = {
  id: "way/778415505", name: "Poston Avenue offices", side: "S", u: [-41.4, -23.1], front: -31.7, depth: 30, height: 6.6, wall: "red",
  windows: floors([2.6, 6.9, 11.4, 15.7], [0.9, 3.9], 1.15, 1.6, sash), doors: [], signs: [],
  ops: [{ k: "gable", x: 9.15, y: 6.6, w: 19.6, h: 7.4, depth: 31.2, tone: "slate", back: -0.4 }, unit(9.15, 9.8, 15, 9.6, 1.2, 14, "roofTin"), ...[5.6, 12.6].flatMap((x): Op[] => [unit(x, 7.0, 2.6, 1.9, 1.9, 2.6, "trimWhite"), ...pitched(x - 1.1, x + 1.1, 8.9, 0.8, 1.2, 4.6, "slate", "trimWhite", 0.2)]), box(9.15, 6.4, 18.6, 0.35, 0.3, "trimWhite"), unit(9, 11, 14, 2.4, 1.2, 2.2)],
  flank: { at: "left", windows: floors([3, 7.4, 11.8, 18.2, 22.6, 27], [0.9, 3.9], 1.15, 1.6, sash), doors: [{ x: 15, w: 1.7, h: 2.3, name: "Poston Avenue offices" }], ops: [box(15, 2.6, 4, 0.3, 2.0, "trimWhite"), ...[13.4, 16.6].map((x): Op => ({ k: "tank", x, y: 0, back: -1.8, r: 0.14, h: 2.6, tone: "trimWhite" })), box(15, 6.4, 30, 0.35, 0.3, "trimWhite")], signs: [{ x: 15, y: 3.05, w: 3.4, h: 0.55, lines: ["OFFICES"], bg: "#efe6cf", ink: "#3a4650", out: 0.12, neon: 0.2 }] },
  extra: { windows: far("W", -41.4, [-28, -23, -18, -13, -8, -4], [0.9, 3.9], 1.15, 1.6, sash) },
};
const colonial: Lot = {
  id: "way/778415490", name: "120 30th Avenue North", side: "S", u: [-53.2, -37.8], front: -50.6, depth: 14.6, height: 6.4, wall: "red",
  windows: [...floors([1.7, 4.0, 11.4, 13.7], [0.9], 1.0, 1.6, sash), ...floors([1.7, 4.0, 6.1, 7.7, 9.3, 11.4, 13.7], [3.9], 0.95, 1.4, sash)], doors: [{ x: 7.7, w: 1.1, h: 2.2, name: "120 30th Avenue North" }],
  ops: [{ k: "ridge", x0: 0.3, x1: 15.1, y: 6.4, from: -0.4, to: 15, h: 3.4, tone: "steel" }, box(7.7, 0, 2.4, 2.75, 0.2, "trimWhite"), { k: "poly", pts: [[6.2, 2.75], [9.2, 2.75], [7.7, 3.7]], out: 0.45, thick: 0.4, tone: "trimWhite" }, box(7.7, 6.15, 15.4, 0.3, 0.3, "trimWhite"), ...[0.4, 15].flatMap((x) => [unit(x, 0, 7.3, 0.5, 11, 2.2, "red")])], signs: [{ x: 3, y: 2.75, w: 2.4, h: 0.45, lines: ["120"], bg: "#efe6cf", ink: "#3a4650", out: 0.08, neon: 0.2 }],
  flank: { at: "right", windows: floors([3.4, 11.2], [0.9, 3.9], 1.0, 1.5, sash), ops: [{ k: "poly", pts: [[0, 6.3], [14.6, 6.3], [7.3, 9.7]], out: 0.04, thick: 0.1, tone: "red" }] },
};
const clinic: Lot = {
  id: "way/778415493", name: "124 30th Avenue North clinic", side: "S", u: [-20.4, -9.8], front: -57.6, depth: 15.5, height: 3.9, wall: "white",
  windows: [{ x: 2.2, y: 0.9, w: 1.8, h: 1.5, cols: 2, ...dark }, { x: 8.4, y: 0.9, w: 1.8, h: 1.5, cols: 2, ...dark }], doors: [{ x: 5.3, w: 1.4, h: 2.25, name: "124 30th Avenue North clinic" }],
  ops: [box(5.3, 2.55, 4.4, 0.3, 1.5, "trimWhite"), ...[3.4, 7.2].map((x) => unit(x, 0, -1.3, 0.24, 2.55, 0.24, "trimWhite")), box(5.3, 3.6, 10.6, 0.35, 0.12, "trimCream"), unit(3, 3.9, 6, 1.6, 1, 1.4), unit(7.4, 3.9, 10, 1.6, 1, 1.4)], signs: [{ x: 5.3, y: 2.95, w: 3.2, h: 0.55, lines: ["CLINIC"], bg: "#f4f1e8", ink: "#b3342a", out: 0.14, neon: 0.4 }],
  flank: { at: "left", windows: row(1, 14.5, 4, 0.9, 1.5, 1.4, { cols: 2, ...dark }) },
};
const gallery: Lot = {
  id: "way/704700696", name: "29th Avenue gallery", side: "N", u: [-21.6, -8.2], front: -87.9, depth: 25, height: 6.7, wall: "slate",
  windows: [{ x: 2.6, y: 0.6, w: 3.0, h: 2.2, cols: 3, ...dark }, { x: 10.8, y: 0.6, w: 3.0, h: 2.2, cols: 3, ...dark }, ...floors([2.6, 6.7, 10.8], [4.0], 1.7, 1.5, { ...sash, cols: 2 })], doors: [{ x: 6.7, w: 1.3, h: 2.3, name: "29th Avenue gallery" }],
  ops: [box(6.7, 6.4, 13.4, 0.5, 0.16, "trimWhite"), awning(6.7, 2.7, 12, "ink", 1.9, 0.7), ...[1.0, 12.4].map((x) => unit(x, 0, -1.7, 0.18, 2.75, 0.18, "trimWhite")), unit(4, 6.7, 8, 1.8, 1.1, 1.6), unit(9, 6.7, 17, 1.8, 1.1, 1.6)], signs: [{ x: 6.7, y: 3.45, w: 4.6, h: 0.5, lines: ["GALLERY"], font: "slab", bg: "#f0ead8", ink: "#2a3238", out: 0.1, neon: 0.5 }],
  flank: { at: "right", windows: floors([3.6, 9.4, 15.6, 21.4], [0.9, 4.0], 1.3, 1.5, { ...sash, cols: 2 }) },
  note: "The map calls it a gallery, no name was found",
};
/** The same lot on a line d meters further left, so that fronts on either side of a middle line can be told from one origin. */
const shift = (l: Lot, d: number): Lot => ({ ...l, front: +((l.front ?? 0) + (l.side === "S" ? d : -d)).toFixed(2), ...(l.outline ? { outline: l.outline.map(([u, w]) => [u, +(w + d).toFixed(2)] as const) } : {}),
  ...(l.extra ? { extra: { ...(l.extra.windows ? { windows: l.extra.windows.map((w) => ({ ...w, at: +(w.at + d).toFixed(2) })) } : {}), ...(l.extra.doors ? { doors: l.extra.doors.map((w) => ({ ...w, at: +(w.at + d).toFixed(2) })) } : {}) } } : {}) });
const ALL: readonly Lot[] = [towers, flats, corner, brick6, poston, burchBrick, twins, ...houses, mansard, colonial, clinic, gallery];
export const BURCH: readonly Strip[] = [
  { id: "Burch", name: "Burch Avenue and 30th", frame: { grid: 328.3, x: -1150.08, z: -347.55, curb: () => 3.6, paved: false }, lots: ALL.filter((l) => l.side === "S").map((l) => shift(l, 100)), replaces: ["way/771279711", "way/771345163", "way/771345164", "way/771400603", "way/778416303", "way/778416308", "way/778416311"] },
  { id: "TwentyNinthPark", name: "29th Avenue by the park", frame: { grid: 328.3, x: -954.39, z: -226.69, curb: () => 3.6, paved: false }, lots: ALL.filter((l) => l.side === "N").map((l) => shift(l, -130)), replaces: [] },
];
