// Pure geometry for the bronze "Condition of Man" (1998) and its wedge bed between Calhoun, Garland and Benson. No Babylon imports.
// Sculpture frame: origin on the disc top under the post, meters, +y up, +z toward the east viewer, +x to that viewer's left (south).
import { CONFIG } from "../core/config";
import { icosphere, rng } from "./boulderGeometry";
import { emptyMesh, tri, vert, type MeshData, type Pt, type V } from "./buildingGeometry";

export type Rgb = readonly [number, number, number];
type HeightAt = (x: number, z: number) => number;
export type Paint = (p: V, n: V, i: number, j: number) => Rgb;
const K = CONFIG.conditionOfMan;

export const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: V): V => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const mixV = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const blend = (a: Rgb, b: Rgb, t: number): Rgb => { const k = Math.min(1, Math.max(0, t)); return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; };
export const scale = (c: Rgb, k: number): Rgb => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
export const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const spline = (a: number, b: number, c: number, d: number, t: number): number =>
  0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

/** Cheap smooth noise in -1..1 for patina and casting unevenness. */
export function wander([x, y, z]: V, f: number): number {
  return (Math.sin(f * (x + 1.7 * y) + 1.3 * Math.sin(f * 1.31 * z)) + Math.sin(f * 1.73 * (y - 0.6 * z) + 1.7 * Math.sin(f * 0.83 * x + 2)) + Math.sin(f * 2.9 * (z + 0.8 * x - 0.5 * y))) / 3;
}

/** Skins rings of equal length with shared, averaged normals. A loop joins the last ring back to the first, turned by `shift` points. */
export function skin(m: MeshData, rings: V[][], paint: Paint, loopShift?: number): void {
  const n = rings.length, k = rings[0]!.length;
  const normals = rings.map((r) => r.map((): V => [0, 0, 0]));
  const quads: [number, number][][] = [];
  let facing = 0;
  const centers = rings.map((r) => r.reduce<V>((s, p) => add(s, p, 1 / k), [0, 0, 0]));
  for (let i = 0; i < (loopShift === undefined ? n - 1 : n); i++) for (let j = 0; j < k; j++) {
    const wrap = i === n - 1, i2 = wrap ? 0 : i + 1, s = wrap ? loopShift! : 0, j1 = (j + 1) % k;
    const at: [number, number][] = [[i, j], [i, j1], [i2, (j1 + s) % k], [i2, (j + s) % k]];
    const [a, b, c, d] = at.map(([r, q]) => rings[r]![q]!) as [V, V, V, V];
    const f = cross(sub(c, a), sub(d, b));
    facing += dot(f, sub(mixV(a, c, 0.5), mixV(centers[i]!, centers[i2]!, 0.5)));
    for (const [r, q] of at) normals[r]![q] = add(normals[r]![q]!, f);
    quads.push(at);
  }
  const sign = facing < 0 ? -1 : 1;
  const ids = rings.map((r, i) => r.map((p, j) => { const v = unit(normals[i]![j]!), o: V = [v[0] * sign, v[1] * sign, v[2] * sign]; return vert(m, p, o, [0, 0], [...paint(p, o, i, j), 1]); }));
  for (const at of quads) {
    for (const t of [[at[0]!, at[1]!, at[2]!], [at[0]!, at[2]!, at[3]!]]) {
      const [p, q, r] = t.map(([g, h]) => rings[g]![h]!) as [V, V, V], [a, b, c] = t.map(([g, h]) => ids[g]![h]!) as [number, number, number];
      const f = cross(sub(q, p), sub(r, p));
      if (Math.hypot(...f) < 1e-9) continue; // collapsed at a cap
      const out = t.reduce<V>((s, [g, h]) => add(s, normals[g]![h]!, sign), [0, 0, 0]);
      tri(m, a, b, c, out);
    }
  }
}

