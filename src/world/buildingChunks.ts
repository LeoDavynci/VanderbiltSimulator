import { centroid } from "../../shared/centroid";
import { chunkOf } from "../../shared/coords";
import { chunkKey } from "./chunkStreamer";

export { centroid };

export interface Footprinted { footprint: [number, number][] }

/** Groups buildings by the chunk holding their footprint centroid. Key is "cx,cz" (chunkKey). Empty chunks have no entry. */
export function groupByChunk<T extends Footprinted>(buildings: readonly T[]): Map<string, T[]> {
  const out = new Map<string, T[]>();
  for (const b of buildings) {
    const { cx, cz } = chunkOf(centroid(b.footprint));
    const k = chunkKey(cx, cz);
    const list = out.get(k);
    if (list) list.push(b); else out.set(k, [b]);
  }
  return out;
}

export function footprintNear(footprint: readonly [number, number][], x: number, z: number, radius: number): boolean {
  let inside = false;
  for (let i = 0, j = footprint.length - 1; i < footprint.length; j = i++) {
    const [ax, az] = footprint[j]!, [bx, bz] = footprint[i]!;
    if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
    const dx = bx - ax, dz = bz - az, length = dx * dx + dz * dz;
    const t = length ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / length)) : 0;
    if (Math.hypot(x - ax - t * dx, z - az - t * dz) <= radius) return true;
  }
  return inside;
}
