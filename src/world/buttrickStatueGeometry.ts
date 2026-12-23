// Pure geometry for the bronze east of Buttrick Hall: a robed figure with a gavel. No Babylon imports. Frame and sizes: CONFIG.buttrickStatue.
import { CONFIG } from "../core/config";
import { emptyMesh, type MeshData, type V } from "./buildingGeometry";
import { add, addLimb, addOval, blend, cross, flat, lerp, mixV, scale, skin, smooth, sub, unit, wander, type Joint, type Paint, type Rgb } from "./conditionOfManGeometry";

const S = CONFIG.buttrickStatue, C = S.colors, TAU = Math.PI * 2;
const bell = (x: number, at: number, wide: number): number => Math.exp(-(((x - at) / wide) ** 2));
const power = (v: number, p: number): number => Math.sign(v) * Math.abs(v) ** p;
const times = (v: V, k: number): V => [v[0] * k, v[1] * k, v[2] * k];

/** Cast bronze: `hollow` 0..1 darkens the valleys, tops catch a paler bloom, hands and shoulders a little green. */
function patina(p: V, n: V, hollow: number, base: Rgb = C.bronze): Rgb {
  const lit = blend(base, C.shine, 0.5 * smooth(0.25, 1, n[1]) + 0.13 * wander(p, 23));
  const aged = blend(lit, C.green, 0.3 * smooth(0.2, 0.8, wander(p, 7) + 0.5 * n[1]) * smooth(1, 2.2, p[1]));
  return scale(blend(aged, C.dark, 0.88 * hollow), 1 + 0.07 * wander(p, 60) + 0.05 * wander(p, 140));
}
const plain = (base: Rgb = C.bronze, hollow = 0): Paint => (p, n) => patina(p, n, hollow, base);

/** Rounded pleats with sharp valleys, 0 in a valley and 1 on a crest. */
const pleat = (q: number): number => Math.abs(Math.sin(q)) ** 0.75;

type GownRow = readonly number[];
const rowAt = (y: number): number[] => {
  const R = S.gown.rows;
  let i = 0;
  while (i < R.length - 2 && R[i + 1]![0]! < y) i++;
  const a = R[i]!, b = R[i + 1]!, t = Math.min(1, Math.max(0, (y - a[0]!) / (b[0]! - a[0]!)));
  return a.map((v, k) => lerp(v, b[k]!, t));
};

/** The gown's front (or back) surface depth at x, without pleats. Hands and the leg are placed against it. */
export function gownDepth(x: number, y: number): number {
  const [, a, b] = rowAt(y) as [number, number, number];
  return b * Math.max(0, 1 - Math.abs(x / a) ** 2.3) ** (1 / 2.3);
}

