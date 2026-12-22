import { afterEach, describe, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { BuildingChunkCache, fnv1a, packMesh } from "../../src/world/chunkCache";

describe("chunk cache helpers", () => {
  it("hashes version strings deterministically", () => {
    expect(fnv1a("abc")).toBe(fnv1a("abc"));
    expect(fnv1a("abc")).not.toBe(fnv1a("abd"));
  });

  it("packs MeshData arrays into compact typed arrays", () => {
    const p = packMesh({ positions: [1, 2, 3], normals: [0, 1, 0], uvs: [0, 1], colors: [1, 1, 1, 1], indices: [0] });
    expect(p.positions).toBeInstanceOf(Float32Array);
    expect(p.indices).toBeInstanceOf(Uint32Array);
    expect(Array.from(p.positions)).toEqual([1, 2, 3]);
    expect(Array.from(p.indices)).toEqual([0]);
  });

  it("keeps only recent chunks when IndexedDB is absent", async () => {
    const cache = new BuildingChunkCache("v1", 1);
    await cache.prepare("0,0");
    expect(cache.get("0,0")).toBeUndefined();
    await expect(cache.put("0,0", {
      walls: [], roofs: packMesh({ positions: [], normals: [], uvs: [], colors: [], indices: [] }),
      roofDetail: null, roofAccent: null, signs: [], casters: null, entrances: [],
    })).resolves.toBeUndefined();
    const first = cache.get("0,0")!;
    expect(first).toBeDefined();
    await cache.put("1,0", first);
    expect(cache.get("0,0")).toBeUndefined();
    expect(cache.get("1,0")).toBe(first);
  });
});

describe("a store that never answers", () => {
  const LIMIT = CONFIG.streaming.cacheTimeoutMs;
  const empty = packMesh({ positions: [], normals: [], uvs: [], colors: [], indices: [] });
  const chunk = { walls: [], roofs: empty, roofDetail: null, roofAccent: null, signs: [], casters: null, entrances: [] };
  const store = (request: object, tx: object = {}) => {
    const db = { transaction: () => Object.assign(tx, { objectStore: () => ({ get: () => request, put: () => request }) }) };
    return { open: vi.fn(() => { const req = { result: db, onsuccess: () => {} }; queueMicrotask(() => req.onsuccess()); return req; }) };
  };
  const setUp = (indexedDB: object) => { vi.useFakeTimers(); vi.spyOn(console, "warn").mockImplementation(() => {}); vi.stubGlobal("indexedDB", indexedDB); };
  afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

  it("gives up on opening it, and does not ask again", async () => {
    const open = vi.fn(() => ({}));
    setUp({ open });
    const cache = new BuildingChunkCache("v1", 1), read = cache.read("0,0");
    await vi.advanceTimersByTimeAsync(LIMIT);
    expect(await read).toBeUndefined();
    expect(cache.stuck).toBe(true);
    expect(await cache.read("0,0")).toBeUndefined();
    expect(open).toHaveBeenCalledOnce();
  });

  it("gives up on a read behind a locked write", async () => {
    setUp(store({}));
    const read = new BuildingChunkCache("v1", 1).read("0,0");
    await vi.advanceTimersByTimeAsync(LIMIT);
    expect(await read).toBeUndefined();
  });

  it("reports a chunk as saved once it is written, or at the limit", async () => {
    const tx: { oncomplete?: () => void } = {};
    setUp(store({}, tx));
    const cache = new BuildingChunkCache("v1", 1), done = vi.fn();
    await cache.persist("0,0", chunk);
    void cache.saved().then(done);
    await vi.advanceTimersByTimeAsync(LIMIT / 2);
    expect(done).not.toHaveBeenCalled();
    tx.oncomplete!();
    await vi.advanceTimersByTimeAsync(0);
    expect(done).toHaveBeenCalledOnce();
    expect(cache.stuck).toBe(false);

    await cache.persist("1,0", chunk);
    const late = cache.saved();
    await vi.advanceTimersByTimeAsync(LIMIT);
    await late;
    expect(cache.stuck).toBe(true);
  });
});
