// Check the exact mesh generator used by chunk streaming against every generated building.
import { existsSync, readFileSync } from "node:fs";
import { CONFIG } from "../../src/core/config";
import { emptyMesh, type MeshData } from "../../src/world/buildingGeometry";
import { appendBuildingGeometry, entranceObstacles, type BuildingJson, type SpecJson } from "../../src/world/buildings";
import { decodeChunk, TerrainHeights } from "../../src/world/terrainMath";

const buildings = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as BuildingJson[];
const specs = JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as SpecJson[];
const byId = new Map(specs.map((spec) => [spec.id, spec]));
const buildingIds = new Set(buildings.map((building) => building.id));
const errors: string[] = [];
const terrain = new TerrainHeights();
const manifest = `public${CONFIG.terrain.manifest}`;
const hasTerrain = existsSync(manifest);
if (hasTerrain) {
  const { chunks } = JSON.parse(readFileSync(manifest, "utf8")) as { chunks: { cx: number; cz: number; terrain: string }[] };
  for (const { cx, cz, terrain: file } of chunks) {
    const bytes = readFileSync(`public/world/${file}`);
    terrain.set(cx, cz, decodeChunk(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)));
  }
}
const groundAt = (x: number, z: number) => {
  const y = terrain.heightAt(x, z);
  return Number.isFinite(y) ? y : 0;
};
const neighborAt = entranceObstacles(buildings, byId, groundAt);
if (buildingIds.size !== buildings.length) errors.push("Duplicate building IDs");
if (byId.size !== specs.length) errors.push("Duplicate spec IDs");
for (const id of byId.keys()) if (!buildingIds.has(id)) errors.push(`Unmatched spec: ${id}`);

function checkMesh(mesh: MeshData, colored: boolean): boolean {
  const count = mesh.positions.length / 3;
  return count > 0 && Number.isInteger(count) && mesh.normals.length === count * 3 &&
    mesh.uvs.length === count * 2 && mesh.colors.length === (colored ? count * 4 : 0) &&
    [mesh.positions, mesh.normals, mesh.uvs, mesh.colors].every((values) => values.every(Number.isFinite)) &&
    mesh.indices.length > 0 && mesh.indices.length % 3 === 0 &&
    mesh.indices.every((index) => Number.isInteger(index) && index >= 0 && index < count);
}

let triangles = 0, massing = 0, valid = 0, withDoors = 0, doorCount = 0;
for (const building of buildings) {
  const spec = byId.get(building.id);
  if (!spec) {
    errors.push(`Missing spec: ${building.id}`);
    continue;
  }
  const walls = emptyMesh(), roofs = emptyMesh();
  try {
    const doors = appendBuildingGeometry(walls, roofs, building, spec, groundAt, neighborAt);
    const emptyWalls = Object.values(walls).every((values) => !values.length);
    if (!(checkMesh(walls, false) || emptyWalls) || !checkMesh(roofs, true) ||
        (roofs.glass && !checkMesh(roofs.glass, true)) || (roofs.windows && !checkMesh(roofs.windows, true)) || (roofs.accent && !checkMesh(roofs.accent, true))) {
      errors.push(`Invalid geometry: ${building.id} ${building.name ?? ""}`);
      continue;
    }
    if (!doors.length || doors.some((d) => ![d.x, d.y, d.z, d.nx, d.nz, d.height, d.width].every(Number.isFinite) || d.width <= 0 || d.height <= 0)) {
      errors.push(`No valid entrance on ${building.id} ${building.name ?? ""}`);
    } else {
      const approach = CONFIG.entrances.siting.approach;
      if (doors.some((d) => neighborAt(d.x + approach * d.nx, d.z + approach * d.nz, d.y + d.height / 2, d.building))) {
        errors.push(`Another building blocks the entrance for ${building.id} ${building.name ?? ""}`);
      }
      withDoors++;
      doorCount += doors.length;
    }
    valid++;
    if (spec.massing) massing++;
    triangles += (walls.indices.length + roofs.indices.length + (roofs.glass?.indices.length ?? 0) + (roofs.windows?.indices.length ?? 0) + (roofs.accent?.indices.length ?? 0) + (roofs.near?.indices.length ?? 0)) / 3;
  } catch (error) {
    errors.push(`Mesh generation failed: ${building.id} ${String(error)}`);
  }
}
console.log(`${valid}/${buildings.length} valid meshes (${massing} fitted, ${valid - massing} footprint fallback), ${triangles.toLocaleString()} building triangles across all chunks.`);
console.log(`${withDoors}/${buildings.length} buildings with entrances (${doorCount} doors, ${hasTerrain ? "baked terrain" : "flat test surface"}).`);
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
}
