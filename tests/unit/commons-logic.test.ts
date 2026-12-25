// The Ingram Commons as a student and an architect would check it: every building can be entered, no walls or rails cross each other or
// a walk, and everything one walks through is wide enough for the avatar.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { FittedDoor, Massing } from "../../shared/buildingSpecs";
import { CAMPUS_FITS_COMMONS } from "../../shared/campusFitsCommons";
import { COMMONS_CENTER } from "../../shared/commonsCenterFit";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { buildingBase } from "../../src/world/buildingBase";
import { buildingWalkSurfaces } from "../../src/world/buildingWalkSurfaces";
import type { BuildingJson, SpecJson } from "../../src/world/buildings";
import { gradeToPaths, type GradePath } from "../../src/world/pathGrading";
import { COMMONS_WALK_KINDS, commonsWayGap, inCommons, onCommonsPaving } from "../../src/props/commonsClear";
import { COMMONS_LAMPS } from "../../shared/commonsGrounds";
import { bufferPolyline } from "../../src/world/pathsGeometry";
import { applyTerrainCuts } from "../../src/world/terrainCuts";
import { decodeChunk, TerrainHeights } from "../../src/world/terrainMath";

type P = [number, number];
interface Line { name: string; group: string; a: P; b: P; low: number; high: number }
const FITS = [...Object.entries(CAMPUS_FITS_COMMONS), ...Object.entries(COMMONS_CENTER)] as [string, Massing][];
const AVATAR = CONFIG.student.radius * 2, CLEAR = AVATAR + 0.3;

const cross = (o: P, a: P, b: P): number => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const crosses = (a: P, b: P, c: P, d: P): boolean => cross(a, b, c) * cross(a, b, d) < -1e-6 && cross(c, d, a) * cross(c, d, b) < -1e-6;
function gap([x, z]: P, { a, b }: { a: P; b: P }): number {
  const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
}

/** Every rail, cheek and wall of one fit in world x, z, with heights above its base. */
function barriers(id: string, m: Massing): Line[] {
  const at = (u: number, w: number): P => gridPoint(m.grid, u, w), out: Line[] = [];
  const run = (group: string, points: P[], low: number, high: number): void => {
    for (let i = 1; i < points.length; i++) out.push({ name: `${id} ${group}`, group, a: points[i - 1]!, b: points[i]!, low, high });
  };
  (m.pathRamps ?? []).forEach((r, k) => {
    const ys = r.points.map((p) => p[2]), ribbon = bufferPolyline(r.points.map(([u, w]) => at(u, w)), r.width)!;
    for (const [side, edge] of Object.entries(ribbon) as [string, P[]][]) run(`ramp ${k} ${side}`, edge, Math.min(...ys), Math.max(...ys) + 1);
  });
  (m.stairs ?? []).forEach((s, k) => {
    const { reach, half, dir, side } = flight(m, s), o = at(s.u, s.w);
    for (const e of [-1, 1]) run(`stair ${k} side ${e}`, [0, reach].map((d): P => [o[0] + dir[0] * d + side[0] * half * e, o[1] + dir[1] * d + side[1] * half * e]), s.y0 ?? 0, (s.y0 ?? 0) + s.rise! + 1);
  });
  (m.fences ?? []).forEach((f, k) => { const y = typeof f.y === "number" ? f.y : 0; run(`fence ${k}`, f.points.map(([u, w]) => at(u, w)), y, y + f.height); });
  (m.gardenWalls ?? []).forEach((w, k) => run(`wall ${k}`, w.points.map(([u, v]) => at(u, v)), 0, 20));
  return out;
}
function flight(m: Massing, s: NonNullable<Massing["stairs"]>[number]): { reach: number; half: number; dir: P; side: P } {
  const g = m.grid + (s.turn ?? 0), sign = s.flip ? -1 : 1, S = CONFIG.landmarkParts2.stair;
  const risers = s.risers ?? Math.max(1, Math.round(s.rise! / S.rise));
  return { reach: (s.landing ?? S.landing) + (risers - 1) * (s.tread ?? S.tread), half: Math.max(s.minW ?? S.minWidth, s.width) / 2,
    dir: s.axis === "w" ? gridPoint(g, 0, sign) : gridPoint(g, sign, 0), side: s.axis === "w" ? gridPoint(g, 1, 0) : gridPoint(g, 0, 1) };
}
const outward = (m: Massing, d: FittedDoor): { at: P; dir: P } => {
  const sign = d.flip ? -1 : 1, g = m.grid + (d.turn ?? 0);
  return { at: gridPoint(m.grid, d.u, d.w), dir: d.axis === "w" ? gridPoint(g, 0, sign) : gridPoint(g, sign, 0) };
};

