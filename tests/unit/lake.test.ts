import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MONUMENTS } from "../../shared/centennialPark";
import { waterY } from "../../shared/villagePool";
import { CONFIG } from "../../src/core/config";
import { buildSegIndex, clearance } from "../../src/props/streetProps";
import { carveLake, fordAt, lakeOut, shoreDistance, swimAt, type WaterArea } from "../../src/world/lake";
import { lakeSheet } from "../../src/world/lakeWater";
import { decodeChunk, TerrainHeights } from "../../src/world/terrainMath";

const L = CONFIG.centennialPark.lake;
const heights = new TerrainHeights();
for (const { cx, cz, terrain } of (JSON.parse(readFileSync("public/world/terrain.json", "utf8")) as { chunks: { cx: number; cz: number; terrain: string }[] }).chunks) {
  const bytes = readFileSync(`public/world/${terrain}`);
  heights.set(cx, cz, decodeChunk(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)));
}
const paths = JSON.parse(readFileSync("public/world/paths.json", "utf8")) as WaterArea[], lake = paths.find((p) => p.id === L.id)!;
const before = heights.heightAt(-700, 300);
carveLake(heights, paths);
const walks = buildSegIndex(paths.filter((p) => !p.area && p.kind !== "lawn").map((p) => ({ points: p.points, half: p.width / 2 })));

describe("Lake Watauga", () => {
  it("lies in a basin: ground under the level inside, over it all round, and untouched away from it", () => {
    const wrong: string[] = [];
    for (let x = -1060; x <= -776; x += 2) for (let z = 180; z <= 434; z += 2) {
      const d = shoreDistance(lake, x, z), h = heights.heightAt(x, z);
      if (d < -L.bank.width) continue;
      if (clearance(walks, x, z) < L.bank.walkGap) { if (h < L.level) wrong.push(`walk under water at ${x}, ${z}`); continue; }
      if (d > 0.4 ? h >= L.level || h < L.level - 0.4 : d < 0 && h < L.level + 0.05) wrong.push(`${x}, ${z}: ${h.toFixed(2)} at ${d.toFixed(1)} m`);
    }
    expect(wrong).toEqual([]);
    expect(heights.heightAt(-700, 300)).toBe(before);
  });

  it("covers the water with one cheap flat sheet", () => {
    const { positions, indices, shore } = lakeSheet();
    expect(new Set(positions.filter((_, i) => i % 3 === 1))).toEqual(new Set([L.level]));
    expect(shore).toHaveLength(positions.length / 3);
    expect(indices.length / 3).toBeLessThan(15_000);
    expect(indices.length / 3).toBeGreaterThan(5_000);
  });

  it("keeps the fountains out in the water and the other monuments ashore", () => {
    for (const { kind, x, z } of MONUMENTS) expect(kind === "lakeJet" ? lakeOut(x, z) > 5 : lakeOut(x, z) === 0, `${kind} ${x}`).toBe(true);
  });

  it("lets you wade in, then swim, and drags at wheels", () => {
    const jet = MONUMENTS.find((m) => m.kind === "lakeJet")!, feet = L.level - L.float;
    expect(swimAt(jet.x, feet, jet.z)).toBe(1);
    expect(fordAt(jet.x, feet, jet.z)).toBe(1);
    expect(swimAt(jet.x, feet + 5, jet.z)).toBe(0); // flying over
    expect(swimAt(0, 0, 0)).toBe(0);
    expect(fordAt(0, L.level, 0)).toBe(0);
    expect(waterY).not.toBe(L.level); // the Village pool keeps its own rules, tested with it
  });
});
