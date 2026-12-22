// Pure: masonry wall with angular pointed openings, stone trim and splayed reveals (shared/gabledWall.ts, opt-in Massing.gabledWalls).
import type { GabledOpening, GabledWall } from "../../shared/gabledWall";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { tri, vert, type Earcut, type MeshData, type V } from "./buildingGeometry";
import { face } from "./buildingMasonry";

const W = CONFIG.massing.gabledWall;
export type Outline = [number, number][]; // [along the wall, height above the base]
export interface WallFrame { at(a: number, y: number, d: number): V; out: V; along: V }

/** Wall coordinates: a runs along the wall toward +w (axis "w": +u), y up from the base, d out of the face. */
export function wallFrame(grid: number, p: { u: number; w: number; axis?: "u" | "w"; flip?: boolean }, baseY: number): WallFrame {
  const [x, z] = gridPoint(grid, p.u, p.w), sign = p.flip ? -1 : 1;
  const [nx, nz] = p.axis === "w" ? gridPoint(grid, 0, sign) : gridPoint(grid, sign, 0);
  const [tx, tz] = p.axis === "w" ? gridPoint(grid, 1, 0) : gridPoint(grid, 0, 1);
  return { at: (a, y, d) => [x + tx * a + nx * d, baseY + y, z + tz * a + nz * d], out: [nx, 0, nz], along: [tx, 0, tz] };
}

/** Sill corner, shoulder, tip, shoulder, sill corner. */
export const pentagon = (at: number, width: number, y: number, shoulder: number, apex: number): Outline =>
  [[at - width / 2, y], [at - width / 2, shoulder], [at, apex], [at + width / 2, shoulder], [at + width / 2, y]];

/** Outer edge of a trim of even width f round an opening: the head lines move out square to themselves, the legs stay on the sill. */
export function trimOutline(o: GabledOpening, f = o.frame): Outline {
  const half = o.width / 2, grade = (o.apex - o.shoulder) / half, apex = o.apex + f * Math.hypot(1, grade);
  return pentagon(o.at, o.width + 2 * f, o.y, apex - (half + f) * grade, apex);
}

export function wallOutline(g: GabledWall): Outline {
  const h = g.width / 2;
  return [[-h, g.y0], [-h, g.eave], ...(g.ridge === undefined ? [] : [[0, g.ridge]] as Outline), [h, g.eave], [h, g.y0]];
}

export function addGabledWall(stone: MeshData, skin: { data: MeshData; textureMeters?: { width: number; height: number } }, grid: number, g: GabledWall, baseY: number, earcut: Earcut): void {
  const f = wallFrame(grid, g, baseY), tone = W.stone, back: V = [-f.out[0], 0, -f.out[2]];
  const { width: tw, height: th } = skin.textureMeters ?? { width: CONFIG.facade.bayWidth, height: CONFIG.facade.floorHeight };
  // Texture coordinates in meters along the wall line, the same way the plain walls lay their courses.
  const brick = (points: readonly V[], n: V): number[] => points.map((p) => vert(skin.data, p, n, [(p[0] * -n[2] + p[2] * n[0]) / tw, p[1] / th]));
  const ring = wallOutline(g);
  for (const [d, n] of [[0, f.out], ...(g.open ? [[-g.thick, back]] : [])] as [number, V][]) {
    const flat: number[] = ring.flat(), holes: number[] = [], points = ring.map(([a, y]) => f.at(a, y, d));
    for (const o of g.openings) {
      holes.push(flat.length / 2);
      const hole = pentagon(o.at, o.width, o.y, o.shoulder, o.apex);
      flat.push(...hole.flat());
      points.push(...hole.map(([a, y]) => f.at(a, y, d)));
    }
    const ids = brick(points, n), faces = earcut(flat, holes);
    for (let i = 0; i < faces.length; i += 3) tri(skin.data, ids[faces[i]!]!, ids[faces[i + 1]!]!, ids[faces[i + 2]!]!, n);
  }
  // Brick returns at both ends.
  for (const side of [-1, 1]) {
    const a = side * g.width / 2, n: V = [f.along[0] * side, 0, f.along[2] * side];
    const ids = brick([f.at(a, g.y0, 0), f.at(a, g.y0, -g.thick), f.at(a, g.eave, -g.thick), f.at(a, g.eave, 0)], n);
    tri(skin.data, ids[0]!, ids[1]!, ids[2]!, n);
    tri(skin.data, ids[0]!, ids[2]!, ids[3]!, n);
  }
  for (const o of g.openings) addOpeningStone(stone, f, g, o, tone);
  if (g.coping) addCoping(stone, f, g, ring.slice(1, -1), g.coping, tone);
}

