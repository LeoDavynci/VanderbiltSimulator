// Lower Broadway: OpenStreetMap (data/osm/broadway.json) and lidar roof heights -> the Broadway part of buildings, paths and roads.
// Run: npm run build:broadway. It replaces only its own entries in public/world, so it works without the campus downloads.
import { readFileSync, writeFileSync } from "node:fs";
import { width, type Lot } from "../../shared/broadway/kit";
import { lotPoint, LOTS, SKIPPED_BUILDINGS } from "../../shared/broadway/lots";
import { CROSS, curbsAt, downtown, street, toStreet } from "../../shared/broadway/frame";
import { toLatLon, toLocal } from "../../shared/coords";
import type { RoadsJson } from "../../shared/roads";
import { osmToBuildings, type BuildingOut } from "./buildings";
import { osmToPaths, type PathOut } from "./paths";
import { CONFIG } from "../../src/core/config";
import { terrainSurfaceAt } from "../../src/world/buildingFacadeGrade";
import { gradeToPaths } from "../../src/world/pathGrading";
import { decodeChunk, TerrainHeights } from "../../src/world/terrainMath";
import { buildRoads, type OsmEl } from "./roads";

type El = OsmEl & { type: string; id: number; tags?: Record<string, string>; geometry?: { lat: number; lon: number }[] };
type P = [number, number];
const read = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T;
const source = (): El[] => read<{ elements: El[] }>("data/osm/broadway.json").elements;
const at = (g: { lat: number; lon: number }): P => { const f = local(g); return toStreet(f[0], f[1]); };
const local = (g: { lat: number; lon: number }): P => { const l = toLocal(g); return [l.x, l.z]; };

/** The street and its sidewalks, moved to the curbs the elevation scan shows, with their real widths. */
export function broadwayEls(els: readonly El[] = source()): El[] {
  return els.flatMap((e): El[] => {
    const t = e.tags ?? {};
    if (!t.highway || e.type !== "way") return [e];
    const pts = e.geometry!.map(at), move = (f: (p: P) => P): El["geometry"] => pts.map((p) => { const [x, z] = street(...f(p)); return toLatLon({ x, z }); });
    if (t.name === "Broadway") {
      const [n, s] = curbsAt(pts.reduce((a, p) => a + p[0], 0) / pts.length);
      return [{ ...e, tags: { ...t, width: (s - n).toFixed(1) }, geometry: move(([u]) => { const [a, b] = curbsAt(u); return [u, (a + b) / 2]; }) }];
    }
    const cross = CROSS.find((c) => t.highway !== "footway" && t.highway !== "service" && pts.every((p) => Math.abs(p[0] - c.u) < 9));
    if (cross) return [{ ...e, tags: { ...t, width: String(cross.half * 2) } }];
    if (t.footway === "sidewalk" && pts.filter((p) => Math.abs(p[1]) < 18).length > 1 && pts.every((p) => Math.abs(p[1]) < 24)) { // along Broadway: fills the curb to the building line
      return [{ ...e, tags: { ...t, width: "3" }, geometry: move(([u, w]) => { const [n, s] = curbsAt(u); return Math.abs(w) > 18 ? [u, w] : [u, w < 0 ? n - 2.2 : s + 1.9]; }) }];
    }
    if (t.highway === "service" && pts.every((p) => Math.abs(p[1]) < 15)) return []; // valet lanes painted in the street
    return [e];
  });
}

/** The outline of a lot: its front block and whatever stands behind it on the same ground. */
const outline = (l: Lot): P[] => {
  const xs = [0, width(l), ...(l.blocks ?? []).filter((b) => b.y0 === undefined).flatMap((b) => b.x)], backs = [l.frontDepth ?? l.depth, ...(l.blocks ?? []).filter((b) => b.y0 === undefined).map((b) => b.back[1])];
  const wide = Math.min(...xs) < 0 || Math.max(...xs) > width(l), W = width(l), D = Math.max(...backs), side = (l.blocks ?? []).find((b) => b.x[0] < 0 || b.x[1] > W);
  if (!wide || !side) return [lotPoint(l, 0), lotPoint(l, W), lotPoint(l, W, D), lotPoint(l, 0, D)];
  const x0 = Math.min(0, side.x[0]), x1 = Math.max(W, side.x[1]); // a rear block wider than the front: a T or an L
  return [lotPoint(l, 0), lotPoint(l, W), ...(x1 > W ? [lotPoint(l, W, side.back[0]), lotPoint(l, x1, side.back[0])] : []), lotPoint(l, x1, D), lotPoint(l, x0, D), ...(x0 < 0 ? [lotPoint(l, x0, side.back[0]), lotPoint(l, 0, side.back[0])] : [])];
};

