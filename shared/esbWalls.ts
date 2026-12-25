import type { Fence, Slab } from "./buildingSpecs";
import { quad, type WindowCuts } from "./garlandKit";
import { gridPoint } from "./grid";
import type { Plan } from "./wallBands";

// Shared pieces of the Science and Engineering Building. Positions are measured: Street View and Google Earth cameras of
// data/reference/esb-wondry, checked against the lidar and the map footprint. Heights are above the building base (4.1 m under the campus zero).
export const ESB_STONE = "libraryConcrete"; // the one warm precast of the podium, fins, drum and top storey
export const ESB_PODIUM = 11.8; // stone course under the brick
export const ESB_FLOOR = 4.4;

const mm = (v: number): number => Math.round(v * 1000) / 1000;

/** Move parts laid out about (0, 0) to (u, w), turned clockwise by degrees, with the wall holes they need. */
export function turnedParts(u: number, w: number, turn: number, local: readonly Slab[], holes: Readonly<WindowCuts>, slabs: Slab[], cuts: WindowCuts): void {
  for (const hole of holes) cuts.push({ ...hole, u, w });
  for (const part of local) {
    const [dw, du] = gridPoint(turn, (part.u[0] + part.u[1]) / 2, (part.w[0] + part.w[1]) / 2);
    const hu = (part.u[1] - part.u[0]) / 2, hw = (part.w[1] - part.w[0]) / 2;
    slabs.push({ ...part, turn, u: [mm(u + du - hu), mm(u + du + hu)], w: [mm(w + dw - hw), mm(w + dw + hw)],
      tone: part.tone === "garlandBlack" ? "bakerMetal" : part.tone });
  }
}

/** The ground plan of a wall `thick` metres wide whose outer face runs along a path, lying on the right of it. */
export function strip(path: Plan, thick: number): Plan {
  const back = path.map(([u, w], i): [number, number] => {
    const [a, b] = path[Math.max(0, i - 1)]!, [c, d] = path[Math.min(path.length - 1, i + 1)]!, len = Math.hypot(c - a, d - b);
    return [u - (d - b) / len * thick, w + (c - a) / len * thick];
  });
  return [...path, ...back.reverse()];
}

/** Spandrel colours of the two storey windows, laid over the glass: dark, teal, dark. */
export const spandrels = (wall: Parameters<typeof quad>[0], along: [number, number], d: number, y: number): Slab[] =>
  ([["bakerGlass", 3.15, 0.55], ["medTeal", 3.8, 0.72], ["bakerGlass", 4.62, 0.5]] as const).map(([tone, up, h]) => quad(wall, along, d, y + up, h, tone));

/** Metal cable rail: posts and two bars, no close pickets. */
export const rail = (points: [number, number][], y: number | number[]): Fence => ({ points, y, height: 0.95, pitch: 1.6, tone: "bakerMetal" });
