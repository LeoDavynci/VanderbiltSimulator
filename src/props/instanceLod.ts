// Pure CPU bucketing for thin-instance LOD. No Babylon imports so Vitest can run it.
// Matrices are Babylon row-major 4x4 (16 floats, translation at 12..14). Colors are RGBA (4 floats).
import { CHUNK_SIZE } from "../../shared/world";

export interface Vec3 { x: number; y: number; z: number }
export interface Buckets { matrices: Float32Array[]; colors: Float32Array[]; counts: number[] }

/** A view cone round the screen, for things of one shape: center and half size of the unit box, before each instance's own scale. */
export interface ViewCone { cos: number; sin: number; pad: number; center: Vec3; half: Vec3 }

/** Pure: the cone round the whole screen, corners included, widened by margin. Null when that is too wide to be worth it. Angles in radians. */
export function screenCone(fovY: number, aspect: number, margin: number): number | null {
  const t = Math.tan(fovY / 2), a = Math.atan(Math.hypot(t, t * aspect)) + margin;
  return a < Math.PI * 0.45 ? a : null;
}

/** Whether any of instance m (a matrix offset) can be on screen: the ball round it against the cone, so a tree overhead stays while its foot is out of view. */
function inCone(t: Float32Array, m: number, cam: Vec3, f: Vec3, { cos, sin, pad, center: c, half: h }: ViewCone): boolean {
  const row = (o: number) => t[m + o]! ** 2 + t[m + o + 1]! ** 2 + t[m + o + 2]! ** 2;
  const r = Math.sqrt(h.x ** 2 * row(0) + h.y ** 2 * row(4) + h.z ** 2 * row(8)) + pad;
  const x = c.x * t[m]! + c.y * t[m + 4]! + c.z * t[m + 8]! + t[m + 12]! - cam.x;
  const y = c.x * t[m + 1]! + c.y * t[m + 5]! + c.z * t[m + 9]! + t[m + 13]! - cam.y;
  const z = c.x * t[m + 2]! + c.y * t[m + 6]! + c.z * t[m + 10]! + t[m + 14]! - cam.z;
  const along = x * f.x + y * f.y + z * f.z, side = Math.sqrt(Math.max(0, x * x + y * y + z * z - along * along));
  return side * cos - along * sin <= r;
}

/** Preallocate one packed buffer per level, each big enough for every instance (no overflow possible). */
export function allocBuckets(instanceCount: number, levels: number): Buckets {
  return {
    matrices: Array.from({ length: levels }, () => new Float32Array(instanceCount * 16)),
    colors: Array.from({ length: levels }, () => new Float32Array(instanceCount * 4)),
    counts: new Array<number>(levels).fill(0),
  };
}

/** Yaw (radians about +y) plus per-axis scale plus translation, written into out at instance index i. */
export function writeMatrix(out: Float32Array, i: number, x: number, y: number, z: number, yaw: number, sx: number, sy: number, sz: number, pitch = 0): void {
  // pitch tips the +z (forward) axis up by that many radians, after yaw. Zero is the plain yaw-only matrix.
  const o = i * 16, c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  out.fill(0, o, o + 16);
  out[o] = c * sx; out[o + 2] = -s * sx;
  out[o + 4] = -s * sp * sy; out[o + 5] = cp * sy; out[o + 6] = -c * sp * sy;
  out[o + 8] = s * cp * sz; out[o + 9] = sp * sz; out[o + 10] = c * cp * sz;
  out[o + 12] = x; out[o + 13] = y; out[o + 14] = z; out[o + 15] = 1;
}

