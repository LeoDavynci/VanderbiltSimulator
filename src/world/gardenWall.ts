// Pure: low masonry walls that follow a line on falling ground (Garland rock garden): coursed ashlar or brick faces under a jointed cap.
// The plain body and cap go into the solid mesh the player collides with, the single stones into a draw-only
// mesh shown up close; from afar plain faces in their average colour stand in for them.
import type { GardenWall } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import type { HeightAt } from "./buildingBase";
import { terrainSurfaceAt } from "./buildingFacadeGrade";
import { addWallFace, tri, vert, type Levels, type MeshData, type Pt, type V, type WallFinish } from "./buildingGeometry";
import { blendJoints, hash2 } from "./gardenPaving";

const G = CONFIG.massing.garden;
type Color = readonly number[];

/** The line moved sideways by d with mitred corners. Positive d is toward +w for a line running +u. */
export function offsetLine(line: readonly Pt[], d: number): Pt[] {
  const normal = (a: Pt, b: Pt): Pt => {
    const du = b[0] - a[0], dw = b[1] - a[1], l = Math.hypot(du, dw);
    return [-dw / l, du / l];
  };
  return line.map((p, i): Pt => {
    const before = i > 0 ? normal(line[i - 1]!, p) : undefined, after = i + 1 < line.length ? normal(p, line[i + 1]!) : undefined;
    const a = before ?? after!, b = after ?? before!;
    const k = d / Math.max(0.25, 1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k];
  });
}

export interface Stone { from: number; to: number; high: number; low: number; tint: number }

/** Stones of one wall face, along its length and down from the cap. Tall stones break up pairs of courses. */
export function wallStones(length: number, depth: number, k: { courses: readonly (readonly number[])[]; stone: readonly number[]; tall: number; joint: number; variation: readonly number[] }, seed: number): Stone[] {
  const out: Stone[] = [], g = k.joint / 2, [min, max] = [k.stone[0]!, k.stone[1]!];
  const put = (from: number, to: number, high: number, low: number, n: number) => {
    const lo = Math.max(0, from), hi = Math.min(length, to);
    if (hi - lo > 3 * g && low - high > 3 * g) out.push({ from: lo + g, to: hi - g, high: high + g, low: low - g, tint: k.variation[Math.floor(hash2(n, seed * 31 + out.length) * k.variation.length)]! });
  };
  let y = 0;
  for (let pair = 0; y < depth; pair++) {
    const [a, b] = k.courses[pair % k.courses.length] as readonly [number, number], r = (i: number, j: number) => hash2(pair * 997 + i * 7 + seed, j);
    if (!k.tall) { // plain running bond (brick)
      for (const [row, top, h] of [[0, y, a], [1, y + a, b]] as const) for (let i = 0; i * min - row * min / 2 < length; i++) put((i - row / 2) * min, (i + 1 - row / 2) * min, top, top + h, i);
    } else for (let s = -r(0, 9) * min, i = 1; s < length; i++) {
      const size = min + (max - min) * r(i, 1);
      if (k.tall === 1 || r(i, 2) < 1 / k.tall) { put(s, s + size, y, y + a + b, i); s += size; continue; }
      const unit = size * 1.9, upper = s + unit * (0.3 + 0.35 * r(i, 3)), lower = s + unit * (0.35 + 0.35 * r(i, 4));
      put(s, upper, y, y + a, i); put(upper, s + unit, y, y + a, i);
      put(s, lower, y + a, y + a + b, i); put(lower, s + unit, y + a, y + a + b, i);
      s += unit;
    }
    y += a + b;
  }
  return out;
}

