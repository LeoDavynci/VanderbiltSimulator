// Pure: blocks laid over a draped pavement (Garland rock garden): herringbone, running bond and plank fields cut to an outline, rows and
// bands that follow a curve, and the loose litter on the beds. Everything here is drawn only; the player walks on the pavement under it.
import type { Massing, Pavement, PavementTone, PavingBond, PavingCourse } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import type { HeightAt } from "./buildingBase";
import { terrainSurfaceAt } from "./buildingFacadeGrade";
import { signedArea, tri, vert, type Levels, type MeshData, type V } from "./buildingGeometry";
import { pointInRing } from "./buildingParts";
import { addGroundPavement, pavementLift, raisedGround } from "./buildingPaving";
import { bufferPolyline, polygonMesh, type Pt } from "./pathsGeometry";

const G = CONFIG.massing.garden;
const UP: V = [0, 1, 0];

/** pick is a stable fraction 0..1 of its own for every block, for bonds with a palette. */
export interface Block { outline: Pt[]; tint: number; pick?: number }
interface Bond { length: number; width: number; gap: number; notch: number; angle: number; variation: readonly number[] }

/** Stable fraction 0..1 for a pair of integers. */
export function hash2(a: number, b: number): number {
  let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

// Lower corner and size of every whole block that can touch the box, in the frame of the bond.
function* lattice(bond: PavingBond, s: Bond, x0: number, z0: number, x1: number, z1: number): Iterable<[number, number, number, number, number]> {
  const { length: L, width: W } = s;
  if (bond === "commons" || bond === "herringbone" || bond === "plank") {
    // Unit cells of one block width: along each diagonal n cells of a flat block alternate with n cells of an upright one.
    const n = Math.round(L / W), mod = (v: number) => ((v % (2 * n)) + 2 * n) % (2 * n);
    for (let i = Math.floor(x0 / W) - n; i <= Math.ceil(x1 / W); i++) for (let j = Math.floor(z0 / W) - n; j <= Math.ceil(z1 / W); j++) {
      const d = mod(i - j);
      if (d === 0) yield [i * W, j * W, L, W, hash2(i, j)];
      else if (d === 2 * n - 1) yield [i * W, j * W, W, L, hash2(i, j)];
    }
    return;
  }
  for (let r = Math.floor(x0 / W); r <= Math.ceil(x1 / W); r++) {
    const shift = Math.abs(r % 2) * L / 2;
    for (let c = Math.floor((z0 - shift) / L); c <= Math.ceil((z1 - shift) / L); c++) yield [r * W, c * L + shift, W, L, hash2(r, c)];
  }
}

/** Sutherland clip of a convex polygon by an axis aligned box. */
export function clipToBox(ring: readonly Pt[], x0: number, z0: number, x1: number, z1: number): Pt[] {
  let p = [...ring];
  for (const [axis, limit, sign] of [[0, x0, 1], [0, x1, -1], [1, z0, 1], [1, z1, -1]] as const) {
    const next: Pt[] = [];
    for (let i = 0; i < p.length; i++) {
      const a = p[i]!, b = p[(i + 1) % p.length]!;
      const da = (a[axis] - limit) * sign, db = (b[axis] - limit) * sign;
      if (da >= 0) next.push(a);
      if (da * db < 0) {
        const t = da / (da - db);
        next.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      }
    }
    p = next;
    if (p.length < 3) return [];
  }
  return p;
}

const crossesBox = (a: Pt, b: Pt, x0: number, z0: number, x1: number, z1: number): boolean => {
  if (Math.max(a[0], b[0]) < x0 || Math.min(a[0], b[0]) > x1 || Math.max(a[1], b[1]) < z0 || Math.min(a[1], b[1]) > z1) return false;
  const side = (x: number, z: number) => Math.sign((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]));
  const s = side(x0, z0);
  return side(x1, z0) !== s || side(x1, z1) !== s || side(x0, z1) !== s;
};

/** Blocks of a field cut to a ring in grid coordinates. Whole blocks keep a small nick in one long side. */
export function fieldBlocks(ring: readonly Pt[], bond: PavingBond, s: Bond): Block[] {
  const a = s.angle * Math.PI / 180, c = Math.cos(a), n = Math.sin(a);
  const turn = ([x, z]: Pt): Pt => [x * c + z * n, z * c - x * n], back = ([x, z]: Pt): Pt => [x * c - z * n, z * c + x * n];
  const local = ring.map(turn), xs = local.map(([x]) => x), zs = local.map(([, z]) => z);
  const { positions, indices } = polygonMesh(local, 0);
  const faces: Pt[][] = [];
  for (let i = 0; i < indices.length; i += 3) faces.push([0, 1, 2].map((k): Pt => [positions[indices[i + k]! * 3]!, positions[indices[i + k]! * 3 + 2]!]));
  const out: Block[] = [];
  const g = s.gap / 2;
  for (const [x, z, dx, dz, h] of lattice(bond, s, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs))) {
    const x0 = x + g, z0 = z + g, x1 = x + dx - g, z1 = z + dz - g;
    const tint = s.variation[Math.floor(h * s.variation.length)]!, pick = (h * 97) % 1;
    if (!local.some((p, i) => crossesBox(p, local[(i + 1) % local.length]!, x0, z0, x1, z1))) {
      if (!pointInRing((x0 + x1) / 2, (z0 + z1) / 2, local)) continue;
      const outline: Pt[] = !s.notch ? [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]
        : dx > dz ? [[(x0 + x1) / 2, z0 + s.notch], [x1, z0], [x1, z1], [x0, z1], [x0, z0]]
          : [[x0 + s.notch, (z0 + z1) / 2], [x0, z0], [x1, z0], [x1, z1], [x0, z1]];
      out.push({ outline: outline.map(back), tint, pick });
      continue;
    }
    for (const f of faces) {
      const cut = clipToBox(f, x0, z0, x1, z1);
      if (cut.length >= 3 && Math.abs(signedArea(cut)) > G.minArea) out.push({ outline: cut.map(back), tint, pick });
    }
  }
  return out;
}

