// Robert's Western World at 416B Broadway as a floor plan: a boot store that turned into a bar and kept the boots. What is known and what is
// guessed is in docs/honky-tonk-insides.md. Outside: shared/broadway/north.ts.
import type { BarPlan } from "./barPlan";

const W = 6.5, D = 35.8, F2 = 4.9;
export const ROBERTS_LOT = "way/464661782";
/** The hole in the upper floor over the dance floor. */
export const ROBERTS_WELL = { x: [0.25, 3.5], b: [19.5, 25.6] } as const;

export const ROBERTS: BarPlan = {
  lot: ROBERTS_LOT, corner: { u: -76, w: -16.1 }, width: W, depth: D, floors: [1, 2], level: { 1: 0, 2: F2, 3: 99 }, ceiling: { 1: 4.62, 2: 9.5, 3: 99 },
  exits: [{ id: "front", floor: 1, name: "Out to Broadway", x: 5.55, b: 0.3, face: "back", width: 1.2, height: 2.35 }],
  walls: [
    { floor: 1, dir: "x", at: 0.15, from: 0, to: W, t: 0.3, low: "none", high: "planks", openings: [{ kind: "window", from: 0.425, to: 2.275, sill: 0.62, head: 2.34 }, { kind: "window", from: 2.6, to: 4.6, sill: 0.62, head: 2.34 }, { kind: "exit", from: 4.95, to: 6.15, head: 2.35 }] },
    { floor: 1, dir: "b", at: 0.125, from: 0, to: D, t: 0.25, low: "none", high: "brick" }, { floor: 1, dir: "b", at: W - 0.125, from: 0, to: D, t: 0.25, low: "planks", high: "none" },
    { floor: 1, dir: "x", at: D - 0.15, from: 0, to: W, t: 0.3, low: "tile", high: "none" },
    { floor: 1, dir: "x", at: 30.2, from: 0.25, to: W - 0.25, t: 0.16, low: "photos", high: "tile", openings: [{ kind: "door", from: 0.75, to: 1.75, head: 2.15 }, { kind: "door", from: 3.0, to: 4.0, head: 2.15 }, { kind: "shut", from: 5.05, to: 6.0, head: 2.2 }] },
    { floor: 1, dir: "b", at: 2.45, from: 30.28, to: D - 0.3, t: 0.14, low: "tile", high: "tile" }, { floor: 1, dir: "b", at: 4.75, from: 30.28, to: D - 0.3, t: 0.14, low: "tile", high: "none" },
    // ---- upstairs
    { floor: 2, dir: "x", at: 0.15, from: 0, to: W, t: 0.3, low: "none", high: "planks", openings: [[1.42, 1.72], [3.25, 1.2], [5.12, 1.72]].map(([x, w]) => ({ kind: "window" as const, from: x! - w! / 2, to: x! + w! / 2, sill: 0.8, head: 2.5 })) },
    { floor: 2, dir: "b", at: 0.125, from: 0, to: D, t: 0.25, low: "none", high: "brick" }, { floor: 2, dir: "b", at: W - 0.125, from: 0, to: D, t: 0.25, low: "photos", high: "none" }, { floor: 2, dir: "x", at: D - 0.15, from: 0, to: W, t: 0.3, low: "planks", high: "none" },
  ],
  plates: [{ floor: 1, rect: { x: [0, W], b: [0, 30.2] }, finish: "boards" }, { floor: 1, rect: { x: [0, W], b: [30.2, D] }, finish: "checks" }, { floor: 2, rect: { x: [0, W], b: [0, D] }, finish: "boards" }],
  ceilings: [{ floor: 1, rect: { x: [0.25, W - 0.25], b: [0.3, D - 0.3] }, finish: "under" }, { floor: 2, rect: { x: [0.25, W - 0.25], b: [0.3, D - 0.3] }, finish: "tin" }],
  holes: [{ floor: 2, rect: ROBERTS_WELL }, { floor: 2, rect: { x: [4.85, 6.25], b: [24.8, 29.4] } }],
  rails: [{ floor: 2, path: [[0.25, 19.45], [3.55, 19.45], [3.55, 25.65], [0.25, 25.65]] }, { floor: 2, path: [[4.8, 29.4], [4.8, 24.75], [6.25, 24.75]] }],
  flights: [{ id: "balcony", floor: 1, x: [4.85, 6.25], foot: 21, head: 29.4, from: 0, to: F2, risers: 29, open: [0] }],
  rooms: [
    { floor: 1, name: "Front door", x: 5.55, b: 1.4 }, { floor: 1, name: "In front of the stage", x: 3.6, b: 5.2 }, { floor: 1, name: "Between the bar and the boots", x: 4.1, b: 11 }, { floor: 1, name: "The griddle end", x: 4.0, b: 17 }, { floor: 1, name: "Dance floor", x: 2.4, b: 22.5 },
    { floor: 1, name: "Rear hall", x: 3.4, b: 29.4 }, { floor: 1, name: "Lefts", x: 1.5, b: 31.2 }, { floor: 1, name: "Rights", x: 3.6, b: 31.2 },
    { floor: 2, name: "Window tables", x: 3.3, b: 3.6 }, { floor: 2, name: "Balcony bar", x: 4.0, b: 11 }, { floor: 2, name: "Balcony rail", x: 4.2, b: 22 }, { floor: 2, name: "Boot hospital", x: 3.2, b: 32 }, { floor: 2, name: "Top of the stair", x: 5.5, b: 30.2 },
  ],
};