/** Flat face, split into a fan, facing along n. */
export function flat(m: MeshData, ring: readonly V[], n: V, rgb: Rgb): void {
  const ids = ring.map((p) => vert(m, p, n, [0, 0], [...rgb, 1]));
  for (let i = 1; i < ids.length - 1; i++) tri(m, ids[0]!, ids[i]!, ids[i + 1]!, n);
}
const facet = (m: MeshData, a: V, b: V, c: V, away: V, rgb: Rgb): void => {
  const n = unit(cross(sub(b, a), sub(c, a)));
  if (Math.hypot(...cross(sub(b, a), sub(c, a))) < 1e-9) return;
  flat(m, [a, b, c], dot(n, sub(a, away)) < 0 ? [-n[0], -n[1], -n[2]] : n, rgb);
};

export interface BandStation { c: V; wide: V; face: V; half: number; thick: number; bulge: number; roll: number; k: number }

/** The band's frame at t in 0..1 round the ring from the bottom, south side first. `face` turns half a circle over one lap. */
export function bandStation(t: number): BandStation {
  const S = K.band.stations, n = S.length, u = t * n, i = Math.floor(u), f = u - i;
  const row = (j: number): readonly number[] => S[((j % n) + n) % n]!;
  const val = (q: number): number => {
    const lap = (j: number): number => (q === 4 ? -180 * Math.floor(j / n) : 0);
    return spline(row(i - 1)[q]! + lap(i - 1), row(i)[q]! + lap(i), row(i + 1)[q]! + lap(i + 1), row(i + 2)[q]! + lap(i + 2), f);
  };
  const c: V = [val(0), val(1), val(2)], e = 1e-3;
  const slope = (q: number): number => {
    const at = (g: number): number => spline(row(i - 1)[q]!, row(i)[q]!, row(i + 1)[q]!, row(i + 2)[q]!, g);
    return at(f + e) - at(f - e);
  };
  const tx = slope(0), ty = slope(1), l = Math.hypot(tx, ty), out: V = [ty / l, -tx / l, 0];
  const roll = (val(4) * Math.PI) / 180, cos = Math.cos(roll), sin = Math.sin(roll);
  return { c, wide: add([0, 0, cos], out, sin), face: add([0, 0, -sin], out, cos), half: val(3), thick: val(5), bulge: val(6), roll, k: u };
}

const power = (v: number, p: number): number => Math.sign(v) * Math.abs(v) ** p;

function bandPaint(rings: BandStation[]): Paint {
  const C = K.band.colors;
  return (p, n, i) => {
    const st = rings[i]!, out: V = unit([p[0], p[1] - K.band.middle, 0]);
    const outer = smooth(-0.25, 0.25, dot(n, out)), y = p[1];
    const south = smooth(-0.1, 0.15, p[0]);
    let outside = blend(blend(C.lowNorth, C.gold, south), C.brown, smooth(0.32, 0.62, y + 0.07 * wander(p, 11)));
    outside = blend(outside, C.grey, smooth(0.55, 0.85, y + 0.1 * wander(p, 9)));
    outside = blend(C.keel, outside, smooth(0.03, 0.17, y + 0.04 * wander(p, 13)));
    const inside = blend(C.floor, C.hollow, smooth(0.3, 0.62, y + 0.08 * wander(p, 8)));
    let rgb = blend(inside, outside, outer);
    rgb = blend(rgb, C.scuff, 0.55 * outer * smooth(0.3, 0.62, wander(p, 34) * 0.6 + wander(p, 17) * 0.6) * (1 - smooth(0.7, 0.9, y))); // worn pale scratches
    const drip = smooth(0.3, 0.8, Math.sin(st.k * 74) * 0.7 + Math.sin(st.k * 23 + p[2] * 40) * 0.4) * smooth(0.5, 0.95, n[2] + 0.5 * n[1]);
    rgb = blend(rgb, C.drip, 0.7 * drip * Math.exp(-(((st.k - K.band.dripAt) / 0.35) ** 2)));
    const T = K.band.tear, cut = st.k - T.at - T.slant * (dot(sub(p, st.c), st.wide) / st.half);
    if (dot(n, st.face) < 0.3 && cut > 0 && cut < 0.06) rgb = scale(rgb, 0.6); // shadowed step under the torn lip
    return scale(rgb, 1 + 0.09 * wander(p, 47) + 0.05 * wander(p, 90));
  };
}

