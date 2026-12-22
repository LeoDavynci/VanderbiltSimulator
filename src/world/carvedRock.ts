// Hand shaped garden rocks: a lump trimmed by the rock's own broken faces, with edges pulled onto the lines where two
// faces meet, then coloured by its mineral. Pure functions, no Babylon imports.
import type { RockShape } from "../../shared/buildingSpecs";
import { CONFIG } from "../core/config";
import { icosphere } from "./boulderGeometry";
import type { MeshData, V } from "./buildingGeometry";
import { addStoneFace, faceNormal, fbm, type Mineral, noise3, type StonePlace, type StonePoint } from "./rockMineral";

interface Plane { n: V; d: number }
const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** Rock space: x and z run -1..1 across the size box, y 0 on the ground to 1 at the top. Rays start a little above the ground. */
const CENTRE: V = [0, 0.32, 0];

/** Surface point along a ray: the nearest broken face or the lump, slid onto a nearby edge or corner so facets end in clean lines. */
export function carvePoint(dir: V, planes: readonly Plane[], lump: V, snap: number): V {
  let best = 1 / Math.hypot(dir[0] / lump[0], dir[1] / lump[1], dir[2] / lump[2]), hit = -1;
  planes.forEach((pl, i) => {
    const s = dot(pl.n, dir);
    if (s <= 1e-3) return;
    const r = (pl.d - dot(pl.n, CENTRE)) / s;
    if (r < best) { best = r; hit = i; }
  });
  const p: V = [CENTRE[0] + dir[0] * best, CENTRE[1] + dir[1] * best, CENTRE[2] + dir[2] * best];
  if (hit < 0) return p;
  const a = planes[hit]!;
  const near = planes.map((pl, i) => {
    const c = dot(pl.n, a.n), t: V = [pl.n[0] - c * a.n[0], pl.n[1] - c * a.n[1], pl.n[2] - c * a.n[2]], l = Math.hypot(...t);
    return { pl, t, l, gap: i === hit || l < 0.2 ? Infinity : (pl.d - dot(pl.n, p)) / l };
  }).filter((e) => e.gap < snap).sort((x, y) => x.gap - y.gap);
  const first = near[0];
  if (!first) return p;
  for (let i = 0; i < 3; i++) p[i]! += first.t[i]! / first.l * first.gap;
  const second = near[1];
  if (second) { // corner: slide along the shared edge
    const e: V = [a.n[1] * first.pl.n[2] - a.n[2] * first.pl.n[1], a.n[2] * first.pl.n[0] - a.n[0] * first.pl.n[2], a.n[0] * first.pl.n[1] - a.n[1] * first.pl.n[0]];
    const run = dot(second.pl.n, e), t = Math.abs(run) < 0.15 ? Infinity : (second.pl.d - dot(second.pl.n, p)) / run;
    if (Math.abs(t) < snap) for (let i = 0; i < 3; i++) p[i]! += e[i]! * t;
  }
  return p;
}

