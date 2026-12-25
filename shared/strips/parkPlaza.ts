import { box, cornice, type Lot, type Op, type Win } from "../broadway/kit";
import { dark, decks, floors, letters, steps, unit } from "./kitParts";
import type { Strip } from "./index";

// Park Plaza, the office row on the north side of Centennial Park: two long white blocks with dark glass between angled piers, a low hall with a
// roof of solar panels, and the garage behind. Outlines are the map's, looks and heights Google Earth's October 2025 scan. x runs south west to
// north east, as you see them from the park.

const BAY = 9.35;
/** One of the twin blocks. mid: where its entrance stands, back: things behind it as [x0, x1, from, to, top], stairs: a tower at its end. */
function plaza(id: string, name: string, u: readonly [number, number], front: number, mid: number, back: NonNullable<Lot["blocks"]>, solar: readonly number[], sign: string): Lot {
  const W = u[1] - u[0], left = steps(mid - 5.25 - BAY / 2, -BAY, 7), right = steps(mid + 5.25 + BAY / 2, BAY, 7), bays = [...left, ...right].filter((x) => x > BAY / 2 - 0.6 && x < W - BAY / 2 + 0.6), piers = [...new Set(bays.flatMap((x) => [x - BAY / 2, x + BAY / 2]).map((x) => +Math.min(W - 0.45, Math.max(0.45, x)).toFixed(1)))];
  return {
    id, name, side: "N", u, front, depth: 29.8, height: 16.6, wall: "white", blocks: back,
    windows: [...floors(bays, [0.9, 4.5, 8.1], BAY - 1.2, 3.4, { cols: 5 }), ...floors(bays, [12.6], BAY - 1.1, 2.1, { cols: 6 }), ...floors([mid], [5.4, 8.6], 8.6, 2.9, { cols: 5 }), { x: mid, y: 12.6, w: 8.6, h: 2.1, cols: 6, ...dark }, ...[-3.2, 3.2].map((d): Win => ({ x: mid + d, y: 0.5, w: 2.6, h: 3.2, cols: 2, ...dark }))],
    doors: [{ x: mid, w: 2.4, h: 2.6, name }],
    ops: [box(W / 2, 14.9, W, 1.75, 0.95, "trimWhite"), box(W / 2, 11.9, W, 0.55, 0.95, "trimWhite"), ...piers.flatMap((x): Op[] => [box(x, 0, 0.8, 12, 0.8, "trimWhite"), box(x, 12.4, 0.6, 2.6, 0.9, "trimWhite"), { k: "poly", pts: [[x - 1.5, 11.9], [x - 0.35, 10.4], [x + 0.35, 10.4], [x + 1.5, 11.9]], out: 0.78, thick: 0.6, tone: "trimWhite" }]), box(W / 2, 0, W, 0.7, 0.5, "trimWhite"),
      ...[mid - 5.0, mid + 5.0].map((x) => box(x, 0, 0.7, 15, 1.2, "trimWhite")),
      // the canopy out to the drive
      unit(mid, 3.9, -7.6, 8.7, 0.95, 14.6, "trimWhite"), ...[-3.6, 3.6].flatMap((d) => [-2.5, -13.6].map((b) => unit(mid + d, 0, b, 0.55, 3.9, 0.55, "trimWhite"))),
      // on the roof: a white storey set back behind a brown louver band, and panels for the sun
      ...([[2.5, mid - 7], [mid + 7, W - 6]] as const).flatMap(([a, b]): Op[] => [unit((a + b) / 2, 16.6, 16, b - a, 3.0, 19, "trimWhite"), unit((a + b) / 2, 16.9, 6.4, b - a - 1, 1.5, 0.14, "brown")]), ...solar.flatMap((x) => [0, 1, 2].map((i) => unit(x, 19.7 + 0.05, 10 + i * 5, 11, 0.22, 3.4, "navy"))), unit(mid + 12, 19.6, 18, 5, 1.8, 4), unit(mid - 14, 19.6, 20, 6, 2.0, 5, "trimWhite")],
    signs: [letters(mid, 4.0, 7.2, 0.75, sign, "#3a4650", 15.05, 0.6, "#dff1ff")],
    flank: { at: "right", windows: floors([5, 12, 19, 26], [1.2, 4.8, 8.4, 12.6], 4.4, 1.9, { cols: 4 }), ops: [box(14.9, 14.9, 29.8, 1.75, 0.4, "trimWhite")] },
    extra: { windows: [...bays.flatMap((x) => [1.2, 4.8, 8.4, 12.6].map((y) => ({ face: "N" as const, u: u[0] + x, at: -(front + 29.8), x: 0, y, w: 7.2, h: 1.9, cols: 6, ...dark }))).filter((w) => !back.some((b) => w.u - u[0] > b.x[0] - 4 && w.u - u[0] < b.x[1] + 4)), ...[-5, -12, -19, -26].flatMap((d) => [1.2, 4.8, 8.4, 12.6].map((y) => ({ face: "W" as const, u: u[0], at: -front + d, x: 0, y, w: 4.4, h: 1.9, cols: 4, ...dark })))] },
  };
}
const one = plaza("way/340808722", "Park Plaza, west block", [-49.7, 92], 19.6, 70.7, [{ x: [85.5, 109.5], back: [29.8, 42.3], top: 9, wall: "white" }, { x: [141.7, 149.1], back: [7.4, 18.3], top: 18.2, wall: "stone" }, { x: [28.4, 38.8], back: [29.8, 39], top: 6, wall: "stone" }], [14, 27, 40], "PARK PLAZA");
const two = plaza("way/770808683", "Park Plaza, east block", [170.5, 319.7], 20, 74.4, [{ x: [65.7, 83.2], back: [29.8, 43.5], top: 9, wall: "white" }, { x: [149.2, 153.6], back: [6, 12], top: 18.2, wall: "stone" }, { x: [24, 31], back: [29.8, 36.6], top: 6, wall: "stone" }], [], "PARK PLAZA");