export function addGardenWall(solid: MeshData, { near: detail, far }: Levels, grid: number, wall: GardenWall, baseY: number, groundAt: HeightAt, finish?: WallFinish): void {
  const k = G.walls[wall.kind], cap = k.cap, { side, width } = wall;
  const line = wall.points.map(([u, w]): Pt => [u, w]);
  const ground = ([u, w]: Pt): number => terrainSurfaceAt(groundAt, ...gridPoint(grid, u, w));
  const tops = wall.points.map(([u, w, h]) => h + (wall.level ? baseY : ground([u, w])));
  const at = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]));
  const length = at.at(-1)!;
  const mix = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const world = ([u, w]: Pt, y: number): V => { const [x, z] = gridPoint(grid, u, w); return [x, y, z]; };
  const quad = (mesh: MeshData, p: readonly V[], n: V, color: Color): void => {
    const ids = p.map((v) => vert(mesh, v, n, [0, 0], [color[0]!, color[1]!, color[2]!, 1]));
    tri(mesh, ids[0]!, ids[1]!, ids[2]!, n);
    tri(mesh, ids[0]!, ids[2]!, ids[3]!, n);
  };
  const shade = (c: Color, t: number): Color => c.map((v) => v * t);
  const body = (points: V[], normal: V): void => {
    if (finish) addWallFace(finish, points, normal);
    else quad(solid, points, normal, k.body);
  };
  // Walk the part of the wall between two stations, one straight piece at a time.
  const pieces = (from: number, to: number, draw: (i: number, t0: number, t1: number) => void): void => {
    for (let i = 1; i < line.length; i++) {
      const a = Math.max(from, at[i - 1]!), b = Math.min(to, at[i]!), l = at[i]! - at[i - 1]!;
      if (b - a > 1e-4) draw(i, (a - at[i - 1]!) / l, (b - at[i - 1]!) / l);
    }
  };
  const topAt = (i: number, t: number) => tops[i - 1]! + (tops[i]! - tops[i - 1]!) * t;
  // out: +1 for the back face (away from the line), -1 for the face on the line.
  const normalOf = (i: number, out: number): V => {
    const du = line[i]![0] - line[i - 1]![0], dw = line[i]![1] - line[i - 1]![1], l = Math.hypot(du, dw);
    const [x, z] = gridPoint(grid, -dw / l * side * out, du / l * side * out);
    return [x, 0, z];
  };
  const faces = [{ out: -1, d: 0 }, { out: 1, d: width }] as const;
  const rows = faces.map(({ d }) => offsetLine(line, side * d));
  const lips = faces.map(({ out, d }) => offsetLine(line, side * (d + out * cap.over)));
  const mean = (v: readonly number[]): number => v.reduce((a, x) => a + x, 0) / v.length;
  const plain = blendJoints(k, k.body, k.joint / mean(k.stone) + k.joint / mean(k.courses.flat().filter((h) => h > 0)));
  const plainCap = blendJoints(cap, cap.body, cap.joint / cap.length);
  const stoneLines = faces.map(({ out, d }) => offsetLine(line, side * (d + out * k.proud)));
  let depth = 0;
  for (let s = 0; s < length; s += 1) pieces(s, Math.min(length, s + 1), (i, t0, t1) => {
    const y0 = topAt(i, t0), y1 = topAt(i, t1);
    faces.forEach(({ out }, f) => {
      const p = mix(rows[f]![i - 1]!, rows[f]![i]!, t0), q = mix(rows[f]![i - 1]!, rows[f]![i]!, t1);
      const g0 = ground(p), g1 = ground(q);
      depth = Math.max(depth, y0 - g0, y1 - g1);
      body([world(p, g0 - G.wallFoot), world(q, g1 - G.wallFoot), world(q, y1 - cap.h), world(p, y0 - cap.h)], normalOf(i, out));
      if (finish || (f && k.oneSided)) return;
      const [a, b] = [mix(stoneLines[f]![i - 1]!, stoneLines[f]![i]!, t0), mix(stoneLines[f]![i - 1]!, stoneLines[f]![i]!, t1)];
      quad(far, [world(a, g0 - G.wallFoot), world(b, g1 - G.wallFoot), world(b, y1 - cap.h), world(a, y0 - cap.h)], normalOf(i, out), plain);
    });
  });
  for (let i = 1; i < line.length; i++) {
    const y0 = tops[i - 1]!, y1 = tops[i]!;
    quad(solid, [world(lips[0]![i - 1]!, y0), world(lips[0]![i]!, y1), world(lips[1]![i]!, y1), world(lips[1]![i - 1]!, y0)], [0, 1, 0], cap.body);
    faces.forEach(({ out }, f) => {
      const [p, q] = [lips[f]![i - 1]!, lips[f]![i]!];
      quad(solid, [world(p, y0 - cap.h), world(q, y1 - cap.h), world(q, y1), world(p, y0)], normalOf(i, out), cap.body);
      quad(solid, [world(p, y0 - cap.h), world(q, y1 - cap.h), world(rows[f]![i]!, y1 - cap.h), world(rows[f]![i - 1]!, y0 - cap.h)], [0, -1, 0], cap.body);
    });
  }
  for (const [end, inner] of [[0, 1], [line.length - 1, line.length - 2]] as const) {
    const du = line[end]![0] - line[inner]![0], dw = line[end]![1] - line[inner]![1], l = Math.hypot(du, dw), [x, z] = gridPoint(grid, du / l, dw / l), n: V = [x, 0, z];
    const past = ([u, w]: Pt, d: number): Pt => [u + du / l * d, w + dw / l * d], top = tops[end]!;
    const [a, b] = [rows[0]![end]!, rows[1]![end]!], low = Math.min(ground(a), ground(b)) - G.wallFoot;
    body([world(a, low), world(b, low), world(b, top - cap.h), world(a, top - cap.h)], n);
    if (!finish) {
      const [pa, pb] = [past(a, k.proud), past(b, k.proud)];
      quad(far, [world(pa, low), world(pb, low), world(pb, top - cap.h), world(pa, top - cap.h)], n, plain);
      const across = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (const s of wallStones(across, top - low, k, 77 + end)) {
        const p = past(mix(a, b, s.from / across), k.proud), q = past(mix(a, b, s.to / across), k.proud);
        quad(detail, [world(p, top - cap.h - s.low), world(q, top - cap.h - s.low), world(q, top - cap.h - s.high), world(p, top - cap.h - s.high)], n, shade(k.color, s.tint));
      }
    }
    const [c, d] = [lips[0]![end]!, lips[1]![end]!], [e, f] = [past(c, cap.over), past(d, cap.over)];
    quad(solid, [world(e, top - cap.h), world(f, top - cap.h), world(f, top), world(e, top)], n, cap.color);
    quad(solid, [world(c, top), world(d, top), world(f, top), world(e, top)], [0, 1, 0], cap.color);
  }
  faces.forEach(({ out }, f) => {
    if (finish || (f && k.oneSided)) return;
    for (const s of wallStones(length, depth - cap.h + 0.05, k, f * 53 + Math.round(length * 10))) pieces(s.from, s.to, (i, t0, t1) => {
      const a = stoneLines[f]![i - 1]!, b = stoneLines[f]![i]!, p = mix(a, b, t0), q = mix(a, b, t1);
      const y0 = topAt(i, t0) - cap.h, y1 = topAt(i, t1) - cap.h;
      if (Math.max(y0 - s.high - ground(p), y1 - s.high - ground(q)) < 0) return; // under the soil
      quad(detail, [world(p, y0 - s.low), world(q, y1 - s.low), world(q, y1 - s.high), world(p, y0 - s.high)], normalOf(i, out), shade(k.color, s.tint));
    });
  });
  const units = Math.max(1, Math.round(length / cap.length)), step = length / units, proud = 0.008;
  const capLines = faces.map(({ out, d }) => offsetLine(line, side * (d + out * (cap.over + proud))));
  for (let i = 1; i < line.length; i++) {
    const y0 = tops[i - 1]! + proud, y1 = tops[i]! + proud, [front, back] = capLines as [Pt[], Pt[]];
    quad(far, [world(front[i - 1]!, y0), world(front[i]!, y1), world(back[i]!, y1), world(back[i - 1]!, y0)], [0, 1, 0], plainCap);
    for (const [row, out] of [[front, -1], [back, 1]] as const) if (out < 0 || !k.oneSided) {
      quad(far, [world(row[i - 1]!, y0 - cap.h), world(row[i]!, y1 - cap.h), world(row[i]!, y1), world(row[i - 1]!, y0)], normalOf(i, out), plainCap);
    }
  }
  for (let c = 0; c < units; c++) pieces(c * step + cap.joint / 2, (c + 1) * step - cap.joint / 2, (i, t0, t1) => {
    const color = shade(cap.color, cap.variation[Math.floor(hash2(c, units) * cap.variation.length)]!);
    const y0 = topAt(i, t0) + proud, y1 = topAt(i, t1) + proud;
    const [p, q, r, s] = [mix(capLines[0]![i - 1]!, capLines[0]![i]!, t0), mix(capLines[0]![i - 1]!, capLines[0]![i]!, t1), mix(capLines[1]![i - 1]!, capLines[1]![i]!, t1), mix(capLines[1]![i - 1]!, capLines[1]![i]!, t0)];
    quad(detail, [world(p, y0), world(q, y1), world(r, y1), world(s, y0)], [0, 1, 0], color);
    for (const [a, b, out] of [[p, q, -1], [s, r, 1]] as const) if (out < 0 || !k.oneSided) quad(detail, [world(a, y0 - cap.h), world(b, y1 - cap.h), world(b, y1), world(a, y0)], normalOf(i, out), color);
  });
}
