// Pieces for the large plain buildings north and west of campus: arched and gabled halls, garage decks, balconies, ribbon windows.
import type { StreetFrame } from "../broadway/frame";
import { box, type Op, type Sign, type Tone, type Win } from "../broadway/kit";

/** A frame moved w meters to its right. A lot on side S must stand right of its frame's line and one on side N left of it. */
export const beside = (f: StreetFrame, w: number): StreetFrame => { const a = (f.grid * Math.PI) / 180; return { ...f, x: f.x + w * Math.cos(a), z: f.z - w * Math.sin(a) }; };

/** Something standing free of the wall, back meters behind it. */
export const unit = (x: number, y: number, back: number, w: number, h: number, d: number, tone: Tone = "roofTin"): Op => ({ k: "unit", x, y, back, w, h, d, tone });
/** The curve of a barrel vault from x0 to x1, h over its springing at y. */
const curve = (x0: number, x1: number, y: number, h: number): [number, number][] => Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [+(x0 + (x1 - x0) * t).toFixed(2), +(y + h * (1 - (2 * t - 1) ** 2)).toFixed(2)]; });
/** A vault running back from the face it is described on, with a wall under the curve at both ends. */
export const vault = (x0: number, x1: number, y: number, h: number, from: number, to: number, roof: Tone, end: Tone): Op[] => [
  { k: "poly", pts: curve(x0, x1, y, h), out: 0.25 - from, thick: to - from + 0.5, tone: roof }, ...[from - 0.3, to + 0.35].map((b, i): Op => ({ k: "poly", pts: curve(x0 + 0.7, x1 - 0.7, y - 0.3, h - 0.15), out: -b + (i ? 0.05 : 0), thick: 0.12, tone: end }))];
/** A pitched roof with its ridge running back from the face, and the wall under it at both ends. */
export const pitched = (x0: number, x1: number, y: number, h: number, from: number, to: number, roof: Tone, end: Tone, over = 0.4): Op[] => { const m = (x0 + x1) / 2, low = y - (h * over) / (m - x0); return [
  { k: "poly", pts: [[x0 - over, low], [x1 + over, low], [m, y + h]], out: over - from, thick: to - from + over * 2, tone: roof }, ...[from - over - 0.05, to + over + 0.1].map((b): Op => ({ k: "poly", pts: [[x0, y - 0.1], [x1, y - 0.1], [m, y + h - 0.35]], out: -b, thick: 0.08, tone: end }))]; };
export const letters = (x: number, y: number, w: number, h: number, line: string, ink: string, out = 0.14, neon = 0.7, tube = ink): Sign => ({ x, y, w, h, lines: [line], shape: "letters", bg: "transparent", ink, tube, out, neon });
export const dark: Partial<Win> = { panes: "pane", frame: "iron", trim: 0.08 };
/** Windows at the given places on every floor. */
export const floors = (xs: readonly number[], ys: readonly number[], w: number, h: number, more: Partial<Win> = {}): Win[] => ys.flatMap((y) => xs.map((x): Win => ({ x, y, w, h, cols: 1, ...dark, ...more })));
export const steps = (from: number, every: number, n: number): number[] => Array.from({ length: n }, (_, i) => +(from + i * every).toFixed(2));
/** Balconies one over another: a glazed door, a slab and a rail. */
export function balconies(x: number, ys: readonly number[], w: number, out: number, slab: Tone = "trimWhite", rail: Tone = "ink"): { windows: Win[]; ops: Op[] } {
  return { windows: ys.map((y): Win => ({ x, y: y + 0.05, w: w - 0.7, h: 2.2, cols: Math.max(2, Math.round(w / 1.1)), ...dark })),
    ops: ys.flatMap((y): Op[] => [box(x, y - 0.22, w, 0.2, out, slab), box(x, y + 0.9, w, 0.07, out, rail, -(out - 0.06)), box(x, y + 0.42, w, 0.05, out - 0.01, rail, -(out - 0.06)), ...[-w / 2 + 0.04, 0, w / 2 - 0.04].map((d) => box(x + d, y - 0.02, 0.06, 0.95, out, rail, -(out - 0.07)))]) };
}
/** Open parking decks: dark slots between concrete rails, piers in front. */
export const decks = (x0: number, x1: number, ys: readonly number[], every: number, tone: Tone = "concrete", gap = 1.35): Op[] => {
  const n = Math.max(1, Math.round((x1 - x0) / every)), m = (x0 + x1) / 2, w = x1 - x0;
  return [...ys.flatMap((y) => [box(m, y, w, gap, 0.05, "ink"), box(m, y - 0.95, w, 0.95, 0.16, tone)]), ...Array.from({ length: n + 1 }, (_, i) => box(x0 + (i * w) / n, 0, 0.7, ys.at(-1)! + gap + 0.5, 0.34, tone))];
};
/** Benches in rows, each a step up, for watching games. */
export const stand = (x: number, back: number, w: number, d: number, rows: number, low: "left" | "right" | "front" | "back"): Op[] => Array.from({ length: rows }, (_, i): Op => { const q = (i + 0.5) / rows - 0.5, up = low === "left" || low === "front" ? i : rows - 1 - i; return low === "left" || low === "right" ? unit(x + q * w, 0, back, w / rows - 0.12, 0.45 + up * 0.42, d, "steel") : unit(x, 0, back + q * d, w, 0.45 + up * 0.42, d / rows - 0.12, "steel"); });
/** A curved wall, rail or canopy: a ring of radius r round a point, from angle a to b in radians (0 along the front, growing toward the back), thick meters
 * outward, its top at y and deep meters tall. */
export const arc = (x: number, back: number, r: number, thick: number, a: number, b: number, y: number, deep: number, tone: Tone, n = 16): Op[] => Array.from({ length: n }, (_, i): Op => {
  const at = (q: number, d: number): [number, number] => [+(x + (r + d) * Math.cos(q)).toFixed(3), +(-(back + (r + d) * Math.sin(q))).toFixed(3)], p = a + ((b - a) * i) / n, q = a + ((b - a) * (i + 1)) / n;
  return { k: "ramp", pts: [at(p, 0), at(p, thick), at(q, thick), at(q, 0)], tops: [y, y, y, y], deep, tone };
});

/** A small planted tree: a trunk and a round crown, `s` is its height in meters. y is the ground it stands on. */
export const tree = (x: number, back: number, y = 0, s = 5): Op[] => [{ k: "tank", x, y: y - 0.3, back, r: 0.035 * s, h: 0.4 * s + 0.3, tone: "brown" }, { k: "tank", x, y: y + 0.34 * s, back, r: 0.2 * s, h: 0.24 * s, tone: "moss", top: 0.27 * s }, { k: "tank", x, y: y + 0.58 * s, back, r: 0.27 * s, h: 0.2 * s, tone: "moss", top: 0.2 * s, dome: 0.2 * s }];
