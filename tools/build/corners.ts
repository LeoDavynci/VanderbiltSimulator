// Paves the street corners at the traffic lights, in public/world/paths.json as curbcorner/N. Safe to run again. Run after build:curbside and
// build:parking, then tools/build/settle.ts: npm run build:corners.
import { readFileSync, writeFileSync } from "node:fs";
import { inPlayZone } from "../../shared/playZone";
import { cornerPads, type CornerJunction, type CornerWay } from "../../src/props/cornerPads";
import { taperRoads } from "../../src/props/roadTaper";
import type { PathJson } from "../../src/world/paths";
import { outlines, strips, type Walks } from "../../src/world/walkShapes";
import type { Pt } from "../../src/world/pathsGeometry";
import { CONFIG } from "../../src/core/config";

const W = "public/world/", read = <T>(f: string): T => JSON.parse(readFileSync(`${W}${f}`, "utf8")) as T, REACH = 60, NEAR = 42;
const paths = read<PathJson[]>("paths.json").filter((p) => !p.id.startsWith("curbcorner/")), walks = read<Walks>("walks.json"), homes = read<{ footprint: Pt[] }[]>("buildings.json").map((b) => b.footprint);
const all: CornerWay[] = [...taperRoads(strips(paths, walks)), ...outlines(walks)];
const box = (p: readonly Pt[]): readonly number[] => [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0])), Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))];
const boxed = all.map((w) => ({ w, b: box(w.points) })), pit = CONFIG.pathStyle.corners.pitM / 2, trees = read<{ trees: { x: number; z: number }[] }>("trees.json").trees.map(({ x, z }): Pt[] => [[x - pit, z - pit], [x + pit, z - pit], [x + pit, z + pit], [x - pit, z + pit]]);
const walls = [...homes, ...trees].map((h) => ({ h, b: box(h) })); // a tree keeps its square of open ground
const near = (b: readonly number[], x: number, z: number): boolean => b[0]! < x + REACH && b[1]! > x - REACH && b[2]! < z + REACH && b[3]! > z - REACH;
const { junctions, crossings } = read<{ junctions: (CornerJunction & { control: string })[]; crossings: Pt[] }>("roads.json"), lit = junctions.filter((j) => j.control === "signal" && inPlayZone(j.x, j.z)).map((j) => ({ ...j, landings: [] as Pt[] }));
for (const c of crossings) { // each goes with the closest light, so none is paved twice
  const far = (j: CornerJunction): number => Math.hypot(j.x - c[0], j.z - c[1]), j = lit.reduce((a, b) => (far(b) < far(a) ? b : a)); if (far(j) < NEAR) j.landings.push(c);
}
const pads = lit.flatMap((j) => cornerPads(j, boxed.filter((e) => near(e.b, j.x, j.z)).map((e) => e.w), walls.filter((e) => near(e.b, j.x, j.z)).map((e) => e.h)));
writeFileSync(`${W}paths.json`, JSON.stringify([...paths, ...pads.map(({ points, holes }, i) => ({ id: `curbcorner/${i}`, kind: "sidewalk", width: 0, area: true, points, ...(holes.length && { holes }) }))]));
console.log(`${pads.length} corners paved at ${lit.length} traffic lights`);
