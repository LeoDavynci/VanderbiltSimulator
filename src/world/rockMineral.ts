// Mineral texture for garden stones: vertex colours from seeded noise, plus veins cut into the faces themselves.
// Pure functions of position and seed. No Babylon imports. Local axes: x across, y up from the ground, z along; meters.
import { CONFIG } from "../core/config";
import type { MeshData, V } from "./buildingGeometry";
import { tri, vert } from "./buildingGeometry";

type Rgb = readonly [number, number, number]; // also any fixed triple from CONFIG
/** A tone laid over the base where noise at freq (cycles per meter on each axis) runs from lo to hi. */
export interface MineralLayer {
  color: Rgb; freq: Rgb; lo: number; hi: number; amount: number;
  up?: number; // 1 keeps the tone on upward faces, -1 on steep and overhanging ones
}
/** Parallel seams: one about every `gap` meters along n, bent by up to `warp` meters. A missing share leaves some out. */
export interface MineralVeins { n: Rgb; gap: number; width: number; warp: number; color: Rgb; missing: number }
export interface Mineral {
  base: Rgb; jitter: number; // brightness spread from face to face
  layers: readonly MineralLayer[]; veins: readonly MineralVeins[];
  stain?: Rgb; // colour of a rock's hand placed stains
  specks?: readonly { color: Rgb; share: number; amount: number }[]; // grains: a share of all faces takes this colour
}
export type MineralName = keyof typeof CONFIG.boulders.minerals;
export const mineralOf = (name: MineralName): Mineral => CONFIG.boulders.minerals[name];

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (lo: number, hi: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)));
  return t * t * (3 - 2 * t);
};

/** Lattice hash in 0..1. */
export function hash3(x: number, y: number, z: number, seed: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 2147483647) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  h = Math.imul(h ^ (h >>> 16), 1597334677);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

/** Smooth value noise in 0..1, one cell per unit. */
export function noise3(x: number, y: number, z: number, seed: number): number {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z);
  const u = smooth(0, 1, x - xi), v = smooth(0, 1, y - yi), w = smooth(0, 1, z - zi);
  const row = (dy: number, dz: number): number => lerp(hash3(xi, yi + dy, zi + dz, seed), hash3(xi + 1, yi + dy, zi + dz, seed), u);
  return lerp(lerp(row(0, 0), row(1, 0), v), lerp(row(0, 1), row(1, 1), v), w);
}

/** Two octaves of noise, stretched back to about 0..1. */
export function fbm(x: number, y: number, z: number, seed: number): number {
  const n = noise3(x, y, z, seed) * 0.65 + noise3(x * 2.1, y * 2.1, z * 2.1, seed + 17) * 0.35;
  return Math.min(1, Math.max(0, (n - 0.5) * 1.5 + 0.5));
}

const mix = (a: Rgb, b: Rgb, t: number): Rgb => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

/** What a stone tells its colour function about a point besides where it is. */
export interface StonePoint { hollow?: number; stain?: number }

/** Remembers a value for a corner that neighbouring faces of one stone share. A corner belongs to a single stone, so `of` tells minerals apart. */
const remember = <T extends object, R>(calc: (p: V, of: T, seed: number) => R): ((p: V, of: T, seed: number) => R) => {
  const known = new WeakMap<V, { of: T; seed: number; value: R }>();
  return (p, of, seed) => {
    const old = known.get(p);
    if (old && old.of === of && old.seed === seed) return old.value;
    const value = calc(p, of, seed);
    known.set(p, { of, seed, value });
    return value;
  };
};
const layerNoise = remember((p, layers: readonly MineralLayer[], seed) =>
  layers.map((l, i) => fbm(p[0] * l.freq[0], p[1] * l.freq[1], p[2] * l.freq[2], seed + 101 * (i + 1))));

/** Colour of one surface point before face jitter. */
export function mineralColor(mineral: Mineral, p: V, n: V, seed: number, at: StonePoint = {}): Rgb {
  const R = CONFIG.boulders.garden;
  let c: Rgb = mineral.base;
  const noise = layerNoise(p, mineral.layers, seed);
  mineral.layers.forEach((l, i) => {
    const v = noise[i]!;
    const face = l.up === undefined ? 1 : l.up > 0 ? smooth(R.upFace[0], R.upFace[1], n[1]) : 1 - smooth(R.upFace[0], R.upFace[1], n[1]);
    c = mix(c, l.color, smooth(l.lo, l.hi, v) * l.amount * face);
  });
  if (mineral.stain && at.stain) { // streaks run sideways, so the noise is squeezed in height
    const s = fbm(p[0] * 2.2, p[1] * 13, p[2] * 2.2, seed + 7);
    c = mix(c, mineral.stain, Math.min(1, at.stain * (0.45 + s)));
  }
  const damp = 1 - smooth(R.footLow, R.footHigh, p[1] + (noise3(p[0] * 5, 0, p[2] * 5, seed + 3) - 0.5) * R.footWave);
  c = mix(c, R.footTone, damp * R.foot);
  const shade = 1 - R.hollowDark * Math.min(1, at.hollow ?? 0);
  return [c[0] * shade, c[1] * shade, c[2] * shade];
}

