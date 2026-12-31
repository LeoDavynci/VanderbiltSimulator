import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildSpecRegions,
  nextRegionToPrefetch,
  SPEC_REGION_CHUNKS,
  SPEC_REGION_SIZE_M,
  specRegionKey,
  specRegionOfChunk,
  specRegionOfPoint,
  specRegionsInRadius,
  stripSpecSummary,
  type SpecRegionEntry,
  type SpecRegionManifest,
  type SpecSummaryInput,
} from "../../shared/specRegions";
import { groundUse } from "../../src/props/placement";
import { massingKeepOuts } from "../../src/props/massingKeepOut";
import { fittedPaving } from "../../src/world/fittedPaving";
import { SpecRegionStore } from "../../src/world/specRegionStore";
import type { Massing } from "../../shared/buildingSpecs";
import type { SpecJson } from "../../src/world/buildingChunkGeometry";

const entry = (rx: number, rz: number): SpecRegionEntry => ({
  file: `${rx}_${rz}.json`,
  bytes: 100,
  count: 1,
  cx: (rx + 0.5) * SPEC_REGION_SIZE_M,
  cz: (rz + 0.5) * SPEC_REGION_SIZE_M,
  rx,
  rz,
});

describe("specRegions", () => {
  it("maps chunks and points to the same 3x3-chunk regions", () => {
    expect(SPEC_REGION_CHUNKS).toBe(3);
    expect(SPEC_REGION_SIZE_M).toBe(384);
    expect(specRegionOfChunk(0, 0)).toEqual({ rx: 0, rz: 0 });
    expect(specRegionOfChunk(2, 2)).toEqual({ rx: 0, rz: 0 });
    expect(specRegionOfChunk(3, -1)).toEqual({ rx: 1, rz: -1 });
    expect(specRegionOfPoint(10, 10)).toEqual({ rx: 0, rz: 0 });
    expect(specRegionOfPoint(-1, -1)).toEqual({ rx: -1, rz: -1 });
  });

  it("duplicates buildings within the neighbor margin and expands bounds for massing overhangs", () => {
    const buildings = [
      { id: "inside", footprint: [[100, 100], [120, 100], [120, 120], [100, 120]] as [number, number][] },
      { id: "border", footprint: [[375, 100], [380, 100], [380, 120], [375, 120]] as [number, number][] },
      { id: "overhang", footprint: [[100, 200], [120, 200], [120, 220], [100, 220]] as [number, number][] },
      { id: "missing", footprint: [[10, 10], [20, 10], [20, 20]] as [number, number][] },
    ];
    const specs: SpecSummaryInput[] = [
      { id: "inside" },
      { id: "border" },
      { id: "overhang", massing: { grid: 0, volumes: [{ u: [390, 410], w: [100, 120], y0: 4 }] } },
    ];
    const regions = buildSpecRegions(buildings, specs, 12);

    expect(regions.get("0,0")?.specs.map((s) => s.id)).toEqual(["inside", "border", "overhang"]);
    expect(regions.get("1,0")?.specs.map((s) => s.id)).toEqual(["border"]);
    expect(regions.get("0,1")?.specs.map((s) => s.id)).toEqual(["overhang"]);
    expect(regions.has("-1,0")).toBe(false);
  });

  it("sorts specRegionsInRadius closest-first and ignores missing regions", () => {
    const available: Record<string, SpecRegionEntry> = {
      "0,0": entry(0, 0),
      "-1,0": entry(-1, 0),
      "1,0": entry(1, 0),
    };
    const keys = specRegionsInRadius(50, 50, 200, available);
    expect(keys[0]).toBe("0,0");
    expect(keys).toContain("-1,0");
    expect(keys).not.toContain("1,0");
    expect(keys).not.toContain("0,-1");
  });

  it("orders nextRegionToPrefetch closest-first and enforces Chebyshev cap on mobile", () => {
    const available: Record<string, SpecRegionEntry> = {
      "0,0": entry(0, 0),
      "1,0": entry(1, 0),
      "2,0": entry(2, 0),
      "3,0": entry(3, 0),
    };
    const loaded = new Set(["0,0"]);
    const skip = new Set(["1,0"]);

    // Desktop (Infinity): picks 2,0 then after loading 2,0 picks 3,0
    expect(nextRegionToPrefetch(10, 10, available, loaded, skip, Infinity)).toBe("2,0");
    expect(nextRegionToPrefetch(10, 10, available, new Set(["0,0", "1,0", "2,0"]), new Set(), Infinity)).toBe("3,0");

    // Mobile cap of 2: 3,0 is out of ring
    expect(nextRegionToPrefetch(10, 10, available, new Set(["0,0", "1,0", "2,0"]), new Set(), 2)).toBeNull();
    expect(nextRegionToPrefetch(10, 10, available, loaded, skip, 2)).toBe("2,0");
  });

  it("stripSpecSummary keeps fields required by groundUse, massingKeepOuts, and fittedPaving", () => {
    const full: SpecSummaryInput & { massing: Record<string, unknown> } = {
      id: "way/1",
      recipe: "greek-house",
      massing: {
        grid: 0,
        featureWindows: [{ u: 0, w: 0 }],
        beams: [{ a: 1 }],
        boulders: [{ r: 2 }],
        volumes: [
          { u: [0, 10], w: [0, 10], y0: 0, h: 12, turn: 0 },
          { u: [20, 30], w: [0, 10], y0: 4, h: 4, turn: 0 },
          { u: [40, 50], w: [0, 10], y0: 8, h: 4, turn: 0 },
        ],
        slabs: [
          { u: [12, 18], w: [0, 6], y0: 0, h: 0.2, tone: "patio", turn: 30, extra: "drop" } as never,
          { u: [12, 18], w: [10, 16], y0: 6, h: 0.3, tone: "roof", turn: 15 } as never,
        ],
        pavements: [{ tone: "patio", points: [[0, 20], [10, 20], [10, 30], [0, 30]] }],
        walks: [{ width: 2, points: [[0, 0], [0, 20]] }],
        loggias: [{ width: 3, points: [[5, 0], [5, 10]] }],
        pathRamps: [{ width: 2, points: [[2, 0], [2, 10]] }],
        plaza: { u: 0, w: 0, radius: 5, border: 1 },
        groundPaint: [{ layer: 0, paved: true, points: [[30, 0], [40, 0], [40, 10], [30, 10]] }],
        ramps: [
          { u: [40, 44], w: [0, 8] },
          { u: [50, 54], w: [0, 8], canopyThickness: 0.2 },
        ],
      },
    };
    const slim = stripSpecSummary(full) as unknown as SpecJson;
    const sm = slim.massing as unknown as Record<string, unknown>;
    expect(sm.featureWindows).toBeUndefined();
    expect(sm.beams).toBeUndefined();
    expect(sm.boulders).toBeUndefined();
    expect((sm.volumes as unknown[]).length).toBe(2);
    expect((sm.slabs as Array<Record<string, unknown>>)[0]!.turn).toBe(30);
    expect((sm.slabs as Array<Record<string, unknown>>)[0]!.extra).toBeUndefined();
    expect((sm.slabs as Array<Record<string, unknown>>)[1]).toEqual({ u: [12, 18], w: [10, 16], y0: 6 });
    expect((sm.ramps as unknown[]).length).toBe(1);

    const fullSpec = full as unknown as SpecJson;
    const buildings = [{ id: "way/1", footprint: [[0, 0], [10, 0], [10, 10], [0, 10]] as [number, number][] }];
    const useFull = groundUse({ buildings, fits: [fullSpec as { id: string; massing?: Massing }], ways: [] });
    const useSlim = groundUse({ buildings, fits: [slim as { id: string; massing?: Massing }], ways: [] });
    for (const [x, z] of [[5, 5], [15, 3], [25, 5], [5, 25], [35, 5], [42, 4], [52, 4]] as const) {
      expect(useSlim(x, z)).toBe(useFull(x, z));
    }
    expect(massingKeepOuts(slim.massing)).toEqual(massingKeepOuts(fullSpec.massing));
    expect(fittedPaving([slim])).toEqual(fittedPaving([fullSpec]));
  });

  it("stripSpecSummary preserves volumes as an array and keeps elevated-only buildings marked modelled", () => {
    const emptyVol = stripSpecSummary({ id: "empty", massing: { grid: 0 } }) as unknown as SpecJson;
    expect(Array.isArray(emptyVol.massing?.volumes)).toBe(true);
    expect(emptyVol.massing?.volumes).toEqual([]);

    const elevOnly = stripSpecSummary({
      id: "elev",
      massing: { grid: 0, volumes: [{ u: [0, 10], w: [0, 10], y0: 6, h: 4 }] },
    }) as unknown as SpecJson;
    expect(elevOnly.massing?.volumes.length).toBe(1);

    const buildings = [{ id: "elev", footprint: [[0, 0], [10, 0], [10, 10], [0, 10]] as [number, number][] }];
    const use = groundUse({ buildings, fits: [elevOnly as { id: string; massing?: Massing }], ways: [] });
    expect(use(5, 5)).toBeNull();
  });
});

