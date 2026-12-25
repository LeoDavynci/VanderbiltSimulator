// What stands on the fronts of Lower Broadway beyond walls and windows: awnings, cornices, arched hoods, painted beams, roof decks with their
// rails and umbrellas. Drawn from the descriptions in shared/broadway (Massing.broadway names the lot). Pure, no Babylon imports.
import { width, type Lot, type Op, type Tone } from "../../shared/broadway/kit";
import { frameGrid, onFrame } from "../../shared/broadway/frame";
import { lotPoint, LOTS } from "../../shared/broadway/lots";
import { levelOf } from "../../shared/broadway/slope";
import { STRIPS } from "../../shared/strips";
import { CONFIG } from "../core/config";
import { detailOf, type MeshData, type V } from "./buildingGeometry";
import { Sculpt, shade, type Rgb } from "./sculptKit";

const B = CONFIG.broadway, RAD = Math.PI / 180;
const lotById = new Map([...LOTS, ...STRIPS.flatMap((q) => q.lots)].map((l) => [l.id, l]));
export type Face = "front" | "left" | "right";
export const toneOf = (t: Tone): Rgb => B.tones[t]!;

/** Compass heading a wall of a lot looks toward, in radians. */
export function facing(lot: Lot, face: Face): number {
  const deg = face === "front" ? (lot.side === "N" ? 90 : -90) : (face === "right") === (lot.side === "N") ? 0 : 180;
  return (frameGrid(lot.frame) + deg) * RAD;
}
/** Origin of a wall: its street corner, x = 0. On the right flank and the front the sculpt axis runs against x. */
export function wallFrame(lot: Lot, face: Face): { at: [number, number]; yaw: number; sign: 1 | -1 } {
  const [u, w] = lotPoint(lot, face === "right" ? width(lot) : 0);
  return { at: onFrame(lot.frame, u, w), yaw: facing(lot, face), sign: face === "left" ? 1 : -1 };
}

