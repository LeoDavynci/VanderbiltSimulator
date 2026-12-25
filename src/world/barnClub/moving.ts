// The shapes that move in the barn, each round its own middle: the tractor, a length of leg, its foot, a bale with a lamp, a stalk of corn, the lid
// of the silo. Pure, no Babylon imports.
import { BALE, SILO } from "../../../shared/barnClubPlan";
import { CONFIG } from "../../core/config";
import { emptyMesh, type MeshData, type V } from "../buildingGeometry";
import { pick, range } from "../luckyClub/kit";
import { Sculpt, shade, type Rgb } from "../sculptKit";

const TAU = Math.PI * 2, T = CONFIG.barnClub.tones, at = (m: MeshData): Sculpt => new Sculpt(m, [0, 0, 0]);
/** An old tractor, a bit bigger than a real one, nose along +z. Where its axles should be there are sockets for the legs. */
export function tractorMesh(): { body: MeshData; lamps: MeshData } {
  const body = emptyMesh(), lamps = emptyMesh(), s = at(body), lit = at(lamps), red: Rgb = T.paint;
  const slab = (z0: number, z1: number, w0: number, w1: number, y0: number, y1: number, h1: number, tone: Rgb): void => s.prism([[-w0, y0, z0], [w0, y0, z0], [w1, y0, z1], [-w1, y0, z1]], [[-w0, y1, z0], [w0, y1, z0], [w1, h1, z1], [-w1, h1, z1]], tone);
  slab(-0.2, 1.75, 0.42, 0.36, 0.1, 0.98, 0.9, red); slab(-0.2, 1.78, 0.44, 0.38, 0.62, 0.7, 0.68, T.straw); s.box(0, 0.16, 1.78, 0.62, 0.7, 0.06, T.iron); for (const i of range(6)) s.box(0, 0.22 + i * 0.1, 1.82, 0.52, 0.035, 0.03, T.steel);
  s.box(0, -0.28, 0.4, 0.56, 0.42, 2.5, T.iron); s.box(0, -0.42, 0.2, 0.4, 0.16, 1.4, shade(T.iron, 1.4)); s.box(0, 0.1, -0.72, 1.0, 0.22, 1.0, T.iron);
  for (const e of [-1, 1]) { // rear fenders, wheels that hang free, headlights
    for (const k of range(9)) { const a = Math.PI * (0.05 + k / 10), b = Math.PI * (0.05 + (k + 1) / 10), r = 0.98, z = -0.85; s.prism([[e * 0.52, Math.sin(a) * r, z + Math.cos(a) * r], [e * 0.98, Math.sin(a) * r, z + Math.cos(a) * r], [e * 0.98, Math.sin(b) * r, z + Math.cos(b) * r], [e * 0.52, Math.sin(b) * r, z + Math.cos(b) * r]], [[e * 0.52, Math.sin(a) * (r + 0.05), z + Math.cos(a) * (r + 0.05)], [e * 0.98, Math.sin(a) * (r + 0.05), z + Math.cos(a) * (r + 0.05)], [e * 0.98, Math.sin(b) * (r + 0.05), z + Math.cos(b) * (r + 0.05)], [e * 0.52, Math.sin(b) * (r + 0.05), z + Math.cos(b) * (r + 0.05)]], red); }
    wheel(s, e * 0.75, 0.06, -0.85, 0.86, 0.4, e, 22); wheel(s, e * 0.58, -0.18, 1.35, 0.46, 0.22, e, 16);
    disc(lit, [e * 0.27, 0.72, 1.85], 0.13, 14, [1, 1, 1]); s.limb([[e * 0.27, 0.72, 1.76, 0.15], [e * 0.27, 0.72, 1.84, 0.16]], 14, T.steel);
  }
  s.limb([[0.24, 0.9, 1.1, 0.05], [0.24, 1.75, 1.1, 0.05]], 10, T.iron); s.limb([[0.24, 1.72, 1.1, 0.07], [0.24, 1.86, 1.06, 0.075]], 10, T.steel); s.limb([[-0.24, 0.9, 0.7, 0.07], [-0.24, 1.2, 0.7, 0.07]], 10, T.steel);
  s.box(0, 0.5, -0.85, 0.5, 0.09, 0.46, T.iron); s.box(0, 0.58, -1.07, 0.5, 0.4, 0.08, T.iron); s.limb([[0, 0.88, -0.2, 0.025], [0, 1.12, -0.5, 0.025]], 8, T.iron); s.limb(range(17).map((i) => { const a = (i / 16) * TAU; return [Math.sin(a) * 0.2, 1.13 + Math.cos(a) * 0.12, -0.51 - Math.cos(a) * 0.15, 0.018]; }), 6, T.iron);
  // Eight sockets with a ring of light, one for each leg, and lamps along the belly
  for (const e of [-1, 1]) for (const i of range(4)) { const z = (i - 1.5) * 0.72; s.limb([[e * 0.4, 0.1, z, 0.2], [e * 0.64, 0.1, z, 0.17]], 12, T.steel); lit.limb([[e * 0.63, 0.1, z, 0.19], [e * 0.67, 0.1, z, 0.19]], 12, [1, 1, 1]); }
  for (const i of range(9)) lit.box(0, -0.44, -0.5 + i * 0.17, 0.3, 0.02, 0.08, [1, 1, 1]); return { body, lamps };
}
function disc(s: Sculpt, [x, y, z]: V, r: number, n: number, tone: Rgb): void { s.face(range(n).map((i): V => [x + Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r, z]), [x, y, z - 9], tone); }
/** A lugged tire on its side axle, with a straw colored rim. */
function wheel(s: Sculpt, x: number, y: number, z: number, r: number, w: number, side: number, lugs: number): void {
  const n = 28, ring = (q: number, dx: number): V[] => range(n).map((i) => [x + dx, y + Math.sin((i / n) * TAU) * q, z + Math.cos((i / n) * TAU) * q]); s.loft([ring(r * 0.6, -w / 2), ring(r * 0.94, -w / 2), ring(r, -w * 0.3), ring(r, w * 0.3), ring(r * 0.94, w / 2), ring(r * 0.6, w / 2)], T.tire, true);
  for (const dx of [-w / 2 + 0.03, w / 2 - 0.03]) s.face(ring(r * 0.62, dx), [x - dx * 9, y, z], T.straw); s.limb([[x + side * w * 0.4, y, z, r * 0.2], [x + side * w * 0.62, y, z, r * 0.17]], 12, T.paint);
  for (const i of range(lugs)) { const a = (i / lugs) * TAU, e = i % 2 ? 1 : -1, c = Math.cos(a), k = Math.sin(a), c2 = Math.cos(a + 0.16), k2 = Math.sin(a + 0.16); s.limb([[x + e * w * 0.44, y + k * (r + 0.02), z + c * (r + 0.02), 0.035], [x + e * w * 0.02, y + k2 * (r + 0.02), z + c2 * (r + 0.02), 0.035]], 4, T.tire); }
}
/** A length of irrigation pipe along +z, 1 m long, with clamps; it is stretched to fit. */
export function pipeMesh(): MeshData { const m = emptyMesh(), s = at(m), ring = (r: number, z: number): V[] => range(10).map((i) => [Math.cos((i / 10) * TAU) * r, Math.sin((i / 10) * TAU) * r, z]); s.loft([ring(0.1, 0), ring(0.1, 1)], T.steel); for (const z of [0.02, 0.33, 0.66, 0.94]) s.loft([ring(0.14, z), ring(0.14, z + 0.035)], T.paint); return m; }
/** The lamps along the pipe: a line under it and a line over it. */
export function pipeLamps(): MeshData { const m = emptyMesh(), s = at(m); for (const i of range(9)) for (const y of [-0.115, 0.115]) s.box(0, y - 0.01, 0.08 + i * 0.105, 0.05, 0.02, 0.06, [1, 1, 1]); return m; }
/** A knee or a foot: a ball joint with a disc harrow under it. */
export function footMesh(): MeshData { const m = emptyMesh(), s = at(m); s.lathe(0, -0.2, 0, [[0, 0], [0.17, 0.05], [0.2, 0.2], [0.17, 0.34], [0, 0.4]], 14, T.paint); s.lathe(0, -0.3, 0, [[0.05, 0], [0.42, 0.06], [0.44, 0.075], [0.05, 0.12]], 18, T.steel); return m; }
export function baleMesh(): { straw: MeshData; lamp: MeshData } {
  const straw = emptyMesh(), lamp = emptyMesh(), s = at(straw), { w, h, d } = BALE; s.box(0, 0, -d / 2, w - 0.03, h - 0.03, d, T.hay); for (const x of [-w * 0.28, w * 0.28]) s.box(x, -0.004, -d / 2, 0.025, h - 0.02, d + 0.012, T.twine);
  for (const i of range(16)) s.box(-w / 2 + 0.08 + pick(i) * (w - 0.16), 0.03 + pick(i + 40) * (h - 0.1), 0.004, 0.06 + 0.12 * pick(i + 9), 0.01, 0.012, shade(T.hay, 0.72 + 0.5 * pick(i + 70)));
  const f = 0.07; at(lamp).face([[-w / 2 + f, f, 0.014], [w / 2 - f, f, 0.014], [w / 2 - f, h - f - 0.03, 0.014], [-w / 2 + f, h - f - 0.03, 0.014]], [0, 0, -9], [1, 1, 1]); return { straw, lamp };
}
/** A stalk of corn 2.3 m tall with leaves and two ears; the ears are lamps. */
export function cornMesh(): { stalk: MeshData; ears: MeshData } {
  const stalk = emptyMesh(), ears = emptyMesh(), s = at(stalk), e = at(ears); s.limb([[0, 0, 0, 0.022], [0.02, 1.2, 0, 0.018], [0, 2.1, 0.02, 0.01]], 5, T.stalk);
  for (const i of range(8)) { const a = i * 2.4, y = 0.3 + i * 0.22, r = 0.42 - 0.02 * i, c = Math.cos(a), k = Math.sin(a), w = 0.045, p = (t: number, up: number, side: number): V => [c * t - k * side, y + up, k * t + c * side]; for (const from of [9, -9]) { s.face([p(0.01, 0, -w * 0.4), p(0.01, 0, w * 0.4), p(r * 0.5, 0.2, w), p(r * 0.5, 0.2, -w)], [0, y + from, 0], i % 2 ? T.leaf : shade(T.leaf, 1.25)); s.face([p(r * 0.5, 0.2, -w), p(r * 0.5, 0.2, w), p(r, 0.02, 0)], [0, y + from, 0], i % 2 ? T.leaf : shade(T.leaf, 1.25)); } }
  for (const [a, y] of [[0.7, 1.05], [3.6, 1.35]] as const) { const x = Math.cos(a) * 0.09, z = Math.sin(a) * 0.09; e.lathe(x, y, z, [[0.012, 0], [0.036, 0.05], [0.036, 0.15], [0.008, 0.24]], 7, [1, 1, 1]); } for (const i of range(4)) s.limb([[0, 2.05, 0.02, 0.008], [Math.cos(i * 1.6) * 0.09, 2.32, Math.sin(i * 1.6) * 0.09, 0.004]], 4, T.straw); return { stalk, ears };
}
/** The wheel of an old wind pump, facing +z, with a lamp at the tip of every other blade. */
export function windmillMesh(): { wheel: MeshData; lamps: MeshData } {
  const w = emptyMesh(), lamps = emptyMesh(), s = at(w), lit = at(lamps), n = 16, R = 1.35; for (const i of range(n)) { const a = (i / n) * TAU, b = a + 0.27, p = (q: number, r: number, z: number): V => [Math.cos(q) * r, Math.sin(q) * r, z]; for (const from of [9, -9]) s.face([p(a, 0.45, -0.04), p(b, 0.45, 0.06), p(b, R, 0.1), p(a, R, -0.08)], [0, 0, from], i % 4 ? T.tin : T.paint); s.limb([[...p(a, 0.1, 0), 0.016], [...p(a, R, 0), 0.012]], 4, T.steel); if (i % 2) lit.lathe(Math.cos(a + 0.13) * (R + 0.04), Math.sin(a + 0.13) * (R + 0.04) - 0.04, 0, [[0, 0], [0.05, 0.04], [0, 0.08]], 8, [1, 1, 1]); }
  for (const r of [0.45, R - 0.04]) s.limb(range(33).map((i) => [Math.cos((i / 32) * TAU) * r, Math.sin((i / 32) * TAU) * r, 0, 0.016]), 5, T.steel); s.limb([[0, 0, -0.35, 0.09], [0, 0, 0.12, 0.09]], 12, T.iron); return { wheel: w, lamps };
}
/** The lid of the silo, in two halves hinged at the sides. half: -1 or 1. */
export function domeMesh(half: 1 | -1): MeshData {
  const m = emptyMesh(), s = at(m), r = SILO.r + 0.06, n = 12, rows = 5, P = (i: number, j: number): V => { const a = (i / n) * Math.PI - Math.PI / 2, t = (j / rows) * (Math.PI / 2); return [half * Math.cos(a) * Math.cos(t) * r, Math.sin(t) * r * 0.62, Math.sin(a) * Math.cos(t) * r]; };
  for (const i of range(n)) for (const j of range(rows)) for (const from of [0, 1] as const) s.face([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], from ? [P(i, j)[0] * 3, 9, P(i, j)[2] * 3] : [0, -1, 0], from ? shade(T.steel, 0.5) : i % 2 ? T.steel : shade(T.steel, 0.86)); return m;
}
