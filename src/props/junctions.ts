// Pure: road junctions and their traffic light timing. Derived from road geometry, since the map data has no signals.
import { CONFIG } from "../core/config";
import type { Road } from "./roadMath";

const J = CONFIG.junctions;
export interface Junction {
  x: number; z: number; radius: number; signal: boolean;
  axis: number; // heading of the widest road, which gets the first green
  arms: number[]; // headings a driver has when arriving
}
export type Light = "green" | "yellow" | "red";

/** Smallest angle between two lines (not directions). */
const lineAngle = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(2 * (a - b)), Math.cos(2 * (a - b)))) / 2;
const turn = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

export function findJunctions(roads: readonly Road[]): Junction[] {
  const segs = roads.filter((r) => r.width >= J.minWidth).flatMap((r, road) =>
    r.points.slice(1).map((b, i) => {
      const a = r.points[i]!;
      return { road, width: r.width, ax: a[0], az: a[1], bx: b[0], bz: b[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), len: Math.hypot(b[0] - a[0], b[1] - a[1]) };
    }));
  const hits: { x: number; z: number; a: (typeof segs)[number]; b: (typeof segs)[number] }[] = [];
  for (let i = 0; i < segs.length; i++) for (let j = i + 1; j < segs.length; j++) {
    const a = segs[i]!, b = segs[j]!;
    if (a.road === b.road) continue;
    const rx = a.bx - a.ax, rz = a.bz - a.az, sx = b.bx - b.ax, sz = b.bz - b.az, d = rx * sz - rz * sx;
    if (!d) continue;
    const t = ((b.ax - a.ax) * sz - (b.az - a.az) * sx) / d, u = ((b.ax - a.ax) * rz - (b.az - a.az) * rx) / d;
    const et = 0.5 / (a.len || 1), eu = 0.5 / (b.len || 1);
    if (t >= -et && t <= 1 + et && u >= -eu && u <= 1 + eu && lineAngle(a.yaw, b.yaw) >= J.minAngle) hits.push({ x: a.ax + rx * t, z: a.az + rz * t, a, b });
  }
  hits.sort((p, q) => Math.max(q.a.width, q.b.width) - Math.max(p.a.width, p.b.width));
  const groups: (typeof hits)[] = [];
  for (const h of hits) {
    const g = groups.find((list) => Math.hypot(list[0]!.x - h.x, list[0]!.z - h.z) < J.merge);
    if (g) g.push(h); else groups.push([h]);
  }
  return groups.map((g) => {
    const x = g.reduce((s, h) => s + h.x, 0) / g.length, z = g.reduce((s, h) => s + h.z, 0) / g.length;
    const used = [...new Set(g.flatMap((h) => [h.a, h.b]))].sort((a, b) => b.width - a.width);
    const arms: number[] = [];
    for (const s of used) for (const [px, pz, yaw] of [[s.ax, s.az, s.yaw + Math.PI], [s.bx, s.bz, s.yaw]] as const) {
      // An arm exists where the segment reaches out past the junction; the driver heads back toward the middle.
      const out = (px - x) * Math.sin(yaw) + (pz - z) * Math.cos(yaw);
      const arrive = yaw + Math.PI;
      if (out > J.armMin && !arms.some((a) => turn(a, arrive) < J.minAngle)) arms.push(arrive);
    }
    const wide = used[0]!.width;
    const crossing = used.find((s) => lineAngle(s.yaw, used[0]!.yaw) >= J.minAngle);
    return { x, z, radius: wide / 2 + J.setback, signal: (crossing?.width ?? 0) >= J.signalWidth, axis: used[0]!.yaw, arms };
  }).filter((j) => j.arms.length >= 3);
}

/** The light a driver heading `yaw` sees at time t. The two road directions take turns. */
export function lightFor(j: Junction, yaw: number, t: number): Light {
  const half = J.greenSec + J.yellowSec + J.clearSec;
  const phase = (t + (lineAngle(yaw, j.axis) < Math.PI / 4 ? 0 : half)) % (2 * half);
  return phase < J.greenSec ? "green" : phase < J.greenSec + J.yellowSec ? "yellow" : "red";
}

/** The junction whose stop line is just ahead of a car at (x, z) heading yaw, if any. */
export function stopLine(list: readonly Junction[], car: { x: number; z: number; yaw: number }, reach: number): Junction | null {
  for (const j of list) {
    const dx = j.x - car.x, dz = j.z - car.z, s = Math.sin(car.yaw), c = Math.cos(car.yaw);
    const gap = dx * s + dz * c - j.radius - J.nose;
    if (gap > -1 && gap < reach && Math.abs(dx * c - dz * s) < j.radius) return j;
  }
  return null;
}
