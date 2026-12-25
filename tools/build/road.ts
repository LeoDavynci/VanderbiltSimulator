// data/osm/road.json -> the streets, sidewalks and buildings along the road to Lower Broadway, in public/world paths.json, roads.json and
// buildings.json. Run: npm run build:road, after the other world builds. It replaces only its own "road/" entries. Building shapes and
// walls are in shared/roadBuildings.ts and reach building-specs.json through tools/build/specs.ts, which build:road runs last.
import { readFileSync, writeFileSync } from "node:fs";
import { downtown, EXTENT, toStreet } from "../../shared/broadway/frame";
import { centroid } from "../../shared/centroid";
import { chunkOf, toLocal } from "../../shared/coords";
import { ROAD_LOOKS, ROAD_NEW } from "../../shared/roadBuildings";
import type { RoadsJson } from "../../shared/roads";
import { buildRoads, type OsmEl } from "./roads";
import { fitJunctions } from "./broadway";
import { osmToBuildings, type BuildingOut } from "./buildings";
import { osmToPaths, type PathOut } from "./paths";

const W = "public/world/";
const read = <T>(f: string): T => JSON.parse(readFileSync(f, "utf8")) as T;
const write = (f: string, v: unknown): void => writeFileSync(W + f, JSON.stringify(v));

type OnRoad = (x: number, z: number) => boolean;
/** Road ground: the chunks baked for it (tools/python/road_terrain.py), and the near end of the downtown bake, where Lower Broadway's own map starts further on. */
export function roadGround(): OnRoad {
  const chunks = new Set(read<{ chunks: { cx: number; cz: number; road?: true }[] }>(W + "terrain.json").chunks.filter((c) => c.road).map((c) => `${c.cx},${c.cz}`));
  return (x, z) => { const c = chunkOf({ x, z }), [u, w] = toStreet(x, z); return chunks.has(`${c.cx},${c.cz}`) || (downtown(x) && u < BROADWAY_STARTS && w > LOT_EDGE && w < EXTENT.w[1]); };
}
const BROADWAY_STARTS = -452; // where tools/build/broadway.ts has its first stretch of street, meters along it
const LOT_EDGE = -75; // north of this the demolition lot has the ground (shared/broadway/testLot.ts)

/** Each way cut to its runs over road ground, one node past each end so it meets its neighbors. The first run keeps the way's id. */
export function onRoadGround(els: readonly OsmEl[], onRoad: OnRoad): OsmEl[] {
  return els.flatMap((e): OsmEl[] => {
    if (e.type !== "way" || !e.tags?.highway || !e.geometry) return [];
    const on = e.geometry.map((g) => { const { x, z } = toLocal(g); return onRoad(x, z); });
    const first = on.indexOf(true), end = on.lastIndexOf(true) + 2;
    if (first < 0) return [];
    const from = Math.max(e.id === 592175000 ? 2 : 0, first - 1); // 11th Avenue North starts under the Broadway bridge, which is a solid bank here
    return [{ ...e, geometry: e.geometry.slice(from, end), nodes: e.nodes?.slice(from, end) }];
  });
}

/** What is left of a way the campus map cut off at its edge: the nodes past its last drawn point, on either side. Nothing for a way it moved or drew whole. */
export function restOfWay(e: OsmEl, drawn: readonly (readonly [number, number])[]): OsmEl[] {
  const pts = e.geometry!.map(toLocal), on = pts.map((p) => drawn.some(([x, z]) => Math.hypot(p.x - x, p.z - z) < 0.6)), first = on.indexOf(true), last = on.lastIndexOf(true);
  if (first < 0) return [];
  const cut = (from: number, to: number): OsmEl[] => (to - from > 1 ? [{ ...e, geometry: e.geometry!.slice(from, to), nodes: e.nodes?.slice(from, to) }] : []);
  return [...cut(0, first + 1), ...cut(last, pts.length)].slice(0, 1); // shortcut: one end only, enough while the campus edge crosses each street once
}