/** The rolled bronze strip: a one sided loop, thick through the keel, thin at the crest, with a torn lip on the west face at the top. */
export function addBand(m: MeshData): void {
  const B = K.band, rings: V[][] = [], at: BandStation[] = [];
  const T = B.tear, laps = Array.from({ length: B.segments }, (_, i) => (i + 0.31) / B.segments);
  for (let i = 0; i < T.rings; i++) laps.push((T.at + T.reach * (2 * ((i + 0.5) / T.rings) - 1)) / B.stations.length); // finer rings across the tear
  for (const t of laps.sort((a, b) => a - b)) {
    const s = bandStation(t);
    at.push(s);
    rings.push(Array.from({ length: B.around }, (_, j): V => {
      const a = ((j + 0.5) / B.around) * Math.PI * 2, w = power(Math.cos(a), 0.62), side = Math.sin(a), h = Math.sign(side);
      const keel = s.bulge * Math.max(0, h * Math.cos(s.roll)) * (1 - w * w); // belly only on whichever face is outside here
      let off = h * (s.thick * Math.abs(side) ** 0.5 + keel);
      if (h < 0) {
        const d = s.k - (T.at + T.slant * w); // the lip climbs slowly, then drops off
        off -= (d < 0 ? Math.exp(d / T.rise) : Math.exp(-d / T.drop)) * T.height * (1 + T.nose * Math.exp(-(((w + 0.85) / 0.3) ** 2)) + 0.5 * Math.sin(w * 7 + 1)) * Math.abs(side) ** 0.5;
      }
      return add(add(s.c, s.wide, w * s.half), s.face, off);
    }));
  }
  skin(m, rings, bandPaint(at), B.around / 2);
}

export type Joint = readonly [number, number, number, number]; // x, y, z, radius

/** A tapered limb through its joints: round sections on a spline, with closed round ends. */
export function addLimb(m: MeshData, joints: readonly Joint[], paint: Paint, sides: number, steps = 4): void {
  const path: Joint[] = [];
  const g = (i: number): Joint => joints[Math.min(joints.length - 1, Math.max(0, i))]!;
  for (let i = 0; i < joints.length - 1; i++) for (let s = 0; s < steps; s++) path.push([0, 1, 2, 3].map((q) => spline(g(i - 1)[q]!, g(i)[q]!, g(i + 1)[q]!, g(i + 2)[q]!, s / steps)) as unknown as Joint);
  path.push(g(joints.length - 1));
  addTube(m, path, paint, sides);
}

function addTube(m: MeshData, path: readonly Joint[], paint: Paint, sides: number): void {
  const p = (i: number): V => [path[i]![0], path[i]![1], path[i]![2]], n = path.length;
  const rings: V[][] = [];
  let u: V | null = null;
  const ring = (c: V, r: number, a: V, b: V): V[] => Array.from({ length: sides }, (_, k) => { const q = (k / sides) * Math.PI * 2; return add(add(c, a, r * Math.cos(q)), b, r * Math.sin(q)); });
  for (let i = 0; i < n; i++) {
    const d = unit(sub(p(Math.min(n - 1, i + 1)), p(Math.max(0, i - 1)))), ref: V = u ?? (Math.abs(d[1]) < 0.8 ? [0, 1, 0] : [1, 0, 0]);
    const a = unit(sub(ref, [d[0] * dot(ref, d), d[1] * dot(ref, d), d[2] * dot(ref, d)])), b = cross(d, a), r = path[i]![3];
    u = a;
    if (i === 0) for (const q of [0.02, 0.6]) rings.push(ring(add(p(0), d, -r * Math.sqrt(1 - q * q)), r * q, a, b));
    rings.push(ring(p(i), r, a, b));
    if (i === n - 1) for (const q of [0.6, 0.02]) rings.push(ring(add(p(i), d, r * Math.sqrt(1 - q * q)), r * q, a, b));
  }
  skin(m, rings, paint);
}

