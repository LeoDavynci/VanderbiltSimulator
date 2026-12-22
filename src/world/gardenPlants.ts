// Pure low-poly garden plants for planted beds: small trees, shrubs, grasses, ferns, straw and fallen leaves (Garland rock garden).
// Every plant is seeded, so it looks the same on each load. Looks live in CONFIG.gardenPlants. Axes: +x east, +y up, +z north.
// No Babylon imports.
import type { GardenPatch, GardenPlant, GardenPatchKind, GardenPlantKind } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { rng } from "./boulderGeometry";
import { clipPolygonToChunk } from "./pathsGeometry";
import { levelsOf, tri, vert, type Levels, type MeshData, type V } from "./buildingGeometry";

const G = CONFIG.gardenPlants;
type Rgb = readonly [number, number, number];
type Rand = () => number;
type GroundAt = (x: number, z: number) => number;

export interface TreeLook {
  stems: number; // 1 for a trunk with a leader, more for stems that spread from the ground
  fork: number; // height share where the first limb leaves
  girth: number; // trunk radius per meter of height
  limbs: number; twigs: number; sprigs: number; // limbs per tree, twigs per limb, sprigs per twig
  rise: readonly [number, number]; // limb angle over the horizon in degrees, lowest and topmost limb
  sweep: number; // how much a limb bends up (or down) toward its tip
  profile: readonly [number, number, number]; // crown radius share at the fork, the middle and the top
  bark: Rgb; twig: Rgb;
  leaves: number; leaf: readonly [number, number]; // count, length and width in meters
  hang: number; // 0 leaves follow the twig, 1 they hang
  colors: readonly Rgb[];
  tips?: Rgb; // leaf tips turn this color
  low?: number; // share of the crown, from the bottom, that still holds leaves
}
export interface MoundLook {
  leaves: number; leaf: readonly [number, number]; colors: readonly Rgb[]; tips?: Rgb;
  lift: number; // 0 leaves lie flat on the dome, 1 they point out and up
  body?: number; // size of the solid middle, as a share of the dome
  core: Rgb; flowers?: number; flower?: Rgb;
}
export interface GrassLook {
  blades: number; width: number; lean: number; minHeight: number; root: Rgb; colors: readonly Rgb[];
  plumes?: number; plume?: Rgb; // seed heads near the blade tips
}

const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V): V => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const shade = (c: Rgb, k: number): Rgb => [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k)];
const heading = (a: number, rise: number): V => [Math.sin(a) * Math.cos(rise), Math.sin(rise), Math.cos(a) * Math.cos(rise)];
const RAD = Math.PI / 180, GOLDEN = Math.PI * (3 - Math.sqrt(5));
const jitter = (rand: Rand): number => 1 + (rand() - 0.5) * G.jitter;
const pick = (list: readonly Rgb[], rand: Rand): Rgb => list[Math.floor(rand() * list.length)]!;

/** One flat face. Its normal leans toward the sky so thin leaves light evenly; `out` picks the visible side, without it both show. */
function facet(m: MeshData, p: readonly [V, V, V], colors: readonly [Rgb, Rgb, Rgb], out?: V): void {
  const g = unit(cross(sub(p[1], p[0]), sub(p[2], p[0])));
  const sides = !out ? [1, -1] : [g[0] * out[0] + g[1] * out[1] + g[2] * out[2] < 0 ? -1 : 1];
  for (const side of sides) {
    const face: V = [g[0] * side, g[1] * side, g[2] * side];
    const n = unit([face[0], face[1] + G.skyLean, face[2]]);
    const [a, b, c] = p.map((q, i) => vert(m, q, n, [0, 0], [...colors[i]!, 1])) as [number, number, number];
    tri(m, a, b, c, face);
  }
}

const KEEP = CONFIG.siteLod.keep, GROWN = Math.sqrt(KEEP);
/** The far version keeps every nth leaf or blade, by its order in the plant, and grows it to cover for the others. */
const kept = (i: number): boolean => i % KEEP === 0;

