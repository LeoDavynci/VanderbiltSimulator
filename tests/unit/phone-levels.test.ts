import { expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { cellKey, cellLists } from "../../src/props/cellLists";
import type { PackedMesh } from "../../src/world/chunkCache";
import { cutLevels } from "../../src/world/levelTiles";

/** Flat ground of n by n squares, step meters each. */
function ground(n: number, step: number): PackedMesh {
  const positions: number[] = [], indices: number[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) positions.push(i * step, 0, j * step);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; indices.push(a, a + 1, b, b, a + 1, b + 1); }
  const corners = positions.length / 3;
  return { positions: new Float32Array(positions), normals: new Int8Array(corners * 4).map((_, i) => (i % 4 === 1 ? 127 : 0)), uvs: new Float32Array(0),
    colors: new Uint8Array(corners * 4).fill(200), indices: new Uint32Array(indices) };
}
const area = ({ positions: P, indices }: PackedMesh): number => {
  let sum = 0;
  for (let t = 0; t < indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map((k) => indices[t + k]! * 3) as [number, number, number];
    sum += Math.abs((P[b]! - P[a]!) * (P[c + 2]! - P[a + 2]!) - (P[c]! - P[a]!) * (P[b + 2]! - P[a + 2]!)) / 2;
  }
  return sum;
};

it("cuts a phone's mesh into tiles that together hold every triangle once, with lighter versions that still cover the ground", () => {
  const whole = ground(80, 0.1), levels = [{ fromM: 25, sizeM: 0.3 }, { fromM: 60, sizeM: 1 }], tiles = cutLevels(whole, 4, levels);
  expect(tiles.length).toBe(4);
  expect(tiles.reduce((sum, { near }) => sum + near.indices.length, 0)).toBe(whole.indices.length);
  expect(tiles.reduce((sum, { near }) => sum + area(near), 0)).toBeCloseTo(64, 3);
  for (const { near, far } of tiles) {
    expect(far.map(({ fromM }) => fromM)).toEqual([25, 60]);
    const counts = [near, ...far.map(({ mesh }) => mesh!)].map((m) => m.indices.length);
    expect(counts[1]).toBeLessThan(counts[0]! / 3);
    expect(counts[2]).toBeLessThan(counts[1]! / 3);
    expect([near, ...far.map(({ mesh }) => mesh!)].every((m) => m.normals.length === (m.positions.length / 3) * 4 && m.colors.length === m.normals.length && m.uvs.length === 0)).toBe(true);
  }
  for (const level of [0, 1]) { // only the rim may pull in by up to a merged corner
    const covered = tiles.reduce((sum, { far }) => sum + area(far[level]!.mesh!), 0), rim = 8 * 4 * levels[level]!.sizeM;
    expect(covered).toBeGreaterThan(64 - rim);
    expect(covered).toBeLessThanOrEqual(64.001);
  }
});

it("leaves out a lighter version that saves too little, and draws nothing where nothing is left to see", () => {
  const big = ground(4, 10);
  expect(cutLevels(big, 64, CONFIG.lite.cut.levels)).toMatchObject([{ far: [] }]);
  const speck = ground(2, 0.01);
  expect(cutLevels(speck, 64, [{ fromM: 25, sizeM: 0.5 }])[0]!.far).toEqual([{ fromM: 25, mesh: null }]);
});

it("lists what lies in each cell in the order it came", () => {
  const spans = [[-1, 1], [0, 0], [1, 2]] as const;
  const { at, items } = cellLists(spans.length, (i, put) => { for (let c = spans[i]![0]; c <= spans[i]![1]; c++) put(c, -3); });
  const inCell = (cx: number, cz: number): number[] => { const s = at.get(cellKey(cx, cz)); return s === undefined ? [] : [...items.subarray(s + 1, s + 1 + items[s]!)]; };
  expect([-2, -1, 0, 1, 2].map((c) => inCell(c, -3))).toEqual([[], [0], [0, 1], [0, 2], [2]]);
  expect(inCell(0, 3)).toEqual([]);
});
