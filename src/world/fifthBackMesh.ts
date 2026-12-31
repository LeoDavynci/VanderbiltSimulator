// The walkways behind Fifth + Broadway: tubs, strings of lamps, two gates, the food hall's back wall made into shop windows, green walls and
// posters, the folded band and the roof garden. Pure, no Babylon imports. Layout: shared/broadway/fifthBack.ts.
import { BROADWAY, street } from "../../shared/broadway/frame";
import { ARCADE, ARCADE_STRIP, BACK_WALL, bayAt, COMMERCE_AWNINGS, GATES, OFFICE, PASSAGE, PASSAGE_STRIP, STRINGS, TUBS } from "../../shared/broadway/fifthBack";
import { CONFIG } from "../core/config";
import { emptyMesh, type MeshData, type V } from "./buildingGeometry";
import { mixRgb, Sculpt, shade, type Rgb } from "./sculptKit";

type HeightAt = (x: number, z: number) => number;
const F = CONFIG.broadway.fifthBack, tone = (k: string): Rgb => CONFIG.broadway.tones[k]!;
const INK = tone("ink"), STEEL = tone("steel"), CREAM = tone("trimCream"), CLAY = tone("copperRed"), WHITE = tone("trimWhite");
const LEAF: readonly Rgb[] = [[0.17, 0.33, 0.15], [0.25, 0.43, 0.19], [0.38, 0.5, 0.22], [0.2, 0.4, 0.27]];
const frame = (m: MeshData): Sculpt => { const [x, z] = street(0, 0); return new Sculpt(m, [x, 0, z], (BROADWAY.grid * Math.PI) / 180); };
const slab = (s: Sculpt, u0: number, u1: number, w0: number, w1: number, y0: number, y1: number, c: Rgb): void => s.box((w0 + w1) / 2, y0, (u0 + u1) / 2, Math.abs(w1 - w0), y1 - y0, Math.abs(u1 - u0), c);
const rnd = (i: number, j: number): number => { const v = Math.sin(i * 91.7 + j * 47.3) * 9341.77; return v - Math.floor(v); };

/** Pale slabs of the poured strip: start and end along the walkway. */
export const poured = (from: number, to: number): [number, number][] => { const d = Math.sign(to - from), n = Math.floor(Math.abs(to - from) / F.slabStep); return Array.from({ length: n }, (_, i) => [from + d * (i * F.slabStep + 0.75), from + d * (i * F.slabStep + F.slabStep - 0.75)]); };
export const ARCADE_SLABS = poured(ARCADE.w[0] - 8, ARCADE.w[1]), PASSAGE_SLABS = poured(PASSAGE.u[0] + 0.5, PASSAGE.u[1]);