/** The i-th leaf of its plant: a kite shaped leaf from its stalk along dir, folded a little on its midrib; one bigger triangle from afar. */
function leaf({ near: m, far }: Levels, i: number, at: V, dir: V, up: V, size: readonly [number, number], base: Rgb, tip: Rgb, both: boolean): void {
  if (kept(i)) {
    const across = unit(cross(dir, up)), long = size[0] * GROWN, half = size[1] * GROWN / 2, foot = add(at, dir, (size[0] - long) / 2);
    facet(far, [add(foot, across, half), add(foot, across, -half), add(foot, dir, long)], [base, base, tip], both ? undefined : up);
  }
  const side = unit(cross(dir, up)), face = cross(side, dir), [len, width] = size;
  const mid = add(add(at, dir, len * 0.42), face, width * G.fold);
  const l = add(mid, side, width / 2), r = add(mid, side, -width / 2), end = add(at, dir, len);
  const root = add(at, face, -width * G.fold * 0.5), out = both ? undefined : up;
  if (len < G.plainLeaf) { facet(m, [l, r, end], [base, base, tip], out); return; } // too small for a fold to show
  facet(m, [root, l, end], [base, base, tip], out);
  facet(m, [root, r, end], [shade(base, 0.9), shade(base, 0.9), shade(tip, 0.9)], out);
}

/** Tapered limb between two points; r1 of 0 closes it to a point. */
function limb(m: MeshData, a: V, b: V, r0: number, r1: number, sides: number, color: Rgb): void {
  const d = unit(sub(b, a)), side = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), other = cross(d, side);
  const ring = (c: V, r: number, k: number): V => { const t = k / sides * Math.PI * 2; return add(add(c, side, Math.cos(t) * r), other, Math.sin(t) * r); };
  for (let k = 0; k < sides; k++) {
    const p = ring(a, r0, k), q = ring(a, r0, k + 1), out = add(ring([0, 0, 0], 1, k), ring([0, 0, 0], 1, k + 1));
    if (r1 <= 0) { facet(m, [p, q, b], [color, color, color], out); continue; }
    const s = ring(b, r1, k), t = ring(b, r1, k + 1);
    facet(m, [p, q, t], [color, color, color], out);
    facet(m, [p, t, s], [color, color, color], out);
  }
}

interface Twig { at: V; dir: V }

function branch({ near: m, far }: Levels, look: TreeLook, start: V, dir: V, reach: number, r0: number, rand: Rand, twigs: Twig[]): void {
  const S = G.tree, points: V[] = [start];
  let d = dir;
  for (let i = 0; i < S.segments; i++) {
    points.push(add(points[i]!, d, reach / S.segments));
    d = unit(add(add(d, [0, 1, 0], look.sweep / S.segments), [rand() - 0.5, rand() - 0.5, rand() - 0.5], S.wander));
  }
  for (let i = 0; i < S.segments; i++) {
    const last = i === S.segments - 1;
    for (const level of [m, far]) limb(level, points[i]!, points[i + 1]!, r0 * (1 - i / S.segments), last ? 0 : r0 * (1 - (i + 1) / S.segments), 3, mixRgb(look.bark, look.twig, (i + 1) / S.segments));
  }
  for (let k = 0; k < look.twigs; k++) {
    const t = S.twigFrom + (1 - S.twigFrom) * (k + rand() * 0.6) / look.twigs, f = Math.min(t * S.segments, S.segments - 0.02), i = Math.floor(f);
    const at = mix(points[i]!, points[i + 1]!, f - i), along = unit(sub(points[i + 1]!, points[i]!));
    const turn = (k % 2 ? 1 : -1) * S.twigTurn * (0.6 + 0.8 * rand()), across = unit(cross(along, [0, 1, 0]));
    const out = unit(add(add(add(along, across, turn), [0, 1, 0], look.sweep * 0.5), [0, rand() - 0.5, 0], 0.5));
    const len = reach * S.twigLength * (1.2 - t * 0.6) * (0.7 + 0.6 * rand()), end = add(at, out, len);
    const tw = Math.max(r0 * 0.35, S.twigR * 1.2), tone = shade(look.twig, jitter(rand)), wide = unit(cross(out, [0, 1, 0]));
    for (const level of [m, far]) facet(level, [add(at, wide, tw), add(at, wide, -tw), end], [tone, tone, tone]);
    twigs.push({ at: mix(at, end, 0.5), dir: out }, { at: end, dir: out });
    for (let j = 0; j < look.sprigs; j++) {
      const from = mix(at, end, 0.3 + 0.5 * (j + rand()) / look.sprigs), across2 = unit(cross(out, [0, 1, 0]));
      const way = unit(add(add(out, across2, (j % 2 ? 1 : -1) * S.twigTurn), [0, 1, 0], look.sweep * 0.6));
      const tip = add(from, way, len * (0.35 + 0.35 * rand()));
      facet(m, [add(from, across2, S.twigR), add(from, across2, -S.twigR), tip], [look.twig, look.twig, look.twig]);
      twigs.push({ at: tip, dir: way });
    }
  }
}

