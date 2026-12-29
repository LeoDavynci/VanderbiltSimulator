// Local IndexedDB cache for procedurally built building chunk geometry, keyed by a content hash so stale data invalidates automatically.
import { CONFIG } from "../core/config";
import { withLimit } from "../core/watchdog";
import type { BuildingEntrance } from "./buildingEntrances";
import type { MeshData } from "./buildingGeometry";
import type { CutTile } from "./levelTiles";
import type { PlacedSign } from "./buildingSigns";
import type { FacadeKey } from "./facade";
import { packColors, packNormals } from "./packedVertices";

export interface PackedMesh {
  positions: Float32Array;
  normals: Int8Array;
  uvs: Float32Array;
  colors: Uint8Array | Float32Array;
  indices: Uint32Array;
}

export interface CachedBuildingChunk {
  walls: Array<{ id: string; key: FacadeKey; mesh: PackedMesh }>;
  roofs: PackedMesh;
  roofDetail: PackedMesh | null;
  solid?: PackedMesh; // collided with, never drawn
  tiles?: { near?: PackedMesh; far?: PackedMesh }[]; // planted sites, each tile in a close-up and a light version
  distant?: { roofs?: PackedMesh; roofDetail?: PackedMesh; solid?: PackedMesh }; // the same shapes with fewer corners, for chunks farther off
  cuts?: { roofs: CutTile[]; roofDetail: CutTile[] }; // phones draw these, and only collide with roofs
  lamps?: PackedMesh;
  glass?: PackedMesh;
  windows?: PackedMesh;
  roofAccent: PackedMesh | null;
  signs: PlacedSign[];
  casters: { positions: Float32Array; normals: Float32Array; colors: Float32Array; indices: Uint32Array } | null;
  fields?: CachedBuildingChunk["casters"]; // large painted grounds (turf, courts), drawn with the distant shells
  entrances: BuildingEntrance[];
}

/** 32-bit FNV-1a string hash for cache version keys. */
export function fnv1a(s: string, seed = 0x811c9dc5): number {
  let h = seed >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

export function packMesh(d: Pick<MeshData, "positions" | "normals" | "uvs" | "colors" | "indices">): PackedMesh {
  return {
    positions: new Float32Array(d.positions),
    normals: packNormals(d.normals),
    uvs: new Float32Array(d.uvs),
    colors: packColors(d.colors),
    indices: new Uint32Array(d.indices),
  };
}

const DB_NAME = "vandy-world-cache";
const STORE = "chunks";
const SCHEMA = 1;

interface StoredEntry { key: string; version: string; chunk: CachedBuildingChunk }

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === "undefined") return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, SCHEMA);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "key" });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

/**
 * In-browser persistent chunk cache backed by IndexedDB. Gracefully no-ops when unavailable. Phone browsers can leave a request
 * unanswered forever, so every wait has a limit, and a store that missed it once is not asked again.
 */
export class BuildingChunkCache {
  private opened: Promise<IDBDatabase | null> | undefined;
  private readonly recent = new Map<string, CachedBuildingChunk>();

  private writes: Promise<unknown> = Promise.resolve();
  /** The store went quiet, or was switched off from the start. */
  stuck: boolean;

  constructor(private version: string, private limit: number, enabled = true) { this.stuck = !enabled; }

  /** Opened on first use: a busy main thread that opens it first would hold up the workers that need it. */
  private async db(): Promise<IDBDatabase | null> {
    if (this.stuck) return null;
    const db = await this.limited(this.opened ??= openDb());
    return this.stuck ? null : db ?? null;
  }

  private limited<T>(work: Promise<T>): Promise<T | undefined> {
    return withLimit(work, CONFIG.streaming.cacheTimeoutMs, () => {
      if (!this.stuck) console.warn("The browser's chunk store does not answer, going on without it");
      this.stuck = true;
    });
  }

  /** Keep at most this many chunks, dropping the oldest now. */
  resize(limit: number): void {
    this.limit = limit;
    while (this.recent.size > limit) this.recent.delete(this.recent.keys().next().value!);
  }

  get(key: string): CachedBuildingChunk | undefined {
    const chunk = this.recent.get(key);
    if (chunk) this.remember(key, chunk);
    return chunk;
  }

  remember(key: string, chunk: CachedBuildingChunk): void {
    this.recent.delete(key);
    this.recent.set(key, chunk);
    if (this.recent.size > this.limit) this.recent.delete(this.recent.keys().next().value!);
  }

  async prepare(key: string): Promise<void> {
    if (this.recent.has(key)) return;
    const chunk = await this.read(key);
    if (chunk && !this.recent.has(key)) this.remember(key, chunk);
  }

  /** The stored chunk, if it was built from this same data. */
  async read(key: string): Promise<CachedBuildingChunk | undefined> {
    const db = await this.db();
    if (!db) return undefined;
    return this.limited(new Promise<CachedBuildingChunk | undefined>(resolve => {
      try {
        const tx = db.transaction(STORE), req = tx.objectStore(STORE).get(key);
        tx.onabort = () => resolve(undefined);
        req.onsuccess = () => {
          const entry: StoredEntry | undefined = req.result;
          resolve(entry?.version === this.version ? entry.chunk : undefined);
        };
        req.onerror = () => resolve(undefined);
      } catch { resolve(undefined); }
    }));
  }

  async put(key: string, chunk: CachedBuildingChunk): Promise<void> {
    this.remember(key, chunk);
    await this.persist(key, chunk);
  }

  /** Queue the write and clone its data before the worker transfers the mesh buffers. saved() waits for the write itself. */
  async persist(key: string, chunk: CachedBuildingChunk): Promise<void> {
    const db = await this.db();
    if (!db) return;
    try {
      const tx = db.transaction(STORE, "readwrite");
      tx.onerror = event => event.preventDefault(); // Disk quota and other cache errors are recoverable.
      const written = new Promise<void>((resolve) => { tx.oncomplete = tx.onabort = () => resolve(); });
      tx.objectStore(STORE).put({ key, version: this.version, chunk } satisfies StoredEntry);
      this.writes = Promise.all([this.writes, this.limited(written)]);
    } catch { /* Cache writes are optional. */ }
  }

  /** Resolves when every write so far is on disk or given up on. A worker stopped before that loses the chunk, and may leave the store locked. */
  async saved(): Promise<void> { await this.writes; }
}
