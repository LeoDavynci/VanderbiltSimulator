// Pure walk check on real collision triangles: can a player of a given size get from A to B? Flood fills a grid of standing spots.
// Used by tests/unit/centennial-walk.test.ts. Steps up are limited to the game's step height; drops up to maxDrop are allowed.
import { CONFIG } from "../../src/core/config";
import type { MeshData } from "../../src/world/buildingGeometry";

type HeightAt = (x: number, z: number) => number;
export interface Area { x0: number; x1: number; z0: number; z1: number }
export interface Post { x: number; z: number; r: number; y0: number; h: number }
const CELL = 0.12, SKIN = 0.06;

export class WalkGrid {
  private readonly nx: number;
  private readonly nz: number;
  private readonly hits: number[][];
  private readonly discs = new Map<number, [number, number][]>();

  constructor(private readonly area: Area, meshes: readonly MeshData[], private readonly groundAt: HeightAt, private readonly posts: readonly Post[] = []) {
    this.nx = Math.ceil((area.x1 - area.x0) / CELL);
    this.nz = Math.ceil((area.z1 - area.z0) / CELL);
    this.hits = Array.from({ length: this.nx * this.nz }, () => []);
    for (const m of meshes) for (let i = 0; i < m.indices.length; i += 3) this.triangle(m.positions, m.indices[i]! * 3, m.indices[i + 1]! * 3, m.indices[i + 2]! * 3);
    // Samples closer than a few centimeters say the same thing.
    this.hits.forEach((all, i) => { if (all.length < 2) return; const h = Array.from(Float64Array.from(all).sort()); this.hits[i] = h.filter((y, k) => k === 0 || k === h.length - 1 || Math.floor(y / 0.04) !== Math.floor(h[k - 1]! / 0.04)); });
  }

  /** Sample a triangle densely enough that no cell it crosses is missed. */
  private triangle(p: readonly number[], a: number, b: number, c: number): void {
    const { x0, x1, z0, z1 } = this.area, ax = p[a]!, bx = p[b]!, dx = p[c]!, az = p[a + 2]!, bz = p[b + 2]!, dz = p[c + 2]!;
    if ((ax < x0 && bx < x0 && dx < x0) || (ax > x1 && bx > x1 && dx > x1) || (az < z0 && bz < z0 && dz < z0) || (az > z1 && bz > z1 && dz > z1)) return;
    const len = (i: number, j: number): number => Math.hypot(p[i]! - p[j]!, p[i + 1]! - p[j + 1]!, p[i + 2]! - p[j + 2]!), step = CELL * 0.7;
    const n = Math.max(1, Math.ceil(len(a, b) / step)), k = Math.max(1, Math.ceil(len(a, c) / step));
    for (let i = 0; i <= n; i++) for (let j = 0, u = i / n, row = Math.max(1, Math.ceil(k * (1 - u))); j <= row; j++) { // rows get shorter toward b
      const v = (j / row) * (1 - u), w = 1 - u - v;
      const cx = Math.floor((p[a]! * w + p[b]! * u + p[c]! * v - x0) / CELL), cz = Math.floor((p[a + 2]! * w + p[b + 2]! * u + p[c + 2]! * v - z0) / CELL);
      if (cx < 0 || cz < 0 || cx >= this.nx || cz >= this.nz) continue;
      const column = this.hits[cz * this.nx + cx]!, y = p[a + 1]! * w + p[b + 1]! * u + p[c + 1]! * v;
      if (!(Math.abs(y - column[column.length - 1]!) < 0.005)) column.push(y); // a flat floor is one sample, not hundreds to sort
    }
  }

  private cell(x: number, z: number): number {
    const cx = Math.floor((x - this.area.x0) / CELL), cz = Math.floor((z - this.area.z0) / CELL);
    return cx < 0 || cz < 0 || cx >= this.nx || cz >= this.nz ? -1 : cz * this.nx + cx;
  }

  /** Highest thing to stand on that is no more than a step above `from`. */
  private floor(i: number, from: number): number {
    const x = this.area.x0 + ((i % this.nx) + 0.5) * CELL, z = this.area.z0 + (Math.floor(i / this.nx) + 0.5) * CELL;
    let best = this.groundAt(x, z);
    for (const y of this.hits[i]!) if (y > best && y <= from + CONFIG.student.stepHeight + 0.01) best = y;
    return best;
  }

