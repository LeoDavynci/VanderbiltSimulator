// The shapes of Bridgestone Arena and Fifth + Broadway that boxes cannot say: the scanned roof, the leaning bowl, the glass cone and its mast,
// the red gabled roofs over the food hall, decks and paving. Pure, no Babylon imports. Layout: shared/broadway/landmarks.ts.
import { BROADWAY, street } from "../../shared/broadway/frame";
import { ARENA, arenaAt, arenaEdge, arenaHeight, FIFTH, LANE_END, LANE_SLABS, LANE_STRIP } from "../../shared/broadway/landmarks";
import { CONFIG } from "../core/config";
import { emptyMesh, type MeshData, type V } from "./buildingGeometry";
import { mixRgb, Sculpt, shade, type Rgb } from "./sculptKit";

type HeightAt = (x: number, z: number) => number;
const tone = (k: string): Rgb => CONFIG.broadway.tones[k]!;
const INK = tone("ink"), STEEL = tone("steel"), WHITE = tone("trimWhite"), RUST = tone("copperRed"), GLASS: Rgb = [0.13, 0.24, 0.35], PALE: Rgb = [0.62, 0.68, 0.73], ROOF: Rgb = [0.9, 0.9, 0.89];
/** x runs across the street (toward the arena), z down it toward the river, y in world meters. */
const frame = (m: MeshData): Sculpt => { const [x, z] = street(0, 0); return new Sculpt(m, [x, 0, z], (BROADWAY.grid * Math.PI) / 180); };
const slab = (s: Sculpt, u0: number, u1: number, w0: number, w1: number, y0: number, y1: number, c: Rgb): void => s.box((w0 + w1) / 2, y0, (u0 + u1) / 2, Math.abs(w1 - w0), y1 - y0, Math.abs(u1 - u0), c);

