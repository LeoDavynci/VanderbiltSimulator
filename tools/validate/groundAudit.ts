// Finds ground that is drawn twice: a public walk or road with a building's own surface lying on it, whatever part drew that surface. Reads the finished
// building geometry, so paving, painted lots, slabs and one-off site parts all show up. Run: npm run audit:ground [out.json]
import { readFileSync, writeFileSync } from "node:fs";
import { inPlayZone } from "../../shared/playZone";
import { CONFIG } from "../../src/core/config";
import { emptyMesh, type MeshData } from "../../src/world/buildingGeometry";
import { appendBuildingGeometry, entranceObstacles, type BuildingJson, type SpecJson } from "../../src/world/buildings";
import { fittedPaving } from "../../src/world/fittedPaving";
import { inArea, type GroundArea } from "../../src/world/groundCover";
import { outlines, strips, type Walks } from "../../src/world/walkShapes";
import { fittedTerracePaths, type PathJson } from "../../src/world/paths";
import { indexSurfaces, surfaceLayout } from "../../src/world/surfaceLayout";
import { gameTerrain } from "../gameTerrain";

const CELL = 0.5, HIGH = 0.35, LOW = -0.02, LEAST = 2; // m, and the smallest overlap reported in square meters
const PUBLIC = new Set(["sidewalk", "concrete", "road", "steps", "pavers", "brick", "aggregate"]);
const read = <T>(file: string): T => JSON.parse(readFileSync(`public/world/${file}`, "utf8")) as T;

const terrain = gameTerrain(), heightAt = (x: number, z: number): number => terrain.heightAt(x, z) || 0;
const buildings = read<BuildingJson[]>("buildings.json"), specs = new Map(read<SpecJson[]>("building-specs.json").map((s) => [s.id, s]));
const key = (i: number, j: number): number => (i + 20000) * 40000 + j + 20000;

/** Every cell whose middle the area covers. */
function cells(area: GroundArea, visit: (k: number, x: number, z: number) => void): void {
  const ring = area.rings[0]!, xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
  for (let i = Math.floor(Math.min(...xs) / CELL); i * CELL <= Math.max(...xs); i++) for (let j = Math.floor(Math.min(...zs) / CELL); j * CELL <= Math.max(...zs); j++) {
    const x = (i + 0.5) * CELL, z = (j + 0.5) * CELL;
    if (inArea(x, z, area)) visit(key(i, j), x, z);
  }
}

const walks = read<Walks>("walks.json"), open = new Map<number, string>(); // public paving by cell
const index = indexSurfaces([...strips(read<PathJson[]>("paths.json").flatMap(fittedTerracePaths), walks), ...outlines(walks), ...fittedPaving(specs.values())], read<GroundArea[]>("ground.json"));
for (const [chunk, areas] of index) {
  const [cx, cz] = chunk.split(",").map(Number) as [number, number];
  for (const a of surfaceLayout(areas, cx, cz).result) if (PUBLIC.has(a.kind)) cells(a, (k, x, z) => { if (inPlayZone(x, z)) open.set(k, a.kind); });
}
for (const b of buildings) cells({ kind: "", rings: [b.footprint] }, (k) => open.delete(k));

const tones = Object.entries(CONFIG.massing.tones).map(([name, c]) => [name, c.slice(0, 3).map((v) => v.toFixed(2)).join()] as const);
const nameOf = (c: string): string => tones.filter(([, t]) => t === c).slice(0, 3).map(([n]) => n).join("/") || c;
const neighborAt = entranceObstacles(buildings, specs, heightAt);
const rows: { building: string; id: string; look: string; on: string; area: number; step: number; at: [number, number] }[] = [];
for (const b of buildings) {
  const walls = emptyMesh(), roofs = emptyMesh();
  appendBuildingGeometry(walls, roofs, b, specs.get(b.id), heightAt, neighborAt, () => walls);
  const found = new Map<string, Map<number, { x: number; z: number; h: number }>>();
  for (const m of [roofs, roofs.detail] as (MeshData | undefined)[]) for (let f = 0; m && f < m.indices.length; f += 3) {
    const v = [0, 1, 2].map((n) => m.indices[f + n]!), [a, q, c] = v.map((n) => [m.positions[n * 3]!, m.positions[n * 3 + 1]!, m.positions[n * 3 + 2]!]) as [number[], number[], number[]];
    if (m.normals[v[0]! * 3 + 1]! < 0.7) continue;
    const x0 = Math.min(a[0]!, q[0]!, c[0]!), x1 = Math.max(a[0]!, q[0]!, c[0]!), z0 = Math.min(a[2]!, q[2]!, c[2]!), z1 = Math.max(a[2]!, q[2]!, c[2]!);
    const d = (q[2]! - c[2]!) * (a[0]! - c[0]!) + (c[0]! - q[0]!) * (a[2]! - c[2]!);
    if (Math.abs(d) < 1e-9) continue;
    for (let i = Math.floor(x0 / CELL - 0.5); (i + 0.5) * CELL <= x1; i++) for (let j = Math.floor(z0 / CELL - 0.5); (j + 0.5) * CELL <= z1; j++) {
      const k = key(i, j), on = open.get(k);
      if (!on) continue;
      const x = (i + 0.5) * CELL, z = (j + 0.5) * CELL;
      const s = ((q[2]! - c[2]!) * (x - c[0]!) + (c[0]! - q[0]!) * (z - c[2]!)) / d, t = ((c[2]! - a[2]!) * (x - c[0]!) + (a[0]! - c[0]!) * (z - c[2]!)) / d;
      if (s < 0 || t < 0 || s + t > 1) continue;
      const h = s * a[1]! + t * q[1]! + (1 - s - t) * c[1]! - heightAt(x, z);
      if (h < LOW || h > HIGH) continue;
      const look = `${[0, 1, 2].map((n) => m.colors[v[0]! * 4 + n]!.toFixed(2)).join()}|${on}`;
      if (!found.has(look)) found.set(look, new Map());
      found.get(look)!.set(k, { x, z, h });
    }
  }
  for (const [look, spots] of found) {
    const area = spots.size * CELL * CELL, list = [...spots.values()];
    if (area < LEAST) continue;
    const [color, on] = look.split("|") as [string, string], middle = list[Math.floor(list.length / 2)]!;
    rows.push({ building: b.name ?? b.id, id: b.id, look: nameOf(color), on, area: +area.toFixed(1), step: +(list.reduce((s, p) => s + p.h, 0) / list.length - CONFIG.paths.heights.sidewalk).toFixed(2), at: [+middle.x.toFixed(0), +middle.z.toFixed(0)] });
  }
}
rows.sort((a, b) => b.area - a.area);
if (process.argv[2]) writeFileSync(process.argv[2], JSON.stringify(rows, null, 1));
console.log(`${rows.length} places on ${new Set(rows.map((r) => r.id)).size} buildings, ${rows.reduce((s, r) => s + r.area, 0).toFixed(0)} m2 drawn twice`);
for (const r of rows.slice(0, 60)) console.log(`${String(r.area).padStart(7)} m2  ${r.building}: ${r.look} on ${r.on}, ${r.step} m up, at ${r.at.join(", ")}`);
