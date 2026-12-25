// data/osm/road.json -> the streets and sidewalks along the road to Lower Broadway, in public/world paths.json and roads.json.
// Run: npm run build:road, after the other world builds. It replaces only its own "road/" entries.
import { readFileSync, writeFileSync } from "node:fs";
import { chunkOf, toLocal } from "../../shared/coords";
import type { RoadsJson } from "../../shared/roads";
import { buildRoads, type OsmEl } from "./roads";
import { osmToPaths, type PathOut } from "./paths";

const W = "public/world/";
const read = <T>(f: string): T => JSON.parse(readFileSync(f, "utf8")) as T;
const write = (f: string, v: unknown): void => writeFileSync(W + f, JSON.stringify(v));

/** Chunks baked for the road (tools/python/road_terrain.py). */
export const roadChunks = (): Set<string> => new Set(read<{ chunks: { cx: number; cz: number; road?: true }[] }>(W + "terrain.json").chunks.filter((c) => c.road).map((c) => `${c.cx},${c.cz}`));

/** Each way cut to its runs over road ground, one node past each end so it meets its neighbors. The first run keeps the way's id. */
export function onRoadGround(els: readonly OsmEl[], chunks: ReadonlySet<string>): OsmEl[] {
  return els.flatMap((e): OsmEl[] => {
    if (e.type !== "way" || !e.tags?.highway || !e.geometry) return [];
    const on = e.geometry.map((g) => { const c = chunkOf(toLocal(g)); return chunks.has(`${c.cx},${c.cz}`); });
    const first = on.indexOf(true), end = on.lastIndexOf(true) + 2;
    if (first < 0) return [];
    const from = Math.max(0, first - 1);
    return [{ ...e, geometry: e.geometry.slice(from, end), nodes: e.nodes?.slice(from, end) }];
  });
}

if (process.argv[1]?.endsWith("build/road.ts")) {
  const mine = (id: string): boolean => id.startsWith("road/");
  const paths = read<PathOut[]>(W + "paths.json").filter((p) => !mine(p.id)), have = new Set(paths.map((p) => p.id));
  const els = onRoadGround(read<{ elements: OsmEl[] }>("data/osm/road.json").elements, roadChunks()).filter((e) => !have.has(`way/${e.id}`));
  const added = osmToPaths(els as Parameters<typeof osmToPaths>[0]).filter((p) => p.points.length > 1);
  write("paths.json", [...paths, ...added.map((p) => ({ ...p, id: `road/${p.id}` }))]);
  const empty = { features: [] }, built = buildRoads(els, empty, empty, new Set(added.map((p) => p.id)), []);
  built.junctions = built.junctions.filter((j) => j.control === "signal" || j.arms.some((a) => a.name && a.half >= 3)); // as downtown: two alleys meeting have no stop lines
  const old = read<RoadsJson>(W + "roads.json");
  // Junction lists carry no ids, so a rerun drops what it added last time by place: everything on road ground.
  const chunks = roadChunks(), off = (x: number, z: number): boolean => { const c = chunkOf({ x, z }); return !chunks.has(`${c.cx},${c.cz}`); };
  const spots = <T extends readonly [number, number]>(l: readonly T[]): T[] => l.filter((q) => off(q[0], q[1])), boxes = <T extends { x: number; z: number }>(l: readonly T[]): T[] => l.filter((q) => off(q.x, q.z));
  const fresh = <T extends readonly [number, number]>(l: readonly T[]): T[] => l.filter((q) => !off(q[0], q[1])), freshBoxes = <T extends { x: number; z: number }>(l: readonly T[]): T[] => l.filter((q) => !off(q.x, q.z));
  const drawn = new Set(added.filter((p) => p.kind === "road" && !p.area).map((p) => p.id)); // as downtown: no lanes for footways and squares
  write("roads.json", { ways: { ...Object.fromEntries(Object.entries(old.ways).filter(([id]) => !mine(id))), ...Object.fromEntries(Object.entries(built.ways).filter(([id]) => drawn.has(id)).map(([id, w]) => [`road/${id}`, w])) },
    junctions: [...boxes(old.junctions), ...freshBoxes(built.junctions)], turns: [...boxes(old.turns), ...freshBoxes(built.turns)],
    crossings: [...spots(old.crossings), ...fresh(built.crossings)], unpainted: [...spots(old.unpainted), ...fresh(built.unpainted)], buses: [...spots(old.buses), ...fresh(built.buses)] } satisfies RoadsJson);
  console.log(`${added.length} road paths, ${built.junctions.length} junctions`);
}