/** `lit` holds what glows after dark, `flat` the thin paving. */
export function fifthBackMesh(groundAt: HeightAt, lit: MeshData, flat: MeshData): MeshData {
  const m = emptyMesh(), s = frame(m), g = frame(lit), p = frame(flat), ground = (u: number, w: number): number => groundAt(...street(u, w));
  const lay = (u0: number, u1: number, w0: number, w1: number, c: Rgb): void => p.face([[w0, ground(u0, w0) + F.slabLift, u0], [w1, ground(u0, w1) + F.slabLift, u0], [w1, ground(u1, w1) + F.slabLift, u1], [w0, ground(u1, w0) + F.slabLift, u1]], [w0, -99, u0], c);
  const pour = (u0: number, u1: number, w0: number, w1: number, k: number): void => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const du = (u1 - u0) / 4, dw = (w1 - w0) / 4; lay(u0 + i * du + 0.012, u0 + (i + 1) * du - 0.012, w0 + j * dw + Math.sign(dw) * 0.012, w0 + (j + 1) * dw - Math.sign(dw) * 0.012, shade([0.66, 0.63, 0.57], 0.95 + 0.09 * rnd(i + k * 5, j))); } };
  ARCADE_SLABS.forEach(([a, b], k) => pour(ARCADE_STRIP[0], ARCADE_STRIP[1], a, b, k)); PASSAGE_SLABS.forEach(([a, b], k) => pour(a, b, PASSAGE_STRIP[0], PASSAGE_STRIP[1], k + 9));

  const bush = (u: number, w: number, y: number, r: number, k: number): void => s.lathe(w, y, u, [[r * 0.5, 0], [r, r * 0.6], [r * 0.75, r * 1.25], [0, r * 1.6]], 7, LEAF[k % 4]!);
  TUBS.forEach((t, k) => {
    const y = Math.min(ground(t.u, t.w - t.b), ground(t.u, t.w + t.b)) - 0.1, top = Math.max(ground(t.u, t.w - t.b), ground(t.u, t.w + t.b)) + 0.5;
    slab(s, t.u - t.a, t.u + t.a, t.w - t.b, t.w + t.b, y, top, [0.27, 0.28, 0.3]); slab(s, t.u - t.a + 0.07, t.u + t.a - 0.07, t.w - t.b + 0.07, t.w + t.b - 0.07, top, top + 0.04, [0.22, 0.16, 0.11]);
    const long = Math.max(t.a, t.b) - 0.4, along = t.a > t.b;
    for (let i = 0; i < 9; i++) { const d = -long + (i * long) / 4, off = (rnd(i, k) - 0.5) * 0.4; bush(t.u + (along ? d : off), t.w + (along ? off : d), top, 0.24 + 0.14 * rnd(k, i), i + k); }
  });

  // The food hall's back: brick below, clay slats above, a steel band between
  const B = BACK_WALL, [u0, u1] = B.u, w = B.w, foot = (u: number): number => ground(u, w - 0.6), band = foot(-190) + B.low;
  slab(s, u0, u1, w - 0.12, w + 0.3, band - 7, band, F.brick); slab(s, u0, u1, w - 0.5, w, band, band + 0.3, STEEL); slab(s, u0, u1, w - 0.45, w + 0.2, B.top - 0.05, B.top + 0.35, STEEL);
  slab(s, u0, u1, w - 0.14, w, band + 0.3, B.top - 0.05, [0.23, 0.17, 0.15]);
  for (let u = u0 + 0.3, i = 0; u < u1 - 0.3; u += 0.62, i++) slab(s, u, u + 0.36, w - 0.26, w - 0.1, band + 0.3, B.top - 0.05, mixRgb(CLAY, [0.86, 0.5, 0.28], rnd(i, 3) * 0.7));
  for (let i = 0; i <= B.fills.length; i++) { const u = Math.min(u1 - 0.3, Math.max(u0 + 0.3, u0 + i * B.bay)); slab(s, u - 0.3, u + 0.3, w - 0.34, w, band - 6.5, band, shade(F.brick, 0.8)); slab(g, u - 0.09, u + 0.09, w - 0.52, w - 0.36, band - 2.2, band - 1.7, [1, 0.84, 0.56]); }
  B.fills.forEach((fill, i) => {
    const u = bayAt(i), y = foot(u), a = u - 3.9, b = u + 3.9;
    if (fill === "shop") { // a lit window with things for sale on steps, seen from the walkway
      slab(s, a, b, w - 0.3, w, y - 0.6, y + 0.55, INK); slab(s, a, b, w - 0.36, w, y + 3.35, y + 3.6, INK); for (const e of [a, u - 1.35, u + 1.25, b - 0.1]) slab(s, e, e + 0.1, w - 0.32, w, y + 0.55, y + 3.35, INK);
      slab(g, a + 0.1, b - 0.1, w - 0.17, w - 0.13, y + 0.55, y + 3.35, F.window);
      for (let k = 0; k < 12; k++) { const x = a + 0.55 + k * 0.61, h = 0.35 + 0.5 * rnd(k, i), sh = k % 3 === 1 ? 1.05 : 0, c = [CLAY, tone("teal"), tone("gold"), tone("navy"), tone("rose")][(k + i) % 5]!; if (Math.abs(x - u + 1.3) < 0.24 || Math.abs(x - u - 1.3) < 0.24) continue; slab(s, x - 0.2, x + 0.2, w - 0.29, w - 0.19, y + 0.55 + sh, y + 0.55 + sh + h, c); if (sh) slab(s, x - 0.28, x + 0.28, w - 0.29, w - 0.19, y + 1.52, y + 1.58, WHITE); }
      s.prism([[w - 0.1, y + 3.7, a], [w - 0.1, y + 3.7, b], [w - 1.25, y + 3.42, b], [w - 1.25, y + 3.42, a]], [[w - 0.1, y + 3.8, a], [w - 0.1, y + 3.8, b], [w - 1.25, y + 3.5, b], [w - 1.25, y + 3.5, a]], i % 2 ? tone("awningRed") : tone("teal"));
    } else if (fill === "leaves") {
      slab(s, a, b, w - 0.2, w, y + 0.6, band - 0.25, LEAF[0]!);
      for (let k = 0; k < 90; k++) { const x = a + 0.3 + rnd(k, i) * 7.2, h = y + 0.75 + rnd(i, k + 5) * (band - y - 1.5), r = 0.18 + 0.2 * rnd(k, k); s.prism([[w - 0.15, h - r, x - r], [w - 0.15, h - r, x + r], [w - 0.15, h + r, x + r], [w - 0.15, h + r, x - r]], [[w - 0.36, h - r * 1.1, x], [w - 0.4, h - r * 0.2, x + r * 0.7], [w - 0.33, h + r * 0.5, x], [w - 0.4, h - r * 0.2, x - r * 0.7]], LEAF[k % 4]!); }
    } else slab(s, a - 0.1, b + 0.1, w - 0.24, w, y + 0.75, y + 5.02, INK);
  });

  // Gates over the walkway, cream frames with a warm underside
  for (const q of GATES) {
    const [a, b] = ARCADE.u; slab(s, a, b, q.w - 0.55, q.w + 0.55, q.low, q.low + 0.55, CREAM);
    for (const u of [a + 0.4, b - 0.4]) slab(s, u - 0.4, u + 0.4, q.w - 0.55, q.w + 0.55, ground(u, q.w) - 0.7, q.low, CREAM);
    slab(g, a + 1, b - 1, q.w - 0.12, q.w + 0.12, q.low - 0.06, q.low - 0.01, [1, 0.84, 0.56]);
  }
  for (const t of STRINGS) {
    const n = 12, at = (k: number): V => { const f = k / n, u = t.a[0] + (t.b[0] - t.a[0]) * f, x = t.a[1] + (t.b[1] - t.a[1]) * f, y = Math.min(ground(...t.a), ground(...t.b)); return [x, y + t.h + 0.7 * (2 * f - 1) ** 2, u]; };
    s.limb(Array.from({ length: n + 1 }, (_, k): [number, number, number, number] => [...at(k), 0.02]), 3, INK);
    for (let k = 1; k < n; k++) { const [x, y, u] = at(k); g.box(x, y - 0.16, u, 0.12, 0.14, 0.12, [1, 0.9, 0.7]); }
  }

  // The folded pale band along Commerce Street, over the glass
  const f = F.fold; for (let i = 0; i + 1 < f.at.length; i++) { const [ua, da] = f.at[i]!, [ub, db] = f.at[i + 1]!; s.prism([[f.w, f.low, ua], [f.w, f.low, ub], [f.w - db, f.low + 0.7, ub], [f.w - da, f.low + 0.7, ua]], [[f.w, f.top, ua], [f.w, f.top, ub], [f.w - db * 0.6, f.top - 0.3, ub], [f.w - da * 0.6, f.top - 0.3, ua]], shade([0.72, 0.78, 0.83], i % 2 ? 1 : 0.93)); }
  // Awnings over the shop windows on Commerce Street and on 5th Avenue
  for (const [u, half] of COMMERCE_AWNINGS) { const y = ground(u, -157) + 3.75, w = -155.6; s.prism([[w, y, u - half], [w, y, u + half], [w - 1.3, y - 0.45, u + half], [w - 1.3, y - 0.45, u - half]], [[w, y + 0.12, u - half], [w, y + 0.12, u + half], [w - 1.3, y - 0.33, u + half], [w - 1.3, y - 0.33, u - half]], INK); }
  // Frame the Commerce glazing with dark steel and warm linear lights.
  for (const [u, half] of COMMERCE_AWNINGS) {
    const y = ground(u, -157);
    for (const side of [-1, 1]) {
      const x = u + side*half;
      slab(s, x-.16, x+.16, -155.88, -155.48, y-.55, y+9.65, INK);
    }
    slab(s,u-half,u+half,-155.85,-155.48,y+3.82,y+5.35,INK);
    slab(g,u-half+.15,u+half-.15,-156.7,-156.62,y+3.3,y+3.36,[1,.88,.64]);
  }
  // The wall beside the end of the lane: climbing green round a poster
  { const u = ARCADE.u[0], y = ground(u + 1, -96.6); slab(s, u, u + 0.2, -102.2, -91.4, y - 0.6, y + 8.6, LEAF[0]!); slab(s, u, u + 0.26, -100.7, -92.9, y + 1.3, y + 5.6, INK);
    for (let k = 0; k < 130; k++) { const w = -91.8 - rnd(k, 71) * 10, h = y + 0.3 + rnd(72, k) * 7.9, r = 0.2 + 0.2 * rnd(k, 4); if (w > -101.1 && w < -92.5 && h > y + 0.9 && h < y + 6) continue; s.prism([[w - r, h - r, u + 0.15], [w + r, h - r, u + 0.15], [w + r, h + r, u + 0.15], [w - r, h + r, u + 0.15]], [[w, h - r * 1.1, u + 0.38], [w + r * 0.7, h - r * 0.2, u + 0.42], [w, h + r * 0.5, u + 0.35], [w - r * 0.7, h - r * 0.2, u + 0.42]], LEAF[k % 4]!); } }
  // A garden on the roof of the offices: lawn, a curved path, small trees, a rail
  const G = OFFICE.garden, y = F.officeBase + OFFICE.top; slab(s, G.u[0], G.u[1], G.w[1], G.w[0], y, y + 0.3, tone("turf"));
  const path = (t: number): [number, number] => [(G.u[0] + G.u[1]) / 2 + Math.sin(t * 6) * 7, G.w[0] - 2 - t * (G.w[0] - G.w[1] - 4)];
  for (let i = 0; i < 24; i++) { const [ua, wa] = path(i / 24), [ub, wb] = path((i + 1) / 24); s.face([[wa, y + 0.36, ua - 1], [wa, y + 0.36, ua + 1], [wb, y + 0.36, ub + 1], [wb, y + 0.36, ub - 1]], [wa, -99, ua], [0.75, 0.72, 0.64]); }
  for (let i = 0; i < 16; i++) { const t = (i + 0.5) / 16, [pu, pw] = path(t), u = Math.min(G.u[1] - 1.6, Math.max(G.u[0] + 1.6, pu + (i % 2 ? 5 : -5))); s.box(pw, y, u, 0.22, 2.2, 0.22, [0.33, 0.25, 0.18]); s.lathe(pw, y + 1.6, u, [[0.6, 0], [1.6, 1.0], [1.3, 2.4], [0, 3.2]], 8, LEAF[i % 4]!); }
  for (const h of [0.6, 1.1]) for (const [p, q] of [[[-214.7, -99.4], [-187, -99.4]], [[-214.7, -99.4], [-214.7, -156.8]]] as const) s.limb([[p[1], y + h, p[0], 0.035], [q[1], y + h, q[0], 0.035]], 4, STEEL);
  return m;
}
