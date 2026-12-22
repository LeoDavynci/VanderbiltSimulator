import { entranceObstacles, generateBuildingChunk, type BuildingJson, type SpecJson } from "./buildingChunkGeometry";
import { groupByChunk } from "./buildingChunks";
import { BuildingChunkCache } from "./chunkCache";
import { TerrainHeights } from "./terrainMath";

export interface BuildingWorkerData {
  version: string;
  data: BuildingJson[];
  specs: Map<string, SpecJson>;
  grids: Map<string, Float32Array>;
}

let world: BuildingWorkerData;
let cache: BuildingChunkCache;
let groups: ReturnType<typeof groupByChunk<BuildingJson>>;
let heightAt: (x: number, z: number) => number;
let neighborAt: ReturnType<typeof entranceObstacles>;

self.onmessage = async ({ data }: MessageEvent<BuildingWorkerData | { key: string; id: number }>) => {
  if ("grids" in data) {
    world = data;
    cache = new BuildingChunkCache(world.version, 0);
    const heights = new TerrainHeights(world.grids);
    heightAt = (x, z) => {
      const height = heights.heightAt(x, z);
      return Number.isNaN(height) ? 0 : height;
    };
    groups = groupByChunk(world.data);
    neighborAt = entranceObstacles(world.data, world.specs, heightAt);
    return;
  }
  const steps = generateBuildingChunk(groups.get(data.key) ?? [], world.specs, heightAt, neighborAt);
  let result = steps.next();
  while (!result.done) result = steps.next();
  const chunk = result.value;
  await cache.persist(data.key, chunk);
  const meshes = [...chunk.walls.map(wall => wall.mesh), chunk.roofs, chunk.lamps,
    chunk.glass, chunk.roofDetail, chunk.solid, ...(chunk.tiles ?? []).flatMap(tile => [tile.near, tile.far]), chunk.roofAccent, chunk.casters, chunk.fields];
  const transfer = meshes.flatMap(mesh => mesh ? Object.values(mesh).map(buffer => buffer.buffer) : []);
  self.postMessage({ id: data.id, chunk }, { transfer });
};