/** One row of blocks along a line, cut at the line's own points so each piece is flat and follows the curve. */
export function rowBlocks(line: readonly Pt[], width: number, s: Bond): Block[] {
  const ribbon = bufferPolyline([...line], width);
  if (!ribbon) return [];
  const { left, right } = ribbon, at = [0];
  for (let i = 1; i < left.length; i++) {
    const [ax, az] = [(left[i - 1]![0] + right[i - 1]![0]) / 2, (left[i - 1]![1] + right[i - 1]![1]) / 2];
    at.push(at[i - 1]! + Math.hypot((left[i]![0] + right[i]![0]) / 2 - ax, (left[i]![1] + right[i]![1]) / 2 - az));
  }
  const total = at.at(-1)!, count = Math.max(1, Math.round(total / s.length)), step = total / count;
  const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const out: Block[] = [];
  for (let i = 1; i < at.length; i++) {
    const from = at[i - 1]!, to = at[i]!;
    if (to - from < 1e-6) continue;
    for (let k = Math.floor(from / step); k < count && k * step < to; k++) {
      const lo = Math.max(from, k * step + s.gap / 2), hi = Math.min(to, (k + 1) * step - s.gap / 2);
      if (hi - lo < 1e-4) continue;
      const t0 = (lo - from) / (to - from), t1 = (hi - from) / (to - from);
      const l0 = mix(left[i - 1]!, left[i]!, t0), l1 = mix(left[i - 1]!, left[i]!, t1), r0 = mix(right[i - 1]!, right[i]!, t0), r1 = mix(right[i - 1]!, right[i]!, t1);
      out.push({ outline: [l0, l1, r1, r0], tint: s.variation[Math.floor(hash2(k, count) * s.variation.length)]! });
    }
  }
  return out;
}

const rowRing = (line: readonly Pt[], width: number): Pt[] => {
  const r = bufferPolyline([...line], width);
  return r ? [...r.left, ...r.right.reverse()] : [];
};

/** True where a flat block would let its joint bed through: the ground rises over a chord between two of its corners. */
function bends(outline: readonly Pt[], ground: HeightAt): boolean {
  const h = outline.map(([x, z]) => terrainSurfaceAt(ground, x, z));
  return outline.some((a, i) => outline.some((b, j) => j > i && [0.25, 0.5, 0.75].some((t) =>
    terrainSurfaceAt(ground, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t) - h[i]! - (h[j]! - h[i]!) * t > G.bend)));
}

/** What a bond averages to once its joints are too fine to see. */
export function blendJoints(k: { color: readonly number[]; variation: readonly number[] }, joint: readonly number[], share: number): number[] {
  const tint = k.variation.reduce((a, v) => a + v, 0) / k.variation.length;
  return k.color.map((v, i) => v * tint * (1 - share) + joint[i]! * share);
}

/** Dark joint bed and blocks of one course. Block corners sit on the ground planes, so blocks follow the grade. The far version lays
 *  fields in the same bond with bigger blocks, and rows as one smooth strip in their average colour. */
