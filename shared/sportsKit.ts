import type { FeatureWindow, FittedSign, GroundPaint, Slab, SlabTone, Volume } from "./buildingSpecs";
import { gridPoint, toGrid } from "./grid";
import { VEE_OUTLINE } from "./veeMark";

// Parts shared by the sports village (Hawkins Field, tennis, soccer, practice fields, bookstore block). Sites are authored in frames
// read off the aerials: an origin in world meters and a bearing, with a running along the bearing and b 90 degrees clockwise of it.

export type Pt = [number, number];
const DEG = 180 / Math.PI;
const cm = (n: number): number => Math.round(n * 100) / 100;

/** Local frame of a part: world origin (x, z) and bearing in degrees. at() gives massing grid coordinates. */
export interface Frame { grid: number; turn: number; at(a: number, b: number): Pt }

export function frame(grid: number, x: number, z: number, bearing: number): Frame {
  return {
    grid, turn: cm(bearing - grid),
    at(a, b) {
      const [dx, dz] = gridPoint(bearing, a, b), [u, w] = toGrid(grid, x + dx, z + dz);
      return [cm(u), cm(w)];
    },
  };
}

/** World points to grid points. */
export const onGrid = (grid: number, points: readonly (readonly [number, number])[]): Pt[] =>
  points.map(([x, z]) => { const [u, w] = toGrid(grid, x, z); return [cm(u), cm(w)]; });

/** Box in a frame, from height y0 to y1 above the building base. */
export function box(f: Frame, a: Pt, b: Pt, y0: number, y1: number, tone: SlabTone, extra: Partial<Slab> = {}): Slab {
  const [u, w] = f.at((a[0] + a[1]) / 2, (b[0] + b[1]) / 2), ha = Math.abs(a[1] - a[0]) / 2, hb = Math.abs(b[1] - b[0]) / 2;
  return { u: [cm(u - ha), cm(u + ha)], w: [cm(w - hb), cm(w + hb)], turn: f.turn, y0: cm(y0), h: cm(y1 - y0), tone, ...extra };
}

/** Flat roofed block on a rectangle of a frame. */
export function block(f: Frame, a: Pt, b: Pt, y0: number, eave: number, extra: Partial<Volume> = {}): Volume {
  const outline = [f.at(a[0], b[0]), f.at(a[1], b[0]), f.at(a[1], b[1]), f.at(a[0], b[1])];
  return prism(outline, y0, eave, extra);
}

/** Flat roofed block on any outline (grid points). */
export function prism(outline: Pt[], y0: number, eave: number, extra: Partial<Volume> = {}): Volume {
  const us = outline.map(([u]) => u), ws = outline.map(([, w]) => w);
  return { u: [Math.min(...us), Math.max(...us)], w: [Math.min(...ws), Math.max(...ws)], outline, y0, eave, roof: "flat", ...extra };
}

type Face = "+a" | "-a" | "+b" | "-b";
const facing = (face: Face) => ({ axis: face[1] === "a" ? "u" as const : "w" as const, flip: face[0] === "-" });

/** Window on a wall of a frame. */
export function pane(f: Frame, a: number, b: number, face: Face, y: number, width: number, height: number, extra: Partial<FeatureWindow> = {}): FeatureWindow {
  const [u, w] = f.at(a, b);
  return { u, w, turn: f.turn, ...facing(face), y, width, height, ...extra };
}

/** Lettering on a wall of a frame; y0 is the bottom edge. */
export function letters(f: Frame, a: number, b: number, face: Face, y0: number, width: number, height: number, text: string, extra: Partial<FittedSign> = {}): FittedSign {
  const [u, w] = f.at(a, b);
  return { u, w, turn: f.turn, ...facing(face), y0, width, height, text, bg: "transparent", fg: "#f4f1e6", ...extra };
}

/** The line offset to its right by d, corners mitred. */
export function offsetLine(line: readonly Pt[], d: number): Pt[] {
  const normals = line.slice(1).map(([x, z], i): Pt => {
    const [px, pz] = line[i]!, l = Math.hypot(x - px, z - pz) || 1;
    return [(z - pz) / l, -(x - px) / l]; // right of the way walked, x east and z north
  });
  return line.map(([x, z], i) => {
    const m = normals[Math.max(0, i - 1)]!, n = normals[Math.min(normals.length - 1, i)]!;
    const k = d / Math.max(0.5, 1 + m[0] * n[0] + m[1] * n[1]);
    return [x + (m[0] + n[0]) * k, z + (m[1] + n[1]) * k];
  });
}