/** An ellipsoid with half axes a, b and c (vectors at right angles). */
export function addOval(m: MeshData, at: V, a: V, b: V, c: V, paint: Paint, sides = 10, rows = 7): void {
  const rings = Array.from({ length: rows }, (_, i) => {
    const t = lerp(-1, 1, i / (rows - 1)) * (Math.PI / 2) * 0.998;
    return Array.from({ length: sides }, (_, j) => { const q = (j / sides) * Math.PI * 2; return add(add(add(at, b, Math.sin(t)), a, Math.cos(t) * Math.cos(q)), c, Math.cos(t) * Math.sin(q)); });
  });
  skin(m, rings, paint);
}

export interface FigurePose {
  pelvis: V; waist: V; chest: V; neck: V; head: V; // spine
  hipSide: V; chestSide: V; // from the figure's first side to its second
  look: V; // where the blank face points
  arms: readonly [readonly [V, V], readonly [V, V]]; // elbow and hand, first side then second
  legs: readonly [readonly [V, V, V], readonly [V, V, V]]; // knee, ankle, toe direction
  tone: Rgb;
}

/** A small faceless figure, about 0.55 m tall standing: jointed tapered limbs on a flattened torso. */
export function addFigure(m: MeshData, f: FigurePose): void {
  const F = K.figure, r = F.radii;
  const paint: Paint = (p, n) => scale(blend(f.tone, F.shine, 0.3 * smooth(0.2, 0.9, n[1]) + 0.14 * wander(p, 60)), 1 + 0.12 * wander(p, 95));
  const hs = unit(f.hipSide), cs = unit(f.chestSide);
  // Torso: flattened sections from the seat to the neck, turned from the hip line to the shoulder line.
  const spine: [V, number, number, V][] = [
    [add(f.pelvis, sub(f.pelvis, f.waist), 0.62), 0.012, 0.01, hs],
    [add(f.pelvis, sub(f.pelvis, f.waist), 0.4), r.hip * 0.8, r.hip * 0.66, hs],
    [f.pelvis, r.hip, r.hip * 0.78, hs],
    [mixV(f.pelvis, f.waist, 0.6), r.waist * 1.1, r.waist * 0.8, hs],
    [f.waist, r.waist, r.waist * 0.72, unit(add(hs, cs))],
    [mixV(f.waist, f.chest, 0.55), r.chest * 0.88, r.chest * 0.62, cs],
    [f.chest, r.chest, r.chest * 0.68, cs],
    [mixV(f.chest, f.neck, 0.5), r.chest * 0.92, r.chest * 0.55, cs],
    [mixV(f.chest, f.neck, 0.82), r.chest * 0.5, r.chest * 0.38, cs],
    [f.neck, r.neck, r.neck, cs],
    [mixV(f.neck, f.head, 0.6), r.neck * 0.9, r.neck * 0.9, cs],
  ];
  const rings = spine.map(([c, a, b, side], i) => {
    const d = unit(sub(spine[Math.min(spine.length - 1, i + 1)]![0], spine[Math.max(0, i - 1)]![0]));
    const s = unit(sub(side, [d[0] * dot(side, d), d[1] * dot(side, d), d[2] * dot(side, d)])), t = cross(d, s);
    return Array.from({ length: F.torsoSides }, (_, k) => { const q = (k / F.torsoSides) * Math.PI * 2; return add(add(c, s, a * power(Math.cos(q), 0.85)), t, b * power(Math.sin(q), 0.9)); });
  });
  skin(m, rings, paint);
  const look = unit(f.look), up = unit(sub(f.head, f.neck)), fwd = unit(sub(look, [up[0] * dot(look, up), up[1] * dot(look, up), up[2] * dot(look, up)])), ear = cross(up, fwd);
  const H = r.head, times = (v: V, k: number): V => [v[0] * k, v[1] * k, v[2] * k];
  addOval(m, f.head, times(ear, H * 0.8), times(unit(add(up, fwd, 0.12)), H * 1.12), times(fwd, H * 0.98), paint, 12, 9);
  addOval(m, add(add(f.head, fwd, H * 0.32), up, -H * 0.52), times(ear, H * 0.5), times(up, H * 0.5), times(fwd, H * 0.55), paint, 8, 5); // jaw, no features
  f.arms.forEach(([elbow, hand], i) => {
    const s = i ? 1 : -1, shoulder = add(mixV(f.chest, f.neck, 0.42), cs, s * r.chest * 0.98);
    const near = mixV(shoulder, elbow, 0.45), fore = mixV(elbow, hand, 0.3);
    addLimb(m, [[...mixV(f.chest, shoulder, 0.72), r.arm * 1.05], [...shoulder, r.arm * 1.18], [...near, r.arm], [...elbow, r.arm * 0.72], [...fore, r.arm * 0.82], [...hand, r.arm * 0.42]], paint, F.sides, 3);
    const d = unit(sub(hand, elbow)), wide = unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : cs)), thin = cross(d, wide);
    addOval(m, add(hand, d, r.arm * 0.7), times(wide, r.arm * 0.72), times(d, r.arm * 1.1), times(thin, r.arm * 0.36), paint, 8, 5);
    for (const [spread, long] of [[-0.55, 1.9], [0, 2.2], [0.5, 1.95], [1.1, 1.1]] as const) {
      const root = add(add(hand, d, r.arm * (spread > 1 ? 0.5 : 1.2)), wide, spread * r.arm * 0.6), tip = add(add(root, d, r.arm * long * 0.62), wide, spread * r.arm * 0.5);
      addTube(m, [[...root, r.arm * 0.2], [...tip, r.arm * 0.13]], paint, 5);
    }
  });
  f.legs.forEach(([knee, ankle, toe], i) => {
    const s = i ? 1 : -1, hip = add(add(f.pelvis, sub(f.pelvis, f.waist), 0.16), hs, s * r.hip * 0.56);
    const calf = mixV(knee, ankle, 0.3), thigh = mixV(hip, knee, 0.4);
    addLimb(m, [[...hip, r.thigh], [...thigh, r.thigh * 0.93], [...knee, r.thigh * 0.62], [...calf, r.thigh * 0.66], [...ankle, r.thigh * 0.34]], paint, F.sides, 3);
    const d = unit(toe), side = unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : hs)), top = cross(side, d);
    addOval(m, add(ankle, d, r.foot * 0.55), times(side, r.foot * 0.36), times(d, r.foot), times(top, r.foot * 0.28), paint, 8, 7);
  });
}

