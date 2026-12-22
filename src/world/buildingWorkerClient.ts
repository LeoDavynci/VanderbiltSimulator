import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { CachedBuildingChunk } from "./chunkCache";
import type { BuildingWorkerData } from "./buildingWorker";

export function createBuildingWorker(scene: Scene, world: BuildingWorkerData) {
  let worker: Worker | undefined;
  let id = 0;
  let finish: ((chunk?: CachedBuildingChunk) => void) | undefined;

  function stop(): void {
    worker?.terminate();
    worker = undefined;
    finish?.();
  }

  function fallback(): void {
    console.warn("Building worker unavailable, generating buildings locally");
    stop();
  }

  if (typeof Worker === "undefined") return;
  try {
    worker = new Worker(new URL("./buildingWorker.ts", import.meta.url), { type: "module" });
    worker.onerror = worker.onmessageerror = fallback;
    worker.onmessage = ({ data }: MessageEvent<{ id: number; chunk: CachedBuildingChunk }>) => {
      if (data.id === id) finish?.(data.chunk);
    };
    worker.postMessage(world);
    scene.onDisposeObservable.addOnce(stop);
  } catch {
    fallback();
    return;
  }

  return {
    generate(key: string): Promise<CachedBuildingChunk | undefined> {
      const active = worker;
      if (!active) return Promise.resolve(undefined);
      finish?.();
      return new Promise(resolve => {
        const timeout = setTimeout(fallback, CONFIG.streaming.startupRenderTimeoutMs);
        finish = chunk => {
          clearTimeout(timeout);
          finish = undefined;
          resolve(chunk);
        };
        try { active.postMessage({ key, id: ++id }); }
        catch { fallback(); }
      });
    },
  };
}
