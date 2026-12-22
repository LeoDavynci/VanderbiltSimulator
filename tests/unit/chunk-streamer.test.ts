import { Mesh, NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it, vi } from "vitest";
import { chunkKey, planStreaming } from "../../src/world/chunkStreamer";
import { ChunkManager, updateChunkCollisions } from "../../src/world/chunkManager";

const opts = { loadRadius: 3, unloadRadius: 4, maxLoads: 2 };
const set = (...ids: [number, number][]) => new Set(ids.map(([x, z]) => chunkKey(x, z)));

describe("planStreaming", () => {
  it("loads the nearest missing chunks first and respects maxLoads", () => {
    const p = planStreaming({ cx: 0, cz: 0 }, new Set(), null, opts);
    expect(p.load).toHaveLength(2);
    expect(p.load[0]).toEqual({ cx: 0, cz: 0 }); // own chunk first
    expect(Math.abs(p.load[1]!.cx) + Math.abs(p.load[1]!.cz)).toBe(1); // then a direct neighbor
  });
  it("covers a 7 by 7 area when run to completion and then stops", () => {
    const loaded = new Set<string>();
    for (let i = 0; i < 100; i++) {
      const p = planStreaming({ cx: 2, cz: -1 }, loaded, null, opts);
      if (!p.load.length) break;
      for (const c of p.load) loaded.add(chunkKey(c.cx, c.cz));
    }
    expect(loaded.size).toBe(49);
    expect(planStreaming({ cx: 2, cz: -1 }, loaded, null, opts).load).toEqual([]);
  });
  it("hysteresis: a chunk at distance 4 stays, distance 5 unloads, and distance 4 is not newly loaded", () => {
    const loaded = set([4, 0], [5, 0], [0, 4]);
    const p = planStreaming({ cx: 0, cz: 0 }, loaded, null, { ...opts, maxLoads: 100 });
    expect(p.unload).toEqual([{ cx: 5, cz: 0 }]);
    expect(p.load.some((c) => c.cx === 4 && c.cz === 0)).toBe(false);
  });
  it("only loads chunks that exist, and handles negative ids", () => {
    const p = planStreaming({ cx: -1, cz: -1 }, new Set(), set([-1, -1], [-2, -1]), { ...opts, maxLoads: 10 });
    expect(p.load.map((c) => chunkKey(c.cx, c.cz)).sort()).toEqual(["-1,-1", "-2,-1"]);
  });
  it("walking back and forth over a boundary does not thrash", () => {
    const loaded = new Set<string>();
    const run = (cx: number) => { const p = planStreaming({ cx, cz: 0 }, loaded, null, { ...opts, maxLoads: 1000 }); p.load.forEach((c) => loaded.add(chunkKey(c.cx, c.cz))); p.unload.forEach((c) => loaded.delete(chunkKey(c.cx, c.cz))); return p; };
    run(0); run(1);
    const back = run(0), fwd = run(1);
    expect(back.load.length + back.unload.length + fwd.load.length + fwd.unload.length).toBe(0);
  });
  it("enables collisions only on chunks within radius of the player", () => {
    const engine = new NullEngine(), scene = new Scene(engine);
    try {
      const near = new Mesh("near", scene), far = new Mesh("far", scene);
      near.metadata = { collidableChunk: { cx: 1, cz: -1 } };
      far.metadata = { collidableChunk: { cx: 3, cz: 0 } };
      updateChunkCollisions(scene, 0, 0, 1);
      expect(near.checkCollisions).toBe(true);
      expect(far.checkCollisions).toBe(false);
    } finally { scene.dispose(); engine.dispose(); }
  });
});

it("separates uninterrupted streaming work from total chunk time and resets peaks", () => {
  let now = 0;
  const clock = vi.spyOn(performance, "now").mockImplementation(() => now);
  try {
    const manager = new ChunkManager(() => ({ x: 0, z: 0 }), set([0, 0]), [{
      name: "buildings", load() {}, unload() {},
      *loadSteps() { now += 6; yield; now += 9; },
    }]);
    manager.update();
    expect(manager.areaReady).toBe(false);
    now += 50;
    manager.update();
    manager.update();
    expect(manager.areaReady).toBe(true);
    expect(manager.layerMs.buildings).toEqual({ total: 15, max: 15, n: 1, maxStepMs: 9, worstChunk: "0,0" });
    expect(manager.maxFrameMs).toBe(9);
    expect(manager.maxOpMs).toBe(15);
    manager.resetStats();
    expect(manager.layerMs).toEqual({});
    expect(manager.maxFrameMs).toBe(0);
    expect(manager.maxOpMs).toBe(0);
  } finally { clock.mockRestore(); }
});

it("waits for prepared data without spinning and abandons an unloaded job", async () => {
  const load = vi.fn();
  const position = { x: 0, z: 0 };
  let finish!: () => void;
  const manager = new ChunkManager(() => position, set([0, 0]), [{
    name: "paths", load, unload() {},
    prepare: () => new Promise<void>(resolve => { finish = resolve; }),
  }]);
  manager.update();
  expect(manager.areaReady).toBe(false);
  expect(load).not.toHaveBeenCalled();
  position.x = 2000;
  manager.update();
  finish();
  await new Promise(resolve => setTimeout(resolve, 0));
  manager.update();
  expect(load).not.toHaveBeenCalled();
  position.x = 0;
  manager.update();
  finish();
  await new Promise(resolve => setTimeout(resolve, 0));
  manager.update();
  expect(load).toHaveBeenCalledOnce();
  expect(manager.areaReady).toBe(true);
});

it("prepares collision indices only once, on first approach", () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    const mesh = new Mesh("twin", scene), prepare = vi.fn();
    mesh.metadata = { collidableChunk: { cx: 3, cz: 0, prepare } };
    updateChunkCollisions(scene, 0, 0, 1);
    expect(prepare).not.toHaveBeenCalled();
    updateChunkCollisions(scene, 2, 0, 1);
    updateChunkCollisions(scene, 0, 0, 1);
    updateChunkCollisions(scene, 3, 0, 1);
    expect(prepare).toHaveBeenCalledOnce();
    expect(mesh.checkCollisions).toBe(true);
  } finally { engine.dispose(); }
});