/** Everything cast in bronze: post, band and the four figures. */
export function bronzeMesh(): MeshData {
  const m = emptyMesh(), P = K.post;
  const paint: Paint = (p) => scale(P.color, 1 + 0.15 * wander(p, 30));
  const round = (r: number, y: number): V[] => Array.from({ length: 24 }, (_, k): V => [r * Math.cos((k / 24) * Math.PI * 2), y, r * Math.sin((k / 24) * Math.PI * 2)]);
  skin(m, [round(P.radius * 1.08, -0.01), round(P.radius * 1.08, 0.006), round(P.radius, 0.012), round(P.radius, P.height + 0.05)], paint);
  const lifted = emptyMesh();
  addBand(lifted);
  for (const f of K.figures) addFigure(lifted, f as unknown as FigurePose);
  const base = m.positions.length / 3;
  for (let i = 0; i < lifted.positions.length; i++) m.positions.push(lifted.positions[i]! + (i % 3 === 1 ? P.height : 0));
  m.normals.push(...lifted.normals); m.colors.push(...lifted.colors); m.uvs.push(...lifted.uvs);
  for (const i of lifted.indices) m.indices.push(i + base);
  return m;
}

/** Oval granite disc with a polished, speckled top and a rough chipped edge, on a round pale stone drum. y 0 is the disc top. */
export function addPedestal(m: MeshData): void {
  const D = K.disc, rand = rng(D.seed), n = D.sides, rough = Array.from({ length: n }, () => 1 + (rand() - 0.5) * D.wobble);
  const rim = (k: number, grow: number, y: number, chip: number): V => {
    const a = (k / n) * Math.PI * 2, r = rough[k % n]! * grow;
    return [(D.size[0] / 2) * Math.cos(a) * r + (rand() - 0.5) * chip, y + (rand() - 0.5) * chip * 0.8, (D.size[1] / 2) * Math.sin(a) * r + (rand() - 0.5) * chip];
  };
  const layers = D.rim.map(([grow, y, chip]) => { const r = Array.from({ length: n }, (_, k) => rim(k, grow!, y! * D.thick, chip!)); return r; });
  const heart: V = [0, -D.thick / 2, 0];
  for (let l = 0; l < layers.length - 1; l++) for (let k = 0; k < n; k++) {
    const a = layers[l]![k]!, b = layers[l]![(k + 1) % n]!, c = layers[l + 1]![(k + 1) % n]!, d = layers[l + 1]![k]!;
    for (const t of rand() < 0.5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]) facet(m, t[0]!, t[1]!, t[2]!, [heart[0], t[0]![1] * 0.5 + heart[1] * 0.5, heart[2]], scale(D.edge, 0.78 + rand() * 0.44));
  }
  // Polished top: speckled facets in rings, each a slightly different grey.
  const top = layers[0]!, tone = (): Rgb => scale(blend(D.top, D.fleck, rand() * 0.3), 0.98 + rand() * 0.04);
  const steps = [1, 0.84, 0.66, 0.46, 0.24, 0];
  for (let s = 0; s < steps.length - 1; s++) for (let k = 0; k < n; k++) {
    const at = (q: number, f: number): V => { const p = top[q % n]!; return [p[0] * f, s === 0 && f === 1 ? p[1] : 0, p[2] * f]; };
    const a = at(k, steps[s]!), b = at(k + 1, steps[s]!), c = at(k + 1, steps[s + 1]!), d = at(k, steps[s + 1]!);
    facet(m, a, b, c, [0, -1, 0], tone()); facet(m, a, c, d, [0, -1, 0], tone());
  }
  const R = K.drum, segs = 28, bottom = -D.thick - R.height - 0.12;
  for (let k = 0; k < segs; k++) {
    const p = (q: number, y: number): V => [R.radius * Math.cos((q / segs) * Math.PI * 2), y, R.radius * Math.sin((q / segs) * Math.PI * 2)];
    const mid = ((k + 0.5) / segs) * Math.PI * 2, out: V = [Math.cos(mid), 0, Math.sin(mid)], ys = [-D.thick * 0.9, -D.thick - 0.2, -D.thick - 0.47, bottom + 0.17, bottom];
    const streak = 0.5 + 0.5 * Math.sin(k * 2.1) * Math.sin(k * 0.7 + 1);
    for (let i = 0; i < ys.length - 1; i++) flat(m, [p(k, ys[i]!), p(k + 1, ys[i]!), p(k + 1, ys[i + 1]!), p(k, ys[i + 1]!)], out, scale(blend(R.color, R.stain, streak * [0.75, 0.45, 0.35, 0.9][i]!), 0.95 + rand() * 0.1));
  }
}

