import { CONFIG } from "../core/config";

// Pure: the wood of one tree form in unit-tree space (height 1, crown radius 1). The trunk bends and leans, limbs fork off its upper
// part toward the crown lobes, branches split off the limbs, and leafless trees add twigs. The crown is moved over the leaning top.

export type P3 = [number, number, number];
export type Lobe = readonly [number, number, number, number, number]; // x, y, z, radius, half height
/**
 * A tube along path with diameter d[k] at path[k]. Order 0 is the trunk, 1 limbs, 2 branches, 3 twigs. A bough other than the trunk starts
 * on its parent (an index into the bough list, always earlier) at share at of the parent's path, so thinner copies can re-seat it.
 */
export interface Bough { path: P3[]; d: number[]; order: 0 | 1 | 2 | 3; parent?: number; at?: number }
export interface TreeWood { boughs: Bough[]; top: P3; lobes: Lobe[] }

const hash = (i: number): number => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
/** Pure: the point at share t of a path, counted by path points. */
export const along = (path: readonly P3[], t: number): P3 => {
  const f = Math.min(0.9999, Math.max(0, t)) * (path.length - 1), i = Math.floor(f), k = f - i, a = path[i]!, b = path[i + 1]!;
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
};
/** Pure: the diameter at share t of a bough, counted the same way as along. */
export const diameterAt = (d: readonly number[], t: number): number => {
  const f = Math.min(0.9999, Math.max(0, t)) * (d.length - 1), i = Math.floor(f);
  return lerp(d[i]!, d[i + 1]!, f - i);
};
const taper = (n: number, d0: number, d1: number): number[] => Array.from({ length: n }, (_, k) => lerp(d0, d1, k / (n - 1)));

/** A gently arched path from a to b: the middle rises by lift and swings sideways by swing, and inner points wander by kink of the length. */
function arc(a: P3, b: P3, lift: number, swing: number, points: number, kink = 0, key = 0): P3[] {
  const dx = b[0] - a[0], dz = b[2] - a[2], h = Math.hypot(dx, dz) || 1, sx = -dz / h, sz = dx / h, len = Math.hypot(dx, b[1] - a[1], dz);
  return Array.from({ length: points }, (_, k) => {
    const t = k / (points - 1), bump = Math.sin(Math.PI * t), j = k > 0 && k < points - 1 ? kink * len : 0;
    const wx = (hash(key + k * 3.1) - 0.5) * j, wy = (hash(key + k * 5.7) - 0.5) * j * 0.6, wz = (hash(key + k * 7.3) - 0.5) * j;
    return [lerp(a[0], b[0], t) + sx * swing * bump + wx, lerp(a[1], b[1], t) + lift * bump + wy, lerp(a[2], b[2], t) + sz * swing * bump + wz];
  });
}

