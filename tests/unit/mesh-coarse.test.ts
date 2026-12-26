import { describe, expect, it } from "vitest";
import { coarseGeometry, coarseMesh, tightGeometry, tightMesh } from "../../src/world/meshCoarse";

function makeGrid(n: number, spacing: number) {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let z = 0; z < n; z++) {
    for (let x = 0; x < n; x++) {
      const base = positions.length / 3;
      const x0 = x * spacing, z0 = z * spacing;
      const x1 = x0 + spacing, z1 = z0 + spacing;
      const pts = [[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]] as const;
      for (const [px, py, pz] of pts) {
        positions.push(px, py, pz);
        normals.push(0, 1, 0);
        colors.push(0.5, 0.5, 0.5, 1);
        uvs.push(px, pz);
      }
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  return { positions, normals, colors, uvs, indices };
}

describe("tightMesh / tightGeometry", () => {
  it("deduplicates identical vertices losslessly", () => {
    const grid = makeGrid(4, 1);
    expect(grid.positions.length / 3).toBe(64);
    const tight = tightGeometry(grid);
    expect(tight.positions.length / 3).toBe(25); // 5x5 shared grid corners
    expect(tight.indices.length).toBe(grid.indices.length);
  });

  it("handles float and byte attribute arrays", () => {
    const pos = new Float32Array([0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
    const nrm = new Int8Array([0, 127, 0, 0, 0, 127, 0, 0, 0, 127, 0, 0, 0, 127, 0, 0, 0, 127, 0, 0, 0, 127, 0, 0]);
    const res = tightMesh([[pos, 3], [nrm, 4]], null);
    expect(res.parts[0]![0].length / 3).toBe(3);
    expect(res.index.length).toBe(6);
  });
});

describe("coarseMesh / coarseGeometry", () => {
  it("reduces dense grid triangles when cell size exceeds segment spacing", () => {
    const grid = makeGrid(8, 0.5);
    const simplified = coarseGeometry(grid, 2.0);
    expect(simplified.indices.length).toBeLessThan(grid.indices.length * 0.5);
    expect(simplified.indices.length).toBeGreaterThan(0);
    expect(simplified.indices.length % 3).toBe(0);
  });

  it("returns null when triangle savings are below threshold", () => {
    const pos = new Float32Array([0, 0, 0, 10, 0, 0, 0, 0, 10]);
    const nrm = new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0]);
    expect(coarseMesh([[pos, 3], [nrm, 3]], [0, 1, 2], 1.0)).toBeNull();
  });

  it("never merges vertices with different material IDs and keeps fine emissive strips", () => {
    // Two co-located thin strips: material 0 (wall) and material 1 (fine emissive neon).
    const pos = new Float32Array([
      0, 0, 0,  0.6, 0, 0,  0, 0, 0.6, // mat 0: shrinks to a point at cell size 2
      0, 0, 0,  0.6, 0, 0,  0, 0, 0.6, // mat 1 (fine = 2/4 = 0.5): survives
      10, 0, 0, 10.6, 0, 0, 10, 0, 0.6, // mat 0 extra
      20, 0, 0, 20.6, 0, 0, 20, 0, 0.6, // mat 0 extra
    ]);
    const nrm = new Float32Array(pos.length);
    for (let i = 1; i < nrm.length; i += 3) nrm[i] = 1;
    const mat = new Uint8Array([0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0]);
    const res = coarseMesh([[pos, 3], [nrm, 3], [mat, 1]], null, 2.0, {
      materialPart: 2,
      fineMaterials: [1],
      minKeepRatio: 0.9,
    });
    expect(res).not.toBeNull();
    const outMats = res!.parts[2]![0];
    // Emissive material 1 triangle must survive intact.
    expect(Array.from(outMats).some((m) => m === 1)).toBe(true);
    expect(res!.index.length).toBe(3);
  });

  it("keeps the upward-facing triangle of a collapsed thin slab", () => {
    // Bottom face (ny=-1) then top face (ny=+1) sharing the same 3 cube cells.
    const pos = new Float32Array([
      0, 0, 0,    4, 0, 0,    0, 0, 4,
      0, 0.2, 0,  4, 0.2, 0,  0, 0.2, 4,
      20, 0, 0,   20.1, 0, 0, 20, 0, 0.1, // collapses so savings pass threshold
    ]);
    const nrm = new Float32Array([
      0, -1, 0,  0, -1, 0,  0, -1, 0,
      0,  1, 0,  0,  1, 0,  0,  1, 0,
      0,  1, 0,  0,  1, 0,  0,  1, 0,
    ]);
    const res = coarseMesh([[pos, 3], [nrm, 3]], null, 2.0);
    expect(res).not.toBeNull();
    expect(res!.index.length).toBe(3);
    const outNrm = res!.parts[1]![0];
    expect(outNrm[1]).toBe(1);
  });
});
