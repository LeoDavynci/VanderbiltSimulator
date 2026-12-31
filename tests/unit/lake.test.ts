import type { Massing } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { buildingPools } from "../../src/world/buildingPools";
import { buildingBase } from "../../src/world/buildingBase";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MONUMENTS } from "../../shared/centennialPark";
import { waterY } from "../../shared/villagePool";
import { CONFIG } from "../../src/core/config";
import { buildSegIndex, clearance } from "../../src/props/streetProps";
import { carveLake, fordAt, pondFloor, setPondLevel, setPoolDecks, lakeOut, shoreDistance, swimAt, type WaterArea } from "../../src/world/lake";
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

describe("other water", () => {
  it("uses every mapped creek and pond on playable terrain, without swimming on overhead paths", () => {
    const swimmable: string[] = [];
    for (const area of paths.filter(a => (a.kind === "water" || a.kind === "pool") && a.id !== L.id)) {
      const xs = area.points.map(q => q[0]), zs = area.points.map(q => q[1]);
      let max = 0;
      for (let x = Math.min(...xs); x <= Math.max(...xs); x += .4) {
        for (let z = Math.min(...zs); z <= Math.max(...zs); z += .4) {
          const feet = heights.heightAt(x, z);
          if (!Number.isFinite(feet)) continue;
          const depth = swimAt(x, feet, z);
          if (!depth) continue;
          expect(shoreDistance(area, x, z)).toBeGreaterThan(0);
          expect(swimAt(x, feet + 2, z)).toBe(0);
          max = Math.max(max, depth);
        }
      }
      if (max === 1) swimmable.push(area.id);
    }
    expect(swimmable.sort()).toEqual(["strip/UniversitySquare-square-pool", "way/628235001", "way/633809093", "way/778415508", "way/778416305"]);
  });

  it("tracks the building pools at their deck heights, excluding vertical glass and floors below", () => {
    const specs = JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as { id: string; massing?: Massing }[];
    const buildings = JSON.parse(readFileSync("public/world/buildings.json", "utf8")) as { id: string; footprint: [number, number][] }[];
    const pools = specs.flatMap(({ id, massing }) => buildingPools(massing, () =>
      buildingBase(buildings.find(b => b.id === id)!.footprint, (x, z) => heights.heightAt(x, z)).baseY));
    expect(pools).toHaveLength(15); // nine buildings, including multi-part pools
    // Check each component in isolation. A point outside one may be inside its neighbour.
    try {
      for (const deck of pools) {
        const { grid, u, w, level, radius } = deck;
        setPoolDecks([deck]);
        const [x, z] = gridPoint(grid, radius ? u[0]! : (u[0]! + u[1]!) / 2, radius ? w[0]! : (w[0]! + w[1]!) / 2);
        expect(swimAt(x, level, z)).toBe(1);
        expect(swimAt(x, level - 3, z)).toBe(0);
        const [bx, bz] = gridPoint(grid, radius ? u[0]! - radius - 1 : u[1]! + .5, w[0]! + 1);
        expect(swimAt(bx, level, bz)).toBe(0);
      }
    } finally { setPoolDecks([]); }
  });
});

it("holds the swimmer just under the flat Hyper pond surface and leaves nearby land alone", () => {
  const x = -903, z = 541, level = heights.heightAt(x, z) + .65;
  setPondLevel("way/633809093", level);
  try {
    expect(pondFloor(x, z)).toBeCloseTo(level - L.float);
    expect(swimAt(x, pondFloor(x, z), z)).toBe(1);
    expect(pondFloor(x + 20, z)).toBe(-Infinity);
  } finally { carveLake(heights, paths); }
});