// The low hall on the corner: beige walls, six windows behind level blinds of steel, and at both ends a glass room under a deep white roof.
const slats = (x: number, w: number, ys: readonly number[], out: number): Op[] => ys.map((y) => box(x, y, w, 0.16, out, "trimWhite"));
const HB = [12.2, 19.2, 26.2, 33.2, 40.2, 47.2];
const hall: Lot = {
  id: "way/340808725", name: "Park Plaza conference hall", side: "N", u: [-224.3, -159.9], front: 9.7, depth: 72.6, height: 6.9, wall: "cream",
  windows: [...floors(HB, [0.6], 4.4, 4.6, { cols: 4 }), { x: 4.3, y: 0.5, w: 6.2, h: 5.4, cols: 4, ...dark }, { x: 58.4, y: 0.5, w: 9.4, h: 5.6, cols: 6, ...dark }], doors: [{ x: 51.6, w: 2.0, h: 2.5, name: "Park Plaza conference hall" }],
  ops: [...HB.flatMap((x) => slats(x, 4.5, [1.5, 2.5, 3.5, 4.5], 0.4)), ...slats(4.3, 6.3, [1.9, 3.3, 4.7], 0.16), ...slats(58.4, 9.5, [1.9, 3.3, 4.7], 0.16), unit(8.2, 6.6, 5.5, 18.4, 1.5, 15, "trimWhite"), unit(57.0, 6.6, 5.5, 15.8, 1.5, 15, "trimWhite"), box(51.6, 2.8, 2.8, 0.16, 1.2, "steel"), box(50.8, 0, 3.6, 6.8, 0.16, "steel"),
    ...[[12, 30, 12, 26], [24, 26, 14, 20], [35, 28, 16, 34], [49, 24, 6, 30], [28, 56, 26, 14], [10, 58, 8, 18]].flatMap(([x, b, w, d]) => steps(b! - d! / 2 + 1.5, 3, Math.floor(d! / 3)).map((q) => unit(x!, 7.0, q, w!, 0.26, 2.3, "navy"))),
    ...[21, 34].map((x): Op => ({ k: "gable", x, y: 6.9, w: 4.4, h: 2.2, depth: 4.4, tone: "teal", back: 46 })), unit(27, 6.9, 41, 3, 1.4, 2.4), unit(30.5, 6.9, 46.5, 2.4, 1.2, 2.2)],
  signs: [{ x: 29.7, y: 5.7, w: 8.5, h: 0.8, lines: ["MEETINGS THAT WERE EMAILS"], shape: "letters", bg: "transparent", ink: "#4a525a", out: 0.12, neon: 0.4 }],
  flank: { at: "right", windows: [{ x: 6.0, y: 0.5, w: 9.0, h: 5.6, cols: 6, ...dark }, ...floors(steps(20, 7, 7), [0.8], 3.6, 2.2, { cols: 3 })], ops: [...slats(6, 9, [1.9, 3.3, 4.7], 0.16), box(36.3, 6.4, 72.6, 0.5, 0.16, "trimWhite")] },
  extra: { windows: [-16, -24, -32, -40, -48, -56, -64, -72].map((w) => ({ face: "W" as const, u: -224.3, at: w, x: 0, y: 0.8, w: 3.6, h: 2.2, cols: 3, ...dark })) },
};
const garage: Lot = {
  id: "way/771292911", name: "Park Plaza garage", side: "N", u: [44.1, 138.2], front: 130.2, depth: 37.5, height: 12.6, wall: "concrete",
  windows: [{ x: 88.4, y: 3.6, w: 5.6, h: 8.2, cols: 4, ...dark }], doors: [{ x: 88.4, w: 1.8, h: 2.4, name: "Park Plaza garage" }],
  ops: [...decks(0.4, 83, [1.6, 4.9, 8.2, 11.0], 9.2), cornice(12.3, "concrete", 0.4, 0.2), box(88.4, 12.4, 9.6, 2.4, 0.5, "concrete"), ...steps(8, 13, 6).map((x) => unit(x, 12.6, 18, 0.16, 5, 0.16, "steel")),
    // the lift tower in the parking lot, and the covered bridge from it over the railway
    unit(83.6, 0, -52, 6.2, 13.2, 7.4, "trimWhite"), unit(90.4, 0, -52, 5.6, 14.2, 7.6, "trimWhite"), ...[88.6, 90.4, 92.2].map((x) => unit(x, 0.8, -55.85, 1.2, 12.2, 0.12, "slate")), unit(82.6, 8.6, -55.75, 1.0, 1.8, 0.12, "ink"), unit(86.8, 8.4, -24, 3.6, 0.35, 49, "concrete"), unit(86.8, 11.4, -24, 4.0, 0.3, 49, "steel"), ...[-1.7, 1.7].map((d) => unit(86.8 + d, 8.7, -24, 0.12, 1.1, 49, "steel")), ...steps(-46, 6, 8).flatMap((b) => [-1.7, 1.7].map((d) => unit(86.8 + d, 8.7, b, 0.16, 2.8, 0.16, "steel"))), ...[-34, -14].map((b) => unit(86.8, 0, b, 1.0, 8.4, 1.0, "concrete"))],
  signs: [{ x: 41, y: 9.75, w: 9, h: 0.95, lines: ["PARKING FOR PEOPLE WITH BADGES"], bg: "#2b4a5c", ink: "#ffffff", out: 0.36, neon: 0.3 }],
  flank: { at: "right", windows: [], ops: decks(0.5, 37, [1.6, 4.9, 8.2, 11.0], 9.2) },
};
export const PARK_PLAZA: Strip = {
  id: "ParkPlaza", name: "Park Plaza", frame: { grid: 46, x: -1141.05, z: 412.81, curb: () => 4, paved: false }, lots: [hall, one, two, garage], replaces: ["way/579308614", "way/770808695", "way/771292910"],
  cars: [...[-146, -134.5, -128.8, -117, -111, -99.5, -93.5, -82, -76, -64].map((u, i) => ({ from: [u, -30] as const, to: [u, -76] as const, every: 2.75, turn: 0, skip: [3 + (i % 4), 9 + (i % 3), 14] })), ...[108, 120, 126, 138, 144, 156].map((u, i) => ({ from: [u, -30] as const, to: [u, -60] as const, every: 2.75, turn: 0, skip: [2 + (i % 3), 8] }))],
};
