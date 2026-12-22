import earcut from "earcut";
import { describe, expect, it } from "vitest";
import { addFlatRoof, addGableRoof, addWalls, emptyMesh, planGable, signedArea, type Pt } from "../../src/world/buildingGeometry";

const sq: Pt[] = [[0, 0], [10, 0], [10, 6], [0, 6]]; // counter-clockwise
const cw = [...sq].reverse();

function facingOk(m: ReturnType<typeof emptyMesh>): boolean {
  for (let i = 0; i < m.indices.length; i += 3) {
    const [a, b, c] = [m.indices[i]!, m.indices[i + 1]!, m.indices[i + 2]!];
    const g = (k: number, o: number) => m.positions[k * 3 + o]!;
    const e1 = [g(b, 0) - g(a, 0), g(b, 1) - g(a, 1), g(b, 2) - g(a, 2)], e2 = [g(c, 0) - g(a, 0), g(c, 1) - g(a, 1), g(c, 2) - g(a, 2)];
    const cr = [e1[1]! * e2[2]! - e1[2]! * e2[1]!, e1[2]! * e2[0]! - e1[0]! * e2[2]!, e1[0]! * e2[1]! - e1[1]! * e2[0]!];
    const n = [m.normals[a * 3]!, m.normals[a * 3 + 1]!, m.normals[a * 3 + 2]!];
    if (cr[0]! * n[0]! + cr[1]! * n[1]! + cr[2]! * n[2]! >= 0) return false; // Babylon front faces run clockwise
  }
  return true;
}

describe("building geometry", () => {
  it("signs ring area by direction", () => {
    expect(signedArea(sq)).toBe(60);
    expect(signedArea(cw)).toBe(-60);
  });
  it("walls point outward for either ring direction", () => {
    for (const ring of [sq, cw]) {
      const m = emptyMesh();
      addWalls(m, ring, 0, 8, 3.6, 4);
      expect(m.indices.length).toBe(4 * 6);
      expect(facingOk(m)).toBe(true);
      // every normal points away from the box center
      for (let k = 0; k < m.normals.length; k += 3) {
        const px = m.positions[k]! - 5, pz = m.positions[k + 2]! - 3;
        expect(m.normals[k]! * px + m.normals[k + 2]! * pz).toBeGreaterThanOrEqual(-1e-9);
      }
    }
  });
  it("tiles whole bays per wall (rounded) and whole floors up", () => {
    const m = emptyMesh();
    addWalls(m, sq, 2, 10, 4, 4);
    expect(Math.max(...m.uvs.filter((_, k) => k % 2 === 1))).toBeCloseTo(2);
    expect(Math.max(...m.uvs.filter((_, k) => k % 2 === 0))).toBeCloseTo(3 + 2 + 3 + 2, 5); // 10 m and 6 m walls at 4 m bays round to 3 and 2 whole bays
  });
  it("flat roof triangulates a courtyard and faces up", () => {
    const hole: Pt[] = [[3, 2], [7, 2], [7, 4], [3, 4]];
    const m = emptyMesh();
    addFlatRoof(m, sq, [hole], 9, [0.4, 0.4, 0.4, 1], earcut);
    expect(m.indices.length / 3).toBe(8);
    expect(facingOk(m)).toBe(true);
  });
  it("plans a gable along the long side of a rectangle", () => {
    const p = planGable(sq)!;
    expect(p.rectangularity).toBeCloseTo(1);
    expect(p.half).toBeCloseTo(5);
    expect(Math.abs(p.ax)).toBeCloseTo(1);
    const m = emptyMesh();
    addGableRoof(m, p, 8, 2, [0.3, 0.3, 0.3, 1]);
    expect(m.indices.length / 3).toBe(8);
    expect(facingOk(m)).toBe(true);
    expect(Math.max(...m.positions.filter((_, k) => k % 3 === 1))).toBeCloseTo(10);
  });
  it("an L shape is not rectangular enough", () => {
    const l: Pt[] = [[0, 0], [10, 0], [10, 3], [3, 3], [3, 10], [0, 10]];
    expect(planGable(l)!.rectangularity).toBeLessThan(0.7);
  });
});

it("cuts recessed windows from only the matching face and preserves brick alignment", () => {
  for (const ring of [sq, cw]) {
    const m = emptyMesh();
    addWalls(m, ring, 2, 7, 2, 3, false, {
      textureMeters: { width: 2, height: 1 },
      earcut,
      cuts: [2, 6].map(x => ({ center: [x, 0], width: 1, low: 3, high: 5 })),
    });
    expect(facingOk(m)).toBe(true);
    let area = 0;
    for (let i = 0; i < m.indices.length; i += 3) {
      const [a, b, c] = m.indices.slice(i, i + 3).map(j => j * 2) as [number, number, number];
      const uv = m.uvs;
      // One UV unit covers two metres horizontally and one vertically.
      area += Math.abs((uv[b]! - uv[a]!) * (uv[c+1]! - uv[a+1]!) - (uv[c]! - uv[a]!) * (uv[b+1]! - uv[a+1]!));
    }
    expect(area).toBeCloseTo(32 * 5 - 4);
  }
});