/** Pleated gown, open down the front below the waist where it is drawn aside over the viewer's right leg. */
export function addGown(m: MeshData): void {
  const G = S.gown, hollow: number[][] = [];
  // Rows bunch where the front edge sweeps aside.
  const ys: number[] = [];
  G.rows.forEach((r: GownRow, i) => { const next = G.rows[i + 1]; ys.push(r[0]!); if (next) ys.push(lerp(r[0]!, next[0]!, 0.5)); });
  const rings = ys.map((y0, i) => {
    const [, a, b, open, deep] = rowAt(y0) as [number, number, number, number, number], row: number[] = [];
    const from = 0.002, to = TAU - Math.asin(Math.min(0.98, open / a)), up = y0 / 2.16;
    const at = (f: number, inset: number): V => {
      const q = Math.min(to, lerp(from, TAU, f)), s = Math.sin(q), c = Math.cos(q), e = 2 / 2.3; // pleats keep their place while the edge moves
      const drift = 0.9 * Math.sin(3 * q + 1) + 0.5 * Math.sin(7 * q + 2) + 0.22 * Math.sin(2.1 * y0 + 5 * q);
      const big = pleat(14.5 * q + drift), small = pleat(25 * q + 2 * drift + 0.7);
      const strong = 0.55 + 0.45 * Math.sin(5.3 * q + 0.8) ** 2, fold = (0.7 * big + 0.3 * small) * strong;
      const lip = Math.exp((from - q) * 12) + Math.exp((q - to) * 12); // the two front edges roll forward
      const out = deep * (fold - 0.75) + 0.014 * lip * (1 - 0.6 * up) - inset;
      if (inset === 0) row.push(Math.min(1, 1.05 * (1 - fold) ** 1.25 + 0.25 * bell(y0, 2.12, 0.06)) * (1 - 0.6 * lip) * smooth(0, 0.015, deep));
      else row.push(1);
      const n = unit([s / a, 0, c / b]), base: V = [a * power(s, e), 0, b * power(c, e)];
      // The hem lies uneven, rides up at the centre front and starts above the shoes.
      const hem = G.hem[0] - 0.045 * smooth(0.05, 0.3, Math.abs(base[0])) - 0.035 * smooth(0, -0.3, base[0]) * smooth(0, 0.1, base[2]) + G.hem[1] * 0.3 * Math.sin(7 * q) + 0.004 * fold;
      const y = hem + (y0 / 2.16) * (2.16 - hem + 0.03);
      return [base[0] + n[0] * out, y, base[2] + n[2] * out];
    };
    const ring: V[] = [];
    for (let k = 0; k < G.around; k++) ring.push(at(k / (G.around - 1), 0));
    for (let k = 0; k < G.inner; k++) ring.push(at(1 - k / (G.inner - 1), 0.03));
    hollow[i] = row;
    return ring;
  });
  // A dark strip fills the closed front seam almost flush, so the thin side walls of the slit never sparkle edge on.
  const seam = [1.34, 1.45, 1.6, 1.85, 2.0, 2.1].map((y): [V, V] => { const z = gownDepth(0, y) - 0.004; return [[0.01, y, z], [-0.014, y, z]]; });
  for (let i = 0; i < seam.length - 1; i++) flat(m, [seam[i]![0], seam[i]![1], seam[i + 1]![1], seam[i + 1]![0]], [0, 0, 1], C.dark);
  skin(m, rings, (p, n, i, j) => patina(p, n, hollow[i]![j]!, blend(C.brown, C.bronze, 0.5 + 0.5 * smooth(0.05, 0.7, p[1] + 0.25 * wander(p, 9)))));
}

/** Trousers, vest front and shoes seen through the parted gown. */
function addLegs(m: MeshData): void {
  // Leg sections: y, centre x, centre z, half width, half depth. The front carries a pressed crease.
  const leg = (rows: readonly (readonly number[])[], shade: number): void => {
    const n = 36, rings = rows.map(([y, x, z, a, b]) => Array.from({ length: n }, (_, k): V => {
      const q = (k / n) * TAU, s = Math.sin(q), c = Math.cos(q), crease = 0.02 * bell(Math.atan2(s, c), 0, 0.16);
      const ripple = 0.006 * Math.sin(y! * 26 + 3 * s) * smooth(0.9, 0.1, y!) + 0.008 * Math.sin(y! * 30 + 7 * s) * smooth(0.85, 1.2, y!);
      return [x! + s * (a! + ripple), y!, z! + c * (b! + ripple) + crease];
    }));
    skin(m, rings, (p, n2) => {
      const pale = smooth(0.8, 0.9, p[1] + 0.05 * wander(p, 40)), edge = smooth(0.6, 0.98, Math.abs(n2[0]));
      return patina(p, n2, Math.min(1, shade + 0.75 * edge + 0.6 * smooth(1.18, 1.36, p[1])), blend(C.brown, C.pale, 0.7 * pale));
    });
  };
  leg([[0.09, -0.15, 0.12, 0.098, 0.105], [0.1, -0.15, 0.12, 0.103, 0.11], [0.2, -0.148, 0.124, 0.098, 0.105], [0.32, -0.146, 0.13, 0.1, 0.102], [0.46, -0.142, 0.14, 0.106, 0.1], [0.6, -0.138, 0.152, 0.11, 0.1], [0.75, -0.132, 0.16, 0.114, 0.1],
    [0.88, -0.124, 0.15, 0.12, 0.103], [1.02, -0.112, 0.138, 0.125, 0.105], [1.16, -0.1, 0.135, 0.128, 0.106], [1.34, -0.08, 0.13, 0.13, 0.1], [1.5, -0.07, 0.09, 0.12, 0.09]], 0.05);
  leg([[0.1, 0.125, -0.02, 0.09, 0.1], [0.12, 0.125, -0.02, 0.095, 0.105], [0.3, 0.125, -0.02, 0.098, 0.105], [0.55, 0.12, -0.01, 0.1, 0.1]], 0.45);
  // Shoes: a sole and an upper from heel to toe: z, half width, height.
  for (const [x, z, turn] of [[-0.152, 0.132, -0.1], [0.128, 0.01, 0.2]] as const) {
    const rows = [[-0.137, 0.001, 0.001], [-0.136, 0.03, 0.07], [-0.133, 0.047, 0.09], [-0.12, 0.058, 0.105], [-0.08, 0.062, 0.125], [0, 0.063, 0.13], [0.06, 0.07, 0.105], [0.12, 0.074, 0.08], [0.17, 0.066, 0.066], [0.2, 0.046, 0.052], [0.212, 0.015, 0.03], [0.214, 0.001, 0.001]] as const;
    const place = (a: number, y: number, b: number): V => [x + a * Math.cos(turn) + b * Math.sin(turn), y, z - a * Math.sin(turn) + b * Math.cos(turn)];
    skin(m, rows.map(([b, w, h]) => Array.from({ length: 20 }, (_, k) => { const q = (k / 20) * TAU, up = Math.sin(q); return place(w * power(Math.cos(q), 0.7), 0.02 + (up > 0 ? h * up : 0.004 * up), b); })), (p, n) => patina(p, n, n[2] < -0.3 ? 0.5 : 0.12, C.brown));
    skin(m, rows.map(([b, w]) => Array.from({ length: 12 }, (_, k) => { const q = (k / 12) * TAU; return place((w + 0.009) * power(Math.cos(q), 0.6), 0.01 + 0.016 * power(Math.sin(q), 0.5), b * 1.045); })), plain(C.brown, 0.35));
  }
}