/** `lit` holds what glows after dark. */
export function arenaMesh(groundAt: HeightAt, lit: MeshData): MeshData {
  const m = emptyMesh(), s = frame(m), g = frame(lit), n = 96, A = ARENA, ground = (u: number, w: number): number => groundAt(...street(u, w)) - 0.8;
  const p = (a: number, share: number, y: number): V => { const [u, w] = arenaAt(a, arenaEdge(a) * share); return [w, y, u]; };
  const rings: readonly (readonly [number, number])[] = [[0.35, 1], [0.65, 2], [0.86, 3], [1, 4]], up: V = [122, -80, -199];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, h = (t: number, r: number): number => arenaHeight(t, r);
    s.face([p(a, 0, h(0, 0)), p(a, 0.35, h(a, 1)), p(b, 0.35, h(b, 1))], up, ROOF);
    for (let r = 1; r < rings.length; r++) { const [s0, k0] = rings[r - 1]!, [s1, k1] = rings[r]!; s.face([p(a, s0, h(a, k0)), p(b, s0, h(b, k0)), p(b, s1, h(b, k1)), p(a, s1, h(a, k1))], up, i % 8 === 0 ? shade(ROOF, 0.96) : ROOF); }
    // A thick pale rim, its soffit, the bowl leaning out under it and the wall below
    const ea = h(a, 4), eb = h(b, 4), rim = 2.3, inside: V = [122, -14, -199], seam = i % 2 ? 1 : 0.95;
    s.face([p(a, 1, ea), p(b, 1, eb), p(b, 1.006, eb - rim), p(a, 1.006, ea - rim)], inside, shade(WHITE, 0.94));
    s.face([p(a, 1.006, ea - rim), p(b, 1.006, eb - rim), p(b, 0.965, eb - rim - 0.5), p(a, 0.965, ea - rim - 0.5)], [122, 40, -199], shade(PALE, 0.72));
    const mid = -14.9, low = (t: number): V => { const q = p(t, A.wall, 0); return [q[0], ground(q[2], q[0]), q[2]]; };
    s.face([p(a, 0.965, ea - rim - 0.5), p(b, 0.965, eb - rim - 0.5), p(b, A.wall + 0.012, mid), p(a, A.wall + 0.012, mid)], inside, shade(PALE, seam));
    s.face([p(a, A.wall + 0.012, mid), p(b, A.wall + 0.012, mid), p(b, A.wall + 0.012, mid - 0.7), p(a, A.wall + 0.012, mid - 0.7)], inside, STEEL);
    s.face([p(a, A.wall, mid - 0.4), p(b, A.wall, mid - 0.4), low(b), low(a)], inside, mixRgb(GLASS, PALE, 0.28));
  }
  // The lobby's flat roof edge, canopy and doors' band
  const L = A.lobby;
  slab(s, L.u[0], L.u[1] + 0.5, L.w[0] - 0.4, L.w[1] + 0.4, L.top - 0.1, L.top + 0.7, STEEL);
  slab(s, L.u[1] - 0.2, L.u[1] + 3.4, L.w[0] + 1, L.w[1] - 1, -30.3, -29.9, STEEL);
  for (const w of [L.w[0] + 1.6, L.w[1] - 1.6]) slab(s, L.u[1] + 2.9, L.u[1] + 3.15, w - 0.12, w + 0.12, ground(L.u[1] + 3, w), -30.3, STEEL);
  // The cone: white ribs over blue glass, rings at the neck, a lattice mast
  const T = A.tower, base = ground(T.u, T.w), at = (t: number, r: number, y: number): V => [T.w + Math.sin(t) * r, y, T.u + Math.cos(t) * r], H = T.top - base, wide = (y: number): number => T.foot + (T.neck - T.foot) * Math.min(1, Math.max(0, (y - base) / H)) ** 0.8;
  const floors = 11;
  for (let i = 0; i < T.ribs; i++) {
    const a = (i / T.ribs) * Math.PI * 2, b = ((i + 1) / T.ribs) * Math.PI * 2;
    for (let k = 0; k < floors; k++) { const y0 = base + (H * k) / floors, y1 = base + (H * (k + 1)) / floors, r0 = wide(y0), r1 = wide(y1); s.face([at(a, r0, y0), at(b, r0, y0), at(b, r1, y1), at(a, r1, y1)], [T.w, y0, T.u], k === 0 ? INK : (i * 7 + k * 5) % 9 === 0 ? mixRgb(GLASS, PALE, 0.35) : shade(GLASS, 0.9 + 0.12 * (k % 2))); }
    s.limb(Array.from({ length: 6 }, (_, k): [number, number, number, number] => { const y = base + (H * k) / 5, q = at(a, wide(y) + 0.08, y); return [q[0], q[1], q[2], 0.1]; }), 4, PALE);
    if (i % 2) g.limb(Array.from({ length: 5 }, (_, k): [number, number, number, number] => { const y = base + 7 + ((H - 8) * k) / 4, q = at((a + b) / 2, wide(y) + 0.05, y); return [q[0], q[1], q[2], 0.05]; }), 3, [0.75, 0.88, 1]);
  }
  for (let k = 1; k < floors; k++) { const y = base + (H * k) / floors, r = wide(y) + 0.06; s.lathe(T.w, y - 0.07, T.u, [[r - 0.1, 0], [r, 0], [r, 0.14], [r - 0.1, 0.14]], T.ribs, PALE); }
  s.lathe(T.w, -29.4 + 1.7, T.u, [[7.7, 0], [8.0, 0], [8.0, 1.5], [7.7, 1.5]], 32, tone("awningRed"));
  for (let k = 0; k < 4; k++) s.lathe(T.w, T.top + k * 1.05, T.u, [[T.neck - 0.4, 0], [T.neck + 0.75 - k * 0.12, 0.16], [T.neck + 0.75 - k * 0.12, 0.72], [T.neck - 0.4, 0.9]], 32, WHITE);
  s.lathe(T.w, T.top - 0.6, T.u, [[T.neck - 0.2, 0], [T.neck - 0.4, 4.6], [0, 5]], 24, PALE);
  g.lathe(T.w, T.top + 4.25, T.u, [[T.neck - 0.5, 0], [T.neck - 0.35, 0.12], [T.neck - 0.5, 0.24]], 24, [1, 0.35, 0.3]);
  const legs = 4, foot = T.top + 4.2, bays = 14, taper = (k: number): number => 2.3 * (1 - k / bays) + 0.28;
  for (let k = 0; k < bays; k++) for (let i = 0; i < legs; i++) {
    const y0 = foot + ((T.mast - foot) * k) / bays, y1 = foot + ((T.mast - foot) * (k + 1)) / bays, a = (i / legs) * Math.PI * 2 + 0.4, b = a + (Math.PI * 2) / legs, r0 = taper(k), r1 = taper(k + 1), q = (t: number, r: number, y: number, w: number): [number, number, number, number] => { const v = at(t, r, y); return [v[0], v[1], v[2], w]; };
    s.limb([q(a, r0, y0, 0.13), q(a, r1, y1, 0.12)], 4, PALE); s.limb([q(a, r0, y0, 0.07), q(b, r1, y1, 0.07)], 3, PALE); s.limb([q(b, r0, y0, 0.07), q(a, r1, y1, 0.07)], 3, PALE); s.limb([q(a, r1, y1, 0.07), q(b, r1, y1, 0.07)], 3, PALE);
  }
  g.lathe(T.w, T.mast, T.u, [[0.3, 0], [0.34, 0.3], [0, 0.6]], 8, [1, 0.3, 0.25]);
  // White fins down the 6th Avenue side, and the gravel roof with its machines
  for (const w of A.fins) { const [u] = [-262]; s.prism([[w - 0.5, ground(u, w), u - 6], [w + 0.5, ground(u, w), u - 6], [w + 0.5, ground(u, w), u + 8], [w - 0.5, ground(u, w), u + 8]], [[w - 0.5, -13.5, u + 3], [w + 0.5, -13.5, u + 3], [w + 0.5, -12, u + 8], [w - 0.5, -12, u + 8]], WHITE); }
  slab(s, -256.6, -171.4, 20.8, 51.5, A.podiumTop, A.podiumTop + 0.1, [0.36, 0.24, 0.18]); slab(s, -256.6, -225.5, 51.5, 91.6, A.podiumTop, A.podiumTop + 0.1, [0.36, 0.24, 0.18]);
  for (const [u, w] of [[-243, 30], [-232, 31], [-214, 29], [-207, 29.5], [-192, 30], [-240, 56]] as const) slab(s, u - 2.6, u + 2.6, w - 1.1, w + 1.1, A.podiumTop, A.podiumTop + 1.5, WHITE);
  // Marquee legs, bollard stones along the kerb
  for (const e of [-2.3, 2.3]) { const t = (-28 * Math.PI) / 180, u = -142.5 - Math.sin(t) * e, w = 21 + Math.cos(t) * e; slab(s, u - 0.35, u + 0.35, w - 0.3, w + 0.3, ground(u, w), -31.1, INK); }
  s.part([21, -31.25, -142.5], (-28 * Math.PI) / 180).box(0, 0, 0, 5.3, 4.5, 0.86, INK);
  for (let i = 0; i < 26; i++) { const w = 26 + i * 4.6; if (w < 146) { const u = -135.9 - Math.max(0, 40 - w) * 0.05; s.taper(w, ground(u, w), u, [0.95, 0.7], [0.8, 0.55], 1.35, [0.62, 0.58, 0.52], i); } }
  // Sweeping bands in the sandy paving, following the bowl
  const sand: readonly Rgb[] = [[0.74, 0.63, 0.47], [0.69, 0.58, 0.43], [0.78, 0.68, 0.53]];
  for (let k = 0; k < 9; k++) for (let i = 0; i < 40; i++) {
    const a = -1.08 + i * 0.07, b = a + 0.07, r = (t: number, j: number): [number, number] => arenaAt(t, arenaEdge(t) * A.wall + 1.5 + j * 2.6), ring = [r(a, k), r(b, k), r(b, k + 1), r(a, k + 1)];
    if (ring.some(([u, w]) => u > -135.2 || w < 12.6 || w > 147 || (u < -156 && w < 59 && w > 40) || u < -171)) continue;
    s.face(ring.map(([u, w]): V => [w, groundAt(...street(u, w)) + 0.075, u]), [ring[0]![1], -99, ring[0]![0]], sand[k % 3]!);
  }
  return m;
}