const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** Small tree: trunk into `solid` so players bump into it, limbs, twigs and leaves into `m`. */
export function addGardenTree(solid: MeshData, m: Levels, look: TreeLook, at: V, height: number, radius: number, seed: number): void {
  const rand = rng(seed), S = G.tree, twigs: Twig[] = [], perStem = Math.ceil(look.limbs / look.stems), spin = rand() * Math.PI * 2;
  const profile = (t: number): number => t < 0.5 ? look.profile[0] + (look.profile[1] - look.profile[0]) * t * 2 : look.profile[1] + (look.profile[2] - look.profile[1]) * (t * 2 - 1);
  for (let s = 0; s < look.stems; s++) {
    const a = spin + s * Math.PI * 2 / look.stems + rand() * 0.6, many = look.stems > 1, tall = height * (many ? 0.76 + 0.18 * rand() : 0.95);
    const foot: V = many ? [at[0] + Math.sin(a) * S.stemFoot, at[1] - 0.05, at[2] + Math.cos(a) * S.stemFoot] : [at[0], at[1] - 0.05, at[2]];
    const spread = many ? radius * S.stemSpread : height * S.lean;
    const r0 = height * look.girth * (many ? 0.7 : 1);
    const along = (t: number): V => [foot[0] + Math.sin(a) * spread * t * t, foot[1] + (tall + 0.05) * t, foot[2] + Math.cos(a) * spread * t * t];
    const steps = [0, look.fork * 0.5, look.fork, look.fork + (1 - look.fork) * 0.45, 1];
    for (let i = 0; i < 4; i++) {
      const t0 = steps[i]!, t1 = steps[i + 1]!, thick = (t: number): number => r0 * (1 - t) + S.twigR;
      for (const level of i < 2 ? [solid] : [m.near, m.far]) limb(level, along(t0), along(t1), thick(t0) * (i ? 1 : 1.25), i === 3 ? 0 : thick(t1), many ? 4 : 5, mixRgb(look.bark, look.twig, t0 * 0.6));
    }
    twigs.push({ at: along(1), dir: [0, 1, 0] });
    for (let i = 0; i < perStem; i++) {
      const t = (i + rand() * 0.5) / perStem, from = along(look.fork + (0.94 - look.fork) * t);
      const rise = (look.rise[0] + (look.rise[1] - look.rise[0]) * t + (rand() - 0.5) * 14) * RAD;
      const turn = many ? a + (i % 2 ? 1 : -1) * (0.3 + rand() * 1.3) : spin + i * GOLDEN + rand() * 0.5;
      const room = (at[1] + height - from[1]) / (Math.sin(rise) + look.sweep * 0.3 + 0.1); // the crown stays under the tree's height
      const reach = Math.min(room * (0.85 + 0.25 * rand()), radius * profile(t) * (many ? 0.75 : 1) * (0.8 + 0.3 * rand()) / Math.max(0.55, Math.cos(rise)));
      branch(m, look, from, heading(turn, rise), reach, r0 * S.limbGirth * (1 - t * 0.6), rand, twigs);
    }
  }
  const floor = look.low ? at[1] + height * (look.fork + (1 - look.fork) * look.low) : Infinity;
  const hold = twigs.filter(q => q.at[1] < floor);
  for (let i = 0; i < look.leaves && hold.length; i++) {
    const twig = hold[Math.floor(rand() * hold.length)]!, a = rand() * Math.PI * 2;
    const out = unit(add(add(twig.dir, heading(a, 0), 0.9), [0, -1, 0], look.hang * 2.2));
    const up: V = unit([Math.sin(a) * 0.9, 1, Math.cos(a) * 0.9]), size = 0.7 + 0.6 * rand();
    const high = (twig.at[1] - at[1]) / height, k = (0.72 + 0.4 * high) * jitter(rand), color = shade(pick(look.colors, rand), k);
    const flat = Math.abs(out[1]) > 0.95 ? unit([Math.sin(a), 0.2, Math.cos(a)]) : up;
    leaf(m, i, add(twig.at, heading(a, 0.2), look.leaf[0] * 0.25), out, flat, [look.leaf[0] * size, look.leaf[1] * size], color, look.tips ? shade(rand() < 0.5 ? look.tips : color, k) : color, true);
  }
}

