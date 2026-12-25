import { Mesh, type Scene, type StandardMaterial, VertexData } from "@babylonjs/core";
import { vert, type MeshData } from "./buildingGeometry";

// Low-poly mesh builder shared by the vehicle models: flat-shaded, vertex-colored triangles in one mesh.
export type RGB = readonly [number, number, number];
export type V = readonly [number, number, number];
export type Paint = RGB | ((i: number, j: number) => RGB);

export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V): V => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const mix = (a: V, b: V, t: number): V => add(a, sub(b, a), t);
export const shift = (p: V, dx: number): V => [p[0] + dx, p[1], p[2]];
const center = (r: readonly V[]): V => { let s: V = [0, 0, 0]; for (const p of r) s = add(s, p); return [s[0] / r.length, s[1] / r.length, s[2] / r.length]; };
// Newell normal: which way a closed ring winds.
const winding = (r: readonly V[]): V => { let n: V = [0, 0, 0]; r.forEach((p, i) => { n = add(n, cross(p, r[(i + 1) % r.length]!)); }); return n; };
export const deg = Math.PI / 180;

/** Flat-shaded vertex-colored triangles built straight into one mesh, so each vehicle part is one draw call. */
export class Geo {
  private pos: number[] = [];
  private nrm: number[] = [];
  private col: number[] = [];

  get triangles(): number { return this.pos.length / 9; }

  /** Babylon's front face has normal (a - b) x (c - b). Zero-area slivers from collapsed rings are dropped. */
  tri(a: V, b: V, c: V, rgb: RGB): void {
    const n = cross(sub(a, b), sub(c, b)), l = Math.hypot(n[0], n[1], n[2]);
    if (l < 1e-10) return;
    for (const p of [a, b, c]) { this.pos.push(p[0], p[1], p[2]); this.nrm.push(n[0] / l, n[1] / l, n[2] / l); this.col.push(rgb[0], rgb[1], rgb[2], 1); }
  }

  /** Skins closed cross-section rings in order; strip j of segment i gets paint(i, j), caps get paint(-1, -1). */
  loft(rings: readonly (readonly V[])[], paint: Paint, o: { loop?: boolean; caps?: boolean } = {}): void {
    const pick = typeof paint === "function" ? paint : () => paint;
    const n = rings.length, m = rings[0]!.length, cs = rings.map(center);
    for (let i = 0; i < (o.loop ? n : n - 1); i++) {
      const A = rings[i]!, B = rings[(i + 1) % n]!;
      const flip = dot(winding(A), sub(cs[(i + 1) % n]!, cs[i]!)) > 0; // a ring wound counterclockwise about the path would face inward
      for (let j = 0; j < m; j++) {
        const a = A[j]!, b = A[(j + 1) % m]!, c = B[(j + 1) % m]!, d = B[j]!, rgb = pick(i, j);
        if (flip) { this.tri(a, c, b, rgb); this.tri(a, d, c, rgb); } else { this.tri(a, b, c, rgb); this.tri(a, c, d, rgb); }
      }
    }
    if (o.caps) { this.cap(rings[0]!, sub(cs[0]!, cs[1]!), pick(-1, -1)); this.cap(rings[n - 1]!, sub(cs[n - 1]!, cs[n - 2]!), pick(-1, -1)); }
  }

  /** Fan over a convex ring, facing along out. */
  private cap(r: readonly V[], out: V, rgb: RGB): void {
    for (let k = 1; k < r.length - 1; k++) {
      const a = r[0]!, b = r[k]!, c = r[k + 1]!;
      if (dot(cross(sub(a, b), sub(c, b)), out) < 0) this.tri(a, c, b, rgb); else this.tri(a, b, c, rgb);
    }
  }

  /** Solid of revolution about the x axis through at; profile is a closed loop of (radius, x offset). */
  lathe(at: V, profile: readonly (readonly [number, number])[], segs: number, paint: RGB | ((j: number) => RGB)): void {
    const rings = Array.from({ length: segs }, (_, i) => {
      const a = (i / segs) * Math.PI * 2;
      return profile.map(([r, x]): V => [at[0] + x, at[1] + r * Math.cos(a), at[2] + r * Math.sin(a)]);
    });
    this.loft(rings, typeof paint === "function" ? (_i, j) => paint(j) : paint, { loop: true });
  }

