// Small solid-modelling kit for monuments and park pieces: blocks, turned stone, limbs and lofted figures written into a MeshData.
// Pure, no Babylon imports. Local frame: +x right, +y up, +z the way the piece faces; meters times `size`.
import { tri, vert, type MeshData, type V } from "./buildingGeometry";

export type Rgb = readonly [number, number, number];
export type Tone = Rgb | ((p: V, n: V) => Rgb);
type P2 = readonly [number, number];

const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mean = (ring: readonly V[]): V => {
  const s: V = [0, 0, 0];
  for (const p of ring) { s[0] += p[0]; s[1] += p[1]; s[2] += p[2]; }
  return [s[0] / ring.length, s[1] / ring.length, s[2] / ring.length];
};

export const shade = ([r, g, b]: Rgb, k: number): Rgb => [Math.min(1, r * k), Math.min(1, g * k), Math.min(1, b * k)];
export const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Weathered metal or stone: `high` where rain reaches, `low` in the folds, with slow blotches. */
export const weathered = (high: Rgb, low: Rgb, scale = 5): Tone => ([x, y, z], n) => {
  const blotch = 0.5 + 0.25 * Math.sin(scale * (x + 1.7 * y)) + 0.25 * Math.sin(scale * 1.3 * (z - 0.8 * y) + 1.4);
  return mixRgb(low, high, Math.min(1, Math.max(0, 0.42 + 0.4 * n[1] + 0.45 * (blotch - 0.5) + 0.22 * Math.max(0, n[0]))));
};

export class Sculpt {
  private readonly sin: number;
  private readonly cos: number;

  constructor(readonly mesh: MeshData, readonly at: V, readonly yaw = 0, readonly size = 1) {
    this.sin = Math.sin(yaw);
    this.cos = Math.cos(yaw);
  }

  /** World position of a local point. */
  point([x, y, z]: V): V {
    const k = this.size;
    return [this.at[0] + (x * this.cos + z * this.sin) * k, this.at[1] + y * k, this.at[2] + (z * this.cos - x * this.sin) * k];
  }

  /** Local position of a world point. */
  local([x, y, z]: V): V {
    const dx = (x - this.at[0]) / this.size, dz = (z - this.at[2]) / this.size;
    return [dx * this.cos - dz * this.sin, (y - this.at[1]) / this.size, dx * this.sin + dz * this.cos];
  }

  private turn([x, y, z]: V): V { return [x * this.cos + z * this.sin, y, z * this.cos - x * this.sin]; }

  /** A piece with its own origin, heading and scale inside this one, optionally in another mesh. */
  part(at: V, yaw = 0, size = 1, mesh = this.mesh): Sculpt { return new Sculpt(mesh, this.point(at), this.yaw + yaw, this.size * size); }

  private corner(p: V, n: V, tone: Tone): number {
    const c = typeof tone === "function" ? tone(p, n) : tone;
    return vert(this.mesh, this.point(p), this.turn(n), [0, 0], [c[0], c[1], c[2], 1]);
  }

  /** Flat convex face. It looks away from `from`. */
  face(ring: readonly V[], from: V, tone: Tone): void {
    let n: V = [0, 0, 0];
    for (let i = 0; i < ring.length; i++) { const c = cross(ring[i]!, ring[(i + 1) % ring.length]!); n = [n[0] + c[0], n[1] + c[1], n[2] + c[2]]; }
    if (Math.hypot(...n) < 1e-9) return;
    n = unit(n);
    if (dot(n, sub(mean(ring), from)) < 0) n = [-n[0], -n[1], -n[2]];
    const ids = ring.map((p) => this.corner(p, n, tone)), world = this.turn(n);
    for (let i = 2; i < ids.length; i++) tri(this.mesh, ids[0]!, ids[i - 1]!, ids[i]!, world);
  }

  /** Flat-sided solid between two rings of the same length, with both ends closed. */
  prism(low: readonly V[], high: readonly V[], tone: Tone, ends: "both" | "top" | "none" = "both"): void {
    const middle = mean([...low, ...high]), n = low.length;
    for (let i = 0; i < n; i++) this.face([low[i]!, low[(i + 1) % n]!, high[(i + 1) % n]!, high[i]!], middle, tone);
    if (ends !== "none") this.face(high, middle, tone);
    if (ends === "both") this.face(low, middle, tone);
  }