const spline = (p: readonly (readonly number[])[], i: number, t: number): number[] => {
  const g = (k: number): readonly number[] => p[Math.min(p.length - 1, Math.max(0, k))]!;
  return g(i).map((_, q) => { const [a, b, c, d] = [g(i - 1)[q]!, g(i)[q]!, g(i + 1)[q]!, g(i + 2)[q]!]; return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); });
};

/** A full gathered sleeve, long pleats from the shoulder turning into rolls round the elbow, with a dark open mouth at the wrist. */
function addSleeve(m: MeshData, stations: readonly (readonly number[])[], side: number): void {
  const Z = S.sleeves, path: number[][] = [];
  for (let i = 0; i < stations.length - 1; i++) for (let k = 0; k < Z.steps; k++) path.push(spline(stations, i, k / Z.steps));
  path.push([...stations[stations.length - 1]!]);
  const hollow: number[][] = [], rings: V[][] = [], n = path.length;
  let a: V = unit([side * 0.8, 0.6, 0]);
  const at = (i: number): V => path[Math.min(n - 1, Math.max(0, i))]!.slice(0, 3) as V;
  let d: V = [0, 0, 1], b: V = [0, 0, 1];
  const ring = (c: V, ra: number, rb: number, t: number, deep: number, inside: boolean): void => {
    const row: number[] = [];
    rings.push(Array.from({ length: Z.around }, (_, k) => {
      const q = (k / Z.around) * TAU, low = smooth(0.35, 0.6, t);
      const long = pleat(5 * q + 0.8 + 1.4 * t + 0.4 * Math.sin(2 * q)), roll = pleat(t * 17 + 1.9 * Math.cos(q + 0.6) + 0.7 * Math.sin(2 * q + 1) + 0.4 * Math.sin(3 * q));
      const fold = lerp(long, roll, 0.75 * low), out = deep * (fold - 0.6);
      row.push(inside ? 1 : Math.min(1, 1.05 * (1 - fold) ** 1.3 * smooth(0, 0.01, deep)));
      return add(add(c, a, Math.cos(q) * (ra + out)), b, Math.sin(q) * (rb + out));
    }));
    hollow.push(row);
  };
  for (let i = 0; i < n; i++) {
    d = unit(sub(at(i + 1), at(i - 1)));
    a = unit(sub(a, times(d, a[0] * d[0] + a[1] * d[1] + a[2] * d[2])));
    b = cross(d, a);
    const t = i / (n - 1);
    ring(at(i), path[i]![3]!, path[i]![4]!, t, 0.05 * smooth(0, 0.35, t) * (1 - 0.6 * smooth(0.85, 1, t)), false);
  }
  const [, , , ra, rb] = path[n - 1] as [number, number, number, number, number], c = at(n - 1);
  for (const [back, k] of [[-0.012, 0.82], [0.03, 0.74], [0.11, 0.6], [0.12, 0.001]] as const) ring(add(c, d, -back), ra * k, rb * k, 1, 0, true);
  skin(m, rings, (p, nn, i, j) => patina(p, nn, hollow[i]![j]!));
}