/** `flat` holds the thin paving, which shares the depth offset of the paths it lies on. */
export function fifthMesh(groundAt: HeightAt, flat?: MeshData): MeshData {
  const m = emptyMesh(), s = frame(m), f = frame(flat ?? m), F = FIFTH, T = F.terrace, ground = (u: number, w: number): number => groundAt(...street(u, w)), DARK: Rgb = [0.1, 0.13, 0.17], BROWN: Rgb = [0.35, 0.25, 0.21], CLAY: Rgb = [0.74, 0.33, 0.2], STONE = tone("stone");
  /** A folded roof over a span, with standing seams, and the walls under its two ends. */
  const folded = (u0: number, u1: number, prof: readonly (readonly [number, number])[], ends: readonly number[], foot: number): void => {
    for (let i = 0; i + 1 < prof.length; i++) {
      const [w0, y0] = prof[i]!, [w1, y1] = prof[i + 1]!;
      s.prism([[w0, y0 - 0.4, u0], [w0, y0 - 0.4, u1], [w1, y1 - 0.4, u1], [w1, y1 - 0.4, u0]], [[w0, y0, u0], [w0, y0, u1], [w1, y1, u1], [w1, y1, u0]], RUST);
      for (let u = u0 + 0.6; u < u1; u += 1.8) s.prism([[w0, y0, u - 0.04], [w0, y0, u + 0.04], [w1, y1, u + 0.04], [w1, y1, u - 0.04]], [[w0, y0 + 0.09, u - 0.04], [w0, y0 + 0.09, u + 0.04], [w1, y1 + 0.09, u + 0.04], [w1, y1 + 0.09, u - 0.04]], shade(RUST, 0.82));
      for (const u of ends) { const a = Math.min(w0, F.hall.front), b = w1; if (b < a) { const ya = y0 + ((y1 - y0) * (a - w0)) / (w1 - w0); s.prism([[a, foot, u - 0.2], [a, foot, u + 0.2], [b, foot, u + 0.2], [b, foot, u - 0.2]], [[a, ya - 0.4, u - 0.2], [a, ya - 0.4, u + 0.2], [b, y1 - 0.4, u + 0.2], [b, y1 - 0.4, u - 0.2]], DARK); } }
    }
  };
  const H = F.hall;
  folded(H.u[0], H.u[1], H.profile, H.wall, T);
  slab(s, H.wall[0], H.wall[1], H.front - 0.15, H.front + 0.15, T, -6.8, GLASS); slab(s, H.wall[0], H.wall[1], H.back - 0.2, H.back + 0.2, T, -8.6, DARK);
  for (let u = H.wall[0]; u <= H.wall[1] + 0.1; u += 4.05) slab(s, u - 0.14, u + 0.14, H.front, H.front + 0.3, T, -6.9, RUST);
  slab(s, H.wall[0], H.wall[1], H.front, H.front + 0.3, -11.4, -11.1, RUST);
  for (const u of [-209.5, -194.5, -179.5, -165.5]) { slab(s, u - 0.24, u + 0.24, -23.4, -22.9, T, -8.4, INK); s.limb([[-23.2, -11, u, 0.1], [-27.5, -7.6, u, 0.1]], 4, INK); }
  slab(s, H.u[0], H.u[1], -21.9, -21.5, -8.9, -8.2, shade(RUST, 0.7));
  slab(s, -220, -206, -58, -38, -8.5, -7.9, PALE); for (const w of [-40, -56]) slab(s, -218.6, -218.2, w - 0.2, w + 0.2, ground(-218.4, w) - 0.4, -8.5, INK);
  for (const [u0, u1, w0, w1, y] of [[-194, -186.5, -44, -36.5, -1.9], [-194, -174.5, -58, -47, -2.1], [-194, -184, -78, -60, -3.4]] as const) { slab(s, u0, u1, w0, w1, -8.4, y, BROWN); slab(s, u0 - 0.1, u1 + 0.1, w0 - 0.1, w1 + 0.1, y, y + 0.16, PALE); for (let u = u0 + 0.5; u < u1; u += 1) slab(s, u - 0.1, u + 0.1, w1, w1 + 0.09, -8.2, y, shade(BROWN, 0.82)); }
  slab(s, -205, -198, -73, -66, -4.6, -4.4, GLASS);
  const B = F.barn;
  folded(B.u[0], B.u[1], B.profile, [B.u[1] - 1.6], T); slab(s, B.u[0], B.u[1] - 1.6, -55.6, -55.2, T, -12.3, DARK); slab(s, B.u[0], B.u[1] - 1.6, -77, -76.6, T, -12.9, DARK);
  s.prism([[-44.5, -11.6, -166], [-44.5, -13, -157], [-54, -13, -157], [-54, -11.6, -166]], [[-44.5, -11.4, -166], [-44.5, -12.8, -157], [-54, -12.8, -157], [-54, -11.4, -166]], [0.3, 0.45, 0.55]);
  // Checkered terrace behind the front, its rail, tables and umbrellas
  slab(s, -214.8, -159.6, -33, -17, T - 0.1, T + 0.04, [0.75, 0.72, 0.68]); slab(s, -214.8, -207.2, -58, -33, T - 0.1, T + 0.04, [0.75, 0.72, 0.68]);
  for (let i = 0; i < 37; i++) for (let j = 0; j < 27; j++) { const u = -214.5 + i * 1.48, w = -17.6 - j * 1.48; if ((i + j) % 2 && (w > -32 || u < -208.6) && u < -160.6 && w > -57) s.face([[w, T + 0.11, u], [w - 1.48, T + 0.11, u], [w - 1.48, T + 0.11, u + 1.48], [w, T + 0.11, u + 1.48]], [w, -99, u], [0.44, 0.3, 0.27]); }
  const rail = (u0: number, w0: number, u1: number, w1: number, y: number): void => { const l = Math.hypot(u1 - u0, w1 - w0), n = Math.max(1, Math.round(l / 1.9)); for (const h of [0.55, 1.05]) s.limb([[w0, y + h, u0, 0.035], [w1, y + h, u1, 0.035]], 4, STEEL); for (let i = 0; i <= n; i++) { const u = u0 + ((u1 - u0) * i) / n, w = w0 + ((w1 - w0) * i) / n; s.box(w, y, u, 0.06, 1.05, 0.06, STEEL); } };
  rail(-214.6, -17.1, -160, -17.1, T); rail(-214.6, -17.1, -214.6, -57, T);
  const parasol = (u: number, w: number, y: number, c: Rgb): void => { s.box(w, y, u, 0.07, 2.5, 0.07, STEEL); s.lathe(w, y + 2.1, u, [[1.45, 0], [1.4, 0.06], [0, 0.55]], 8, c); s.lathe(w, y, u, [[0.45, 0.72], [0.45, 0.78], [0, 0.78]], 10, INK); for (const a of [0, 1.6, 3.1, 4.7]) s.box(w + Math.cos(a) * 0.85, y, u + Math.sin(a) * 0.85, 0.36, 0.46, 0.36, CLAY); };
  for (let i = 0; i < 9; i++) parasol(-211 + i * 5.7, -20 - (i % 2) * 1.4, T, i % 3 ? [0.88, 0.85, 0.78] : CLAY);
  slab(s, -200, -176, -31.4, -30.2, T, T + 1.1, BROWN); slab(s, -200.2, -175.8, -31.6, -30, T + 1.1, T + 1.2, PALE); // the terrace bar
  // Cabana deck over the store: grass edge, white tents, cream umbrellas
  const D = F.deck;
  slab(s, D.u[0], D.u[1], D.w[0], D.w[1], -23.9, D.y, STONE); slab(s, D.u[0], D.u[1], D.w[1] - 1.8, D.w[1], D.y, D.y + 0.3, tone("turf")); slab(s, D.u[1] - 1.9, D.u[1], D.w[0], D.w[1] - 1.8, D.y, D.y + 0.3, tone("turf"));
  rail(D.u[0], D.w[1] + 0.1, D.u[1], D.w[1] + 0.1, D.y); rail(D.u[1] + 0.1, D.w[1], D.u[1] + 0.1, D.w[0], D.y);
  for (let i = 0; i < 3; i++) { const w = -28.6 - i * 4.7, u0 = -156.6, u1 = -145.6; for (const u of [u0, (u0 + u1) / 2, u1]) for (const e of [0, -4.5]) s.box(w + e, D.y, u, 0.12, 2.5, 0.12, WHITE); s.prism([[w, D.y + 2.5, u0], [w - 4.6, D.y + 2.5, u0], [w - 4.6, D.y + 2.5, u1], [w, D.y + 2.5, u1]], [[w - 2.25, D.y + 3.7, u0], [w - 2.35, D.y + 3.7, u0], [w - 2.35, D.y + 3.7, u1], [w - 2.25, D.y + 3.7, u1]], [0.93, 0.9, 0.84]); slab(s, u0 + 1, u1 - 1, w - 3.6, w - 1.2, D.y, D.y + 0.45, WHITE); }
  for (let i = 1; i < 5; i++) parasol(-142.3, -28.6 - i * 3.3, D.y, [0.92, 0.88, 0.78]);
  // Weathered steel panels, the dark sign tower and the bays along 5th Avenue
  const e5 = F.street5;
  slab(s, -157.6, -143, -50.5, -44.2, -20.5, -12.6, INK); slab(s, -157.6, -143, -50.5, -44.4, -12.6, -12.4, PALE);
  for (let i = 0; i < 13; i++) slab(s, -157.5 + i * 1.12, -156.44 + i * 1.12, -44.3, -44.05, -19.9, -13 + 0.35 * ((i * 5) % 3), mixRgb(CLAY, [0.9, 0.48, 0.24], ((i * 7) % 5) / 5));
  slab(s, -163.5, -157, -44, -40.4, -20, -17, CLAY);
  const low = (w: number): number => ground(e5 + 0.6, w) - 0.6;
  slab(s, -143, e5, -51.2, -44.1, -26.2, -11, INK); for (const w of [-44.4, -50.9]) slab(s, -143, e5, w - 0.3, w + 0.3, low(w), -26.2, INK); slab(s, -137.6, -137.3, -50.9, -44.4, low(-47.5), -26.2, [0.16, 0.17, 0.19]);
  slab(s, -138.5, e5, -53.2, -51.2, low(-52), -11.6, CLAY); slab(s, -138.5, e5, -59, -53.2, low(-56), -12.4, DARK);
  for (let i = 0; i < 4; i++) slab(s, -136, e5 + 0.1, -59.6 - i * 5.6, -58.9 - i * 5.6, low(-65), -16.4, CLAY); slab(s, -136, e5 + 0.1, -76.4, -58.9, -17.6, -16.2, CLAY); slab(s, -136, e5 + 0.05, -76.4, -58.9, -23.6, -22.9, CLAY);
  for (let i = 0; i < 3; i++) { slab(s, -136.4, e5 - 0.6, -64.6 - i * 5.6, -59.6 - i * 5.6, low(-65), -17.6, GLASS); for (let k = 1; k < 4; k++) slab(s, -136, e5 - 0.5, -59.6 - i * 5.6 - k * 1.25 - 0.04, -59.6 - i * 5.6 - k * 1.25 + 0.04, low(-65), -17.6, INK); }
  rail(e5, -76.4, e5, -59, -16.2); for (let i = 0; i < 6; i++) { const w = -61 - i * 2.9; slab(s, -137.6, -135.2, w - 0.9, w + 0.9, -16.2, -15.5, BROWN); s.lathe(w, -15.6, -136.4, [[0.5, 0], [0.75, 0.6], [0.4, 1.3], [0, 1.5]], 7, [0.26, 0.4, 0.2]); }
  // Fifth Avenue. The projecting gallery continues around the north end
  // above the shops, with glass doors, yellow stools and a planted edge.
  const garden: Rgb = [.26,.42,.17], brass: Rgb = [.94,.64,.15];
  const shop = e5 - 1.85;
  slab(s,-137.6,shop,-92,-76.4,low(-86),-15.95,DARK);
  for (let i=0;i<4;i++) {
    const w=-77-i*3.8;
    slab(s,shop,shop+.11,w-3.24,w,low(w),-25,GLASS);
    slab(s,shop,shop+.2,w-3.24,w,-24.86,-18.8,GLASS);
    for(const y of [-28,-20.1]) slab(s,shop+.2,shop+.28,w-3.24,w,y,y+.1,INK);
    slab(s,shop,shop+.38,w,w+.5,low(w),-16.1,STEEL);
  }
  // Slender window mullions and inset paired doors below the gallery.
  for (let i=0;i<4;i++) {
    const w=-78.62-i*3.8;
    for (const offset of [-.85,0,.85]) {
      s.box(w+offset,-24.86,shop+.26,.072,6.06,.11,STEEL);
      s.box(w+offset,low(w),shop+.17,.08,-26.78-low(w),.12,INK);
    }
    s.box(w,-26.83,shop+.19,3.37,.14,.14,INK);
    if (i===1) {
      const base=ground(shop+.53,w);
      s.box(w,base,shop+.36,2.8,2.97,.28,INK);
      for (const side of [-1,1]) {
        s.box(w+side*.68,base+.18,shop+.54,1.24,2.64,.12,GLASS);
        s.box(w+side*.17,base+.78,shop+.66,.067,.71,.11,PALE);
      }
    }
  }
  // Keep seating inside the old facade line so the sidewalk stays clear.
  for(const w of [-78.64,-86.24,-90.04]) {
    const y=ground(shop+1,w);
    s.box(w,y-.34,shop+1.14,3.58,.53,1.85,STONE);
    rail(e5+.19,w-1.74,e5+.19,w+1.74,y+.19);
    s.lathe(w,y+.19,shop+1.14,[[.19,0],[.06,.12],[.06,.73],[.49,.74],[.49,.8],[0,.8]],8,STEEL);
    for(const side of [-1,1]) {
      s.box(w+side*.86,y+.19,shop+1.14,.11,.47,.11,STEEL);
      s.box(w+side*.86,y+.66,shop+1.14,.46,.08,.48,brass);
    }
  }
  slab(s,shop,e5,-92,-76.4,-25.45,-25.04,INK);
  slab(s,e5,e5+2.12,-92,-76.4,-25.45,-25.04,INK);
  rail(e5+1.85,-92,e5+1.85,-76.4,-25.04);
  slab(s,e5+1.85,e5+2.18,-92,-76.4,-25.04,-24.77,garden);
  for (let i=0;i<12;i++) {
    const w=-77.2-i*1.25;
    s.box(w,-25.04,e5+1,.09,.75,.09,STEEL);
    s.box(w,-24.3,e5+1,.42,.09,.4,brass);
    s.ball(w,-24.78,e5+2,.61,.22,.28,garden,6);
  }
  // Warm metal and glass around the existing recessed hall door.
  const threshold=ground(-137.2,-47.6);
  for (const side of [-1,1]) {
    s.box(-47.6+side*1.57,threshold,-137.13,.23,3.56,.35,brass);
    s.box(-47.6+side*2.31,threshold,-137.08,1.16,3.56,.16,GLASS);
  }
  s.box(-47.6,threshold+3.5,-137.06,5.88,.18,.31,brass);
  for (let i=0;i<3;i++) {
    const w=-62.1-i*5.6;
    for(const y of [-27.7,-20.4]) s.box(w,y,e5-.42,4.93,.13,.28,STEEL);
  }
  // Reinforce the recessed Skydeck entrance without covering its door.
  for (const w of [-50.2,-45]) slab(s,-137.45,e5,w-.1,w+.1,low(w),-26.15,STEEL);
  slab(s,-137.45,e5+.84,-50.87,-44.4,-26.48,-26.15,STEEL);
  for(let i=0;i<7;i++) slab(s,-137.3,e5+.78,-50.42+i*.9,-50.29+i*.9,-26.58,-26.48,BROWN);
  // Gallery on the brick lane. Keep the two food hall entrances clear.
  const laneY=ground(-215.5,-47)+4.22;
  slab(s,-215.87,-214.95,-55.1,-38.5,laneY+4.76,laneY+7.97,INK);
  slab(s,-216.43,-214.95,-66,-37,laneY-.24,laneY,INK);
  rail(-216.34,-66,-216.34,-37,laneY);
  for(let i=0;i<7;i++) {
    const w=-37.12-4.1*i;
    slab(s,-215.65,-214.97,w-3.8,w,laneY,laneY+4.54,GLASS);
    for(let j=0;j<4;j++) slab(s,-215.73,-215.61,w-3.8+j*.98,w-3.72+j*.98,laneY,laneY+4.54,STEEL);
    slab(s,-216.5,-216.19,w-3.88,w,laneY,laneY+.29,garden);
  }
  slab(s,-216.57,-214.98,-66,-37,laneY+4.54,laneY+4.87,STEEL);
  for(const w of [-40,-56]) slab(s,-218.48,-215.2,w-.2,w+.2,laneY+4.55,laneY+4.83,STEEL);
  // The dark corner box with slats, next to the store
  slab(s, -160.4, -154.6, -32, -17.2, ground(-157, -16) - 0.6, -14.8, [0.14, 0.17, 0.21]); slab(s, -160.5, -154.5, -32.1, -17.1, -14.8, -14.6, STEEL);
  for (let i = 0; i < 9; i++) slab(s, -154.6, -154.35, -18.6 - i * 1.5, -18.2 - i * 1.5, -23 + ((i * 3) % 4) * 0.7, -15.4 - ((i * 5) % 3) * 0.5, CLAY);
  // Brick lane between the towers and the food hall, with pale squares, planters, tables and strings of lamps
  const lay = (u0: number, u1: number, w0: number, w1: number, h: number, c: Rgb): void => f.face([[w0, ground(u0, w0) + h, u0], [w1, ground(u0, w1) + h, u0], [w1, ground(u1, w1) + h, u1], [w0, ground(u1, w0) + h, u1]], [w0, -99, u0], c);
  // A strip of poured concrete down the middle, broken by bands of brick (the brick itself: broadwayPaving.ts), with a slot drain along it
  for (const [w0, w1] of LANE_SLABS) for (let k = 0; k < 4; k++) for (let j = 0; j < 4; j++) { const du = (LANE_STRIP[1] - LANE_STRIP[0]) / 4, dw = (w1 - w0) / 4, u = LANE_STRIP[0] + k * du, w = w0 + j * dw; lay(u + 0.012, u + du - 0.012, w - 0.012, w + dw + 0.012, 0.125, shade([0.66, 0.63, 0.57], 0.96 + 0.08 * (((k * 7 + j * 5 + Math.round(w0)) % 5) / 4))); }
  for (let w = -17; w > -91; w -= 1.5) lay(LANE_STRIP[1] + 0.14, LANE_STRIP[1] + 0.36, w, w - 1.5, 0.13, [0.16, 0.15, 0.15]);
  // Pots at the feet of the balcony, benches between them
  for (let i = 0; i < 8; i++) { const w = -21.6 - i * 9.2, u = -227.9, y = ground(u, w); s.lathe(w, y, u, [[0.42, 0], [0.55, 0.62], [0.5, 0.64], [0, 0.6]], 12, [0.24, 0.25, 0.27]); for (const [a, h, r] of [[0, 1.5, 0.5], [0.22, 1.1, 0.42], [-0.2, 1.0, 0.4]] as const) s.lathe(w + a, y + 0.55, u + a, [[r * 0.5, 0], [r, h * 0.35], [r * 0.7, h * 0.75], [0, h]], 8, mixRgb([0.2, 0.36, 0.16], [0.42, 0.5, 0.2], ((i * 3) % 5) / 5)); }
  // The end of the lane: a dark bridge of shops across it with a picture wall over the passage, and a warm ceiling under it
  { const [w0, w1] = LANE_END, y = ground(-223, -88), low = y + 5.2, top = y + 14.6;
    slab(s, -230.7, -214.9, w1, w0, low, top, [0.13, 0.13, 0.15]); slab(s, -230.8, -214.8, w1 - 0.1, w0 + 0.12, low - 0.35, low, STEEL); slab(s, -230.8, -214.8, w1 - 0.1, w0 + 0.1, top, top + 0.3, STEEL);
    slab(s, -229.6, -216, w0, w0 + 0.3, y + 7.0, y + 13.9, INK); for (let k = 0; k < 7; k++) slab(s, -230 + k * 2.2, -228.1 + k * 2.2, w1 - 0.06, w1 - 0.02, low + 0.8, top - 0.8, GLASS);
    for (const u of [-230.3, -215.3]) for (const w of [w0 - 0.4, w1 + 0.4]) slab(s, u - 0.3, u + 0.3, w - 0.3, w + 0.3, y - 0.5, low, [0.13, 0.13, 0.15]);
    for (let k = 0; k < 13; k++) slab(s, -229.8 + k * 1.12, -229.6 + k * 1.12, w1 + 0.3, w0 - 0.3, low - 0.6, low - 0.35, [0.62, 0.42, 0.16]); }
  for (let i = 0; i < 5; i++) parasol(-217.4, -24.5 - i * 10.8, ground(-217.4, -24.5 - i * 10.8) + 0.1, i % 2 ? CLAY : [0.92, 0.88, 0.78]);
  for (let i = 0; i < 9; i++) { const w = -20 - i * 7.6, y = ground(-223, w) + 6.6; s.limb([[w, y + 0.7, -230.4, 0.02], [w, y, -223, 0.02], [w, y + 0.7, -215.2, 0.02]], 3, INK); }
  return m;
}
/** The lamps strung across the lane, which glow after dark. */
export function laneLamps(groundAt: HeightAt, lit: MeshData): void {
  const s = frame(lit);
  for (let i = 0; i < 9; i++) for (let k = 1; k < 12; k++) { const w = -20 - i * 7.6, t = k / 12, y = groundAt(...street(-223, w)) + 6.6 + 0.7 * (2 * t - 1) ** 2; s.box(w, y - 0.16, -230.4 + 15.2 * t, 0.12, 0.14, 0.12, [1, 0.9, 0.7]); }
  const y = groundAt(...street(-223, -88)) + 4.62; // under the bridge at the end
  for (let k = 0; k < 12; k++) slab(s, -229.2 + k * 1.12, -229.0 + k * 1.12, LANE_END[1] + 0.5, LANE_END[0] - 0.5, y, y + 0.05, [1, 0.8, 0.45]);
}
