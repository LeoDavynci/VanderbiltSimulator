import { entranceObstacles, generateBuildingChunk, type BuildingJson, type SpecJson } from "./buildingChunkGeometry";
import { groupByChunk } from "./buildingChunks";
import { BuildingChunkCache } from "./chunkCache";
import { TerrainHeights } from "./terrainMath";

export interface BuildingWorkerData {
  version: string;
  grids: Map<string, Float32Array>;
  lite: boolean;
  /** JSON text. Blobs are handed over without copying, and a worker that downloads the files itself can hang on a phone connection. */
  buildings: Blob;
  specs: Blob;
}

let world: ReturnType<typeof openWorld>;

/** Parses the building files here: sending them as objects would clone 8 MB on the main thread for every worker. */
async function openWorld({ version, grids, lite, buildings, specs: specsFile }: BuildingWorkerData) {
  const data = JSON.parse(await buildings.text()) as BuildingJson[], specList = JSON.parse(await specsFile.text()) as SpecJson[];
  const specs = new Map(specList.map((spec) => [spec.id, spec]));
  const heights = new TerrainHeights(grids);
  const heightAt = (x: number, z: number): number => {
    const height = heights.heightAt(x, z);
    return Number.isNaN(height) ? 0 : height;
  };
  return { lite, cache: new BuildingChunkCache(version, 0), groups: groupByChunk(data), specs, heightAt, neighborAt: entranceObstacles(data, specs, heightAt) };
}

self.onmessage = async ({ data }: MessageEvent<BuildingWorkerData | { key: string; id: number }>) => {
  if ("grids" in data) {
    world = openWorld(data);
    return;
  }
  const opened = await world.catch(() => null);
  if (!opened) { self.postMessage({ id: data.id }); return; } // the main thread builds it instead
  const { lite, cache, groups, specs, heightAt, neighborAt } = opened;
  let chunk = await cache.read(data.key);
  if (!chunk) {
    const steps = generateBuildingChunk(groups.get(data.key) ?? [], specs, heightAt, neighborAt, lite);
    let result = steps.next();
    while (!result.done) result = steps.next();
    chunk = result.value;
    await cache.persist(data.key, chunk);
  }
  const meshes = [...chunk.walls.map(wall => wall.mesh), chunk.roofs, chunk.lamps,
    chunk.glass, chunk.roofDetail, chunk.solid, ...(chunk.tiles ?? []).flatMap(tile => [tile.near, tile.far]), chunk.roofAccent, chunk.casters, chunk.fields];
  const transfer = meshes.flatMap(mesh => mesh ? Object.values(mesh).map(buffer => buffer.buffer) : []);
  self.postMessage({ id: data.id, chunk }, { transfer });
};
