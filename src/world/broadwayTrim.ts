import { office501 } from "./office501";
import { OFFICE_ID } from "../../shared/broadway/fifthBack";
import { placeTower } from "./placeTower";
import { appleNashville } from "./appleNashville";
import { commerceTower } from "./commerceTower";
// What stands on the fronts of Lower Broadway beyond walls and windows: awnings, cornices, arched hoods, painted beams, roof decks with their
// rails and umbrellas. Drawn from the descriptions in shared/broadway (Massing.broadway names the lot). Pure, no Babylon imports.
import { ALDEAN_STOOLS } from "../../shared/broadway/south";
import { clippedPlan, width, type Lot, type Op, type Tone } from "../../shared/broadway/kit";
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
      // The reference point must be inside the extrusion, even on walls set far behind the storefront.
      const middle = op.out - op.thick / 2;
      for (let i = 2; i < pts.length; i++) for (const z of [op.out, op.out - op.thick]) {
        s.face([pts[0]!, pts[i - 1]!, pts[i]!].map(([x, h]): V => [x, h, z]), [pts[0]![0], pts[0]![1], middle], tone);
      }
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
        for (const [ax, az, bx, bz] of ([[op.x0, -op.from, op.x1, -op.from], [op.x0, -op.from, op.x0, -op.to], [op.x1, -op.from, op.x1, -op.to]] as const).slice(0, op.open ? 2 : 3)) {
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
    case "ramp": { const at = (down: number): V[] => op.pts.map(([px, out], i): V => [X(px), op.tops[i]! - down, out]); s.prism(at(op.deep), at(0), toneOf(op.tone)); return; }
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
    // Only dress the upper roof, never the gallery piers or the floor beneath it.
    if (lot.galleryFloor !== undefined && (i === 0 || b.top < lot.height)) return;
    // A storefront display filling part of a recessed entry is under the upper floor.
    const entry = lot.notch;
    if (entry && b.top <= entry.h && b.back[1] <= entry.back && b.x[0] >= entry.x[0] && b.x[1] <= entry.x[1]) return;
    if (b.wall === "tower" || b.wall === "glass" || b.top > 60) return;
    const w = b.x[1] - b.x[0], d = b.back[1] - b.back[0], cx = sign * (b.x[0] + w / 2), cz = -(b.back[0] + d / 2), wall = toneOf((b.wall === "mural" ? "blue" : b.wall) as Tone), some = B.roofs[(lot.frame ? B.campusRoofs : B.roofs.map((_, q) => q))[Math.floor(rnd(i) * (lot.frame ? B.campusRoofs.length : B.roofs.length))]!]!, cover = B.roofs[lot.cover ?? -1] ?? some, hidden = deck && Math.abs(deck.y - b.top) < 0.4;
    if (i === 0 && (lot.frontRightCut || lot.frontLeftRadius)) {
      const rim = clippedPlan(lot).map(([x, back]): V => [sign * x, b.top, -back]);
      s.prism(rim, rim.map(([x, y, z]): V => [x, y + 0.07, z]), cover);
      // The front and avenue have their own cornices. Keep the other two parapets.
      f.box(sign * (lot.frontLeftRadius ? w - 0.15 : 0.15), b.top, cz, 0.3, 0.42, d, wall);
      f.box(cx, b.top, 0.15 - d, w, 0.42, 0.3, wall);
      return;
    }
    if (!hidden) s.box(cx, b.top, cz, w - 0.3, 0.07, d - 0.3, cover);
    // The taller bar wall closes this deck. A rear parapet would cross the stair door.
    const joinsBar = hidden && lot.id === CONFIG.aldean.buildingId;
    for (const e of [-1, 1]) { f.box(cx + (e * (w - 0.3)) / 2, b.top - 0.02, cz, 0.3, 0.5, d, shade(wall, 0.92)); if ((e < 0 || i > 0) && !joinsBar) f.box(cx, b.top - 0.02, cz + (e * (d - 0.3)) / 2, w, 0.5, 0.3, shade(wall, 0.92)); }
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

// Queue panels leave gaps at the two entrances. Suspended marquee has a red soffit with small bulbs.
function chiefsFront(f: Sculpt): void {
  const steel = toneOf("steel");
  for (const x of [6.44,12.48,14.58,16.68,18.78,20.88]) {
    f.box(-x,0.17,1.35,1.97,0.73,0.05,[0.09,0.19,0.35]);
    for (const side of [-1,1]) {
      f.box(-x+side,0,1.35,0.045,0.94,0.045,steel);
      f.box(-x+side,0,1.35,0.08,0.05,0.49,steel);
    }
    f.box(-x,0.9,1.35,2.03,0.04,0.04,steel);
  }
  for (let i=0; i<46; i++) for (const z of [0.28,0.72]) f.box(-2.6-i*0.43,3.8,z,0.06,0.06,0.06,toneOf("trimCream"));
  for (const x of [2.64,8.36,16.36,22.03]) f.box(-x,7.58,0.29,1.15,0.36,0.53,toneOf("ink"));
}

function rippysGallery(lot: Lot, s: Sculpt, f: Sculpt): void {
  const y = lot.galleryFloor!, iron = toneOf("ink"), wood = toneOf("plank");
  s.box(-6.3, y, -7.6, 12.5, 0.08, 15.1, wood);
  for (const side of [false, true]) {
    const length = side ? 14.6 : 12;
    for (const h of [0.16, 1.09]) {
      s.box(side ? -12.16 : -6.3, y+h, side ? -7.6 : -0.44,
        side ? 0.08 : length, 0.08, side ? length : 0.08, iron);
    }
    for (let t = 0.42; t < length; t += 0.19) {
      f.box(side ? -12.16 : -t, y+0.1, side ? -t : -0.44, 0.032, 1, 0.032, iron);
    }
  }
  for (const x of [2, 5, 8, 10.6]) {
    s.box(-x, 9.46, -7.6, 0.16, 0.32, 15.1, iron);
    for (const z of [2, 6, 10]) {
      f.box(-x, y+0.08, -z, 0.12, 1, 0.12, iron);
      f.box(-x, y+1.08, -z, 0.88, 0.09, 0.88, wood);
    }
  }
}

function margaritavilleFront(lot: Lot, s: Sculpt, f: Sculpt): void {
  const iron = toneOf("ink"), gold = toneOf("gold"), white = toneOf("trimCream");
  // Roof follows the shorter eastern storefront instead of bridging the rear notch.
  for (const [width, depth, x] of [[13.3,40.3,0],[7.5,38.2,13.3]] as const) {
    s.box(-x-width/2,lot.height,-depth/2,width,0.07,depth,toneOf("steel"));
    f.box(-x-width/2,lot.height,-depth+0.1,width,0.31,0.2,toneOf("orange"));
  }
  for (const w of lot.windows) {
    if (w.arch && w.y > 9) {
      for (let i=-2; i<=2; i++) f.box(-w.x+i*0.24,8.88,0.095,0.13,0.32,0.19,toneOf("red"));
      for (const x of [-0.91,0.91]) f.box(-w.x+x,8.68,0.07,0.19,4.49,0.14,toneOf("orange"));
    }
    if (w.y !== 2.84) continue;
    for (const side of [-1,1]) {
      const x = -w.x+side*(w.w/2-0.18);
      f.limb([[x,2.74,0.86,0.019],[x,3.68,0.16,0.019]],5,iron);
    }
    const point = (angle: number, r: number): V => [-w.x+r*Math.cos(angle),3.82+r*Math.sin(angle),0.17];
    f.limb(Array.from({length:17},(_,i)=>[...point(i*Math.PI/8,0.145),0.012] as const),4,gold);
    for (let i=0;i<8;i++) {
      const a = i*Math.PI/4;
      f.face([point(a-0.6,0.045),point(a,i%2 ? 0.14 : 0.24),point(a+0.6,0.045)],[-w.x,3.82,0],gold);
    }
  }
  // Red transom medallion and glazed menu case beside the recessed doorway.
  f.limb(Array.from({length:25},(_,i)=>[-10.9+0.207*Math.cos(i*Math.PI/12),2.63+0.207*Math.sin(i*Math.PI/12),0.21,0.032] as const),5,[1,0.08,0.12]);
  f.box(-12.56,0.97,0.08,0.96,1.45,0.14,iron);
  for (const x of [-9.02,-12.88]) {
    f.box(x,3.43,0.23,0.09,0.19,0.44,iron);
    f.box(x,3.44,0.46,0.12,0.12,0.04,white);
  }
  // Projecting sign visible obliquely on Fourth Avenue.
  for (const h of [4.9,8.12]) f.box(0.88,h,-12,1.76,0.075,0.09,iron);
  s.box(1.08,4.5,-12,1.16,3.95,0.18,toneOf("maroon"));
  for (const z of [-12.1,-11.9]) {
    f.box(1.08,4.92,z,0.8,3.19,0.038,toneOf("orangePaint"));
    f.box(1.08,4.68,z,1.42,0.41,0.05,iron);
  }
}

/** Kane Brown's upper terrace: orange lounge facing the covered bar, with a row of scalloped parasols. */
function kaneTerrace(lot: Lot, shell: Sculpt, detail: Sculpt): void {
  const at: V = [0, lot.height + 0.12, 0], s = shell.part(at), f = detail.part(at);
  const iron = toneOf("ink"), wood = toneOf("plank"), linen: Rgb = [0.94, 0.81, 0.64];
  const orange: Rgb = [0.88, 0.35, 0.12], red: Rgb = [0.9, 0.1, 0.065], reed: Rgb = [0.62, 0.48, 0.31];
  const stool = (x: number, z: number, turn = 0) => {
    const chair = f.part([x, 0, z], turn);
    chair.box(0, 0.71, 0, 0.44, 0.06, 0.42, reed);
    chair.box(0, 1.02, 0.2, 0.45, 0.045, 0.045, reed);
    chair.box(0, 0.29, -0.17, 0.37, 0.035, 0.035, iron);
    for (const dx of [-0.18, 0.18]) for (const dz of [-0.17, 0.17])
      chair.box(dx, 0, dz, 0.035, dz > 0 ? 1.04 : 0.72, 0.035, iron);
    for (const dx of [-0.09, 0, 0.09]) chair.box(dx, 0.77, 0.2, 0.027, 0.25, 0.03, reed);
  };

  // Low planters behind channel-backed seating, with marble coffee tables.
  for (const x of [-3.87, -8.63]) {
    s.box(x, 0, -0.77, 4.64, 1.08, 0.42, iron);
    s.box(x, 0, -1.3, 4.58, 0.44, 0.69, orange);
    s.box(x, 0.44, -1.055, 4.58, 0.6, 0.19, linen);
    for (let j = 0; j < 22; j++) {
      const dx = x - 2.19 + j * 0.208;
      f.box(dx, 0.45, -1.15, 0.12, 0.58, 0.044, orange);
      f.taper(dx, 1.08, -0.77, [0.28, 0.32], [0.09, 0.08], 0.22 + j % 3 * 0.07, j % 2 ? toneOf("green") : [0.53, 0.63, 0.24]);
    }
    for (const dx of [-1.05, 1.05]) {
      f.box(x + dx, 0.38, -2.18, 1.36, 0.055, 0.65, linen);
      for (const side of [-0.63, 0.63]) for (const dz of [-0.28, 0.28])
        f.box(x + dx + side, 0, -2.18 + dz, 0.034, 0.38, 0.034, iron);
    }
  }
  for (const x of [-0.96, -11.54]) {
    s.lathe(x, 0, -1.42, [[0.24, 0], [0.35, 0.16], [0.37, 0.72], [0, 0.72]], 10, linen);
    s.limb([[x, 0.7, -1.42, 0.087], [x, 2.47, -1.42, 0.06]], 6, wood);
    for (let j = 0; j < 11; j++) {
      const a = 2.4 * j, dx = Math.cos(a), dz = Math.sin(a), lift = (j % 3) * 0.25;
      s.limb([[x, 2.42, -1.42, 0.04], [x + dx * 0.48, 2.82 + lift, -1.42 + dz * 0.48, 0.18],
        [x + dx, 2.29 + lift, -1.42 + dz, 0.012]], 4, j % 2 ? toneOf("green") : [0.38, 0.54, 0.16], 0.32);
    }
  }

  const r = 1.36, half = r * Math.sin(Math.PI / 8), rim = r * Math.cos(Math.PI / 8);
  for (const x of [-1.84, -4.78, -7.72, -10.66]) {
    const z = -3.86;
    umbrella(s, f, x, 0, z, r, [1, 0.32, 0.16], [0.97, 0.23, 0.1]);
    f.box(x, 1, z, 1.28, 0.075, 0.78, linen);
    for (const dx of [-0.44, 0.44]) f.box(x + dx, 0, z, 0.065, 1, 0.065, iron);
    for (const side of [-1, 1]) stool(x + side * 0.94, z, side * Math.PI / 2);
    for (let j = 0; j < 8; j++) {
      const edge = f.part([x, B.umbrella.height - 0.42, z], j * Math.PI / 4 + Math.PI / 8);
      for (let k = 0; k < 4; k++) {
        const a = -half + k * half / 2, b = a + half / 2;
        const cloth: V[] = [[a, 0, rim], [b, 0, rim], [b, -0.09, rim], [(a+b)/2, -0.17, rim], [a, -0.09, rim]];
        edge.face(cloth, [0, 0, 0], red);
        edge.face(cloth, [0, 0, 2], red);
      }
    }
  }

  // Dark service recess under a timber soffit, amber bottle shelves and a stone bar top.
  s.box(-6.25, 0, -9.93, 10, 2.9, 0.14, iron);
  s.box(-6.25, 2.85, -6.89, 11.98, 0.16, 2.26, wood);
  for (const x of [-0.57, -11.93]) s.box(x, 0, -5.95, 0.24, 2.85, 0.24, iron);
  for (const x of [-3.04, -6.25, -9.46]) {
    f.box(x, 1.16, -9.82, 3.02, 1.53, 0.05, [0.34, 0.22, 0.15]);
    f.box(x, 2.47, -5.99, 0.26, 0.38, 0.31, iron);
    for (const y of [1.29, 1.97]) {
      f.box(x, y, -9.67, 3.05, 0.055, 0.33, wood);
      for (let i = 0; i < 11; i++) f.box(x - 1.38 + i * 0.27, y + 0.055, -9.63, 0.115, 0.23 + i % 3 * 0.055, 0.115, [reed, toneOf("green"), linen][i % 3]!);
    }
  }
  s.box(-6.25, 0, -7.79, 9.6, 1.04, 0.63, [0.09, 0.17, 0.12]);
  s.box(-6.25, 1.04, -7.75, 9.82, 0.1, 0.95, [0.19, 0.18, 0.18]);
  for (let i = 0; i < 10; i++) stool(-2.02 - 0.94 * i, -6.89);
}

function friendsOasis(lot: Lot, s: Sculpt, f: Sculpt): void {
  const silver = toneOf("roofTin"), blue: Rgb = [0.19,0.36,0.49], iron = toneOf("ink"), y = lot.height+0.12;
  // Fluted metal pier, spandrels and canopy over the two entrances.
  s.box(-1.14,11.7,-0.9,2.26,1.8,2.14,blue);
  for (let i=0; i<14; i++) f.box(-0.06-i*0.165,-0.26,0.23,0.069,13.76,0.065,blue);
  for (let i=0; i<98; i++) {
    const x = -2.38-i*0.168;
    f.box(x,10.23,0.23,0.061,1.49,0.055,blue);
    f.box(x,7.18,0.23,0.061,0.37,0.055,blue);
    f.box(x,3.77,1.22,0.061,0.56,0.055,blue);
  }
  for (let i=0;i<=8;i++) f.box(-2.32-i*2.0375,4.43,0.17,0.069,5.77,0.08,silver);
  for (let i=0;i<9;i++) f.box(-2.98-i*1.86,3.63,0.78,0.16,0.05,0.16,toneOf("trimCream"));

  // Setback lounge overlooking the terrace.
  s.box(-10.5,y,-10.91,14,2.86,0.16,iron);
  for (let i=0;i<9;i++) {
    const x = -4.32-1.55*i;
    s.box(x,y+0.12,-10.8,1.45,2.56,0.09,[0.18,0.24,0.28]);
    f.box(x+0.75,y,-10.72,0.057,2.85,0.065,silver);
  }
  s.box(-10.5,y+2.86,-10.37,14.3,0.19,1.32,blue);
  for (const x of [-4,-9.5,-15]) {
    const z = x === -9.5 ? -7.5 : -4.65;
    s.box(x,y,z,0.8,0.58,0.8,iron);
    f.box(x,y+0.56,z,0.84,0.06,0.84,toneOf("blue"));
    s.limb([[x,y+0.55,z,0.14],[x+0.12,y+2,z,0.095],[x,y+3.1,z,0.09]],7,toneOf("plank"));
    for (let i=0;i<11;i++) {
      const a = i*2.4+x, dx = Math.cos(a), dz = Math.sin(a), lift = i%3*0.33;
      s.limb([[x,y+3,z,0.035],[x+dx*0.53,y+3.55+lift,z+dz*0.53,0.19],
        [x+dx*1.08,y+3.37+lift,z+dz*1.08,0.16],[x+dx*1.49,y+2.55+lift,z+dz*1.49,0.012]],4,i%2 ? toneOf("teal") : toneOf("green"),0.35);
    }
  }
  for (const x of [-2,-6.5,-12.5,-17]) {
    s.box(x,y,-6,0.1,1.02,0.1,iron);
    f.box(x,y+1.02,-6,0.92,0.075,0.92,toneOf("plank"));
    for (const d of [-0.74,0.74]) {
      f.box(x,y,-6+d,0.09,0.73,0.09,iron);
      f.box(x,y+0.73,-6+d,0.39,0.08,0.39,blue);
    }
  }
}

function acmeCorner(lot: Lot, s: Sculpt, f: Sculpt): void {
  const iron = toneOf("ink"), white = toneOf("trimWhite"), red = toneOf("awningRed"), wood = toneOf("plank");
  // The cladding cutouts are rectangular. Keep white paint behind the curved heads.
  for (const w of lot.windows) f.box(-w.x,w.y-0.13,0.009,w.w+0.26,w.h+0.26,0.008,toneOf("white"));
  for (const h of [8.02,11.65,12.05]) f.box(-0.92,h,0.73,0.1,0.09,1.46,iron);
  f.box(-0.92,11.86,1.13,0.06,0.34,0.07,iron);
  // Painted checks continue around the corner above the side entrance.
  for (const start of [0,13.92]) for (let i=0;i<3;i++) for (let j=0;j<23;j++) {
    f.box(-start-0.18-i*0.36,0.36*j,0.08,0.36,0.36,0.026,(i+j)%2 ? red : white);
  }
  for (let i=0;i<36;i++) for (let j=0;j<3;j++) {
    f.box(0.08,3.72+j*0.29,-0.165-0.33*i,0.026,0.29,0.33,(i+j)%2 ? white : red);
  }
  for (const x of [-3,-12]) {
    f.box(x,4.12,0.17,0.36,0.21,0.27,iron);
    f.box(x,4.1,0.25,0.25,0.07,0.16,white);
  }
  // Two low risers from First Avenue, with iron returns clear of the door.
  for (let i=0;i<2;i++) s.box(0.38+0.18*i,-0.52,-10,0.76+0.36*i,0.52-0.18*i,2.56,toneOf("stone"));
  for (const z of [-8.78,-11.22]) {
    f.limb([[0.23,-0.06,z,0.035],[0.23,0.93,z,0.035],[0.68,0.93,z,0.035],[1.25,0.59,z,0.035],[1.25,-0.47,z,0.035]],6,iron);
  }
  const y = lot.height+0.12;
  s.box(-5,y+3.18,-16.5,9.8,0.16,17,white);
  for (const x of [-0.59,-9.48]) {
    s.box(x,y+3,-16.5,0.16,0.18,17,iron);
    for (const z of [-8.3,-12.4,-16.5,-20.6,-24.7]) s.box(x,y,z,0.12,3,0.12,iron);
  }
  for (const z of [-8.3,-12.4,-16.5,-20.6,-24.7]) f.box(-5,y+3.02,z,8.85,0.14,0.12,iron);
  for (const x of [-2.5,-7,-12]) for (const z of [-5,-10,-15,-20]) {
    s.box(x,y+0.88,z,1.95,0.08,0.88,wood);
    for (const dx of [-0.68,0.68]) f.box(x+dx,y,z,0.1,0.88,0.66,iron);
    for (const dz of [-0.78,0.78]) {
      f.box(x,y+0.51,z+dz,1.92,0.08,0.35,wood);
      for (const dx of [-0.68,0.68]) f.box(x+dx,y,z+dz,0.1,0.51,0.29,iron);
    }
  }
}

function ajTerrace(lot: Lot, s: Sculpt, f: Sculpt): void {
  const y = lot.height + 0.12, wood = toneOf("plank"), iron = toneOf("ink"), tin = toneOf("roofTin");
  const stool = (x: number, z: number) => {
    for (const dx of [-0.18, 0.18]) f.box(x+dx,y,z,0.045,0.74,0.38,iron);
    f.box(x,y+0.73,z,0.44,0.06,0.4,wood);
    for (const dy of [0.81,0.93,1.05]) f.box(x,y+dy,z+0.2,0.44,0.095,0.05,wood);
  };
  // Corrugated service wall, timber bar and projecting rafters.
  for (let i = 0; i < 71; i++) f.box(-0.15-i*0.2,y,-10.96,0.07,4.15,0.1,tin);
  s.box(-5,y,-10.77,7,3.2,0.14,toneOf("trimCream"));
  s.box(-5,y,-8.8,6.7,1,0.55,wood);
  s.box(-5,y+1,-8.8,7,0.12,0.83,iron);
  s.box(-5,y+3.13,-9.63,7.5,0.1,2.74,tin);
  for (const x of [-1.65,-8.35]) s.box(x,y,-8.65,0.18,2.91,0.18,wood);
  s.box(-5,y+2.72,-8.65,7.42,0.26,0.2,wood);
  for (let i = 0; i < 12; i++) f.box(-1.37-0.66*i,y+2.98,-9.49,0.11,0.15,3,wood);
  f.box(-5,y+1.38,-10.66,1.58,0.88,0.1,iron);
  for (const x of [-2.67,-7.33]) for (const dy of [1.13,1.89]) f.box(x,y+dy,-10.55,1.72,0.07,0.34,wood);
  for (let i = 0; i < 7; i++) stool(-2.3-i*0.9,-7.95);
  for (const x of [-3,-7,-11]) {
    s.box(x,y+0.93,-1.03,3.82,0.08,0.44,wood);
    for (const dx of [-1,0,1]) stool(x+dx,-1.55);
  }
  for (const x of [-3,-11]) {
    s.box(x,y+0.95,-4.5,1.32,0.07,0.86,wood);
    for (const dx of [-0.46,0.46]) {
      f.box(x+dx,y,-4.5,0.07,0.95,0.52,iron);
      stool(x+dx,-3.8);
    }
  }
  for (const z of [-2.6,-6.6]) {
    for (const x of [-0.48,-13.82]) f.box(x,y,z,0.055,3.54,0.055,iron);
    const cable = Array.from({length: 17}, (_, i) => {
      const x = -0.48-13.34*i/16, h = y+3.54-0.44*Math.sin(i*Math.PI/16);
      if (i % 2) f.box(x,h-0.12,z,0.085,0.12,0.085,toneOf("trimCream"));
      return [x,h,z,0.014] as const;
    });
    f.limb(cable,4,iron);
  }
}

// Five ringed stars, the marquee stays and a menu board off the door approach.
function laylaFrontage(f: Sculpt): void {
  const iron = toneOf("ink"), steel = toneOf("steel");
  for (let i = 0; i < 5; i++) {
    const x = -1.11 - i * 1.02, y = 8.44;
    const point = (a: number, r: number): V => [x+r*Math.cos(a),y+r*Math.sin(a),0.14];
    f.limb(Array.from({ length: 17 }, (_, k) => [...point(k*Math.PI/8,0.31),0.024] as const), 4, iron);
    for (let k = 0; k < 10; k++) {
      const a = Math.PI/2 + k*Math.PI/5;
      f.face([[x,y,0.205],point(a,k%2 ? 0.12 : 0.305),point(a+Math.PI/5,k%2 ? 0.305 : 0.12)], [x,y,0],k%2 ? steel : iron);
    }
  }
  for (const x of [-0.93,-5.37]) f.limb([[x,4.77,1.38,0.022],[x,5.62,0.12,0.022]],5,iron);
  const board = f.part([-4.93,0,0.75],-0.34);
  board.box(0,0.08,0,0.62,0.95,0.07,toneOf("teal"));
  board.box(0,0.19,0.04,0.49,0.68,0.025,toneOf("trimCream"));
  for (const dx of [-0.27,0.27]) board.limb([[dx,-0.15,-0.42,0.038],[dx,1.04,0,0.038],[dx,-0.15,0.06,0.038]],4,iron);
  for (const h of [0.38,0.5,0.72]) board.box(0,h,0.06,0.34,0.05,0.018,toneOf(h > 0.6 ? "awningRed" : "teal"));
}

/** Nudie's open deck, looking back at the covered bar from Broadway. */
function nudiesTerrace(lot: Lot, solid: Sculpt, detail: Sculpt): void {
  // Sidewalk menu boards flank the entrance mat.
  for (const x of [-2.12,-5.58]) {
    detail.box(x,0.08,0.79,0.59,0.87,0.085,toneOf("trimWhite"));
    detail.box(x,0.15,0.84,0.5,0.73,0.03,toneOf("ink"));
    for (const dx of [-0.25,0.25]) detail.limb([[x+dx,-0.12,0.37,0.038],[x+dx,0.94,0.78,0.038],[x+dx,-0.12,0.86,0.038]],4,toneOf("steel"));
    for (const y of [0.38,0.47,0.56,0.76]) detail.box(x,y,0.86,0.36,0.032,0.014,toneOf(y > 0.7 ? "gold" : "trimCream"));
  }
  const s = solid.part([0,11.42,0]), f = detail.part([0,11.42,0]);
  const tin: Rgb = [0.51,0.49,0.46], silver: Rgb = [0.65,0.63,0.59], oak: Rgb = [0.7,0.48,0.28];
  const iron = toneOf("ink"), planks: Rgb = [0.56,0.46,0.39], screen: Rgb = [0.09,0.13,0.17];
  // Flat strips keep the alternating grain and seams without modelling six sides per board.
  const pitch = 0.875;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 13; j++) for (let k = 0; k < 5; k++) {
    const across = (i+j)%2 === 0, x = -0.3-i*pitch-(across ? k*pitch/5 : 0), z = -0.6-j*pitch-(across ? 0 : k*pitch/5);
    const w = (across ? pitch/5 : pitch)-0.012, d = (across ? pitch : pitch/5)-0.012;
    f.face([[x,0.014,z],[x-w,0.014,z],[x-w,0.014,z-d],[x,0.014,z-d]], [x,-1,z], shade(planks,(across ? 0.9 : 1.04)+((i+2*j+3*k)%5)*0.025));
  }
  function stool(x: number, z: number): void {
    f.box(x,0.71,z,0.37,0.055,0.37,silver);
    for (const dx of [-1,1]) {
      f.box(x+dx*0.17,0.27,z,0.023,0.025,0.36,tin);
      f.box(x,0.27,z+dx*0.17,0.36,0.025,0.023,tin);
      for (const dz of [-1,1]) f.limb([[x+dx*0.205,0,z+dz*0.205,0.025],[x+dx*0.13,0.72,z+dz*0.13,0.025]],4,silver);
    }
  }
  // The local positive z face of each ribbed metal panel looks in toward the deck.
  function counter(at: V, turn: number, length: number, height: number): void {
    const wall = s.part(at,turn), ribs = f.part(at,turn), n = Math.round(length/0.105);
    wall.box(0,0,0,length,height,0.09,tin);
    for (let i = 0; i < n; i++) ribs.box(((i+0.5)/n-0.5)*length,0,0.05,0.035,height,0.04,silver);
    wall.box(0,height,0.12,length,0.075,0.42,oak);
  }
  counter([-3.8,0,-0.67],Math.PI,6.96,1.04);
  for (const x of [-1.65,-2.56,-5.04,-5.95]) stool(x,-1.36);
  for (const side of [-1,1]) {
    counter([-3.8+side*3.41,0,-6.37],-side*Math.PI/2,11.16,1.04);
    for (const z of [-2.5,-4.9,-5.85,-7.8,-8.7]) stool(-3.8+side*2.75,z);
  }
  for (const u of lot.ops) if (u.k === "umbrella") {
    const x = -u.x, z = -u.back;
    s.box(x,1,z,0.92,0.075,0.92,oak);
    f.box(x,0,z,0.09,1,0.09,iron);
    f.box(x,0,z,0.54,0.046,0.54,iron);
    for (const dz of [-0.76,0.76]) stool(x,z+dz);
  }
  // Ribbed back bar with timber trim, two monitors, bottle shelf and pendant lights.
  counter([-3.8,0,-11.91],0,6.68,3.31);
  counter([-3.8,0,-10.12],0,5.22,1.01);
  s.box(-3.8,1.08,-10.12,5.32,0.065,0.72,iron);
  s.box(-3.8,1,-11.61,6.66,0.1,0.58,oak);
  s.box(-3.8,3.32,-10.49,6.83,0.15,3.02,iron);
  for (let i = 0; i < 6; i++) stool(-1.7-i*0.84,-9.36);
  for (const x of [-1.68,-5.92]) {
    s.box(x,1.68,-11.76,1.68,0.96,0.12,iron);
    f.box(x,1.73,-11.68,1.58,0.86,0.05,screen);
  }
  for (const x of [-0.6,-2.89,-4.71,-7]) {
    s.box(x,0,-11.74,0.095,3.33,0.13,oak);
    f.box(x,1.9,-11.62,0.105,0.19,0.1,toneOf("gold"));
    if (x === -0.6 || x === -7) f.box(x,0,-9.1,0.082,3.34,0.082,iron);
  }
  for (let i = 0; i < 4; i++) {
    const x = -1.46-i*1.56;
    f.box(x,2.8,-10.14,0.028,0.52,0.028,iron);
    f.lathe(x,2.66,-10.14,[[0.17,0],[0.045,0.16]],8,iron);
    f.ball(x,2.66,-10.14,0.078,0.092,0.078,toneOf("trimCream"),6);
  }
  const bottles = [toneOf("green"),oak,toneOf("copperRed"),toneOf("trimCream")];
  for (let i = 0; i < 34; i++) {
    const x = -0.84-0.18*i, h = 0.16+0.04*(i%3), color = bottles[i%4]!;
    f.box(x,1.1,-11.49,0.1,h,0.1,color);
    f.box(x,1.1+h,-11.49,0.044,0.085,0.044,color);
  }
}

