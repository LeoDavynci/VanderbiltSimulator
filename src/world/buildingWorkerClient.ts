import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { isLite } from "../core/gpuMemory";
import type { CachedBuildingChunk } from "./chunkCache";
import type { BuildingWorkerData } from "./buildingWorker";

interface Job { key: string; worker?: Worker; finish(chunk?: CachedBuildingChunk): void }

/**
 * Builds building chunks off the main thread. `count` workers share the loading rush, one serves play. Building leaves a worker with
 * hundreds of MB of garbage that browsers are slow to free, so a worker is replaced after `perWorker` chunks and stopped once idle.
 */
export function createBuildingWorkers(scene: Scene, world: BuildingWorkerData, count: number, perWorker = Infinity) {
  const workers = new Map<Worker, number>(); // chunks each was given so far
  const waiting = new Map<number, Job>();
  const idleMs = isLite(scene) ? CONFIG.lite.workerIdleMs : CONFIG.streaming.workerIdleMs;
  let lastId = 0, settled = false, broken = typeof Worker === "undefined";
  let timer: ReturnType<typeof setTimeout> | undefined;

  /** While chunks are due, the limit is on time without any arriving (the whole starting area is queued at once). After that it is how long to keep an idle worker. */
  function watch(): void {
    clearTimeout(timer);
    if (broken) return;
    if (waiting.size) timer = setTimeout(fallback, CONFIG.streaming.startupRenderTimeoutMs);
    else if (settled) timer = setTimeout(() => { for (const worker of workers.keys()) stop(worker); }, idleMs);
  }

  const load = (worker: Worker): number => [...waiting.values()].filter((job) => job.worker === worker).length;

  /** Its unfinished chunks go back in the line. */
  function stop(worker: Worker): void {
    worker.terminate();
    workers.delete(worker);
    for (const job of waiting.values()) if (job.worker === worker) job.worker = undefined;
  }

  function close(): void {
    broken = true;
    clearTimeout(timer);
    for (const worker of workers.keys()) stop(worker);
    for (const job of [...waiting.values()]) job.finish();
  }

  function fallback(): void {
    console.warn("Building worker unavailable, generating buildings locally");
    close();
  }

  function start(): void {
    const worker = new Worker(new URL("./buildingWorker.ts", import.meta.url), { type: "module" });
    workers.set(worker, 0);
    worker.onerror = worker.onmessageerror = fallback;
    worker.onmessage = ({ data }: MessageEvent<{ id: number; chunk?: CachedBuildingChunk }>) => {
      waiting.get(data.id)?.finish(data.chunk);
      if (workers.get(worker)! >= perWorker && !load(worker)) stop(worker);
      assign();
    };
    worker.postMessage(world);
  }

  /** Hand waiting chunks to the least busy workers that may still take one, starting workers as needed. */
  function assign(): void {
    try {
      for (const [id, job] of waiting) {
        if (job.worker) continue;
        if (workers.size < (settled ? 1 : count)) start();
        const free = [...workers.keys()].filter((worker) => workers.get(worker)! < perWorker);
        if (!free.length) return;
        const worker = free.reduce((best, w) => (load(w) < load(best) ? w : best));
        job.worker = worker;
        workers.set(worker, workers.get(worker)! + 1);
        worker.postMessage({ key: job.key, id });
      }
    } catch { fallback(); }
  }

  scene.onDisposeObservable.addOnce(close);

  return {
    generate(key: string): Promise<CachedBuildingChunk | undefined> {
      if (broken) return Promise.resolve(undefined);
      return new Promise(resolve => {
        const id = ++lastId;
        waiting.set(id, { key, finish: chunk => {
          waiting.delete(id);
          watch();
          resolve(chunk);
        } });
        watch();
        assign();
      });
    },
    /** Loading is over: keep one worker, and only until it is idle. */
    settle(): void {
      settled = true;
      for (const worker of [...workers.keys()].slice(1)) stop(worker);
      watch();
      assign();
    },
  };
}
