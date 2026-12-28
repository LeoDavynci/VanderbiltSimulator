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
  /** Full specs blob (fallback when region manifest is absent). */
  specs?: Blob;
  /** Initial streamed spec region blobs (replaces sending the full 16.5 MB specs file to every worker). */
  specRegions?: { key: string; blob: Blob }[];
}

/** `chunk` answers job `id`, without one the main thread builds it. `saved` follows once the job left nothing unfinished. `busy` only says the worker is alive. */
export type BuildingWorkerReply = { id: number; chunk?: CachedBuildingChunk } | { saved: number; storeStuck: boolean } | { busy: true };

let world: ReturnType<typeof openWorld>;
let specQueue: Promise<void> = Promise.resolve();

/** Parses the building files here: sending them as objects would clone 8 MB on the main thread for every worker. */
async function openWorld({ version, grids, lite, stored, buildings, specs: specsFile, specRegions }: BuildingWorkerData) {
  const data = JSON.parse(await buildings.text()) as BuildingJson[];
  const specs = new Map<string, SpecJson>();
  const loadedRegions = new Set<string>();
  if (specsFile) {
    for (const spec of JSON.parse(await specsFile.text()) as SpecJson[]) specs.set(spec.id, spec);
  }
  for (const r of specRegions ?? []) {
    for (const spec of JSON.parse(await r.blob.text()) as SpecJson[]) specs.set(spec.id, spec);
    loadedRegions.add(r.key);
  }
  const heights = new TerrainHeights(grids);
  const heightAt = (x: number, z: number): number => {
    const height = heights.heightAt(x, z);
    return Number.isNaN(height) ? 0 : height;
  };
  return { data, lite, cache: new BuildingChunkCache(version, 0, stored), groups: groupByChunk(data), specs, loadedRegions, heightAt, neighborAt: entranceObstacles(data, specs, heightAt) };
}

async function addSpecRegion(key: string, blob: Blob): Promise<void> {
  const opened = await world;
  if (opened.loadedRegions.has(key)) return;
  reply({ busy: true });
  const list = JSON.parse(await blob.text()) as SpecJson[];
  for (const spec of list) opened.specs.set(spec.id, spec);
  opened.loadedRegions.add(key);
  reply({ busy: true });
  opened.neighborAt = entranceObstacles(opened.data, opened.specs, opened.heightAt);
}

const reply = (message: BuildingWorkerReply, transfer: ArrayBuffer[] = []): void => self.postMessage(message, { transfer });

async function build(key: string, store = true): Promise<CachedBuildingChunk> {
  const opened = await world;
  await specQueue;
  const { lite, cache, groups, specs, heightAt, neighborAt } = opened;
  const stored = await cache.read(key);
  if (stored) return stored;
  const steps = generateBuildingChunk(groups.get(key) ?? [], specs, heightAt, neighborAt, lite);
  let result = steps.next(), told = performance.now();
  while (!result.done) {
    if (performance.now() - told > CONFIG.streaming.workerBusyMs) { reply({ busy: true }); told = performance.now(); }
    result = steps.next();
  }
  if (store) await cache.persist(key, result.value);
  return result.value;
}

self.onmessage = async ({ data }: MessageEvent<BuildingWorkerData | { addSpecs: { key: string; blob: Blob } } | { key: string; id: number; store?: boolean }>) => {
  if ("grids" in data) {
    world = openWorld(data);
    specQueue = Promise.resolve();
    return;
  }
  if ("addSpecs" in data) {
    const { key, blob } = data.addSpecs;
    specQueue = specQueue.then(() => addSpecRegion(key, blob)).catch((err: unknown) => {
      console.warn(`Building worker could not add spec region ${key}`, err);
    });
    await specQueue;
    return;
  }
  const { key, id, store = true } = data;
  try {
    const chunk = await build(key, store);
    const meshes = [...chunk.walls.map(wall => wall.mesh), chunk.roofs, chunk.lamps,
      chunk.glass, chunk.windows, chunk.roofDetail, chunk.solid, ...(chunk.tiles ?? []).flatMap(tile => [tile.near, tile.far]), chunk.roofAccent, chunk.casters, chunk.fields, ...Object.values(chunk.distant ?? {}), ...Object.values(chunk.cuts ?? {}).flat().flatMap(({ near, far }) => [near, ...far.map(({ mesh }) => mesh)])];
    reply({ id, chunk }, meshes.flatMap(mesh => mesh ? Object.values(mesh).map(buffer => buffer.buffer as ArrayBuffer) : []));
  } catch (error) { // the page never hears of an error in here by itself, and would wait for the chunk
    console.warn(`Building worker could not make chunk ${key}`, error);
    reply({ id });
  }
  const cache = await world.then((opened) => opened.cache, () => null);
  await cache?.saved();
  reply({ saved: id, storeStuck: cache?.stuck ?? false });
};
