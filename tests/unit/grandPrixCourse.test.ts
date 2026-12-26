import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { grandPrixGround } from "../../src/modes/grandPrixCourse";
import { circuitLap, courseAt } from "../../src/modes/grandPrixDrive";
import { roadTest } from "../../src/props/roadSurface";
import { plantedTrees } from "../../src/props/treeClearings";
import { gradeToPaths, sampleLine, type GradePath } from "../../src/world/pathGrading";
import { rackHoops } from "../../src/world/siteProps";
import type { SiteProps } from "../../src/world/sitePropsData";
import { applyTerrainCuts } from "../../src/world/terrainCuts";
import { decodeChunk, TerrainHeights } from "../../src/world/terrainMath";
import { drawnBenches, treeTest, type TreesJson } from "../../src/world/trees";

const G = CONFIG.grandPrix;
const { samples, spacing } = circuitLap;
const world = <T>(name: string): T => JSON.parse(readFileSync(`public/world/${name}.json`, "utf8"));
const paths = world<GradePath[]>("paths");

describe("Grand Prix course", () => {
  it("links the inner campus turns without a sharp kink, including across the finish", () => {
    let turns = 0, tightest = 0;
    for (const [i, p] of samples.entries()) {
      const next = samples[(i + 1) % samples.length]!, delta = next.yaw - p.yaw;
      tightest = Math.max(tightest, Math.abs(Math.atan2(Math.sin(delta), Math.cos(delta))) / spacing);
      if (p.turn && p.turn !== next.turn && p.x > 0 && p.x < 200 && p.z > -250 && p.z < 100) turns++;
    }
    expect(turns).toBeGreaterThanOrEqual(8);
    expect(tightest).toBeLessThan(0.1); // At least 10 m turning radius.
  });

  it("keeps the whole racing surface clear of campus walls, fences, planted trees and furniture", () => {
    const points = [...samples, samples[0]!].map(({ x, z }) => [x, z] as const);
    const onTrack = roadTest([{ points, width: 2 * G.halfM }]);
    const hits = (r: number) => ({ x, z }: { x: number; z: number }) => onTrack(x, z, r);
    // Allow half a sample interval so a crossing between samples cannot be missed.
    const crosses = (line: readonly [number, number][]) => sampleLine(line, 0.5).some(([x, z]) => onTrack(x, z, 0.25));
    const buildings = world<{ id: string; footprint: [number, number][] }[]>("buildings");
    const { trees, benches } = world<TreesJson>("trees");
    const { props, fences } = world<SiteProps>("props");
    const C = CONFIG.colliders, trunk = hits(C.trunkMax);
    expect(buildings.filter(({ footprint: f }) => crosses([...f, f[0]!])).map(b => b.id)).toEqual([]);
    expect(fences.filter(f => crosses(f.points))).toEqual([]);
    expect(trees.filter(trunk).filter(treeTest(buildings, paths))).toEqual([]);
    const statue = CONFIG.conditionOfMan;
    const [x, z] = gridPoint(statue.grid, statue.u, statue.w);
    expect(onTrack(x, z, statue.collisionR)).toBe(false);
    // Projecting entrance walls at Calhoun and the library extend past the mapped footprints.
    for (const [x, z] of [[116.5, -131.05], [113.02, -130.73], [258.15, -243.69]] as const) {
      expect(onTrack(x, z)).toBe(false);
    }
    expect(plantedTrees().filter(trunk)).toEqual([]);
    expect(drawnBenches(benches, paths).filter(hits(C.benchR))).toEqual([]);
    expect(props.filter(p => {
      const radius = p.kind === "bin" ? C.binR : CONFIG.siteProps.kinds[p.kind].r;
      return p.kind === "rack" ? rackHoops(p).some(hits(radius)) : hits(radius)(p);
    })).toEqual([]);
  });

  it("grades both raised crossings across every driving line and rejoins the ground", () => {
    const heights = new TerrainHeights();
    for (const cx of [0, 1, 2]) for (const cz of [-3, -2]) {
      const b = readFileSync(`public/world/chunk_${cx}_${cz}.terrain.bin`);
      heights.set(cx, cz, decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer));
    }
    const near = paths.filter(p => p.points.some(([x, z]) => x > 70 && x < 280 && z > -260 && z < -190));
    gradeToPaths(heights, near, { ...CONFIG.terrain.pathGrade, skip: () => false });
    applyTerrainCuts(heights);

    for (const side of [-G.sideM, 0, G.sideM]) {
      const line = samples.flatMap((p, i) => {
        if (p.x < 104 || p.x > 254 || p.z > -218 || p.z < -250) return [];
        const { x, z } = courseAt(i * spacing, side), raw = heights.meshHeightAt(x, z);
        return [{ x, z, raw, y: grandPrixGround(x, z, raw) }];
      });
      expect(line.length).toBeGreaterThan(150);
      // Clear the Garland rail, the fence by Library Lawn and the Divinity courtyard wall.
      for (const [at, top] of [[127, 5.4], [191, 1.95], [202, 1.9]] as const) {
        expect(line.find(p => p.x >= at)!.y).toBeGreaterThan(top);
      }
      expect(line[0]!.y).toBe(line[0]!.raw);
      expect(line.at(-1)!.y).toBe(line.at(-1)!.raw);
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1]!, b = line[i]!;
        expect(b.y).toBeGreaterThanOrEqual(b.raw);
        expect(Math.abs(b.y - a.y) / Math.hypot(b.x - a.x, b.z - a.z)).toBeLessThan(0.2);
      }
    }
  });
});
