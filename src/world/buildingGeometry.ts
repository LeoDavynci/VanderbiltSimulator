// Pure building mesh generation: textured walls, flat roofs, and gable roofs from a footprint. No Babylon imports.
// Axes: +x east, +y up, +z north. Front faces are those where (b-a)x(c-a) points against the normal (Babylon, left handed, front is clockwise).
import { CONFIG } from "../core/config";

export type Pt = readonly [number, number];
export type Earcut = (data: number[], holes?: number[]) => number[];

export interface MeshData {
  positions: number[];
  normals: number[];
  uvs: number[];
  colors: number[]; // rgba, only used by roofs
  indices: number[];
  glass?: MeshData; // translucent curtain walls with their own collision layer
  lamps?: MeshData; // Exterior bulbs share one night-only material per scene.
  windows?: MeshData; // window glass with painted frames, read from the atlas in windowAtlas.ts
  accent?: MeshData; // draw-only stonework with a warm lighting accent at night
  near?: MeshData; // draw-only close-up version of a planted site, cut into tiles that show it only nearby (levelTiles.ts)
  far?: MeshData; // its light stand-in, drawn by the tiles that are not close
  farOnly?: boolean; // phones: near is built one plant at a time and thrown away
  solid?: MeshData; // collided with but never drawn, for shapes whose visible version is in near and far
  detail?: MeshData; // draw-only surface detail (roof tiles) sitting just above the plain surface in this mesh, which is what the player collides with
}

export const emptyMesh = (): MeshData => ({ positions: [], normals: [], uvs: [], colors: [], indices: [] });

/** The draw-only layer of a mesh: decoration that is rendered but never collided with or aimed at, which keeps ray tests and collisions cheap. */
export const detailOf = (m: MeshData): MeshData => (m.detail ??= emptyMesh());

/** The close-up version of something and the light one that stands in for it at a distance. Only one of them is drawn at a time. */
export interface Levels { near: MeshData; far: MeshData }
export const levelsOf = (m: MeshData): Levels => ({ near: m.farOnly ? emptyMesh() : (m.near ??= emptyMesh()), far: (m.far ??= emptyMesh()) });

/** Signed area in the x,z plane. Positive when the ring runs counter-clockwise seen from +y looking down with +x right, +z up. */
export function signedArea(ring: readonly Pt[]): number {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += (ring[j]![0] * ring[i]![1]) - (ring[i]![0] * ring[j]![1]);
  return a / 2;
}

/** The ring pushed out by `out` meters with mitred corners, so trim laid along two sides meets at the corner instead of leaving a notch. */
export function offsetRing(ring: readonly Pt[], out: number): Pt[] {
  const sgn = signedArea(ring) > 0 ? 1 : -1, n = ring.length;
  const normal = (i: number, step: 1 | -1): Pt => { // of the side after (1) or before (-1) corner i, past repeated points
    for (let k = i; Math.abs(k - i) < n; k += step) {
      const [x0, z0] = ring[(k + n) % n]!, [x1, z1] = ring[(k + step + n) % n]!, len = Math.hypot(x1 - x0, z1 - z0);
      if (len > 1e-6) return [(sgn * step * (z1 - z0)) / len, (-sgn * step * (x1 - x0)) / len];
    }
    return [0, 0];
  };
  return ring.map(([x, z], i) => {
    const a = normal(i, -1), b = normal(i, 1), reach = out / Math.max(0.25, 1 + a[0] * b[0] + a[1] * b[1]); // the limit keeps a needle corner short
    return [x + (a[0] + b[0]) * reach, z + (a[1] + b[1]) * reach];
  });
}

export type V = [number, number, number];
export interface RoofSlope { normal: V; offset(x: number, z: number): number }
interface WallSurface {
  cuts?: { center: Pt; width: number; low: number; high: number }[];
  earcut?: Earcut;
  slope?: RoofSlope; slopeBase?: boolean; color?: readonly number[]; textureMeters?: { width: number; height: number; originY?: number } }

export function vert(m: MeshData, p: V, n: V, uv: [number, number], rgba?: readonly number[]): number {
  m.positions.push(...p);
  m.normals.push(...n);
  m.uvs.push(...uv);
  if (rgba) m.colors.push(...rgba);
  return m.positions.length / 3 - 1;
}

/** Adds a copy of one mesh to another. */
export function appendMesh(to: MeshData, from: MeshData): void {
  const base = to.positions.length / 3;
  for (const key of ["positions", "normals", "uvs", "colors"] as const) for (const v of from[key]) to[key].push(v);
  for (const i of from.indices) to.indices.push(base + i);
}

/** Marks every vertex from the given one on for the snow shader (see CONFIG.weather.snowMark). */
export function markForSnow(m: MeshData, from: number, mark: keyof typeof CONFIG.weather.snowMark): void {
  for (let i = from * 4 + 3; i < m.colors.length; i += 4) m.colors[i] = CONFIG.weather.snowMark[mark];
}

