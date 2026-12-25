// K1 Speed's barriers: two closed loops of red and white plastic rail over a black strip, their springs, and the walls karts really hit.
// Local hall coordinates (shared/k1Track.ts). Pure, no Babylon.
import { K1_LAP_M, K1_TRACK_WIDTH, k1At, k1Project } from "../../shared/k1Track";
import { CONFIG } from "../core/config";
import { tri, vert, type MeshData, type V } from "./buildingGeometry";
import { addBox, seeded } from "./buildingParts";

const B = CONFIG.k1Hall.barrier, C = CONFIG.k1Hall.colors;
export const K1_EDGE = K1_TRACK_WIDTH / 2;
export type Side = -1 | 1; // left of the lap (the infield) or right of it
type Rgba = readonly number[];
type Run = readonly [number, number];

/** Where the rail is red, in meters past the line, read off the venue's own track map. White between. */
const RED: Record<Side, readonly Run[]> = {
  [-1]: [[8.3, 17.6], [29.9, 37.7], [42.5, 48.2], [56.5, 63], [68.5, 75], [83.1, 97.9], [110.2, 119], [129.1, 143.6], [152.4, 165], [175.3, 184.8], [194.4, 201.2],
    [216.7, 222.5], [225.3, 230.3], [236.1, 241.1], [257, 266], [271.5, 277.5], [285.3, 295.8]],
  [1]: [[2.5, 10.5], [17.8, 23.5], [27.9, 35.4], [49.2, 60.5], [73.5, 81], [87.1, 92.2], [100.5, 107.5], [115.5, 122.6], [124.5, 131], [136.9, 143.1], [153.7, 161.2],
    [169.8, 180.1], [189.1, 196.9], [204, 210.5], [215.2, 229], [242.1, 248.6], [253.9, 259.5], [264.5, 271], [277, 283], [286.5, 292.3]],
};
/** Kerb ticks on the inside of the tight corners, off the same map. */
const KERBS: Record<Side, readonly Run[]> = {
  [-1]: [[16.5, 25], [84, 95], [107, 112], [127, 130], [198.5, 209], [247, 250], [259, 264], [284.5, 296]],
  [1]: [[37.5, 47], [66, 69], [118, 123], [217, 236]],
};
const inside = (runs: readonly Run[], s: number): boolean => runs.some(([a, b]) => s >= a && s < b);
const STEPS = Math.round(K1_LAP_M / B.drawStep), onStep = (s: number): number => (Math.round((s * STEPS) / K1_LAP_M) * K1_LAP_M) / STEPS; // colors change where the drawn pieces meet
export const k1RedAt = (side: Side, s: number): boolean => inside(RED[side], s);

/** `out` meters behind the face of the barrier, away from the karts. */
export const behindBarrier = (side: Side, s: number, out: number): { x: number; z: number; yaw: number } => k1At(s, side * (K1_EDGE + out));
/** Meters from a point to the nearest barrier face, negative on the track. */
export const clearOfTrack = (x: number, z: number): number => Math.abs(k1Project(x, z).side) - K1_EDGE;

