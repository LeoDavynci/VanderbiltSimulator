// Opt-in Second Empire mansard roofs and mansard dormers (Benson Science Hall). Pure mesh writes, no Babylon.
import { CONFIG } from "../core/config";
import type { MansardDormer, TurretRoof } from "../../shared/buildingSpecs";
import { featureWindowFace } from "./buildingCollegiate";
import { addWallFace, detailOf, type GablePlan, type MeshData, type Pt, type V, type WallFinish } from "./buildingGeometry";
import { face } from "./buildingMasonry";

const M = CONFIG.massing;
const K = M.mansardFit;
const DOWN: V = [0, -1, 0];

/** Outward unit normal of a planar polygon, flipped so it points away from (cx, cz) or up for a flat deck. */
function normalOf(pts: readonly V[], cx: number, cz: number): V {
  const [a, b, c] = pts as [V, V, V];
  const u: V = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v: V = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  let n: V = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n) || 1;
  n = [n[0] / l, n[1] / l, n[2] / l];
  const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length - cx, mz = pts.reduce((s, p) => s + p[2], 0) / pts.length - cz;
  const out = Math.abs(n[1]) > 0.999 ? n[1] : n[0] * mx + n[2] * mz;
  return out < 0 ? [-n[0], -n[1], -n[2]] : n;
}

export interface MansardStyle { rise: number; run: number; slope: readonly number[]; deck: readonly number[]; ends: boolean; end: readonly number[]; trim: readonly number[]; tiles?: boolean }

/** Rows of slate tiles of uneven shade over a roof plane with a level foot a-b and head d-c. A close-up layer, the plain plane stays under it. */
function addSlateRows(m: MeshData, [a, b, c, d]: readonly [V, V, V, V], n: V, color: readonly number[]): void {
  const S = CONFIG.facade.rothschildMasonry.slate, det = detailOf(m);
  const width = Math.hypot(b[0] - a[0], b[2] - a[2]), slope = Math.hypot((d[0] + c[0] - a[0] - b[0]) / 2, d[1] - a[1], (d[2] + c[2] - a[2] - b[2]) / 2);
  const dir: V = [(b[0] - a[0]) / width, 0, (b[2] - a[2]) / width], along = (p: V): number => (p[0] - a[0]) * dir[0] + (p[2] - a[2]) * dir[2];
  const rows = Math.ceil(slope / S.course), mix = (p: V, q: V, t: number): V => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
  for (let row = 0; row < rows; row++) {
    const [l0, l1] = [mix(a, d, row / rows), mix(a, d, (row + 1) / rows)], [r0, r1] = [mix(b, c, row / rows), mix(b, c, (row + 1) / rows)];
    const from = Math.max(along(l0), along(l1)), to = Math.min(along(r0), along(r1)), cuts: number[] = [];
    for (let x = (row % 2 ? 0.5 : 1) * S.tile; x < to - S.seam; x += S.tile) if (x > from + S.seam) cuts.push(x);
    const line = (left: V) => (x: number): V => { const s = x - along(left); return [left[0] + dir[0] * s, left[1], left[2] + dir[2] * s]; };
    const low = [l0, ...cuts.map(line(l0)), r0], high = [l1, ...cuts.map(line(l1)), r1];
    for (let i = 0; i < low.length - 1; i++) {
      const shade = S.variation[(row * 7 + i * 13) % S.variation.length]!;
      const quad = [low[i]!, low[i + 1]!, high[i + 1]!, high[i]!].map((p): V => [p[0] + n[0] * K.tileLift, p[1] + n[1] * K.tileLift, p[2] + n[2] * K.tileLift]);
      face(det, quad, n, [color[0]! * shade, color[1]! * shade, color[2]! * shade, 1]);
    }
  }
}

/** Piecewise sloped turret cap with the same polygon as the supporting walls. */
export function addTurretRoof(m: MeshData, ring: readonly Pt[], eaveY: number, tiers: TurretRoof): void {
  const cx = ring.reduce((sum, [x]) => sum + x, 0) / ring.length;
  const cz = ring.reduce((sum, [, z]) => sum + z, 0) / ring.length;
  const section = (y: number, scale: number): V[] => ring.map(([x, z]) =>
    [cx + (x - cx) * scale, eaveY + y, cz + (z - cz) * scale]);
  let lower = section(0, 1);
  for (const [y, scale, tone] of tiers) {
    const upper = section(y, scale);
    for (let i = 0; i < ring.length; i++) {
      const next = (i + 1) % ring.length;
      const points = [lower[i]!, lower[next]!, upper[next]!];
      if (scale > 0) points.push(upper[i]!);
      face(m, points, normalOf(points, cx, cz), M.tones[tone]);
    }
    lower = upper;
  }
}

/**
 * Mansard over a volume plan: a pale cornice at the eave, steep slate slopes rising `rise` over a plan run of `run`, and a flat
 * copper deck. With ends false the two ends along the plan axis have no slope: the end wall carries on up as a brick trapezoid
 * (Benson's west end against Old Central).
 */