  /** Block standing on y, centred on x, z. `turn` in radians. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, tone: Tone, turn = 0): void { this.taper(x, y, z, [w, d], [w, d], h, tone, turn); }

  /** Block whose top differs in size from its foot (pedestals, obelisks, battered piers). */
  taper(x: number, y: number, z: number, [w0, d0]: P2, [w1, d1]: P2, h: number, tone: Tone, turn = 0): void {
    const s = Math.sin(turn), c = Math.cos(turn);
    const ring = (w: number, d: number, up: number): V[] => ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as const).map(([a, b]) => {
      const lx = a * w / 2, lz = b * d / 2;
      return [x + lx * c + lz * s, up, z + lz * c - lx * s];
    });
    this.prism(ring(w0, d0, y), ring(w1, d1, y + h), tone);
  }

  /** Upright extrusion of a plan outline (x, z), convex or star-shaped about its middle. */
  plinth(outline: readonly P2[], y: number, h: number, tone: Tone, topTone: Tone = tone): void {
    const low = outline.map(([x, z]): V => [x, y, z]), high = outline.map(([x, z]): V => [x, y + h, z]), n = low.length;
    let area = 0;
    outline.forEach(([x, z], i) => { const [x2, z2] = outline[(i + 1) % n]!; area += x * z2 - x2 * z; });
    const side = Math.sign(area) || 1;
    for (let i = 0; i < n; i++) {
      const a = low[i]!, b = low[(i + 1) % n]!, inward: V = [(a[0] + b[0]) / 2 - side * (b[2] - a[2]), y + h / 2, (a[2] + b[2]) / 2 + side * (b[0] - a[0])];
      this.face([a, b, high[(i + 1) % n]!, high[i]!], inward, tone);
    }
    const c = mean(high);
    for (let i = 0; i < n; i++) this.face([c, high[i]!, high[(i + 1) % n]!], [c[0], y - 1, c[2]], topTone);
  }

  /** Turned shape about an upright axis through (x, z). Profile is [radius, height] from the bottom up; edges between runs stay crisp. */
  lathe(x: number, y: number, z: number, profile: readonly P2[], sides: number, tone: Tone, flutes = 1): void {
    for (let j = 1; j < profile.length; j++) {
      const [r0, h0] = profile[j - 1]!, [r1, h1] = profile[j]!, run = Math.hypot(r1 - r0, h1 - h0);
      if (run < 1e-6) continue;
      const up = (r0 - r1) / run, out = (h1 - h0) / run;
      const ids = Array.from({ length: sides + 1 }, (_, i) => {
        const a = (i / sides) * Math.PI * 2, s = Math.sin(a), c = Math.cos(a), k = i % 2 ? flutes : 1, n: V = [s * out, up, c * out];
        return [this.corner([x + s * r0 * k, y + h0, z + c * r0 * k], n, tone), this.corner([x + s * r1 * k, y + h1, z + c * r1 * k], n, tone), n] as const;
      });
      for (let i = 0; i < sides; i++) {
        const [a, b, n] = ids[i]!, [c, d, n2] = ids[i + 1]!, m = this.turn([n[0] + n2[0], n[1] + n2[1], n[2] + n2[2]]);
        if (r0 > 1e-6) tri(this.mesh, a, c, d, m);
        if (r1 > 1e-6) tri(this.mesh, a, d, b, m);
      }
    }
  }

  /** Smooth skin over closed rings of equal length, ends closed to their middles. */
  loft(rings: readonly (readonly V[])[], tone: Tone, open = false): void {
    const k = rings[0]!.length, centers = rings.map(mean);
    const normals = rings.map((ring, i) => ring.map((p, j): V => {
      const across = sub(ring[(j + 1) % k]!, ring[(j + k - 1) % k]!), along = sub(rings[Math.min(rings.length - 1, i + 1)]![j]!, rings[Math.max(0, i - 1)]![j]!);
      const n = unit(cross(across, along)), out = sub(p, centers[i]!);
      return dot(n, out) < 0 ? [-n[0], -n[1], -n[2]] : n;
    }));
    const ids = rings.map((ring, i) => ring.map((p, j) => this.corner(p, normals[i]![j]!, tone)));
    for (let i = 1; i < rings.length; i++) for (let j = 0; j < k; j++) {
      const j2 = (j + 1) % k, a = normals[i]![j]!, b = normals[i - 1]![j2]!, n = this.turn([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
      tri(this.mesh, ids[i - 1]![j]!, ids[i - 1]![j2]!, ids[i]![j2]!, n);
      tri(this.mesh, ids[i - 1]![j]!, ids[i]![j2]!, ids[i]![j]!, n);
    }
    if (open) return;
    const last = rings.length - 1;
    this.face(rings[0]!, centers[1]!, tone);
    this.face(rings[last]!, centers[last - 1]!, tone);
  }

  /** Body from stacked ovals: [height, half width, half depth, x, z]. */
  stack(ovals: readonly (readonly [number, number, number, number?, number?])[], sides: number, tone: Tone): void {
    this.loft(ovals.map(([y, w, d, x = 0, z = 0]) => Array.from({ length: sides }, (_, i): V => {
      const a = (i / sides) * Math.PI * 2;
      return [x + Math.sin(a) * w, y, z + Math.cos(a) * d];
    })), tone);
  }

  /** Rounded limb, branch or pipe along points [x, y, z, radius]. */
  limb(path: readonly (readonly [number, number, number, number])[], sides: number, tone: Tone, flat = 1): void {
    let side: V | undefined;
    const rings = path.map(([x, y, z, r], i) => {
      const a = path[Math.max(0, i - 1)]!, b = path[Math.min(path.length - 1, i + 1)]!, dir = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
      const guide: V = side ?? (Math.abs(dir[1]) < 0.9 ? [0, 1, 0] : [0, 0, 1]), d = dot(guide, dir);
      const u = unit([guide[0] - dir[0] * d, guide[1] - dir[1] * d, guide[2] - dir[2] * d]), v = cross(dir, u);
      side = u;
      return Array.from({ length: sides }, (_, j): V => {
        const t = (j / sides) * Math.PI * 2, p = Math.cos(t) * r * flat, q = Math.sin(t) * r;
        return [x + u[0] * p + v[0] * q, y + u[1] * p + v[1] * q, z + u[2] * p + v[2] * q];
      });
    });
    this.loft(rings, tone);
  }

  /** Oval ball. */
  ball(x: number, y: number, z: number, rx: number, ry: number, rz: number, tone: Tone, sides = 10): void {
    const n = Math.max(4, Math.round(sides / 2) + 1);
    this.stack(Array.from({ length: n + 1 }, (_, i) => {
      const a = (0.04 + 0.92 * (i / n)) * Math.PI;
      return [y - Math.cos(a) * ry, Math.sin(a) * rx, Math.sin(a) * rz, x, z] as const;
    }), sides, tone);
  }
}
