// The streets round campus built with the storefront kit (shared/strips): their outlines into buildings.json and their door levels from the ground.
// Run: npm run build:strips, then npm run build:specs. It replaces only its own lots, so it can run again and again.
import { readFileSync, writeFileSync } from "node:fs";
import { onFrame } from "../../shared/broadway/frame";
import { width, type Lot } from "../../shared/broadway/kit";
import { lotPoint } from "../../shared/broadway/lots";
import { STRIPS } from "../../shared/strips";
import { CONFIG } from "../../src/core/config";
import { terrainSurfaceAt } from "../../src/world/buildingFacadeGrade";
import { gradeToPaths, type GradePath } from "../../src/world/pathGrading";
import { decodeChunk, TerrainHeights } from "../../src/world/terrainMath";
import type { BuildingOut } from "./buildings";

type P = [number, number];
const read = <T>(file: string): T => JSON.parse(readFileSync(file, "utf8")) as T, W = "public/world/";
const ccw = (r: P[]): P[] => (r.reduce((s, [x, z], i) => { const [a, b] = r[(i + 1) % r.length]!; return s + x * b - a * z; }, 0) < 0 ? [...r].reverse() : r);
/** A lot's ground in world meters: its own outline, or the box round its blocks. */
export function lotRing(l: Lot): P[] {
  const D = Math.max(l.frontDepth ?? l.depth, ...(l.blocks ?? []).filter((b) => b.y0 === undefined).map((b) => b.back[1])), w = width(l);
  const ring = l.outline ? l.outline.map(([u, v]): P => [u, v]) : [lotPoint(l, 0), lotPoint(l, w), lotPoint(l, w, D), lotPoint(l, 0, D)];
  return ccw(ring.map(([u, v]) => onFrame(l.frame, u, v).map((q) => +q.toFixed(2)) as P));
}
export const stripBuildings = (): BuildingOut[] => STRIPS.flatMap((s) => s.lots.map((l): BuildingOut => ({ id: l.id, name: l.name, footprint: lotRing(l), height: l.tall ?? l.height })));
export const stripReplaced = new Set(STRIPS.flatMap((s) => [...s.replaces, ...s.lots.map((l) => l.id)]));

if (process.argv[1]?.endsWith("build/strips.ts")) {
  const mine = stripBuildings();
  writeFileSync(`${W}buildings.json`, JSON.stringify([...read<BuildingOut[]>(`${W}buildings.json`).filter((b) => !stripReplaced.has(b.id) && !b.id.startsWith("strip/")), ...mine]));
  const mineGround = STRIPS.flatMap((s) => (s.ground ?? []).map((g) => ({ id: `strip/${s.id}-${g.id}`, kind: g.kind, width: 0, area: true, points: ccw(g.ring.map(([u, w]) => onFrame(s.frame, u, w).map((v) => +v.toFixed(2)) as P)) })));
  const paths = [...read<(GradePath & { id: string })[]>(`${W}paths.json`).filter((p) => !p.id.startsWith("strip/")), ...(mineGround as (GradePath & { id: string })[])];
  writeFileSync(`${W}paths.json`, JSON.stringify(paths));
  const h = new TerrainHeights();
  for (const { cx, cz, terrain } of read<{ chunks: { cx: number; cz: number; terrain: string }[] }>(`${W}terrain.json`).chunks) if (cx < 13) { const b = readFileSync(W + terrain); h.set(cx, cz, decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))); }
  gradeToPaths(h, paths.filter((p) => p.points[0]![0] < 1700), { ...CONFIG.terrain.pathGrade, skip: () => false });
  const ground = (x: number, z: number): number => terrainSurfaceAt((a, b) => h.heightAt(a, b), x, z), r = (v: number): number => +v.toFixed(2), step = 2;
  const rows = STRIPS.flatMap((s) => s.lots.map((l) => {
    const at = (x: number, back: number): number => { const [u, w] = lotPoint(l, x, back); return ground(...onFrame(l.frame, u, w)); }, w = width(l), mid = at(w / 2, -0.7), base = Math.min(...lotRing(l).map(([x, z]) => ground(x, z)).filter(Number.isFinite)); // a corner on the seam of two terrain tiles has no height
    const line = (n: number, f: (d: number) => number): number[] => Array.from({ length: Math.ceil(n / step) + 1 }, (_, i) => r(f(i * step) - mid)).map((v, i, all) => (Number.isFinite(v) ? v : [...all.slice(0, i)].reverse().find(Number.isFinite) ?? all.find(Number.isFinite) ?? 0)), side = l.flank?.at;
    return `  ${JSON.stringify(l.id)}: ${JSON.stringify({ floor: r(mid - base), step, front: line(w, (d) => at(d, -0.7)), ...(side ? { [side]: line(l.depth, (d) => at(side === "left" ? -0.7 : w + 0.7, d)) } : {}) })},`;
  }));
  const head = readFileSync("shared/strips/levels.ts", "utf8").split("export const STRIP_LEVELS")[0]!;
  writeFileSync("shared/strips/levels.ts", `${head}export const STRIP_LEVELS: Readonly<Record<string, Level>> = {${rows.length ? `\n${rows.join("\n")}\n` : ""}};\n`);
  console.log(`${mine.length} lots on ${STRIPS.length} streets`);
}
