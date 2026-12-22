// Opt-in ramps that follow a curved centre line (Massing.pathRamps, first used at Buttrick Hall's north side door): one smooth
// sloped walk with solid sides down into the ground, a raised curb along each edge, and railings that follow the curve.
import type { PathRamp } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { tri, vert, type MeshData, type Pt, type V } from "./buildingGeometry";
import { addWorldBeam } from "./interiorParts";
import { addBox } from "./buildingParts";
import { bufferPolyline } from "./pathsGeometry";

const K = CONFIG.massing.pathRamp;

/** Centre line in world x, z with the walking height above the base at each point. */
export function pathRampLine(grid: number, ramp: PathRamp): { xz: Pt[]; y: number[] } {
  return { xz: ramp.points.map(([u, w]) => gridPoint(grid, u, w) as Pt), y: ramp.points.map((p) => p[2]) };
}

/** Walking height above the base at (x, z), or -Infinity off the ramp: the nearest centre segment within half the width. */
export function pathRampHeight(grid: number, ramp: PathRamp): (x: number, z: number) => number {
  const { xz, y } = pathRampLine(grid, ramp), half = ramp.width / 2;
  return (x, z) => {
    let best = Infinity, h = -Infinity;
    for (let i = 0; i + 1 < xz.length; i++) {
      const a = xz[i]!, b = xz[i + 1]!, dx = b[0] - a[0], dz = b[1] - a[1], len2 = dx * dx + dz * dz;
      const t = len2 > 0 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / len2)) : 0;
      const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
      if (d < best) { best = d; h = y[i]! + (y[i + 1]! - y[i]!) * t; }
    }
    return best <= half + 1e-6 ? h : -Infinity;
  };
}

export function addPathRamp(mesh: MeshData, grid: number, ramp: PathRamp, baseY: number, color: readonly number[], curbColor: readonly number[], iron: readonly number[]): void {
  const { xz, y } = pathRampLine(grid, ramp);
  const ribbon = bufferPolyline(xz.map((p) => [p[0], p[1]] as [number, number]), ramp.width);
  if (!ribbon || ribbon.left.length !== xz.length) return;
  const curb = ramp.flush ? 0 : K.curb;
  const up: V = [0, 1, 0], foot = baseY + Math.min(...y) - K.skirt;
  const top = (i: number): number => baseY + y[i]!;
  // Walking surface, one quad per centre segment.
  for (let i = 0; i + 1 < xz.length; i++) {
    const q = [ribbon.left[i]!, ribbon.right[i]!, ribbon.right[i + 1]!, ribbon.left[i + 1]!];
    const hs = [top(i), top(i), top(i + 1), top(i + 1)];
    const ids = q.map((p, k) => vert(mesh, [p[0], hs[k]!, p[1]], up, [0, 0], color));
    tri(mesh, ids[0]!, ids[1]!, ids[2]!, up);
    tri(mesh, ids[0]!, ids[2]!, ids[3]!, up);
  }
  // Each edge: the curb (a strip of the given width standing curb metres proud of the walk) with its outer face running down
  // into the ground, so the ramp's curved side shows where the ground falls away; then a railing on top.
  for (const edge of [ribbon.left, ribbon.right]) {
    const inner = edge.map((p, i): Pt => {
      const c = xz[i]!, dx = p[0] - c[0], dz = p[1] - c[1], l = Math.hypot(dx, dz) || 1;
      return [p[0] - dx / l * K.curbWidth, p[1] - dz / l * K.curbWidth];
    });
    for (let i = 0; i + 1 < edge.length; i++) {
      const a = edge[i]!, b = edge[i + 1]!, ia = inner[i]!, ib = inner[i + 1]!;
      const ya = top(i) + curb, yb = top(i + 1) + curb;
      const out: V = [a[0] - ia[0], 0, a[1] - ia[1]];
      const side = (p: Pt, q: Pt, n: V, y0a: number, y0b: number): void => {
        const ids = [vert(mesh, [p[0], y0a, p[1]], n, [0, 0], curbColor), vert(mesh, [q[0], y0b, q[1]], n, [0, 0], curbColor),
          vert(mesh, [q[0], yb, q[1]], n, [0, 0], curbColor), vert(mesh, [p[0], ya, p[1]], n, [0, 0], curbColor)];
        tri(mesh, ids[0]!, ids[1]!, ids[2]!, n);
        tri(mesh, ids[0]!, ids[2]!, ids[3]!, n);
      };
      side(a, b, out, foot, foot); // outer face, from below the ground to the curb top
      if (ramp.flush) continue;
      side(ia, ib, [-out[0], 0, -out[2]], top(i), top(i + 1)); // inner face over the walk
      const ids = [a, b, ib, ia].map((p, k) => vert(mesh, [p[0], k === 0 || k === 3 ? ya : yb, p[1]], up, [0, 0], curbColor));
      tri(mesh, ids[0]!, ids[1]!, ids[2]!, up);
      tri(mesh, ids[0]!, ids[2]!, ids[3]!, up);
    }
    if (!ramp.rails) continue;
    // Rail centre line over the curb, posts every postSpacing metres of run, a continuous sloping handrail.
    const line = edge.map((p, i): Pt => [(p[0] + inner[i]![0]) / 2, (p[1] + inner[i]![1]) / 2]);
    const lengths = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i]![0], p[1] - line[i]![1]));
    const total = lengths.reduce((s, l) => s + l, 0), posts = Math.max(1, Math.round(total / K.postSpacing));
    const at = (s: number): { x: number; z: number; y: number } => {
      let i = 0;
      while (i < lengths.length - 1 && s > lengths[i]!) s -= lengths[i++]!;
      const t = lengths[i]! > 0 ? Math.min(1, s / lengths[i]!) : 0, a = line[i]!, b = line[i + 1]!;
      return { x: a[0] + (b[0] - a[0]) * t, z: a[1] + (b[1] - a[1]) * t, y: top(i) + (top(i + 1) - top(i)) * t + curb };
    };
    for (let k = 0; k <= posts; k++) {
      const p = at(total * k / posts);
      addBox(mesh, p.x, p.y, p.z, K.post, K.railHeight, K.post, 0, iron);
    }
    for (let i = 0; i + 1 < line.length; i++) {
      const a = line[i]!, b = line[i + 1]!, len = lengths[i]!;
      if (len < 1e-4) continue;
      // Extend half a rail width past each joint so bends have no open seams.
      const dx = (b[0] - a[0]) * K.rail / (2 * len);
      const dz = (b[1] - a[1]) * K.rail / (2 * len);
      const h = curb + K.railHeight - K.rail / 2;
      addWorldBeam(mesh, [a[0] - dx, top(i) + h, a[1] - dz],
        [b[0] + dx, top(i + 1) + h, b[1] + dz], K.rail, K.rail, iron);
    }
  }
}