export function frustum(m: MeshData, x: number, y: number, z: number, r0: number, r1: number, h: number, seg: number, c: Rgba): void {
  tube(m, [x, y, z], [x, y + h, z], r0, seg, c, r1);
}
/** Round bar between two points, closed at both ends, narrowing to r1. */
export function tube(m: MeshData, a: V, b: V, r: number, seg: number, c: Rgba, r1 = r): void {
  const d: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), f: V = [d[0] / l, d[1] / l, d[2] / l];
  const p: V = Math.abs(f[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], cr = (u: V, v: V): V => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const s0 = cr(f, p), sl = Math.hypot(...s0), s: V = [s0[0] / sl, s0[1] / sl, s0[2] / sl], t = cr(s, f);
  const n = (i: number): V => { const q = (i / seg) * 2 * Math.PI, u = Math.cos(q), v = Math.sin(q); return [s[0] * u + t[0] * v, s[1] * u + t[1] * v, s[2] * u + t[2] * v]; };
  const at = (o: V, i: number, k: number): V => { const q = n(i); return [o[0] + q[0] * k, o[1] + q[1] * k, o[2] + q[2] * k]; };
  const lo: number[] = [], hi: number[] = [];
  for (let i = 0; i < seg; i++) { lo.push(vert(m, at(a, i, r), n(i), [0, 0], c)); hi.push(vert(m, at(b, i, r1), n(i), [0, 0], c)); }
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg, q = n(i + 0.5); tri(m, lo[i]!, lo[j]!, hi[j]!, q); tri(m, lo[i]!, hi[j]!, hi[i]!, q); }
  for (const [o, k, dir] of [[a, r, -1], [b, r1, 1]] as const) {
    if (k < 0.01) continue;
    const q: V = [f[0] * dir, f[1] * dir, f[2] * dir], ids = Array.from({ length: seg }, (_, i) => vert(m, at(o, i, k), q, [0, 0], c));
    for (let i = 1; i < seg - 1; i++) tri(m, ids[0]!, ids[i]!, ids[i + 1]!, q);
  }
}

/** The walls karts slide along: one closed strip a side, exactly on the edge of the track, facing it, far taller than the rail that is drawn. */
export function addBarrierColliders(m: MeshData): void {
  const n = Math.round(K1_LAP_M / B.colliderStep), white: Rgba = [1, 1, 1, 1];
  for (const side of [-1, 1] as const) {
    const ids = Array.from({ length: n }, (_, i) => {
      const p = behindBarrier(side, (i * K1_LAP_M) / n, 0), nx = -side * Math.cos(p.yaw), nz = side * Math.sin(p.yaw);
      return { n: [nx, 0, nz] as V, lo: vert(m, [p.x, -B.colliderSink, p.z], [nx, 0, nz], [0, 0], white), hi: vert(m, [p.x, B.colliderHeight, p.z], [nx, 0, nz], [0, 0], white) };
    });
    ids.forEach((a, i) => { const b = ids[(i + 1) % n]!; tri(m, a.lo, b.lo, b.hi, a.n); tri(m, a.lo, b.hi, a.hi, a.n); });
  }
}

type Part = "strip" | "rail" | "back";
/** The section of the rail: meters behind the face, height. The karts' side is a black rubber strip under the rounded top, the back is two bulges of plastic. */
const SECTION: readonly (readonly [number, number, Part])[] = [
  [0.035, 0.015, "strip"], [0.025, 0.13, "strip"], [0.03, 0.315, "strip"], [0.012, 0.325, "rail"], [0, 0.37, "rail"], [0, 0.44, "rail"], [0.018, 0.5, "rail"], [0.06, 0.54, "rail"], [0.12, 0.55, "rail"],
  [0.18, 0.535, "rail"], [0.22, 0.49, "rail"], [0.23, 0.43, "back"], [0.215, 0.375, "back"], [0.185, 0.325, "back"], [0.185, 0.29, "back"], [0.215, 0.24, "back"], [0.23, 0.18, "back"], [0.215, 0.11, "back"], [0.17, 0.06, "back"], [0.17, 0.06, "back"],
];
const shaded = (c: Rgba, k: number): Rgba => [c[0]! * k, c[1]! * k, c[2]! * k, 1];