export function addPavingCourse({ near, far }: Levels, grid: number, course: PavingCourse, baseY: number, groundAt: HeightAt): void {
  const s = G.bonds[course.bond], lift = pavementLift({ points: course.points, tone: "gardenPaving", y: course.y });
  const level = course.y, ground: HeightAt = level === undefined ? groundAt : () => baseY + level;
  const width = course.width, palette: readonly (readonly number[])[] | undefined = "palette" in s ? s.palette : undefined;
  const ring = width === undefined ? course.points : rowRing(course.points, width);
  if (ring.length < 3) return;
  const lay = (mesh: MeshData, bed: readonly Pt[], blocks: readonly Block[]): void => {
    addGroundPavement(mesh, bed.map(([u, w]) => gridPoint(grid, u, w)), lift + G.jointLift, [...s.joint, 1], ground);
    for (const { outline, tint, pick } of blocks) {
      const base = palette && pick !== undefined ? palette[Math.floor(pick * palette.length)]! : s.color;
      const color = [...base.map((v) => v * tint), 1];
      if (bends(outline.map(([u, w]) => gridPoint(grid, u, w)), ground)) {
        addGroundPavement(mesh, outline.map(([u, w]) => gridPoint(grid, u, w)), lift + G.blockLift, color, ground);
        continue;
      }
      const ids = outline.map(([u, w]) => {
        const [x, z] = gridPoint(grid, u, w);
        return vert(mesh, [x, terrainSurfaceAt(ground, x, z) + lift + G.blockLift, z], UP, [0, 0], color);
      });
      for (let i = 1; i + 1 < ids.length; i++) tri(mesh, ids[0]!, ids[i]!, ids[i + 1]!, UP);
    }
  };
  if (width === undefined) {
    const k = CONFIG.siteLod.paveScale;
    lay(far, ring, fieldBlocks(ring, course.bond, { ...s, length: s.length * k, width: s.width * k, gap: s.gap * k, notch: 0 }));
  } else {
    const open = 1 - (1 - s.gap / s.length) * (1 - s.gap / s.width);
    addGroundPavement(far, ring.map(([u, w]) => gridPoint(grid, u, w)), lift + G.blockLift, [...blendJoints(s, s.joint, open), 1], ground);
  }
  // Rows are narrower than their bed by one joint on each side, which leaves the dark line beside them.
  lay(near, ring, width === undefined ? fieldBlocks(course.points, course.bond, s) : rowBlocks(course.points, width - s.gap, s));
}

type LitterTone = keyof typeof G.litter;
export const isBedTone = (tone: PavementTone | "lawn" | "rowConcrete"): tone is LitterTone => tone in G.litter;

/** Soft brightness patches for the beds, 0..1 value noise on a coarse lattice. */
export function bedPatch(u: number, w: number): number {
  const x = u / G.patch.cell, z = w / G.patch.cell, i = Math.floor(x), j = Math.floor(z);
  const s = (t: number) => t * t * (3 - 2 * t), a = s(x - i), b = s(z - j);
  const low = hash2(i, j) * (1 - a) + hash2(i + 1, j) * a, high = hash2(i, j + 1) * (1 - a) + hash2(i + 1, j + 1) * a;
  return low * (1 - b) + high * b;
}

/** Needles, leaves and clods: single tilted slivers lying on a bed, one triangle each. */
export function addBedLitter(mesh: MeshData, grid: number, bed: Pavement, baseY: number, groundAt: HeightAt): void {
  if (!isBedTone(bed.tone)) return;
  const l = G.litter[bed.tone], cell = 1 / Math.sqrt(l.perM2);
  const us = bed.points.map(([u]) => u), ws = bed.points.map(([, w]) => w);
  const ground = raisedGround(grid, bed, baseY, groundAt), lift = pavementLift(bed);
  for (let i = Math.floor(Math.min(...us) / cell); i * cell < Math.max(...us); i++) for (let j = Math.floor(Math.min(...ws) / cell); j * cell < Math.max(...ws); j++) {
    const r = (k: number) => hash2(i * 7 + k * 101, j * 13 + k * 37);
    const u = (i + r(1)) * cell, w = (j + r(2)) * cell, a = r(3) * Math.PI * 2, len = l.length * (0.6 + 0.8 * r(4)) / 2, half = l.width * (0.6 + 0.8 * r(5)) / 2;
    const du = Math.cos(a), dw = Math.sin(a);
    const corners: Pt[] = [[u - du * len, w - dw * len], [u + du * len - dw * half, w + dw * len + du * half], [u + du * len * 0.7 + dw * half, w + dw * len * 0.7 - du * half]];
    if (corners.some(([a, b]) => !pointInRing(a, b, bed.points))) continue;
    const shade = G.patch.range[0] + (G.patch.range[1] - G.patch.range[0]) * bedPatch(u, w);
    const color = [...l.colors[Math.floor(r(6) * l.colors.length)]!.map((v) => v * shade), 1];
    const ids = corners.map(([a, b], k) => {
      const [x, z] = gridPoint(grid, a, b);
      return vert(mesh, [x, terrainSurfaceAt(ground, x, z) + lift + 0.012 + r(7 + k) * l.lift, z], UP, [0, 0], color);
    });
    tri(mesh, ids[0]!, ids[1]!, ids[2]!, UP);
  }
}

/** Ground that plants and rocks stand on: the terrain, or the soil of a raised or level garden bed over it. */
export function plantingGround(mass: Massing, baseY: number, groundAt: HeightAt): HeightAt {
  const beds = (mass.pavements ?? []).filter((p) => isBedTone(p.tone) && (p.y !== undefined || ("raise" in p && p.raise))).map((bed) => ({
    ring: bed.points.map(([u, w]) => gridPoint(mass.grid, u, w)), height: raisedGround(mass.grid, bed, baseY, groundAt),
  }));
  if (!beds.length) return groundAt;
  return (x, z) => beds.reduce((y, { ring, height }) => (pointInRing(x, z, ring) ? Math.max(y, terrainSurfaceAt(height, x, z)) : y), groundAt(x, z));
}
