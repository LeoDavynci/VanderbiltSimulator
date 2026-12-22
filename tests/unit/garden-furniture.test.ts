import { describe, expect, it } from "vitest";
import type { Massing } from "../../shared/buildingSpecs";
import type { GardenItem } from "../../shared/gardenKit";
import { GARDEN_FURNITURE } from "../../shared/garlandGarden/furniture";
import { gridPoint, toGrid } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { emptyMesh, type MeshData } from "../../src/world/buildingGeometry";
import { addGardenKit, addLathe, addPipe, gardenGround, gardenSeats, letterQuads, railLine, smoothLine } from "../../src/world/gardenFurniture";
import { inLanternGarden } from "../../src/world/lamps";
import { lanternMesh } from "../../src/world/lanternGeometry";

const G = CONFIG.gardenFurniture;
const kit = GARDEN_FURNITURE.gardenKit!;
const mass = (gardenKit: GardenItem[], extra: Partial<Massing> = {}): Massing => ({ grid: 6.6, volumes: [], gardenKit, ...extra });
const flat = (): number => 0;
const build = (items: GardenItem[], ground: (x: number, z: number) => number = flat): MeshData => {
  const m = emptyMesh();
  addGardenKit(m, mass(items), 0, ground);
  return m;
};
const triangles = (m: MeshData): number => (m.indices.length + (m.detail?.indices.length ?? 0)) / 3;

/** Every triangle's winding agrees with its normal, so nothing is seen inside out. */
function windingAgrees(m: MeshData): boolean {
  for (let i = 0; i < m.indices.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => m.positions.slice(m.indices[i + k]! * 3, m.indices[i + k]! * 3 + 3)) as [number[], number[], number[]];
    const p = b.map((v, k) => v - a[k]!), q = c.map((v, k) => v - a[k]!), n = m.normals.slice(m.indices[i]! * 3, m.indices[i]! * 3 + 3);
    const d = (p[1]! * q[2]! - p[2]! * q[1]!) * n[0]! + (p[2]! * q[0]! - p[0]! * q[2]!) * n[1]! + (p[0]! * q[1]! - p[1]! * q[0]!) * n[2]!;
    if (d > 1e-9) return false;
  }
  return true;
}

describe("garden rails", () => {
  it("smooths a curve through its points", () => {
    const line = smoothLine([[0, 0], [2, 0], [4, 2]], 0.25);
    expect(line[0]).toEqual([0, 0]);
    expect(line.at(-1)).toEqual([4, 2]);
    expect(line.some(([u, w]) => Math.hypot(u - 2, w) < 1e-9)).toBe(true);
    for (let i = 1; i < line.length; i++) expect(Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1])).toBeLessThan(0.4);
  });
  it("spaces posts evenly and evens out bumps under the rail", () => {
    const ground = (u: number): number => 0.1 * u + (Math.abs(u - 3) < 0.3 ? 0.1 : 0);
    const { line, posts } = railLine({ points: [[0, 0], [3, 0], [7, 0]] }, ground);
    expect(posts).toHaveLength(6);
    expect(posts[0]!.u).toBeCloseTo(G.rail.post / 2);
    expect(posts.at(-1)!.u).toBeCloseTo(7 - G.rail.post / 2);
    const steps = line.slice(1).map((p, i) => (p.foot - line[i]!.foot) / (p.along - line[i]!.along));
    expect(Math.max(...steps)).toBeLessThan(0.25);
    expect(line[0]!.foot).toBeCloseTo(0);
  });
  it("keeps a stair rail straight between its points and takes fixed heights", () => {
    const { line } = railLine({ points: [[0, 0], [0, 2, 0.6]], flight: true }, () => 1, 1);
    expect(line.map((p) => p.foot)).toEqual([1, 1.6]);
  });
});

it("stands items on the highest paving under them", () => {
  const points: [number, number][] = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  const ground = gardenGround(mass([], { pavements: [{ tone: "paving", points, y: 2, foundation: true }] }), 10, () => 3);
  expect(ground(0, 0)).toBeCloseTo(12);
  expect(ground(5, 0)).toBeCloseTo(3);
});