interface Piece { pts: V[]; vein?: Rgb }

/** Cut a flat polygon where a linear field crosses level: [below, above]. */
function split(pts: V[], f: number[], level: number): [V[], V[]] {
  const below: V[] = [], above: V[] = [];
  pts.forEach((p, i) => {
    const j = (i + 1) % pts.length, q = pts[j]!, a = f[i]! - level, b = f[j]! - level;
    (a <= 0 ? below : above).push(p);
    if (a * b < 0) {
      const t = a / (a - b), cut: V = [lerp(p[0], q[0], t), lerp(p[1], q[1], t), lerp(p[2], q[2], t)];
      below.push(cut); above.push(cut);
    }
  });
  return [below, above];
}

/** Split one face along every vein that crosses it, so a hairline seam stays sharp on big flat facets. */
export function veinPieces(pts: V[], veins: readonly MineralVeins[], seed: number): Piece[] {
  let pieces: Piece[] = [{ pts }];
  veins.forEach((vein, vi) => {
    const s = seed + 31 * (vi + 1);
    const swell = (p: V): number => fbm(p[0] * 4, p[1] * 4, p[2] * 4, s + 5) * 2.6 - 0.95; // seams pinch out and come back
    const field = (p: V): number => p[0] * vein.n[0] + p[1] * vein.n[1] + p[2] * vein.n[2]
      + (fbm(p[0] * 3, p[1] * 3, p[2] * 3, s) - 0.5) * 2 * vein.warp;
    pieces = pieces.flatMap((piece): Piece[] => {
      if (piece.vein) return [piece];
      const out: Piece[] = [];
      let rest = piece.pts;
      const f0 = rest.map(field), lo = Math.min(...f0), hi = Math.max(...f0);
      for (let k = Math.floor(lo / vein.gap) - 1; k <= Math.ceil(hi / vein.gap) + 1; k++) {
        if (hash3(k, 1, vi, s) < vein.missing) continue;
        const c = (k + (hash3(k, 0, vi, s) - 0.5) * 0.7) * vein.gap, half = vein.width * (0.3 + 0.7 * hash3(k, 2, vi, s)) / 2;
        if (c + half < lo || c - half > hi || rest.length < 3) continue;
        if (rest.every((p) => swell(p) < 0.15)) continue;
        const edge = (side: 1 | -1) => (p: V): number => field(p) - c - side * half * Math.max(0.02, swell(p));
        const [before, tail] = split(rest, rest.map(edge(-1)), 0);
        const [seam, after] = split(tail, tail.map(edge(1)), 0);
        if (before.length > 2) out.push({ pts: before });
        if (seam.length > 2) out.push({ pts: seam, vein: vein.color });
        rest = after;
      }
      if (rest.length > 2) out.push({ pts: rest });
      return out;
    });
  });
  return pieces;
}

/** How a finished stone sits in the world: base point on the ground and a clockwise yaw. */
export interface StonePlace { x: number; y: number; z: number; yaw: number }

/** One flat stone face from local points (outward normal n) with its mineral colours, veins cut in. */
export function addStoneFace(m: MeshData, place: StonePlace, pts: [V, V, V], n: V, mineral: Mineral, seed: number, face: number,
  at: (p: V) => StonePoint = () => ({})): void {
  const s = Math.sin(place.yaw), c = Math.cos(place.yaw);
  const wn: V = [n[0] * c + n[2] * s, n[1], -n[0] * s + n[2] * c];
  const tone = 1 + (hash3(face, 5, 9, seed) - 0.5) * 2 * mineral.jitter;
  let roll = hash3(face, 2, 7, seed);
  const grain = mineral.specks?.find((k) => (roll -= k.share) < 0);
  for (const piece of veinPieces(pts, mineral.veins, seed)) {
    const ids = piece.pts.map((p) => {
      const stone = mineralColor(mineral, p, n, seed, at(p));
      const col = piece.vein ? mix(stone, piece.vein, 0.85) : grain ? mix(stone, grain.color, grain.amount) : stone;
      return vert(m, [place.x + p[0] * c + p[2] * s, place.y + p[1], place.z - p[0] * s + p[2] * c], wn, [0, 0],
        [Math.min(1, col[0] * tone), Math.min(1, col[1] * tone), Math.min(1, col[2] * tone), 1]);
    });
    for (let i = 2; i < ids.length; i++) tri(m, ids[0]!, ids[i - 1]!, ids[i]!, wn);
  }
}

/** Unit normal of a triangle, or undefined when it has no area. `out` picks the outward side. */
export function faceNormal(a: V, b: V, c: V, out?: V): V | undefined {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  const n: V = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx], l = Math.hypot(...n);
  if (l < 1e-7) return undefined;
  const k = out && n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0 ? -1 / l : 1 / l;
  return [n[0] * k, n[1] * k, n[2] * k];
}
