import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { emptyMesh, type MeshData, type Pt, type V } from "../../src/world/buildingGeometry";
import { addBed, addPedestal, bandStation, bronzeMesh, edgeDistance, inRing, packCobbles } from "../../src/world/conditionOfManGeometry";
import { inTreeClearing } from "../../src/props/treeClearings";
import { gridPoint } from "../../shared/grid";

const K = CONFIG.conditionOfMan;
const grid = ([u, w]: readonly [number, number]): Pt => gridPoint(K.grid, u, w);
const bounds = (m: MeshData, axis: number): [number, number] => m.positions.reduce<[number, number]>(([a, b], v, i) => (i % 3 === axis ? [Math.min(a, v), Math.max(b, v)] : [a, b]), [Infinity, -Infinity]);
const sound = (m: MeshData): void => {
  expect(m.positions.every(Number.isFinite)).toBe(true);
  expect(m.normals.every(Number.isFinite)).toBe(true);
  expect(m.colors.every((c) => c >= 0 && c <= 1)).toBe(true);
  expect(m.colors.length / 4).toBe(m.positions.length / 3);
  expect(Math.max(...[0].concat(m.indices.slice(-3000)))).toBeLessThan(m.positions.length / 3);
};

describe("Condition of Man bronze", () => {
  const bronze = bronzeMesh();

  it("closes with half a turn, so the strip has one side", () => {
    const a = bandStation(0), b = bandStation(1 - 1e-6);
    a.c.forEach((v, i) => expect(b.c[i]).toBeCloseTo(v, 3));
    a.wide.forEach((v, i) => expect(b.wide[i]).toBeCloseTo(-v, 3));
    a.face.forEach((v, i) => expect(b.face[i]).toBeCloseTo(-v, 3));
    const rolls = Array.from({ length: 100 }, (_, i) => bandStation(i / 100).roll);
    expect(rolls.every((r, i) => !i || r <= rolls[i - 1]!)).toBe(true);
  });

  it("is about 1.2 m tall and a metre wide within the triangle budget", () => {
    sound(bronze);
    const [y0, y1] = bounds(bronze, 1), [x0, x1] = bounds(bronze, 0);
    expect(y0).toBeGreaterThan(-0.05);
    expect(y1).toBeGreaterThan(1.1); expect(y1).toBeLessThan(1.35);
    expect(x1 - x0).toBeGreaterThan(0.95); expect(x1 - x0).toBeLessThan(1.25);
    expect(bronze.indices.length / 3).toBeGreaterThan(12000);
    expect(bronze.indices.length / 3).toBeLessThan(25000);
  });

  it("is the same on every load", () => {
    expect(bronzeMesh().positions).toEqual(bronze.positions);
  });

  it("joins the first two hands and keeps each limb in proportion", () => {
    const [strider, recliner] = K.figures, len = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
    expect(len(strider!.arms[0]![1]!, recliner!.arms[1]![1]!)).toBeLessThan(0.04);
    for (const f of K.figures) for (const leg of f.legs) {
      expect(len(leg[0]!, leg[1]!)).toBeGreaterThan(0.09); expect(len(leg[0]!, leg[1]!)).toBeLessThan(0.17);
    }
  });
});

describe("Condition of Man pedestal and bed", () => {
  const ring = K.bed.ring.map(grid), tip = grid(K.bed.tip), slab = gridPoint(K.grid, K.plaque.u, K.plaque.w), statue = gridPoint(K.grid, K.u, K.w);

  it("puts the disc top at zero with facets facing outward", () => {
    const m = emptyMesh();
    addPedestal(m);
    sound(m);
    expect(bounds(m, 1)[1]).toBeLessThan(0.01);
    expect(-bounds(m, 1)[0]).toBeGreaterThan(K.disc.thick + K.drum.height);
    for (let i = 0; i < m.indices.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => m.positions.slice(m.indices[i + k]! * 3, m.indices[i + k]! * 3 + 3) as V) as [V, V, V], n = m.normals.slice(m.indices[i]! * 3, m.indices[i]! * 3 + 3);
      const cx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), cy = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), cz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      expect(cx * n[0]! + cy * n[1]! + cz * n[2]!).toBeLessThanOrEqual(0); // clockwise fronts, as Babylon wants
    }
  });

  it("stands inside its bed, clear of the walks", () => {
    expect(inRing(statue[0], statue[1], ring)).toBe(true);
    expect(edgeDistance(statue[0], statue[1], ring)).toBeGreaterThan(K.disc.size[1] / 2);
    expect(inRing(slab[0], slab[1], ring)).toBe(true);
  });

  it("packs cobbles inside the tip without stacking them on the plaque", () => {
    const stones = packCobbles(ring, tip, slab);
    expect(stones.length).toBeGreaterThan(40);
    for (const c of stones) {
      expect(inRing(c.x, c.z, ring)).toBe(true);
      expect(Math.hypot(c.x - slab[0], c.z - slab[1])).toBeGreaterThan(0.2);
    }
  });

  it("follows the ground", () => {
    const at = (h: number): MeshData => { const stone = emptyMesh(), plants = emptyMesh(); addBed(stone, plants, ring, tip, slab, statue, () => h); sound(stone); sound(plants); return stone; };
    expect(bounds(at(5), 1)[0] - bounds(at(0), 1)[0]).toBeCloseTo(5, 5);
  });

  it("clears the lidar tree beside the bed but keeps the magnolia", () => {
    expect(inTreeClearing(...gridPoint(6.6, -133.8, 102.7))).toBe(true);
    expect(inTreeClearing(...gridPoint(6.6, -122.9, 101))).toBe(false);
  });
});