/** Leafy dome: a lumpy faceted body in darker leaf tones, shingled with outward facing leaves and optional flowers. */
export function addMound(levels: Levels, look: MoundLook, at: V, height: number, radius: number, seed: number): void {
  const { near: m, far } = levels, rand = rng(seed), spin = rand() * Math.PI * 2, [sides, bands] = G.moundBody;
  // One surface for body, leaves and flowers: a is the bearing, y the height share, k the distance from the middle.
  const shell = (a: number, y: number, k: number): V => {
    const r = Math.sqrt(1 - y * y * 0.98), lump = k * (1 + 0.15 * Math.sin(a * 3 + spin) * Math.sin(y * 4 + spin * 2) + 0.07 * Math.sin(a * 7 + spin * 3));
    return [at[0] + Math.sin(a) * r * radius * lump, at[1] + Math.max(-0.02, y * height * lump), at[2] + Math.cos(a) * r * radius * lump];
  };
  const tone = (y: number): Rgb => shade(rand() < 0.45 ? look.core : pick(look.colors, rand), (0.62 + 0.3 * y) * jitter(rand));
  const rows = Array.from({ length: bands + 1 }, (_, j) => Array.from({ length: sides }, (_, i) =>
    j === bands ? [at[0], at[1] + height * (look.body ?? 0.84), at[2]] as V : shell(spin + (i + (j % 2) / 2 + (rand() - 0.5) * 0.3) / sides * Math.PI * 2, Math.sin(j / bands * Math.PI / 2), look.body ?? 0.84)));
  for (let j = 0; j < bands; j++) for (let i = 0; i < sides; i++) {
    const n = (i + 1) % sides, lo = rows[j]!, hi = rows[j + 1]!, y = j / bands;
    const faces: [V, V, V][] = j === bands - 1 ? [[lo[i]!, lo[n]!, hi[i]!]] : j % 2 ? [[lo[i]!, lo[n]!, hi[n]!], [lo[i]!, hi[n]!, hi[i]!]] : [[lo[i]!, lo[n]!, hi[i]!], [lo[n]!, hi[n]!, hi[i]!]];
    for (const f of faces) {
      const c = tone(y), mid = mix(mix(f[0], f[1], 0.5), f[2], 1 / 3);
      for (const level of [m, far]) facet(level, f, [shade(c, 0.85), shade(c, 0.85), shade(c, 1.12)], [mid[0] - at[0], (mid[1] - at[1]) + radius * 0.2, mid[2] - at[2]]);
    }
  }
  const spot = (i: number, n: number, k: number): { p: V; n: V; high: number } => {
    const out = Math.sqrt((i + 0.5) / n) * 0.985, y = 1 - out * out, a = spin + i * GOLDEN + rand() * 0.8, r = Math.sqrt(1 - y * y * 0.96);
    return { p: shell(a, y, k * (0.97 + 0.12 * rand())), n: unit([Math.sin(a) * r, y + 0.2, Math.cos(a) * r]), high: y };
  };
  for (let i = 0; i < look.leaves; i++) {
    const { p, n, high } = spot(i, look.leaves, 0.85), a = rand() * Math.PI * 2;
    const flat = unit(cross(n, heading(a, 0.3))), dir = unit(add(mix(flat, n, look.lift), [0, 1, 0], look.lift * 0.5));
    const color = shade(pick(look.colors, rand), (0.68 + 0.42 * high) * jitter(rand)), size = 0.7 + 0.6 * rand();
    leaf(levels, i, p, dir, unit(add(n, dir, -0.9 * (n[0] * dir[0] + n[1] * dir[1] + n[2] * dir[2]))), [look.leaf[0] * size, look.leaf[1] * size], color, look.tips ? shade(look.tips, 0.8 + 0.3 * rand()) : shade(color, 1.12), false);
  }
  for (let i = 0; i < (look.flowers ?? 0); i++) {
    const { p, n } = spot(i, look.flowers! * 1.25, 0.95), s = G.flowerSize * (0.7 + 0.6 * rand()), a = rand() * Math.PI * 2;
    const x = unit(cross(n, heading(a, 0.4))), z = cross(n, x), color = shade(look.flower!, jitter(rand));
    const bloom = (level: MeshData, r: number): void =>
      facet(level, [add(p, x, r), add(add(p, x, -r * 0.5), z, r * 0.87), add(add(p, x, -r * 0.5), z, -r * 0.87)], [color, color, shade(color, 1.15)], n);
    bloom(m, s);
    if (kept(i)) bloom(far, s * GROWN);
  }
}

