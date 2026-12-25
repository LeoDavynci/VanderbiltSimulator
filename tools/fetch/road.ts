// Map data round the road to Lower Broadway (shared/broadwayRoad.ts), fetched once from Overpass into data/osm/road.json.
// Run: npx tsx tools/fetch/road.ts   (delete the file to refetch). Then: npm run build:road
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

const OUT = "data/osm/road.json";
const b = "36.149,-86.799,36.163,-86.779";
const query = `[out:json][timeout:180];(way["building"](${b});relation["building"](${b});way["highway"~"footway|path|pedestrian|steps|service|residential|tertiary|secondary|primary|cycleway|living_street"](${b}););out body geom;`;

if (existsSync(OUT)) console.log(`${OUT} exists, delete it to refetch`);
else {
  mkdirSync("data/osm", { recursive: true });
  const res = await fetch(process.env.OVERPASS_URL ?? "https://overpass-api.de/api/interpreter", { method: "POST", body: new URLSearchParams({ data: query }), headers: { "User-Agent": "campus-game-dev/0.1" } });
  if (!res.ok) throw new Error(`Overpass ${res.status}: ${(await res.text()).slice(0, 120)}`);
  const body = await res.text();
  JSON.parse(body); // never cache an HTML error page
  writeFileSync(OUT, body);
  console.log(`wrote ${OUT}, ${(body.length / 1e6).toFixed(1)} MB`);
}
