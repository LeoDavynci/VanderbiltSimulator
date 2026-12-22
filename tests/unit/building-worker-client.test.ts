import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../../src/core/config";
import { createBuildingWorkers } from "../../src/world/buildingWorkerClient";

class FakeWorker {
  static all: FakeWorker[] = [];
  onmessage?: (e: { data: unknown }) => void;
  onerror?: () => void;
  jobs: { id: number; key: string }[] = [];
  alive = true;
  constructor() { FakeWorker.all.push(this); }
  postMessage(m: { id?: number; key?: string }): void { if (m.id) this.jobs.push({ id: m.id, key: m.key! }); }
  terminate(): void { this.alive = false; }
  answer(): void { const { id, key } = this.jobs.shift()!; this.onmessage!({ data: { id, chunk: key } }); }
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

it("hands everything back when the workers fail or go quiet", async () => {
  const broken = pool(1), a = broken.generate("a");
  FakeWorker.all[0]!.onerror!();
  expect(await a).toBeUndefined();
  expect(await broken.generate("later")).toBeUndefined();
  const quiet = pool(1).generate("b");
  vi.advanceTimersByTime(CONFIG.streaming.startupRenderTimeoutMs);
  expect(await quiet).toBeUndefined();
  expect(alive()).toHaveLength(0);
});
