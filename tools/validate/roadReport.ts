// public/world/roads.json -> docs/road-report.md: every junction and road on the map, for a person to read through. Run: npm run report:roads
import { readFileSync, writeFileSync } from "node:fs";
import { toLatLon } from "../../shared/coords";
import { JUNCTION_FIXES, UNSURE } from "../../shared/roadControls";
import type { Control, RoadsJson } from "../../shared/roads";

const near = (a: readonly [number, number], j: { x: number; z: number }): boolean => Math.hypot(a[0] - j.x, a[1] - j.z) < 20;
const { ways, junctions } = JSON.parse(readFileSync("public/world/roads.json", "utf8")) as RoadsJson;
const drawn = (JSON.parse(readFileSync("public/world/paths.json", "utf8")) as { id: string; kind: string; area?: boolean; width: number }[]).filter((p) => p.kind === "road" && !p.area);
const count = (c: Control): number => junctions.filter((j) => j.control === c).length;
const WORDS: Record<Control, string> = { signal: "traffic light", allWay: "stop, all ways", stop: "stop, side street", none: "nothing" };
const compass = (yaw: number): string => ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(((yaw + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 4)) % 8]!;

const rows = junctions.map((j) => {
  const { lat, lon } = toLatLon({ x: j.x, z: j.z }), why = [JUNCTION_FIXES.find((f) => near(f.at, j))?.why, UNSURE.filter((u) => near(u.at, j)).map((u) => `**not certain**: ${u.why}`)[0]].filter(Boolean).join("; ");
  const arms = j.arms.map((a) => `${compass(a.yaw)} ${a.lanes}${a.left ? ` (${a.left} left)` : ""}${a.stops && j.control === "stop" ? " stops" : ""}`).join(", ");
  return `| [${j.name}](https://www.openstreetmap.org/?mlat=${lat.toFixed(5)}&mlon=${lon.toFixed(5)}#map=19/${lat.toFixed(5)}/${lon.toFixed(5)}) | ${WORDS[j.control]} | ${arms} | ${j.source} | ${why} |`;
}).sort();
const named = new Map<string, { n: number; lanes: Set<string>; mph: Set<string>; cars: number }>();
let plain = 0;
for (const p of drawn) {
  const w = ways[p.id];
  if (!w?.name) { plain++; continue; }
  const g = named.get(w.name) ?? { n: 0, lanes: new Set(), mph: new Set(), cars: 0 };
  g.n++;
  g.lanes.add(w.lanes[0] && w.lanes[1] ? `${Math.min(...w.lanes)}+${Math.max(...w.lanes)}${w.center ? "+turn" : ""}` : `one-way ${w.lanes[0] + w.lanes[1]}`);
  g.mph.add(`${w.mph}${w.posted ? "" : "*"}`);
  g.cars = Math.max(g.cars, w.cars ?? 0);
  named.set(w.name, g);
}
writeFileSync("docs/road-report.md", `# Road report

Written by \`npm run report:roads\`. ${junctions.length} junctions: ${count("signal")} traffic lights, ${count("allWay")} all-way stops, ${count("stop")} side-street stops, ${count("none")} with nothing.

Where it comes from: \`city\` is Metro Nashville's signal list, \`osm\` is OpenStreetMap, \`aerial\` was read off the city's 2026 aerial photo,
\`rule\` is worked out from the road classes (the smaller street stops) and was compared with the aerial.
Lanes are those arriving at the corner, with the direction the driver is heading.

| Junction | Control | Lanes arriving | Source | Notes |
|---|---|---|---|---|
${rows.join("\n")}

## Streets

Lanes are each way. Limits marked * are the usual one for that kind of street, not a posted one, and get no sign. Cars a day is the state's count.
The map also has ${plain} unnamed roads (parking lanes, alleys and driveways), which have no controls or signs.

| Street | Pieces | Lanes | Limit (mph) | Cars a day |
|---|---|---|---|---|
${[...named].sort(([a], [b]) => a.localeCompare(b)).map(([name, g]) => `| ${name} | ${g.n} | ${[...g.lanes].join(", ")} | ${[...g.mph].join(", ")} | ${g.cars || ""} |`).join("\n")}
`);
console.log(`docs/road-report.md: ${junctions.length} junctions, ${named.size} streets`);