/** Looking out from the music room, the booths run along the right wall. */
function casaTerrace(lot: Lot, solid: Sculpt, detail: Sculpt): void {
  // Low guards below the pink transoms, visible from the street.
  for (const w of lot.windows.filter(w => w.y === 5 && !w.deep)) {
    detail.box(-w.x, w.y + 0.67, 0.24, w.w, 0.055, 0.06, toneOf("ink"));
    for (let i = -6; i <= 6; i++)
      detail.box(-w.x + i * 0.15, w.y, 0.24, 0.025, 0.67, 0.025, toneOf("ink"));
  }
  // The edge of the projecting kettle sign is visible head-on from Broadway.
  const ring = lot.signs.find(sign => sign.art === "candyBlade");
  if (ring && ring.blade !== undefined) {
    const radius = ring.w * 0.47, center = ring.blade + ring.w / 2;
    solid.limb(Array.from({ length: 33 }, (_, i): [number, number, number, number] => {
      const a = i * Math.PI / 16;
      return [-ring.x, ring.y + ring.h / 2 + radius * Math.sin(a), center + radius * Math.cos(a), 0.06];
    }), 6, toneOf("steel"));
  }
  const s = solid.part([0,9.72,0]), f = detail.part([0,9.72,0]);
  const navy: Rgb = [0.13,0.2,0.31], piping: Rgb = [0.32,0.44,0.58], iron = toneOf("ink"), wood = toneOf("deckWood");
  for (const z of [-4.25,-6.98]) {
    s.box(-0.83,0,z,0.9,0.46,2.62,navy);
    s.box(-0.51,0.46,z,0.24,0.61,2.62,navy);
    f.box(-0.52,1.07,z,0.26,0.035,2.62,piping);
    for (let i = 0; i < 9; i++) f.box(-0.64,0.66+i%2*0.17,z-1.12+i*0.28,0.03,0.04,0.04,piping);
    s.box(-1.99,0.52,z,0.82,0.075,1.2,wood);
    for (const dz of [-0.48,0.48]) f.box(-1.99,0,z+dz,0.62,0.52,0.06,iron);
  }
  s.box(-4.3,1.03,-0.91,7.98,0.08,0.44,wood);
  for (let i = 0; i < 32; i++) f.box(-0.42-i*0.25,0,-0.7,0.03,1.03,0.03,iron);
  function chair(x: number, z: number): void {
    f.box(x,0.69,z,0.41,0.06,0.41,navy);
    f.box(x,0.75,z-0.2,0.41,0.37,0.05,navy);
    for (const dx of [-0.17,0.17]) for (const dz of [-0.17,0.17]) f.box(x+dx,0,z+dz,0.035,dz < 0 ? 1.13 : 0.69,0.035,wood);
  }
  for (const x of [1.04,2.69,5.76,7.39]) chair(-x,-1.56);
  for (const u of lot.ops) if (u.k === "umbrella") {
    const x = -u.x, z = -u.back;
    s.box(x,1,z,1.46,0.07,0.77,wood);
    for (const dx of [-0.48,0.48]) {
      f.box(x+dx,0,z,0.08,1,0.08,iron);
      chair(x+dx,z-0.78);
    }
    // Two-tone fringe follows each of the eight straight canopy edges.
    const fringe = f.part([x,B.umbrella.height-0.42,z]);
    for (let j = 0; j < 8; j++) {
      const edge = fringe.part([0,0,0],j*Math.PI/4+Math.PI/8);
      edge.box(0,-0.108,u.r*Math.cos(Math.PI/8),2*u.r*Math.sin(Math.PI/8),0.11,0.026,toneOf("rose"));
      for (let k = -2; k <= 2; k++) edge.box(k*0.21,-0.156,u.r*Math.cos(Math.PI/8),0.11,0.05,0.026,toneOf("trimCream"));
    }
  }
  for (const x of [-1,-7.6]) s.box(x,3.91,-9.23,0.65,0.48,0.43,iron);
  f.box(-4.3,4.53,-9.28,8.58,0.04,0.06,iron);
  for (let i = 0; i < 19; i++) f.box(-0.25-0.45*i,4.43,-9.28,0.067,0.1,0.067,toneOf("rose"));
}