/** Static X/Z index. Meteor effects change only Y, so the same buckets survive a blast. */
export function indexInstances(matrices: Float32Array, covered?: (x: number, z: number) => boolean): (eye: Vec3, radius: number) => Iterable<number[]> {
  const cells = new Map<number, number[]>();
  const cell = (v: number) => Math.floor(v / CHUNK_SIZE);
  const keyOf = (cx: number, cz: number): number => (cx + 32768) * 65536 + (cz + 32768);
  for (let i = 0; i < matrices.length / 16; i++) {
    const x = matrices[i * 16 + 12]!, z = matrices[i * 16 + 14]!;
    if (!Number.isFinite(x) || !Number.isFinite(z) || covered?.(x, z)) continue;
    const key = keyOf(cell(x), cell(z));
    let bucket = cells.get(key);
    if (!bucket) { bucket = []; cells.set(key, bucket); }
    bucket.push(i);
  }
  return function* (eye, radius) {
    if (radius === Infinity) {
      yield* cells.values();
      return;
    }
    if (!Number.isFinite(radius + eye.x + eye.z)) return;
    for (let z = cell(eye.z - radius), lastZ = cell(eye.z + radius); z <= lastZ; z++) {
      for (let x = cell(eye.x - radius), lastX = cell(eye.x + radius); x <= lastX; x++) {
        const indices = cells.get(keyOf(x, z));
        if (indices) yield indices;
      }
    }
  };
}

/**
 * Sort instances into LOD levels. Level k takes instances with dist <= farDist[k] (first match wins).
 * Skipped: beyond the last far distance, or beyond nearRadius and outside the view cone
 * (dot(toInstance, forward) < cosHalf * dist). Instances within nearRadius are always kept.
 * With a view cone, only what may be on screen is kept instead.
 * `forward` must be unit length. Returns out.counts.
 */
export function bucketInstances(
  matrices: Float32Array, colors: Float32Array, cam: Vec3, forward: Vec3,
  farDist: readonly number[], nearRadius: number, cosHalf: number, out: Buckets, nearby: Iterable<number[] | undefined> = [undefined],
  view: ViewCone | null = null,
): number[] {
  const n = matrices.length / 16, levels = farDist.length;
  const far2 = new Array<number>(levels);
  for (let k = 0; k < levels; k++) far2[k] = farDist[k]! * farDist[k]!;
  const near2 = nearRadius * nearRadius, maxFar2 = far2[levels - 1] ?? 0;
  const cos2 = cosHalf * cosHalf;
  const fx = forward.x, fy = forward.y, fz = forward.z;
  out.counts.fill(0);
  for (const indices of nearby) {
    const count = indices?.length ?? n;
    for (let i = 0; i < count; i++) {
      const source = indices?.[i] ?? i;
      const m = source * 16;
      const dx = matrices[m + 12]! - cam.x, dy = matrices[m + 13]! - cam.y, dz = matrices[m + 14]! - cam.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (!Number.isFinite(d2) || d2 > maxFar2) continue;
      let k = 0;
      while (far2[k]! < d2) k++; // terminates: d2 <= maxFar2
      if (view) {
        if (!inCone(matrices, m, cam, forward, view)) continue;
      } else if (d2 > near2) {
        const dot = dx * fx + dy * fy + dz * fz;
        const outside = cosHalf >= 0
          ? dot < 0 || dot * dot < cos2 * d2
          : dot < 0 && dot * dot > cos2 * d2;
        if (outside) continue;
      }
      const c = out.counts[k]!++;
      const dstM = out.matrices[k]!, dOff = c * 16;
      for (let q = 0; q < 16; q++) dstM[dOff + q] = matrices[m + q]!;
      const dstC = out.colors[k]!, cOff = c * 4, sOff = source * 4;
      dstC[cOff] = colors[sOff]!;
      dstC[cOff + 1] = colors[sOff + 1]!;
      dstC[cOff + 2] = colors[sOff + 2]!;
      dstC[cOff + 3] = colors[sOff + 3]!;
    }
  }
  return out.counts;
}

/** Turn the first count instances about +y so their local z axis points at the camera. Scale and position are kept. */
export function faceCamera(matrices: Float32Array, count: number, cam: Vec3): void {
  for (let i = 0; i < count; i++) {
    const o = i * 16, x = matrices[o + 12]!, y = matrices[o + 13]!, z = matrices[o + 14]!;
    const sx = Math.hypot(matrices[o]!, matrices[o + 2]!), sz = Math.hypot(matrices[o + 8]!, matrices[o + 10]!);
    writeMatrix(matrices, i, x, y, z, Math.atan2(cam.x - x, cam.z - z), sx, matrices[o + 5]!, sz);
  }
}