/** Oakleaf hydrangea: bare upright stems with big drooping five lobed leaves. */
function addHydrangea({ near: m, far }: Levels, at: V, height: number, radius: number, seed: number): void {
  const H = G.hydrangea, rand = rng(seed), spin = rand() * Math.PI * 2, hue = rand();
  for (let s = 0; s < H.stems; s++) {
    const a = spin + s * GOLDEN, r = radius * Math.sqrt((s + 0.5) / H.stems) * 0.8, tall = height * (0.62 + 0.38 * rand());
    const foot: V = [at[0] + Math.sin(a) * r * 0.35, at[1] - 0.03, at[2] + Math.cos(a) * r * 0.35], top: V = [at[0] + Math.sin(a) * r, at[1] + tall, at[2] + Math.cos(a) * r];
    for (const level of [m, far]) limb(level, foot, top, H.stemR, 0, 3, H.stem);
    for (let i = 0; i < H.leaves; i++) {
      const t = 0.25 + 0.75 * (i + rand()) / H.leaves, b = a + i * GOLDEN * 1.7 + rand(), p = mix(foot, top, t), size = H.size * (0.65 + 0.6 * rand());
      const dir = heading(b, -0.2 - rand() * 0.8), side = unit(cross(dir, [0, 1, 0])), n = unit(cross(side, dir)), c = add(p, dir, size * 0.35);
      const list = hue < H.greenShare && rand() < 0.5 ? H.green : H.red, color = shade(pick(list, rand), (0.7 + 0.4 * t) * jitter(rand)), edge = shade(color, 1.15);
      const outline = H.lobes.map(([f, w]): V => add(add(c, dir, f * size), side, w * size));
      const face: V = n[1] >= 0 ? n : [-n[0], -n[1], -n[2]], [heel, left, , , point, , , right] = outline;
      for (const lobe of [left!, right!]) facet(far, [heel!, lobe, point!], [color, edge, edge], face); // the lobes blur into a plain leaf
      for (let k = 0; k < outline.length; k++) facet(m, [add(c, n, size * 0.05), outline[k]!, outline[(k + 1) % outline.length]!], [color, edge, edge], face);
    }
  }
}

/** Fern: arching fronds from one crown, each a row of paired leaflets that taper to the tip. */
function addFern({ near: m, far }: Levels, at: V, height: number, radius: number, seed: number): void {
  const F = G.fern, rand = rng(seed), spin = rand() * Math.PI * 2;
  for (let f = 0; f < F.fronds; f++) {
    const a = spin + f * Math.PI * 2 / F.fronds + (rand() - 0.5) * 0.6, reach = radius * (0.75 + 0.4 * rand()), arch = height * (0.7 + 0.5 * rand());
    const spine = (t: number): V => [at[0] + Math.sin(a) * reach * t, at[1] + arch * Math.sin(Math.PI * (0.08 + 0.72 * t)) * (0.35 + 0.65 * Math.min(1, t * 2.4)), at[2] + Math.cos(a) * reach * t];
    const side: V = [Math.cos(a), 0, -Math.sin(a)], tone = shade(pick(F.colors, rand), jitter(rand));
    for (let i = 0; i < F.pairs; i++) {
      const t = 0.14 + 0.86 * i / F.pairs, p = spine(t), q = spine(t + 0.8 / F.pairs), w = F.width * Math.sin(Math.PI * (0.28 + 0.68 * t)) * (0.85 + 0.3 * rand());
      for (const s of [1, -1]) {
        const tip = add(add(mix(p, q, 1.05), side, s * w), [0, -1, 0], w * 0.25);
        facet(m, [p, q, tip], [shade(tone, 0.8), tone, shade(tone, 1.18)], [0, 1, 0]);
        if (i % 2 === 0) facet(far, [p, spine(t + 1.7 / F.pairs), tip], [shade(tone, 0.8), tone, shade(tone, 1.18)], [0, 1, 0]);
      }
    }
  }
}