// Whiskey Row's pale tiled terrace, mushroom heaters and high tables.
function whiskeyPatio(detail: Sculpt): void {
  const f = detail.part([0,17.12,0]), iron = toneOf("ink"), silver = toneOf("roofTin"), grout = toneOf("steel");
  for (let i = 1; i < 18; i++) f.box(-0.45-i*0.8,0,-4.55,0.014,0.006,8,grout);
  for (let i = 1; i < 10; i++) f.box(-7.65,0,-0.55-i*0.8,14.4,0.006,0.014,grout);
  for (let i = 1; i < 72; i++) f.box(-0.45-i*0.2,0,-0.55,0.025,0.94,0.025,iron);
  for (const x of [-0.45,-14.85]) for (let i = 1; i < 40; i++) f.box(x,0,-0.55-i*0.2,0.025,0.94,0.025,iron);
  for (const z of [-1.85,-5.65]) {
    for (const x of [-2.1,-7.65,-13.2]) {
      f.lathe(x,0,z,[[0.25,0],[0.22,0.61],[0.05,0.7],[0.05,1.75],[0.15,1.78],[0.23,2.04]],8,iron);
      f.lathe(x,2.04,z,[[0,0],[0.56,0],[0.56,0.035],[0.17,0.16],[0,0.16]],12,silver);
    }
    for (const x of [-4.85,-10.45]) {
      f.box(x,1.05,z,1,0.06,1,iron);
      for (const side of [-1,1]) {
        f.box(x+side*0.8,0.73,z,0.37,0.05,0.37,iron);
        for (const leg of [-1,1]) {
          f.box(x+side*0.42,0,z+leg*0.42,0.04,1.05,0.04,iron);
          for (const dx of [-0.15,0.15]) f.box(x+side*0.8+dx,0,z+leg*0.15,0.024,0.73,0.024,iron);
        }
      }
    }
  }
}