describe("SpecRegionStore", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  const manifest: SpecRegionManifest = {
    regionChunks: SPEC_REGION_CHUNKS,
    globalHash: "abc-def",
    regions: {
      [specRegionKey(0, 0)]: entry(0, 0),
      [specRegionKey(1, 0)]: entry(1, 0),
    },
  };

  it("deduplicates concurrent loads, notifies listeners, and retries after failure", async () => {
    let calls = 0;
    let shouldFail = true;
    vi.stubGlobal("fetch", vi.fn(async () => {
      calls++;
      if (shouldFail) return { ok: false, status: 500 };
      return { ok: true, text: async () => JSON.stringify([{ id: "b1", massing: { grid: 0, volumes: [] } }]) };
    }));
    vi.spyOn(console, "warn").mockImplementation(() => {});

    const store = new SpecRegionStore(manifest);
    const seen: string[] = [];
    store.onLoaded((key) => seen.push(key));

    // Concurrent calls share one fetch and report false on failure.
    const [ok1, ok2] = await Promise.all([store.ensureChunk(0, 0), store.ensureChunk(1, 0)]);
    expect(ok1).toBe(false);
    expect(ok2).toBe(false);
    expect(calls).toBe(1);
    expect(store.hasChunk(0, 0)).toBe(false);

    // Retry succeeds after failure clears inFlight.
    shouldFail = false;
    expect(await store.ensureChunk(0, 0)).toBe(true);
    expect(calls).toBe(2);
    expect(seen).toEqual(["0,0"]);
    expect(store.hasChunk(0, 0)).toBe(true);
    expect(store.specs.has("b1")).toBe(true);
    expect(store.loadedBlobs().map((b) => b.key)).toEqual(["0,0"]);

    // Subsequent call does not refetch.
    expect(await store.ensureChunk(2, 2)).toBe(true);
    expect(calls).toBe(2);
  });

  it("treats regions absent from the manifest as satisfied", async () => {
    const store = new SpecRegionStore(manifest);
    expect(store.hasChunk(99, 99)).toBe(true);
    expect(await store.ensureChunk(99, 99)).toBe(true);
  });

  it("prefetches one unloaded region at a time and marks done when all are loaded", async () => {
    const pending: Array<() => void> = [];
    vi.stubGlobal("requestIdleCallback", (cb: () => void) => { pending.push(cb); });
    vi.stubGlobal("fetch", vi.fn(async (url: string) => ({
      ok: true,
      text: async () => JSON.stringify([{ id: url.includes("1_0") ? "b2" : "b1" }]),
    })));

    const store = new SpecRegionStore(manifest);
    store.prefetchStep(10, 10, Infinity);
    store.prefetchStep(10, 10, Infinity);
    expect(pending.length).toBe(1);

    pending.shift()!();
    await vi.waitFor(() => expect(store.loaded.has("0,0")).toBe(true));

    store.prefetchStep(10, 10, Infinity);
    expect(pending.length).toBe(1);
    pending.shift()!();
    await vi.waitFor(() => expect(store.loaded.has("1,0")).toBe(true));

    expect(store.done).toBe(false);
    store.prefetchStep(10, 10, Infinity);
    expect(store.done).toBe(true);
  });

  it("does not mark done while a fetch is in flight and caps retries on permanent failure", async () => {
    vi.useFakeTimers();
    const pending: Array<() => void> = [];
    vi.stubGlobal("requestIdleCallback", (cb: () => void) => { pending.push(cb); return pending.length; });
    vi.stubGlobal("cancelIdleCallback", () => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});

    let resolveInFlight!: (val: unknown) => void;
    let calls = 0;
    vi.stubGlobal("fetch", vi.fn(() => {
      calls++;
      if (calls === 1) return new Promise((resolve) => { resolveInFlight = resolve; });
      return Promise.resolve({ ok: false, status: 404 });
    }));

    const oneRegion: SpecRegionManifest = {
      regionChunks: SPEC_REGION_CHUNKS,
      globalHash: "abc-def",
      regions: { [specRegionKey(0, 0)]: entry(0, 0) },
    };
    const store = new SpecRegionStore(oneRegion);
    const first = store.ensureChunk(0, 0);
    store.prefetchStep(10, 10, Infinity);
    expect(store.done).toBe(false);

    resolveInFlight({ ok: false, status: 404 });
    await first;

    // Backoff prevents immediate retry loop and does not prematurely mark done.
    store.prefetchStep(10, 10, Infinity);
    expect(pending.length).toBe(0);
    expect(store.done).toBe(false);

    // After backoff expires, retry until specMaxRetries (3) is reached, then finish.
    const flush = async (): Promise<void> => {
      for (let i = 0; i < 8; i++) await Promise.resolve();
    };
    vi.advanceTimersByTime(2500);
    store.prefetchStep(10, 10, Infinity);
    expect(pending.length).toBe(1);
    pending.shift()!();
    await flush();
    expect(calls).toBe(2);

    vi.advanceTimersByTime(7000);
    store.prefetchStep(10, 10, Infinity);
    expect(pending.length).toBe(1);
    pending.shift()!();
    await flush();
    expect(calls).toBe(3);

    store.prefetchStep(10, 10, Infinity);
    expect(store.done).toBe(true);
    vi.useRealTimers();
  });
});
