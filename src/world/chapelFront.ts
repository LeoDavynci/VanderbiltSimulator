// Pure: Benton Chapel's leaded window, amber tile screen and wood doors at the back of its stone portal (shared/chapelFront.ts).
// The glass, the screen box and the door leaves are solid, the lead, tiles and bars are draw-only detail.
import type { ChapelFront, LeadLine } from "../../shared/chapelFront";
import { CONFIG } from "../core/config";
import { detailOf, type MeshData, type V } from "./buildingGeometry";
import { face } from "./buildingMasonry";
import { hash2 } from "./gardenPaving";
import { pentagon, wallFrame, type Outline, type WallFrame } from "./gabledWall";

const K = CONFIG.massing.chapelFront, C = K.colors;
type Tone = readonly number[];
const shade = (c: Tone, k: number): number[] => c.map((v, i) => (i < 3 ? Math.min(1, v * k) : v));

/** Points of a lead line. A ring closes on itself. */
export function leadPoints(l: LeadLine, segments: number = K.ringSegments): Outline {
  if ("line" in l) return l.line;
  const [a, y, ra, ry] = l.ring;
  return Array.from({ length: segments + 1 }, (_, i) => { const t = (i / segments) * Math.PI * 2; return [a + ra * Math.sin(t), y + ry * Math.cos(t)]; });
}

/** Height of the glass under its pointed head at a distance across from the middle. */
export const headHeight = (across: number, w: { width: number; shoulder: number; apex: number }): number =>
  w.shoulder + (w.apex - w.shoulder) * Math.max(0, 1 - Math.abs(across) / (w.width / 2));

export function addChapelFront(m: MeshData, grid: number, front: ChapelFront, baseY: number): void {
  const f = wallFrame(grid, front, baseY), detail = detailOf(m);
  addWindow(m, detail, f, front.window);
  addScreen(m, detail, f, front.screen);
  addDoors(m, detail, f, front.doors);
}

const panel = (m: MeshData, f: WallFrame, a: readonly [number, number], y: readonly [number, number], d: number, tone: Tone): void =>
  face(m, [f.at(a[0], y[0], d), f.at(a[1], y[0], d), f.at(a[1], y[1], d), f.at(a[0], y[1], d)], f.out, tone);

function block(m: MeshData, f: WallFrame, a: readonly [number, number], y: readonly [number, number], d: readonly [number, number], tone: Tone): void {
  panel(m, f, a, y, d[1], tone);
  for (const side of [0, 1] as const) {
    const s = side ? 1 : -1;
    face(m, [f.at(a[side], y[0], d[0]), f.at(a[side], y[0], d[1]), f.at(a[side], y[1], d[1]), f.at(a[side], y[1], d[0])], [f.along[0] * s, 0, f.along[2] * s], tone);
    face(m, [f.at(a[0], y[side], d[0]), f.at(a[1], y[side], d[0]), f.at(a[1], y[side], d[1]), f.at(a[0], y[side], d[1])], [0, s, 0], tone);
  }
}

/** Flat bars of one width along a polyline on the wall. */
function bars(m: MeshData, f: WallFrame, line: Outline, width: number, d: number, tone: Tone): void {
  for (let i = 1; i < line.length; i++) {
    const [a0, y0] = line[i - 1]!, [a1, y1] = line[i]!, l = Math.hypot(a1 - a0, y1 - y0);
    if (l < 1e-6) continue;
    const da = ((y1 - y0) / l) * width / 2, dy = (-(a1 - a0) / l) * width / 2, ea = ((a1 - a0) / l) * width / 4, ey = ((y1 - y0) / l) * width / 4;
    face(m, [f.at(a0 - ea + da, y0 - ey + dy, d), f.at(a1 + ea + da, y1 + ey + dy, d), f.at(a1 + ea - da, y1 + ey - dy, d), f.at(a0 - ea - da, y0 - ey - dy, d)], f.out, tone);
  }
}

function addWindow(m: MeshData, detail: MeshData, f: WallFrame, w: ChapelFront["window"]): void {
  const half = w.width / 2, rows = [0, ...w.rows, w.shoulder - w.y];
  face(m, pentagon(0, w.width, w.y, w.shoulder, w.apex).map(([a, y]): V => f.at(a, y, K.glassOut)), f.out, C.glass);
  // Each light is a little lighter or darker, like old glass that never sits quite flat.
  for (let r = 1; r < rows.length; r++) for (let c = 0; c < w.columns; c++) {
    const a = -half + (c / w.columns) * w.width, tone = shade(C.glass, K.glassTint[0] + (K.glassTint[1] - K.glassTint[0]) * hash2(r * 5 + 1, c * 3 + 2));
    panel(detail, f, [a, a + w.width / w.columns], [w.y + rows[r - 1]!, w.y + rows[r]!], K.glassOut + K.layer, tone);
  }
  const lead = K.glassOut + K.layer * 2, up = (line: Outline): Outline => line.map(([a, y]) => [a, y + w.y]);
  for (const l of w.lead) bars(detail, f, up(leadPoints(l)), K.lead, lead, C.lead);
  const bar = K.glassOut + K.barOut, t = K.bar / 2;
  for (const r of w.rows) block(detail, f, [-half, half], [w.y + r - t, w.y + r + t], [K.glassOut, bar], C.bronze);
  for (let c = 1; c < w.columns; c++) {
    const a = -half + (c / w.columns) * w.width;
    block(detail, f, [a - t, a + t], [w.y, headHeight(a, w)], [K.glassOut, bar - K.layer], C.bronze);
  }
  for (const b of w.braces) bars(detail, f, up(b), K.bar, bar + K.layer, C.bronze);
  // Heavy outer frame.
  const rim = pentagon(0, w.width - K.frame, w.y + K.frame / 2, w.shoulder - K.frame / 4, w.apex - K.frame / 2);
  bars(detail, f, [...rim, rim[0]!], K.frame, bar + K.layer * 2, C.bronze);
}