export function addBarriers(m: MeshData): void {
  const n = STEPS, scuff = seeded("k1 scuffs");
  for (const side of [-1, 1] as const) {
    const at = (s: number, j: number, off = 0): V => { const [out, y] = SECTION[j]!, p = behindBarrier(side, s, out + off); return [p.x, y, p.z]; };
    // Across the section and up: the slope of the profile, turned a quarter, points out of the plastic.
    const normals = SECTION.map((_, j) => { const a = SECTION[Math.max(0, j - 1)]!, b = SECTION[Math.min(SECTION.length - 1, j + 1)]!, dt = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dt, dy) || 1; return [-dy / l, dt / l] as const; });
    const normal = (yaw: number, j: number): V => { const [t, y] = normals[j]!; return [side * Math.cos(yaw) * t, y, -side * Math.sin(yaw) * t]; };
    for (let i = 0; i < n; i++) {
      const s0 = (i * K1_LAP_M) / n, s1 = ((i + 1) * K1_LAP_M) / n, red = k1RedAt(side, (s0 + s1) / 2), y0 = k1At(s0).yaw, y1 = k1At(s1).yaw, worn = 0.92 + 0.24 * scuff();
      for (let j = 0; j < SECTION.length - 1; j++) {
        const part = SECTION[j]![2];
        const c = part === "strip" ? shaded(C.black, worn * (j ? 1 : 1.5)) : shaded(red ? C.red : C.white, j > 15 ? 0.8 : j === 13 || j === 14 ? 0.86 : 1);
        const na = normal(y0, j), nb = normal(y1, j), a = vert(m, at(s0, j), na, [0, 0], c), b = vert(m, at(s1, j), nb, [0, 0], c);
        const d = vert(m, at(s1, j + 1), normal(y1, j + 1), [0, 0], c), e = vert(m, at(s0, j + 1), normal(y0, j + 1), [0, 0], c);
        tri(m, a, b, d, na); tri(m, a, d, e, na);
      }
    }
    addJoints(m, side, at);
  }
}

/** The plastic comes in lengths of about 3 m, hooked together with a rounded tongue and four bolts. */
function addJoints(m: MeshData, side: Side, at: (s: number, j: number, off?: number) => V): void {
  const pieces = Math.round(K1_LAP_M / B.piece), edges = RED[side].flat().map(onStep);
  for (let k = 0; k < pieces; k++) {
    // A joint slides to the nearest change of color, since a length is one color.
    const even = (k * K1_LAP_M) / pieces, near = edges.reduce((a, b) => (Math.abs(b - even) < Math.abs(a - even) ? b : a)), s = Math.abs(near - even) < B.piece / 2 ? near : even;
    const redBefore = k1RedAt(side, s - 0.25), change = redBefore !== k1RedAt(side, s + 0.25), into = redBefore ? 1 : -1, w = B.seam / 2; // the red tongue goes into the white
    for (let j = 0; j < SECTION.length - 2; j++) {
      const lift = j < 7 ? -0.003 : 0.003, up = j > 6 && j < 10 ? 0.003 : 0, raise = (p: V): V => [p[0], p[1] + up, p[2]];
      const yaw = k1At(s).yaw, nn: V = j < 6 ? [-side * Math.cos(yaw), 0, side * Math.sin(yaw)] : j < 10 ? [0, 1, 0] : [side * Math.cos(yaw), 0, -side * Math.sin(yaw)];
      const q = [at(s - w, j, lift), at(s + w, j, lift), at(s + w, j + 1, lift), at(s - w, j + 1, lift)].map((p) => vert(m, raise(p), nn, [0, 0], C.seam));
      tri(m, q[0]!, q[1]!, q[2]!, nn); tri(m, q[0]!, q[2]!, q[3]!, nn);
    }
    const p = behindBarrier(side, s, 0.236), n: V = [side * Math.cos(p.yaw), 0, -side * Math.sin(p.yaw)], r = B.tongue;
    const spot = (ds: number, y: number, off: number): V => [p.x + Math.sin(p.yaw) * ds + n[0] * off, y, p.z + Math.cos(p.yaw) * ds + n[2] * off];
    const fan = (cs: number, cy: number, rr: number, off: number, c: Rgba, seg: number): void => {
      const mid = vert(m, spot(cs, cy, off), n, [0, 0], c), rim = Array.from({ length: seg }, (_, i) => { const a = (i / seg) * 2 * Math.PI; return vert(m, spot(cs + Math.cos(a) * rr, cy + Math.sin(a) * rr, off), n, [0, 0], c); });
      rim.forEach((v, i) => tri(m, mid, v, rim[(i + 1) % seg]!, n));
    };
    if (change) { fan(r * 0.55 * into, 0.3, r, 0, C.seam, 14); fan(r * 0.5 * into, 0.3, r * 0.93, 0.003, C.red, 14); }
    for (const [ds, y] of [[-0.09, 0.45], [0.09, 0.45], [-0.09, 0.16], [0.09, 0.16]] as const) fan(ds, y, 0.014, 0.002, C.steel, 5);
  }
}