describe("Ingram Commons makes sense on foot", () => {
  const walks = (JSON.parse(readFileSync("public/world/paths.json", "utf8")) as { id: string; kind: string; points: P[] }[])
    .filter((p) => (p.kind === "sidewalk" || p.kind === "steps") && p.points.some(([x, z]) => x > 240 && x < 610 && z < -650 && z > -960));

  it("gives every building a way in, at a door the avatar fits through", () => {
    expect(FITS).toHaveLength(11);
    for (const [id, m] of FITS) {
      expect(m.doors?.length ?? 0, id).toBeGreaterThan(0);
      for (const d of m.doors!) {
        expect(d.width, id).toBeGreaterThan(CLEAR);
        expect(d.height, id).toBeGreaterThan(CONFIG.student.height + 0.3);
      }
    }
  });

  it("lets no rail, wall or fence cross another", () => {
    const bad: string[] = [];
    for (const [id, m] of FITS) {
      const lines = barriers(id, m);
      lines.forEach((p, i) => lines.slice(i + 1).forEach((q) => { if (p.low < q.high && q.low < p.high && crosses(p.a, p.b, q.a, q.b)) bad.push(`${p.name} x ${q.group}`); }));
    }
    expect(bad).toEqual([]);
  });

  it("runs no walk through a wall, a rail or the side of a stair", () => {
    const bad = new Set<string>();
    for (const [id, m] of FITS) for (const line of barriers(id, m)) {
      if (line.low > 5) continue; // Gillette's bridge passes over the lower walk
      for (const p of walks) for (let i = 1; i < p.points.length; i++) if (crosses(p.points[i - 1]!, p.points[i]!, line.a, line.b)) bad.add(`${p.id} x ${line.name}`);
    }
    expect([...bad]).toEqual([]);
  });

  it("keeps ramps, stairs and the ground in front of every door wide enough", () => {
    const K = CONFIG.massing.pathRamp;
    for (const [id, m] of FITS) {
      const lines = barriers(id, m);
      for (const r of m.pathRamps ?? []) expect(r.width - 2 * K.curbWidth, `${id} ramp`).toBeGreaterThan(CLEAR);
      for (const s of m.stairs ?? []) expect(flight(m, s).half * 2 - 2 * (s.cheekWidth ?? 0), `${id} stair`).toBeGreaterThan(CLEAR);
      for (const d of m.doors!) {
        const { at, dir } = outward(m, d);
        for (const out of [0.6, 1.2, 1.8, 2.4]) for (const line of lines) {
          if (line.low > d.y + 1.9 || line.high < d.y + CONFIG.student.stepHeight) continue;
          expect(gap([at[0] + dir[0] * out, at[1] + dir[1] * out], line), `${id} door, ${out} m out, ${line.group}`).toBeGreaterThan(CONFIG.student.radius + 0.1);
        }
      }
    }
  });

  it("leaves a passable gap where walks pass through the terrace and patio walls", () => {
    for (const [id, m] of FITS) {
      const walls = m.gardenWalls ?? [], ends = walls.map((w) => [w.points[0]!, w.points.at(-1)!].map(([u, v]) => gridPoint(m.grid, u, v)));
      ends.forEach((a, i) => ends.slice(i + 1).forEach((b) => {
        for (const p of a) for (const q of b) { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d > 0.5) expect(d - 0.42, `${id} wall ends`).toBeGreaterThan(CLEAR + 0.3); }
      }));
    }
  });

  it("stands no tree or lamp in a walk", () => {
    const paths = JSON.parse(readFileSync("public/world/paths.json", "utf8")) as { kind: string; width: number; area?: true; points: P[] }[];
    const walk = commonsWayGap(paths, COMMONS_WALK_KINDS);
    const trees = (JSON.parse(readFileSync("public/world/trees.json", "utf8")) as { trees: { x: number; z: number }[] }).trees.filter((t) => inCommons(t.x, t.z));
    expect(trees.length).toBeGreaterThan(200);
    expect(trees.filter((t) => walk(t.x, t.z) < 0.3 || onCommonsPaving(t.x, t.z)).map((t) => `${t.x}, ${t.z}`)).toEqual([]);
    for (const [x, z] of COMMONS_LAMPS) expect(walk(x, z)).toBeGreaterThan(0.2);
  });

  it("has no ledge on the way to any door", () => {
    const heights = new TerrainHeights();
    for (let cx = 1; cx <= 5; cx++) for (let cz = -8; cz <= -5; cz++) {
      const file = `public/world/chunk_${cx}_${cz}.terrain.bin`;
      if (!existsSync(file)) continue;
      const b = readFileSync(file);
      heights.set(cx, cz, decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer));
    }
    const near = (JSON.parse(readFileSync("public/world/paths.json", "utf8")) as GradePath[]).filter((p) => p.points.some(([x, z]) => x > 200 && x < 700 && z > -1050 && z < -600));
    gradeToPaths(heights, near, { ...CONFIG.terrain.pathGrade, skip: () => false });
    applyTerrainCuts(heights);
    const ground = (x: number, z: number): number => heights.heightAt(x, z);
    const data = (JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as BuildingJson[]).filter((b) => FITS.some(([id]) => id === b.id));
    const surface = buildingWalkSurfaces(data, new Map(FITS.map(([id, massing]) => [id, { id, massing } as unknown as SpecJson])), ground);
    const bad: string[] = [];
    for (const [id, m] of FITS) {
      const base = buildingBase(data.find((b) => b.id === id)!.footprint, ground).baseY;
      m.doors!.forEach((d, i) => {
        const { at, dir } = outward(m, d);
        let last = base + d.y;
        for (let out = 0.3; out < 7; out += 0.1) {
          const x = at[0] + dir[0] * out, z = at[1] + dir[1] * out, y = Math.max(ground(x, z), surface(x, z));
          if (Math.abs(y - last) > 0.27) bad.push(`${data.find((b) => b.id === id)!.name} door ${i + 1}: ${(y - last).toFixed(2)} m at ${out.toFixed(1)} m out`);
          last = y;
        }
      });
    }
    expect(bad).toEqual([]);
  });
});
