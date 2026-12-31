// Paved street corners: where two streets of a junction meet, the grass left between the sidewalks and the curb becomes sidewalk, as it is in town.
// Pure. tools/build/corners.ts writes the result into paths.json.
import ClipperLib from "clipper-lib";
import { CONFIG } from "../core/config";
import { bufferPolyline, type Pt } from "../world/pathsGeometry";
import { nearestOnPolyline } from "../world/pathsStyle";
import { widthOf, type Taper } from "./roadTaper";

const { Clipper, ClipType, PolyType, PolyFillType, PolyTree, JS } = ClipperLib, SCALE = 1000;
type Paths = ClipperLib.Paths;
/** landings: middles of the crosswalks that belong to it. */
export interface CornerJunction { x: number; z: number; arms: readonly { yaw: number; half: number }[]; landings?: readonly Pt[] }
export interface CornerWay { kind: string; width: number; points: Pt[]; holes?: Pt[][]; tapers?: readonly Taper[]; area?: boolean }

const ring = (points: readonly Pt[], hole = false): ClipperLib.Path => { const p = points.map(([x, z]) => ({ X: Math.round(x * SCALE), Y: Math.round(z * SCALE) })); return Clipper.Orientation(p) === hole ? p.reverse() : p; };
function run(op: ClipperLib.ClipType, a: Paths, b: Paths = []): Paths {
  const c = new Clipper(), out: Paths = []; c.AddPaths(a, PolyType.ptSubject, true); c.AddPaths(b, PolyType.ptClip, true); c.Execute(op, out, PolyFillType.pftNonZero, PolyFillType.pftNonZero); return out;
}
function grow(paths: Paths, by: number): Paths {
  const tool = new ClipperLib.ClipperOffset(2, 0.03 * SCALE), out: Paths = []; tool.AddPaths(paths, ClipperLib.JoinType.jtRound, ClipperLib.EndType.etClosedPolygon); tool.Execute(out, by * SCALE); return out;
}
const shape = (w: CornerWay): Paths => { if (w.area) return [ring(w.points), ...(w.holes ?? []).map((h) => ring(h, true))]; const r = bufferPolyline(w.points, widthOf(w), CONFIG.paths.maxMitre); return r ? [ring([...r.left, ...r.right.reverse()])] : []; };

/** The ground beside two arms at once, for every two that do not run on into each other, and round both ends of each crosswalk. */
function zone(j: CornerJunction, near: readonly CornerWay[]): Paths {
  const C = CONFIG.pathStyle.corners, bands = j.arms.map(({ yaw, half }) => bufferPolyline([[j.x, j.z], [j.x + Math.sin(yaw) * C.armM, j.z + Math.cos(yaw) * C.armM]], (half + C.zoneM) * 2, CONFIG.paths.maxMitre)), out: Paths = [];
  j.arms.forEach((a, i) => j.arms.slice(i + 1).forEach((b, n) => {
    const turn = Math.abs(Math.atan2(Math.sin(a.yaw - b.yaw), Math.cos(a.yaw - b.yaw))), p = bands[i], q = bands[i + 1 + n];
    if (turn < C.minTurn || turn > C.maxTurn || !p || !q) return;
    out.push(...run(ClipType.ctIntersection, [ring([...p.left, ...[...p.right].reverse()])], [ring([...q.left, ...[...q.right].reverse()])]));
  }));
  for (const [x, z] of j.landings ?? []) {
    const half = Math.max(0, ...near.filter((w) => w.kind === "road" && !w.area).filter((w) => nearestOnPolyline([x, z], w.points).dist < w.width / 4).map((w) => w.width / 2)); if (!half) continue;
    out.push(ring(Array.from({ length: 24 }, (_, i): Pt => [x + Math.cos((i / 12) * Math.PI) * (half + C.landM), z + Math.sin((i / 12) * Math.PI) * (half + C.landM)])));
  }
  return out.length ? run(ClipType.ctUnion, out) : [];
}

/** What to pave at one junction. near: the ways round it. blocked: outlines that are no ground, as buildings. */
export function cornerPads(j: CornerJunction, near: readonly CornerWay[], blocked: readonly Pt[][]): { points: Pt[]; holes: Pt[][] }[] {
  const C = CONFIG.pathStyle.corners, where = zone(j, near); if (!where.length) return [];
  const roads = run(ClipType.ctUnion, near.filter((w) => w.kind === "road").flatMap(shape)), walks = run(ClipType.ctUnion, near.filter((w) => w.kind === "sidewalk" || w.kind === "walk").flatMap(shape)); if (!walks.length) return [];
  const other = near.filter((w) => w.area && w.kind !== "road" && w.kind !== "lawn" && w.kind !== "sidewalk" && w.kind !== "walk").flatMap(shape);
  const closed = grow(grow(run(ClipType.ctUnion, roads, walks), C.gapM / 2), -C.gapM / 2), left = run(ClipType.ctDifference, run(ClipType.ctIntersection, closed, where), [...roads, ...walks, ...other, ...blocked.map((b) => ring(b))]);
  const firm = run(ClipType.ctIntersection, grow(grow(left, -C.sliverM), C.sliverM + C.lapM), run(ClipType.ctUnion, left, walks)); // no slivers, and a little under the walk so no grass shows in the seam
  const tree = new PolyTree(), c = new Clipper(); c.AddPaths(firm, PolyType.ptSubject, true); c.Execute(ClipType.ctUnion, tree, PolyFillType.pftNonZero, PolyFillType.pftNonZero);
  const pts = (p: ClipperLib.Path): Pt[] => p.map(({ X, Y }) => [Math.round(X / 10) / 100, Math.round(Y / 10) / 100]);
  return JS.PolyTreeToExPolygons(tree).filter((p) => Math.abs(Clipper.Area(p.outer)) / SCALE ** 2 > C.leastM2).map((p) => ({ points: pts(p.outer), holes: p.holes.map(pts) }));
}