/** Pure: the trunk, limbs, branches and twigs of one tree form, and the crown lobes moved over the trunk's leaning top. ceiling: no branch grows above it. */
export function treeWood(trunkH: number, rawLobes: readonly Lobe[], seed: number, bare: boolean, ceiling = Infinity): TreeWood {
  const W = CONFIG.trees.wood, T = CONFIG.trees.trunk, h = (k: number) => hash(seed * 7.31 + k);
  // Trunk: starts under the ground so slopes and tilt never lift its foot, flares into a root foot, then leans toward one side and bows toward another.
  const lean = lerp(W.lean[0], W.lean[1], h(1)), la = h(2) * Math.PI * 2, ba = la + (h(3) - 0.5) * 3, bow = W.bow * (0.5 + h(4));
  const ts = [-W.sink / trunkH, 0, 0.04, 0.12, 0.28, 0.5, 0.75, 1];
  const trunk: P3[] = ts.map((t) => {
    const u = Math.max(0, t), l = lean * u ** 1.7, b = bow * Math.sin(Math.PI * u);
    return [Math.cos(la) * l + Math.cos(ba) * b, trunkH * t, Math.sin(la) * l + Math.sin(ba) * b];
  });
  const trunkD = ts.map((t) => { const u = Math.max(0, t); return lerp(T.bottom, T.top, u) * (1 + W.flare * Math.exp(-u / W.flareLen)); });
  const top = trunk[trunk.length - 1]!;
  const lobes: Lobe[] = rawLobes.map(([x, y, z, r, hh]) => [x + top[0], y, z + top[2], r, hh]);
  const boughs: Bough[] = [{ path: trunk, d: trunkD, order: 0 }];
  // A child bough starts on its parent's axis and is never thicker than the parent where it joins.
  const grow = (parent: number, at: number, rest: (s: P3) => P3[], d0: number, d1: number, order: 1 | 2 | 3): number => {
    const p = boughs[parent]!, path = rest(along(p.path, at)), j = Math.min(d0, diameterAt(p.d, at) * W.joinShare);
    boughs.push({ path, d: taper(path.length, j, Math.min(d1, j * 0.5)), order, parent, at });
    return boughs.length - 1;
  };
  // Limbs: spread around each lobe, starting along the upper trunk, reaching out to the lobe's sides.
  const count = Math.max(bare ? W.bareLimbs : W.limbs, lobes.length), reach = bare ? W.bareReach : W.leafyReach;
  const forkAt = (t: number): number => { // share along the trunk's points at height share t
    const i = Math.max(0, ts.findIndex((_, n) => n + 1 < ts.length && ts[n + 1]! >= t));
    return (i + (t - ts[i]!) / (ts[i + 1]! - ts[i]!)) / (ts.length - 1);
  };
  for (let i = 0; i < count; i++) {
    const [lx, ly, lz, r, hh] = lobes[i % lobes.length]!, inLobe = Math.ceil((count - (i % lobes.length)) / lobes.length), k = Math.floor(i / lobes.length);
    const a = h(10 + i) * 0.8 + (k / inLobe) * Math.PI * 2 + h(5) * 6.28, out = r * reach * (inLobe > 1 || lobes.length > 1 ? 1 : 0.6) * (0.7 + 0.3 * h(20 + i));
    const end: P3 = [lx + Math.cos(a) * out, ly + hh * lerp(-0.1, 0.45, h(30 + i)), lz + Math.sin(a) * out];
    const lo = forkAt(W.forkLow), at = lerp(lo, 1, h(40 + i));
    const d0 = T.limb * (0.85 + 0.3 * h(50 + i));
    let start: P3 = [0, 0, 0];
    const li = grow(0, at, (s) => { start = s; return arc(s, end, W.limbLift * (0.5 + h(60 + i)), (h(70 + i) - 0.5) * W.limbSwing, 5, W.kink, seed * 3.7 + i * 13); }, d0, d0 * 0.3, 1);
    // Branches off the limb, turned out to either side and a little up, and twigs off the branches.
    const len = Math.hypot(end[0] - start[0], end[1] - start[1], end[2] - start[2]);
    const [b0, b1] = bare ? W.bareBranches : W.branches, nb = b0 + Math.floor(h(80 + i) * (b1 - b0 + 1));
    for (let j = 0; j < nb; j++) {
      const side = (j % 2 ? 1 : -1) * lerp(0.5, 1.1, h(100 + i * 7 + j));
      const dir = Math.atan2(end[2] - start[2], end[0] - start[0]) + side, bl = len * lerp(0.3, 0.5, h(110 + i * 7 + j));
      const bi = grow(li, lerp(0.35, 0.85, (j + h(90 + i * 7 + j)) / nb), (s) => {
        const be: P3 = [s[0] + Math.cos(dir) * bl * 0.8, Math.min(ceiling, s[1] + bl * lerp(0.15, 0.6, h(120 + i * 7 + j))), s[2] + Math.sin(dir) * bl * 0.8];
        return arc(s, be, bl * 0.12, 0, 3, W.kink, seed * 5.3 + i * 17 + j);
      }, d0 * 0.45, d0 * 0.14, 2);
      const twigs = bare ? W.twigs : W.leafyTwigs;
      for (let m = 0; m < twigs; m++) {
        const key = i * 11 + j * 3 + m, ta = dir + (m % 2 ? 0.7 : -0.7) + (h(140 + key) - 0.5), tl = bl * lerp(0.35, 0.6, h(150 + key));
        grow(bi, lerp(0.45, 0.95, (m + h(130 + key)) / twigs), (s) => [s, [s[0] + Math.cos(ta) * tl * 0.8, Math.min(ceiling, s[1] + tl * 0.55), s[2] + Math.sin(ta) * tl * 0.8]], d0 * 0.18, d0 * 0.05, 3);
      }
    }
  }
  return { boughs, top, lobes };
}

/**
 * A drawn trunk standing in the world: m is its instance matrix, path its axis and rings its bark corners in unit-tree space.
 * reach is the bark's distance from the axis at the ground and height where the limbs fork, in meters. leafy: the crown hides the fork.
 */
export interface Trunk { m: Float32Array; path: readonly P3[]; rings: readonly P3[][]; reach: number; height: number; leafy: boolean; yaw0: number; hand: 1 | -1 }
type Out3 = { x: number; y: number; z: number };