function draw(op: Op, s: Sculpt, f: Sculpt, m: 1 | -1, wide: number): void {
  const X = (x: number): number => m * x, y = "y" in op ? op.y : 0;
  switch (op.k) {
    case "box": {
      const ground = op.ground ?? op.y < 0.05, base = ground ? 1.2 : 0, depth = op.out + (op.back ?? 0) + 0.06; // what stands on the sidewalk goes on below it
      (op.w * op.h > 0.35 || ground ? s : f).box(X(op.x), y - base, op.out - depth / 2, op.w, op.h + base, depth, toneOf(op.tone));
      return;
    }
    case "awning": {
      const tone = toneOf(op.tone), alt = op.stripe ? toneOf(op.stripe) : tone, n = op.stripe ? Math.max(4, Math.round(op.w / 0.6)) : 1, w = op.w / n, lip = Math.min(0.28, op.h * 0.3);
      const back = op.out < 0 ? op.out - 3.2 : 0, front = op.out < 0 ? op.out : op.out; // over a roof deck it hangs from the wall behind
      for (let i = 0; i < n; i++) {
        const a = X(op.x - op.w / 2 + i * w), b = X(op.x - op.w / 2 + (i + 1) * w), c = i % 2 ? alt : tone;
        if (op.barrel) {
          const k = 7, at = (t: number): [number, number] => [front * Math.sin((t * Math.PI) / 2), y + lip + (op.h - lip) * Math.cos((t * Math.PI) / 2)];
          for (let j = 0; j < k; j++) { const [z0, h0] = at(j / k), [z1, h1] = at((j + 1) / k); s.face([[a, h0, z0], [b, h0, z0], [b, h1, z1], [a, h1, z1]], [(a + b) / 2, y, 0], c); }
          const side = Array.from({ length: k + 1 }, (_, j) => at(j / k));
          for (const e of [a, b]) s.face([[e, y + lip, 0], ...side.map(([z, h]): V => [e, h, z])], [(a + b) / 2, y + lip, front / 2], shade(c, 0.85));
          s.face([[a, y, front], [b, y, front], [b, y + lip, front], [a, y + lip, front]], [(a + b) / 2, y, 0], c);
          continue;
        }
        const low: V[] = [[a, y, back], [b, y, back], [b, y, front], [a, y, front]], high: V[] = [[a, y + op.h, back], [b, y + op.h, back], [b, y + lip, front], [a, y + lip, front]];
        const mid: V = [(a + b) / 2, y + lip / 2, (back + front) / 2];
        s.face([high[0]!, high[1]!, high[2]!, high[3]!], [mid[0], y - 3, mid[2]], c);
        s.face([low[2]!, low[3]!, high[3]!, high[2]!], mid, c);
        s.face([[a, y + op.h - 0.05, back], [b, y + op.h - 0.05, back], [b, y + lip - 0.05, front], [a, y + lip - 0.05, front]], [mid[0], y + 9, mid[2]], shade(c, 0.6));
      }
      for (const e of [X(op.x - op.w / 2), X(op.x + op.w / 2)]) if (!op.barrel) s.face([[e, y, front], [e, y + lip, front], [e, y + op.h, back]], [X(op.x), y, back], shade(tone, 0.85));
      return;
    }
    case "arch": {
      const n = 12, r = op.w / 2, out = op.out, tone = toneOf(op.tone);
      for (let i = 0; i < n; i++) {
        const p = (t: number, q: number): [number, number] => { const a = Math.PI * (1 - t / n); return [X(op.x) + Math.cos(a) * q, y + Math.sin(a) * q]; };
        const [a, b, c, d] = [p(i, r - op.band / 2), p(i + 1, r - op.band / 2), p(i + 1, r + op.band / 2), p(i, r + op.band / 2)];
        f.prism([a, b, c, d].map(([x, h]): V => [x, h, -0.04]), [a, b, c, d].map(([x, h]): V => [x, h, out]), tone, "top");
      }
      if (op.flat) for (const e of [-1, 1]) f.box(X(op.x) + e * r, y - op.flat, out / 2 - 0.02, op.band, op.flat, out + 0.04, tone);
      return;
    }
    case "poly": {
      const pts = op.pts.map(([x, h]) => [X(x), h] as const), tone = toneOf(op.tone);
      for (let i = 2; i < pts.length; i++) for (const [z, from] of [[op.out, -9], [op.out - op.thick, 9]] as const) s.face([pts[0]!, pts[i - 1]!, pts[i]!].map(([x, h]): V => [x, h, z]), [pts[0]![0], pts[0]![1], from], tone);
      pts.forEach(([ax, ay], i) => { const [bx, by] = pts[(i + 1) % pts.length]!, cx = pts.reduce((q, p) => q + p[0], 0) / pts.length, cy = Math.min(...pts.map((p) => p[1])) - 1; if (Math.abs(ay - by) + Math.abs(ax - bx) > 1e-6) s.face([[ax, ay, op.out], [bx, by, op.out], [bx, by, op.out - op.thick], [ax, ay, op.out - op.thick]], [cx, cy, op.out - op.thick / 2], tone); });
      return;
    }
    case "cornice": {
      const x0 = op.x0 ?? 0, x1 = op.x1 ?? wide, mid = X((x0 + x1) / 2), w = x1 - x0, tone = toneOf(op.tone), step = op.h / 3;
      for (let i = 0; i < 3; i++) s.box(mid, op.y + i * step, (op.out * (i + 1.2)) / 3.2 / 2 - 0.03, w + 0.04 * i, step, (op.out * (i + 1.2)) / 3.2 + 0.06, tone);
      const n = op.teeth ?? 0;
      for (let i = 0; i < n; i++) f.box(X(x0 + ((i + 0.5) * w) / n), op.y - 0.24, op.out * 0.34, Math.min(0.24, (w / n) * 0.5), 0.26, op.out * 0.7, shade(tone, 0.92));
      return;
    }
    case "deck": {
      const w = op.x1 - op.x0, d = op.to - op.from, mid = X((op.x0 + op.x1) / 2), z = -(op.from + op.to) / 2;
      s.box(mid, op.y + 0.02, z, w, 0.1, d, toneOf(op.tone));
      if (op.rail) {
        const tone = toneOf(op.rail), h = B.rail.height, n = Math.max(2, Math.round(w / B.rail.pitch / 2));
        for (const [ax, az, bx, bz] of [[op.x0, -op.from, op.x1, -op.from], [op.x0, -op.from, op.x0, -op.to], [op.x1, -op.from, op.x1, -op.to]] as const) {
          const len = Math.hypot(bx - ax, bz - az), cx = X((ax + bx) / 2), cz = (az + bz) / 2, along = ax === bx;
          for (const up of [0.38, 0.72, h]) f.box(cx, op.y + up, cz, along ? 0.05 : len, 0.05, along ? len : 0.05, tone);
          const k = along ? Math.max(1, Math.round(len / 2.4)) : n;
          for (let i = 0; i <= k; i++) f.box(X(ax + ((bx - ax) * i) / k), op.y + 0.1, az + ((bz - az) * i) / k, 0.06, h, 0.06, tone);
        }
      }
      const seats = op.tables ?? 0;
      for (let i = 0; i < seats; i++) { const x = X(op.x0 + (w * (i + 0.5)) / seats), q = -op.from - 1.3 - (i % 2) * Math.min(2, d * 0.3); f.box(x, op.y + 0.95, q, 0.7, 0.06, 0.7, toneOf("plank")); f.box(x, op.y + 0.1, q, 0.08, 0.86, 0.08, toneOf("ink")); for (const e of [-0.6, 0.6]) { f.box(x + e, op.y + 0.68, q, 0.32, 0.05, 0.32, toneOf(i % 3 ? "awningRed" : "steel")); f.box(x + e, op.y + 0.1, q, 0.06, 0.58, 0.06, toneOf("ink")); } }
      const u = op.umbrellas;
      if (u) for (let r = 0; r < (u.rows ?? 1); r++) for (let i = 0; i < u.n; i++) umbrella(s, f, X(op.x0 + (w * (i + 0.5)) / u.n), op.y + 0.1, -op.from - 1.6 - r * 3.1, B.umbrella.radius, toneOf(u.tone), u.tone2 ? toneOf(u.tone2) : undefined);
      return;
    }
    case "wedge": {
      const t = toneOf(op.tone), at = (y1: number): V[] => op.pts.map(([px, out]): V => [X(px), y1, out]), low = at(op.y), high = at(op.y + op.h);
      s.prism(low, high, t); return;
    }
    case "ridge": {
      const a = X(op.x0), b = X(op.x1), z0 = -op.from, z1 = -op.to, zm = (z0 + z1) / 2, t = toneOf(op.tone), top = op.y + op.h;
      for (const z of [z0, z1]) { s.prism([[a, op.y - 0.35, z], [b, op.y - 0.35, z], [b, top - 0.35, zm], [a, top - 0.35, zm]], [[a, op.y, z], [b, op.y, z], [b, top, zm], [a, top, zm]], t); for (let k = 1; k < 9; k++) { const q = k / 9, y1 = op.y + op.h * q, zz = z + (zm - z) * q; f.box((a + b) / 2, y1, zz, Math.abs(b - a), 0.05, 0.1, shade(t, 0.8)); } }
      return;
    }
    case "gable": {
      const x = X(op.x), t = toneOf(op.tone), h = op.w / 2, z = 0.2 - (op.back ?? 0), base: V[] = [[x - h, op.y, z], [x + h, op.y, z], [x + h, op.y, z - op.depth], [x - h, op.y, z - op.depth]], tip: V = [x, op.y + op.h, z - op.depth / 2];
      if (op.flat) {
        const [a, b] = op.flat, zm = z - op.depth / 2, top = [[-1, 1], [1, 1], [1, -1], [-1, -1]].map(([i, j]): V => [x + (i! * a) / 2, op.y + op.h, zm + (j! * b) / 2]), low: V = [x, op.y, zm];
        base.forEach((p, i) => { const j = (i + 1) % 4, long = i % 2 ? b : a; s.face(long > 0.01 ? [p, base[j]!, top[j]!, top[i]!] : [p, base[j]!, top[i]!], low, t); });
        if (a > 0.01 && b > 0.01) s.face(top, low, toneOf("steel"));
        return;
      }
      base.forEach((p, i) => s.face([p, base[(i + 1) % 4]!, tip], [x, op.y, z - op.depth / 2], t));
      return;
    }
    case "umbrella": umbrella(s, f, X(op.x), y, -op.back, op.r, toneOf(op.tone), op.tone2 ? toneOf(op.tone2) : undefined); return;
    case "tank": {
      const top = op.top ?? op.r, seg = op.r > 20 ? 48 : op.r > 2 ? 28 : 10, cap: [number, number][] = op.dome ? Array.from({ length: 9 }, (_, i): [number, number] => { const a = ((i + 1) / 9) * (Math.PI / 2); return [top * Math.cos(a), op.h + op.dome! * Math.sin(a)]; }) : [[0, op.h]];
      s.lathe(X(op.x), y, -op.back, [[op.r, 0], [top, op.h], ...cap], seg, toneOf(op.tone));
      for (let i = 0; i < (op.bands ?? 0); i++) { const t = (i + 0.5) / op.bands!, r = op.r + (top - op.r) * t + 0.1; s.lathe(X(op.x), y + op.h * t - 0.12, -op.back, [[r - 0.2, 0], [r, 0], [r, 0.24], [r - 0.2, 0.24]], seg, toneOf("steel")); }
      return;
    }
    case "unit": s.box(X(op.x), op.y, -op.back, op.w, op.h, op.d, toneOf(op.tone)); return;
  }
}