/** The Lookout. Slatted shade on the west, open counter along Broadway and a glazed bar wrapping onto Third. */
function lookout(s: Sculpt, f: Sculpt): void {
  const iron = toneOf("ink"), timber = toneOf("deckWood"), seat = toneOf("steel"), aqua: Rgb = [0.15,0.6,0.58];
  const oak: Rgb = [0.72,0.56,0.37], strip: Rgb = [0.78,0.88,1];
  for (const sign of [-1,1]) {
    const x = -14.42 + sign * 1.23;
    f.limb([[x,1.38,0.12,0.037],[x,0.87,1.18,0.037]], 8, iron);
    for (const i of [0,1]) f.box(x, 0.04, 0.12 + i * 1.06, 0.07, 1.34 - i * 0.51, 0.07, iron);
  }
  const deck = s.part([0,19.6,0]), trim = f.part([0,19.6,0]);
  // Projecting canopy with a light strip at its outer edge.
  deck.box(-7.15,3.6,-10.65,13.9,0.22,1.52,iron);
  deck.box(-13.34,3.6,-17.1,1.52,0.22,11.36,iron);
  trim.box(-7.15,3.71,-9.86,13.92,0.09,0.06,strip);
  trim.box(-14.13,3.71,-16.35,0.06,0.09,12.95,strip);
  for (const x of [-1.1,-7.4]) for (const z of [-4.8,-9.7]) {
    deck.box(x,0.12,z,0.11,3.02,0.11,iron);
    deck.box(x,0.12,z,0.65,0.36,0.65,aqua);
  }
  for (const x of [-1.1,-7.4]) deck.box(x,3.03,-7.25,0.13,0.14,5.25,iron);
  for (let i=0; i<31; i++) trim.box(-4.25,3.16,-4.7-i*0.17,6.67,0.09,0.094,timber);
  for (const z of [-5.08,-9.32]) {
    deck.box(-4.25,0.15,z,3.7,0.44,0.85,seat);
    deck.box(-4.25,0.55,z + (z < -7 ? -0.38 : 0.38),3.7,0.52,0.1,iron);
  }
  for (const x of [-3.16,-5.35]) {
    trim.box(x,0.12,-7.2,0.83,0.44,0.7,timber);
    deck.box(x,0.56,-7.2,1.48,0.1,1.24,oak);
  }
  deck.box(-9,1.04,-1.13,16.8,0.1,0.55,oak);
  for (let i=0;i<14;i++) {
    const x = -1.2-i*1.19;
    trim.box(x,0.1,-1.86,0.09,0.69,0.09,iron);
    trim.box(x,0.79,-1.86,0.44,0.07,0.44,seat);
  }
  for (const z of [-12,-16,-20]) {
    deck.box(-15.7,0.12,z,0.16,0.96,0.16,iron);
    deck.box(-15.7,1.08,z,1.25,0.095,1.25,oak);
  }
}