export const inRing = (x: number, z: number, ring: readonly Pt[]): boolean => {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i]!, [bx, bz] = ring[j]!;
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return inside;
};

/** Distance from a point to the ring's outline. */
export function edgeDistance(x: number, z: number, ring: readonly Pt[]): number {
  let best = Infinity;
  ring.forEach(([ax, az], i) => {
    const [bx, bz] = ring[(i + 1) % ring.length]!, dx = bx - ax, dz = bz - az;
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
  });
  return best;
}

/** Jittered points on a square grid, inside the ring and at least `inset` from its edge. */
export function scatter(ring: readonly Pt[], step: number, inset: number, seed: number, jitter = 0.7): { x: number; z: number; r: number }[] {
  const rand = rng(seed), out: { x: number; z: number; r: number }[] = [];
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]);
  for (let x = Math.min(...xs); x < Math.max(...xs); x += step) for (let z = Math.min(...zs); z < Math.max(...zs); z += step) {
    const px = x + step * (0.5 + (rand() - 0.5) * jitter), pz = z + step * (0.5 + (rand() - 0.5) * jitter), r = rand();
    if (inRing(px, pz, ring) && edgeDistance(px, pz, ring) >= inset) out.push({ x: px, z: pz, r });
  }
  return out;
}

export interface Cobble { x: number; z: number; r: number }

