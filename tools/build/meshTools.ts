// Small mesh helpers for tools/build/people.ts: normals, short rays, hems, keeping one layer of cloth outside another.
export interface Surf { pos: Float64Array; tri: number[] }

export function normals(s: Surf): Float64Array {
  const n = new Float64Array(s.pos.length), p = s.pos;
  for (let t = 0; t < s.tri.length; t += 3) {
    const a = s.tri[t]! * 3, b = s.tri[t + 1]! * 3, c = s.tri[t + 2]! * 3;
    const ux = p[a]! - p[b]!, uy = p[a + 1]! - p[b + 1]!, uz = p[a + 2]! - p[b + 2]!, vx = p[c]! - p[b]!, vy = p[c + 1]! - p[b + 1]!, vz = p[c + 2]! - p[b + 2]!;
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
    for (const i of [a, b, c]) { n[i]! += x; n[i + 1]! += y; n[i + 2]! += z; }
  }
  for (let i = 0; i < n.length; i += 3) { const l = Math.hypot(n[i]!, n[i + 1]!, n[i + 2]!) || 1; n[i]! /= l; n[i + 1]! /= l; n[i + 2]! /= l; }
  return n;
}

const BIN = 0.02;
/** Finds the nearest triangle along short rays, both sides of it. */
export class Caster {
  private bins = new Map<number, number[]>();
  constructor(private s: Surf) {
    for (let t = 0; t < s.tri.length; t += 3) {
      const y = [0, 1, 2].map((k) => s.pos[s.tri[t + k]! * 3 + 1]!);
      for (let b = Math.floor(Math.min(...y) / BIN); b <= Math.floor(Math.max(...y) / BIN); b++) { const l = this.bins.get(b); if (l) l.push(t); else this.bins.set(b, [t]); }
    }
  }
  /** Distance to the first hit within max, or Infinity. */
  cast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, max: number): number {
    let best = Infinity;
    const p = this.s.pos, y1 = oy + dy * max;
    for (let b = Math.floor(Math.min(oy, y1) / BIN); b <= Math.floor(Math.max(oy, y1) / BIN); b++) for (const t of this.bins.get(b) ?? []) {
      const A = this.s.tri[t]! * 3, B = this.s.tri[t + 1]! * 3, C = this.s.tri[t + 2]! * 3;
      const e1x = p[B]! - p[A]!, e1y = p[B + 1]! - p[A + 1]!, e1z = p[B + 2]! - p[A + 2]!, e2x = p[C]! - p[A]!, e2y = p[C + 1]! - p[A + 1]!, e2z = p[C + 2]! - p[A + 2]!;
      const hx = dy * e2z - dz * e2y, hy = dz * e2x - dx * e2z, hz = dx * e2y - dy * e2x, det = e1x * hx + e1y * hy + e1z * hz;
      if (Math.abs(det) < 1e-14) continue;
      const sx = ox - p[A]!, sy = oy - p[A + 1]!, sz = oz - p[A + 2]!, u = (sx * hx + sy * hy + sz * hz) / det;
      if (u < -1e-6 || u > 1 + 1e-6) continue;
      const qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x, v = (dx * qx + dy * qy + dz * qz) / det;
      if (v < -1e-6 || u + v > 1 + 1e-6) continue;
      const d = (e2x * qx + e2y * qy + e2z * qz) / det;
      if (d >= 0 && d <= max && d < best) best = d;
    }
    return best;
  }
}

/** Which points of `s` lie under `cover`: something is within `out` along the normal, or already poked through by up to `in`. */
export function covered(s: Surf, n: Float64Array, cover: Caster, out: number, inward: number): Uint8Array {
  const r = new Uint8Array(s.pos.length / 3), p = s.pos;
  for (let i = 0; i < r.length; i++) {
    const k = i * 3;
    if (cover.cast(p[k]!, p[k + 1]!, p[k + 2]!, n[k]!, n[k + 1]!, n[k + 2]!, out) < Infinity || (inward > 0 && cover.cast(p[k]!, p[k + 1]!, p[k + 2]!, -n[k]!, -n[k + 1]!, -n[k + 2]!, inward) < Infinity)) r[i] = 1;
  }
  return r;
}
export function neighbors(s: Surf): number[][] {
  const out: Set<number>[] = Array.from({ length: s.pos.length / 3 }, () => new Set<number>());
  for (let t = 0; t < s.tri.length; t += 3) for (let k = 0; k < 3; k++) { const a = s.tri[t + k]!, b = s.tri[t + (k + 1) % 3]!; out[a]!.add(b); out[b]!.add(a); }
  return out.map((x) => [...x]);
}
const ROW = 0.015, COLS = 40;
/** Keeps the outer cloth at least `gap` outside the inner one where `use` says so, moving points away from the axis of the limb or trunk they are round.
 *  How far is a smooth map over height and direction, so double hems and bands keep their place on each other. */
