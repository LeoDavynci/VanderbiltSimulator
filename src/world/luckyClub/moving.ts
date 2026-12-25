// The shapes that move in the club, each round its own middle: a ring of light, the mirror ball and its hat, the bull, a beam, a hoop, a flat card.
// Pure, no Babylon imports.
import { emptyMesh, tri, vert, type MeshData, type V } from "../buildingGeometry";
import { hat } from "../luckyClubInterior";
import { Sculpt, type Rgb } from "../sculptKit";
import { C, pick, range, T } from "./kit";

const TAU = Math.PI * 2, at = (m: MeshData): Sculpt => new Sculpt(m, [0, 0, 0]);
/** A hoop of light: a dark frame, and lamps under it and round its inner face. White lamps, colored by the show. */
export function ringBody(r: number): MeshData { const m = emptyMesh(); at(m).lathe(0, 0, 0, [[r - 0.1, -0.09], [r + 0.13, -0.09], [r + 0.13, 0.12], [r - 0.1, 0.12], [r - 0.1, -0.09]], 64, T.black); return m; }
export function ringLamps(r: number): MeshData {
  const m = emptyMesh(), s = at(m), n = Math.round(r * 14);
  for (const i of range(n)) { const a = (i / n) * TAU, b = ((i + 0.72) / n) * TAU, p = (t: number, q: number, y: number): V => [Math.cos(t) * q, y, Math.sin(t) * q], k = i % 2 ? 1 : 0.8; s.face([p(a, r - 0.07, -0.095), p(b, r - 0.07, -0.095), p(b, r + 0.1, -0.095), p(a, r + 0.1, -0.095)], [0, 9, 0], [k, k, k]); s.face([p(a, r - 0.105, -0.06), p(b, r - 0.105, -0.06), p(b, r - 0.105, 0.09), p(a, r - 0.105, 0.09)], p(a, r * 2, 0), [k, k, k]); s.face([p(a, r + 0.135, -0.03), p(b, r + 0.135, -0.03), p(b, r + 0.135, 0.06), p(a, r + 0.135, 0.06)], [0, 0, 0], [k, k, k]); }
  return m;
}
/** The ball: little mirrors, each its own brightness, so it glitters as it turns. */
export function ballMesh(): MeshData {
  const m = emptyMesh(), s = at(m), r = C.show.ball.radius, rows = 22;
  for (const j of range(rows)) { const a0 = (j / rows) * Math.PI, a1 = ((j + 0.93) / rows) * Math.PI, n = Math.max(6, Math.round(Math.sin((a0 + a1) / 2) * 44)); for (const i of range(n)) { const b0 = (i / n) * TAU, b1 = ((i + 0.93) / n) * TAU, p = (a: number, b: number): V => [Math.sin(a) * Math.cos(b) * r, Math.cos(a) * r, Math.sin(a) * Math.sin(b) * r], q = pick(i * 17 + j * 131), k = q > 0.9 ? 1 : q > 0.72 ? 0.72 : 0.2 + 0.34 * q; s.face([p(a0, b0), p(a0, b1), p(a1, b1), p(a1, b0)], [0, 0, 0], [k, k, Math.min(1, k * 1.08)]); } }
  s.lathe(0, -r * 0.985, 0, [[0, 0], [r * 0.3, r * 0.05], [r * 0.72, r * 0.3], [r * 0.985, r * 0.985], [r * 0.72, r * 1.67], [0, r * 1.96]], 24, [0.05, 0.05, 0.07]);
  return m;
}
export function ballHat(): MeshData { const m = emptyMesh(), s = at(m), r = C.show.ball.radius; hat(s.part([0, r * 0.74, 0]), 2.05, T.red); return m; }

