import { awning, box, type Lot, type Op, type Win } from "../broadway/kit";
import { dark, decks, floors, letters, pitched, stand, steps, unit } from "./kitParts";
import type { Strip } from "./index";

// 25th Avenue North beside Centennial Park: the tennis halls of the Sportsplex (the main building is shared/fitCentennialSportsplex.ts), the apartments and the eye
// surgery center across Brandau Place, and TriStar Centennial with its garage on Patterson Street. Outlines are the map's, looks and heights Google
// Earth's October 2025 scan (the lidar grid stops south of here). Names from the scan's own labels and the lettering on the walls.

// ------------------------------------------------------------------- the Sportsplex tennis halls, seen from the park: x runs north to south
const tennis: Lot = {
  id: "way/347331064", name: "Sportsplex indoor tennis", side: "S", u: [121.9, 161.6], front: 31.1, depth: 76.2, height: 6.3, wall: "sky",
  windows: [], doors: [{ x: 30.4, w: 1.9, h: 2.4, name: "Sportsplex indoor tennis" }],
  ops: [...pitched(0, 39.7, 6.3, 3.3, 0, 76.2, "trimWhite", "sky"), ...steps(1.6, 3.04, 13).map((x) => box(x, 0.4, 0.07, 6, 0.07, "slate")), box(19.85, 0, 39.7, 0.5, 0.1, "concrete"), awning(30.4, 2.6, 3, "slate", 1.2, 0.5), ...[8, 31.7].map((x) => box(x, 5.4, 0.6, 0.3, 0.7, "trimCream"))],
  signs: [letters(19.8, 6.7, 11, 1.3, "INDOOR TENNIS", "#f4f1e8", 0.6, 0.8)],
  flank: { at: "right", windows: floors(steps(5.9, 5.85, 12), [4.4], 2.2, 0.7, { cols: 3 }), ops: [box(38, 0, 76.2, 0.5, 0.08, "concrete"), ...steps(3, 5.85, 13).map((x) => box(x, 0.4, 0.07, 5.6, 0.07, "slate")), box(60, 0, 2.4, 2.5, 0.1, "trimWhite")] },
};
const club: Lot = {
  id: "way/347331063", name: "Sportsplex tennis center", side: "S", u: [99.3, 138.7], front: 112.6, depth: 26.8, height: 7.4, wall: "sky", windows: [], doors: [],
  ops: [...steps(2, 2.95, 13).map((x) => box(x, 0.4, 0.07, 6.8, 0.07, "slate")),
    // the stands round the pickleball courts to the north, open steel benches
    ...stand(-35.9, 3.0, 17, 4.3, 5, "back"), ...stand(-16.6, 3.1, 17, 4.4, 5, "back"), ...stand(-52.9, 12.8, 5.2, 14, 5, "right"), ...stand(-53, 28.4, 5.4, 14, 5, "right"), ...stand(-26.4, 37.2, 37, 6.6, 7, "front")],
  signs: [],
  flank: { at: "right", doors: [{ x: 21, w: 2.2, h: 2.4, name: "Sportsplex tennis center" }],
    windows: [{ x: 3.9, y: 0.8, w: 5.6, h: 1.7, cols: 5, ...dark }, { x: 9.9, y: 0.8, w: 5.6, h: 1.7, cols: 5, ...dark }, { x: 15.6, y: 0.8, w: 4.4, h: 1.7, cols: 4, ...dark }, { x: 6.9, y: 4.3, w: 11.6, h: 0.95, cols: 10, ...dark }, { x: 19.6, y: 4.3, w: 11.6, h: 0.95, cols: 10, ...dark }],
    ops: [...pitched(0, 26.8, 7.4, 2.7, 0, 39.4, "trimWhite", "sky"), box(13.4, 2.75, 26.8, 0.3, 0.2, "trimWhite"), box(13.4, 3.9, 26.8, 0.25, 0.14, "trimWhite"), box(13.4, 5.4, 26.8, 0.25, 0.14, "trimWhite"), box(21, 2.75, 5.6, 0.35, 3.4, "trimWhite"), ...[18.5, 23.5].map((x): Op => ({ k: "tank", x, y: 0, back: -3.1, r: 0.12, h: 2.75, tone: "trimWhite" }))],
    signs: [letters(13.4, 6.0, 12, 1.0, "TENNIS CENTER", "#f4f1e8", 0.14, 0.8)] },
  note: "The stands north of it are drawn as open benches; the map has them as five buildings",
};
export const SPORTSPLEX: Strip = { id: "SportsplexTennis", name: "Sportsplex tennis halls", frame: { grid: 347, x: -678.97, z: 171, curb: () => 0, paved: false }, lots: [tennis, club], replaces: ["way/347331058", "way/347331059", "way/347331060", "way/347331061", "way/347331062"] };

