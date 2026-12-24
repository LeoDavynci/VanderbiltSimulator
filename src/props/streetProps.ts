import { CHUNK_SIZE } from "../../shared/world";
// Pure, deterministic placement of street furniture and ground dressing. No Babylon imports.
import { lampPoints } from "./lampPoints";

export type Pt = readonly [number, number];
export interface PathLike { kind: string; width: number; points: readonly Pt[]; area?: boolean; pavers?: boolean }
export interface PropPoint { x: number; z: number; yaw: number; t: number } // t in [0,1): per-prop random for color and size variety
export interface StreetPropCfg {
  seed: number; hedgeSpacing: number; hedgeGap: number; hedgeKeep: number; hedgeReach: number;
  flowerKeep: number; flowerReach: number; binSpacing: number; rackSpacing: number; bollardSpacing: number;
  sideGap: number; pathMargin: number; maxInstances: number;
}
export interface StreetProps { hedges: PropPoint[]; flowers: PropPoint[]; bins: PropPoint[]; racks: PropPoint[]; bollards: PropPoint[] }

/** Stateless hash to [0,1): same (seed, i) gives the same value every load. */
export function rand01(seed: number, i: number): number {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(i + 1, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

export function pointInPolygon(x: number, z: number, poly: readonly Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const pi = poly[i]!, pj = poly[j]!, xi = pi[0], zi = pi[1], xj = pj[0], zj = pj[1]; // indexed reads: array destructuring allocated an iterator per call
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function distToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
  const t = l2 < 1e-9 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t));
}

const CELL = 16;
interface Seg { ax: number; az: number; bx: number; bz: number; half: number }
// Numeric keys: clearance runs per grass tuft, and building a string key for each call allocated heavily.
const segKey = (cx: number, cz: number): number => (cx + 32768) * 65536 + cz + 32768;
export interface SegIndex { cells: Map<number, Seg[]> }

export function buildSegIndex(lines: readonly { points: readonly Pt[]; half: number }[], reach = 24): SegIndex {
  const cells = new Map<number, Seg[]>();
  for (const l of lines)
    for (let i = 0; i + 1 < l.points.length; i++) {
      const a = l.points[i]!, b = l.points[i + 1]!, ax = a[0], az = a[1], bx = b[0], bz = b[1];
      const seg = { ax, az, bx, bz, half: l.half };
      const r = l.half + reach;
      for (let cx = Math.floor((Math.min(ax, bx) - r) / CELL); cx <= Math.floor((Math.max(ax, bx) + r) / CELL); cx++)
        for (let cz = Math.floor((Math.min(az, bz) - r) / CELL); cz <= Math.floor((Math.max(az, bz) + r) / CELL); cz++) {
          const k = segKey(cx, cz);
          (cells.get(k) ?? cells.set(k, []).get(k)!).push(seg);
        }
    }
  return { cells };
}

/** Smallest gap between the point and any line edge (distance minus half width). Infinity when nothing is within ~24 m. */
export function clearance(idx: SegIndex, x: number, z: number): number {
  let best = Infinity;
  for (const s of idx.cells.get(segKey(Math.floor(x / CELL), Math.floor(z / CELL))) ?? [])
    best = Math.min(best, distToSegment(x, z, s.ax, s.az, s.bx, s.bz) - s.half);
  return best;
}

/** Points every `spacing` meters around a closed ring, pushed `offset` m outward (negative offset goes inward). */
export function ringPoints(ring: readonly Pt[], spacing: number, offset: number): PropPoint[] {
  let area = 0;
  for (let i = 0; i < ring.length; i++) { const [x0, z0] = ring[i]!, [x1, z1] = ring[(i + 1) % ring.length]!; area += x0 * z1 - x1 * z0; }
  const sgn = area >= 0 ? 1 : -1;
  const out: PropPoint[] = [];
  let next = spacing / 2, walked = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i]!, [x1, z1] = ring[(i + 1) % ring.length]!;
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    if (len < 1e-6) continue;
    const nx = (dz / len) * sgn, nz = (-dx / len) * sgn, yaw = Math.atan2(-dz, dx);
    while (next <= walked + len) {
      const t = (next - walked) / len;
      out.push({ x: x0 + dx * t + nx * offset, z: z0 + dz * t + nz * offset, yaw, t: 0 });
      next += spacing;
    }
    walked += len;
  }
  return out;
}

/** Keep every k-th item so at most `max` remain (deterministic). */
export function capList<T>(list: readonly T[], max: number): T[] {
  if (list.length <= max) return [...list];
  const out: T[] = [];
  for (let i = 0; i < max; i++) out.push(list[Math.floor((i * list.length) / max)]!);
  return out;
}