/** One frame per straight run of a world line, a = 0 at its middle, with its length; +b is the right hand side. */
export const runs = (grid: number, line: readonly Pt[]): { f: Frame; length: number }[] => line.slice(1).map(([x, z], i) => {
  const [px, pz] = line[i]!;
  return { f: frame(grid, (x + px) / 2, (z + pz) / 2, Math.atan2(x - px, z - pz) * DEG), length: Math.hypot(x - px, z - pz) };
});

/** Wall along a world line, centred on it. */
export const wallAlong = (grid: number, line: readonly Pt[], width: number, y0: number, y1: number, tone: SlabTone, lap = 0.1): Slab[] =>
  runs(grid, line).map(({ f, length }) => box(f, [-length / 2 - lap, length / 2 + lap], [-width / 2, width / 2], y0, y1, tone));

export interface StandSpec {
  rows: number; tread: number; rise: number;
  front: number; // height of the first row
  step: SlabTone; seat: SlabTone; seatHeight: number; seatDepth: number;
  aisle: number; section: number; // aisle width and the longest block of seats between two aisles
  foot?: number; // where the solid risers start
}

/** Stepped seating behind a world line (rows climb to its right): solid risers, seats people can sit on, and half steps in the aisles. */
export function stand(grid: number, line: readonly Pt[], s: StandSpec): Slab[] {
  const out: Slab[] = [];
  for (let r = 0; r < s.rows; r++) {
    const top = s.front + r * s.rise, mid = runs(grid, offsetLine(line, (r + 0.5) * s.tread));
    const inner = runs(grid, line);
    mid.forEach(({ f, length }, k) => {
      const lap = line.length > 2 ? s.tread * 0.25 : 0;
      out.push(box(f, [-length / 2 - lap, length / 2 + lap], [-s.tread / 2, s.tread / 2], s.foot ?? 0, top, s.step));
      // A straight stand gets a full aisle at each end, wide enough to walk; round a bowl the end aisles are halves shared with the next run.
      const ends = line.length === 2 ? s.aisle / 2 : 0, blocks = Math.max(1, Math.ceil(inner[k]!.length / s.section)), pitch = (length - 2 * ends) / blocks;
      const back = s.tread / 2;
      for (let i = 0; i < blocks; i++) {
        const a0 = -length / 2 + ends + i * pitch + s.aisle / 2, a1 = a0 + pitch - s.aisle;
        if (a1 - a0 > 0.5) out.push(box(f, [a0, a1], [back - s.seatDepth, back], top, top + s.seatHeight, s.seat, { sit: { face: "-w", height: s.seatHeight } }));
        if (r < s.rows - 1) for (const a of i === 0 ? [a0 - s.aisle / 2, a1 + s.aisle / 2] : [a1 + s.aisle / 2]) {
          const lo = Math.max(-length / 2, a - s.aisle / 2), hi = Math.min(length / 2, a + s.aisle / 2);
          out.push(box(f, [lo, hi], [back - s.tread / 2, back], top, top + s.rise / 2, "rowConcrete"));
        }
      }
    });
  }
  return out;
}

/** Solid cores just under the rows, in a few steps: hidden up close, they keep a stand standing in the far level of detail, which has no slabs. */
export function standCore(grid: number, line: readonly Pt[], s: Pick<StandSpec, "rows" | "tread" | "rise" | "front">, tiers: number, extra: Partial<Volume>): Volume[] {
  return Array.from({ length: tiers }, (_, k) => {
    const r0 = Math.round(k * s.rows / tiers), r1 = Math.round((k + 1) * s.rows / tiers);
    const near = offsetLine(line, r0 * s.tread + 0.15), rear = offsetLine(line, r1 * s.tread - (r1 === s.rows ? 0.15 : 0));
    return prism(onGrid(grid, [...near, ...rear.reverse()]), 0, s.front + r0 * s.rise - 0.06, extra);
  });
}

