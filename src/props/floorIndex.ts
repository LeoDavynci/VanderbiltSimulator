// What a room's floor is made of at a point, from the triangles that were drawn. Pure, so it can be unit tested.

interface FloorMesh { positions: ArrayLike<number>; indices: ArrayLike<number>; colors: ArrayLike<number>; y: number }
type Rgb = readonly [number, number, number];

/** Level triangles sorted into 1 m squares, so finding the one underfoot takes no ray cast. */
export class FloorIndex {
  private readonly cells = new Map<string, number[]>(); // offsets into tris
  private readonly tris: number[] = []; // ax, az, bx, bz, cx, cz, y, r, g, b

  constructor(meshes: readonly FloorMesh[]) {
    for (const { positions: p, indices, colors, y } of meshes) for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = [indices[i]! * 3, indices[i + 1]! * 3, indices[i + 2]! * 3] as const, h = p[a + 1]!;
      if (Math.abs(p[b + 1]! - h) > 1e-3 || Math.abs(p[c + 1]! - h) > 1e-3) continue;
      const v = (a / 3) * 4, at = this.tris.length;
      this.tris.push(p[a]!, p[a + 2]!, p[b]!, p[b + 2]!, p[c]!, p[c + 2]!, h + y, colors[v]!, colors[v + 1]!, colors[v + 2]!);
      const xs = [p[a]!, p[b]!, p[c]!], zs = [p[a + 2]!, p[b + 2]!, p[c + 2]!];
      for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) for (let z = Math.floor(Math.min(...zs)); z <= Math.max(...zs); z++) {
        const k = `${x},${z}`, cell = this.cells.get(k);
        if (cell) cell.push(at); else this.cells.set(k, [at]);
      }
    }
  }

  /** Color of the topmost level surface from `below` under the feet to `above` over them, or null. */
  at(x: number, y: number, z: number, above: number, below: number): Rgb | null {
    const t = this.tris;
    let top = y - below, hit = -1;
    for (const i of this.cells.get(`${Math.floor(x)},${Math.floor(z)}`) ?? []) {
      const h = t[i + 6]!;
      if (h <= top || h > y + above) continue;
      const side = (j: number, k: number): number => (t[i + k]! - t[i + j]!) * (z - t[i + j + 1]!) - (t[i + k + 1]! - t[i + j + 1]!) * (x - t[i + j]!);
      const s = [side(0, 2), side(2, 4), side(4, 0)];
      if (s.every((v) => v >= 0) || s.every((v) => v <= 0)) { top = h; hit = i; }
    }
    return hit < 0 ? null : [t[hit + 7]!, t[hit + 8]!, t[hit + 9]!];
  }
}