/** Push a triangle, swapping two indices if needed so its front face looks along n. */
export function tri(m: MeshData, a: number, b: number, c: number, n: V): void {
  const p = m.positions;
  const ax = p[b * 3]! - p[a * 3]!, ay = p[b * 3 + 1]! - p[a * 3 + 1]!, az = p[b * 3 + 2]! - p[a * 3 + 2]!;
  const bx = p[c * 3]! - p[a * 3]!, by = p[c * 3 + 1]! - p[a * 3 + 1]!, bz = p[c * 3 + 2]! - p[a * 3 + 2]!;
  const cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx;
  if (cx * n[0] + cy * n[1] + cz * n[2] <= 0) m.indices.push(a, b, c);
  else m.indices.push(a, c, b);
}

/**
 * Vertical walls around a ring from baseY up to topY. u runs along the wall in bays, v up in floors, so one
 * repeating texture tile is one window bay on one floor. `hole` rings face into the hole.
 */
export function addWalls(m: MeshData, ring: readonly Pt[], baseY: number, topY: number, bayWidth: number, floorHeight: number, hole = false, surface?: WallSurface): void {
  const sgn = (signedArea(ring) > 0 ? 1 : -1) * (hole ? -1 : 1);
  let along = 0;
  const v0 = 0, v1 = Math.max(1, Math.round((topY - baseY) / floorHeight)); // whole floors, so no window is cut by the roof line
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i]!, [x1, z1] = ring[(i + 1) % ring.length]!;
    const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz);
    if (len < 1e-6) continue;
    const n: V = [(sgn * dz) / len, 0, (-sgn * dx) / len];
    const u0 = along, u1 = along + Math.max(1, Math.round(len / bayWidth)); // whole bays per wall, stretched to fit, so no window is cut at a corner
    along = u1;
    const y0 = surface?.slope?.offset(x0, z0) ?? 0, y1 = surface?.slope?.offset(x1, z1) ?? 0;
    const color = surface?.color;
    const texture = surface?.textureMeters;
    const uDirection = texture?.originY === undefined ? 1 : -sgn;
    const start = uDirection * (dx * x0 + dz * z0) / len;
    const left = texture ? start / texture.width : u0, right = texture ? (start + uDirection * len) / texture.width : u1;
    const originY = texture?.originY ?? 0;
    const aY = baseY + (surface?.slopeBase ? y0 : 0), bY = baseY + (surface?.slopeBase ? y1 : 0);
    const a = vert(m, [x0, aY, z0], n, [left, texture ? (aY - originY) / texture.height : v0], color);
    const b = vert(m, [x1, bY, z1], n, [right, texture ? (bY - originY) / texture.height : v0], color);
    const c = vert(m, [x1, topY + y1, z1], n, [right, texture ? (topY + y1 - originY) / texture.height : v1], color);
    const d = vert(m, [x0, topY + y0, z0], n, [left, texture ? (topY + y0 - originY) / texture.height : v1], color);
    // Triangulate in wall coordinates, preserving the masonry UV origin across openings.
    if (surface?.cuts && surface.earcut) {
      const flat = [0, aY, len, bY, len, topY + y1, 0, topY + y0];
      const holes: number[] = [];
      for (const { center: [x, z], width, low, high } of surface.cuts) {
        if (Math.abs((x - x0) * n[0] + (z - z0) * n[2]) > 0.001) continue;
        const t = ((x - x0) * dx + (z - z0) * dz) / len;
        const l = t - width / 2, r = t + width / 2;
        if (l <= 0 || r >= len || low <= Math.max(aY, bY) || high >= topY + Math.min(y0, y1)) continue;
        holes.push(flat.length / 2);
        flat.push(l, low, r, low, r, high, l, high);
      }
      if (holes.length) {
        for (let j = 8; j < flat.length; j += 2) {
          const t = flat[j]! / len, y = flat[j + 1]!;
          vert(m, [x0 + dx * t, y, z0 + dz * t], n,
            [left + (right - left) * t, texture ? (y - originY) / texture.height : (y - baseY) * v1 / (topY - baseY)], color);
        }
        const ids = surface.earcut(flat, holes);
        for (let j = 0; j < ids.length; j += 3) tri(m, a + ids[j]!, a + ids[j + 1]!, a + ids[j + 2]!, n);
        continue;
      }
    }
    tri(m, a, b, c, n);
    tri(m, a, c, d, n);
  }
}

/** Flat roof polygon (with courtyard holes) at height y. */
export function addFlatRoof(m: MeshData, ring: readonly Pt[], holes: readonly (readonly Pt[])[], y: number, rgba: readonly number[], earcut: Earcut, slope?: RoofSlope, underside = false): void {
  const flat: number[] = [];
  const holeIdx: number[] = [];
  const push = (r: readonly Pt[]) => r.forEach(([x, z]) => flat.push(x, z));
  push(ring);
  for (const h of holes) { holeIdx.push(flat.length / 2); push(h); }
  const base = m.positions.length / 3;
  const n: V = underside ? [0, -1, 0] : slope?.normal ?? [0, 1, 0];
  for (let i = 0; i < flat.length; i += 2) {
    const x = flat[i]!, z = flat[i + 1]!;
    vert(m, [x, y + (slope?.offset(x, z) ?? 0), z], n, [x / 4, z / 4], rgba);
  }
  const idx = earcut(flat, holeIdx);
  for (let i = 0; i < idx.length; i += 3) tri(m, base + idx[i]!, base + idx[i + 1]!, base + idx[i + 2]!, n);
}

