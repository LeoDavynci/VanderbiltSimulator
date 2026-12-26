import { expect, it } from "vitest";
import { chunkOf } from "../../shared/coords";
import { CONFIG } from "../../src/core/config";
import { circuitLap, courseAt } from "../../src/modes/grandPrixDrive";
import { circuitAhead } from "../../src/modes/grandPrixStreaming";
import { ChunkManager, type ChunkLayer } from "../../src/world/chunkManager";
import { chunkKey, planStreaming } from "../../src/world/chunkStreamer";

it("prepares the bends and the next straight even on the shortest render distance", () => {
  const G = CONFIG.grandPrix;
  for (let m = 0; m < circuitLap.length; m += G.previewStepM) {
    const here = chunkOf(courseAt(m)), ahead = circuitAhead(m);
    const plan = planStreaming(here, new Set(), null, { loadRadius: 1, unloadRadius: 2, maxLoads: Infinity, ahead });
    const keys = new Set(plan.load.map(c => chunkKey(c.cx, c.cz)));
    expect(plan.load[0]).toEqual(here);
    expect(keys.size).toBe(plan.load.length);
    for (let d = 0; d <= G.previewM; d += G.previewStepM) {
      const p = chunkOf(courseAt(m + d));
      expect(keys.has(chunkKey(p.cx, p.cz))).toBe(true);
    }
    expect(planStreaming(here, keys, null, { loadRadius: 1, unloadRadius: 2, maxLoads: 1, ahead }).unload).toEqual([]);
  }
});

it("does not block the whole road behind a slow building, and releases speculative work on exit", async () => {
  const loaded: number[] = [], released: number[] = [], requested: number[] = [];
  let finish!: () => void;
  const layer: ChunkLayer = {
    name: "roads",
    prepare(cx) {
      requested.push(cx);
      if (cx === 0) return new Promise<void>(resolve => { finish = resolve; });
      if (cx === 5) return new Promise<void>(() => {});
    },
    load(cx) { loaded.push(cx); },
    unload(cx) { released.push(cx); },
  };
  const ahead = new Map([0, 1, 5].map(cx => [chunkKey(cx, 0), { cx, cz: 0 }]));
  const manager = new ChunkManager(() => ({ x: 0, z: 0 }), new Set(ahead.keys()), [layer]);
  manager.loadRadius = 1;
  manager.ahead = ahead;
  manager.budgetMs = Infinity;
  manager.update();
  expect(requested).toEqual([0, 1, 5]);
  expect(loaded).toEqual([1]);
  finish();
  await new Promise(resolve => setTimeout(resolve));
  manager.update();
  expect(loaded).toEqual([1, 0]);
  manager.ahead = undefined;
  manager.update();
  expect(released).toEqual([5]);
  expect(manager.areaReady).toBe(true);
});
