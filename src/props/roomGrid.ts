// Pure: where there is room to walk on one floor of a building, worked out from the triangles that were drawn, and the ways across it.
import { CONFIG } from "../core/config";

const G = CONFIG.roomPeople.grid;
export interface Pt { x: number; z: number }
/** Triangles in world coordinates, but for y, which is added to every height. */
export interface RoomShape { positions: ArrayLike<number>; indices: ArrayLike<number>; y: number }

/** Squares of G.cell meters over one floor: walkable where there is floor at y and nothing at body height within G.body meters. */
export class RoomGrid {
  /** Height of the floor itself: most of what lies level around y. */
  readonly floorY: number;
  private readonly x0: number;
  private readonly z0: number;
  private readonly w: number;
  private readonly h: number;
  private readonly floor: Uint8Array;
  private readonly solid: Uint8Array;
  private readonly stamped: Uint8Array; // half squares already done: a shelf of bottles is the same spot a thousand times
  private readonly from: Int32Array;
  private readonly far: Float32Array;

  /** off: spots nobody may walk on, though they are floor. */
  constructor(shapes: readonly RoomShape[], readonly y: number, middle: Pt, off?: (x: number, z: number) => boolean) {
    const heights = new Map<number, number>(); // level surface by height, to the centimeter
    const tris: number[] = []; // x and z of three corners, then 1 for floor
    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const { positions: p, indices, y: up } of shapes) for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i]! * 3, b = indices[i + 1]! * 3, c = indices[i + 2]! * 3, ya = p[a + 1]! + up, yb = p[b + 1]! + up, yc = p[c + 1]! + up;
      const low = Math.min(ya, yb, yc), high = Math.max(ya, yb, yc);
      if (high < y - G.level || low > y + G.head) continue;
      const level = low > y - G.level && high < y + G.level;
      if (!level && high < y + G.over) continue; // a kerb or the side of the floor: stepped over
      const minX = Math.min(p[a]!, p[b]!, p[c]!), maxX = Math.max(p[a]!, p[b]!, p[c]!), minZ = Math.min(p[a + 2]!, p[b + 2]!, p[c + 2]!), maxZ = Math.max(p[a + 2]!, p[b + 2]!, p[c + 2]!);
      if (minX > middle.x + G.reach || maxX < middle.x - G.reach || minZ > middle.z + G.reach || maxZ < middle.z - G.reach) continue;
      tris.push(p[a]!, p[a + 2]!, p[b]!, p[b + 2]!, p[c]!, p[c + 2]!, level ? 1 : 0);
      if (level) { const k = Math.round(low * 100), area = Math.abs((p[b]! - p[a]!) * (p[c + 2]! - p[a + 2]!) - (p[c]! - p[a]!) * (p[b + 2]! - p[a + 2]!)); heights.set(k, (heights.get(k) ?? 0) + area); }
      if (level) { x0 = Math.min(x0, minX); x1 = Math.max(x1, maxX); z0 = Math.min(z0, minZ); z1 = Math.max(z1, maxZ); }
    }
    this.x0 = Math.max(x0, middle.x - G.reach); this.z0 = Math.max(z0, middle.z - G.reach);
    this.w = Math.max(0, Math.ceil((Math.min(x1, middle.x + G.reach) - this.x0) / G.cell)) || 0;
    this.h = Math.max(0, Math.ceil((Math.min(z1, middle.z + G.reach) - this.z0) / G.cell)) || 0;
    const n = this.w * this.h;
    this.floor = new Uint8Array(n); this.solid = new Uint8Array(n); this.stamped = new Uint8Array(n * 4); this.from = new Int32Array(n); this.far = new Float32Array(n);
    for (let t = 0; t < tris.length; t += 7) this.fill(tris, t, tris[t + 6] === 1);
    if (off) for (let c = 0; c < n; c++) if (this.floor[c] && !this.solid[c] && off(this.x(c % this.w), this.z(Math.floor(c / this.w)))) this.solid[c] = 1;
    this.floorY = [...heights].reduce((a, b) => (b[1] > a[1] ? b : a), [y * 100, 0])[0] / 100;
  }

  /** Marks what a triangle covers, seen from above. One that blocks also marks everything within a body of its edges, so thin walls count. */
  private fill(t: readonly number[], o: number, floor: boolean): void {
    const [ax, az, bx, bz, cx, cz] = [t[o]!, t[o + 1]!, t[o + 2]!, t[o + 3]!, t[o + 4]!, t[o + 5]!], into = floor ? this.floor : this.solid;
    const i0 = Math.max(0, this.i(Math.min(ax, bx, cx))), i1 = Math.min(this.w - 1, this.i(Math.max(ax, bx, cx))), j0 = Math.max(0, this.j(Math.min(az, bz, cz))), j1 = Math.min(this.h - 1, this.j(Math.max(az, bz, cz)));
    if (Math.abs((bx - ax) * (cz - az) - (cx - ax) * (bz - az)) > 1e-6) for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = this.x(i), z = this.z(j), p = (bx - ax) * (z - az) - (bz - az) * (x - ax), q = (cx - bx) * (z - bz) - (cz - bz) * (x - bx), r = (ax - cx) * (z - cz) - (az - cz) * (x - cx);
      if ((p >= 0 && q >= 0 && r >= 0) || (p <= 0 && q <= 0 && r <= 0)) into[j * this.w + i] = 1;
    }
    if (floor) return;
    for (const [px, pz, qx, qz] of [[ax, az, bx, bz], [bx, bz, cx, cz], [cx, cz, ax, az]] as const) {
      const steps = Math.max(1, Math.ceil(Math.hypot(qx - px, qz - pz) / G.cell));
      for (let k = 0; k <= steps; k++) this.stamp(px + ((qx - px) * k) / steps, pz + ((qz - pz) * k) / steps, G.body);
    }
  }

  private stamp(x: number, z: number, r: number): void {
    const half = G.cell / 2, a = Math.floor((x - this.x0) / half), b = Math.floor((z - this.z0) / half);
    if (a >= 0 && b >= 0 && a < this.w * 2 && b < this.h * 2) {
      const k = b * this.w * 2 + a;
      if (this.stamped[k]) return;
      this.stamped[k] = 1; x = this.x0 + (a + 0.5) * half; z = this.z0 + (b + 0.5) * half;
    }
    for (let j = Math.max(0, this.j(z - r)); j <= Math.min(this.h - 1, this.j(z + r)); j++) for (let i = Math.max(0, this.i(x - r)); i <= Math.min(this.w - 1, this.i(x + r)); i++) {
      if (Math.hypot(this.x(i) - x, this.z(j) - z) <= r) this.solid[j * this.w + i] = 1;
    }
  }

  private i(x: number): number { return Math.floor((x - this.x0) / G.cell); }
  private j(z: number): number { return Math.floor((z - this.z0) / G.cell); }
  private x(i: number): number { return this.x0 + (i + 0.5) * G.cell; }
  private z(j: number): number { return this.z0 + (j + 0.5) * G.cell; }
  private free(i: number, j: number): boolean { return i >= 0 && j >= 0 && i < this.w && j < this.h && this.floor[j * this.w + i] === 1 && this.solid[j * this.w + i] === 0; }

  open(x: number, z: number): boolean { return this.free(this.i(x), this.j(z)); }

  /** Whether someone can walk straight from a to b. */
  clear(a: Pt, b: Pt): boolean {
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / (G.cell / 2));
    for (let k = 0; k <= n; k++) if (!this.open(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n)) return false;
    return true;
  }

  /** Every square that can be walked to from the open one nearest to `at`, nearest first. to() then gives the way to any of them. */
  spread(at: Pt, most = Infinity): Int32Array {
    let start = -1, near: number = G.snap;
    const ci = this.i(at.x), cj = this.j(at.z), k = Math.ceil(G.snap / G.cell);
    for (let j = cj - k; j <= cj + k; j++) for (let i = ci - k; i <= ci + k; i++) if (this.free(i, j)) { const d = Math.hypot(this.x(i) - at.x, this.z(j) - at.z); if (d < near) { near = d; start = j * this.w + i; } }
    this.from.fill(-1);
    if (start < 0) return new Int32Array(0);
    const queue = new Int32Array(this.from.length), { w } = this;
    let n = 1;
    queue[0] = start; this.from[start] = start; this.far[start] = 0;
    for (let q = 0; q < n; q++) {
      const at = queue[q]!, i = at % w, j = (at - i) / w;
      if (this.far[at]! > most) continue;
      for (const [di, dj] of STEPS) {
        const next = at + dj * w + di;
        if (!this.free(i + di, j + dj) || this.from[next] !== -1 || (di && dj && (!this.free(i + di, j) || !this.free(i, j + dj)))) continue; // no cutting corners
        this.from[next] = at; this.far[next] = this.far[at]! + G.cell * (di && dj ? Math.SQRT2 : 1);
        queue[n++] = next;
      }
    }
    return queue.slice(0, n);
  }

  /** Meters walked to a square found by the last spread(), and where it is. */
  at(cell: number): Pt & { far: number } { const i = cell % this.w; return { x: this.x(i), z: this.z((cell - i) / this.w), far: this.far[cell]! }; }

  /** The way from where the last spread() started to a square it found, in as few straight lines as it takes. */
  to(cell: number): Pt[] {
    const all: Pt[] = [this.at(cell)];
    for (let c = cell; this.from[c] !== c; ) { c = this.from[c]!; all.push(this.at(c)); }
    all.reverse();
    const out: Pt[] = [];
    for (let k = 0; k < all.length - 1; ) {
      let next = k + 1;
      for (let step = Math.min(all.length - 1, k + 60); step > next; step -= 3) if (this.clear(all[k]!, all[step]!)) { next = step; break; }
      out.push(all[(k = next)]!);
    }
    return out;
  }
}

const STEPS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
