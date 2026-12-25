// Fetch the tall buildings of Midtown, the Gulch and downtown once from Overpass, with their mapped heights, for the filming skyline.
// Run: npx tsx tools/fetch/skyline.ts   (delete data/osm/skyline.json to refetch). Then: npx tsx tools/build/skyline.ts
import { existsSync, mkdirSync, writeFileSync } from "node:fs";

const OUT = "data/osm/skyline.json";
const b = "36.140,-86.800,36.172,-86.766";
const tall = [`["building"]["height"~"^([3-9][0-9]|[1-9][0-9][0-9])([.m ]|$)"]`, `["building"]["building:levels"~"^([8-9]|[1-9][0-9])$"]`, `["building:part"]["height"~"^([3-9][0-9]|[1-9][0-9][0-9])([.m ]|$)"]`, `["building:part"]["building:levels"~"^([8-9]|[1-9][0-9])$"]`];
const query = `[out:json][timeout:180];(${tall.flatMap((t) => [`way${t}(${b});`, `relation${t}(${b});`]).join("")});out geom;`;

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