/** The bank's cornice and divided transom follow the quarter-circle on the map. */
function bankCorner(lot: Lot, s: Sculpt, f: Sculpt): void {
  const r = lot.frontLeftRadius!, stone = toneOf("stone"), pale = shade(stone, 1.12), dark = toneOf("ink");
  const glass: Rgb = [0.29, 0.34, 0.39], gold = toneOf("brass");
  const center: V = [-r, 0, -r];
  const bands = [
    [6.25, 0.17, 0.39], [6.42, 0.5, 0.18], [6.92, 0.51, 0.29], [7.43, 0.14, 0.5],
    [7.57, 0.19, 0.61], [7.76, 1.14, 0.15], [8.9, 0.14, 0.34],
  ] as const;
  // Straight runs of the colonnade end at the two tangent points.
  for (const side of [false, true]) {
    const face = side ? s.part([0, 0, 0], Math.PI / 2) : s, m = side ? 1 : -1;
    const span = (side ? lot.depth : width(lot)) - r, mid = m * (r + span / 2);
    for (const [y,h,out] of bands) face.box(mid, y, 0, span, h, out * 2, y === 7.43 ? shade(stone, 0.72) : pale);
    face.box(mid, -0.46, 0, span, 1.57, 0.3, stone);
    const bays = side ? 4 : 3, pitch = (span - 0.3) / bays;
    for (let i = 0; i <= bays; i++) {
      const x = m * (r + i * pitch);
      face.box(x, -0.28, 0.11, 0.82, 1.63, 0.65, stone);
      face.lathe(x, 1.35, 0.1, [[0.42,0],[0.42,0.13],[0.32,0.25],[0.28,4.54],[0.38,4.65],[0.38,4.78]], 24, pale, 0.81);
      face.box(x, 6.12, 0.1, 0.87, 0.18, 0.79, pale);
      if (i === 0 || i === bays) continue;
      face.box(x, 8.14, 0.164, 1.08, 0.36, 0.04, shade(stone, 0.45));
      for (let k = -2; k <= 2; k++) face.box(x + 0.19 * k, 8.14, 0.2, 0.055, 0.36, 0.05, pale);
    }
  }
  const curve = s.part(center), arc = Math.PI / 16;
  for (let i = 0; i < 8; i++) {
    const angle = (i + 0.5) * arc, panel = curve.part([0,0,0], angle);
    const d = r * Math.cos(arc / 2), w = 2 * r * Math.sin(arc / 2);
    for (const [y,h,out] of bands) {
      const edge = (a: number, radius: number): V => [Math.sin(a) * radius, y, Math.cos(a) * radius];
      const a = i * arc, b = a + arc;
      const ring = [edge(a,r-0.18), edge(b,r-0.18), edge(b,r+out), edge(a,r+out)];
      curve.prism(ring, ring.map(([x,y,z]): V => [x,y+h,z]), y === 7.43 ? shade(stone, 0.72) : pale);
    }
    panel.box(0, 0, d + 0.04, w + 0.02, 6.25, 0.14, dark);
    panel.box(0, 3.48, d + 0.12, w - 0.055, 2.64, 0.05, glass);
    for (const y of [4.12, 4.79, 5.46]) panel.box(0, y, d + 0.155, w, 0.065, 0.04, dark);
    panel.box(0, 3.22, d + 0.17, w + 0.06, 0.21, 0.21, dark);
    if (i < 2 || i > 5) panel.box(0, -0.1, d + 0.12, w + 0.03, 3.32, 0.2, pale);
    else {
      panel.box(0, 0.89, d + 0.13, w - 0.06, 2.23, 0.05, glass);
      panel.box(0, 0.74, d + 0.14, w, 0.31, 0.08, dark);
    }
  }
  const entry = f.part(center, Math.PI / 4);
  for (const side of [-1, 1]) {
    entry.box(side * 0.12, 1.55, r + 0.22, 0.045, 0.5, 0.06, gold);
    const x = side * 1.47;
    entry.limb([[x,1.66,r+0.09,0.036],[x,0.97,r+1.45,0.036]], 6, dark);
    for (const t of [0,1]) entry.box(x, 0.05, r + 0.09 + t * 1.36, 0.06, 1.61 - t * 0.69, 0.06, dark);
  }
  // Hydrant on the Third Avenue curb, clear of the corner steps.
  const red = toneOf("awningRed");
  f.lathe(2.21, 0, -7.7, [[0.17,0],[0.17,0.19],[0.12,0.2],[0.12,0.63],[0.17,0.65],[0.17,0.7],[0.08,0.8],[0,0.8]], 10, red);
  f.limb([[2.21,0.48,-7.93,0.08],[2.21,0.48,-7.47,0.08]], 8, red);
  // Timber soffits and steel outriggers frame the terrace on two sides.
  for (const side of [false, true]) {
    const bar = side ? f.part([-7.6,0,0], Math.PI / 2) : f.part([0,0,-10]);
    const length = side ? 10 : 7.6, m = side ? 1 : -1;
    bar.box(m * length / 2, 12.94, 0.67, length, 0.15, 1.41, toneOf("deckWood"));
    bar.box(m * length / 2, 12.95, 1.4, length, 0.17, 0.08, dark);
    for (let i = 0; i <= (side ? 3 : 2); i++) {
      const x = m * (0.24 + (length - 0.48) * i / (side ? 3 : 2));
      bar.limb([[x,12.25,0,0.056],[x,12.94,1.19,0.056]], 5, dark);
    }
  }
}

/** Fourth and Broadway. Both bays above the angled entrance project over the sidewalk. */
function centralCorner(lot: Lot, s: Sculpt, f: Sculpt): void {
  const [dx, back] = lot.frontRightCut!, span = Math.hypot(dx, back);
  const center: V = [dx / 2 - width(lot), 0, -back / 2], yaw = -Math.atan2(back, dx);
  const wall = s.part(center, yaw), detail = f.part(center, yaw);
  const iron = toneOf("ink"), brick = toneOf("orange"), glass: Rgb = [0.39, 0.43, 0.46];
  for (const sign of [-1, 1]) {
    wall.box(sign * (span / 2 - 0.27), 0, 0.12, 0.55, 11.8, 0.35, brick);
    wall.box(sign * 2.39, 0, 0.24, 0.3, 11.8, 0.56, brick);
  }
  wall.box(0, 11.8, 0.08, span + 0.1, 1.62, 0.24, iron);
  for (const y of [11.8, 13.34]) wall.box(0, y, 0.2, span + 0.36, 0.21, 0.58, iron);
  // Dark inset glazing and a divided pair of doors under the transom.
  wall.box(0, -0.15, 0.06, 4.4, 3.54, 0.16, iron);
  for (const x of [-1.6, -0.54, 0.54, 1.6]) {
    detail.box(x, 0.22, 0.15, 0.99, 2.42, 0.05, glass);
    detail.box(x, 2.73, 0.15, 0.99, 0.56, 0.05, toneOf("steel"));
  }
  for (const x of [-0.13, 0.13]) detail.box(x, 0.85, 0.22, 0.046, 0.64, 0.09, toneOf("brass"));
  for (const y of [4.75, 8.9]) {
    const h = y < 8 ? 3.4 : 2.8;
    wall.box(0, y, 0.07, 4.38, h, 0.18, iron);
    for (const x of [-1.4, 0, 1.4]) detail.box(x, y + 0.12, 0.17, 1.33, h - 0.65, 0.06, glass);
    for (const x of [-1.4, 0, 1.4]) detail.box(x, y + h - 0.45, 0.17, 1.33, 0.36, 0.06, toneOf("steel"));
    wall.box(0, y, 0.48, 4.58, 0.12, 1.02, iron);
    detail.box(0, y + 1.05, 0.96, 4.58, 0.06, 0.06, iron);
    for (let i = -14; i <= 14; i++) detail.box(i * 0.16, y + 0.12, 0.96, 0.035, 0.94, 0.035, iron);
    for (const x of [-2.24, 2.24]) {
      detail.box(x, y + 1.05, 0.5, 0.05, 0.06, 0.96, iron);
      for (let i = 1; i < 6; i++) detail.box(x, y + 0.12, i * 0.16, 0.035, 0.94, 0.035, iron);
    }
  }
}

// Cloth follows the pole along its hoist, then folds away from it in four short panels.
function fiddleFront(s: Sculpt, f: Sculpt): void {
  // The striped flag hangs vertically beside the entry, under the valance.
  for (let i = 0; i < 13; i++) {
    const x = -3.28 - i * 0.057, z = 0.43 + 0.038 * Math.sin(i * 0.8);
    f.box(x, 1.94, z, 0.059, 1.3, 0.046, toneOf(i % 2 ? "trimWhite" : "awningRed"));
    if (i < 7) f.box(x, 2.65, z+0.035, 0.059, 0.59, 0.04, toneOf("navy"));
  }
  for (const x of [-0.38, -7.32]) s.box(x, 9.7, -12.86, 0.09, 3.61, 0.09, toneOf("ink"));
}

