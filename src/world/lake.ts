import { FAR_BANK, overRiver, riverSteps } from "../../shared/broadway/playArea";
import { toStreet } from "../../shared/broadway/frame";
import { toGrid } from "../../shared/grid";

// Pure: Lake Watauga. The baked ground runs over the lake as if it were lawn, so this levels a basin with banks into it and answers how far out in the water
// a point is. The ground in the lake lies just under the surface: whoever swims, floats or drives there is held up by it, the depth is drawn by lakeWater.ts.
import { immersion, waterY } from "../../shared/villagePool";
import { TERRAIN_SPACING as CELL } from "../../shared/world";
import { CONFIG } from "../core/config";
import { signedDistToFootprint } from "../props/treeClearance";
import { buildSegIndex, clearance, type PathLike, type Pt } from "../props/streetProps";
import type { TerrainHeights } from "./terrainMath";

const L = CONFIG.centennialPark.lake;
export interface WaterArea extends PathLike { id: string; holes?: readonly (readonly Pt[])[] }

/** Pure: meters from the shore, positive in the water. Islands are holes. */
export function shoreDistance({ points, holes = [] }: WaterArea, x: number, z: number): number {
  let d = -signedDistToFootprint(x, z, points);
  if (d > 0) for (const h of holes) d = Math.min(d, signedDistToFootprint(x, z, h));
  return d;
}

/** Shore distance at every terrain vertex round the lake. */
export interface LakeField { i0: number; j0: number; cols: number; rows: number; out: Float32Array }
let field: LakeField | null = null;
export const lakeField = (): LakeField | null => field;

/** Meters out from the shore at (x, z), 0 on land. Asked every frame, so it only reads the grid. */
export function lakeOut(x: number, z: number): number {
  if (!field) return 0;
  const { i0, j0, cols, rows, out } = field, u = x / CELL - i0, v = z / CELL - j0, i = Math.floor(u), j = Math.floor(v);
  if (i < 0 || j < 0 || i >= cols - 1 || j >= rows - 1) return 0;
  const a = j * cols + i, fu = u - i, fv = v - j;
  return Math.max(0, (out[a]! * (1 - fu) + out[a + 1]! * fu) * (1 - fv) + (out[a + cols]! * (1 - fu) + out[a + cols + 1]! * fu) * fv);
}

/** Levels the basin and slopes the banks. Walks along the shore keep their grade. Runs after the path grading and the terrain cuts. */
export function carveLake(heights: TerrainHeights, paths: readonly WaterArea[]): void {
  field = null;
  ponds = paths.filter(p => (p.kind === "water" || p.kind === "pool") && p.id !== L.id && p.points.length >= 3).map(area => {
    const xs = area.points.map(p => p[0]), zs = area.points.map(p => p[1]);
    return { area, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs),
      bed: (x: number, z: number) => Number.isFinite(heights.heightAt(x, z)) ? heights.meshHeightAt(x, z) : NaN };
  });
  const lake = paths.find((p) => p.id === L.id);
  if (!lake) return;
  const xs = lake.points.map((p) => p[0]), zs = lake.points.map((p) => p[1]), pad = L.bank.width + CELL;
  const x0 = Math.min(...xs) - pad, x1 = Math.max(...xs) + pad, z0 = Math.min(...zs) - pad, z1 = Math.max(...zs) + pad;
  const i0 = Math.floor(x0 / CELL), j0 = Math.floor(z0 / CELL), cols = Math.ceil(x1 / CELL) - i0 + 1, rows = Math.ceil(z1 / CELL) - j0 + 1;
  const out = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) out[j * cols + i] = shoreDistance(lake, (i0 + i) * CELL, (j0 + j) * CELL);
  field = { i0, j0, cols, rows, out };
  const walks = buildSegIndex(paths.filter((p) => !p.area && p.kind !== "lawn").map((p) => ({ points: p.points, half: p.width / 2 })));
  heights.adjust(x0, z0, x1, z1, (x, z, h) => {
    const d = out[(Math.round(z / CELL) - j0) * cols + Math.round(x / CELL) - i0]!;
    if (d <= -L.bank.width || clearance(walks, x, z) < L.bank.walkGap) return h;
    // Deepest just off the bank, so the waterline lands on the mapped shore, then up to where a swimmer floats.
    return d > 0 ? L.level - Math.min(L.bank.dip, d * L.bank.slope, Math.max(L.float, L.bank.dip * (2 - 2 * d / L.bank.width))) : Math.max(L.level + L.bank.lip, Math.min(h, L.level + L.bank.lip - d * L.bank.slope));
  });
}