const unit = ([x, y, z]: P3): P3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Pure: the corners of each ring of a tube, placed as Babylon's CreateTube (Path3D frames) places them. */
export function trunkRings(path: readonly P3[], d: readonly number[], sides: number): P3[][] {
  let binormal: P3 = [0, 0, 0];
  return path.map((p, i) => {
    const t = unit(sub(path[i + 1] ?? p, path[i - 1] ?? p));
    const n = unit(i > 0 ? cross(binormal, t) : cross(t, Math.abs(Math.abs(t[1]) - 1) > 0.001 ? [0, -1, 0] : [1, 0, 0]));
    binormal = unit(cross(t, n));
    return Array.from({ length: sides }, (_, k): P3 => {
      const a = (k / sides) * Math.PI * 2, c = (Math.cos(a) * d[i]!) / 2, s = (Math.sin(a) * d[i]!) / 2;
      return [p[0] + n[0] * c + binormal[0] * s, p[1] + n[1] * c + binormal[1] * s, p[2] + n[2] * c + binormal[2] * s];
    });
  });
}

const toWorld = (m: Float32Array, x: number, y: number, z: number, out: Out3): void => {
  out.x = x * m[0]! + y * m[4]! + z * m[8]! + m[12]!; out.y = x * m[1]! + y * m[5]! + z * m[9]! + m[13]!; out.z = x * m[2]! + y * m[6]! + z * m[10]! + m[14]!;
};

const rise = (m: Float32Array, p: P3): number => p[0] * m[1]! + p[1] * m[5]! + p[2] * m[9]!; // world height of a unit-tree point over the instance's origin
const toward = (a: P3, b: P3, c: P3, d: P3, g: number, f: number, e: 0 | 1 | 2): number => // on the face a b (below) c d (above), g across and f up: two flat triangles, cut from b to c
  f + g <= 1 ? a[e] + g * (b[e] - a[e]) + f * (c[e] - a[e]) : d[e] + (1 - g) * (c[e] - d[e]) + (1 - f) * (b[e] - d[e]);

/** The point on the bark h meters above the trunk's base and around turns (0 to 1) about it. axis gets the middle of the trunk at that height. */
export function barkPoint(t: Trunk, h: number, around: number, out: Out3, axis?: Out3): void {
  const { m, path, rings } = t, last = path.length - 2, n = rings[0]!.length;
  const k = (around - Math.floor(around)) * n, j = Math.floor(k) % n, g = k - Math.floor(k), j1 = (j + 1) % n;
  // The rings lean with the trunk, so one ring is much higher on one side: look for the height on this side only.
  const up = (i: number): number => lerp(rise(m, rings[i]![j]!), rise(m, rings[i]![j1]!), g);
  let i = 0;
  while (i < last && up(i + 1) < h) i++;
  const a = rings[i]![j]!, b = rings[i]![j1]!, c = rings[i + 1]![j]!, d = rings[i + 1]![j1]!;
  const y0 = up(i), y1 = up(i + 1), cut = lerp(rise(m, c), rise(m, b), g); // heights on the lower ring, the upper ring and the cut between the triangles
  const f = Math.min(1, Math.max(0, h < cut ? ((h - y0) / (cut - y0 || 1)) * (1 - g) : 1 - g + ((h - cut) / (y1 - cut || 1)) * g));
  toWorld(m, toward(a, b, c, d, g, f, 0), toward(a, b, c, d, g, f, 1), toward(a, b, c, d, g, f, 2), out);
  if (!axis) return;
  let q = 0;
  while (q < last && rise(m, path[q + 1]!) < h) q++;
  const p = path[q]!, r = path[q + 1]!, w = Math.min(1, Math.max(0, (h - rise(m, p)) / (rise(m, r) - rise(m, p))));
  toWorld(m, lerp(p[0], r[0], w), lerp(p[1], r[1], w), lerp(p[2], r[2], w), axis);
}

/** How far around the trunk (turns) the bark faces the world direction (dx, dz). */
export const barkSide = (t: Trunk, dx: number, dz: number): number => {
  const turns = (t.hand * (Math.atan2(dx, dz) - t.yaw0)) / (Math.PI * 2);
  return turns - Math.floor(turns);
};

export function makeTrunk(m: Float32Array, path: readonly P3[], rings: readonly P3[][], leafy: boolean): Trunk {
  const t: Trunk = { m, path, rings, reach: 0, height: path[path.length - 1]![1] * m[5]!, leafy, yaw0: 0, hand: 1 };
  const yaw = (corner: number): number => {
    const p = { x: 0, y: 0, z: 0 }, c = { x: 0, y: 0, z: 0 };
    barkPoint(t, 0, corner / rings[0]!.length, p, c);
    t.reach = Math.hypot(p.x - c.x, p.z - c.z);
    return Math.atan2(p.x - c.x, p.z - c.z);
  };
  t.yaw0 = yaw(0);
  t.hand = Math.sin(yaw(1) - t.yaw0) > 0 ? 1 : -1;
  return t;
}
