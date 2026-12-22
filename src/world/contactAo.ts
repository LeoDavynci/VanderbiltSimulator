// Pure baked contact shadow: a soft dark band on the ground just outside a building wall, fading to nothing. It stands in for
// ambient occlusion, which the lit materials do not compute.
import { CONFIG } from "../core/config";

const C = CONFIG.contactAo;
export interface AoStrip { positions: number[]; colors: number[]; indices: number[] }
type Pt = readonly [number, number];

/** Footprint with repeated vertices and a closing duplicate removed. */
function cleanRing(ring: readonly Pt[]): Pt[] {
  const out = ring.filter((p, i) => { const q = ring[(i + 1) % ring.length]!; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-3; });
  return out;
}

/** One ring of the strip: inner vertices on the wall line (alpha), outer vertices pushed out along the mitered normal (alpha 0). */
export function contactAoStrip(footprint: readonly Pt[], heightAt: (x: number, z: number) => number, width: number = C.width, alpha: number = C.alpha, lift: number = C.lift): AoStrip {
  const out: AoStrip = { positions: [], colors: [], indices: [] };
  const ring = cleanRing(footprint), n = ring.length;
  if (n < 3) return out;
  let area = 0;
  for (let i = 0; i < n; i++) { const a = ring[i]!, b = ring[(i + 1) % n]!; area += a[0] * b[1] - b[0] * a[1]; }
  const side = area > 0 ? 1 : -1; // outward is to the right of a counter-clockwise ring in x, z
  for (let i = 0; i < n; i++) {
    const p = ring[i]!, a = ring[(i + n - 1) % n]!, b = ring[(i + 1) % n]!;
    const unit = (u: Pt, v: Pt): [number, number] => { const dx = v[0] - u[0], dz = v[1] - u[1], l = Math.hypot(dx, dz); return [side * dz / l, -side * dx / l]; };
    const n0 = unit(a, p), n1 = unit(p, b);
    let mx = n0[0] + n1[0], mz = n0[1] + n1[1];
    const ml = Math.hypot(mx, mz) || 1;
    mx /= ml; mz /= ml;
    const miter = Math.min(2, 1 / Math.max(0.5, mx * n0[0] + mz * n0[1])); // clamped so sharp corners do not spike
    const ox = p[0] + mx * width * miter, oz = p[1] + mz * width * miter;
    out.positions.push(p[0], heightAt(p[0], p[1]) + lift, p[1], ox, heightAt(ox, oz) + lift, oz);
    out.colors.push(0, 0, 0, alpha, 0, 0, 0, 0);
  }
  for (let i = 0; i < n; i++) {
    const a = 2 * i, b = 2 * ((i + 1) % n);
    out.indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  return out;
}