// A strip between two outlines of the same number of points, each piece lit by its own slope. toward picks the side it faces.
function strip(m: MeshData, f: WallFrame, from: Outline, d0: number, to: Outline, d1: number, tone: readonly number[], toward: (i: number) => [number, number, number]): void {
  for (let i = 1; i < from.length; i++) {
    const q = [f.at(...from[i - 1]!, d0), f.at(...from[i]!, d0), f.at(...to[i]!, d1), f.at(...to[i - 1]!, d1)] as const;
    const a: V = [q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]], c: V = [q[3][0] - q[1][0], q[3][1] - q[1][1], q[3][2] - q[1][2]];
    let n: V = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]];
    const l = Math.hypot(...n);
    if (l < 1e-9) continue;
    const [ta, ty, td] = toward(i), want: V = [f.along[0] * ta + f.out[0] * td, ty, f.along[2] * ta + f.out[2] * td];
    const s = (n[0] * want[0] + n[1] * want[1] + n[2] * want[2] < 0 ? -1 : 1) / l;
    n = [n[0] * s, n[1] * s, n[2] * s];
    face(m, q, n, tone);
  }
}

function addOpeningStone(m: MeshData, f: WallFrame, g: GabledWall, o: GabledOpening, tone: readonly number[]): void {
  const inner = pentagon(o.at, o.width, o.y, o.shoulder, o.apex), outer = trimOutline(o);
  const rear = o.back ? pentagon(o.at, o.back.width, o.y, o.back.shoulder, o.back.apex) : inner;
  const inward = (i: number): [number, number, number] => [i < 3 ? 1 : -1, i === 2 || i === 3 ? -1 : 0, 0];
  const outward = (i: number): [number, number, number] => { const [a, y] = inward(i); return [-a, -y, 0]; };
  strip(m, f, inner, o.proud, outer, o.proud, tone, () => [0, 0, 1]);
  strip(m, f, outer, 0, outer, o.proud, tone, outward);
  strip(m, f, inner, o.proud, rear, -g.thick, tone, inward);
  // Threshold: one flat stone from the front of the trim to the back.
  face(m, [f.at(outer[0]![0], o.y, o.proud), f.at(outer[4]![0], o.y, o.proud), f.at(outer[4]![0], o.y, 0), f.at(outer[0]![0], o.y, 0)], [0, -1, 0], tone);
  face(m, [f.at(inner[0]![0], o.y, o.proud), f.at(inner[4]![0], o.y, o.proud), f.at(rear[4]![0], o.y, -g.thick), f.at(rear[0]![0], o.y, -g.thick)], [0, 1, 0], tone);
}

// Coping along the wall top, a little wider than the wall and run past its ends.
function addCoping(m: MeshData, f: WallFrame, g: GabledWall, crest: Outline, thick: number, tone: readonly number[]): void {
  const over = W.copingOver, low = [...crest], h = g.width / 2;
  const grade = g.ridge === undefined ? 0 : (g.ridge - g.eave) / h, rise = thick * Math.hypot(1, grade);
  low[0] = [-h - over, g.eave - over * grade];
  low[low.length - 1] = [h + over, g.eave - over * grade];
  const high = low.map(([a, y]): [number, number] => [a, y + rise]);
  const front = over, rear = -g.thick - over;
  strip(m, f, low, front, high, front, tone, () => [0, 0, 1]);
  strip(m, f, low, rear, high, rear, tone, () => [0, 0, -1]);
  strip(m, f, high, front, high, rear, tone, () => [0, 1, 0]);
  strip(m, f, low, front, low, rear, tone, () => [0, -1, 0]);
  for (const [i, side] of [[0, -1], [low.length - 1, 1]] as const) {
    face(m, [f.at(...low[i]!, front), f.at(...low[i]!, rear), f.at(...high[i]!, rear), f.at(...high[i]!, front)], [f.along[0] * side, 0, f.along[2] * side], tone);
  }
}