export const broadwayBuildings = (): BuildingOut[] => {
  const heights = read<{ heights: Record<string, number> }>("data/lidar/out/broadway-heights.json").heights;
  const inLot = (b: BuildingOut): boolean => { // a mapped outline whose middle lies in a fitted lot is that lot
    const [u, w] = toStreet(b.footprint.reduce((s, p) => s + p[0], 0) / b.footprint.length, b.footprint.reduce((s, p) => s + p[1], 0) / b.footprint.length);
    return LOTS.some((l) => { const o = outline(l), us = o.map((p) => p[0]), ws = o.map((p) => p[1]); return u > Math.min(...us) && u < Math.max(...us) && w > Math.min(...ws) && w < Math.max(...ws); });
  };
  const mapped = osmToBuildings(source().filter((e) => e.tags?.building && !SKIPPED_BUILDINGS.has(`way/${e.id}`)), heights).filter((b) => !inLot(b));
  return [...mapped, ...LOTS.map((l): BuildingOut => ({ id: l.id, name: l.name, footprint: ccw(outline(l).map(([u, w]) => street(u, w).map((v) => +v.toFixed(2)) as P)), height: l.height }))];
};
const ccw = (r: P[]): P[] => (r.reduce((s, [x, z], i) => { const [a, b] = r[(i + 1) % r.length]!; return s + x * b - a * z; }, 0) < 0 ? [...r].reverse() : r);

export const broadwayPaths = (): PathOut[] => osmToPaths(broadwayEls().filter((e) => e.type === "way") as Parameters<typeof osmToPaths>[0]).filter((p) => p.points.length > 1);

/** Door sills and sidewalk slopes of every lot, read off the ground as the game grades it. */
function levels(paths: readonly PathOut[], buildings: readonly BuildingOut[]): string {
  const h = new TerrainHeights();
  for (const { cx, cz, terrain } of read<{ chunks: { cx: number; cz: number; terrain: string }[] }>("public/world/terrain.json").chunks) if (cx > 12) { const b = readFileSync(`public/world/${terrain}`); h.set(cx, cz, decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))); }
  gradeToPaths(h, paths, { ...CONFIG.terrain.pathGrade, skip: () => false });
  const ground = (u: number, w: number): number => { const [x, z] = street(u, w); return terrainSurfaceAt((a, b) => h.heightAt(a, b), x, z); }, r = (v: number): number => +v.toFixed(2), step = 2;
  const rows = LOTS.map((l) => {
    const W = width(l), base = Math.min(...buildings.find((b) => b.id === l.id)!.footprint.map(([x, z]) => terrainSurfaceAt((a, b) => h.heightAt(a, b), x, z))), mid = ground(...lotPoint(l, W / 2, -0.7));
    const line = (n: number, f: (d: number) => P): number[] => Array.from({ length: Math.ceil(n / step) + 1 }, (_, i) => r(ground(...f(i * step)) - mid));
    const flank = l.flank ? { [l.flank.at]: line(l.depth, (d) => lotPoint(l, l.flank!.at === "left" ? -0.7 : W + 0.7, d)) } : {};
    return `  ${JSON.stringify(l.id)}: ${JSON.stringify({ floor: r(mid - base), step, front: line(W, (d) => lotPoint(l, d, -0.7)), ...flank })},`;
  });
  return rows.join("\n");
}

if (process.argv[1]?.endsWith("build/broadway.ts")) {
  const W = "public/world/", write = (f: string, v: unknown): void => writeFileSync(W + f, JSON.stringify(v));
  const buildings = broadwayBuildings(), paths = broadwayPaths(), far = (p: readonly (readonly [number, number])[]): boolean => downtown(p[0]![0]);
  write("buildings.json", [...read<BuildingOut[]>(W + "buildings.json").filter((b) => !far(b.footprint)), ...buildings]);
  write("paths.json", [...read<PathOut[]>(W + "paths.json").filter((p) => !far(p.points)), ...paths]);
  const head = readFileSync("shared/broadway/levels.ts", "utf8").split("export const LEVELS")[0]!;
  writeFileSync("shared/broadway/levels.ts", `${head}export const LEVELS: Readonly<Record<string, Level>> = {\n${levels(paths, buildings)}\n};\n`);
  const empty = { features: [] }, mine = buildRoads(broadwayEls().filter((e) => e.type !== "way" || (e.tags?.highway && e.nodes)), empty, empty, new Set(paths.map((p) => p.id)), []);
  const old = read<RoadsJson>(W + "roads.json"), ids = new Set(paths.map((p) => p.id)), keep = <T extends { x: number }>(l: readonly T[]): T[] => l.filter((q) => !downtown(q.x)), spots = (l: readonly P[]): P[] => l.filter((q) => !downtown(q[0]));
  write("roads.json", { ways: { ...Object.fromEntries(Object.entries(old.ways).filter(([id]) => !ids.has(id))), ...mine.ways }, junctions: [...keep(old.junctions), ...mine.junctions], turns: [...keep(old.turns), ...mine.turns],
    crossings: [...spots(old.crossings), ...mine.crossings], unpainted: [...spots(old.unpainted), ...mine.unpainted], buses: [...spots(old.buses), ...mine.buses] } satisfies RoadsJson);
  console.log(`${buildings.length} buildings, ${paths.length} paths, ${mine.junctions.length} junctions: ${mine.junctions.map((j) => `${j.name} ${j.control}`).join("; ")}`);
}
