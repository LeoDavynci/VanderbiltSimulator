// Pure planning for chunk streaming. No Babylon, so it is unit tested. Distances are in chunks (Chebyshev), which
// matches the square 128 m grid: load within loadRadius, unload only beyond unloadRadius (the gap is the hysteresis).
export interface ChunkId { cx: number; cz: number }
export interface StreamOptions { loadRadius: number; unloadRadius: number; maxLoads: number; ahead?: ReadonlyMap<string, ChunkId> }
export interface StreamPlan { load: ChunkId[]; unload: ChunkId[] }

export const chunkKey = (cx: number, cz: number): string => `${cx},${cz}`;
export const parseChunkKey = (k: string): ChunkId => { const [a, b] = k.split(","); return { cx: Number(a), cz: Number(b) }; };

const cheb = (a: ChunkId, cx: number, cz: number): number => Math.max(Math.abs(a.cx - cx), Math.abs(a.cz - cz));

/**
 * What to load and unload for a player standing in chunk `center`.
 * `available` is the set of chunk keys that exist (null means any chunk can exist). At most `maxLoads` chunks are
 * returned, nearest first, so a big jump catches up over several frames instead of one long frame.
 */
export function planStreaming(center: ChunkId, loaded: ReadonlySet<string>, available: ReadonlySet<string> | null, o: StreamOptions): StreamPlan {
  const unload: ChunkId[] = [];
  for (const k of loaded) {
    const c = parseChunkKey(k);
    if (cheb(center, c.cx, c.cz) > o.unloadRadius && !o.ahead?.has(k)) unload.push(c);
  }
  const want: { id: ChunkId; d: number }[] = [];
  for (let dz = -o.loadRadius; dz <= o.loadRadius; dz++) {
    for (let dx = -o.loadRadius; dx <= o.loadRadius; dx++) {
      const cx = center.cx + dx, cz = center.cz + dz, k = chunkKey(cx, cz);
      if (loaded.has(k) || o.ahead?.has(k) || (available && !available.has(k))) continue;
      want.push({ id: { cx, cz }, d: dx * dx + dz * dz });
    }
  }
  want.sort((a, b) => a.d - b.d);
  const load: ChunkId[] = [];
  if (o.ahead) for (const [k, c] of o.ahead) {
    if (load.length >= o.maxLoads) break;
    if (!loaded.has(k) && (!available || available.has(k))) load.push(c);
  }
  for (const w of want) {
    if (load.length >= o.maxLoads) break;
    load.push(w.id);
  }
  return { load, unload };
}