export interface GablePlan { cx: number; cz: number; ax: number; az: number; half: number; halfAcross: number; rectangularity: number; front?: readonly [number, number] } // ridge runs along (ax, az). front, when set, is the outward unit normal of the front wall (overrides the south-facing default)

/** Oriented bounding box of the outer ring, aligned with its longest edge. rectangularity is area over box area. */
export function planGable(ring: readonly Pt[]): GablePlan | null {
  if (ring.length < 3) return null;
  let best = 0, ax = 1, az = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x0, z0] = ring[i]!, [x1, z1] = ring[(i + 1) % ring.length]!;
    const l = Math.hypot(x1 - x0, z1 - z0);
    if (l > best) { best = l; ax = (x1 - x0) / l; az = (z1 - z0) / l; }
  }
  let uMin = Infinity, uMax = -Infinity, wMin = Infinity, wMax = -Infinity;
  for (const [x, z] of ring) {
    const u = x * ax + z * az, w = -x * az + z * ax;
    uMin = Math.min(uMin, u); uMax = Math.max(uMax, u); wMin = Math.min(wMin, w); wMax = Math.max(wMax, w);
  }
  const du = uMax - uMin, dw = wMax - wMin;
  if (du <= 0 || dw <= 0) return null;
  const uc = (uMin + uMax) / 2, wc = (wMin + wMax) / 2;
  const plan: GablePlan = { cx: uc * ax - wc * az, cz: uc * az + wc * ax, ax, az, half: du / 2, halfAcross: dw / 2, rectangularity: Math.abs(signedArea(ring)) / (du * dw) };
  // Ridge along the long side.
  if (plan.halfAcross > plan.half) return { ...plan, ax: -az, az: ax, half: plan.halfAcross, halfAcross: plan.half };
  return plan;
}

export interface WallFinish { data: MeshData; width: number; height: number; originY?: number }

/** Project plain wall material over a vertical face, including sloped ends. */
export function addWallFace(finish: WallFinish, points: V[], n: V, eave = 0): void {
  const { data, width, height, originY = eave } = finish;
  const indices = points.map((p) => vert(data, p, n, [(p[0] * n[2] - p[2] * n[0]) / width, (p[1] - originY) / height]));
  for (let i = 2; i < indices.length; i++) tri(data, indices[0]!, indices[i - 1]!, indices[i]!, n);
}

/** Closes a pitched roof from below. Back faces are not drawn, so an open eave shows the sky through the roof. Points go round a convex outline. */
export function addUnderside(m: MeshData, points: readonly V[], rgba: readonly number[] = CONFIG.massing.tones.stone): void {
  const n: V = [0, -1, 0], ids = points.map((p) => vert(m, p, n, [0, 0], rgba));
  for (let i = 2; i < ids.length; i++) tri(m, ids[0]!, ids[i - 1]!, ids[i]!, n);
}

/** Gable roof over a planned box: two slopes, two end triangles and an underside. eaveY is the wall top. */
export function addGableRoof(m: MeshData, p: GablePlan, eaveY: number, ridgeH: number, rgba: readonly number[], overhang = 0.3, finish?: WallFinish): void {
  const px = -p.az, pz = p.ax; // across the ridge
  const L = p.half + overhang, W = p.halfAcross + overhang;
  const corner = (s: number, t: number, y: number): V => [p.cx + p.ax * L * s + px * W * t, y, p.cz + p.az * L * s + pz * W * t];
  const ridgeY = eaveY + ridgeH;
  addUnderside(m, [corner(-1, -1, eaveY), corner(1, -1, eaveY), corner(1, 1, eaveY), corner(-1, 1, eaveY)]);
  const slopeN = (t: number): V => {
    const l = Math.hypot(ridgeH, W);
    return [(px * ridgeH * t) / l, W / l, (pz * ridgeH * t) / l];
  };
  for (const t of [-1, 1]) {
    const n = slopeN(t);
    const a = vert(m, corner(-1, t, eaveY), n, [0, 0], rgba), b = vert(m, corner(1, t, eaveY), n, [0, 0], rgba);
    const c = vert(m, corner(1, 0, ridgeY), n, [0, 0], rgba), d = vert(m, corner(-1, 0, ridgeY), n, [0, 0], rgba);
    tri(m, a, b, c, n);
    tri(m, a, c, d, n);
  }
  for (const s of [-1, 1]) {
    const n: V = [p.ax * s, 0, p.az * s];
    if (finish) {
      addWallFace(finish, [corner(s, -1, eaveY), corner(s, 1, eaveY), corner(s, 0, ridgeY)], n, eaveY);
      continue;
    }
    const a = vert(m, corner(s, -1, eaveY), n, [0, 0], rgba), b = vert(m, corner(s, 1, eaveY), n, [0, 0], rgba), c = vert(m, corner(s, 0, ridgeY), n, [0, 0], rgba);
    tri(m, a, b, c, n);
  }
}
