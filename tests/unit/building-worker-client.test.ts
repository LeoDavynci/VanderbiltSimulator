import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../../src/core/config";
import { createBuildingWorkers } from "../../src/world/buildingWorkerClient";

class FakeWorker {
  static all: FakeWorker[] = [];
  onmessage?: (e: { data: unknown }) => void;
  onerror?: () => void;
  jobs: { id: number; key: string }[] = [];
  world?: { stored?: boolean };
  alive = true;
  constructor() { FakeWorker.all.push(this); }
  postMessage(m: { id?: number; key?: string }): void { if (m.id) this.jobs.push({ id: m.id, key: m.key! }); else this.world = m as { stored?: boolean }; }
  terminate(): void { this.alive = false; }
  build(): number { const { id, key } = this.jobs.shift()!; this.onmessage!({ data: { id, chunk: key } }); return id; }
  save(id: number, storeStuck = false): void { this.onmessage!({ data: { saved: id, storeStuck } }); }
  answer(): void { this.save(this.build()); }
}
const alive = () => FakeWorker.all.filter((w) => w.alive);
const pool = (count: number, perWorker?: number) =>
  createBuildingWorkers({ onDisposeObservable: { addOnce() {} } } as unknown as Scene, {} as Parameters<typeof createBuildingWorkers>[1], count, perWorker);

beforeEach(() => { FakeWorker.all = []; vi.useFakeTimers(); vi.stubGlobal("Worker", FakeWorker); vi.spyOn(console, "warn").mockImplementation(() => {}); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); vi.restoreAllMocks(); });

it("replaces a worker after its share of chunks and loses none", async () => {
  const p = pool(1, 2);
  const all = Promise.all(["a", "b", "c"].map((k) => p.generate(k)));
  FakeWorker.all[0]!.answer();
  FakeWorker.all[0]!.answer();
  expect(FakeWorker.all.map((w) => w.alive)).toEqual([false, true]);
  FakeWorker.all[1]!.answer();
  expect(await all).toEqual(["a", "b", "c"]);
});

it("moves the work of the workers it drops after loading", async () => {
  const p = pool(2);
  const all = Promise.all(["a", "b"].map((k) => p.generate(k)));
  expect(alive()).toHaveLength(2);
  p.settle();
  expect(alive()).toHaveLength(1);
  alive()[0]!.answer();
  alive()[0]!.answer();
  expect(await all).toEqual(["a", "b"]);
});

it("stops an idle worker and starts one again on demand", async () => {
  const p = pool(1);
  const a = p.generate("a");
  p.settle();
  FakeWorker.all[0]!.answer();
  await a;
  vi.advanceTimersByTime(CONFIG.streaming.workerIdleMs);
  expect(alive()).toHaveLength(0);
  const b = p.generate("b");
  alive()[0]!.answer();
  expect(await b).toBe("b");
});

it("lets a worker finish saving before it is replaced", async () => {
  const p = pool(1, 1);
  const all = Promise.all(["a", "b"].map((k) => p.generate(k)));
  const id = FakeWorker.all[0]!.build();
  expect(alive()).toEqual([FakeWorker.all[0]]);
  FakeWorker.all[0]!.save(id, true);
  expect(FakeWorker.all.map((w) => w.alive)).toEqual([false, true]);
  expect(FakeWorker.all[1]!.world).toMatchObject({ stored: false }); // the store hung, so the next one leaves it alone
  FakeWorker.all[1]!.answer();
  expect(await all).toEqual(["a", "b"]);
});

it("waits for a slow worker as long as it speaks up", () => {
  void pool(1).generate("a");
  for (let i = 0; i < 5; i++) {
    vi.advanceTimersByTime(CONFIG.streaming.workerSilentMs * 0.7);
    FakeWorker.all[0]!.onmessage!({ data: { busy: true } });
  }
  expect(FakeWorker.all).toHaveLength(1);
});

it("starts one new worker when the first fails or goes quiet, then hands everything back", async () => {
  const broken = pool(1), a = broken.generate("a");
  FakeWorker.all[0]!.onerror!();
  expect(FakeWorker.all.map((w) => w.alive)).toEqual([false, true]);
  expect(FakeWorker.all[1]!.jobs).toHaveLength(1);
  FakeWorker.all[1]!.onerror!();
  expect(await a).toBeUndefined();
  expect(await broken.generate("later")).toBeUndefined();

  const quiet = pool(1), b = quiet.generate("b");
  vi.advanceTimersByTime(CONFIG.streaming.workerSilentMs);
  alive()[0]!.answer();
  expect(await b).toBe("b");
  const c = quiet.generate("c");
  vi.advanceTimersByTime(CONFIG.streaming.workerSilentMs);
  expect(await c).toBeUndefined();
  expect(alive()).toHaveLength(0);
});
