// Progressive region-based loader and background prefetcher for building-specs.json.
// Startup fetches only the spawn region(s); once the player enters, remaining regions load
// silently closest-first in the background (all on desktop, nearby ring on mobile/lite).
import {
  nextRegionToPrefetch,
  SPEC_REGION_CHUNKS,
  type SpecRegionManifest,
  specRegionKey,
  specRegionOfChunk,
  specRegionsInRadius,
} from "../../shared/specRegions";
import { CONFIG } from "../core/config";
import { worldJson } from "../core/worldJson";
import type { SpecJson } from "./buildingChunkGeometry";

export type RegionLoadedListener = (key: string, blob: Blob, specs: readonly SpecJson[]) => void;

let manifestPromise: Promise<SpecRegionManifest | null> | null = null;

/** Load the generated spec region manifest once. Returns null if unavailable (fallback to full file). */
export function loadSpecManifest(): Promise<SpecRegionManifest | null> {
  if (manifestPromise) return manifestPromise;
  const p = fetch("/world/specs/manifest.json")
    .then(async (res) => {
      if (!res.ok) return null;
      const m = (await res.json()) as SpecRegionManifest;
      if (m.regionChunks !== SPEC_REGION_CHUNKS || !m.regions || typeof m.globalHash !== "string") return null;
      return m;
    })
    .catch(() => null)
    .then((m) => {
      if (!m) manifestPromise = null;
      return m;
    });
  manifestPromise = p;
  return p;
}

/** Lightweight stripped specs for global keep-outs, groundUse, grass, lamps, and playerAudio. */
export async function fetchSpecSummary(): Promise<SpecJson[]> {
  try {
    return await worldJson<SpecJson[]>("specs/summary.json");
  } catch {
    return worldJson<SpecJson[]>("building-specs.json").catch(() => []);
  }
}

export class SpecRegionStore {
  readonly specs = new Map<string, SpecJson>();
  readonly blobs = new Map<string, Blob>();
  readonly loaded = new Set<string>();
  private readonly inFlight = new Map<string, Promise<SpecJson[]>>();
  private readonly listeners: RegionLoadedListener[] = [];
  private readonly attempts = new Map<string, number>();
  private readonly retryAfter = new Map<string, number>();
  private prefetching = false;
  private finished = false;
  private disposed = false;
  private cancelScheduled: (() => void) | null = null;

  constructor(readonly manifest: SpecRegionManifest) {}

  get done(): boolean { return this.finished; }
  get regionCount(): number { return Object.keys(this.manifest.regions).length; }

  onLoaded(fn: RegionLoadedListener): void {
    this.listeners.push(fn);
  }

  dispose(): void {
    this.disposed = true;
    this.cancelScheduled?.();
    this.cancelScheduled = null;
  }

  /** Fetch one region JSON (cached, deduplicated across concurrent callers, retries after failure). */
  loadRegion(key: string): Promise<SpecJson[]> {
    if (this.loaded.has(key) || this.disposed) return Promise.resolve([]);
    const pending = this.inFlight.get(key);
    if (pending) return pending;
    const entry = this.manifest.regions[key];
    if (!entry) return Promise.resolve([]);

    const task = fetch(`/world/specs/${entry.file}?v=${encodeURIComponent(this.manifest.globalHash)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`spec region ${key}: ${res.status}`);
        const text = await res.text();
        if (this.disposed) return [] as SpecJson[];
        const list = JSON.parse(text) as SpecJson[];
        const blob = new Blob([text], { type: "application/json" });
        this.blobs.set(key, blob);
        for (const spec of list) this.specs.set(spec.id, spec);
        this.loaded.add(key);
        this.attempts.delete(key);
        this.retryAfter.delete(key);
        for (const fn of this.listeners) fn(key, blob, list);
        return list;
      })
      .catch((err: unknown) => {
        const n = (this.attempts.get(key) ?? 0) + 1;
        this.attempts.set(key, n);
        this.retryAfter.set(key, Date.now() + CONFIG.streaming.specRetryBaseMs * Math.pow(3, n - 1));
        console.warn(`Could not load building spec region ${key}`, err);
        return [] as SpecJson[];
      })
      .finally(() => {
        this.inFlight.delete(key);
      });

    this.inFlight.set(key, task);
    return task;
  }

  /** True if the chunk's region is loaded or has no region entry in the manifest. */
  hasChunk(cx: number, cz: number): boolean {
    const r = specRegionOfChunk(cx, cz);
    const key = specRegionKey(r.rx, r.rz);
    return !this.manifest.regions[key] || this.loaded.has(key);
  }

  /** Ensure the region containing a chunk is loaded before building that chunk. Returns false only if a fetch failed. */
  async ensureChunk(cx: number, cz: number): Promise<boolean> {
    const r = specRegionOfChunk(cx, cz);
    const key = specRegionKey(r.rx, r.rz);
    if (!this.manifest.regions[key] || this.loaded.has(key)) return true;
    await this.loadRegion(key);
    return this.loaded.has(key);
  }

  /** Ensure all regions intersecting a world-space square radius around (x, z) are loaded, closest-first. */
  async ensureRadius(x: number, z: number, radiusM: number): Promise<void> {
    const keys = specRegionsInRadius(x, z, radiusM, this.manifest.regions);
    await Promise.all(keys.map((k) => this.loadRegion(k)));
  }

  /** Currently loaded `{ key, blob }` pairs, ready to initialize a new worker. */
  loadedBlobs(): { key: string; blob: Blob }[] {
    const out: { key: string; blob: Blob }[] = [];
    for (const [key, blob] of this.blobs) out.push({ key, blob });
    return out;
  }

  /**
   * Silently prefetch at most one unloaded region closest to (x, z) in the background.
   * On desktop pass maxRegionDist = Infinity to eventually load the entire campus; on phones pass a small ring (e.g. 1).
   */
  prefetchStep(x: number, z: number, maxRegionDist = Infinity): void {
    if (this.prefetching || this.disposed) return;
    const now = Date.now();
    const skip = new Set<string>(this.inFlight.keys());
    let waitingBackoff = false;
    for (const key of Object.keys(this.manifest.regions)) {
      if (this.loaded.has(key)) continue;
      const tries = this.attempts.get(key) ?? 0;
      if (tries >= CONFIG.streaming.specMaxRetries) { skip.add(key); continue; }
      const until = this.retryAfter.get(key) ?? 0;
      if (now < until) { skip.add(key); waitingBackoff = true; }
    }
    const next = nextRegionToPrefetch(x, z, this.manifest.regions, this.loaded, skip, maxRegionDist);
    if (!next) {
      if (maxRegionDist === Infinity && this.inFlight.size === 0 && !waitingBackoff) this.finished = true;
      return;
    }
    this.prefetching = true;
    const run = (): void => {
      this.cancelScheduled = null;
      if (this.disposed) { this.prefetching = false; return; }
      void this.loadRegion(next).finally(() => {
        this.prefetching = false;
      });
    };
    const g = globalThis as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (g.requestIdleCallback) {
      const id = g.requestIdleCallback(run, { timeout: CONFIG.streaming.specIdleTimeoutMs });
      this.cancelScheduled = () => { g.cancelIdleCallback?.(id); };
    } else {
      const id = setTimeout(run, CONFIG.streaming.specFallbackDelayMs);
      this.cancelScheduled = () => { clearTimeout(id); };
    }
  }
}