/** Clump of upright or arching grass blades, two sided, darker at the root. */
export function addGrassClump({ near: m, far }: Levels, look: GrassLook, at: V, height: number, radius: number, rand: Rand): void {
  for (let i = 0; i < look.blades; i++) {
    const a = rand() * Math.PI * 2, r = radius * Math.sqrt(rand()) * 0.5, h = height * (look.minHeight + (1 - look.minHeight) * rand());
    const foot: V = [at[0] + Math.sin(a) * r, at[1] - 0.01, at[2] + Math.cos(a) * r], out = look.lean * h * (0.35 + rand());
    const tip: V = [foot[0] + Math.sin(a) * out, at[1] + h, foot[2] + Math.cos(a) * out], b = rand() * Math.PI, w = look.width * (0.7 + 0.6 * rand());
    const s: V = [Math.sin(b) * w, 0, Math.cos(b) * w], color = shade(pick(look.colors, rand), jitter(rand));
    facet(m, [add(foot, s), add(foot, s, -1), tip], [look.root, look.root, color]);
    if (kept(i)) facet(far, [add(foot, s, KEEP), add(foot, s, -KEEP), tip], [look.root, look.root, color]); // wider, not taller
    if (look.plumes && i < look.plumes) {
      const p = add(tip, [0, -1, 0], h * 0.22 * rand()), c = shade(look.plume!, jitter(rand)), k = G.plumeSize;
      const top = add(p, [Math.sin(a) * 0.05, h * 0.13, Math.cos(a) * 0.05]);
      facet(m, [add(p, s, k / w), add(p, s, -k / w), top], [c, c, c]);
      if (kept(i)) facet(far, [add(p, s, KEEP * k / w), add(p, s, -KEEP * k / w), top], [c, c, c]);
    }
  }
}

function addTwigShrub({ near: m, far }: Levels, at: V, height: number, radius: number, seed: number): void {
  const T = G.twigShrub, rand = rng(seed);
  for (let i = 0; i < T.stems; i++) {
    const a = i * GOLDEN + rand(), out = radius * Math.sqrt((i + 0.5) / T.stems), h = height * (0.6 + 0.4 * rand()), color = shade(pick(T.colors, rand), jitter(rand));
    const foot: V = [at[0] + Math.sin(a) * out * 0.2, at[1] - 0.02, at[2] + Math.cos(a) * out * 0.2], tip: V = [at[0] + Math.sin(a) * out, at[1] + h, at[2] + Math.cos(a) * out];
    for (const level of [m, far]) limb(level, foot, tip, T.r, 0, 3, color);
    for (let k = 0; k < T.forks; k++) {
      const p = mix(foot, tip, 0.35 + 0.5 * rand()), end = add(p, heading(a + (rand() - 0.5) * 2.4, 0.6 + rand() * 0.7), h * (0.2 + 0.2 * rand())), s = heading(rand() * 6.3, 0);
      facet(m, [add(p, s, T.r * 0.7), add(p, s, -T.r * 0.7), end], [color, color, color]);
    }
  }
}

/** Broad upright leaves of one bright young sprout, with a dead orange leaf still on top. */
function addSprout(m: Levels, at: V, height: number, seed: number): void {
  const S = G.sprout, rand = rng(seed);
  for (const level of [m.near, m.far]) limb(level, at, add(at, [0.02, height * 0.8, 0]), 0.008, 0, 3, S.stem);
  for (let i = 0; i < S.leaves; i++) {
    const a = i * GOLDEN + rand() * 0.5, dir = heading(a, 0.5 + rand() * 0.5);
    leaf(m, i, add(at, [0, height * (0.12 + 0.45 * i / S.leaves), 0]), dir, [-dir[0] * 0.6, 1, -dir[2] * 0.6], [S.size, S.size * 0.62], shade(S.color, jitter(rand)), shade(S.color, 1.1), true);
  }
  for (const a of [0.4, 2.6]) leaf(m, 0, add(at, [0, height * 0.72, 0]), heading(a, 1), [1, 0.3, 0], [S.size, S.size * 0.5], S.dead, shade(S.dead, 1.2), true);
}

