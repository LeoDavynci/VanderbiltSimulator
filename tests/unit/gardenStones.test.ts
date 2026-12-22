import { describe, expect, it } from "vitest";
import { GARDEN_ROCKS } from "../../shared/garlandGarden/rocks";
import { gridPoint, toGrid } from "../../shared/grid";
import { emptyMesh, type MeshData, type V } from "../../src/world/buildingGeometry";
import { carvePoint } from "../../src/world/carvedRock";
import { addGardenStone, isGardenStone } from "../../src/world/gardenStones";
import { fbm, mineralColor, mineralOf, veinPieces } from "../../src/world/rockMineral";

const RAD = Math.PI / 180, GRID = 6.6;
const stones = (GARDEN_ROCKS.boulders ?? []).filter(isGardenStone);
// Walk edges from the site survey: u, west edge w, east edge w.
const WALK = [[-196.9, 159.9, 161.9], [-192.7, 161, 163.5], [-189.1, 162.1, 164.1], [-186, 162.4, 164.5], [-181, 162.2, 164.6], [-178, 161.4, 164.5], [-176.4, 161, 164.1],
  [-171.7, 159.5, 162.9], [-167.5, 158.7, 161.7], [-164.3, 158.5, 161.3], [-161.7, 158.6, 161.3], [-159.3, 158.7, 161.6], [-156.1, 159.2, 162.1], [-152.9, 159.5, 162.3],
  [-149.7, 159.2, 162], [-147, 158.6, 161.3], [-142.8, 156, 159.7], [-140.1, 154.7, 158.1]] as const;
const edge = (u: number, side: 1 | 2): number => {
  const i = Math.max(1, WALK.findIndex((r) => r[0] >= u)), a = WALK[i - 1]!, b = WALK[i]!;
  return a[side] + (b[side] - a[side]) * (u - a[0]) / (b[0] - a[0]);
};
const build = (b: (typeof stones)[number], drop = 0): MeshData => {
  const m = emptyMesh(), [x, z] = gridPoint(GRID, b.u, b.w);
  addGardenStone(m, { x, y: 2, z, size: b.size, yaw: (GRID + (b.turn ?? 0)) * RAD, kind: b.kind, seed: b.seed, shape: b.shape, drop });
  return m;
};
const area = (p: V[]): number => {
  let s = 0;
  for (let i = 1; i + 1 < p.length; i++) s += ((p[i]![0] - p[0]![0]) * (p[i + 1]![2] - p[0]![2]) - (p[i]![2] - p[0]![2]) * (p[i + 1]![0] - p[0]![0])) / 2;
  return Math.abs(s);
};

describe("Garland garden stones", () => {
  it("draws every rock of the garden with its own mineral", () => {
    expect(stones.length).toBe(GARDEN_ROCKS.boulders?.length);
    expect(stones.length).toBe(21);
  });

  for (const b of stones) {
    it(`${b.kind} at ${b.u} is bedded in, sized as surveyed and off the walk`, () => {
      const m = build(b);
      let top = -Infinity, foot = Infinity;
      for (let i = 0; i < m.positions.length; i += 3) {
        const y = m.positions[i + 1]! - 2;
        top = Math.max(top, y); foot = Math.min(foot, y);
        if (y < 0) continue;
        const [u, w] = toGrid(GRID, m.positions[i]!, m.positions[i + 2]!);
        if (b.w > edge(b.u, 2)) expect(w).toBeGreaterThan(edge(u, 2) + 0.03);
        else expect(w).toBeLessThan(edge(u, 1) - 0.03);
      }
      expect(top).toBeGreaterThan(b.size[1] * 0.9);
      expect(top).toBeLessThan(b.size[1] * 1.1);
      expect(foot).toBeLessThan(-0.08);
      expect(Math.min(...build(b, 0.1).positions.filter((_, i) => i % 3 === 1)) - 2).toBeLessThan(-0.18);
      expect(m.positions.every(Number.isFinite)).toBe(true);
      expect(m.colors.every((c) => c >= 0 && c <= 1)).toBe(true);
      expect(m.indices.length / 3).toBeLessThan(2500);
      expect(build(b).positions).toEqual(m.positions);
    });
  }

  it("keeps the whole garden's rocks inside the triangle budget", () => {
    expect(stones.reduce((sum, b) => sum + build(b).indices.length / 3, 0)).toBeLessThan(35000);
  });

  it("slides points near a shared edge onto the line where two faces meet", () => {
    const planes = [{ n: [1, 0, 0] as V, d: 1 }, { n: [0, 0, 1] as V, d: 1 }];
    const l = Math.hypot(1, 0.96), p = carvePoint([1 / l, 0, 0.96 / l], planes, [3, 3, 3], 0.08);
    expect(p[0]).toBeCloseTo(1, 6);
    expect(p[2]).toBeCloseTo(1, 6);
  });

  it("cuts veins into a face without losing any of it", () => {
    const face: V[] = [[0, 0, 0], [1, 0, 0], [0, 0, 1]];
    const pieces = veinPieces(face, [{ n: [1, 0, 0], gap: 0.2, width: 0.04, warp: 0.02, color: [1, 1, 1], missing: 0 }], 3);
    expect(pieces.some((p) => p.vein)).toBe(true);
    expect(pieces.reduce((sum, p) => sum + area(p.pts), 0)).toBeCloseTo(0.5, 5);
  });

  it("colours are a pure function of place and seed, darker in hollows", () => {
    const q = mineralOf("quartz"), p: V = [0.2, 0.5, 0.1], n: V = [0, 1, 0];
    expect(mineralColor(q, p, n, 4)).toEqual(mineralColor(q, p, n, 4));
    expect(mineralColor(q, p, n, 4, { hollow: 1 })[0]).toBeLessThan(mineralColor(q, p, n, 4)[0]);
    expect(fbm(0.3, 1.2, 9, 1)).toBe(fbm(0.3, 1.2, 9, 1));
  });
});
