// The GIS outlines in walks.json replace the mapped walks, and now and then they cut a sidewalk beside a street without drawing one in its place. This
// puts the mapped line back there. Safe to run again. Run after build:walks and build:curbside, before build:corners.
import { readFileSync, writeFileSync } from "node:fs";
import { CONFIG } from "../../src/core/config";
import { pointInPolygon } from "../../src/props/streetProps";
import { roadTest } from "../../src/props/roadSurface";
import { missingWalks } from "../../src/props/curbside";
import type { PathJson } from "../../src/world/paths";
import { isStreet } from "../../src/world/fittedPaving";
import { walkTest, type Walks } from "../../src/world/walkShapes";
import type { Pt } from "../../src/world/pathsGeometry";

const W = "public/world/", read = <T>(f: string): T => JSON.parse(readFileSync(`${W}${f}`, "utf8")) as T, G = CONFIG.pathStyle.walkGaps;
const paths = read<PathJson[]>("paths.json"), walks = read<Walks>("walks.json"), homes = read<{ footprint: Pt[] }[]>("buildings.json").map((b) => b.footprint);
const lines = paths.filter((p) => p.kind === "road" && !p.area), road = roadTest(lines), street = roadTest(lines.filter((p) => isStreet(p))), paved = walkTest(walks), areas = paths.filter((p) => p.area && p.kind !== "lawn").map((p) => p.points);
const taken = (x: number, z: number): boolean => road(x, z) || paved(x, z, G.near) || areas.some((a) => pointInPolygon(x, z, a)) || homes.some((h) => pointInPolygon(x, z, h));
let n = 0, m = 0;
for (const p of paths) {
  const kept = walks.lines[p.id]; if (!kept || p.area || p.kind !== "sidewalk") continue;
  const back = missingWalks(p.points, kept, (x, z) => !taken(x, z) && street(x, z, G.beside), G); if (!back.length) continue;
  walks.lines[p.id] = [...kept, ...back]; n += back.length; for (const l of back) for (let i = 1; i < l.length; i++) m += Math.hypot(l[i]![0] - l[i - 1]![0], l[i]![1] - l[i - 1]![1]);
}
writeFileSync(`${W}walks.json`, JSON.stringify(walks));
console.log(`${n} stretches of sidewalk put back, ${Math.round(m)} m`);