const isTree = (kind: GardenPlantKind): kind is keyof typeof G.trees => kind in G.trees;
const isMound = (kind: GardenPlantKind): kind is keyof typeof G.mounds => kind in G.mounds;

/** One hand placed plant. `solid` takes only trunks, everything else is draw-only, in a near and a far version. */
export function addGardenPlant(solid: MeshData, grid: number, plant: GardenPlant, groundAt: GroundAt): void {
  const [x, z] = gridPoint(grid, plant.u, plant.w), at: V = [x, groundAt(x, z) + G.bedLift + (plant.y ?? 0), z], { kind, h, r, seed } = plant, m = levelsOf(solid);
  if (isTree(kind)) addGardenTree(solid, m, G.trees[kind], at, h, r, seed);
  else if (isMound(kind)) addMound(m, G.mounds[kind], at, h, r, seed);
  else if (kind === "hydrangea") addHydrangea(m, at, h, r, seed);
  else if (kind === "fern") addFern(m, at, h, r, seed);
  else if (kind === "twigShrub") addTwigShrub(m, at, h, r, seed);
  else if (kind === "sprout") addSprout(m, at, h, seed);
  else addGrassClump(m, G.grasses[kind], at, h, r, rng(seed));
}

/** Pure: is the point in the polygon (u, w pairs). */
export function insideBed(points: readonly (readonly [number, number])[], u: number, w: number): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [ui, wi] = points[i]!, [uj, wj] = points[j]!;
    if ((wi > w) !== (wj > w) && u < (uj - ui) * (w - wi) / (wj - wi) + ui) inside = !inside;
  }
  return inside;
}

/** Pure: spots for a patch on a jittered grid, inside its outline and clear of rocks and furniture, in the building grid frame. */
export function patchSpots(patch: GardenPatch): [number, number][] {
  const P = G.patches[patch.kind], step = P.step / Math.sqrt(patch.density ?? 1), rand = rng(patch.seed), out: [number, number][] = [];
  const us = patch.points.map(p => p[0]), ws = patch.points.map(p => p[1]), u0 = Math.min(...us), u1 = Math.max(...us), w0 = Math.min(...ws), w1 = Math.max(...ws);
  let row = 0;
  for (let u = u0 + step / 2; u < u1; u += step, row++) for (let w = w0 + step * (row % 2 ? 0.75 : 0.25); w < w1; w += step) {
    const pu = u + (rand() - 0.5) * P.scatter * step, pw = w + (rand() - 0.5) * P.scatter * step;
    if (!insideBed(patch.points, pu, pw) || patch.avoid?.some(([au, aw, r]) => Math.hypot(pu - au, pw - aw) < r)) continue;
    out.push([pu, pw]);
  }
  return out;
}

// Slow waves that give straw its combed direction and piled look.
const wave = (u: number, w: number): number => Math.sin(u * 1.9 + Math.sin(w * 2.3) * 1.4) + Math.sin(w * 2.7 - u * 1.1 + 1.7);

/** Uneven faceted mat under straw and mulch: small cells clipped to the bed, each corner lifted and each face tinted on its own. */
function addMat(m: MeshData, grid: number, patch: GardenPatch, mat: { cell: number; rise: number; colors: readonly Rgb[] }, groundAt: GroundAt): void {
  const { cell, rise, colors } = mat, ring = patch.points.map(([u, w]): [number, number] => [u / cell, w / cell]), rand = rng(patch.seed + 3);
  const us = ring.map(p => p[0]), ws = ring.map(p => p[1]);
  const point = ([a, b]: readonly [number, number]): V => {
    const u = a * cell, w = b * cell, [x, z] = gridPoint(grid, u, w), bump = (Math.sin(a * 12.9 + b * 78.2) * 43758.5) % 1;
    return [x, groundAt(x, z) + G.bedLift + (patch.y ?? 0) - G.matDrop + rise * ((wave(u, w) + 2) / 4 + Math.abs(bump)) / 2, z];
  };
  for (let i = Math.floor(Math.min(...us)); i < Math.max(...us); i++) for (let j = Math.floor(Math.min(...ws)); j < Math.max(...ws); j++) {
    const piece = clipPolygonToChunk(ring, i, j, 1).map(point);
    for (let k = 1; k + 1 < piece.length; k++) {
      const color = shade(pick(colors, rand), jitter(rand));
      facet(m, [piece[0]!, piece[k]!, piece[k + 1]!], [color, color, color], [0, 1, 0]);
    }
  }
}

