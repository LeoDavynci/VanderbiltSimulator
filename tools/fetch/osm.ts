// Fetch campus OSM data once (Overpass), cache to data/osm/campus.json, print counts.
// Run: npm run data:osm   (delete the cache file to refetch)
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { BBOX } from "./contextBox";

const OUT = "data/osm/campus.json";

const b = `${BBOX.s},${BBOX.w},${BBOX.n},${BBOX.e}`;
const query = `[out:json][timeout:180];
(
  way["building"](${b});
  relation["building"](${b}); // multi-part buildings with courtyards (residential colleges, law school), ways alone miss them
  way["highway"~"footway|path|pedestrian|steps|service|residential|tertiary|secondary|primary|cycleway|living_street"](${b});
  way["leisure"~"park|pitch|garden|playground"](${b});
  way["landuse"~"grass|forest|recreation_ground|meadow"](${b});
  way["barrier"~"wall|fence|retaining_wall"](${b});
  node["natural"="tree"](${b});
  node["entrance"](${b});
  node["amenity"~"bench|bicycle_parking|waste_basket"](${b});
  node["highway"="street_lamp"](${b});
);
out geom;`;

if (!existsSync(OUT)) {
  mkdirSync("data/osm", { recursive: true });
  const res = await fetch(process.env.OVERPASS_URL ?? "https://overpass-api.de/api/interpreter", {
    method: "POST",
    body: new URLSearchParams({ data: query }),
    headers: { "User-Agent": "campus-game-dev/0.1" },
  });
  if (!res.ok) throw new Error(`Overpass ${res.status}: ${await res.text()}`);
  const body = await res.text();
  JSON.parse(body); // some mirrors return an HTML error with status 200, never cache that
  writeFileSync(OUT, body);
}

interface El { type: string; tags?: Record<string, string> }
const { elements } = JSON.parse(readFileSync(OUT, "utf8")) as { elements: El[] };
const tag = (e: El, k: string) => e.tags?.[k];
const buildings = elements.filter((e) => tag(e, "building"));
console.log({
  elements: elements.length,
  buildings: buildings.length,
  buildingsWithHeightOrLevels: buildings.filter((e) => tag(e, "height") || tag(e, "building:levels")).length,
  buildingsNamed: buildings.filter((e) => tag(e, "name")).length,
  footwaysAndPaths: elements.filter((e) => /footway|path|pedestrian|steps|cycleway/.test(tag(e, "highway") ?? "")).length,
  roads: elements.filter((e) => /service|residential|tertiary|secondary|primary|living_street/.test(tag(e, "highway") ?? "")).length,
  trees: elements.filter((e) => tag(e, "natural") === "tree").length,
  entrances: elements.filter((e) => tag(e, "entrance")).length,
  benches: elements.filter((e) => tag(e, "amenity") === "bench").length,
  streetLamps: elements.filter((e) => tag(e, "highway") === "street_lamp").length,
});
console.log("named buildings:", buildings.map((e) => tag(e, "name")).filter(Boolean).sort().join("; "));