// --------------------------------------------------------------------------- 25th Avenue at Brandau Place, seen from the park: x runs north to south
// Hospitality House: brick and white panels, three floors, its name on the end wall by the parking lot.
const HF = [0.9, 4.0, 7.1], hospitality: Lot = {
  id: "way/662268998", name: "Hospitality House", side: "S", u: [55.9, 125.8], front: 109.4, depth: 20.4, height: 9.9, wall: "red", outline: [[55.9, 109.4], [125.8, 109.4], [125.8, 129.8], [115.4, 129.8], [115.4, 122.6], [99.9, 122.6], [99.9, 127.6], [85.3, 127.6], [77.7, 135.3], [72.1, 135.3], [66.9, 129.8], [55.9, 129.8]],
  blocks: [{ x: [0, 26], back: [0, 13], y0: 9.9, top: 10.5, wall: "white" }],
  windows: floors(steps(3.4, 4.2, 16), HF, 1.5, 1.7, { cols: 2 }), doors: [{ x: 35, w: 2.0, h: 2.4, name: "Hospitality House" }],
  ops: [...[[9, 14], [30, 11], [52, 14]].map(([x, w]) => box(x!, 3.4, w!, 6.5, 0.12, "white")), box(35, 0, 69.9, 0.5, 0.12, "concrete"), box(35, 9.6, 69.9, 0.4, 0.2, "trimWhite"), box(35, 2.7, 5, 0.3, 2.2, "trimWhite"), ...[33, 37].map((x): Op => ({ k: "tank", x, y: 0, back: -2, r: 0.12, h: 2.7, tone: "trimWhite" })), unit(20, 10.5, 7, 3, 1.4, 2.4), unit(46, 9.9, 8, 3, 1.2, 2.4), unit(60, 9.9, 7, 2.4, 1.1, 2)],
  signs: [letters(35, 3.2, 7, 0.7, "HOSPITALITY HOUSE", "#f4efe2", 2.24, 0.7)],
  flank: { at: "right", windows: [...floors([7.0], HF.slice(1), 1.5, 1.7, { cols: 2 }), ...floors([12.6, 17.4], HF.slice(1), 1.6, 1.8, { cols: 2 }), { x: 5.6, y: 0.9, w: 1.4, h: 1.4, cols: 2, ...dark }], ops: [box(15.2, 3.4, 10.4, 6.5, 0.12, "white"), box(10.2, 9.6, 20.4, 0.4, 0.2, "trimWhite")], signs: [{ x: 3.4, y: 7.4, w: 4.6, h: 1.5, lines: ["HOSPITALITY", "HOUSE"], bg: "#f6f4ee", ink: "#7a2430", out: 0.14, neon: 0.5 }] },
};
const shingled: Lot = {
  id: "way/662268991", name: "Brandau Place office", side: "S", u: [111.2, 132], front: 145.2, depth: 17.8, height: 4.2, wall: "white",
  windows: floors([3, 6.6, 14.2, 17.8], [0.9], 1.4, 1.8, { panes: "sash", frame: "white", trim: 0.1, cols: 2 }), doors: [{ x: 10.4, w: 1.6, h: 2.3, name: "Brandau Place office" }], signs: [],
  ops: [...[0, 1, 2, 3].map((i) => unit(10.4, 4.1 + i * 0.75, 8.9, 22 - i * 1.7, 0.78, 19 - i * 1.7, "slate")), unit(10.4, 7.0, 8.9, 15.4, 0.35, 12.4, "trimWhite"), ...[5, 15.8].map((x) => unit(x, 4.9, 1.1, 1.9, 1.7, 2.6, "trimWhite")), box(10.4, 2.6, 4, 0.25, 1.4, "trimWhite"), unit(9, 7.3, 8, 1.6, 0.9, 1.6)],
  flank: { at: "left", windows: floors([3, 8.9, 14.8], [0.9], 1.4, 1.8, { panes: "sash", frame: "white", trim: 0.1, cols: 2 }) },
};
export const TWENTY_FIFTH: Strip = { id: "TwentyFifthNorth", name: "25th Avenue North", frame: { grid: 329, x: -550, z: -25, curb: () => 6, paved: false }, lots: [hospitality, shingled], replaces: [],
  cars: [{ from: [46, 112], to: [46, 128], every: 2.8, turn: 90, skip: [2] }, { from: [34, 112], to: [34, 128], every: 2.8, turn: 90, skip: [0, 4] }] };