/** Slender light tower: mast, cross arms and lamp banks turned along the frame. */
export function floodlight(f: Frame, a: number, b: number, height: number, foot = 0, half = 0.24): Slab[] {
  return [
    box(f, [a - half, a + half], [b - half, b + half], foot - 0.5, height, "recPole"),
    ...[0, 1.1, 2.2].flatMap((dy) => [
      box(f, [a - 2.6, a + 2.6], [b - 0.12, b + 0.12], height - 2.6 + dy, height - 2.45 + dy, "recPole"),
      box(f, [a - 2.5, a + 2.5], [b - 0.45, b + 0.2], height - 2.45 + dy, height - 1.85 + dy, "recLamp"),
    ]),
  ];
}

// Ground paint -----------------------------------------------------------------------------------------------------------------

/** Base layers are marked paved: these are turf, clay and hard courts, so no loose grass grows through them. */
export const paint = (f: Frame, points: readonly Pt[], tone: SlabTone, layer: number): GroundPaint => ({ points: points.map(([a, b]) => f.at(a, b)), tone, layer, ...(layer === 0 ? { paved: true } : {}) });
export const paintRect = (f: Frame, a: Pt, b: Pt, tone: SlabTone, layer: number): GroundPaint =>
  paint(f, [[a[0], b[0]], [a[1], b[0]], [a[1], b[1]], [a[0], b[1]]], tone, layer);

/** Painted line of the given width from p to q. */
export function paintLine(f: Frame, p: Pt, q: Pt, width: number, tone: SlabTone, layer: number): GroundPaint {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, na = (-(q[1] - p[1]) / l) * width / 2, nb = ((q[0] - p[0]) / l) * width / 2;
  return paint(f, [[p[0] + na, p[1] + nb], [q[0] + na, q[1] + nb], [q[0] - na, q[1] - nb], [p[0] - na, p[1] - nb]], tone, layer);
}

const area2 = (ring: readonly Pt[]): number => ring.reduce((sum, [x, y], i) => { const [p, q] = ring[(i + 1) % ring.length]!; return sum + x * q - p * y; }, 0);
/** One outline for a surface with a hole cut in it, joined by a cut line, so two paints can lie side by side at the same height. */
export function cutOut(outer: readonly Pt[], hole: readonly Pt[]): Pt[] {
  const inner = Math.sign(area2(outer)) === Math.sign(area2(hole)) ? [...hole].reverse() : [...hole];
  let best = Infinity, i0 = 0, j0 = 0;
  outer.forEach(([x, y], i) => inner.forEach(([p, q], j) => { const d = Math.hypot(x - p, y - q); if (d < best) [best, i0, j0] = [d, i, j]; }));
  return [...outer.slice(0, i0 + 1), ...inner.slice(j0), ...inner.slice(0, j0 + 1), ...outer.slice(i0)];
}

export const arc = (a: number, b: number, r: number, from: number, to: number, n = 24): Pt[] => Array.from({ length: n + 1 }, (_, i) => {
  const t = (from + (to - from) * i / n) / DEG;
  return [a + r * Math.cos(t), b + r * Math.sin(t)];
});

/** Which way the top of painted letters points in the frame. */
export type Up = "+a" | "-a" | "+b" | "-b";
const UP: Record<Up, [Pt, Pt]> = { // [reading direction, up], seen from above with b to the right of a
  "+a": [[0, 1], [1, 0]], "-a": [[0, -1], [-1, 0]], "+b": [[-1, 0], [0, 1]], "-b": [[1, 0], [0, -1]],
};

/** The V as ground paint, centred at (a, b). */
export function paintVee(f: Frame, a: number, b: number, height: number, up: Up, tone: SlabTone, layer: number): GroundPaint {
  const [[ra, rb], [ua, ub]] = UP[up], width = height * 1.4;
  return paint(f, VEE_OUTLINE.map(([x, y]): Pt => {
    const r = (x - 0.5) * width, u = (0.5 - y) * height;
    return [a + r * ra + u * ua, b + r * rb + u * ub];
  }), tone, layer);
}