it("winds and closes its shapes", () => {
  const m = emptyMesh();
  addPipe(m, [[0, 0, 0], [1, 0, 0], [2, 0.5, 1]], 0.05, 6, [1, 1, 1, 1]);
  addLathe(m, [0, 0, 0], [[0.2, 0], [0.1, 1], [0, 1]], 8, [1, 1, 1, 1]);
  expect(m.indices.length / 3).toBe(2 * 12 + 2 * 4 + 16 + 8);
  expect(windingAgrees(m)).toBe(true);
});

it("letters the sign with every character of its title", () => {
  for (const letter of "ROCKGARDEN") expect(letterQuads(letter, 0, 0, 1, 0.1).length, letter).toBeGreaterThan(1);
});

describe("the garden's furniture", () => {
  const all = build(kit);
  it("stays in budget, finite and right way out", () => {
    expect(triangles(all)).toBeLessThan(35_000);
    for (const m of [all, all.detail!]) {
      expect(m.positions.every(Number.isFinite)).toBe(true);
      expect(windingAgrees(m)).toBe(true);
    }
  });
  it("is the same every time", () => expect(build(kit).positions).toEqual(all.positions));
  it("faces the sign toward the walk", () => {
    const m = build([{ kind: "lectern", u: 0, w: 0, facing: 270 }]);
    const [, w] = toGrid(6.6, m.detail!.normals[0]!, m.detail!.normals[2]!);
    expect(w).toBeLessThan(0);
    expect(m.detail!.normals[1]).toBeGreaterThan(0.5);
  });
  it("leaves the walk its width", () => {
    // Edges of the paved walk [u, west w, east w] from the survey; furniture may stand on the edge band only.
    const edges = [[-203, 158.8, 162], [-200, 158.6, 162.3], [-196.9, 159.9, 161.9], [-192.7, 161, 163.5], [-189.1, 162.1, 164.1], [-186, 162.4, 164.5], [-181, 162.2, 164.6],
      [-178, 161.4, 164.5], [-176.4, 161, 164.1], [-171.7, 159.5, 162.9], [-167.5, 158.7, 161.7], [-164.3, 158.5, 161.3], [-161.7, 158.6, 161.3], [-159.3, 158.7, 161.6],
      [-156.1, 159.2, 162.1], [-152.9, 159.5, 162.3], [-149.7, 159.2, 162], [-147, 158.6, 161.3]] as const;
    const spots = kit.flatMap((item) => item.kind === "rail" ? railLine(item, flat).line : item.kind === "bench"
      ? [-1, 1].map((s) => ({ u: item.u, w: item.w + (s * item.length) / 2 })) : [item]);
    for (const { u, w } of spots) for (let i = 1; i < edges.length; i++) {
      const [a, b] = [edges[i - 1]!, edges[i]!];
      if (u < a[0] || u > b[0]) continue;
      const t = (u - a[0]) / (b[0] - a[0]), west = a[1] + (b[1] - a[1]) * t, east = a[2] + (b[2] - a[2]) * t;
      expect(w < west + 0.35 || w > east - 0.35, `${u.toFixed(1)}, ${w.toFixed(1)}`).toBe(true);
    }
  });
  it("seats two on a bench and one on a chair", () => {
    const seats = gardenSeats(mass(kit), 0, flat);
    const count = (kind: GardenItem["kind"]): number => kit.filter((item) => item.kind === kind).length;
    expect(seats).toHaveLength(2 * count("bench") + count("chair") + count("tub"));
    expect(count("bench")).toBe(4);
  });
});

describe("lantern posts", () => {
  it("are unit height, light in far form and glow under the roof", () => {
    const near = lanternMesh("post", false), far = lanternMesh("post", true), lens = lanternMesh("lens", false);
    const top = (m: MeshData): number => Math.max(...m.positions.filter((_, i) => i % 3 === 1));
    expect(top(near)).toBeCloseTo(1);
    expect(top(far)).toBeCloseTo(1);
    expect(near.indices.length / 3).toBeLessThan(1500);
    expect(far.indices.length / 3).toBeLessThan(200);
    expect(top(lens)).toBeGreaterThan(0.85);
    for (const m of [near, far, lens]) expect(windingAgrees(m)).toBe(true);
  });
  it("replace the globe lamps in the garden only", () => {
    const { at, grid } = CONFIG.lamps.lantern;
    for (const [u, w] of at) expect(inLanternGarden(...gridPoint(grid, u, w))).toBe(true);
    expect(inLanternGarden(...gridPoint(grid, -217, 141))).toBe(false);
  });
});