function addScreen(m: MeshData, detail: MeshData, f: WallFrame, s: ChapelFront["screen"]): void {
  const half = s.width / 2, e = K.screenFrame;
  block(m, f, [-half, half], [s.y, s.y + s.height], [0, s.depth], C.bronze);
  const w = (s.width - 2 * e) / s.columns, h = (s.height - 2 * e) / s.rows, d = s.depth;
  panel(detail, f, [-half + e, half - e], [s.y + e, s.y + s.height - e], d + K.layer, C.amberDeep);
  for (let c = 0; c < s.columns; c++) for (let r = 0; r < s.rows; r++) {
    const a = -half + e + (c + 0.5) * w, y = s.y + e + (r + 0.5) * h, tone = shade(C.amber, K.amberTint[0] + (K.amberTint[1] - K.amberTint[0]) * hash2(c, r + 40));
    // Four petals to a tile, meeting in the middle, with bronze ribs on the diagonals between them.
    for (const [pa, py] of [[0, 1], [1, 0], [0, -1], [-1, 0]] as const) {
      const p = (along: number, across: number): V => f.at(a + (pa * along + py * across) * w, y + (py * along - pa * across) * h, d + K.layer * 2);
      face(detail, [p(0.05, 0), p(0.2, 0.17), p(0.36, 0.19), p(0.47, 0), p(0.36, -0.19), p(0.2, -0.17)], f.out, tone);
    }
    for (const s1 of [-1, 1]) bars(detail, f, [[a - w / 2, y - s1 * h / 2], [a + w / 2, y + s1 * h / 2]], K.rib, d + K.layer * 3, C.bronze);
    face(detail, Array.from({ length: 8 }, (_, i): V => f.at(a + K.boss * Math.sin(i * Math.PI / 4), y + K.boss * Math.cos(i * Math.PI / 4), d + K.layer * 4)), f.out, C.bronze);
  }
  for (let c = 1; c < s.columns; c++) bars(detail, f, [[-half + e + c * w, s.y + e], [-half + e + c * w, s.y + s.height - e]], K.rib, d + K.layer * 3, C.bronze);
  for (let r = 1; r < s.rows; r++) bars(detail, f, [[-half + e, s.y + e + r * h], [half - e, s.y + e + r * h]], K.rib, d + K.layer * 3, C.bronze);
}

function addDoors(m: MeshData, detail: MeshData, f: WallFrame, s: ChapelFront["doors"]): void {
  const leaf = s.width / 2, d = K.doorOut;
  block(m, f, [-leaf, leaf], [s.y, s.y + s.height], [0, d], C.wood);
  for (const side of [-1, 1]) {
    const mid = side * leaf / 2, l = K.layer;
    // Stiles stand a hair proud so the four sunk lights read as panels.
    const [pw, ph] = s.pane;
    for (const y of s.panels) {
      panel(detail, f, [mid - pw / 2 - K.bead, mid + pw / 2 + K.bead], [s.y + y - ph / 2 - K.bead, s.y + y + ph / 2 + K.bead], d + l, C.woodDark);
      panel(detail, f, [mid - pw / 2, mid + pw / 2], [s.y + y - ph / 2, s.y + y + ph / 2], d + l * 2, C.glass);
      for (let i = 1; i < K.paneBars; i++) bars(detail, f, [[mid - pw / 2 + (i / K.paneBars) * pw, s.y + y - ph / 2], [mid - pw / 2 + (i / K.paneBars) * pw, s.y + y + ph / 2]], K.lead, d + l * 3, C.lead);
      for (const t of [-1, 1]) bars(detail, f, [[mid - pw / 2, s.y + y + t * ph / 6], [mid + pw / 2, s.y + y + t * ph / 6]], K.lead, d + l * 3, C.lead);
    }
    panel(detail, f, [mid - leaf / 2 + K.bead, mid + leaf / 2 - K.bead], [s.y + K.bead, s.y + s.kick], d + l, C.patina);
    block(detail, f, [side * K.pull[0] - K.pull[1] / 2, side * K.pull[0] + K.pull[1] / 2], [s.y + K.pullAt, s.y + K.pullAt + K.pull[2]], [d, d + K.pull[3]], C.bronze);
  }
  panel(detail, f, [-K.bead / 2, K.bead / 2], [s.y, s.y + s.height], d + K.layer * 2, C.woodDark);
}