// Block capitals and digits as strokes in a unit cell: [x0, y0, x1, y1] bars, y up.
type Stroke = readonly (readonly [number, number])[];
const bar = (x0: number, y0: number, x1: number, y1: number): Stroke => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const GLYPHS: Readonly<Record<string, readonly Stroke[]>> = {
  "0": [bar(0, 0, .26, 1), bar(.74, 0, 1, 1), bar(.26, 0, .74, .2), bar(.26, .8, .74, 1)],
  "1": [bar(.37, 0, .63, 1), bar(.17, .76, .37, 1), bar(.17, 0, .37, .18), bar(.63, 0, .83, .18)],
  "2": [bar(0, .8, 1, 1), bar(.74, .6, 1, .8), bar(0, .4, 1, .6), bar(0, .2, .26, .4), bar(0, 0, 1, .2)],
  "3": [bar(0, .8, .74, 1), bar(.18, .4, .74, .6), bar(0, 0, .74, .2), bar(.74, 0, 1, 1)],
  "4": [bar(0, .6, .26, 1), bar(0, .38, .74, .6), bar(.74, 0, 1, 1)],
  "5": [bar(0, .8, 1, 1), bar(0, .6, .26, .8), bar(0, .4, 1, .6), bar(.74, .2, 1, .4), bar(0, 0, 1, .2)],
  "6": [bar(0, 0, .26, 1), bar(.26, .8, 1, 1), bar(.26, .4, 1, .6), bar(.74, .2, 1, .4), bar(.26, 0, 1, .2)],
  "7": [bar(0, .8, 1, 1), [[.72, .8], [1, .8], [.55, 0], [.27, 0]]],
  "8": [bar(0, 0, .26, 1), bar(.74, 0, 1, 1), bar(.26, 0, .74, .2), bar(.26, .4, .74, .6), bar(.26, .8, .74, 1)],
  A: [[[0, 0], [.25, 0], [.54, 1], [.35, 1]], [[.46, 1], [.65, 1], [1, 0], [.75, 0]], bar(.27, .25, .73, .43)],
  B: [bar(0, 0, .26, 1), bar(.26, .8, .94, 1), bar(.26, .41, .94, .59), bar(.26, 0, .94, .2), bar(.72, .59, .94, .8), bar(.72, .2, .98, .41)],
  D: [bar(0, 0, .26, 1), bar(.26, .8, .8, 1), bar(.26, 0, .8, .2), bar(.76, .16, 1, .84)],
  E: [bar(0, 0, .26, 1), bar(.26, .8, 1, 1), bar(.26, .4, .84, .6), bar(.26, 0, 1, .2)],
  I: [bar(.37, 0, .63, 1)],
  L: [bar(0, 0, .26, 1), bar(.26, 0, 1, .2)],
  N: [bar(0, 0, .25, 1), bar(.75, 0, 1, 1), [[.25, 1], [.25, .66], [.75, 0], [.75, .34]]],
  R: [bar(0, 0, .26, 1), bar(.26, .8, 1, 1), bar(.26, .42, 1, .6), bar(.74, .6, 1, .8), [[.46, .42], [.74, .42], [1, 0], [.72, 0]]],
  T: [bar(0, .8, 1, 1), bar(.37, 0, .63, .8)],
  V: [[[0, 1], [.27, 1], [.54, 0], [.35, 0]], [[.46, 0], [.65, 0], [1, 1], [.73, 1]]],
};

/** Block text as ground paint, centred at (a, b). Characters without a glyph are left out as gaps. */
export function paintText(f: Frame, a: number, b: number, text: string, height: number, up: Up, tone: SlabTone, layer: number, cell = 0.66, gap = 0.16): GroundPaint[] {
  const [[ra, rb], [ua, ub]] = UP[up], w = height * cell, pitch = w + height * gap, total = pitch * text.length - height * gap;
  return [...text].flatMap((char, i) => (GLYPHS[char] ?? []).map((stroke) => paint(f, stroke.map(([x, y]): Pt => {
    const r = -total / 2 + i * pitch + x * w, u = (y - 0.5) * height;
    return [a + r * ra + u * ua, b + r * rb + u * ub];
  }), tone, layer)));
}
