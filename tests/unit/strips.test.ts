// The storefront streets round campus as a student and as an architect: every place has a door you can walk up to, nothing covers a door or
// a window, no building stands in a street or in another building, and parked cars stand in lots.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { BROADWAY_FITS } from "../../shared/broadway/compile";
import { lotPoint } from "../../shared/broadway/lots";
import { onFrame } from "../../shared/broadway/frame";
import { width, type Op } from "../../shared/broadway/kit";
import { covered } from "../../shared/broadway/tidy";
import { STRIPS, stripCars } from "../../shared/strips";
import { CONFIG } from "../../src/core/config";
import { pointInPolygon } from "../../src/props/streetProps";
import { emptyMesh } from "../../src/world/buildingGeometry";
import type { BuildingEntrance } from "../../src/world/buildingEntrances";
import { terrainSurfaceAt } from "../../src/world/buildingFacadeGrade";
import { appendBuildingGeometry, entranceObstacles, type BuildingJson, type SpecJson } from "../../src/world/buildings";
import { packSigns, lotSigns } from "../../src/world/broadwaySigns";
import { gradeToPaths, type GradePath } from "../../src/world/pathGrading";
import { decodeChunk, TerrainHeights } from "../../src/world/terrainMath";

type P = [number, number];
const json = <T>(file: string): T => JSON.parse(readFileSync(`public/world/${file}`, "utf8")) as T;
const terrain = new TerrainHeights();
for (const { cx, cz, terrain: file } of json<{ chunks: { cx: number; cz: number; terrain: string }[] }>("terrain.json").chunks) if (cx < 13) { const b = readFileSync(`public/world/${file}`); terrain.set(cx, cz, decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))); }
const paths = json<(GradePath & { id: string; kind: string; area?: boolean })[]>("paths.json").filter((p) => p.points[0]![0] < 1700);
gradeToPaths(terrain, paths, { ...CONFIG.terrain.pathGrade, skip: () => false });
const groundAt = (x: number, z: number): number => terrainSurfaceAt((a, b) => { const y = terrain.heightAt(a, b); return Number.isFinite(y) ? y : 0; }, x, z);
const buildings = json<BuildingJson[]>("buildings.json").filter((b) => b.footprint[0]![0] < 1700), byId = new Map(buildings.map((b) => [b.id, b])), specs = new Map(json<SpecJson[]>("building-specs.json").map((s) => [s.id, s]));
const near = entranceObstacles(buildings, specs, groundAt), roads = paths.filter((p) => p.kind === "road" && !p.area);
const doorsOf = (id: string): BuildingEntrance[] => appendBuildingGeometry(emptyMesh(), emptyMesh(), byId.get(id)!, specs.get(id)!, groundAt, near);
const toSegment = ([x, z]: P, [ax, az]: P, [bx, bz]: P): number => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t); };
const LOTS = STRIPS.flatMap((s) => s.lots.map((l) => ({ name: `${s.id}: ${l.name} (${l.id})`, l, s })));

describe("streets round campus", () => {
  it("are on the map as they are described", () => {
    expect(new Set(LOTS.map(({ l }) => l.id)).size).toBe(LOTS.length);
    for (const { l, name } of LOTS) {
      expect(buildings.filter((b) => b.id === l.id), name).toHaveLength(1);
      expect(specs.get(l.id)?.massing, `${name}: run npm run build:strips and build:specs`).toEqual(JSON.parse(JSON.stringify(BROADWAY_FITS[l.id]!.massing)));
    }
    for (const s of STRIPS) for (const id of s.replaces) expect(byId.has(id), id).toBe(false);
  });
  it("do not build one place into another", () => {
    const inside: string[] = [];
    for (const { l, name } of LOTS) for (const q of [[0.12, 0.12], [0.5, 0.5], [0.88, 0.12], [0.12, 0.88], [0.88, 0.88]] as const) {
      const [u, w] = lotPoint(l, width(l) * q[0], l.depth * q[1]), p = onFrame(l.frame, u, w);
      if (!pointInPolygon(...p, byId.get(l.id)!.footprint)) continue;
      for (const b of buildings) if (b.id !== l.id && pointInPolygon(...p, b.footprint)) inside.push(`${name} in ${b.name ?? b.id}`);
    }
    expect([...new Set(inside)]).toEqual([]);
  });
  it("stay out of the streets", () => {
    const bad: string[] = [];
    for (const { l, name } of LOTS) { const ring = byId.get(l.id)!.footprint as P[]; for (const [i, a] of ring.entries()) { const b = ring[(i + 1) % ring.length]!; for (const t of [0, 0.25, 0.5, 0.75]) { const p: P = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (const r of roads) if (r.width > 5.5) for (let k = 1; k < r.points.length; k++) if (toSegment(p, r.points[k - 1] as P, r.points[k] as P) < r.width / 2 - 0.4) bad.push(`${name} over ${r.id}`); } } }
    expect([...new Set(bad)]).toEqual([]);
  });
  it("park cars clear of buildings", () => {
    const bad = STRIPS.flatMap((s) => stripCars(s).flatMap((c) => buildings.filter((b) => pointInPolygon(c.x, c.z, b.footprint)).map((b) => `${s.id} car at ${c.x.toFixed(0)}, ${c.z.toFixed(0)} in ${b.name ?? b.id}`)));
    expect(bad).toEqual([]);
  });
  it("fit their signs on at most two sheets each", () => {
    for (const s of STRIPS) { const signs = lotSigns(s.lots, (id) => byId.get(id)?.footprint as P[] | undefined); if (signs.length) expect(Math.max(...packSigns(signs.map((q) => q.sign)).map((q) => q.sheet)) + 1, s.id).toBeLessThanOrEqual(2); }
  });
});

describe.each(LOTS)("$name", ({ l }) => {
  it("has doors on the ground in front of them, open to the outside", () => {
    const doors = doorsOf(l.id);
    expect(doors.length).toBe(l.doors.length + (l.flank?.doors?.length ?? 0) + (l.extra?.doors?.length ?? 0));
    expect(doors.length).toBeGreaterThan(0);
    for (const d of doors) {
      const out: P = [d.x + d.nx * 0.9, d.z + d.nz * 0.9], step = d.y - groundAt(...out);
      expect(step, `${d.name} above the ground`).toBeLessThan(0.75);
      expect(step, `${d.name} under the ground`).toBeGreaterThan(-0.3);
      expect(buildings.filter((b) => pointInPolygon(...out, b.footprint)).map((b) => b.name ?? b.id), `${d.name} is walled in`).toEqual([]);
    }
  });
  it("leaves its doors uncovered and hangs nothing at head height", () => {
    for (const f of [{ doors: l.doors, ops: l.ops }, ...(l.flank ? [{ doors: l.flank.doors ?? [], ops: l.flank.ops ?? [] }] : [])]) {
      const boards = f.ops.filter((o): o is Extract<Op, { k: "box" }> => o.k === "box" && o.out > 0.08).map((o) => ({ x0: o.x - o.w / 2, x1: o.x + o.w / 2, y0: o.y, y1: o.y + o.h, out: o.out }));
      for (const d of f.doors) for (const b of boards) expect(covered({ x0: d.x - d.w / 2, x1: d.x + d.w / 2, y0: d.y ?? 0, y1: (d.y ?? 0) + d.h }, b), `door at ${d.x}`).toBeLessThan(0.12);
    }
    for (const s of l.signs) if (s.blade !== undefined) expect(s.y, s.lines.join(" ")).toBeGreaterThan(2.1);
  });
});