/** Dart-thrown river cobbles, big ones first, packed toward the tip of the bed and clear of the plaque stone. */
export function packCobbles(ring: readonly Pt[], tip: Pt, stone: Pt): Cobble[] {
  const C = K.cobbles, rand = rng(C.seed), out: Cobble[] = [];
  for (let i = 0; i < C.tries && out.length < C.max; i++) {
    const size = lerp(C.size[1], C.size[0], Math.min(1, (i / C.tries) * 1.6)) / 2, a = rand() * Math.PI * 2, d = C.reach * Math.sqrt(rand());
    const x = tip[0] + Math.cos(a) * d, z = tip[1] + Math.sin(a) * d;
    if (!inRing(x, z, ring) || edgeDistance(x, z, ring) < size * 0.55 || Math.hypot(x - stone[0], z - stone[1]) < K.plaque.stone[0] * 0.6 + size * 0.7) continue;
    if (d > C.solid && rand() < (d - C.solid) / (C.reach - C.solid)) continue; // the pack thins out into the leaves
    if (out.some((o) => Math.hypot(o.x - x, o.z - z) < (o.r + size) * C.pack)) continue;
    out.push({ x, z, r: size });
  }
  return out;
}

const BALL = icosphere(1);
/** One waterworn stone: a squashed, slightly lumpy ball in flat facets, half sunk. */
export function addCobble(m: MeshData, x: number, y: number, z: number, r: number, seed: number): void {
  const C = K.cobbles, rand = rng(seed), yaw = rand() * Math.PI, s = Math.sin(yaw), c = Math.cos(yaw);
  const long = r * (1.05 + rand() * 0.35), across = r * (0.78 + rand() * 0.2), tall = r * (0.55 + rand() * 0.3), base = C.colors[Math.floor(rand() * C.colors.length)]!;
  const pts = BALL.points.map(([a, b, d]): V => { const k = 1 + (rand() - 0.5) * 0.13, u = a * long * k, w = d * across * k; return [x + u * c + w * s, y + tall * (b * k + 0.3), z - u * s + w * c]; });
  for (const [i, j, k] of BALL.faces) {
    const a = pts[i]!, b = pts[j]!, d = pts[k]!;
    if (Math.max(a[1], b[1], d[1]) < y - 0.01) continue;
    const h = smooth(-0.1, 0.9, ((a[1] + b[1] + d[1]) / 3 - y) / tall);
    facet(m, a, b, d, [x, y + tall * 0.3, z], scale(base, 0.68 + 0.3 * h + rand() * 0.12));
  }
}

/** Fallen leaves: small folded, tilted plates in tans and rusts. */
export function addLeaf(m: MeshData, x: number, y: number, z: number, r: number, seed: number): void {
  const L = K.leaves, rand = rng(seed), yaw = rand() * Math.PI * 2, rgb = scale(L.colors[Math.floor(rand() * L.colors.length)]!, 0.8 + rand() * 0.35);
  const s = Math.sin(yaw), c = Math.cos(yaw), at = (u: number, h: number, w: number): V => [x + u * c + w * s, y + h, z - u * s + w * c];
  const tilt = (rand() - 0.5) * r * 0.8, curl = r * (0.15 + rand() * 0.45), w = r * (0.55 + rand() * 0.3);
  const stem = at(-r, 0.01 + Math.max(0, tilt), 0), tip = at(r, 0.01 + Math.max(0, -tilt), 0), left = at(r * 0.1, 0.012 + curl, w), right = at(-r * 0.05, 0.012 + curl * rand(), -w);
  facet(m, stem, tip, left, [x, y - 9, z], rgb); facet(m, stem, tip, right, [x, y - 9, z], scale(rgb, 0.88));
}