/** Springs on floor posts push the rail back out. A post stands only where there is floor for it. */
export function addSprings(m: MeshData): void {
  for (const side of [-1, 1] as const) {
    const n = Math.round(K1_LAP_M / B.springEvery);
    for (let i = 0; i < n; i++) {
      const s = ((i + 0.5) * K1_LAP_M) / n, a = behindBarrier(side, s, 0.22), b = behindBarrier(side, s, B.postOut);
      if (clearOfTrack(b.x, b.z) < B.postOut - 0.05) continue;
      const nx = side * Math.cos(a.yaw), nz = -side * Math.sin(a.yaw), y = B.springY, yaw = a.yaw, c = C.black;
      addBox(m, b.x + nx * 0.02, 0, b.z + nz * 0.02, 0.24, 0.015, 0.2, yaw, C.steelDark);
      addBox(m, b.x, 0.015, b.z, 0.05, y + 0.05, 0.07, yaw, c);
      tube(m, [b.x - nx * 0.02, y, b.z - nz * 0.02], [b.x + nx * 0.1, y, b.z + nz * 0.1], B.foot, 12, i % 3 ? shaded(c, 1.5) : c); // the rubber foot people see from behind
      const turns = 7, seg = 7, r = B.springR, len = B.postOut - 0.24, tx = Math.sin(yaw), tz = Math.cos(yaw);
      const on = (k: number, rr: number): { p: V; n: V } => { const q = (k / seg) * 2 * Math.PI, d = 0.22 + (len * k) / (turns * seg), h = Math.cos(q), v = Math.sin(q), o = behindOf(a, nx, nz, d - 0.22);
        return { p: [o[0] + tx * h * rr, y + v * rr, o[1] + tz * h * rr], n: [tx * h, v, tz * h] }; };
      for (let k = 0; k < turns * seg; k++) {
        const e = on(k, r), f = on(k + 1, r), w = 0.011; // a flat ribbon seen from both sides stands in for round wire
        const q = [[e, -w], [f, -w], [f, w], [e, w]] as const, pts = q.map(([o, d]): V => [o.p[0] + nx * d, o.p[1], o.p[2] + nz * d]);
        for (const sgn of [1, -1] as const) {
          const nn: V = [e.n[0] * sgn, e.n[1] * sgn, e.n[2] * sgn], ids = pts.map((v) => vert(m, v, nn, [0, 0], C.spring));
          tri(m, ids[0]!, ids[1]!, ids[2]!, nn); tri(m, ids[0]!, ids[2]!, ids[3]!, nn);
        }
      }
    }
  }
}
const behindOf = (a: { x: number; z: number }, nx: number, nz: number, d: number): [number, number] => [a.x + nx * d, a.z + nz * d];

/** Low red and white blocks that a kart runs over, sloping up to the barrier. Drawn only, so nothing trips on them. */
export function addKerbs(m: MeshData): void {
  for (const side of [-1, 1] as const) for (const [from, to] of KERBS[side]) {
    const n = Math.max(2, Math.round((to - from) / B.kerbTick)), up: V = [0, 1, 0];
    for (let i = 0; i < n; i++) {
      const s0 = from + ((to - from) * i) / n, s1 = from + ((to - from) * (i + 1)) / n, c = i % 2 ? C.white : C.red;
      const q = ([[s0, 0.004, -B.kerbWidth], [s1, 0.004, -B.kerbWidth], [s1, B.kerbHeight, 0.02], [s0, B.kerbHeight, 0.02]] as const).map(([s, y, out]) => { const p = behindBarrier(side, s, out); return vert(m, [p.x, y, p.z], up, [0, 0], c); });
      tri(m, q[0]!, q[1]!, q[2]!, up); tri(m, q[0]!, q[2]!, q[3]!, up);
    }
  }
}