  /** Nothing between ankle and head within `radius`. */
  private fits(i: number, y: number, radius: number): boolean {
    const cx = i % this.nx, cz = Math.floor(i / this.nx), low = y + CONFIG.student.stepHeight + SKIN, high = y + CONFIG.student.height;
    for (const [dx, dz] of this.disc(radius)) {
      const x = cx + dx, z = cz + dz;
      if (x < 0 || z < 0 || x >= this.nx || z >= this.nz) continue;
      const column = this.hits[z * this.nx + x]!;
      for (let k = 0; k < column.length; k++) if (column[k]! > low) { if (column[k]! < high) return false; break; }
    }
    const wx = this.area.x0 + (cx + 0.5) * CELL, wz = this.area.z0 + (cz + 0.5) * CELL;
    return !this.posts.some((p) => y < p.y0 + p.h - 0.05 && Math.hypot(p.x - wx, p.z - wz) < p.r + radius);
  }

  private disc(radius: number): [number, number][] {
    let list = this.discs.get(radius);
    if (!list) {
      list = [];
      const r = Math.ceil(radius / CELL);
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) if (Math.hypot(dx, dz) * CELL <= radius) list.push([dx, dz]);
      this.discs.set(radius, list);
    }
    return list;
  }

  /** Every spot reachable from a start, with the height stood at. */
  reach(start: readonly [number, number], radius: number, maxDrop = 0.9): Map<number, number> {
    return this.reachFrom(start, this.groundAt(...start) + 0.3, radius, maxDrop);
  }

  /** The same from a known floor height, such as a doorstep. */
  reachFrom(start: readonly [number, number], feet: number, radius: number, maxDrop = 0.9): Map<number, number> {
    const out = new Map<number, number>(), first = this.cell(...start);
    if (first < 0) return out;
    const y0 = this.floor(first, feet);
    if (!this.fits(first, y0, radius)) return out;
    out.set(first, y0);
    const queue = [first];
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q]!, y = out.get(i)!, cx = i % this.nx, cz = Math.floor(i / this.nx);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
        const x = cx + dx, z = cz + dz, j = z * this.nx + x;
        if (x < 0 || z < 0 || x >= this.nx || z >= this.nz || out.has(j)) continue;
        const to = this.floor(j, y);
        if (to < y - maxDrop || to > y + CONFIG.student.stepHeight + 0.01 || !this.fits(j, to, radius)) continue;
        out.set(j, to);
        queue.push(j);
      }
    }
    return out;
  }

  /** Height stood at within `near` meters of a target, or null when nobody gets there. */
  at(reached: ReadonlyMap<number, number>, [x, z]: readonly [number, number], near = 0.3): number | null {
    let best: number | null = null, d = Infinity;
    const r = Math.ceil(near / CELL), cx = Math.floor((x - this.area.x0) / CELL), cz = Math.floor((z - this.area.z0) / CELL);
    for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      const y = reached.get((cz + dz) * this.nx + cx + dx), e = Math.hypot(dx, dz) * CELL;
      if (y !== undefined && e <= near + 1e-9 && e < d) { d = e; best = y; }
    }
    return best;
  }
}

/** Points where two lines of rail or fence properly cross (an X), ignoring shared corners. */
export function crossings(lines: readonly (readonly (readonly [number, number])[])[]): [number, number][] {
  const segs = lines.flatMap((l, k) => l.slice(1).map((b, i) => ({ a: l[i]!, b, k, i }))), out: [number, number][] = [];
  for (let m = 0; m < segs.length; m++) for (let n = m + 1; n < segs.length; n++) {
    const { a, b } = segs[m]!, { a: c, b: d } = segs[n]!, rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1], det = rx * sz - rz * sx;
    if (Math.abs(det) < 1e-9) continue;
    const t = ((c[0] - a[0]) * sz - (c[1] - a[1]) * sx) / det, u = ((c[0] - a[0]) * rz - (c[1] - a[1]) * rx) / det;
    if (t > 0.02 && t < 0.98 && u > 0.02 && u < 0.98) out.push([a[0] + rx * t, a[1] + rz * t]);
  }
  return out;
}
