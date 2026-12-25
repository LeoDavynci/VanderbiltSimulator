import { box, type Lot, type Op, type Win } from "../broadway/kit";
import { dark, floors, letters, pitched, steps, unit } from "./kitParts";
import type { Strip } from "./index";

// 28th Avenue South behind West End: Blakemore House, the campus police building and the brick chapel with the white porch. Outlines are the map's,
// eaves from the lidar, looks Google Earth's October 2025 scan, where trees hide much of Blakemore House.
const sash: Partial<Win> = { panes: "sash", frame: "white", trim: 0.1, cols: 1 };
const police: Lot = {
  id: "way/773568511", name: "Police Building", side: "N", u: [-241.1, -198.2], front: 21, depth: 17.6, height: 3.5, wall: "brown",
  windows: floors([3.4, 8, 12.6, 17.2, 27, 31.6, 36.2, 40], [0.95], 1.5, 1.4, { cols: 2 }), doors: [{ x: 22, w: 1.9, h: 2.3, name: "Police Building" }],
  ops: [{ k: "ridge", x0: 3, x1: 38.5, y: 3.5, from: -0.6, to: 18.2, h: 3.5, tone: "slate" }, ...[[3, 1], [38.5, -1]].map(([x, d]): Op => ({ k: "gable", x: x!, y: 3.45, w: 7.4 + (d! > 0 ? 0 : 1.4), h: 3.4, depth: 18.6, tone: "slate", back: -0.6 })), box(21.4, 3.3, 43, 0.3, 0.4, "trimWhite"), box(22, 2.5, 3.6, 0.25, 1.6, "trimWhite"), unit(20.4, 0, -1.5, 0.16, 2.5, 0.16, "trimWhite"), unit(23.6, 0, -1.5, 0.16, 2.5, 0.16, "trimWhite"), box(21.4, 0, 42.9, 0.5, 0.08, "concrete")],
  signs: [letters(22, 2.76, 3.0, 0.5, "POLICE", "#f4efe2", 1.66, 0.9, "#9fd0ff"), { x: 31.6, y: 2.55, w: 3.2, h: 0.5, lines: ["LOST SCOOTERS, INSIDE"], bg: "#22384e", ink: "#ffffff", out: 0.1, neon: 0.3 }],
  flank: { at: "right", windows: floors([4, 13.6], [0.95], 1.5, 1.4, { cols: 2 }), ops: [box(8.8, 2.4, 7, 0.2, 3.0, "trimWhite"), ...[5.6, 12].map((x) => unit(x, 0, -2.8, 0.16, 2.4, 0.16, "steel"))] },
};
const blakemore: Lot = {
  id: "way/780388689", name: "Blakemore House", side: "N", u: [-226.3, -210.6], front: 85.4, depth: 52.6, height: 6.9, wall: "brown",
  outline: [[-226.3, -85.4], [-176.6, -85.4], [-176.6, -99.4], [-201.5, -99.4], [-201.5, -130], [-210.6, -130], [-210.6, -138], [-226.3, -138]],
  blocks: [{ x: [15.7, 49.7], back: [0, 14], top: 3.7, wall: "brown" }, { x: [15.7, 24.8], back: [14, 44.6], top: 4.4, wall: "stone" }],
  windows: [...floors([3.2, 12.5], [0.9, 4.0], 1.3, 1.6, sash), ...floors([7.85], [4.0], 1.3, 1.6, sash), ...floors(steps(19, 4.2, 7), [1.0], 1.5, 1.4, { ...sash, cols: 2 })], doors: [{ x: 7.85, w: 1.7, h: 2.3, name: "Blakemore House" }],
  ops: [...pitched(0, 15.7, 6.9, 4.6, 3.5, 52.6, "slate", "brown", 0.5), { k: "gable", x: 7.85, y: 6.85, w: 16.7, h: 4.6, depth: 16, tone: "slate", back: -0.3 }, { k: "ridge", x0: 15.8, x1: 50.2, y: 3.7, from: -0.5, to: 14.5, h: 3.2, tone: "slate" }, ...steps(12, 6.5, 6).flatMap((b) => [2.6, 13.1].flatMap((x) => [unit(x, 7.4, b, 2.6, 1.9, 1.5, "trimWhite"), unit(x, 9.2, b, 3.0, 0.16, 1.9, "slate")])),
    box(7.85, 2.5, 3.6, 0.3, 2.2, "trimWhite"), ...[6.3, 9.4].map((x) => unit(x, 0, -2, 0.2, 2.5, 0.2, "trimWhite")), box(24.8, 0, 49.7, 0.5, 0.08, "concrete"), unit(20, 4.4, 24, 3, 1.4, 2.2), unit(20, 4.4, 33, 2.2, 1.1, 2), box(7.85, 6.7, 15.9, 0.3, 0.3, "trimWhite"), box(32.7, 3.5, 34, 0.25, 0.3, "trimWhite")],
  signs: [letters(7.85, 2.95, 5.4, 0.5, "BLAKEMORE HOUSE", "#f4efe2", 2.26, 0.7)],
  flank: { at: "left", windows: floors(steps(3.4, 4.6, 11), [0.9, 4.0], 1.3, 1.6, sash), ops: [box(26.3, 6.7, 52.6, 0.3, 0.3, "trimWhite")] },
  extra: { windows: [...steps(-88, -3.6, 4).map((at) => ({ face: "E" as const, u: -176.6, at, x: 0, y: 1.0, w: 1.4, h: 1.4, cols: 1, ...dark })), ...steps(-104, -6, 5).map((at) => ({ face: "E" as const, u: -201.5, at, x: 0, y: 1.0, w: 2.6, h: 1.8, cols: 3, ...dark }))] },
  note: "Most of the lawn side is behind trees in the scan: its windows are guesses",
};
const chapel: Lot = {
  id: "way/773568513", name: "28th Avenue chapel", side: "S", u: [-204.1, -191.6], front: 13.8, depth: 26.8, height: 5.6, wall: "orange",
  windows: floors([2.2, 10.3], [0.9], 1.2, 2.6, { ...sash, arch: 0.6, round: true }), doors: [{ x: 6.25, w: 1.8, h: 2.6, name: "28th Avenue chapel" }],
  ops: [...pitched(0, 12.5, 5.6, 4.9, 0, 26.8, "steel", "orange", 0.5), ...pitched(1.6, 10.9, 4.3, 1.9, -2.7, 0.2, "steel", "trimWhite", 0.3), unit(6.25, 3.8, -1.35, 9.4, 0.55, 2.7, "trimWhite"), ...[2.1, 4.6, 7.9, 10.4].map((x): Op => ({ k: "tank", x, y: 0.4, back: -2.3, r: 0.22, h: 3.4, tone: "trimWhite", bands: 0 })), unit(6.25, 0, -1.4, 9.8, 0.42, 3.0, "concrete"), unit(6.25, 0, -3.3, 7, 0.2, 0.9, "concrete"), unit(6.25, 9.6, 3.2, 1.8, 2.2, 1.8, "trimWhite"), { k: "gable", x: 6.25, y: 11.8, w: 2.1, h: 3.2, depth: 2.1, tone: "steel", back: 2.35 }, { k: "tank", x: 6.25, y: 7.2, back: -0.05, r: 0.75, h: 0.06, tone: "trimWhite" }],
  signs: [{ x: 6.25, y: 3.15, w: 3.0, h: 0.5, lines: ["ALL WELCOME"], bg: "#f4efe2", ink: "#5a2a1c", out: 0.1, neon: 0.3 }],
  flank: { at: "left", windows: floors(steps(3.4, 4.6, 5), [1.1], 1.2, 2.8, { ...sash, arch: 0.6, round: true }), ops: steps(1.1, 4.6, 6).map((x) => box(x, 0, 0.6, 4.6, 0.4, "orange")) },
  extra: { windows: steps(17.2, 4.6, 5).map((at) => ({ face: "W" as const, u: -204.1, at, x: 0, y: 1.1, w: 1.2, h: 2.8, arch: 0.6, round: true as const, ...sash })) },
  note: "A brick hall with a white columned porch in the scan and no name on the map. The little steeple is ours",
};
export const TWENTY_EIGHTH: Strip = { id: "TwentyEighthHouses", name: "28th Avenue South, behind West End", frame: { grid: 329.2, x: -820.19, z: -325.69, curb: () => 3.6, paved: false }, lots: [police, blakemore, chapel], replaces: ["way/780388686", "way/780388690"] };
