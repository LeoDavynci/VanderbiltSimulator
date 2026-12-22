import { describe, expect, it } from "vitest";
import { addWalls, emptyMesh, offsetRing, type MeshData, type Pt } from "../../src/world/buildingGeometry";
import { addAshlarPlinth, addQuoins } from "../../src/world/buildingCollegiate";
import { addBand } from "../../src/world/buildingParts";
import { separateCoplanar } from "../../src/world/coplanarFix";

const square: Pt[] = [[0, 0], [10, 0], [10, 6], [0, 6]];
const ell: Pt[] = [[0, 0], [10, 0], [10, 4], [4, 4], [4, 9], [0, 9]];
const turned = (ring: Pt[]): Pt[] => ring.map(([x, z]) => [x * 0.8 - z * 0.6, x * 0.6 + z * 0.8]);
const white = [1, 1, 1, 1];

const point = (m: MeshData, i: number): string => [0, 1, 2].map((k) => (Math.round(m.positions[i * 3 + k]! * 1e4) + 0) / 1e4).join(",");
/** Edges that only one triangle uses, matched by position. A front face runs clockwise, so both uses of an edge must also run opposite ways. */
function openEdges(m: MeshData): string[] {
  const open = new Set<string>();
  for (let i = 0; i < m.indices.length; i += 3) for (let k = 0; k < 3; k++) {
    const a = point(m, m.indices[i + k]!), b = point(m, m.indices[i + (k + 1) % 3]!);
    if (a !== b && !open.delete(`${b}|${a}`)) open.add(`${a}|${b}`);
  }
  return [...open];
}

describe("sealed corners", () => {
  for (const [name, ring] of Object.entries({ square, ell, turned: turned(ell), clockwise: [...ell].reverse() })) {
    it(`closes a trim band against the wall on every side: ${name}`, () => {
      const m = emptyMesh();
      addBand(m, ring, 2, 2.25, 0.07, white);
      // Only the two loops touching the wall stay open: one edge a side above and one below.
      const open = openEdges(m), onWall = new Set(ring.flatMap(([x, z]) => [2, 2.25].map((y) => [x, y, z].map((v) => (Math.round(v * 1e4) + 0) / 1e4).join(","))));
      expect(open).toHaveLength(ring.length * 2);
      for (const edge of open) for (const end of edge.split("|")) expect(onWall).toContain(end);
    });
  }

  it("mitres outward and inward corners, and skips repeated points", () => {
    expect(offsetRing([[0, 0], [0, 0], [10, 0], [10, 6], [0, 6]], 1)).toEqual([[-1, -1], [-1, -1], [11, -1], [11, 7], [-1, 7]]);
    expect(offsetRing(ell, 1)[3]).toEqual([5, 5]);
  });

  it("brings corner stones and plinth blocks of two sides to one line", () => {
    for (const add of [addQuoins, addAshlarPlinth]) {
      const m = emptyMesh();
      add(m, square, 0, 3);
      const xs = m.positions.filter((_, i) => i % 3 === 0), zs = m.positions.filter((_, i) => i % 3 === 2);
      const x = Math.max(...xs), z = Math.max(...zs), corner = [x, z].map((v) => v.toFixed(4)).join();
      const facing = new Set<string>();
      for (let i = 0; i < m.positions.length / 3; i++) if ([m.positions[i * 3]!, m.positions[i * 3 + 2]!].map((v) => v.toFixed(4)).join() === corner) facing.add([m.normals[i * 3]!, m.normals[i * 3 + 2]!].map(Math.round).join());
      expect(facing).toEqual(new Set(["1,0", "0,1"]));
    }
  });

  it("keeps a box closed when the flicker fix moves one of its walls", () => {
    const box = emptyMesh(), big = emptyMesh();
    addWalls(box, square, 0, 4, 3, 4);
    const before = openEdges(box).length;
    // A larger, different wall in the plane of the box's south side.
    addWalls(big, [[-20, 0], [30, 0], [30, 40], [-20, 40]], -5, 9, 3, 4);
    separateCoplanar([{ mesh: box, material: "a" }, { mesh: big, material: "b" }]);
    expect(Math.min(...box.positions.filter((_, i) => i % 3 === 2))).toBeCloseTo(-0.013);
    expect(openEdges(box)).toHaveLength(before);
  });
});