/** Sir Loin: a barrel with opinions. He faces +z. */
export function bullMesh(): MeshData {
  const m = emptyMesh(), s = at(m), hide: Rgb = T.woodDark, o = (z: number, y: number, rx: number, ry: number): V[] => range(16).map((i) => { const a = (i / 16) * TAU; return [Math.sin(a) * rx, y + Math.cos(a) * ry, z]; });
  s.loft([o(-0.86, 0.04, 0.14, 0.16), o(-0.74, 0.04, 0.31, 0.32), o(-0.2, 0, 0.34, 0.34), o(0.4, 0.06, 0.37, 0.4), o(0.72, 0.12, 0.26, 0.3), o(0.82, 0.14, 0.12, 0.16)], (p) => (Math.sin(p[0] * 9 + 1) + Math.sin(p[2] * 7.5) + Math.sin(p[1] * 8 + 2) > 1.05 ? T.cream : hide));
  s.limb([[0, 0.24, 0.62, 0.23], [0, 0.4, 0.92, 0.2]], 12, hide); s.loft([o(0.86, 0.46, 0.17, 0.19), o(1.05, 0.42, 0.18, 0.19), o(1.25, 0.32, 0.13, 0.14), o(1.38, 0.27, 0.12, 0.11)], hide); s.loft([o(1.36, 0.27, 0.125, 0.115), o(1.46, 0.25, 0.115, 0.1)], [0.86, 0.6, 0.56]);
  for (const e of [-1, 1]) { s.limb([[e * 0.13, 0.58, 0.98, 0.055], [e * 0.38, 0.62, 1.0, 0.045], [e * 0.56, 0.78, 1.04, 0.03], [e * 0.6, 0.98, 1.08, 0.008]], 8, T.cream); s.limb([[e * 0.17, 0.5, 0.93, 0.03], [e * 0.36, 0.44, 0.9, 0.05], [e * 0.44, 0.38, 0.9, 0.01]], 6, hide); s.lathe(e * 0.165, 0.44, 1.1, [[0, -0.035], [0.035, 0], [0, 0.035]], 8, T.white); s.lathe(e * 0.18, 0.44, 1.115, [[0, -0.02], [0.02, 0], [0, 0.02]], 6, T.black); s.lathe(e * 0.045, 0.25, 1.462, [[0, -0.02], [0.018, 0], [0, 0.02]], 6, T.black); }
  s.limb(range(12).map((i) => { const a = (i / 11) * TAU; return [Math.sin(a) * 0.06, 0.17 + Math.cos(a) * 0.06, 1.47, 0.012]; }), 6, T.gold); s.limb([[0, 0.18, -0.82, 0.03], [0, 0.34, -1.02, 0.022], [0.06, 0.2, -1.12, 0.018], [0.08, 0.02, -1.12, 0.06], [0.08, -0.1, -1.12, 0.01]], 6, hide);
  s.loft([o(-0.3, 0.05, 0.36, 0.37), o(0, 0.02, 0.365, 0.375), o(0.26, 0.05, 0.38, 0.4)], T.leather); s.limb([[-0.16, 0.42, 0.18, 0.03], [0, 0.56, 0.2, 0.03], [0.16, 0.42, 0.18, 0.03]], 8, T.gold); s.lathe(0, -0.95, 0, [[0.1, 0], [0.1, 0.4], [0.19, 0.55], [0.19, 0.72]], 12, T.steel);
  return m;
}
/** A cone of haze along -y, 1 m long and 1 m wide at the foot, fading out on the way. Opacity rides in the vertex color. */
export function beamMesh(): MeshData {
  const m = emptyMesh(), n = 14, rings = [[0, 0.09, 1], [0.12, 0.16, 0.8], [0.4, 0.45, 0.36], [1, 1, 0]] as const, id = rings.map(([y, r, a]) => range(n + 1).map((i) => { const t = (i / n) * TAU; return vert(m, [(Math.cos(t) * r) / 2, -y, (Math.sin(t) * r) / 2], [Math.cos(t), 0, Math.sin(t)], [0, 0], [1, 1, 1, a]); }));
  for (const j of range(rings.length - 1)) for (const i of range(n)) { const nrm: V = [Math.cos(((i + 0.5) / n) * TAU), 0, Math.sin(((i + 0.5) / n) * TAU)]; tri(m, id[j]![i]!, id[j]![i + 1]!, id[j + 1]![i + 1]!, nrm); tri(m, id[j]![i]!, id[j + 1]![i + 1]!, id[j + 1]![i]!, nrm); }
  return m;
}
/** A thread of light along +z, 1 m long and 1 m thick before it is scaled. */
export function laserMesh(): MeshData { const m = emptyMesh(); for (const [a, b] of [[1, 0], [0, 1]] as const) { const q = ([[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]] as const).map(([p, z]) => vert(m, [p * a, p * b, z], [b, a, 0], [0, 0], [1, 1, 1, 1 - z * 0.75])); tri(m, q[0]!, q[1]!, q[2]!, [b, a, 0]); tri(m, q[0]!, q[2]!, q[3]!, [b, a, 0]); } return m; }
/** A flat card a meter across, facing +z, for fog and specks of light. */
export function cardMesh(): MeshData { const m = emptyMesh(), q = ([[-0.5, -0.5, 0, 0], [0.5, -0.5, 1, 0], [0.5, 0.5, 1, 1], [-0.5, 0.5, 0, 1]] as const).map(([x, y, u, v]) => vert(m, [x, y, 0], [0, 0, 1], [u, v], [1, 1, 1, 1])); tri(m, q[0]!, q[1]!, q[2]!, [0, 0, 1]); tri(m, q[0]!, q[2]!, q[3]!, [0, 0, 1]); return m; }
/** One arch of the tunnel, standing across z: eight sides, open at the floor. */
export function hoopMesh(w: number, h: number): MeshData {
  const m = emptyMesh(), s = at(m), c = 0.55, t = 0.07, line = (k: number): readonly (readonly [number, number])[] => [[-w / 2 + k, 0], [-w / 2 + k, h - c], [-w / 2 + c, h - k], [w / 2 - c, h - k], [w / 2 - k, h - c], [w / 2 - k, 0]], a = line(0), b = line(t);
  for (const i of range(5)) { s.prism([[a[i]![0], a[i]![1], -0.05], [a[i + 1]![0], a[i + 1]![1], -0.05], [b[i + 1]![0], b[i + 1]![1], -0.05], [b[i]![0], b[i]![1], -0.05]], [[a[i]![0], a[i]![1], 0.05], [a[i + 1]![0], a[i + 1]![1], 0.05], [b[i + 1]![0], b[i + 1]![1], 0.05], [b[i]![0], b[i]![1], 0.05]], [1, 1, 1]); }
  return m;
}