/** A hand from the wrist: palm, four bent fingers and a thumb. `across` runs from the little finger to the forefinger. */
function addHand(m: MeshData, wrist: V, dir: V, across: V, curl: readonly number[], thumb: readonly Joint[]): void {
  const d = unit(dir), w = unit(across), out = unit(cross(w, d)), o = out[2] < 0 ? times(out, -1) : out; // o: the back of the hand, toward the viewer
  const paint: Paint = (p, n) => patina(p, n, 0.1 + 0.55 * smooth(0.2, -0.6, n[2]), blend(C.bronze, C.green, 0.15));
  const slab = [[-0.05, 0.034, 0.027], [0, 0.036, 0.026], [0.05, 0.05, 0.027], [0.1, 0.057, 0.025], [0.128, 0.053, 0.02], [0.138, 0.03, 0.01]] as const;
  skin(m, slab.map(([l, a, b]) => Array.from({ length: 18 }, (_, k) => {
    const q = (k / 18) * TAU, x = Math.cos(q), y = Math.sin(q), tendon = y > 0 ? 0.004 * pleat(x * 6.3) * smooth(0, 0.08, l) : 0;
    return add(add(add(wrist, d, l), w, a * power(x, 0.8)), o, b * power(y, 0.85) + tendon);
  })), paint);
  [-0.04, -0.0135, 0.0135, 0.04].forEach((s, i) => {
    const long = [0.8, 0.96, 1, 0.92][i]! * 0.128, r = [0.0125, 0.0145, 0.015, 0.0145][i]!, joints: Joint[] = [];
    let p = add(add(add(wrist, d, 0.112), w, s), o, 0.004), h = 0;
    joints.push([...p, r]);
    [0.42, 0.33, 0.25].forEach((part, k) => {
      h += curl[k]!;
      p = add(add(add(p, d, long * part * Math.cos(h)), o, -long * part * Math.sin(h)), w, -s * 0.08);
      joints.push([...p, r * [1, 0.92, 0.72][k]!]);
    });
    addLimb(m, joints, paint, 9, 3);
  });
  addLimb(m, thumb, paint, 9, 3);
}

function addArms(m: MeshData): void {
  addSleeve(m, S.sleeves.right, 1);
  addSleeve(m, S.sleeves.left, -1);
  // The figure's right hand holds the gavel across the front.
  const wrist: V = [0.475, 1.655, 0.35], dir: V = [-0.86, -0.42, 0.2];
  addLimb(m, [[0.53, 1.64, 0.13, 0.05], [0.505, 1.66, 0.25, 0.046], [...wrist, 0.038]], plain(C.bronze, 0.3), 14, 3);
  addHand(m, wrist, dir, [-0.42, 0.88, 0.1], [0.5, 0.75, 0.6], [[0.44, 1.675, 0.345, 0.021], [0.395, 1.672, 0.365, 0.02], [0.345, 1.634, 0.372, 0.017], [0.305, 1.592, 0.37, 0.012]]);
  const grip: V = [0.37, 1.572, 0.335], block: V = [0.214, 1.516, 0.385];
  addLimb(m, [[...grip, 0.014], [...mixV(grip, block, 0.45), 0.012], [...block, 0.015]], plain(C.bronze, 0.1), 12, 2);
  const axis = unit([-0.27, 0.95, 0.1]), u = unit(cross(axis, [0, 0, 1])), v = cross(u, axis);
  const lathe = [[-0.08, 0.004], [-0.08, 0.044], [-0.074, 0.05], [-0.056, 0.05], [-0.05, 0.043], [-0.043, 0.043], [-0.038, 0.049], [0, 0.051], [0.038, 0.049], [0.043, 0.043], [0.05, 0.043], [0.056, 0.05], [0.074, 0.05], [0.08, 0.044], [0.08, 0.004]] as const;
  skin(m, lathe.map(([h, r]) => Array.from({ length: 22 }, (_, k) => add(add(add(block, axis, h), u, r * Math.cos((k / 22) * TAU)), v, r * Math.sin((k / 22) * TAU)))), (p, n, i) => patina(p, n, i === 4 || i === 5 || i === 9 || i === 10 ? 0.7 : 0.08));
  // The left hand hangs loose against the gown.
  const rest: V = [-0.425, 1.415, 0.325];
  addLimb(m, [[-0.5, 1.5, 0.13, 0.05], [-0.465, 1.455, 0.245, 0.046], [...rest, 0.038]], plain(C.bronze, 0.3), 14, 3);
  addHand(m, rest, [0.27, -0.95, 0.02], [0.95, 0.27, 0.12], [0.18, 0.3, 0.25], [[-0.4, 1.4, 0.315, 0.021], [-0.355, 1.345, 0.325, 0.02], [-0.33, 1.28, 0.325, 0.017], [-0.325, 1.235, 0.318, 0.012]]);
}