let ponds: { area: WaterArea; x0: number; x1: number; z0: number; z1: number; bed: (x: number, z: number) => number; level?: number }[] = [];
/** Hyper uses a flat sheet instead of following the creek bed. */
export function setPondLevel(id: string, level: number): void {
  const pond = ponds.find(p => p.area.id === id);
  if (pond && Number.isFinite(level)) pond.level = level;
}

export type PoolDeck = { grid: number; u: readonly number[]; w: readonly number[]; level: number; radius?: number };
let decks: PoolDeck[] = [];
export function setPoolDecks(pools: PoolDeck[]): void { decks = pools; }

/** In Hyper mode the creek is a flat sheet above a sloping bed. Ease into it at the bank. */
export function pondFloor(x: number, z: number): number {
  for (const p of ponds) {
    if (p.level === undefined || x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue;
    const edge = shoreDistance(p.area, x, z);
    if (edge <= 0) continue;
    const bed = p.bed(x, z);
    if (Number.isFinite(bed)) return bed + Math.max(0, p.level - L.float - bed) * Math.min(1, edge / .78);
  }
  return -Infinity;
}

export interface SwimSurface { depth: number; level: number; shader: boolean }
export function swimSurface(x: number, feet: number, z: number): SwimSurface | null {
  if (feet < FAR_BANK.water + .12 && feet > FAR_BANK.water - L.reach && overRiver(x, z)) {
    const [u] = toStreet(x, z);
    return { depth: Math.min(1, Math.max(0, (u - riverSteps.end) / 2), (FAR_BANK.water + .15 - feet) / .18), level: FAR_BANK.water, shader: false };
  }
  const out = Math.abs(feet - L.level) < L.reach ? lakeOut(x, z) : 0;
  if (out > L.wade) return { depth: Math.min(1, (out - L.wade) / L.easeIn), level: L.level, shader: true };
  const village = immersion(x, feet, z);
  if (village) return { depth: village, level: waterY, shader: true };
  for (const p of ponds) {
    if (x < p.x0 || z < p.z0 || x > p.x1 || z > p.z1) continue;
    const bed = p.bed(x, z), level = p.level ?? bed + L.pondLift;
    if (!Number.isFinite(bed) || feet < bed - L.reach || feet > level + .12) continue;
    const edge = shoreDistance(p.area, x, z);
    if (edge > 0) return { depth: Math.min(1, edge / .78), level, shader: p.area.kind !== "pool" };
  }
  return deckSurface(x, feet, z);
}

function deckSurface(x: number, feet: number, z: number): SwimSurface | null {
  let best: SwimSurface | null = null;
  for (const p of decks) {
    if (Math.abs(feet - p.level) > .25) continue;
    const [u, w] = toGrid(p.grid, x, z);
    const edge = p.radius ? p.radius - Math.hypot(u - p.u[0]!, w - p.w[0]!) : Math.min(u - p.u[0]!, p.u[1]! - u, w - p.w[0]!, p.w[1]! - w);
    if (edge > 0 && edge / .78 > (best?.depth ?? 0)) best = { depth: Math.min(1, edge / .78), level: p.level, shader: false };
  }
  return best;
}

export function swimAt(x: number, feet: number, z: number): number {
  return swimSurface(x, feet, z)?.depth ?? 0;
}

/** How deep a car or bike has rolled in, 0 to 1. */
export function fordAt(x: number, feet: number, z: number): number {
  return Math.abs(feet - L.level) < L.reach ? Math.min(1, lakeOut(x, z) / L.ford.over) : 0;
}
