// data/osm/context.json -> public/world/map-context.json: the wider area drawn faded behind the full map. Run: npx tsx tools/build/mapContext.ts
// Compact on purpose: whole meters, no tags except what the map draws. It is only fetched when the map opens.
import { readFileSync, writeFileSync } from "node:fs";
import { toLocal } from "../../shared/coords";
import { CONTEXT_BBOX } from "../fetch/contextBox";
import type { MapContextJson } from "../../src/ui/mapContextTypes";

interface Way { type: string; id: number; tags?: Record<string, string>; geometry?: { lat: number; lon: number }[]; lat?: number; lon?: number }
const { elements } = JSON.parse(readFileSync("data/osm/context.json", "utf8")) as { elements: Way[] };

const flat = (g: { lat: number; lon: number }[]): number[] => g.flatMap((p) => { const l = toLocal(p); return [Math.round(l.x), Math.round(l.z)]; });
const area = (f: number[]): number => { let a = 0; for (let i = 0; i < f.length; i += 2) { const j = (i + 2) % f.length; a += f[i]! * f[j + 1]! - f[j]! * f[i + 1]!; } return Math.abs(a) / 2; };
const center = (f: number[]): [number, number] => { let x = 0, z = 0; for (let i = 0; i < f.length; i += 2) { x += f[i]!; z += f[i + 1]!; } return [Math.round(x / (f.length / 2)), Math.round(z / (f.length / 2))]; };
const ROAD_CLASS: Record<string, number> = { motorway: 3, motorway_link: 3, trunk: 3, trunk_link: 3, primary: 2, primary_link: 2, secondary: 1, secondary_link: 1, tertiary: 1, tertiary_link: 1, residential: 0, unclassified: 0 };

const sw = toLocal({ lat: CONTEXT_BBOX.s, lon: CONTEXT_BBOX.w }), ne = toLocal({ lat: CONTEXT_BBOX.n, lon: CONTEXT_BBOX.e });
const out: MapContextJson = { bounds: { minX: Math.round(sw.x), maxX: Math.round(ne.x), minZ: Math.round(sw.z), maxZ: Math.round(ne.z) }, buildings: [], roads: [], parks: [], water: [], rails: [], labels: [] };
for (const e of elements) {
  const t = e.tags ?? {};
  if (e.type === "node" && e.lat !== undefined && t.name) { const l = toLocal({ lat: e.lat, lon: e.lon! }); out.labels.push({ name: t.name, x: Math.round(l.x), z: Math.round(l.z), kind: "area" }); continue; }
  if (!e.geometry || e.geometry.length < 2) continue;
  const f = flat(e.geometry);
  if (t.building) { if (f.length >= 6) out.buildings.push(f); }
  else if (t.highway) out.roads.push({ k: ROAD_CLASS[t.highway] ?? 0, p: f });
  else if (t.railway) out.rails.push(f);
  else if (t.natural === "water" || t.waterway === "riverbank") { if (f.length >= 6) out.water.push(f); }
  else if (t.waterway) out.water.push(f); // creeks are open lines; the map strokes those
  else if (t.leisure || t.landuse || t.natural === "wood") {
    if (f.length < 6) continue;
    out.parks.push(f);
    const a = area(f);
    if (t.name && t.leisure === "park" && a > 40000) { const [x, z] = center(f); out.labels.push({ name: t.name, x, z, kind: "park" }); }
  }
}
// Neighborhoods are hand placed: OSM has no place nodes in this box.
for (const [name, lat, lon] of [["Downtown Nashville", 36.1622, -86.7785], ["Music Row", 36.1505, -86.7925], ["The Gulch", 36.1535, -86.7880], ["Midtown", 36.1510, -86.8000], ["Hillsboro Village", 36.1365, -86.7985], ["Elliston Place", 36.1520, -86.7990]] as const) { const l = toLocal({ lat, lon }); out.labels.push({ name, x: Math.round(l.x), z: Math.round(l.z), kind: "area" }); }
writeFileSync("public/world/map-context.json", JSON.stringify(out));
console.log({ buildings: out.buildings.length, roads: out.roads.length, parks: out.parks.length, water: out.water.length, rails: out.rails.length, labels: out.labels.map((l) => l.name) });