/** The hood worn over the gown: a soft rolled cowl over both shoulders that dips at the front and hangs in a fold down the back. */
function addCowl(m: MeshData): void {
  const around = 96, top = 22, under = 6, hollow: number[][] = [];
  const rings = Array.from({ length: around }, (_, i) => {
    const q = (i / around) * TAU, s = Math.sin(q), c = Math.cos(q), front = Math.max(0, c), back = Math.max(0, -c), side = Math.abs(s), row: number[] = [];
    const inner: V = [0.012 + 0.1 * s, 2.385 - 0.18 * front ** 1.6 - 0.01 * back, 0.02 + (c > 0 ? 0.135 : 0.1) * c];
    const outer: V = [0.49 * power(s, 0.8), 2.125 - 0.06 * front ** 2.5 - 0.42 * back ** 3 + 0.03 * side ** 4, (c > 0 ? 0.24 : 0.265) * power(c, 0.85)];
    const lift = 0.026 * side + 0.01 * front + 0.025 * back; // crowned over the shoulder
    const ring: V[] = [];
    for (let k = 0; k < top; k++) {
      const t = k / (top - 1), roll = pleat(t * Math.PI * 3.1 + 0.35 * Math.sin(2 * q + 0.4) + 0.2 * Math.sin(5 * q)), p = mixV(inner, outer, t);
      const h = lift * Math.sin(Math.PI * t) + 0.019 * (roll - 0.4) * smooth(0, 0.12, t);
      row.push(Math.min(1, 1.1 * (1 - roll) ** 1.2));
      ring.push([p[0] + s * h * 0.55, p[1] + h * (1 - 0.35 * back), p[2] + c * h * 0.75]);
    }
    for (let k = 0; k < under; k++) {
      const t = 1 - k / (under - 1), p = mixV(inner, outer, t);
      row.push(k ? 1 : 0.6);
      ring.push([p[0] * 0.985, p[1] - 0.022, p[2] * 0.97]);
    }
    hollow.push(row);
    return ring;
  });
  skin(m, rings, (p, n, i, j) => patina(p, n, hollow[i]![j]!, blend(C.bronze, C.green, 0.22)), 0);
}

