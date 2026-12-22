// Local IndexedDB cache for procedurally built building chunk geometry, keyed by a content hash so stale data invalidates automatically.
import type { BuildingEntrance } from "./buildingEntrances";
import type { MeshData } from "./buildingGeometry";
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
  lamps?: PackedMesh;
  glass?: PackedMesh;
  roofAccent: PackedMesh | null;
  signs: PlacedSign[];
  casters: { positions: Float32Array; normals: Float32Array; colors: Float32Array; indices: Uint32Array } | null;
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

// Only chunks with glass need rebuilding for the new clear-pane and rail UVs.
function storedVersion(version: string, chunk: CachedBuildingChunk): string {
  return chunk.glass ? `${version}-glass2` : version;
}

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

/** In-browser persistent chunk cache backed by IndexedDB. Gracefully no-ops when unavailable. */
export class BuildingChunkCache {
  private opened: Promise<IDBDatabase | null> | undefined;
  private readonly recent = new Map<string, CachedBuildingChunk>();

  constructor(private version: string, private limit: number) {}

  /** Opened on first use: a busy main thread that opens it first would hold up the workers that need it. */
  private db(): Promise<IDBDatabase | null> { return (this.opened ??= openDb()); }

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
    return new Promise(resolve => {
      try {
        const req = db.transaction(STORE).objectStore(STORE).get(key);
        req.onsuccess = () => {
          const entry: StoredEntry | undefined = req.result;
          resolve(entry && entry.version === storedVersion(this.version, entry.chunk) ? entry.chunk : undefined);
        };
        req.onerror = () => resolve(undefined);
      } catch { resolve(undefined); }
    });
  }

  async put(key: string, chunk: CachedBuildingChunk): Promise<void> {
    this.remember(key, chunk);
    await this.persist(key, chunk);
  }

  /** Queue the write and clone its data before the worker transfers the mesh buffers. */
  async persist(key: string, chunk: CachedBuildingChunk): Promise<void> {
    const db = await this.db();
    if (!db) return;
    try {
      const tx = db.transaction(STORE, "readwrite");
      tx.onerror = event => event.preventDefault(); // Disk quota and other cache errors are recoverable.
      tx.objectStore(STORE).put({ key, version: storedVersion(this.version, chunk), chunk } satisfies StoredEntry);
    } catch { /* Cache writes are optional. */ }
  }
}
