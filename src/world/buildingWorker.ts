import { CONFIG } from "../core/config";
import { entranceObstacles, generateBuildingChunk, type BuildingJson, type SpecJson } from "./buildingChunkGeometry";
import { groupByChunk } from "./buildingChunks";
import { BuildingChunkCache, type CachedBuildingChunk } from "./chunkCache";
import { TerrainHeights } from "./terrainMath";

export interface BuildingWorkerData {
  version: string;
  grids: Map<string, Float32Array>;
  lite: boolean;
  /** Read and write the browser's chunk store. */
  stored: boolean;
  /** JSON text. Blobs are handed over without copying, and a worker that downloads the files itself can hang on a phone connection. */
  buildings: Blob;
  specs: Blob;
}

/** `chunk` answers job `id`, without one the main thread builds it. `saved` follows once the job left nothing unfinished. `busy` only says the worker is alive. */
export type BuildingWorkerReply = { id: number; chunk?: CachedBuildingChunk } | { saved: number; storeStuck: boolean } | { busy: true };

let world: ReturnType<typeof openWorld>;

/** Parses the building files here: sending them as objects would clone 8 MB on the main thread for every worker. */
async function openWorld({ version, grids, lite, stored, buildings, specs: specsFile }: BuildingWorkerData) {
  const data = JSON.parse(await buildings.text()) as BuildingJson[], specList = JSON.parse(await specsFile.text()) as SpecJson[];
  const specs = new Map(specList.map((spec) => [spec.id, spec]));
  const heights = new TerrainHeights(grids);
  const heightAt = (x: number, z: number): number => {
    const height = heights.heightAt(x, z);
    return Number.isNaN(height) ? 0 : height;
  };
  return { lite, cache: new BuildingChunkCache(version, 0, stored), groups: groupByChunk(data), specs, heightAt, neighborAt: entranceObstacles(data, specs, heightAt) };
}

const reply = (message: BuildingWorkerReply, transfer: ArrayBuffer[] = []): void => self.postMessage(message, { transfer });

async function build(key: string): Promise<CachedBuildingChunk> {
  const { lite, cache, groups, specs, heightAt, neighborAt } = await world;
  const stored = await cache.read(key);
  if (stored) return stored;
  const steps = generateBuildingChunk(groups.get(key) ?? [], specs, heightAt, neighborAt, lite);
  let result = steps.next(), told = performance.now();
  while (!result.done) {
    if (performance.now() - told > CONFIG.streaming.workerBusyMs) { reply({ busy: true }); told = performance.now(); }
    result = steps.next();
  }
  await cache.persist(key, result.value);
  return result.value;
}

self.onmessage = async ({ data }: MessageEvent<BuildingWorkerData | { key: string; id: number }>) => {
  if ("grids" in data) {
    world = openWorld(data);
    return;
  }
  const { key, id } = data;
  try {
    const chunk = await build(key);
    const meshes = [...chunk.walls.map(wall => wall.mesh), chunk.roofs, chunk.lamps,
      chunk.glass, chunk.windows, chunk.roofDetail, chunk.solid, ...(chunk.tiles ?? []).flatMap(tile => [tile.near, tile.far]), chunk.roofAccent, chunk.casters, chunk.fields];
    reply({ id, chunk }, meshes.flatMap(mesh => mesh ? Object.values(mesh).map(buffer => buffer.buffer as ArrayBuffer) : []));
  } catch (error) { // the page never hears of an error in here by itself, and would wait for the chunk
    console.warn(`Building worker could not make chunk ${key}`, error);
    reply({ id });
  }
  const cache = await world.then((opened) => opened.cache, () => null);
  await cache?.saved();
  reply({ saved: id, storeStuck: cache?.stuck ?? false });
};
