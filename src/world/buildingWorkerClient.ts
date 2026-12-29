import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { isLite } from "../core/gpuMemory";
import { watchdog } from "../core/watchdog";
import type { CachedBuildingChunk } from "./chunkCache";
import type { BuildingWorkerData, BuildingWorkerReply } from "./buildingWorker";

interface Job { key: string; store: boolean; worker?: Worker; finish(chunk?: CachedBuildingChunk): void }
interface Load { given: number; open: number } // chunks it was given so far, and how many of those it is still building or saving

/**
 * Builds building chunks off the main thread. `count` workers share the loading rush, one serves play. Building leaves a worker with
 * hundreds of MB of garbage that browsers are slow to free, so a worker is replaced after `perWorker` chunks and stopped once idle.
 * Phones can kill or freeze a worker without a word: after one restart the main thread builds the chunks itself.
 */
export function createBuildingWorkers(scene: Scene, world: BuildingWorkerData, count: number, perWorker = Infinity, ensureSpecs?: (key: string) => Promise<boolean>) {
  const workers = new Map<Worker, Load>();
  const waiting = new Map<number, Job>();
  const idleMs = isLite(scene) ? CONFIG.lite.workerIdleMs : CONFIG.streaming.workerIdleMs;
  let lastId = 0, settled = false, restarted = false, broken = typeof Worker === "undefined";
  let idle: ReturnType<typeof setTimeout> | undefined;
  const dog = watchdog(CONFIG.streaming.workerSilentMs, restart);

  /** While chunks are due, a worker must be heard from. After that an idle one is kept for a while. */
  function watch(): void {
    clearTimeout(idle);
    if (waiting.size && !broken) { dog.feed(); return; }
    dog.stop();
    if (settled && !broken) idle = setTimeout(() => { for (const worker of workers.keys()) stop(worker); }, idleMs);
  }

  /** Its unfinished chunks go back in the line. */
  function stop(worker: Worker): void {
    worker.terminate();
    workers.delete(worker);
    for (const job of waiting.values()) if (job.worker === worker) job.worker = undefined;
  }

  function close(): void {
    broken = true;
    clearTimeout(idle);
    dog.stop();
    for (const worker of workers.keys()) stop(worker);
    for (const job of [...waiting.values()]) job.finish();
  }

  function fallback(): void {
    console.warn("Building worker unavailable, generating buildings locally");
    close();
  }

  function restart(): void {
    if (restarted) { fallback(); return; }
    restarted = true;
    console.warn("Building worker failed, starting a new one");
    world = { ...world, stored: false }; // the store is the likeliest thing to have held it up
    for (const worker of workers.keys()) stop(worker);
    watch();
    assign();
  }

  function start(): void {
    const worker = new Worker(new URL("./buildingWorker.ts", import.meta.url), { type: "module" }), load: Load = { given: 0, open: 0 };
    workers.set(worker, load);
    worker.onerror = worker.onmessageerror = () => { if (workers.has(worker)) restart(); };
    worker.onmessage = ({ data }: MessageEvent<BuildingWorkerReply>) => {
      if (!workers.has(worker)) return;
      if ("id" in data) waiting.get(data.id)?.finish(data.chunk);
      else watch();
      if (!("saved" in data)) return;
      load.open--;
      if (data.storeStuck) world = { ...world, stored: false }; // spare the next worker the wait
      if (load.given >= perWorker && !load.open) stop(worker);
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
        const free = [...workers].filter(([, load]) => load.given < perWorker);
        if (!free.length) return;
        const [worker, load] = free.reduce((best, w) => (w[1].open < best[1].open ? w : best));
        job.worker = worker;
        load.given++;
        load.open++;
        worker.postMessage({ key: job.key, id, store: job.store });
      }
    } catch { fallback(); }
  }

  scene.onDisposeObservable.addOnce(close);

  return {
    generate(key: string): Promise<CachedBuildingChunk | undefined> {
      if (broken) return Promise.resolve(undefined);
      const startJob = (store: boolean): Promise<CachedBuildingChunk | undefined> => new Promise(resolve => {
        if (broken) { resolve(undefined); return; }
        const id = ++lastId;
        waiting.set(id, { key, store, finish: chunk => {
          waiting.delete(id);
          watch();
          resolve(chunk);
        } });
        watch();
        assign();
      });
      return ensureSpecs ? ensureSpecs(key).then(startJob, () => startJob(false)) : startJob(true);
    },
    /** Feed a newly loaded spec region blob to all active workers and save it for future worker restarts. */
    addSpecRegion(key: string, blob: Blob): void {
      if (broken) return;
      const list = world.specRegions ? [...world.specRegions] : [];
      if (!list.some((r) => r.key === key)) list.push({ key, blob });
      world = { ...world, specRegions: list };
      for (const worker of workers.keys()) {
        try { worker.postMessage({ addSpecs: { key, blob } }); } catch { /* worker terminating */ }
      }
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