/** The east hall's shallow brick heads follow the glass, including the round center pair. */
function luckyAnnexFront(lot: Lot, f: Sculpt): void {
  const iron = toneOf("ink"), brick = toneOf("brown");
  for (const w of lot.windows) {
    if (!w.arch) continue;
    const rise = w.arch, spring = w.y + w.h - rise;
    const edge = (angle: number, offset: number): V =>
      [-w.x + (w.w/2 + offset)*Math.cos(angle), spring + (rise + offset)*Math.sin(angle), 0.085];
    for (let i = 0; i < 22; i++) {
      const a = i*Math.PI/22, b = (i+0.94)*Math.PI/22;
      f.face([edge(a,0), edge(b,0), edge(b,0.18), edge(a,0.18)], [-w.x,spring,0], shade(brick, 0.92 + 0.14*(i%3)));
    }
    if (w.y > 5) continue;
    for (const side of [-1,1]) f.box(-w.x + side*(w.w/2-0.04), w.y, 0.135, 0.048, 0.9, 0.09, iron);
    for (let i = 1; i <= 5; i++) f.box(-w.x, w.y + i*0.17, 0.17, w.w, i === 5 ? 0.055 : 0.033, 0.04, iron);
    f.box(-w.x, w.y + 2.24, 0.065, 0.04, 0.46, 0.04, iron);
  }
  for (let group = 0; group < 8; group++) for (let i = 0; i < 4; i++) {
    f.box(-0.4 - group*1.4 - i*0.2, 3.76, 0.31, 0.075, 0.08, 0.07, iron);
  }
}

/** At 320 Broadway, the painted brick steps out every other course along each jamb. */
function bootBarnWestFront(lot: Lot, f: Sculpt): void {
  const red = toneOf("redPaint"), shadow = toneOf("maroon");
  for (const w of lot.windows) {
    if (w.y < 5) continue;
    const x = -w.x, top = w.y + w.h, course = w.h / 12;
    f.box(x, w.y - 0.13, 0.08, w.w + 0.55, 0.13, 0.18, red);
    f.box(x, top, 0.055, w.w + 0.49, 0.12, 0.13, red);
    f.box(x, top + 0.12, 0.075, w.w + 0.63, 0.11, 0.17, red);
    for (const side of [-1, 1]) {
      const edge = x + side * w.w / 2;
      f.box(edge + side * 0.08, w.y, 0.04, 0.16, w.h, 0.1, red);
      for (let i = 1; i < 12; i += 2) {
        f.box(edge + side * 0.2, w.y + i * course, 0.045, 0.08, course, 0.11, red);
      }
    }
    if (w.y < 8) {
      for (const dx of [-0.3, -0.1, 0.1, 0.3]) {
        f.box(x + dx, top + 0.41, 0.012, 0.09, 0.78, 0.03, shadow);
        f.box(x + dx + 0.06, top + 0.41, 0.025, 0.03, 0.78, 0.06, red);
      }
    }
  }
}

function bigTimeEntry(f: Sculpt): void {
  const red = toneOf("awningRed"), cream = toneOf("trimCream"), iron = toneOf("ink");
  f.box(-3.15, 0.025, -0.45, 1.86, 0.025, 1.13, iron);
  f.box(-3.15, 2.81, -0.52, 2.94, 0.05, 1.34, toneOf("wood"));
  for (const side of [-1, 1]) {
    const jamb = -3.15 + side * 1.44, display = -3.15 + side * 2.29;
    f.box(jamb, 0, -0.57, 0.08, 0.55, 1.23, red);
    f.box(jamb, 0.55, -0.57, 0.08, 2.26, 1.23, cream);
    f.box(jamb-side*0.05, 0.63, -0.58, 0.03, 2.1, 1, toneOf("slate"));
    f.box(jamb-side*0.05, 0.12, -0.58, 0.03, 0.32, 1, cream);
    f.box(jamb-side*0.07, 0.16, -0.58, 0.025, 0.24, 0.9, red);
    f.box(-3.15+side*1.12, 0, -1.14, 0.59, 2.81, 0.08, red);
    f.box(-3.15+side*1.12, 0.58, -1.08, 0.48, 2.12, 0.06, toneOf("slate"));
    f.box(jamb, 3.27, 0.35, 0.14, 0.12, 0.14, iron);
    f.box(jamb, 3.26, 0.41, 0.1, 0.04, 0.06, cream);
    // Western hats and short rows of boots in the display bays.
    for (const y of [0.63, 1.31, 1.99]) f.box(display, y, 0.12, 1.18, 0.04, 0.2, toneOf("wood"));
    for (const dx of [-0.29, 0.29]) {
      f.lathe(display+dx, 2.03, 0.18, [[0,0],[0.23,0.03],[0.13,0.045],[0.11,0.17],[0,0.16]], 10, dx*side > 0 ? cream : toneOf("tan"));
      for (const y of [0.67, 1.35]) {
        const leather = y < 1 ? toneOf("brown") : dx*side > 0 ? toneOf("brass") : iron;
        f.box(display+dx, y, 0.16, 0.16, 0.41, 0.13, leather);
        f.box(display+dx-side*0.08, y, 0.16, 0.3, 0.12, 0.14, leather);
        f.box(display+dx, y+0.36, 0.16, 0.18, 0.025, 0.15, cream);
      }
    }
  }
}

/** Exposed brick in the white stucco at 416 Broadway. The left jambs turn into the doorway. */
function jacksFront(s: Sculpt, f: Sculpt): void {
  const mortar: Rgb = [0.26, 0.21, 0.18], clay: Rgb = [0.41, 0.22, 0.15];
  const brick = (i: number) => shade(clay, 0.95 + 0.23 * Math.sin(17 * i + 0.4));
  for (const [x, spring, base, recess] of [
    [-1.6, 2.12, 0, 0.62], [-5.1, 2.12, 0.65, 0], [-1.6, 6.55, 5.28, 0], [-5.1, 6.55, 5.28, 0],
  ] as const) {
    const at = (a: number, r: number, z: number): V => [x + r * Math.cos(a), spring + r * Math.sin(a), z];
    const arc = (a: number, b: number, z: number) => [at(a, 1, z), at(b, 1, z), at(b, 1.16, z), at(a, 1.16, z)];
    for (let i = 0; i < 32; i++) {
      const a = i * Math.PI / 32, b = (i + 1) * Math.PI / 32;
      s.prism(arc(a, b, -0.02), arc(a, b, 0.085), mortar, "top");
      f.face(arc(a + 0.005, b - 0.005, 0.094), [x, spring, 0], brick(i));
    }
    const rows = Math.round((spring - base) / 0.09), h = (spring - base) / rows;
    for (const side of [-1, 1]) {
      const edge = x + side, back = recess ? -recess : -0.02;
      s.box(edge + side * 0.08, base, (0.085 + back) / 2, 0.16, spring - base, 0.085 - back, mortar);
      for (let i = 0; i < rows; i++) {
        const y = base + h * i + 0.005, top = y + h - 0.01, end = edge + side * 0.16;
        const color = brick(i * side);
        f.face([[edge,y,0.094],[end,y,0.094],[end,top,0.094],[edge,top,0.094]], [x,y,0], color);
        if (recess) {
          const inner = edge - side * 0.009;
          f.face([[inner,y,back],[inner,y,0.085],[inner,top,0.085],[inner,top,back]], [end,y,0], color);
        }
      }
    }
  }
}

// The narrow fire escape on Third Avenue sits behind the microphone sign.
function canesEscape(f: Sculpt): void {
  const red = toneOf("maroon");
  for (const y of [5.42, 9.57, 13.52]) {
    f.box(11.36, y, 0.52, 2.12, 0.1, 1.06, red);
    f.box(11.36, y + 1, 1.02, 2.12, 0.05, 0.05, red);
    for (const x of [10.33, 12.39]) {
      f.box(x, y + 1, 0.52, 0.05, 0.05, 1.04, red);
      f.box(x, y, 1.02, 0.05, 1, 0.05, red);
      f.limb([[x, y, 1.02, 0.023], [22.72-x, y+1, 1.02, 0.023]], 5, red);
    }
  }
  for (const x of [10.56, 11.06]) f.box(x, 3.4, 1.11, 0.05, 11.1, 0.05, red);
  for (let i = 0; i < 36; i++) f.box(10.81, 3.5 + i*0.31, 1.11, 0.5, 0.04, 0.04, red);
}

// Mellow Mushroom roof lounge, in local coordinates above the decking.
function mellowLounge(f: Sculpt, height: number): void {
  const steel = toneOf("ink"), cloth = toneOf("trimWhite"), oak = toneOf("plank");
  for (const x of [-2.58, -6.82]) {
    f.box(x, -0.08, 1.25, 0.69, 1.2, 0.11, oak);
    f.box(x, 0.08, 1.32, 0.6, 0.96, 0.05, steel);
    for (let i = 0; i < 7; i++) f.box(x, 0.93 - i * 0.115, 1.35, i % 2 ? 0.38 : 0.49, 0.027, 0.02, cloth);
  }
  const deck = f.part([0, height + 0.12, 0]);
  for (const x of [-2.54, -7]) {
    const z = x === -7 ? -2.6 : -3.4;
    for (let i = -1; i <= 1; i++) {
      deck.box(x + i * 0.99, 0.08, z - 1.11, 0.97, 0.35, 0.8, cloth);
      deck.box(x + i * 0.99, 0.4, z - 1.43, 0.97, 0.44, 0.19, cloth);
    }
    for (const dx of [-0.65, 0.65]) {
      deck.box(x + dx, 0.41, z, 1.06, 0.09, 0.72, oak);
      for (const a of [-0.41, 0.41]) for (const b of [-0.26, 0.26]) deck.box(x + dx + a, 0, z + b, 0.09, 0.41, 0.09, oak);
    }
  }
  for (const z of [-0.55, -6, -11.6]) {
    for (const x of [-0.32, -9.08]) deck.box(x, 0, z, 0.06, 3.2, 0.06, steel);
    const cable = Array.from({ length: 15 }, (_, i): [number,number,number,number] =>
      [-0.32 - 8.76 * i / 14, 2.76 + 0.0088 * (i - 7) ** 2, z, 0.016]);
    deck.limb(cable, 5, steel);
    for (const [x,y] of cable.slice(1,-1)) deck.ball(x, y - 0.05, z, 0.045, 0.07, 0.045, toneOf("trimCream"), 6);
  }
  deck.box(-4.7, 0, -9.6, 7.5, 1, 0.6, steel);
  deck.box(-4.7, 1, -9.6, 7.8, 0.1, 0.9, oak);
  for (let i = 0; i < 9; i++) {
    const x = -1.5 - i * 0.8;
    deck.box(x, 0, -8.7, 0.09, 0.67, 0.09, steel);
    deck.box(x, 0.67, -8.7, 0.42, 0.07, 0.4, steel);
    deck.box(x, 0.74, -8.52, 0.4, 0.39, 0.04, steel);
  }
}