function umbrella(s: Sculpt, f: Sculpt, x: number, y: number, z: number, r: number, a: Rgb, b: Rgb = shade(a, 0.86)): void {
  const h = B.umbrella.height, n = 8, at = (i: number, q: number, up: number): V => { const t = (i / n) * Math.PI * 2; return [x + Math.sin(t) * q, y + up, z + Math.cos(t) * q]; };
  f.box(x, y, z, 0.06, h, 0.06, toneOf("steel"));
  for (let i = 0; i < n; i++) { s.face([at(i, r, h - 0.42), at(i + 1, r, h - 0.42), [x, y + h, z]], [x, y, z], i % 2 ? b : a); s.face([at(i, r, h - 0.44), at(i + 1, r, h - 0.44), [x, y + h - 0.03, z]], [x, y + 9, z], a); } // cloth lets the light through
}

/** What flat roofs carry: a low parapet, a covering of its own color and the machines that keep a honky tonk cool. */
function roofDress(lot: Lot, roofs: MeshData, floor: number): void {
  if (lot.outline || lot.id === "way/828131424" || lot.ops.some((o) => o.k === "ridge")) return; // drawn on their own
  const { at: [x, z], yaw, sign } = wallFrame(lot, "front"), at: V = [x, floor, z], s = new Sculpt(roofs, at, yaw), f = new Sculpt(detailOf(roofs), at, yaw), W = width(lot), seed = [...lot.id].reduce((q, c) => (q * 31 + c.charCodeAt(0)) >>> 0, 7);
  const rnd = (k: number): number => { const v = Math.sin(seed * 0.0013 + k * 78.233) * 43758.5453; return v - Math.floor(v); }, deck = lot.ops.find((o): o is Extract<Op, { k: "deck" }> => o.k === "deck");
  const parts = [{ x: [0, W] as const, back: [0, lot.frontDepth ?? lot.depth] as const, top: lot.height, wall: lot.wall }, ...(lot.blocks ?? []).filter((b) => !b.roof || b.roof === "flat")];
  parts.forEach((b, i) => {
    if (b.wall === "tower" || b.wall === "glass" || b.top > 60) return;
    const w = b.x[1] - b.x[0], d = b.back[1] - b.back[0], cx = sign * (b.x[0] + w / 2), cz = -(b.back[0] + d / 2), wall = toneOf((b.wall === "mural" ? "blue" : b.wall) as Tone), some = B.roofs[(lot.frame ? B.campusRoofs : B.roofs.map((_, q) => q))[Math.floor(rnd(i) * (lot.frame ? B.campusRoofs.length : B.roofs.length))]!]!, cover = B.roofs[lot.cover ?? -1] ?? some, hidden = deck && Math.abs(deck.y - b.top) < 0.4;
    if (!hidden) s.box(cx, b.top, cz, w - 0.3, 0.07, d - 0.3, cover);
    for (const e of [-1, 1]) { f.box(cx + (e * (w - 0.3)) / 2, b.top - 0.02, cz, 0.3, 0.5, d, shade(wall, 0.92)); if (e < 0 || i > 0) f.box(cx, b.top - 0.02, cz + (e * (d - 0.3)) / 2, w, 0.5, 0.3, shade(wall, 0.92)); }
    if (hidden) return;
    const n = Math.min(9, Math.max(2, Math.round((w * d) / 85)));
    for (let k = 0; k < n; k++) {
      const q = 10 * i + k * 4 + 20, px = cx + (rnd(q) - 0.5) * (w - 3.4), pz = cz + (rnd(q + 1) - 0.5) * (d - 3.4), kind = rnd(q + 2);
      if (kind < 0.55) { const uw = 1.3 + 1.2 * rnd(q + 3); s.box(px, b.top + 0.3, pz, uw, 0.95, 1.2, toneOf("roofTin")); f.box(px, b.top + 0.07, pz, uw - 0.2, 0.25, 1, toneOf("ink")); f.lathe(px, b.top + 1.25, pz, [[0.42, 0], [0.42, 0.1], [0, 0.1]], 10, toneOf("ink")); }
      else if (kind < 0.8) { f.lathe(px, b.top, pz, [[0.2, 0], [0.2, 0.9], [0.34, 0.95], [0.34, 1.15], [0, 1.3]], 8, toneOf("steel")); }
      else f.limb([[px - 1.4, b.top + 0.3, pz, 0.16], [px + 1.2, b.top + 0.3, pz, 0.16], [px + 1.2, b.top + 0.05, pz, 0.16]], 6, toneOf("roofTin"));
    }
  });
}

export function addBroadwayTrim(roofs: MeshData, id: string, baseY: number): void {
  const lot = lotById.get(id);
  if (!lot) return;
  const floor = baseY + (levelOf(id)?.floor ?? 0);
  roofDress(lot, roofs, floor);
  for (const face of ["front", "left", "right"] as const) {
    const ops = face === "front" ? lot.ops : lot.flank?.at === face ? lot.flank.ops ?? [] : [];
    if (!ops.length) continue;
    const { at: [x, z], yaw, sign } = wallFrame(lot, face), at: V = [x, floor, z], s = new Sculpt(roofs, at, yaw), f = new Sculpt(detailOf(roofs), at, yaw);
    for (const op of ops) draw(op, s, f, sign, face === "front" ? width(lot) : lot.depth);
  }
}