/** Every mapped building whose middle is on road ground. Heights: the lidar flight, or a guess for what was built after it. */
export function roadBuildings(onRoad: OnRoad = roadGround()): BuildingOut[] {
  const lidar = read<Record<string, { mid: number }>>("data/lidar/out/road-heights.json");
  return osmToBuildings(read<{ elements: Parameters<typeof osmToBuildings>[0] }>("data/osm/road.json").elements).flatMap((b): BuildingOut[] => {
    const { x, z } = centroid(b.footprint), look = ROAD_LOOKS[b.id];
    if (!onRoad(x, z)) return [];
    const name = look?.name ?? b.name, tops = look?.blocks.map((k) => k.top) ?? [];
    return [{ ...b, id: `road/${b.id}`, ...(name ? { name } : {}), height: look ? look.height ?? Math.max(...tops) : ROAD_NEW[b.id] ?? Math.max(3, lidar[b.id]?.mid ?? b.height) }];
  });
}

if (process.argv[1]?.endsWith("build/road.ts")) {
  const onRoad = roadGround(), mine = (id: string): boolean => id.startsWith("road/");
  const paths = read<PathOut[]>(W + "paths.json").filter((p) => !mine(p.id)), have = new Map(paths.map((p) => [p.id, p.points]));
  const els = onRoadGround(read<{ elements: OsmEl[] }>("data/osm/road.json").elements, onRoad).flatMap((e) => { const drawn = have.get(`way/${e.id}`), at = toLocal(e.geometry![0]!); return !drawn ? [e] : downtown(at.x) ? [] : restOfWay(e, drawn); });
  const added = osmToPaths(els as Parameters<typeof osmToPaths>[0]).filter((p) => p.points.length > 1);
  write("paths.json", [...paths, ...added.map((p) => ({ ...p, id: `road/${p.id}` }))]);
  const empty = { features: [] }, built = buildRoads(els, empty, empty, new Set(added.map((p) => p.id)), []);
  built.junctions = built.junctions.filter((j) => j.control === "signal" || j.arms.some((a) => a.name && a.half >= 3)); // as downtown: two alleys meeting have no stop lines
  fitJunctions(built.junctions.filter((j) => downtown(j.x)), [...paths, ...added]);
  const old = read<RoadsJson>(W + "roads.json");
  // Junction lists carry no ids, so a rerun drops what it added last time by place: everything on road ground.
  const off = (x: number, z: number): boolean => !onRoad(x, z);
  const spots = <T extends readonly [number, number]>(l: readonly T[]): T[] => l.filter((q) => off(q[0], q[1])), boxes = <T extends { x: number; z: number }>(l: readonly T[]): T[] => l.filter((q) => off(q.x, q.z));
  const fresh = <T extends readonly [number, number]>(l: readonly T[]): T[] => l.filter((q) => !off(q[0], q[1])), freshBoxes = <T extends { x: number; z: number }>(l: readonly T[]): T[] => l.filter((q) => !off(q.x, q.z));
  const drawn = new Set(added.filter((p) => p.kind === "road" && !p.area).map((p) => p.id)); // as downtown: no lanes for footways and squares
  write("roads.json", { ways: { ...Object.fromEntries(Object.entries(old.ways).filter(([id]) => !mine(id))), ...Object.fromEntries(Object.entries(built.ways).filter(([id]) => drawn.has(id)).map(([id, w]) => [`road/${id}`, w])) },
    junctions: [...boxes(old.junctions), ...freshBoxes(built.junctions)], turns: [...boxes(old.turns), ...freshBoxes(built.turns)],
    crossings: [...spots(old.crossings), ...fresh(built.crossings)], unpainted: [...spots(old.unpainted), ...fresh(built.unpainted)], buses: [...spots(old.buses), ...fresh(built.buses)] } satisfies RoadsJson);
  const buildings = read<BuildingOut[]>(W + "buildings.json").filter((b) => !mine(b.id)), taken = new Set(buildings.map((b) => `road/${b.id}`));
  const ours = roadBuildings(onRoad).filter((b) => !taken.has(b.id));
  write("buildings.json", [...buildings, ...ours]);
  console.log(`${ours.length} buildings, ${added.length} road paths, ${built.junctions.length} junctions`);
}