function silverCorner(s: Sculpt, f: Sculpt): void {
  const iron = toneOf("ink"), bronze = toneOf("brown"), brick = toneOf("red");
  s.lathe(-0.53, -0.45, -0.53, [[0.85, 0], [0.85, 13.4], [0.9, 13.5], [0.9, 14.26], [0.99, 14.32], [0.99, 14.5], [0, 14.5]], 12, brick);
  f.lathe(-0.53, 12.97, -0.53, [[0.92, 0], [0.92, 0.82], [1.03, 0.87], [1.03, 1.1], [0, 1.1]], 12, bronze);
  for (let i = 0; i < 12; i++) {
    const face = f.part([-0.53, 13.4, -0.53], i * Math.PI / 6);
    face.ball(0, 0, 0.92, 0.18, 0.2, 0.05, iron);
    for (const x of [-0.13, 0.13]) face.box(x, 0.38, 1, 0.08, 0.25, 0.08, iron);
  }
  for (const x of [-5.45, -6.72]) {
    f.ball(x, 2.57, 0.02, 0.57, 0.57, 0.12, bronze, 16);
    f.ball(x, 2.57, 0.1, 0.43, 0.43, 0.1, iron, 16);
  }
  for (const x of [-6.22, -6.9]) f.lathe(x, -0.23, 1.12, [[0.32, 0], [0.32, 1.17], [0.35, 1.2], [0.35, 1.26], [0, 1.26]], 10, iron);
  for (const x of [-2, -4, -6, -8, -10]) f.lathe(x, -0.28, 2.38, [[0.083, 0], [0.083, 1.16], [0, 1.2]], 8, toneOf("steel"));
}

// Local origin at the turf surface, with the alley to the right and the bar at the rear.
function rivieraPatio(lot: Lot, detail: Sculpt): void {
  const f = detail.part([0, lot.height + 0.12, 0], 0);
  const iron = toneOf("ink"), red = toneOf("awningRed"), wood = toneOf("plank"), brick = toneOf("brown");
  f.box(-3.9, -0.13, -0.12, 7.8, 1.08, 0.24, brick);
  f.box(-7.68, -0.13, -5.62, 0.24, 1.08, 10.76, brick);
  f.box(-3.9, 0.95, -0.24, 7.8, 0.08, 0.5, wood);
  f.box(-7.56, 0.95, -5.75, 0.48, 0.08, 10.98, wood);
  const stool = (x: number, z: number, color: Rgb) => {
    f.box(x, 0.69, z, 0.39, 0.06, 0.39, color);
    for (const d of [-0.15, 0.15]) {
      for (const e of [-0.15, 0.15]) f.box(x+d, 0, z+e, 0.035, 0.7, 0.035, color);
      f.box(x, 0.27, z+d, 0.32, 0.03, 0.03, color);
    }
  };
  for (const x of [-1,-2.3,-3.6,-4.9,-6.2]) stool(x, -0.91, red);
  for (const z of [-2,-3.3,-4.6,-5.9]) stool(-6.97, z, iron);
  for (const [x,z] of [[-1.65,-2.6],[-4.8,-2.6],[-4.8,-5.3],[-1.65,-7.2]] as const) {
    f.box(x, 1, z, 1, 0.07, 0.78, wood);
    f.box(x, 0, z, 0.09, 1, 0.09, iron);
    f.box(x, 0, z, 0.56, 0.05, 0.52, iron);
    stool(x-0.74, z, red);
    stool(x+0.74, z, iron);
  }
  // Supported canopy and serving counter.
  f.box(-3.9, 2.72, -9.4, 7.56, 0.26, 3.42, wood);
  for (const x of [-0.32, -3.9, -7.42]) f.box(x, 0, -7.85, 0.12, 2.74, 0.12, iron);
  f.box(-4, 0, -9.82, 6.16, 1, 0.53, brick);
  f.box(-4, 1, -9.82, 6.4, 0.1, 0.76, wood);
  for (let i = 0; i < 6; i++) stool(-1.44-i, -8.94, red);
  for (const x of [-2.2,-5.8]) {
    f.box(x, 1.48, -10.9, 1.6, 0.93, 0.15, iron);
    f.box(x, 1.53, -10.8, 1.49, 0.83, 0.06, toneOf("glass"));
  }
  f.lathe(-0.87, 0, -4.9, [[0.3,0],[0.36,0.43],[0.3,0.88],[0,0.88]], 12, wood);
  for (const y of [0.1,0.71]) f.lathe(-0.87, y, -4.9, [[0.33,0],[0.33,0.05]], 12, iron);
}

function bentFront(s: Sculpt, f: Sculpt): void {
  for (const x of [-3.15, -5.65]) {
    s.lathe(x, 0, 0.22, [
      [0.19,0], [0.19,0.19], [0.15,0.23], [0.17,0.38], [0.12,0.51],
      [0.13,2.55], [0.17,2.62], [0.14,2.72], [0.2,2.79], [0.2,2.95],
    ], 12, toneOf("wood"));
    for (const dx of [-0.08, 0, 0.08]) f.box(x+dx, 0.55, 0.32, 0.025, 1.96, 0.04, toneOf("gold"));
    s.box(x, 2.95, 0.18, 0.33, 0.68, 0.38, toneOf("wood"));
    streetFlag(f.part([x, 0.48, 0.32], 0, 0.57), 0);
  }
  for (const y of [3.82, 4.2]) s.box(-4.4, y, 0.27, 8.62, 0.055, 0.05, [1,0.05,0.02]);
}

// Posty's open terrace. Local z runs from the back wall to Broadway.
function postysTerrace(s: Sculpt, f: Sculpt): void {
  const dark = toneOf("ink"), timber = toneOf("plank"), cream = toneOf("trimCream"), leather: Rgb = [.39, .21, .14];
  // Rear service counter under a shallow valance, with open bays between brick piers.
  s.box(0, 2.94, -6.14, 12.18, .2, 3.28, dark);
  s.box(0, 2.48, -4.62, 12.15, .46, .18, toneOf("red"));
  for (const x of [-5.85, -1.95, 1.95, 5.85]) s.box(x, 0, -4.8, .41, 2.94, .47, toneOf("red"));
  for (const x of [-3.9, 0, 3.9]) {
    s.box(x, 0, -5.04, 3.5, 1.03, .65, timber);
    s.box(x, 1.03, -5, 3.56, .1, .89, dark);
    f.box(x, 2.42, -4.76, 3.4, .065, .09, cream);
    for (const y of [1.22, 1.74]) {
      f.box(x, y, -7.36, 3.5, .07, .38, dark);
      for (let i = 0; i < 15; i++) f.box(x - 1.54 + i * .22, y + .07, -7.32, .105, .26 + (i % 3) * .04, .105, i % 2 ? toneOf("green") : toneOf("brass"));
    }
    for (const side of [-1, 1]) {
      const q = x + side * .85;
      f.box(q, 0, -3.86, .08, .72, .08, dark);
      f.box(q, .72, -3.86, .43, .1, .43, leather);
    }
  }
  for (const x of [-4.1, 0, 4.1]) {
    umbrella(s, f, x, 0, .32, 1.48, cream);
    f.box(x, .96, .32, 1.35, .085, .87, timber);
    for (const side of [-1, 1]) {
      const q = x + side * .97;
      f.box(q, 0, .32, .09, .66, .09, dark);
      f.box(q, .66, .32, .48, .11, .49, leather);
      f.box(q + side * .22, .77, .32, .07, .39, .49, dark);
    }
    for (let i = -2; i <= 2; i++) {
      const q = x + i * .62;
      f.box(q, 0, 6.72, .59, .48, .58, leather);
      f.box(q, .48, 6.94, .59, .47, .14, leather);
    }
  }
}

function streetFlag(f: Sculpt, x: number): void {
  const iron = toneOf("ink"), white = toneOf("trimWhite");
  f.limb([[x, 4.9, 0.15, 0.045], [x, 7.15, 1.85, 0.035]], 6, iron);
  const at = (t: number, v: number): V =>
    [x + t * 0.92, 7.1 - v * 1.16 - t * 0.87, 1.81 - v * 0.875 + 0.17 * Math.sin(7 * t)];
  for (let i = 0; i < 4; i++) for (let j = 0; j < 13; j++) {
    const a = i / 4, b = a + 0.25, top = j / 13, low = (j + 1) / 13;
    const color = i < 2 && j < 7 ? toneOf("navy") : j % 2 ? white : toneOf("awningRed");
    const panel = [at(a, top), at(a, low), at(b, low), at(b, top)];
    for (const side of [-1, 1]) f.face(panel, [x, 7, 1.8 + 5 * side], color);
  }
}

