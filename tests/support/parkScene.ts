// The solid geometry of Centennial Park as the player meets it: buildings, monuments, planters and round obstacles on the baked terrain.
import { readFileSync } from "node:fs";
import { MONUMENTS, parkBenches, parkTrees } from "../../shared/centennialPark";
import { CONFIG } from "../../src/core/config";
import { emptyMesh, type MeshData } from "../../src/world/buildingGeometry";
import { terrainSurfaceAt } from "../../src/world/buildingFacadeGrade";
import type { BuildingEntrance } from "../../src/world/buildingEntrances";
import { appendBuildingGeometry, entranceObstacles, type BuildingJson, type SpecJson } from "../../src/world/buildings";
import { monumentParts } from "../../src/world/centennialMonuments";
import { decodeChunk, TerrainHeights } from "../../src/world/terrainMath";
import type { Area, Post } from "../../tools/validate/walkAudit";

const json = <T>(file: string): T => JSON.parse(readFileSync(`public/world/${file}`, "utf8")) as T;
const terrain = new TerrainHeights();
for (const { cx, cz, terrain: file } of json<{ chunks: { cx: number; cz: number; terrain: string }[] }>("terrain.json").chunks) {
  const bytes = readFileSync(`public/world/${file}`);
  terrain.set(cx, cz, decodeChunk(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)));
}
export const groundAt = (x: number, z: number): number => terrainSurfaceAt((a, b) => { const y = terrain.heightAt(a, b); return Number.isFinite(y) ? y : 0; }, x, z);

const buildings = json<BuildingJson[]>("buildings.json"), specs = new Map(json<SpecJson[]>("building-specs.json").map((s) => [s.id, s]));
/** Whether another building fills a point in the air. */
export const near = entranceObstacles(buildings, specs, groundAt);

export interface Site { meshes: MeshData[]; doors: BuildingEntrance[] }
/** Collision meshes and doors of one building: walls, roofs and glass, never the draw-only layers. */
export function buildingSite(id: string): Site {
  const b = buildings.find((q) => q.id === id)!, walls = emptyMesh(), roofs = emptyMesh();
  const doors = appendBuildingGeometry(walls, roofs, b, specs.get(id)!, groundAt, near);
  return { meshes: [walls, roofs, ...(roofs.glass ? [roofs.glass] : [])], doors };
}

/** Round obstacles near an area: benches and the trunks of the trees planted for the park. */
export function posts({ x0, x1, z0, z1 }: Area): Post[] {
  const C = CONFIG.colliders, inside = ({ x, z }: { x: number; z: number }): boolean => x > x0 && x < x1 && z > z0 && z < z1;
  return [
    ...parkBenches().filter(inside).map(({ x, z }) => ({ x, z, r: C.benchR, y0: groundAt(x, z), h: C.benchH })),
    ...parkTrees().filter(inside).map(({ x, z, crownRadius }) => ({ x, z, r: Math.min(C.trunkMax, Math.max(C.trunkMin, crownRadius * CONFIG.trees.sizeMul * C.trunkFrac)), y0: groundAt(x, z), h: 4 })),
  ];
}
export const monumentMeshes = (): MeshData[] => MONUMENTS.map((m) => monumentParts(m, groundAt).solid);
