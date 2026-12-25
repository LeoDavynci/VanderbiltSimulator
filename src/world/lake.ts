// Pure: Lake Watauga. The baked ground runs over the lake as if it were lawn, so this levels a basin with banks into it and answers how far out in the water
// a point is. The ground in the lake lies just under the surface: whoever swims, floats or drives there is held up by it, the depth is drawn by lakeWater.ts.
import { immersion } from "../../shared/villagePool";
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

/** 0 on the bank, 1 afloat: the Village pool or the lake. feet is the height of the feet. */
export function swimAt(x: number, feet: number, z: number): number {
  const out = Math.abs(feet - L.level) < L.reach ? lakeOut(x, z) : 0;
  return out > 0 ? Math.max(0, Math.min(1, (out - L.wade) / L.easeIn)) : immersion(x, feet, z);
}

/** How deep a car or bike has rolled in, 0 to 1. */
export function fordAt(x: number, feet: number, z: number): number {
  return Math.abs(feet - L.level) < L.reach ? Math.min(1, lakeOut(x, z) / L.ford.over) : 0;
}