/** Generic sculpted head: brow, sockets, nose, mouth, chin, ears and combed hair. */
export function addHead(m: MeshData): void {
  const H = S.head, [a, b, c] = H.half, hollow: number[][] = [], hair: number[][] = [];
  const rings = Array.from({ length: H.rows }, (_, i) => {
    const g = (i / (H.rows - 1)) * 2 - 1, e = (Math.PI / 2) * 0.998 * (0.5 * g + 0.5 * g ** 3 - 0.2 * (1 - g * g)), up = Math.sin(e), flatR = Math.cos(e), dark: number[] = [], comb: number[] = [];
    const ring = Array.from({ length: H.around }, (_, j): V => {
      const f = (j / H.around) * 2 - 1, q = Math.PI * (0.55 * f + 0.45 * f ** 3), s = Math.sin(q), cz = Math.cos(q), y = b * up; // more points across the face
      const jaw = 1 - 0.14 * smooth(-0.02, -0.17, y) * smooth(-0.6, 0.8, cz), full = flatR ** 0.86;
      let x = a * s * full * jaw, z = c * cz * full * (cz > 0 ? 0.93 : 1), hole = 0;
      const face = smooth(0.15, 0.6, cz), ax = Math.abs(x);
      const nose = 0.019 * bell(y, -0.05, 0.017) + 0.017 * smooth(-0.066, -0.05, y) * smooth(0.035, -0.03, y);
      z += face * nose * bell(x, 0, 0.012 + 0.006 * smooth(0, -0.055, y));
      z += face * 0.012 * bell(y, -0.058, 0.011) * bell(ax, 0.017, 0.008); // nostril wings
      const socket = bell(ax, 0.042, 0.021) * bell(y, 0.002, 0.014), lid = bell(ax, 0.042, 0.016) * bell(y, -0.001, 0.0075);
      z += face * (-0.019 * socket + 0.013 * lid + 0.007 * bell(ax, 0.042, 0.018) * (bell(y, 0.009, 0.0035) + 0.6 * bell(y, -0.011, 0.0035)) + 0.009 * bell(y, 0.027, 0.011) * bell(ax, 0.042, 0.03));
      z += face * (0.007 * bell(ax, 0.06, 0.022) * bell(y, -0.04, 0.022) - 0.006 * bell(ax, 0.045 + 0.2 * (-0.06 - y), 0.007) * bell(y, -0.082, 0.02));
      z += face * (0.006 * bell(y, -0.091, 0.006) + 0.006 * bell(y, -0.107, 0.007) - 0.006 * bell(y, -0.099, 0.0035)) * bell(x, 0, 0.034);
      z += face * (0.018 * bell(y, -0.15, 0.02) * bell(x, 0, 0.034) - 0.006 * bell(y, -0.124, 0.008) * bell(x, 0, 0.03));
      hole = face * (0.75 * bell(ax, 0.042, 0.02) * (bell(y, 0.0165, 0.004) + 0.7 * bell(y, 0.0045, 0.003) + 0.5 * bell(y, -0.0075, 0.003)) + 0.8 * bell(y, -0.099, 0.004) * bell(x, 0, 0.034) + 0.6 * bell(y, -0.073, 0.007) * bell(x, 0, 0.02) + 0.35 * bell(ax, 0.02, 0.006) * bell(y, -0.04, 0.02));
      // Hair: over the crown, above the ears and down the nape, parted on one side and combed across.
      const line = 0.1 - 0.014 * bell(x, 0.07, 0.03) - 0.06 * smooth(0.55, 0.15, cz) - 0.12 * smooth(-0.12, -0.5, cz), grown = smooth(line - 0.006, line + 0.01, y);
      const strand = pleat(60 * x + 26 * z + 5 * Math.sin(20 * z)), part = bell(x, 0.052, 0.007) * smooth(0.1, 0.13, y);
      const puff = grown * (0.014 + 0.006 * strand - 0.01 * part);
      const n = unit([x / a, y / b, z / c]);
      dark.push(Math.min(1, Math.max(hole, grown * (0.5 * (1 - strand) + 0.5 * part))));
      comb.push(grown);
      return [H.at[0] + x + n[0] * puff, H.at[1] + y + n[1] * puff, H.at[2] + z + n[2] * puff];
    });
    hollow.push(dark); hair.push(comb);
    return ring;
  });
  skin(m, rings, (p, n, i, j) => patina(p, n, Math.max(hollow[i]![j]!, 0.5 * smooth(-0.1, -0.8, n[1])), blend(C.bronze, C.shine, 0.12 + 0.2 * hair[i]![j]!)));
  for (const s of [-1, 1]) {
    const ear = add([...H.at], [s * 0.122, -0.012, -0.012]);
    addOval(m, ear, [s * 0.011, 0, 0.006], [0, 0.038, -0.006], [-s * 0.004, 0.004, 0.022], plain(C.bronze, 0.1), 14, 9);
    addOval(m, add(ear, [s * 0.007, 0.004, 0.003]), [s * 0.008, 0, 0], [0, 0.02, 0], [0, 0, 0.01], plain(C.bronze, 0.75), 10, 7);
  }
}