/** Add one shaped rock. size is the full width, height above ground and depth in meters; drop is how far the ground falls away under it. */
export function addCarvedRock(m: MeshData, place: StonePlace, size: readonly [number, number, number], shape: RockShape, stone: Mineral, seed: number, drop = 0, far = false): void {
  const R = CONFIG.boulders.garden, level = far ? CONFIG.siteLod.stoneLevel : shape.level ?? R.level;
  const mineral = far ? { ...stone, veins: [] } : stone; // seams are thinner than a pixel from afar
  const { points, faces } = icosphere(level);
  const planes = (shape.planes ?? []).map(([x, y, z, d]): Plane => {
    const l = Math.hypot(x, y, z);
    return { n: [x / l, y / l, z / l], d: d / l };
  });
  const lump: V = shape.lump ?? [R.lump[0], R.lump[1], R.lump[2]], rough = shape.rough ?? R.rough;
  const snap = R.snap * (level === 2 ? 2 : 1);
  const unit = points.map((ray): V => {
    // rays leaned outward, or the near, flat top would get all the small triangles
    const l = Math.hypot(ray[0], ray[1] * R.lean, ray[2]), dir: V = [ray[0] / l, ray[1] * R.lean / l, ray[2] / l];
    const p = carvePoint(dir, planes, lump, snap);
    // weathering: broad swells plus a finer chip, both small next to the broken faces
    let r = 1 + rough * ((fbm(p[0] * 1.7, p[1] * 2, p[2] * 1.7, seed) - 0.5) * 2 + (noise3(p[0] * 6, p[1] * 6, p[2] * 6, seed + 5) - 0.5));
    for (const [x, y, z, rad, depth] of shape.dents ?? []) r -= depth * dentAt(p, x, y, z, rad);
    if (shape.ledge) { // bedding: each course sets back from the one under it
      const [n, depth] = shape.ledge, side = 1 - Math.min(1, Math.abs(dir[1]) * 1.2);
      r -= depth * side * (((p[1] * n + (noise3(p[0] * 2, 0, p[2] * 2, seed + 9) - 0.5) * 0.6) % 1 + 1) % 1);
    }
    return [CENTRE[0] + (p[0] - CENTRE[0]) * r, CENTRE[1] + (p[1] - CENTRE[1]) * r, CENTRE[2] + (p[2] - CENTRE[2]) * r];
  });
  // Fit what shows above ground to the size box, so a rock measures what the survey says whatever its faces cut off.
  const seen = unit.filter((p) => p[1] >= 0);
  const range = (i: 0 | 1 | 2): [number, number] => [Math.min(...seen.map((p) => p[i])), Math.max(...seen.map((p) => p[i]))];
  const [x0, x1] = range(0), [z0, z1] = range(2), y1 = range(1)[1];
  const foot = -(R.sink + drop);
  const at = (p: V): V => [((p[0] - x0) / (x1 - x0) - 0.5) * size[0], p[1] <= 0 ? Math.max(foot, p[1] * size[1]) : p[1] / y1 * size[1], ((p[2] - z0) / (z1 - z0) - 0.5) * size[2]];
  const local = unit.map(at);
  const info = unit.map((p): StonePoint => ({
    hollow: Math.min(1, (shape.dents ?? []).reduce((sum, [x, y, z, rad, depth]) => sum + (depth > 0 ? dentAt(p, x, y, z, rad) : 0), 0)),
    stain: Math.min(1, (shape.stains ?? []).reduce((sum, [x, y, z, rad]) => sum + dentAt(p, x, y, z, rad), 0)),
  }));
  faces.forEach(([a, b, c], i) => {
    const pts: [V, V, V] = [local[a]!, local[b]!, local[c]!];
    if (pts.every((p) => p[1] <= foot + 1e-6)) return; // buried underside
    const n = faceNormal(...pts);
    if (!n) return;
    const corners = [info[a]!, info[b]!, info[c]!];
    addStoneFace(m, place, pts, n, mineral, seed, i, (p) => blend(p, pts, corners));
  });
}

/** 1 in the middle of a dent or stain, 0 at its rim. */
function dentAt(p: V, x: number, y: number, z: number, rad: number): number {
  const t = 1 - Math.min(1, Math.hypot(p[0] - x, p[1] - y, p[2] - z) / rad);
  return t * t * (3 - 2 * t);
}

/** Corner values weighted by closeness, exact at the corners. */
function blend(p: V, pts: readonly V[], corners: readonly StonePoint[]): StonePoint {
  const w = pts.map((q) => 1 / (1e-6 + Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]))), sum = w[0]! + w[1]! + w[2]!;
  const pick = (key: "hollow" | "stain"): number => corners.reduce((acc, c, i) => acc + (c[key] ?? 0) * w[i]!, 0) / sum;
  return { hollow: pick("hollow"), stain: pick("stain") };
}