/** Ground tests shared by street props and grass: inside a building, and free of buildings, line edges and plazas by `margin` m. */
export function makeGroundTest(footprints: readonly (readonly Pt[])[], paths: readonly PathLike[], margin: number) {
  const boxes = footprints.map((f) => {
    const xs = f.map((p) => p[0]), zs = f.map((p) => p[1]);
    return { f, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
  });
  const byChunk = new Map<string, typeof boxes>();
  for (const box of boxes) {
    for (let cx = Math.floor(box.x0 / CHUNK_SIZE); cx <= Math.floor(box.x1 / CHUNK_SIZE); cx++) {
      for (let cz = Math.floor(box.z0 / CHUNK_SIZE); cz <= Math.floor(box.z1 / CHUNK_SIZE); cz++) {
        const key = `${cx},${cz}`;
        if (!byChunk.has(key)) byChunk.set(key, []);
        byChunk.get(key)!.push(box);
      }
    }
  }
  const inBuilding = (x: number, z: number): boolean =>
    byChunk.get(`${Math.floor(x / CHUNK_SIZE)},${Math.floor(z / CHUNK_SIZE)}`)?.some(
      b => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1 && pointInPolygon(x, z, b.f),
    ) ?? false;
  const lines = paths.filter((p) => !p.area && p.kind !== "lawn");
  const all = buildSegIndex(lines.map((p) => ({ points: p.points, half: p.width / 2 })));
  const plazas = paths.filter((p) => p.area && p.kind === "plaza");
  const covered = paths.filter((p) => p.area && (p.kind === "plaza" || p.kind === "water"));
  const free = (x: number, z: number): boolean => !inBuilding(x, z) && clearance(all, x, z) >= margin && !covered.some((p) => pointInPolygon(x, z, p.points));
  return { boxes, inBuilding, lines, all, plazas, free };
}

export function placeStreetProps(footprints: readonly (readonly Pt[])[], paths: readonly PathLike[], c: StreetPropCfg): StreetProps {
  const { boxes, inBuilding, lines, all: _all, plazas, free } = makeGroundTest(footprints, paths, c.pathMargin);
  void _all;
  const walk = buildSegIndex(lines.filter((p) => p.kind === "sidewalk").map((p) => ({ points: p.points, half: p.width / 2 })));

  const hedges: PropPoint[] = [], flowers: PropPoint[] = [];
  let n = 0;
  for (const b of boxes)
    for (const p of ringPoints(b.f, c.hedgeSpacing, c.hedgeGap)) {
      const r = rand01(c.seed, n++);
      const gap = clearance(walk, p.x, p.z);
      if (gap > c.hedgeReach || !free(p.x, p.z)) continue;
      const q = { ...p, t: rand01(c.seed + 1, n) };
      if (gap <= c.flowerReach && r < c.flowerKeep) flowers.push(q);
      else if (r < c.hedgeKeep) hedges.push(q);
    }

  const side = (kind: string, spacing: number, flip: boolean): PropPoint[] => {
    const out: PropPoint[] = [];
    lines.forEach((p, i) => {
      if (p.kind !== kind) return;
      for (const q of lampPoints(p.points, spacing, p.width / 2 + c.sideGap, (i % 2 === 0) === flip))
        if (free(q.x, q.z)) out.push({ x: q.x, z: q.z, yaw: rand01(c.seed + 2, out.length) * Math.PI * 2, t: rand01(c.seed + 3, out.length) });
    });
    return out;
  };
  const bins = side("sidewalk", c.binSpacing, true);
  const racks = side("sidewalk", c.rackSpacing, false);

  // Bollards sit on the plaza edge itself, so only buildings and roads exclude them.
  const roads = buildSegIndex(lines.filter((p) => p.kind === "road").map((p) => ({ points: p.points, half: p.width / 2 })));
  const bollards: PropPoint[] = [];
  // Leave the perimeter of a widened pedestrian junction open.
  for (const p of plazas.filter(p => !p.pavers))
    for (const q of ringPoints(p.points, c.bollardSpacing, 0))
      if (!inBuilding(q.x, q.z) && clearance(roads, q.x, q.z) >= c.pathMargin) bollards.push({ ...q, t: rand01(c.seed + 4, bollards.length) });

  const total = hedges.length + flowers.length + bins.length + racks.length + bollards.length;
  const f = total > c.maxInstances ? c.maxInstances / total : 1;
  const cap = <T>(l: T[]): T[] => capList(l, Math.floor(l.length * f));
  return { hedges: cap(hedges), flowers: cap(flowers), bins: cap(bins), racks: cap(racks), bollards: cap(bollards) };
}