// ----------------------------------------------------------------------- TriStar Centennial's garage, seen from 23rd Avenue: x runs south to north
const DK = [5.0, 8.2, 11.4, 14.6, 17.4], glassTower = (x: number, w: number): Win[] => steps(0.9, 3.6, 5).map((y): Win => ({ x, y, w, h: 3.3, cols: Math.round(w / 1.1), panes: "grid", frame: "iron", trim: 0.12 }));
const garage: Lot = {
  id: "way/770792262", name: "TriStar Centennial garage", side: "N", u: [253, 393.6], front: 72.6, depth: 50.4, height: 19.6, wall: "concrete",
  outline: [[253, -72.6], [393.6, -72.6], [393.6, -131], [355.2, -131], [355.2, -141.6], [336, -141.6], [336, -152.3], [317.4, -152.3], [317.4, -180.6], [304.4, -180.6], [304.4, -123], [253, -123]],
  blocks: [{ x: [51.4, 140.6], back: [50.4, 58.4], top: 19.6, wall: "concrete" }, { x: [51.4, 102.2], back: [58.4, 69], top: 19.6, wall: "concrete" }, { x: [51.4, 83], back: [69, 79.7], top: 19.6, wall: "concrete" }, { x: [51.4, 64.4], back: [79.7, 108], top: 19.6, wall: "concrete" }],
  windows: [...glassTower(80, 13), ...glassTower(126.2, 5.6), ...glassTower(137.2, 5.6), ...floors(steps(93.5, 8, 4), [1.2], 5.4, 0.8, { cols: 6 })], doors: [{ x: 98, w: 2.2, h: 2.5, name: "TriStar Centennial garage" }],
  ops: [...decks(0.5, 71, DK, 8.8), ...decks(89.6, 121.6, DK, 8), box(80, 0, 17.4, 22.6, 0.7, "concrete"), box(126.2, 0, 8.6, 22, 0.6, "concrete"), box(137, 0, 7.4, 22, 0.6, "concrete"), awning(98, 2.8, 7, "slate", 2.2, 0.4), awning(64, 2.8, 9, "slate", 2.2, 0.4), ...[80, 126.2, 137].map((x, i) => unit(x, 19.6, 4, i ? 8 : 16.6, 2.9, 7, "concrete")),
    ...[20, 48, 76, 104, 128].map((x) => unit(x, 19.6, 26, 0.18, 6, 0.18, "steel")), unit(70, 19.62, 30, 11, 0.06, 13, "blue"), unit(70, 19.6, 30, 13, 0.05, 15, "green")],
  signs: [letters(80, 20.6, 13, 1.3, "TriStar Centennial", "#2b4d78", 0.86, 1, "#9fd0ff")],
  flank: { at: "right", windows: [...glassTower(5, 5.6), ...glassTower(40, 5.6)], ops: [...decks(9, 36, DK, 9), ...decks(44, 57.6, DK, 7), box(5, 0, 8.4, 22, 0.6, "concrete"), box(40, 0, 7.6, 21, 0.6, "concrete")], signs: [{ x: 22, y: 1.3, w: 7, h: 1.2, lines: ["VISITOR PARKING", "take your ticket with you"], bg: "#22384e", ink: "#ffffff", out: 0.4, neon: 0.5 }] },
  extra: { doors: [{ face: "W", u: 304.4, at: -160, x: 0, y: 0.7, w: 1.8, h: 2.4, name: "TriStar Centennial garage, park side" }] },
};
export const PATTERSON: Strip = { id: "Patterson", name: "Patterson Street", frame: { grid: 329, x: -172.86, z: 201.6, curb: () => 5, paved: false }, lots: [garage], replaces: [] };
