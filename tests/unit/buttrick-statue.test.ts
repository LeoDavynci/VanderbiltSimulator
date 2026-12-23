import { describe, expect, it } from "vitest";
import { BUTTRICK } from "../../shared/fitButtrick";
import { CONFIG } from "../../src/core/config";
import type { MeshData, V } from "../../src/world/buildingGeometry";
import { pedestalMesh, statueMesh } from "../../src/world/buttrickStatueGeometry";

const S = CONFIG.buttrickStatue;
const bounds = (m: MeshData, axis: number): [number, number] => m.positions.reduce<[number, number]>(([a, b], v, i) => (i % 3 === axis ? [Math.min(a, v), Math.max(b, v)] : [a, b]), [Infinity, -Infinity]);
const sound = (m: MeshData): void => {
  const n = m.positions.length / 3;
  expect(m.positions.every(Number.isFinite)).toBe(true);
  expect(m.normals.every(Number.isFinite)).toBe(true);
  expect(m.colors.every((c) => c >= 0 && c <= 1)).toBe(true);
  expect([m.normals.length / 3, m.uvs.length / 2, m.colors.length / 4]).toEqual([n, n, n]);
  expect(m.indices.every((i) => i < n)).toBe(true);
};

describe("Buttrick statue bronze", () => {
  const bronze = statueMesh();

  it("is the 9 ft figure on its plinth, inside the triangle budget", () => {
    sound(bronze);
    const [y0, y1] = bounds(bronze, 1), [x0, x1] = bounds(bronze, 0);
    expect(y0).toBeCloseTo(-S.plinth.height, 5);
    expect(y1).toBeGreaterThan(2.7); expect(y1).toBeLessThan(2.79);
    expect(x1 - x0).toBeGreaterThan(1.35); expect(x1 - x0).toBeLessThan(1.6); // sleeve to sleeve, about 1.47 m in the photo
    expect(bronze.indices.length / 3).toBeLessThan(50000);
  });

  it("keeps the shoes on the plinth", () => {
    const half = S.plinth.size / 2;
    for (let i = 0; i < bronze.positions.length; i += 3) if (bronze.positions[i + 1]! < 0.08) {
      expect(Math.abs(bronze.positions[i]!)).toBeLessThanOrEqual(half + 1e-6);
      expect(Math.abs(bronze.positions[i + 2]!)).toBeLessThanOrEqual(half + 1e-6);
    }
  });

  it("is the same on every load", () => expect(statueMesh().positions).toEqual(bronze.positions));
});

describe("Buttrick statue pedestal", () => {
  const block = pedestalMesh();

  it("tapers upward with facets facing outward", () => {
    sound(block);
    expect(bounds(block, 1)[1]).toBe(0);
    expect(bounds(block, 1)[0]).toBeCloseTo(-S.pedestal.height - S.pedestal.sink, 5);
    for (let i = 0; i < block.indices.length; i += 3) {
      const [a, b, c] = [0, 1, 2].map((k) => block.positions.slice(block.indices[i + k]! * 3, block.indices[i + k]! * 3 + 3) as V) as [V, V, V], n = block.normals.slice(block.indices[i]! * 3, block.indices[i]! * 3 + 3);
      const cx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), cy = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), cz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      expect(cx * n[0]! + cy * n[1]! + cz * n[2]!).toBeLessThan(0); // clockwise fronts, as Babylon wants
    }
  });

  it("hides the solid core that stops players", () => {
    const core = BUTTRICK.slabs!.find((s) => s.tone === "buttrickGranite")!;
    expect(core.u[1] - core.u[0]).toBeLessThan(S.pedestal.top);
    expect(core.w[1] - core.w[0]).toBeLessThan(S.pedestal.top);
    expect(core.h).toBeLessThan(S.pedestal.height);
    expect((core.u[0] + core.u[1]) / 2).toBeCloseTo(S.u, 5);
    expect((core.w[0] + core.w[1]) / 2).toBeCloseTo(S.w, 5);
  });
});
