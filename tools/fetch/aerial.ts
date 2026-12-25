// Fetch the Metro Nashville 2026 aerial for every square that holds a campus GIS bed, once, to data/aerial/<cx>_<cz>.jpg (gitignored, reference only).
// Run: npm run data:aerial
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { toLatLon, toLocal } from "../../shared/coords";
import { inPlayZone } from "../../shared/playZone";
import { AERIAL } from "../build/aerial";

const URL_ = "https://maps.nashville.gov/arcgis/rest/services/Imagery/2026Imagery_WGS84/MapServer/export";
type Ring = [number, number][];
const gis = JSON.parse(readFileSync("data/gis/vanderbilt_campus_geodata.json", "utf8")) as Record<string, { features: { geometry: { type: string; coordinates: unknown } | null }[] }>;
const want = new Set<string>();
const walk = (c: unknown): void => {
  if (!Array.isArray(c)) return;
  if (typeof c[0] !== "number") { c.forEach(walk); return; }
  const [lon, lat] = c as unknown as Ring[number], { x, z } = toLocal({ lat, lon });
  if (inPlayZone(x, z)) want.add(`${Math.floor(x / AERIAL.size)}_${Math.floor(z / AERIAL.size)}`);
};
for (const layer of ["ground_cover", "other_landscape"]) for (const f of gis[layer]!.features) walk(f.geometry?.coordinates);
mkdirSync(AERIAL.dir, { recursive: true });
const mercator = ({ lat, lon }: { lat: number; lon: number }): string => `${(lon * 20037508.342789244) / 180},${(Math.log(Math.tan(((90 + lat) * Math.PI) / 360)) * 20037508.342789244) / Math.PI}`;
const queue = [...want].filter((k) => !existsSync(`${AERIAL.dir}/${k}.jpg`));
console.log(`${want.size} squares, ${queue.length} to fetch`);
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let k = queue.pop(); k; k = queue.pop()) {
    const [i, j] = k.split("_").map(Number) as [number, number], s = AERIAL.size;
    const box = `${mercator(toLatLon({ x: i * s, z: j * s }))},${mercator(toLatLon({ x: (i + 1) * s, z: (j + 1) * s }))}`;
    const res = await fetch(`${URL_}?bbox=${box}&bboxSR=3857&imageSR=3857&size=${AERIAL.px},${AERIAL.px}&format=jpg&f=image`, { signal: AbortSignal.timeout(40_000) });
    if (!res.ok || !res.headers.get("content-type")?.startsWith("image/")) throw new Error(`${k}: ${res.status} ${res.headers.get("content-type")}`);
    writeFileSync(`${AERIAL.dir}/${k}.jpg`, Buffer.from(await res.arrayBuffer()));
  }
}));