/** Neck, shirt collar and the knot of a tie in the opening of the cowl. */
function addCollar(m: MeshData): void {
  const x = S.head.at[0], oval = (y: number, a: number, b: number, z: number, dip = 0): V[] => Array.from({ length: 28 }, (_, k): V => { const q = (k / 28) * TAU; return [x + a * Math.sin(q), y - dip * Math.max(0, Math.cos(q)) ** 2, z + b * Math.cos(q)]; });
  skin(m, [oval(2.16, 0.092, 0.095, 0.01), oval(2.28, 0.08, 0.082, 0.018), oval(2.36, 0.076, 0.08, 0.024), oval(2.45, 0.078, 0.082, 0.03)], plain(C.bronze, 0.4));
  skin(m, [oval(2.2, 0.098, 0.11, 0.018), oval(2.29, 0.095, 0.103, 0.018, 0.012), oval(2.35, 0.087, 0.094, 0.022, 0.05), oval(2.352, 0.08, 0.085, 0.022, 0.05), oval(2.3, 0.078, 0.082, 0.022, 0.03)], plain(C.bronze, 0.12));
  for (const s of [-1, 1]) { // collar points
    const top: V = [x + s * 0.016, 2.302, 0.122], out: V = [x + s * 0.082, 2.325, 0.082], tip: V = [x + s * 0.062, 2.232, 0.138];
    const n = unit([s * 0.35, 0.15, 1]), rgb = patina(tip, n, 0.05, C.bronze), back = (p: V): V => add(p, n, -0.012);
    flat(m, [top, out, tip], n, rgb);
    for (const [p, r] of [[top, tip], [tip, out]] as const) flat(m, [p, r, back(r), back(p)], unit([p === top ? -s : s, -0.5, 0.2]), scale(rgb, 0.4));
  }
  const tie = (y: number, w: number, z: number): V[] => Array.from({ length: 12 }, (_, k): V => { const q = (k / 12) * TAU; return [x + w * power(Math.cos(q), 0.7), y, z + 0.014 * Math.sin(q)]; });
  skin(m, [tie(2.302, 0.012, 0.118), tie(2.298, 0.023, 0.122), tie(2.258, 0.016, 0.134), tie(2.25, 0.014, 0.13), tie(2.2, 0.026, 0.142), tie(2.14, 0.034, 0.15)], plain(C.bronze, 0.2));
}

/** Everything cast in bronze, with its low square plinth under y 0. */
export function statueMesh(): MeshData {
  const m = emptyMesh(), P = S.plinth, h = P.size / 2;
  addGown(m); addLegs(m); addArms(m); addCowl(m); addCollar(m); addHead(m);
  const tone = (y: number): Rgb => scale(C.plinth, y);
  flat(m, [[-h, 0, -h], [h, 0, -h], [h, 0, h], [-h, 0, h]], [0, 1, 0], tone(1.05));
  for (const [x, z] of [[1, 0], [0, 1], [-1, 0], [0, -1]] as const) flat(m, [[-1, 0], [1, 0], [1, -P.height], [-1, -P.height]].map(([s, y]): V => [(x + s! * z) * h, y!, (z - s! * x) * h]), [x, 0, z], tone(0.95));
  return m;
}

/** Tapered granite block, y 0 at its top. The front (+z) uses the left half of the texture, which carries the name; the rest the right half. */
export function pedestalMesh(): MeshData {
  const m = emptyMesh(), P = S.pedestal, t = P.top / 2, deep = P.height + P.sink, b = t + ((P.bottom - P.top) / 2) * (deep / P.height), white: Rgb = [1, 1, 1];
  const uv = (from: number, pts: readonly (readonly [number, number])[]): void => { m.uvs.splice(from * 2, 8, ...pts.flat()); };
  for (const [x, z] of [[0, 1], [1, 0], [-1, 0], [0, -1]] as const) {
    const from = m.positions.length / 3, slope = (b - t) / deep, u0 = z === 1 ? 0 : 0.5;
    // From the viewer's left to right along the top, then back along the bottom.
    flat(m, ([[1, 0, t], [-1, 0, t], [-1, -deep, b], [1, -deep, b]] as const).map(([s, y, r]): V => [(x + s * z) * r, y, (z - s * x) * r]), unit([x, slope, z]), white);
    const low = 1 - deep / P.height; // below 0 repeats the foot of the block, hidden in the ground
    uv(from, [[u0 + 0.002, 1], [u0 + 0.498, 1], [u0 + 0.498, low], [u0 + 0.002, low]]);
  }
  const from = m.positions.length / 3;
  flat(m, [[t, 0, t], [-t, 0, t], [-t, 0, -t], [t, 0, -t]], [0, 1, 0], white);
  uv(from, [[0.502, 0], [0.998, 0], [0.998, 0.4], [0.502, 0.4]]);
  return m;
}
