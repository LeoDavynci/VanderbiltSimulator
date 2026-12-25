// Lower Broadway as the player meets it: graded ground, the fitted buildings with their trim, and everything standing on the sidewalks.
import { readFileSync } from "node:fs";
import { BROADWAY_FITS } from "../../shared/broadway/compile";
import { downtown, street } from "../../shared/broadway/frame";
import type { Lot } from "../../shared/broadway/kit";
import { lotPoint, LOTS } from "../../shared/broadway/lots";
import { BOLLARDS, broadwayTrees, LANTERNS, place } from "../../shared/broadway/street";
import { CONFIG } from "../../src/core/config";
import { emptyMesh, type MeshData } from "../../src/world/buildingGeometry";
import { terrainSurfaceAt } from "../../src/world/buildingFacadeGrade";
import { featureWindowFace } from "../../src/world/buildingCollegiate";
import type { BuildingEntrance } from "../../src/world/buildingEntrances";
import { doorOpening, openingsOverlap, windowAgainstCorner, windowBeyondWall } from "../../src/world/buildingFacadeOpenings";
import { volumeRing } from "../../src/world/buildingMassing";
import { appendBuildingGeometry, entranceObstacles, type BuildingJson, type SpecJson } from "../../src/world/buildings";
import { streetMeshes } from "../../src/world/broadwayStreet";
import { gradeToPaths, type GradePath } from "../../src/world/pathGrading";
import { decodeChunk, TerrainHeights } from "../../src/world/terrainMath";
import type { Area, Post } from "../../tools/validate/walkAudit";

type P = [number, number];
const json = <T>(file: string): T => JSON.parse(readFileSync(`public/world/${file}`, "utf8")) as T;
const terrain = new TerrainHeights();
export const chunks = json<{ chunks: { cx: number; cz: number; terrain: string }[] }>("terrain.json").chunks.filter((c) => c.cx > 12);
for (const { cx, cz, terrain: file } of chunks) { const b = readFileSync(`public/world/${file}`); terrain.set(cx, cz, decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))); }
export const paths = json<(GradePath & { area?: boolean })[]>("paths.json").filter((p) => downtown(p.points[0]![0]));
gradeToPaths(terrain, paths, { ...CONFIG.terrain.pathGrade, skip: () => false });
export const groundAt = (x: number, z: number): number => terrainSurfaceAt((a, b) => { const y = terrain.heightAt(a, b); return Number.isFinite(y) ? y : 0; }, x, z);

export const buildings = json<BuildingJson[]>("buildings.json").filter((b) => downtown(b.footprint[0]![0]));
export const specs = new Map(json<SpecJson[]>("building-specs.json").map((s) => [s.id, s]));
const near = entranceObstacles(buildings, specs, groundAt), built = new Map<string, { meshes: MeshData[]; doors: BuildingEntrance[] }>();
export function site(id: string): { meshes: MeshData[]; doors: BuildingEntrance[] } {
  if (!built.has(id)) {
    const walls = emptyMesh(), roofs = emptyMesh(), doors = appendBuildingGeometry(walls, roofs, buildings.find((q) => q.id === id)!, specs.get(id)!, groundAt, near);
    built.set(id, { meshes: [walls, roofs, ...(roofs.glass ? [roofs.glass] : [])], doors });
  }
  return built.get(id)!;
}
export const furniture: MeshData[] = [...streetMeshes(groundAt).values()].map((g) => g.data);
export function posts({ x0, x1, z0, z1 }: Area): Post[] {
  const on = (x: number, z: number): boolean => x > x0 && x < x1 && z > z0 && z < z1, C = CONFIG.colliders;
  return [
    ...LANTERNS.map((l) => ({ ...place(l), r: 0.2, h: 4.6 })), ...BOLLARDS.map((l) => ({ ...place(l), r: 0.12, h: 1 })),
    ...broadwayTrees().map((t) => ({ x: t.x, z: t.z, r: Math.min(C.trunkMax, Math.max(C.trunkMin, t.crownRadius * CONFIG.trees.sizeMul * C.trunkFrac)), h: 4 })),
  ].filter((p) => on(p.x, p.z)).map(({ x, z, r, h }) => ({ x, z, r, h, y0: groundAt(x, z) }));
}
/** World position of a lot point: x from the left edge of its front, `back` meters behind the wall (negative: on the sidewalk). */
export const lotAt = (l: Lot, x: number, back: number): P => street(...lotPoint(l, x, back));

/** Windows of a lot that the building code would leave out: over a door, another window, a corner or the end of a wall. */
export function lostWindows(id: string): string[] {
  const m = BROADWAY_FITS[id]!.massing!, vols = m.volumes.map((v) => ({ ring: volumeRing(m.grid, v), foot: v.y0 ?? -3, top: v.eave })) as unknown as Parameters<typeof windowBeyondWall>[1];
  const doors = (m.doors ?? []).map((d) => doorOpening({ ...featureWindowFace(m.grid, d as never, 0), width: d.width, height: d.height, storefront: d.storefront } as unknown as BuildingEntrance));
  const faces = (m.featureWindows ?? []).map((w) => featureWindowFace(m.grid, w, 0)).sort((a, b) => b.width * b.height - a.width * a.height), kept: typeof faces = [], lost: string[] = [];
  for (const f of faces) {
    if (doors.some((o) => openingsOverlap(f, o)) || kept.some((o) => openingsOverlap(f, o)) || windowBeyondWall(f, vols) || windowAgainstCorner(f, vols, 0.19)) lost.push(`${f.width.toFixed(1)} m wide at ${f.y.toFixed(1)} m`);
    else kept.push(f);
  }
  return lost;
}
export { LOTS };
