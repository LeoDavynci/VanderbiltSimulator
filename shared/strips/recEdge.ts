// Small and plain university buildings on the south side: the boat, track and outdoor sheds by the Recreation Center, a tent by the lacrosse
// field, two sheds under the trees on Natchez Trace, the Dayani Center and the brick hut on the Peabody green. Outlines are the map's, looks Google
// Earth's October 2025 scan, heights the lidar's where trees leave it a view.
import { box, type Lot, type Op, type Tone } from "../broadway/kit";
import { dark, grid, letters, light, parts, ring, unit, walls } from "./belcourtEast";
import { hipped, lane, plate, shutter, type P2 } from "./campusRoofs";
import { noRoofKit, shell } from "./commonsEdge";
import { pitched } from "./kitParts";
import type { Strip } from "./index";

/** A brick shed under a gray hip. orange: how many sliding wood doors it shows the street. */
function shed(id: string, name: string, u: P2, front: number, D: number, H: number, rise: number, orange: number, sign: string): Lot {
  const W = u[1] - u[0], k = shell("N", u, -front), f = k.front(), slide = parts(2.8, W - 0.4, Math.max(1, orange));
  if (orange) slide.forEach((p, i) => shutter(f, p, (W - 3.2) / orange - 0.15, 2.7, i === 1 ? "blue" : "orangePaint")); else { grid(f, [5.6, 9.6], [1.4], 1.6, 0.9, { ...dark, cols: 2 }); shutter(k.left(), D / 2, 4.2, 2.6, "trimWhite"); }
  grid(k.back(D), [W * 0.3, W * 0.7], [1.6], 1.4, 0.8, { ...dark, cols: 2 }); k.right(W).win(D / 2, 1.6, 1.4, 0.8, { ...dark, cols: 2 });
  return {
    id, name, side: "N", u, front, depth: D, height: H, wall: "red", outline: ring("N", u, -front, [[0, 0], [W, 0], [W, D], [0, D]]), windows: [], doors: [{ x: 1.4, w: 1.1, h: 2.15, name }],
    ops: [noRoofKit, ...k.ops, ...hipped(0, W, 0, D, H, rise, "steel", "trimWhite", 0.7)], signs: [plate(orange ? W / 2 : 7.6, orange ? 2.95 : 2.55, [sign], 3.4, 0.36)], ...walls(k),
  };
}
// The Outdoor Recreation Center: one brick floor under a dark ribbed roof, a turquoise shop front at the west end.
function outdoor(): Lot {
  const u: P2 = [30.8, 61.5], front = 6.4, W = 30.7, D = 8.9, H = 4.7, k = shell("N", u, -front), teal: Tone = "teal";
  grid(k.front(), [12, 15.6, 19.2, 22.8, 26.4], [1.3], 1.9, 1.5, { ...dark, cols: 2 }); grid(k.right(W), [2.6], [1.2], 1.6, 1.6, { ...dark, cols: 2 }); k.right(W).door(6.4, 1.2, 2.2, "Outdoor Recreation Center, gear door"); k.right(W).op(6.4, 2.5, 3.2, 0.4, 1.4, "sky"); grid(k.left(), [2.4, 6.2], [1.4], 1.8, 1.8, { ...dark, cols: 2, frame: "teal" });
  for (const [w, len] of [[k.left(), D], [k.right(W), D], [k.back(D), W]] as const) { w.op(len / 2, H - 0.5, len + 0.1, 0.5, 0.14, "trimCream"); }
  return {
    id: "way/724135893", name: "Outdoor Recreation Center", side: "N", u, front, depth: D, height: H, wall: "red", outline: ring("N", u, -front, [[0, 0], [W, 0], [W, D], [0, D]]), windows: [1.9, 7.9].map((x) => ({ x, y: 0.4, w: 2.8, h: 2.7, ...dark, cols: 3, frame: "teal" as const })), doors: [{ x: 4.9, w: 1.8, h: 2.4, name: "Outdoor Recreation Center" }],
    ops: [noRoofKit, ...k.ops, box(4.9, 3.2, 9.4, 0.3, 0.5, teal), ...[0.3, 3.45, 6.35, 9.5].map((x) => box(x, 0, 0.18, 3.2, 0.2, teal)), box(W / 2, H - 0.5, W + 0.1, 0.5, 0.14, "trimCream"), unit(W / 2, H, D / 2, W, 0.12, D, "black"), ...parts(12, W - 1, 8).map((x) => unit(x, H + 0.1, D / 2, 0.14, 0.12, D - 0.8, "slate")), unit(4, H + 0.1, 5, 1.8, 0.9, 1.5), unit(8.4, H + 0.1, 5.4, 1.6, 0.8, 1.4)],
    signs: [letters(4.9, 3.6, 7.6, 0.5, "OUTDOOR REC", "#f4f1e8", { out: 0.2, neon: 0.6 }), plate(18, 3.1, ["TENTS FOR RENT, BEARS NOT INCLUDED"], 4.6, 0.36)], ...walls(k),
  };
}
const tent: Lot = (() => {
  const u: P2 = [38.7, 42.1], front = 219.9, W = 3.4, D = 3.4, k = shell("N", u, -front); for (const w of [k.left(), k.right(W), k.back(D)]) w.win(W / 2, 1.0, 1.8, 0.9, { ...dark, cols: 2 });
  return { id: "way/724135901", name: "Lacrosse field tent", side: "N", u, front, depth: D, height: 2.35, wall: "white", outline: ring("N", u, -front, [[0, 0], [W, 0], [W, D], [0, D]]), windows: [], doors: [{ x: W / 2, w: 1.1, h: 2.05, name: "Lacrosse field tent" }], ops: [noRoofKit, ...k.ops, ...hipped(0, W, 0, D, 2.35, 1.5, "black", "black", 0.25)], signs: [], ...walls(k) };
})();
function gardenShed(id: string, name: string, u: P2, wall: Lot["wall"], roof: Tone, sign?: string): Lot {
  const front = 11.8, W = u[1] - u[0], D = 5.5, k = shell("S", u, front), H = 2.45; k.back(D).win(W / 2, 1.2, 0.9, 0.8, light);
  return { id, name, side: "S", u, front, depth: D, height: H, wall, outline: ring("S", u, front, [[W, 0], [W, D], [0, D], [0, 0]]), windows: [], doors: [{ x: W / 2, w: 1.2, h: 2.05, name }], ops: [noRoofKit, ...k.ops, ...pitched(0, W, H, 1.15, 0, D, roof, wall, 0.2), unit(W / 2, H + 1.0, 3.6, 0.3, 0.5, 0.3, "steel")], signs: sign ? [plate(W / 2, H + 0.12, [sign], 1.5, 0.3)] : [], ...walls(k), note: "Under trees in the scan, the lidar measures their crowns: walls, doors and height are guesses" };
}
// The Dayani Center: two floors of red brick, long dark window slots, eight skylights in the middle of a brown roof.
function dayani(): Lot {
  const u: P2 = [-26.2, 48.6], front = 29, W = 74.8, D = 21.8, H = 9.0, k = shell("S", u, front), f = k.front(), b = k.back(D), bays = parts(3, 57, 6);
  for (const w of [f, b]) { for (const p of bays) for (const y of [1.0, 5.3]) { if (y > 2 || p > 45) w.op(p, y - 0.25, 6.6, 2.3, 0.035, "brown"); if (y < 2 && (p === bays[4] ? w === f : p < (w === f ? 20 : 45))) continue; w.win(p, y, 6.0, 1.8, { ...dark, cols: 5 }); } w.op(W / 2, 4.2, W, 0.25, 0.1, "brown"); w.op(W / 2, H - 0.5, W + 0.2, 0.5, 0.14, "brown"); }
  for (const [i, w] of [k.left(), k.right(W)].entries()) { grid(w, [6, 15.6], i === 0 ? [5.3] : [1.0, 5.3], 4.6, 1.8, { ...dark, cols: 4 }); w.op(D / 2, 4.2, D, 0.25, 0.1, "brown"); w.op(D / 2, H - 0.5, D + 0.2, 0.5, 0.14, "brown"); }
  // the entrance is cut into the corner by the street: a dark recess behind two brick piers
  f.win(65.5, 0.4, 5.4, 3.2, { ...dark, cols: 5 }); f.win(65.5, 5.3, 9, 1.8, { ...dark, cols: 7 });
  return {
    id: "way/370608825", name: "Dayani Center", side: "S", u, front, depth: D, height: H, wall: "red", outline: ring("S", u, front, [[W, 0], [W, D], [0, D], [0, 0]]), windows: [], doors: [{ x: 70.4, w: 2.2, h: 2.5, name: "Dayani Center" }, { x: bays[4]!, w: 1.8, h: 2.4, name: "Dayani Center, middle door" }],
    ops: [noRoofKit, ...k.ops, unit(W / 2, H, D / 2, W, 0.14, D, "brown"), box(67.6, 3.7, 12, 0.35, 1.9, "brown"), ...[61.9, 73.3].map((x) => box(x, 0, 0.9, 3.7, 1.9, "red", -1.0)), box(bays[4]!, 2.75, 3.6, 0.2, 1.2, "brown"), ...[0, 1, 2, 3].flatMap((i) => [8.6, 11.6].map((q): Op => ({ k: "gable", x: 34 + i * 2.6, y: H + 0.14, back: q, w: 2.4, h: 1.0, depth: 2.6, tone: "slate" }))), ...[[16, 12], [22, 7], [27, 13], [52, 9], [56, 12], [66, 15]].map(([x, q]) => unit(x!, H + 0.14, q!, 2.6, 1.4, 1.9, "trimWhite"))],
    signs: [letters(67.6, 4.45, 6.6, 0.6, "DAYANI CENTER", "#f4efe2", { out: 0.18, neon: 0.6 }), letters(72.6, 7.4, 2.4, 0.8, "1500", "#f4efe2", { out: 0.18, neon: 0.4 })], ...walls(k), note: "The street side is behind trees in the scan: its slots repeat the ones on the parking side",
  };
}
const hut: Lot = (() => {
  const u: P2 = [-0.5, 5.5], front = 19, W = 6, D = 6.1, k = shell("S", u, front); for (const w of [k.left(), k.right(W), k.back(D)]) w.win(3, 1.0, 1.1, 1.5, light);
  return { id: "way/724187557", name: "Brick hut on the green", side: "S", u, front, depth: D, height: 2.9, wall: "red", outline: ring("S", u, front, [[W, 0], [W, D], [0, D], [0, 0]]), windows: [{ x: 1.3, y: 1.0, w: 0.8, h: 1.4, ...light }, { x: 4.7, y: 1.0, w: 0.8, h: 1.4, ...light }], doors: [{ x: 3, w: 1.1, h: 2.15, name: "Brick hut on the green" }], ops: [noRoofKit, ...k.ops, box(3, 0, W, 0.35, 0.08, "stone"), ...hipped(0, W, 0, D, 2.9, 2.1, "brown", "trimWhite", 0.5), unit(3, 5.0, 3.05, 0.3, 0.4, 0.3, "trimWhite")], signs: [plate(3, 2.45, ["DO NOT ASK"], 1.4, 0.3)], ...walls(k), note: "What it is for is not on any map; the plate is ours" };
})();
export const REC_EDGE: readonly Strip[] = [
  { id: "ChildrensWay", name: "Childrens Way by the Recreation Center", frame: lane(96.8, -508.9, -980), lots: [shed("way/724135905", "Track Storage", [-114.7, -101.9], 16.8, 9.1, 3.9, 2.8, 0, "HURDLES, GET OVER THEM"), shed("way/724135899", "Canoe Storage", [-6.6, 5.9], 6.6, 7.2, 3.6, 2.9, 3, "CANOE? YES YOU CAN"), outdoor(), tent], replaces: [] },
  { id: "NatchezSheds", name: "Natchez Trace sheds", frame: lane(329, -690, -470), lots: [gardenShed("way/773568515", "Shed under the trees, north", [-27.8, -24.3], "wood", "dark", "RAKES"), gardenShed("way/773568514", "Shed under the trees, south", [-32, -28.4], "slate", "steel")], replaces: [] },
  { id: "MedicalCenterDrive", name: "Medical Center Drive", frame: lane(7.3, 80, -1008), lots: [dayani()], replaces: [] },
  { id: "PeabodyGreen", name: "Peabody green", frame: lane(6.2, 270, -916), lots: [hut], replaces: [] },
];