export function addMansardRoof(m: MeshData, p: GablePlan, eaveY: number, s: MansardStyle, finish?: WallFinish): void {
  const px = -p.az, pz = p.ax, over = K.overhang;
  const at = (along: number, across: number, y: number): V => [p.cx + p.ax * along + px * across, y, p.cz + p.az * along + pz * across];
  const L = s.ends ? p.half + over : p.half, W = p.halfAcross + over;
  const Lt = s.ends ? L - s.run : p.half, Wt = W - s.run, top = eaveY + s.rise;
  const put = (pts: V[], color: readonly number[]): void => face(m, pts, normalOf(pts, p.cx, p.cz), color);
  // Cornice: fascia round the overhang edge and the soffit back to the wall.
  const fy = eaveY - K.cornice;
  for (const t of [-1, 1]) {
    put([at(-L, t * W, fy), at(L, t * W, fy), at(L, t * W, eaveY), at(-L, t * W, eaveY)], s.trim);
    face(m, [at(-L, t * W, fy), at(L, t * W, fy), at(L, t * p.halfAcross, fy), at(-L, t * p.halfAcross, fy)], DOWN, s.trim);
    if (s.ends) {
      put([at(t * L, -W, fy), at(t * L, W, fy), at(t * L, W, eaveY), at(t * L, -W, eaveY)], s.trim);
      face(m, [at(t * L, -W, fy), at(t * L, W, fy), at(t * p.half, W, fy), at(t * p.half, -W, fy)], DOWN, s.trim);
    }
  }
  // Slopes.
  const slope = (pts: [V, V, V, V]): void => { put(pts, s.slope); if (s.tiles) addSlateRows(m, pts, normalOf(pts, p.cx, p.cz), s.slope); };
  for (const t of [-1, 1]) slope([at(-L, t * W, eaveY), at(L, t * W, eaveY), at(Lt, t * Wt, top), at(-Lt, t * Wt, top)]);
  for (const e of [-1, 1]) {
    if (s.ends) slope([at(e * L, -W, eaveY), at(e * L, W, eaveY), at(e * Lt, Wt, top), at(e * Lt, -Wt, top)]);
    else {
      const points = [at(e * L, -W, eaveY), at(e * L, W, eaveY), at(e * L, Wt, top), at(e * L, -Wt, top)];
      if (finish) addWallFace(finish, points, normalOf(points, p.cx, p.cz));
      else put(points, s.end);
    }
  }
  // Deck and its standing seams along the plan axis.
  put([at(-Lt, -Wt, top), at(Lt, -Wt, top), at(Lt, Wt, top), at(-Lt, Wt, top)], s.deck);
  const dark = [s.deck[0]! * K.seamDark, s.deck[1]! * K.seamDark, s.deck[2]! * K.seamDark, 1];
  const n = Math.max(1, Math.round((2 * Wt) / K.seam));
  for (let i = 1; i < n; i++) {
    const c = -Wt + (2 * Wt * i) / n, y = top + K.seamLift;
    put([at(-Lt, c - K.seamRib / 2, y), at(Lt, c - K.seamRib / 2, y), at(Lt, c + K.seamRib / 2, y), at(-Lt, c + K.seamRib / 2, y)], dark);
  }
}

/**
 * Mansard dormer: a painted box standing out of the slope with its face on the wall line, a steep gable pediment over it, a small
 * gable roof running back into the slope and `lights` round-headed dark lights in the face.
 */
export function addMansardDormer(m: MeshData, grid: number, d: MansardDormer, baseY: number): void {
  const f = featureWindowFace(grid, { u: d.u, w: d.w, axis: d.axis, flip: d.flip, y: d.y, width: d.width, height: d.height }, baseY);
  const nx = f.nx, nz = f.nz, tx = nz, tz = -nx; // tangent across the face
  const pt = (across: number, out: number, y: number): V => [f.x + tx * across + nx * out, y, f.z + tz * across + nz * out];
  const paint = M.tones[d.tone ?? "bensonTrim"], roof = M.tones[d.roofTone ?? "bensonSlate"], glass = M.tones.divinityDark;
  const h = d.width / 2, y0 = f.y, y1 = f.y + d.height, apex = y1 + d.rise, back = -d.depth, o = K.dormerProud;
  const put = (pts: V[], color: readonly number[], n?: V): void => face(m, pts, n ?? normalOf(pts, f.x - nx * d.depth, f.z - nz * d.depth), color);
  const front: V = [nx, 0, nz];
  put([pt(-h, o, y0), pt(h, o, y0), pt(h, o, y1), pt(-h, o, y1)], paint, front);
  put([pt(-h, o, y1), pt(h, o, y1), pt(0, o, apex)], paint, front);
  for (const s of [-1, 1]) put([pt(s * h, o, y0), pt(s * h, back, y0), pt(s * h, back, y1), pt(s * h, o, y1)], paint);
  // Gable roof back into the slope, a little proud of the pediment.
  const e = K.dormerEave;
  for (const s of [-1, 1]) {
    const pts: V[] = [pt(s * (h + e), o + e, y1 - e * 0.6), pt(s * (h + e), back, y1 - e * 0.6), pt(0, back, apex + e * 0.4), pt(0, o + e, apex + e * 0.4)];
    put(pts, roof);
  }
  // Round-headed lights.
  const lights = d.lights ?? 1, gap = K.lightGap, lw = (d.width - 2 * K.frame - gap * (lights - 1)) / lights;
  const lh = d.height - K.frame - K.sill, r = Math.min(lw / 2, lh / 2), steps = K.arcSteps;
  for (let i = 0; i < lights; i++) {
    const c = -h + K.frame + lw / 2 + i * (lw + gap), spring = y0 + K.sill + lh - r;
    const arc = Array.from({ length: steps + 1 }, (_, k): V => { const a = Math.PI * k / steps; return pt(c + r * Math.cos(a), o + K.glassProud, spring + r * Math.sin(a)); });
    put([pt(c - lw / 2, o + K.glassProud, y0 + K.sill), pt(c + lw / 2, o + K.glassProud, y0 + K.sill), ...arc], glass, front);
  }
}
