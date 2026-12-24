// Fetch road controls and tags once, cache them in data/roads/. Run: npm run data:roads   (delete a file to refetch it)
// OpenStreetMap: signals, stops, crossings, road tags, turn bans. Metro Nashville: signal list, street centerlines. TDOT: daily traffic.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { BBOX } from "./contextBox";

const DIR = "data/roads";
const b = `${BBOX.s},${BBOX.w},${BBOX.n},${BBOX.e}`;
const OVERPASS = `[out:json][timeout:180];
(
  node["highway"~"^(traffic_signals|stop|give_way|crossing|bus_stop)$"](${b});
  way["highway"~"^(motorway|trunk|primary|secondary|tertiary|residential|unclassified|service|living_street)(_link)?$"](${b});
  relation["type"="restriction"](${b});
);
out body geom;`;
const METRO = "https://services2.arcgis.com/HdTo6HJqh92wn4D8/arcgis/rest/services";
const TDOT = "https://services2.arcgis.com/nf3p7v7Zy4fTOh6M/arcgis/rest/services";
const LAYERS = {
  "metro-signals": `${METRO}/Choose_How_You_Move_Data_Public_View/FeatureServer/1`,
  "metro-centerlines": `${METRO}/Street_Centerlines_view/FeatureServer/0`,
  "tdot-traffic": `${TDOT}/Traffic_Lines/FeatureServer/0`,
};
const headers = { "User-Agent": "osm-data-fetch/1.0" };

/** Saves a reply only once it parses and holds data, since servers send errors with status 200. */
async function save(name: string, load: () => Promise<Response>, count: (body: Record<string, unknown[] | undefined>) => number): Promise<void> {
  const out = `${DIR}/${name}.json`;
  if (!existsSync(out)) {
    const res = await load(), body = await res.text();
    if (!res.ok || !count(JSON.parse(body) as Record<string, unknown[] | undefined>)) throw new Error(`${name} ${res.status}: ${body.slice(0, 300)}`);
    writeFileSync(out, body);
  }
  console.log(name, count(JSON.parse(readFileSync(out, "utf8")) as Record<string, unknown[] | undefined>));
}

mkdirSync(DIR, { recursive: true });
await save("osm", () => fetch(process.env.OVERPASS_URL ?? "https://overpass-api.de/api/interpreter", { method: "POST", body: new URLSearchParams({ data: OVERPASS }), headers }), (j) => j.elements?.length ?? 0);
for (const [name, url] of Object.entries(LAYERS)) {
  const q = new URLSearchParams({ where: "1=1", geometry: `${BBOX.w},${BBOX.s},${BBOX.e},${BBOX.n}`, geometryType: "esriGeometryEnvelope", inSR: "4326", outSR: "4326", outFields: "*", f: "geojson" });
  await save(name, () => fetch(`${url}/query?${q}`, { headers }), (j) => j.features?.length ?? 0);
}