/** One massed planting or a layer of ground litter. */
export function addGardenPatch(solid: MeshData, grid: number, patch: GardenPatch, groundAt: GroundAt): void {
  const levels = levelsOf(solid), { near: m, far } = levels, rand = rng(patch.seed + 7), kind: GardenPatchKind = patch.kind, L = G.litter;
  let n = 0;
  if (kind === "straw" || kind === "mulch") {
    const { mat } = L[kind];
    addMat(m, grid, patch, mat, groundAt);
    addMat(far, grid, patch, { ...mat, cell: mat.cell * CONFIG.siteLod.matScale }, groundAt);
  }
  for (const [u, w] of patchSpots(patch)) {
    const [x, z] = gridPoint(grid, u, w), y = groundAt(x, z) + G.bedLift + (patch.y ?? 0), at: V = [x, y, z];
    if (kind === "straw" || kind === "mulch") {
      const S = L[kind], pile = (wave(u, w) + 2) / 4, a = wave(u * 0.7, w * 0.7) * 1.6 + (rand() - 0.5) * S.cross, len = S.length * (0.6 + 0.8 * rand());
      const d = heading(a, (rand() - 0.4) * S.tilt), c: V = [x, y + S.lift + pile * S.pile * rand(), z], s: V = [Math.cos(a) * S.width, 0, -Math.sin(a) * S.width];
      const color = shade(pick(S.colors, rand), jitter(rand) * (0.8 + 0.35 * pile));
      facet(m, [add(add(c, d, -len / 2), s), add(add(c, d, -len / 2), s, -1), add(c, d, len / 2)], [color, color, shade(color, 1.1)], [0, 1, 0]);
    } else if (kind === "leaves" || kind === "paleLeaves") {
      const pale = kind === "paleLeaves"; // big and curled, so they stand higher off the straw
      const a = rand() * Math.PI * 2, d = heading(a, (rand() - 0.2) * (pale ? 1.3 : 0.7)), size = (pale ? L.paleLeaf : L.leaf) * (0.6 + 0.8 * rand());
      const color = shade(pick(pale ? L.paleLeaves : L.leaves, rand), jitter(rand));
      const up = unit([rand() - 0.5, 1.2, rand() - 0.5]);
      leaf(levels, n++, add(at, [0, 1, 0], 0.02 + 0.03 * rand()), d, up, [size, size * 0.62], shade(color, 0.85), color, false);
    } else if (kind === "groundcover" || kind === "cranesbill") {
      const C = G.cover[kind], tall = C.height * (0.7 + 0.6 * rand()) * (0.8 + 0.2 * wave(u, w));
      for (let i = 0; i < C.leaves; i++) {
        const a = i * GOLDEN + rand(), r = C.spread * Math.sqrt((i + 0.3) / C.leaves), size = C.size * (0.7 + 0.6 * rand()), color = shade(pick(C.colors, rand), jitter(rand));
        const p: V = [x + Math.sin(a) * r * 0.6, y + tall * (1 - 0.5 * i / C.leaves), z + Math.cos(a) * r * 0.6], d = heading(a, 0.35 - i / C.leaves);
        leaf(levels, n++, p, d, [Math.sin(a) * 0.3, 1, Math.cos(a) * 0.3], [size, size * C.wide], shade(color, 0.72), color, false);
      }
    } else {
      const look = G.grasses[kind], size = 0.8 + 0.4 * rand(), P = G.patches[kind];
      addGrassClump(levels, look, at, (patch.h ?? P.height) * size, P.radius * size, rand);
    }
  }
}
