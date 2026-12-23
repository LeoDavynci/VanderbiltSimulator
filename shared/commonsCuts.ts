// Pure: terrain cuts under the fitted stairs, ramp and plaza of the lower quad (shared/commonsGrounds.ts), as CONFIG.terrain.cuts entries.
// Each cut is a box in its own grid whose ground slopes along u from y to y1. Heights here are world heights above the origin ground.
import { CURVED_STAIRS, HANK_GRID, HANK_PATIO, JUNCTION_RING, RAMP, TERRACE_RING, UPPER_WALK } from "./commonsGrounds";
import { CENTER_GRID, COMMONS_TERRACE, SOUTH_TERRACE } from "./commonsCenterFit";
import { toGrid } from "./grid";

export interface TerrainCut { grid: number; u: readonly [number, number]; w: readonly [number, number]; y: number; y1?: number; ease?: number; lowerOnly?: true; paved?: true; polygon?: readonly (readonly [number, number])[] }

/** Hank Ingram's base above the origin ground: the lowest terrain under its footprint. tests/unit/commons-grounds.test.ts checks it. */
export const HANK_BASE = 7.59;
/** The same for the Commons Center. */
export const CENTER_BASE = 3.39;
const UNDER = 0.16; // how far the ground stays below a finished surface

/** A strip from a (height ya) to b (height yb), half wide each side, in the grid that runs along it. */
function strip(a: readonly [number, number], b: readonly [number, number], half: number, ya: number, yb: number, ease: number): TerrainCut {
  const grid = Math.atan2(b[0] - a[0], b[1] - a[1]) * 180 / Math.PI;
  const [u0, w0] = toGrid(grid, ...a), [u1] = toGrid(grid, ...b);
  return { grid, u: [u0, u1], w: [w0 - half, w0 + half], y: HANK_BASE + ya, y1: HANK_BASE + yb, ease };
}

function area(ring: readonly (readonly [number, number])[], y: number, ease: number): TerrainCut {
  const polygon = ring.map(([x, z]) => toGrid(HANK_GRID, x, z)), us = polygon.map(([u]) => u), ws = polygon.map(([, w]) => w);
  return { grid: HANK_GRID, u: [Math.min(...us), Math.max(...us)], w: [Math.min(...ws), Math.max(...ws)], y: HANK_BASE + y, ease, polygon };
}

export function commonsCuts(): TerrainCut[] {
  const stairs = CURVED_STAIRS.map(({ x, z, bearing }) => {
    const s = Math.sin(bearing * Math.PI / 180), c = Math.cos(bearing * Math.PI / 180);
    return strip([x + s, z + c], [x + s * 6.4, z + c * 6.4], 1.4, UPPER_WALK - 0.45, 1.38, 1);
  });
  const legs = RAMP.slice(1).map((b, i) => { const a = RAMP[i]!; return strip([a[0], a[1]], [b[0], b[1]], 0.9, a[2] - 0.24, b[2] - 0.24, 0.7); });
  // Commons Center's south terrace, and the lower walk at the foot of its west steps.
  const terrace = COMMONS_TERRACE.map(([u, w]) => [u, w] as const), us = terrace.map(([u]) => u), ws = terrace.map(([, w]) => w);
  return [
    { grid: CENTER_GRID, u: [Math.min(...us), Math.max(...us)], w: [Math.min(...ws), Math.max(...ws)], y: CENTER_BASE + SOUTH_TERRACE - UNDER, ease: 1, polygon: terrace, lowerOnly: true },
    { grid: HANK_GRID, u: [-771.8, -747], w: [630.2, 638], y: HANK_BASE + HANK_PATIO - UNDER, ease: 0.8 },
    ...legs, ...stairs,
    { grid: HANK_GRID, u: [-745.2, -738.6], w: [628, 630.3], y: HANK_BASE + UPPER_WALK - 0.75, y1: HANK_BASE + 0.66, ease: 0.8 },
    { grid: HANK_GRID, u: [-745.2, -739.8], w: [573.5, 575.9], y: HANK_BASE + 2.1, y1: HANK_BASE + 0.66, ease: 0.8 },
    area(TERRACE_RING, UPPER_WALK - UNDER, 1), area(JUNCTION_RING, UPPER_WALK - UNDER, 1.2),
  ];
}
