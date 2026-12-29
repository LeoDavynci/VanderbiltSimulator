// Pure: where the road surface is, and which parts of a line lie on it.
import { CONFIG } from "../core/config";
import { cellKey, cellLists } from "./cellLists";
import type { Road } from "./roadMath";
import { widthAt, type Taper } from "./roadTaper";

type Pt = [number, number];
const CELL = 24;

/** onRoad(x, z, margin): inside any road at least minWidth wide, grown by margin meters (negative shrinks it). */
export function roadTest(roads: readonly (Road & { tapers?: readonly Taper[] })[], minWidth = 0): (x: number, z: number, margin?: number) => boolean {
  const wide = roads.filter((r) => r.width >= minWidth), count = wide.reduce((sum, r) => sum + Math.max(0, r.points.length - 1), 0);
  const segs = new Float64Array(count * 6), reaches = new Float64Array(count); // ax, az, bx, bz, half width at a, how much wider it is at b
  let n = 0;
  for (const r of wide) for (let i = 1; i < r.points.length; i++, n++) {
    const [ax, az] = r.points[i - 1]!, [bx, bz] = r.points[i]!, half = widthAt(r, ax, az) / 2;
    segs.set([ax, az, bx, bz, half, (widthAt(r, bx, bz) - widthAt(r, ax, az)) / 2], n * 6);
    reaches[n] = r.width / 2 + 2;
  }
  const { at, items } = cellLists(count, (i, put) => {
    const s = i * 6, ax = segs[s]!, az = segs[s + 1]!, bx = segs[s + 2]!, bz = segs[s + 3]!, r = reaches[i]!;
    for (let cx = Math.floor((Math.min(ax, bx) - r) / CELL); cx <= Math.floor((Math.max(ax, bx) + r) / CELL); cx++)
      for (let cz = Math.floor((Math.min(az, bz) - r) / CELL); cz <= Math.floor((Math.max(az, bz) + r) / CELL); cz++) put(cx, cz);
  });
  return (x, z, margin = 0) => { // everyone on foot asks this every frame, so it makes no garbage
    const start = at.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (start !== undefined) for (let i = start + 1, end = start + items[start]!; i <= end; i++) {
      const s = items[i]! * 6, ax = segs[s]!, az = segs[s + 1]!, dx = segs[s + 2]! - ax, dz = segs[s + 3]! - az;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))), ox = x - ax - dx * t, oz = z - az - dz * t, reach = segs[s + 4]! + segs[s + 5]! * t + margin;
      if (reach > 0 && ox * ox + oz * oz < reach * reach) return true;
    }
    return false;
  };
}

/** The pieces of a polyline that are not on the road, sampled every `step` meters. */
export function offRoad(points: readonly Pt[], on: (x: number, z: number) => boolean, step = 0.4): Pt[][] {
  const runs: Pt[][] = [];
  let run: Pt[] = [], last: Pt | null = null; // last: newest off-road sample not yet in the run
  const close = (): void => { if (last) run.push(last); if (run.length > 1) runs.push(run); run = []; last = null; };
  for (let i = 1; i < points.length; i++) {
    const [ax, az] = points[i - 1]!, [bx, bz] = points[i]!;
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) {
      const p: Pt = [ax + (bx - ax) * k / n, az + (bz - az) * k / n];
      if (on(p[0], p[1])) close();
      else if (!run.length || k === n) { run.push(p); last = null; } // keep run starts and original vertices only
      else last = p;
    }
  }
  close();
  return runs;
}

/** Height of the pavement drawn at (x, z), or -Infinity on bare ground. Pavement sits above the terrain and does not collide,
 * so anything on foot is drawn standing on this. Areas such as plazas are not covered. */
export function pavedTop(ways: readonly (Road & { kind: string; area?: boolean })[], heightAt: (x: number, z: number) => number, onOutline: (x: number, z: number) => boolean = () => false): (x: number, z: number) => number {
  const lines = (kind: string) => roadTest(ways.filter((w) => w.kind === kind && !w.area));
  const road = lines("road"), walk = lines("sidewalk"), H = CONFIG.paths.heights;
  return (x, z) => (road(x, z) ? heightAt(x, z) + H.road : walk(x, z) || onOutline(x, z) ? heightAt(x, z) + H.sidewalk : -Infinity);
}
