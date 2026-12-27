import { roadTest } from "../props/roadSurface";
import { CONFIG } from "../core/config";
import { pathGeometry, type PathJob, type Item } from "./pathGeometry";
import { TerrainHeights } from "./terrainMath";

let heights: TerrainHeights;
let onRoad: ReturnType<typeof roadTest>;

self.onmessage = ({ data }: MessageEvent<PathJob | { grids: Map<string, Float32Array>; roads: Item[] }>) => {
  if ("grids" in data) {
    heights = new TerrainHeights(data.grids);
    onRoad = roadTest(data.roads, CONFIG.pathStyle.cross.minRoad);
    return;
  }
  const geometry = pathGeometry(data, onRoad, {
    heightAt: (x, z) => heights.heightAt(x, z) || 0,
    meshHeightAt: (x, z) => heights.meshHeightAt(x, z),
  });
  const { tiles, ...whole } = geometry, meshes = [...Object.values(whole), ...(tiles ?? []).flatMap(({ near, far }) => [near, ...far.map(({ mesh }) => mesh)])];
  const transfer = meshes.flatMap(mesh => Object.values(mesh ?? {}).flatMap(v => v ? [v.buffer] : []));
  self.postMessage({ cx: data.cx, cz: data.cz, geometry }, { transfer });
};