export function pushOutside(outer: Surf, inner: Caster, gap: number, use: (y: number, i: number) => boolean, axis: (x: number) => number, reach = 0.05): void {
  const p = outer.pos, maps = new Map<number, Map<number, number>>(), n = p.length / 3;
  const polar = (i: number): { c: number; x: number; z: number; row: number; col: number } | null => {
    const c = axis(p[i * 3]!), dx = p[i * 3]! - c, l = Math.hypot(dx, p[i * 3 + 2]!);
    return l < 0.01 || !use(p[i * 3 + 1]!, i) ? null : { c, x: dx / l, z: p[i * 3 + 2]! / l, row: p[i * 3 + 1]! / ROW, col: (Math.atan2(dx, p[i * 3 + 2]!) / (Math.PI * 2) + 1) * COLS };
  };
  const key = (r: number, c: number): number => r * COLS + ((c % COLS) + COLS) % COLS;
  for (let i = 0; i < n; i++) {
    const q = polar(i);
    if (!q) continue;
    const hit = inner.cast(p[i * 3]! + q.x * reach, p[i * 3 + 1]!, p[i * 3 + 2]! + q.z * reach, -q.x, 0, -q.z, reach + gap);
    if (hit === Infinity) continue;
    let m = maps.get(q.c); if (!m) maps.set(q.c, (m = new Map()));
    for (let r = -1; r <= 1; r++) for (let c = -1; c <= 1; c++) { const k = key(Math.floor(q.row) + r, Math.floor(q.col) + c); m.set(k, Math.max(m.get(k) ?? 0, reach + gap - hit)); }
  }
  for (const [c, m] of maps) {
    let at = m;
    for (let round = 0; round < 2; round++) { const old = at; at = new Map(); for (const k of old.keys()) { const r = Math.floor(k / COLS), q = k % COLS; let s = 0; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) s += old.get(key(r + y, q + x)) ?? old.get(k)!; at.set(k, s / 9); } }
    maps.set(c, at);
  }
  for (let i = 0; i < n; i++) {
    const q = polar(i), m = q && maps.get(q.c);
    if (!q || !m) continue;
    const r = q.row - 0.5, c = q.col - 0.5, r0 = Math.floor(r), c0 = Math.floor(c), v = (y: number, x: number): number => m.get(key(y, x)) ?? 0;
    const k = (v(r0, c0) * (c0 + 1 - c) + v(r0, c0 + 1) * (c - c0)) * (r0 + 1 - r) + (v(r0 + 1, c0) * (c0 + 1 - c) + v(r0 + 1, c0 + 1) * (c - c0)) * (r - r0);
    p[i * 3]! += q.x * k; p[i * 3 + 2]! += q.z * k;
  }
}
/** Edges with one triangle, as (from, to) in the triangle's own order. */
export function openEdges(tri: number[]): [number, number][] {
  const seen = new Map<string, [number, number]>();
  for (let t = 0; t < tri.length; t += 3) for (let k = 0; k < 3; k++) {
    const a = tri[t + k]!, b = tri[t + (k + 1) % 3]!, back = `${b}_${a}`;
    if (seen.has(back)) seen.delete(back); else seen.set(`${a}_${b}`, [a, b]);
  }
  return [...seen.values()];
}
/** Closes holes of a few edges with a fan. Returns the new triangles. */
export function plugs(tri: number[], most: number): number[] {
  const next = new Map(openEdges(tri)), out: number[] = [], done = new Set<number>();
  for (const a of next.keys()) {
    if (done.has(a)) continue;
    const loop = [a];
    done.add(a);
    for (let b = next.get(a); b !== undefined && b !== a && !done.has(b); b = next.get(b)) { loop.push(b); done.add(b); }
    if (loop.length <= most) for (let k = 1; k + 1 < loop.length; k++) out.push(loop[0]!, loop[k + 1]!, loop[k]!);
  }
  return out;
}
