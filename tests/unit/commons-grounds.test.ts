// The Ingram Commons grounds stand on fixed world heights (shared/commonsCuts.ts), so they must agree with the baked terrain.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CENTER_BASE, commonsCuts, HANK_BASE } from "../../shared/commonsCuts";
import { CURVED_STAIRS, JUNCTION_RING, LOWER_QUAD, RAMP, STATUE, TERRACE_RING, UPPER_WALK } from "../../shared/commonsGrounds";
import { CONFIG } from "../../src/core/config";
import { onCommonsPaving } from "../../src/props/commonsClear";
import { buildingBase } from "../../src/world/buildingBase";
import { pointInRing } from "../../src/world/buildingParts";
import { gradeToPaths, type GradePath } from "../../src/world/pathGrading";
import { applyTerrainCuts } from "../../src/world/terrainCuts";
import { decodeChunk, TerrainHeights } from "../../src/world/terrainMath";

const WORLD = "public/world/";
function ground(): TerrainHeights {
  const heights = new TerrainHeights();
  for (let cx = 2; cx <= 5; cx++) for (let cz = -8; cz <= -5; cz++) {
    const file = `${WORLD}chunk_${cx}_${cz}.terrain.bin`;
    if (!existsSync(file)) continue;
    const b = readFileSync(file);
    heights.set(cx, cz, decodeChunk(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer));
  }
  const near = (JSON.parse(readFileSync(WORLD + "paths.json", "utf8")) as GradePath[]).filter((p) => p.points.some(([x, z]) => x > 300 && x < 700 && z > -1050 && z < -600));
  gradeToPaths(heights, near, { ...CONFIG.terrain.pathGrade, skip: () => false });
  applyTerrainCuts(heights);
  return heights;
}

describe("Ingram Commons grounds", () => {
  const heights = ground(), at = (x: number, z: number) => heights.heightAt(x, z);
  const buildings = JSON.parse(readFileSync(WORLD + "buildings.json", "utf8")) as { id: string; footprint: [number, number][] }[];
  const base = (id: string) => buildingBase(buildings.find((b) => b.id === id)!.footprint, at).baseY;

  it("keeps the fixed base heights in step with the terrain", () => {
    expect(base("way/544597172")).toBeCloseTo(HANK_BASE, 1);
    expect(base("way/370608816")).toBeCloseTo(CENTER_BASE, 1);
  });

  it("keeps the ground under the ramp, the plaza and the statue terrace", () => {
    for (const [x, z, y] of RAMP) expect(at(x, z)).toBeLessThan(HANK_BASE + y);
    for (const [x, z] of [...JUNCTION_RING, ...TERRACE_RING]) expect(at(x, z)).toBeLessThan(HANK_BASE + UPPER_WALK + 0.05);
  });

  it("gives the ramp an accessible slope on every leg", () => {
    for (let i = 1; i < RAMP.length; i++) {
      const [x0, z0, y0] = RAMP[i - 1]!, [x1, z1, y1] = RAMP[i]!;
      expect(Math.abs(y1 - y0) / Math.hypot(x1 - x0, z1 - z0)).toBeLessThan(1 / 12);
    }
  });

  it("lands every stair and the ramp on the plaza level", () => {
    const heads = LOWER_QUAD.stairs.filter((s) => Math.abs(s.y0! + s.rise! - UPPER_WALK) < 1e-6);
    expect(heads).toHaveLength(CURVED_STAIRS.length + 1);
    expect(RAMP.at(-1)![2]).toBe(UPPER_WALK);
    for (const st of LOWER_QUAD.stairs) expect(st.rise! / st.risers!).toBeLessThan(CONFIG.student.stepHeight);
  });

  it("stands the bronze on its terrace and keeps street benches off the paving", () => {
    expect(pointInRing(STATUE.x, STATUE.z, TERRACE_RING.map(([x, z]) => [x, z] as [number, number]))).toBe(true);
    expect(onCommonsPaving(STATUE.x, STATUE.z)).toBe(true);
    expect(onCommonsPaving(500, -790)).toBe(false);
    expect(commonsCuts().every((c) => Number.isFinite(c.y))).toBe(true);
  });
});
