// Roofs and small pieces for the plain buildings round campus: hips with a ridge or a flat top, arched windows, round posts.
import type { Lot, Op, P2, Tone, Win } from "../broadway/kit";
import type { StreetFrame } from "../broadway/frame";
import { unit } from "./belcourtEast";
import type { Wallside } from "./commonsEdge";

/** A roof with four slopes. run: how far in each slope reaches, half the short side when left out, which gives a ridge. */
export function hipped(x0: number, x1: number, b0: number, b1: number, y: number, h: number, tone: Tone, eave: Tone = "trimWhite", over = 0.5, run?: number): Op[] {
  const w = x1 - x0 + over * 2, d = b1 - b0 + over * 2, r = run ?? Math.min(w, d) / 2;
  return [unit((x0 + x1) / 2, y - 0.1, (b0 + b1) / 2, w, 0.22, d, eave), { k: "gable", x: (x0 + x1) / 2, y: y + 0.12, back: b0 - over + 0.2, w, h, depth: d, tone, flat: [Math.max(0, w - r * 2), Math.max(0, d - r * 2)] }];
}
/** Pale strips along the four hips of a pyramid roof. The same box as the roof itself, y at its eave. */
export const hipLines = (x0: number, x1: number, b0: number, b1: number, y: number, h: number, tone: Tone = "stone"): Op[] => { const X = (x0 + x1) / 2, B = (b0 + b1) / 2; return ([[x0, b0], [x1, b0], [x1, b1], [x0, b1]] as const).map(([x, b]): Op => { const l = Math.hypot(X - x, B - b), p = (0.12 * (B - b)) / l, q = (-0.12 * (X - x)) / l; return { k: "ramp", pts: [[x + p, -(b + q)], [X + p, -(B + q)], [X - p, -(B - q)], [x - p, -(b - q)]], tops: [y + 0.12, y + h + 0.12, y + h + 0.12, y + 0.12], deep: 0.2, tone }; }); };
export const arched: Partial<Win> = { round: true, arch: 0.55, panes: "pane", frame: "limestone", trim: 0.12, cols: 1 };
export const post = (x: number, back: number, y: number, h: number, r = 0.15, tone: Tone = "trimWhite"): Op => ({ k: "tank", x, y, back, r, h, tone });
/** A slope along a side wall that leans on a higher wall: a at the eave, b where it meets that wall. */
export const lean = (a: number, b: number, y: number, h: number, from: number, to: number, tone: Tone): Op => ({ k: "poly", pts: [[a, y], [b, y + h], [b, y]], out: -from, thick: to - from, tone });
/** A frame on a street's heading. Nothing on it is paved by the kit: walks and lawns are the map's. */
export const lane = (grid: number, x: number, z: number, curb = 3.4): StreetFrame => ({ grid, x, z, curb: () => curb, paved: false });
export const plate = (x: number, y: number, lines: readonly string[], w = 1.8, h = 0.5, bg = "#22282c", ink = "#f3ead6"): Lot["signs"][number] => ({ x, y, w, h, lines, bg, ink, out: 0.16, neon: 0.3 });
/** Open parking decks on any wall: dark slots over concrete rails, piers in front of them. */
export function slots(w: Wallside, a: number, b: number, ys: readonly number[], every: number, tone: Tone = "stone", gap = 1.3): void {
  const n = Math.max(1, Math.round((b - a) / every)), m = (a + b) / 2;
  for (const y of ys) { w.op(m, y, b - a, gap, 0.04, "ink"); w.op(m, y - 1.05, b - a, 1.05, 0.18, tone); }
  for (let i = 0; i <= n; i++) w.op(a + (i * (b - a)) / n, 0, 0.6, ys.at(-1)! + gap + 0.4, 0.3, tone);
}
/** A sliding or roll-up door that stays shut. */
export function shutter(w: Wallside, p: number, wide: number, high: number, tone: Tone, y = 0): void { w.op(p, y, wide, high, 0.08, tone); for (let q = 0.45; q < high - 0.1; q += 0.45) w.op(p, y + q, wide - 0.1, 0.04, 0.11, "steel"); }
export type { P2 };
