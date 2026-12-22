// Lists every place on the map where building geometry can z fight, from the same generator the game streams, with no
// rendering. Covers buildings and their own pavements and patios, not the terrain, public paths, roads or grass.
//   NODE_OPTIONS=--max-old-space-size=8192 npx tsx tools/zfight/detect.ts [out.json]
// A hit is two overlapping faces in one plane that look different and are not buried inside a building or the ground.
import { readFileSync, writeFileSync } from "node:fs";
import { CONFIG } from "../../src/core/config";
import { emptyMesh, type MeshData } from "../../src/world/buildingGeometry";
import { appendBuildingGeometry, entranceObstacles, type BuildingJson, type SpecJson } from "../../src/world/buildings";
import { facadeId, facadeKey, type FacadeKey } from "../../src/world/facadeKeys";
import { decodeChunk, TerrainHeights } from "../../src/world/terrainMath";
import { findOverlaps, type Tri, type V3 } from "./overlap";

const GAP = 0.006, MIN_AREA = 0.05, UV_TOLERANCE = 0.02, PROBE = 0.05; // m, m2, tiles, m

const buildings = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as BuildingJson[];
const specs = new Map((JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as SpecJson[]).map((s) => [s.id, s]));
const terrain = new TerrainHeights();
const manifest = JSON.parse(readFileSync(`public${CONFIG.terrain.manifest}`, "utf8")) as { chunks: { cx: number; cz: number; terrain: string }[] };
for (const { cx, cz, terrain: file } of manifest.chunks) {
  const bytes = readFileSync(`public/world/${file}`);
  terrain.set(cx, cz, decodeChunk(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)));
}
const groundAt = (x: number, z: number) => {
  const y = terrain.heightAt(x, z);
  return Number.isFinite(y) ? y : 0;
};
const neighborAt = entranceObstacles(buildings, specs, groundAt);

const tris: Tri[] = [];
function collect(mesh: MeshData | undefined, material: string, owner: string): void {
  if (!mesh) return;
  const { positions: P, normals: N, uvs: U, colors: C, indices } = mesh;
  const textured = material !== "roof" && material !== "accent"; // those two materials have no texture, so only color shows
  for (let f = 0; f < indices.length; f += 3) {
    const ids = [indices[f]!, indices[f + 1]!, indices[f + 2]!] as const;
    const i = ids[0];
    const color = C.length ? [0, 1, 2].map((k) => C[i * 4 + k]!.toFixed(2)).join(",") : "";
    tris.push({
      p: ids.map((v) => [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!]) as unknown as Tri["p"],
      uv: ids.map((v) => (textured ? [U[v * 2]!, U[v * 2 + 1]!] : [0, 0])) as unknown as Tri["uv"],
      n: [N[i * 3]!, N[i * 3 + 1]!, N[i * 3 + 2]!],
      look: `${material} ${color}`.trim(), owner,
    });
  }
}

for (const b of buildings) {
  const spec = specs.get(b.id), roofs = emptyMesh();
  const walls = new Map<string, MeshData>();
  const wallFor = (key: FacadeKey): MeshData => {
    let mesh = walls.get(facadeId(key));
    if (!mesh) walls.set(facadeId(key), (mesh = emptyMesh()));
    return mesh;
  };
  appendBuildingGeometry(wallFor(facadeKey(spec?.wall ?? "brick_red", spec?.trim ?? "limestone", spec?.family)), roofs, b, spec, groundAt, neighborAt, wallFor);
  for (const [id, mesh] of walls) collect(mesh, id, b.id);
  collect(roofs, "roof", b.id);
  collect(roofs.detail, "detail", b.id);
  collect(roofs.accent, "accent", b.id);
  collect(roofs.glass, "glass", b.id);
}

/** Seen only if the space just in front of the face is open: not inside a building, not under the ground, not facing down. */
const visible = (at: V3, n: V3): boolean => {
  const x = at[0] + n[0] * PROBE, y = at[1] + n[1] * PROBE, z = at[2] + n[2] * PROBE;
  return n[1] > -0.5 && y > groundAt(x, z) && !neighborAt(x, z, y, "");
};

const hits = findOverlaps(tris, { gap: GAP, minArea: MIN_AREA, uvTolerance: UV_TOLERANCE }).filter((h) => visible(h.at, h.a.n));
const names = new Map(buildings.map((b) => [b.id, b.name ?? b.id]));
const byPair = new Map<string, { buildings: string[]; area: number; count: number; looks: Map<string, number>; at: V3; facing: V3; largest: number }>();
for (const h of hits) {
  const pair = [...new Set([h.a.owner, h.b.owner])].sort();
  const key = pair.join("|");
  let row = byPair.get(key);
  if (!row) byPair.set(key, (row = { buildings: pair.map((id) => names.get(id)!), area: 0, count: 0, looks: new Map(), at: h.at, facing: h.a.n, largest: 0 }));
  row.area += h.area;
  row.count++;
  const look = [h.a.look, h.b.look].sort().join(" / ");
  row.looks.set(look, (row.looks.get(look) ?? 0) + h.area);
  if (h.area > row.largest) { row.largest = h.area; row.at = h.at; row.facing = h.a.n; }
}
const rows = [...byPair.values()].sort((a, b) => b.area - a.area).map((r) => ({
  buildings: r.buildings, area: +r.area.toFixed(1), faces: r.count, at: r.at.map((v) => +v.toFixed(1)), facing: r.facing.map((v) => +v.toFixed(2)),
  looks: [...r.looks].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([look, area]) => `${look}: ${area.toFixed(1)} m2`),
}));
writeFileSync(process.argv[2] ?? "zfight.json", JSON.stringify(rows, null, 1));
console.log(`${buildings.length} buildings, ${tris.length.toLocaleString()} triangles, ${hits.length} overlapping face pairs, ${rows.length} places, ${rows.reduce((s, r) => s + r.area, 0).toFixed(0)} m2`);
for (const r of rows.slice(0, 25)) console.log(`${r.area} m2  ${r.buildings.join(" + ")}  at ${r.at.join(", ")}  ${r.looks[0]}`);