/** A clump of arching strap leaves. Each blade is a single-sided strip in two bends; the material draws both sides. */
export function addClump(m: MeshData, x: number, y: number, z: number, height: number, blades: number, width: number, colors: readonly Rgb[], seed: number): void {
  const rand = rng(seed);
  for (let i = 0; i < blades; i++) {
    const a = rand() * Math.PI * 2, reach = height * (0.35 + rand() * 0.95), h = height * (0.6 + rand() * 0.4), d: V = [Math.cos(a), 0, Math.sin(a)], side: V = [-d[2] * width / 2, 0, d[0] * width / 2];
    const root: V = [x + d[0] * height * 0.18 * rand(), y - 0.01, z + d[2] * height * 0.18 * rand()], mid = add(add(root, d, reach * 0.45), [0, h, 0], 0.92), tip = add(add(root, d, reach), [0, h * (0.55 + rand() * 0.35), 0]);
    const n = unit([d[0] * 0.35, 1, d[2] * 0.35]), rgb = scale(colors[Math.floor(rand() * colors.length)]!, 0.82 + rand() * 0.36), foot = [...scale(rgb, 0.45), 1], full = [...rgb, 1], light = [...scale(rgb, 1.18), 1];
    const p = [vert(m, add(root, side), n, [0, 0], foot), vert(m, sub(root, side), n, [0, 0], foot), vert(m, add(mid, side), n, [0, 0], full), vert(m, sub(mid, side), n, [0, 0], full), vert(m, tip, n, [0, 0], light)];
    m.indices.push(p[0]!, p[1]!, p[2]!, p[1]!, p[3]!, p[2]!, p[2]!, p[3]!, p[4]!);
  }
}

/** Ground cover, leaves and stones for the wedge bed, in the coordinates of `ring` (x east, z north). */
export function addBed(stone: MeshData, plants: MeshData, ring: readonly Pt[], tip: Pt, slab: Pt, statue: Pt, groundAt: HeightAt): Cobble[] {
  const cobbles = packCobbles(ring, tip, slab), lift = K.bed.lift, C = K.clumps, L = K.leaves;
  cobbles.forEach((c, i) => addCobble(stone, c.x, groundAt(c.x, c.z) + lift, c.z, c.r, K.cobbles.seed + 31 * i));
  scatter(ring, L.step, 0.02, L.seed, 1).forEach((p, i) => addLeaf(stone, p.x, groundAt(p.x, p.z) + lift, p.z, lerp(L.size[0], L.size[1], p.r), L.seed + 17 * i));
  scatter(ring, C.step, 0.16, C.seed).forEach((p, i) => {
    if (p.r > C.keep || Math.hypot(p.x - statue[0], p.z - statue[1]) < K.drum.radius + 0.1 || Math.hypot(p.x - tip[0], p.z - tip[1]) < K.cobbles.solid) return;
    addClump(plants, p.x, groundAt(p.x, p.z) + lift, p.z, lerp(C.height[0], C.height[1], (p.r * 7) % 1), C.blades, C.width, C.colors, C.seed + 13 * i);
  });
  return cobbles;
}

/** Dense liriope for the neighbouring islands. */
export function addGroundcover(plants: MeshData, ring: readonly Pt[], seed: number, groundAt: HeightAt): void {
  const G = K.liriope;
  scatter(ring, G.step, 0.12, seed).forEach((p, i) => addClump(plants, p.x, groundAt(p.x, p.z) + K.bed.lift, p.z, lerp(G.height[0], G.height[1], p.r), G.blades, G.width, G.colors, seed + 13 * i));
}