function aldeanFlags(f: Sculpt): void {
  const iron = toneOf("ink");
  for (const x of [-9.67, -11.98, -14.29]) streetFlag(f, x);
  for (const x of [-2, -12.7]) {
    f.box(x, 13.9, -1, 0.08, 4.65, 0.08, iron);
    for (let i = 0; i < 5; i++) {
      const at = (n: number, y: number): V => [x + n * 0.31, y - n * 0.05, -1 + 0.13 * Math.sin(n * 1.7)];
      const flag = [at(i, 18.46), at(i, 17.56), at(i + 1, 17.56), at(i + 1, 18.46)];
      for (const side of [-1, 1]) f.face(flag, [x, 18, -1 + side * 4], toneOf("navy"));
    }
  }
}

// The open deck faces Broadway. Leave the right aisle clear from the stairs to the street rail.
function aldeanDeck(s: Sculpt, f: Sculpt): void {
  const iron = toneOf("ink"), brass = toneOf("brass"), oak = toneOf("plank"), red = toneOf("awningRed");
  // The standard deck rails are visual trim. Add a solid kickboard beneath them on this playable deck.
  for (const x of [-0.4,-15.7]) s.box(x,0,-11.875,0.1,0.56,22.15,iron);
  s.box(-8.05,0,-0.8,15.3,0.56,0.1,iron);
  for (const b of [1, 6.5, 12, 17.5]) {
    for (const x of [-0.46, -15.64]) s.box(x, 0, -b, 0.085, 3.9, 0.085, iron);
    const strand = Array.from({ length: 29 }, (_, i) => {
      const t = i / 28, x = -0.46 - 15.18*t, y = 3.9 - 2.4*t*(1-t);
      if (i && i < 28) f.lathe(x, y-0.15, -b, [[0,0],[0.062,0.045],[0.035,0.11],[0.025,0.15]], 6, i%5 ? [1,0.85,0.5] : [1,0.18,0.09]);
      return [x,y,-b,0.014] as const;
    });
    f.limb(strand, 4, iron);
  }
  // Shallow wood soffit over the back bar only. Keep the stairs and centre floor clear.
  s.box(-8.05, 4.13, -21.85, 16.1, 0.22, 2.3, oak);
  s.box(-8.05, 4.12, -20.69, 16.1, 0.26, 0.08, iron);
  for (const x of [-0.65, -5.6, -11.4, -13.3, -15.85]) {
    s.box(x, 0, -22.88, 0.16, 4.14, 0.22, iron);
    f.limb([[x, 3.1, -22.77, 0.07], [x, 4.14, -21, 0.07]], 6, iron);
    f.box(x, 3.85, -21.1, 0.31, 0.28, 0.34, iron);
    f.box(x, 3.82, -21.1, 0.23, 0.04, 0.25, [1, 0.83, 0.48]);
  }
  for (const [x, width] of [[-3.12, 4.75], [-8.5, 5.6], [-12.35, 1.7]] as const) {
    s.box(x, 0.1, -22.93, width, 2.58, 0.09, toneOf("navy"));
    f.box(x, 2.63, -22.8, width, 0.12, 0.26, iron);
    f.box(x, 0.1, -22.86, 0.09, 2.53, 0.08, iron);
  }
  for (const z of [-5, -10.4, -13.4, -16.4]) {
    const x = -12.15;
    f.box(x, 0, z, 0.09, 1.02, 0.09, iron);
    s.box(x, 1.02, z, 0.92, 0.07, 0.92, oak);
    for (const side of [-1, 1]) {
      const seat = z + side * 0.84;
      f.box(x, 0.71, seat, 0.42, 0.06, 0.42, iron);
      f.box(x, 0.77, seat + side * 0.2, 0.42, 0.37, 0.05, iron);
      for (const dx of [-0.16, 0.16]) for (const dz of [-0.16, 0.16])
        f.box(x + dx, 0, seat + dz, 0.04, 0.71, 0.04, iron);
    }
  }
  // Oak bar, foot rail, red swivel stools and bottle shelves.
  s.box(-6,0,-20.35,9.8,1,0.72,oak);
  s.box(-6,1,-20.35,10,0.1,0.94,iron);
  f.box(-6,0.22,-19.83,9.8,0.05,0.05,brass);
  for (const a of ALDEAN_STOOLS) {
    f.box(-a,0.22,-19.91,0.045,0.045,0.18,brass);
    f.lathe(-a,0,-19.25,[[0.25,0],[0.25,0.04],[0.055,0.1],[0.055,0.67]],10,iron);
    f.lathe(-a,0.66,-19.25,[[0.2,0],[0.21,0.065],[0,0.08]],12,red);
    f.lathe(-a,1.1,-20.35,[[0.045,0],[0.06,0.15],[0,0.15]],8,toneOf("trimCream"));
  }
  for (const y of [0.9,1.55,2.2]) {
    s.box(-6,y,-22.7,10,0.08,0.5,oak);
    for (let i=0;i<32;i++) {
      const color = i%3 ? toneOf("green") : toneOf("gold");
      f.lathe(-1.4-i*0.3,y+0.08,-22.64,[[0.073,0],[0.073,0.24],[0.034,0.28],[0.034,0.38],[0,0.38]],6,color);
    }
  }
  // A low DJ riser and speakers along the side, with the dance floor open in the middle.
  s.box(-1.9,0,-11.9,2.7,0.24,6,iron);
  s.box(-2.6,0.24,-11.9,0.72,1,3,oak);
  for (const b of [9.6,14.2]) {
    s.box(-1.5,0.24,-b,0.8,1.7,0.88,iron);
    for (const y of [0.68,1.48]) f.box(-1.08,y,-b,0.055,0.52,0.52,toneOf("steel"));
  }
}

export function addBroadwayTrim(roofs: MeshData, id: string, baseY: number): void {
  const lot = lotById.get(id);
  if (!lot) return;
  const floor = baseY + (levelOf(id)?.floor ?? 0);
  if (id === "way/959201343") {
    const { at: [x, z], yaw } = wallFrame(lot, "front");
    appleNashville(new Sculpt(roofs, [x, floor, z], yaw));
    return;
  }
  if (id !== "way/130910785" && id !== OFFICE_ID) roofDress(lot, roofs, floor);
  for (const face of ["front", "left", "right"] as const) {
    const ops = face === "front" ? lot.ops : lot.flank?.at === face ? lot.flank.ops ?? [] : [];
    if (!ops.length) continue;
    const { at: [x, z], yaw, sign } = wallFrame(lot, face), at: V = [x, floor, z], s = new Sculpt(roofs, at, yaw), f = new Sculpt(detailOf(roofs), at, yaw);
    if (face === "front" && id === OFFICE_ID) office501(s);
    if (face === "front" && id === "way/828131426") placeTower(s);
    if (face === "front" && id === "way/130910785") commerceTower(s);
    if (face === "front" && id === "way/1343832629") {
      for (const x of [2.42, 4.32, 6.5, 8.68, 10.58]) streetFlag(f.part([-x, 0, .2]), 0);
      const at: V = [-6.5, lot.height + .12, -8];
      postysTerrace(s.part(at), f.part(at));
      for (const x of [-5.28, -7.72]) {
        for (const d of [-.09, .09]) f.box(x + d, .06, .26, .028, 3.26, .04, toneOf("plank"));
        for (const y of [.12, .73, 2.6, 3.26]) f.box(x, y, .26, .2, .045, .045, toneOf("plank"));
      }
    }
    if (face === "front" && id === "way/464661799") fiddleFront(s, f);
    if (face === "front" && id === "way/464661770") luckyAnnexFront(lot, f);
    if (face === "front" && id === "way/465276089") bootBarnWestFront(lot, f);
    if (face === "front" && id === "way/464661778") bigTimeEntry(f);
    if (face === "front" && id === "way/464661765") jacksFront(s, f);
    if (face === "front" && id === "way/464661772") mellowLounge(f, lot.height);
    if (face === "front" && id === "way/465276080") silverCorner(s, f);
    if (face === "front" && id === "way/464661052") rivieraPatio(lot, f);
    if (face === "front" && id === "way/464661037") streetFlag(f.part([-7.22, 0.83, 0.2], 0, 0.55), 0);
    if (face === "left" && id === "way/464661046") canesEscape(f);
    if (face === "front" && id === "way/465276108") bentFront(s, f);
    if (face === "front" && id === "way/465276072") kaneTerrace(lot, s, f);
    if (face === "front" && id === "way/465276079") chiefsFront(f);
    if (face === "front" && id === "way/464661795") rippysGallery(lot, s, f);
    if (face === "front" && id === "way/267480813") margaritavilleFront(lot, s, f);
    if (face === "front" && id === "way/289308915") friendsOasis(lot, s, f);
    if (face === "front" && id === "way/267485084") acmeCorner(lot, s, f);
    if (face === "front" && id === "way/464661793") ajTerrace(lot, s, f);
    if (face === "front" && id === "way/464661768") laylaFrontage(f);
    if (face === "front" && id === "way/471355064") nudiesTerrace(lot, s, f);
    if (face === "front" && id === "way/465276098") casaTerrace(lot, s, f);
    if (face === "front" && id === "way/464661811") whiskeyPatio(f);
    if (face === "front" && id === "way/465276096") lookout(s, f);
    if (face === "front" && lot.frontLeftRadius) bankCorner(lot, s, f);
    if (face === "front" && lot.frontRightCut) centralCorner(lot, s, f);
    if (face === "front" && id === CONFIG.aldean.buildingId) {
      const origin: V = [0, lot.height + 0.12, 0];
      aldeanFlags(f);
      aldeanDeck(s.part(origin), f.part(origin));
    }
    for (const op of ops) draw(op, s, f, sign, face === "front" ? width(lot) : lot.depth);
  }
}
