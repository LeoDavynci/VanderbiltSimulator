// Tootsies Orchid Lounge at 422 Broadway as a floor plan. What is known and what is guessed is in docs/honky-tonk-insides.md. Outside:
// shared/broadway/north.ts. The street end has two floors under the roof deck, the rear three.
import type { BarOpening, BarPlan } from "./barPlan";

// Estimate from the 2026 Metro aerial, measured back from Broadway.
export const TOOTSIES_SPLIT = 12.5;
const W = 8.3, D = 40, SPLIT = TOOTSIES_SPLIT, F2 = 4.4, F3 = 9.2;
/** The door to the roof deck: an exit as soon as the outside has one of this name, a door that stays shut until then. */
export const TOOTSIES_DECK_DOOR = "Tootsies roof deck";
export const TOOTSIES_LOT = "way/464661786";
const windows: BarOpening[] = [1.3, 3.2, 5.1, 7.0].map((x) => ({ kind: "window", from: x - 0.5, to: x + 0.5, sill: 0.35, head: 2.8 }));

export const tootsiesPlan = (deck: boolean): BarPlan => ({
  lot: TOOTSIES_LOT, corner: { u: -98.3, w: -16.1 }, width: W, depth: D, floors: [1, 2, 3],
  level: { 1: 0, 2: F2, 3: F3 }, ceiling: { 1: 4.12, 2: 8.92, 3: 13.2 },
  exits: [
    { id: "front", floor: 1, name: "Out to Broadway", x: 3.75, b: 0.3, face: "back", width: 1.3, height: 2.45 },
    { id: "stairs", floor: 1, name: "Stair door to Broadway", x: 7.2, b: 0.3, face: "back", width: 1.1, height: 2.4 },
    ...(deck ? [{ id: "deck", floor: 3 as const, name: "Roof deck", x: 4.15, b: SPLIT + 0.3, face: "back" as const, width: 1.5, height: 2.3 }] : []),
  ],
  walls: [
    // ---- street floor
    { floor: 1, dir: "x", at: 0.15, from: 0, to: W, t: 0.3, low: "none", high: "photos", openings: [{ kind: "exit", from: 3.1, to: 4.4, head: 2.45 }, { kind: "exit", from: 6.65, to: 7.75, head: 2.4 }] },
    { floor: 1, dir: "b", at: 0.125, from: 0, to: D, t: 0.25, low: "none", high: "photos" }, { floor: 1, dir: "b", at: W - 0.125, from: 0, to: D, t: 0.25, low: "photos2", high: "none" },
    { floor: 1, dir: "x", at: D - 0.15, from: 0, to: W, t: 0.3, low: "photos2", high: "none", openings: [{ kind: "shut", from: 1.6, to: 2.7, head: 2.2 }] },
    { floor: 1, dir: "b", at: 6.5, from: 0.3, to: 10.6, t: 0.16, low: "photos2", high: "panel", openings: [{ kind: "arch", from: 0.7, to: 2.1, head: 2.45 }] },
    { floor: 1, dir: "x", at: 10.6, from: 6.42, to: W - 0.25, t: 0.16, low: "none", high: "photos" },
    { floor: 1, dir: "x", at: SPLIT, from: 0.25, to: W - 0.25, t: 0.34, low: "brick", high: "brick", openings: [{ kind: "arch", from: 3.5, to: 6.3, head: 2.9 }] },
    { floor: 1, dir: "x", at: 34.4, from: 4.52, to: W - 0.25, t: 0.16, low: "photos", high: "tile" },
    { floor: 1, dir: "b", at: 4.6, from: 34.32, to: D - 0.3, t: 0.16, low: "panel", high: "tile", openings: [{ kind: "door", from: 34.9, to: 35.95, head: 2.15 }, { kind: "door", from: 37.75, to: 38.8, head: 2.15 }] },
    { floor: 1, dir: "x", at: 37.1, from: 4.68, to: W - 0.25, t: 0.14, low: "tile", high: "tile" },
    // ---- upstairs
    { floor: 2, dir: "x", at: 0.15, from: 0, to: W, t: 0.3, low: "none", high: "orchid", openings: windows },
    { floor: 2, dir: "b", at: 0.125, from: 0, to: D, t: 0.25, low: "none", high: "photos2" }, { floor: 2, dir: "b", at: W - 0.125, from: 0, to: D, t: 0.25, low: "photos", high: "none" },
    { floor: 2, dir: "x", at: D - 0.15, from: 0, to: W, t: 0.3, low: "photos", high: "none" },
    { floor: 2, dir: "x", at: SPLIT, from: 0.25, to: W - 0.25, t: 0.34, low: "brick", high: "brick", openings: [{ kind: "arch", from: 2.2, to: 5.4, head: 2.9 }] },
    { floor: 2, dir: "x", at: 35.2, from: 0.25, to: W - 0.25, t: 0.16, low: "photos2", high: "panel", openings: [{ kind: "door", from: 1.2, to: 2.25, head: 2.15 }, { kind: "door", from: 5.6, to: 6.65, head: 2.15 }] },
    { floor: 2, dir: "b", at: 3.7, from: 35.28, to: D - 0.3, t: 0.14, low: "tile", high: "orchid" },
    // ---- under the roof, behind the deck
    { floor: 3, dir: "x", at: SPLIT + 0.15, from: 0, to: W, t: 0.3, low: "none", high: "orchid", openings: [{ kind: deck ? "exit" : "shut", from: 3.4, to: 4.9, head: 2.3 }] },
    { floor: 3, dir: "b", at: 0.125, from: SPLIT, to: D, t: 0.25, low: "none", high: "photos" }, { floor: 3, dir: "b", at: W - 0.125, from: SPLIT, to: D, t: 0.25, low: "photos2", high: "none" },
    { floor: 3, dir: "x", at: D - 0.15, from: 0, to: W, t: 0.3, low: "orchid", high: "none" },
  ],
  plates: [
    { floor: 1, rect: { x: [0, W], b: [0, 34.4] }, finish: "boards" }, { floor: 1, rect: { x: [0, 4.6], b: [34.4, D] }, finish: "boards" }, { floor: 1, rect: { x: [4.6, W], b: [34.4, D] }, finish: "checks" },
    { floor: 2, rect: { x: [0, W], b: [0, 35.2] }, finish: "boards" }, { floor: 2, rect: { x: [0, 3.7], b: [35.2, D] }, finish: "checks" }, { floor: 2, rect: { x: [3.7, W], b: [35.2, D] }, finish: "carpet" },
    { floor: 3, rect: { x: [0, W], b: [SPLIT, D] }, finish: "boards" },
  ],
  ceilings: [
    { floor: 1, rect: { x: [0.25, W - 0.25], b: [0.3, D - 0.3] }, finish: "scribbles" }, { floor: 2, rect: { x: [0.25, W - 0.25], b: [0.3, D - 0.3] }, finish: "scribbles" }, { floor: 3, rect: { x: [0.25, W - 0.25], b: [SPLIT + 0.3, D - 0.3] }, finish: "dark" },
  ],
  holes: [{ floor: 2, rect: { x: [6.6, 8.05], b: [5.7, 10.2] } }, { floor: 3, rect: { x: [6.6, 8.05], b: [25.5, 30.4] } }],
  rails: [{ floor: 2, path: [[6.55, 10.2], [6.55, 5.65], [8.05, 5.65]] }, { floor: 3, path: [[6.55, 30.4], [6.55, 25.45], [8.05, 25.45]] }],
  flights: [
    { id: "front", floor: 1, x: [6.6, 8.05], foot: 2.6, head: 10.2, from: 0, to: F2, risers: 26, open: [] },
    { id: "back", floor: 2, x: [6.6, 8.05], foot: 22.0, head: 30.4, from: F2, to: F3, risers: 28, open: [0] },
  ],
  rooms: [
    { floor: 1, name: "Front door", x: 3.75, b: 1.4 }, { floor: 1, name: "In front of the first stage", x: 1.8, b: 4.5 }, { floor: 1, name: "Along the bar", x: 4.0, b: 10 }, { floor: 1, name: "End of the bar", x: 5.2, b: 17.8 }, { floor: 1, name: "Stair hall", x: 7.3, b: 1.4 },
    { floor: 1, name: "Back room", x: 4.2, b: 25 }, { floor: 1, name: "Back room tables", x: 5.8, b: 31 }, { floor: 1, name: "Alley hall", x: 2.4, b: 38 }, { floor: 1, name: "Orchids", x: 6.6, b: 35.4 }, { floor: 1, name: "Onions", x: 6.6, b: 38.2 },
    { floor: 2, name: "Upstairs stage", x: 3.6, b: 4.6 }, { floor: 2, name: "Upstairs bar", x: 4.4, b: 10 }, { floor: 2, name: "Top of the stair", x: 7.3, b: 11 }, { floor: 2, name: "Wall of almost famous", x: 5.4, b: 21 }, { floor: 2, name: "Pool table", x: 5.4, b: 26.5 }, { floor: 2, name: "Restroom", x: 1.9, b: 36 }, { floor: 2, name: "Dressing room", x: 6.0, b: 37 },
    { floor: 3, name: "Deck door", x: 4.15, b: SPLIT + 1.6 }, { floor: 3, name: "Orchid Room bar", x: 4.2, b: 27 }, { floor: 3, name: "Orchid Room stage", x: 4.4, b: 34.6 }, { floor: 3, name: "Top landing", x: 7.3, b: 31.2 },
  ],
});