  rod(a: V, b: V, r: number, rgb: RGB, sides = 6, caps = false): void {
    const d = unit(sub(b, a)), u = unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(d, u);
    const ring = (c: V) => Array.from({ length: sides }, (_, k) => add(add(c, u, r * Math.cos((k / sides) * Math.PI * 2)), v, r * Math.sin((k / sides) * Math.PI * 2)));
    this.loft([ring(a), ring(b)], rgb, { caps });
  }

  box(c: V, w: number, h: number, d: number, rgb: RGB): void {
    const ring = (z: number): V[] => [[c[0] - w / 2, c[1] - h / 2, z], [c[0] + w / 2, c[1] - h / 2, z], [c[0] + w / 2, c[1] + h / 2, z], [c[0] - w / 2, c[1] + h / 2, z]];
    this.loft([ring(c[2] - d / 2), ring(c[2] + d / 2)], rgb, { caps: true });
  }

  /** Curved strip (fender) around a hub on the x axis; angle 0 is straight up, positive leans toward +z. */
  arc(hub: V, r: number, from: number, to: number, segs: number, halfW: number, thick: number, rgb: RGB): void {
    const rings = Array.from({ length: segs + 1 }, (_, k) => {
      const a = (from + ((to - from) * k) / segs) * deg, e: V = [0, Math.cos(a), Math.sin(a)], p = add(hub, e, r);
      return [add(shift(p, -halfW), e, -thick / 2), add(shift(p, halfW), e, -thick / 2), add(shift(p, halfW), e, thick / 2), add(shift(p, -halfW), e, thick / 2)];
    });
    this.loft(rings, rgb, { caps: true });
  }

  /** Adds the triangles to plain mesh data, moved by `put` (points) and `turn` (normals). */
  into(m: MeshData, put: (p: V) => V, turn: (n: V) => V): void {
    for (let i = 0; i < this.pos.length; i += 3) {
      const p = put([this.pos[i]!, this.pos[i + 1]!, this.pos[i + 2]!]), n = turn([this.nrm[i]!, this.nrm[i + 1]!, this.nrm[i + 2]!]), c = (i / 3) * 4;
      m.indices.push(vert(m, [...p], [...n], [0, 0], [this.col[c]!, this.col[c + 1]!, this.col[c + 2]!, 1]));
    }
  }

  toMesh(name: string, scene: Scene, mat: StandardMaterial): Mesh {
    const m = new Mesh(name, scene), data = new VertexData();
    data.positions = new Float32Array(this.pos); data.normals = new Float32Array(this.nrm); data.colors = new Float32Array(this.col); // Babylon keeps these, at half the size of plain arrays
    data.indices = Uint32Array.from({ length: this.pos.length / 3 }, (_, i) => i);
    data.applyToMesh(m);
    m.material = mat;
    m.isPickable = false;
    m.checkCollisions = false;
    m.isVisible = false; // only the instances draw
    return m;
  }
}

/** Closed elliptical ring of n points around c in the plane facing the z axis; point 0 is on top, going toward +x. */
export function ellipseZ(c: V, rx: number, ry: number, n: number): V[] {
  return Array.from({ length: n }, (_, k): V => { const a = (k / n) * Math.PI * 2; return [c[0] + rx * Math.sin(a), c[1] + ry * Math.cos(a), c[2]]; });
}

/** A flat convex outline pushed along dir by depth into a solid plate (wings, fins, endplates). */
export function plate(g: Geo, outline: readonly V[], dir: V, depth: number, rgb: RGB): void {
  const d = unit(dir), back = outline.map((p) => add(p, d, -depth / 2)), front = outline.map((p) => add(p, d, depth / 2));
  g.loft([back, front], rgb, { caps: true });
}
