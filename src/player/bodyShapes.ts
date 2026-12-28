import type { CrowdLook } from "./broadwayLook";
// Pure low-poly body geometry and the list of pieces a look wears. Each piece hangs off one joint of the avatar rig and is
// painted one color slot, so the player can merge its pieces per joint and the crowd can thin-instance each piece shape once.
import { CONFIG } from "../core/config";
import { BAG_COLORS, BAGS, BOTTOM_COLORS, BOTTOMS, BUILDS, CLOTH_COLORS, GLASSES, HAIR_COLORS, HAIR_STYLES, HATS, HERITAGES, SHOE_COLORS, SHOES, SKIN_TONES, TOPS, type Look, type RGB, BROWS, EYE_COLORS, FACE_SHAPES } from "./character";

export interface Geo { positions: number[]; indices: number[] }
export type Bone = "torso" | "head" | "upperArm" | "forearm" | "thigh" | "shin" | "foot";
export type Slot = "print" | "skin" | "nose" | "lip" | "eye" | "brow" | "hair" | "stubble" | "top" | "bottom" | "shoe" | "sole" | "bag" | "frame" | "hat" | "scarf" | "cup" | "phone" | "umbrella";
type V3 = readonly [number, number, number];
/** key names a shape shared by everyone who wears it; scale (about pivot, in joint space) is per look. */
/** side: 0 left, 1 right for a piece worn on only one of a sided bone's two; omitted means both. */
export interface Piece { bone: Bone; key: string; slot: Slot; scale: V3; pivot: V3; side?: 0 | 1 }

/** Ring of a loft: height, radii across and front to back, and the ring center offset. */
interface Ring { y: number; rx: number; rz: number; x?: number; z?: number }

/** Tube through elliptical rings stacked along y, k = 0 facing +z. Caps fan from the ring center.
 * Babylon is left handed, so seen from outside every triangle winds clockwise. */
export function loft(rings: readonly Ring[], seg: number, capBottom = true, capTop = true): Geo {
  const positions: number[] = [], indices: number[] = [];
  for (const r of rings) for (let k = 0; k < seg; k++) {
    const a = (2 * Math.PI * k) / seg;
    positions.push((r.x ?? 0) + r.rx * Math.sin(a), r.y, (r.z ?? 0) + r.rz * Math.cos(a));
  }
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < seg; k++) {
    const a = i * seg + k, b = i * seg + ((k + 1) % seg), c = a + seg, d = b + seg;
    indices.push(a, c, b, b, c, d);
  }
  const cap = (ring: number, top: boolean) => {
    const r = rings[ring]!, o = positions.length / 3;
    positions.push(r.x ?? 0, r.y, r.z ?? 0);
    for (let k = 0; k < seg; k++) {
      const a = ring * seg + k, b = ring * seg + ((k + 1) % seg);
      indices.push(...(top ? [o, b, a] : [o, a, b]));
    }
  };
  if (capBottom) cap(0, false);
  if (capTop) cap(rings.length - 1, true);
  return { positions, indices };
}

/** Ellipsoid from three rings and two caps: about 6 * seg triangles. */
export const ellipsoid = (x: number, y: number, z: number, rx: number, ry: number, rz: number, seg = 6): Geo =>
  loft([{ y: y - ry * 0.75, rx: rx * 0.66, rz: rz * 0.66, x, z }, { y, rx, rz, x, z }, { y: y + ry * 0.75, rx: rx * 0.66, rz: rz * 0.66, x, z }], seg);

/** Box from a 4 sided loft, 16 triangles. The loft puts corners on the axes, so a 45 degree turn lines the faces up with x and z. */
export function box(w: number, h: number, d: number, x = 0, y = 0, z = 0): Geo {
  const r = Math.SQRT1_2, c = Math.SQRT1_2;
  return move(loft([{ y: -0.5, rx: r, rz: r }, { y: 0.5, rx: r, rz: r }], 4), (p) => [x + w * (p[0] * c + p[2] * c), y + h * p[1], z + d * (p[2] * c - p[0] * c)]);
}

export function move(g: Geo, f: (p: V3) => V3): Geo {
  const positions: number[] = [];
  for (let i = 0; i < g.positions.length; i += 3) positions.push(...f([g.positions[i]!, g.positions[i + 1]!, g.positions[i + 2]!]));
  return { positions, indices: g.indices };
}

export const rotX = (angle: number, cy = 0, cz = 0) => (p: V3): V3 => {
  const c = Math.cos(angle), s = Math.sin(angle), y = p[1] - cy, z = p[2] - cz;
  return [p[0], cy + y * c - z * s, cz + y * s + z * c];
};
export const rotZ = (angle: number, cx = 0, cy = 0) => (p: V3): V3 => {
  const c = Math.cos(angle), s = Math.sin(angle), x = p[0] - cx, y = p[1] - cy;
  return [cx + x * c - y * s, cy + x * s + y * c, p[2]];
};

export function join(...parts: Geo[]): Geo {
  const out: Geo = { positions: [], indices: [] };
  for (const g of parts) {
    const o = out.positions.length / 3;
    out.positions.push(...g.positions);
    out.indices.push(...g.indices.map((i) => i + o));
  }
  return out;
}

/** Scales a piece about its pivot. */
export function scaleGeo(g: Geo, s: V3, p: V3): Geo {
  return move(g, (v) => [p[0] + (v[0] - p[0]) * s[0], p[1] + (v[1] - p[1]) * s[1], p[2] + (v[2] - p[2]) * s[2]]);
}

const mirrorX = (g: Geo): Geo => { // mirrored copy, winding flipped so it still faces out
  const m = move(g, (p) => [-p[0], p[1], p[2]]);
  const indices: number[] = [];
  for (let i = 0; i < m.indices.length; i += 3) indices.push(m.indices[i]!, m.indices[i + 2]!, m.indices[i + 1]!);
  return { positions: m.positions, indices };
};
const pair = (g: Geo): Geo => join(g, mirrorX(g));

// Joint space: the torso joint is the hip center, the head joint the neck base 0.58 above it, the arm joints hang from the shoulder
// and elbow, leg joints from hip, knee and ankle. Bones run down -y; the face looks +z. Lengths match CONFIG.riderBody.
export const HEAD: readonly Ring[] = [
  { y: 0.072, rx: 0.03, rz: 0.022, z: 0.056 }, { y: 0.09, rx: 0.058, rz: 0.056, z: 0.04 }, { y: 0.12, rx: 0.066, rz: 0.08, z: 0.022 },
  { y: 0.16, rx: 0.074, rz: 0.094, z: 0.01 }, { y: 0.2, rx: 0.077, rz: 0.1, z: 0.004 }, { y: 0.245, rx: 0.075, rz: 0.098 },
  { y: 0.28, rx: 0.061, rz: 0.082, z: -0.005 }, { y: 0.305, rx: 0.032, rz: 0.044, z: -0.01 },
];
/** The skull with its lower rings (chin, jaw, cheek, cheekbone) widened or narrowed. The front never moves, so the features stay put. */
const skull = (widths: readonly number[] = [], neck = true): Geo => join(
  loft(HEAD.map((r, i) => ({ ...r, rx: r.rx * (widths[i] ?? 1) })), 10, true, true),
  neck ? loft([{ y: -0.04, rx: 0.054, rz: 0.052 }, { y: 0.05, rx: 0.047, rz: 0.045, z: 0.004 }, { y: 0.11, rx: 0.045, rz: 0.046, z: -0.01 }], 8, false, false) : join(), // neck
  pair(ellipsoid(0.074, 0.19, -0.008, 0.012, 0.028, 0.018, 5)), // ears
);
const browPiece = (w: number, x: number, y: number, tilt: number): Geo => move(box(w, 0.005, 0.008, x, y, 0.095), rotZ(tilt, x, y));
const TORSO_M: readonly Ring[] = [
  { y: -0.01, rx: 0.19, rz: 0.112 }, { y: 0.16, rx: 0.185, rz: 0.106 }, { y: 0.28, rx: 0.188, rz: 0.108, z: 0.006 }, { y: 0.39, rx: 0.194, rz: 0.11, z: 0.008 },
  { y: 0.47, rx: 0.252, rz: 0.1 }, { y: 0.535, rx: 0.218, rz: 0.082, z: -0.008 }, { y: 0.58, rx: 0.13, rz: 0.066, z: -0.01 }, { y: 0.6, rx: 0.055, rz: 0.05, z: -0.005 },
];
const TORSO_F: readonly Ring[] = [
  { y: -0.01, rx: 0.188, rz: 0.11 }, { y: 0.16, rx: 0.17, rz: 0.1 }, { y: 0.27, rx: 0.172, rz: 0.102, z: 0.008 }, { y: 0.35, rx: 0.178, rz: 0.114, z: 0.018 },
  { y: 0.46, rx: 0.238, rz: 0.097, z: 0.006 }, { y: 0.53, rx: 0.206, rz: 0.08, z: -0.008 }, { y: 0.575, rx: 0.12, rz: 0.064, z: -0.01 }, { y: 0.595, rx: 0.05, rz: 0.047, z: -0.005 },
];
const PELVIS: readonly Ring[] = [
  { y: -0.1, rx: 0.14, rz: 0.08 }, { y: -0.03, rx: 0.164, rz: 0.097 }, { y: 0.05, rx: 0.136, rz: 0.088 },
];
const scaleRings = (rings: readonly Ring[], s: number, dz = 0): Ring[] => rings.map((r) => ({ ...r, rx: r.rx * s, rz: r.rz * s, z: (r.z ?? 0) * s + dz }));
/** Hair shell: the top of the head grown by s, its rim raised in front so the hairline sits on the forehead and the nape drops.
 * Grown upward too, and never rotated, or the skull shows through in patches. */
export const shell = (s: number, fromY: number, tilt: number, seg = 10): Geo => {
  const rings = scaleRings(HEAD.filter((r) => r.y >= fromY), s).map((r) => ({ ...r, y: r.y + (s - 1) * 0.15 }));
  const g = loft(rings, seg, false, true);
  for (let k = 0; k < seg; k++) g.positions[k * 3 + 1] = Math.min(rings[1]!.y - 0.003, rings[0]!.y + Math.cos((2 * Math.PI * k) / seg) * tilt * 0.11);
  return g;
};

// Hair is a grid of columns laid on the skull. Column k starts at the crown and runs down the HEAD rings at angle a (0 the front,
// positive toward +x), pushed out along the skull normal by the style's thickness, so the hair hugs the head and never cuts into it.
// A hanging column drops straight down from the widest ring instead of curling under to the jaw. Its edge folds back under the hair
// into the skull, so no gap between hair and skin shows; a hanging column first comes back up on the inside, giving the drape a back.
// Columns are denser in front where the hairline turns at the temples and sideburns, sparser at the back: the hair has to fit in about
// 240 triangles, all a fully accessorized person has left under the per person budget. Thin hair instead uses the skull's own columns
// and has a row at every skull ring, so each face runs parallel to the skin under it and none can poke through.
const HAIR_DEG = [0, 25, 50, 68, 90, 115, 145, 180, -145, -115, -90, -68, -50, -25], SKULL_DEG = [0, 36, 72, 108, 144, 180, -144, -108, -72, -36];
const HAIR_INNER = 0.008, HAIR_TUCK = -0.004;
const sub = (p: V3, q: V3): V3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const cross = (p: V3, q: V3): V3 => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const unit = (p: V3): V3 => { const n = Math.hypot(p[0], p[1], p[2]) || 1; return [p[0] / n, p[1] / n, p[2] / n]; };
const mix = (p: V3, q: V3, f: number): V3 => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f];

/** Point and outward normal down the skull at angle a, by arc length from the crown, and the arc length where a height is reached. */
function skullColumn(a: number, hang: boolean): { at: (s: number) => [V3, V3]; sAt: (y: number) => number; knots: readonly number[] } {
  const sa = Math.sin(a), ca = Math.cos(a), pts: V3[] = [[0, 0.305, -0.01]], side: V3[] = [[ca, 0, -sa]];
  for (let i = HEAD.length - 1; i >= 1 && !(hang && HEAD[i]!.y < 0.2); i--) {
    const r = HEAD[i]!;
    pts.push([r.rx * sa, r.y, (r.z ?? 0) + r.rz * ca]);
    side.push([r.rx * ca, 0, -r.rz * sa]);
  }
  if (hang) { const w = pts[pts.length - 1]!; pts.push([w[0], -0.3, w[2]]); side.push(side[side.length - 1]!); }
  const nrm = pts.map((_, j): V3 => (j === 0 ? [0, 1, 0] : unit(cross(sub(pts[Math.min(j + 1, pts.length - 1)]!, pts[j - 1]!), side[j]!))));
  const len = [0];
  for (let j = 1; j < pts.length; j++) len.push(len[j - 1]! + Math.hypot(...sub(pts[j]!, pts[j - 1]!)));
  const at = (s: number): [V3, V3] => {
    let j = 0;
    while (j < pts.length - 2 && len[j + 1]! < s) j++;
    const f = Math.min(1, Math.max(0, (s - len[j]!) / (len[j + 1]! - len[j]! || 1)));
    return [mix(pts[j]!, pts[j + 1]!, f), unit(mix(nrm[j]!, nrm[j + 1]!, f))];
  };
  const sAt = (y: number): number => {
    for (let j = 0; j + 1 < pts.length; j++) {
      const y0 = pts[j]![1], y1 = pts[j + 1]![1];
      if (y1 <= y && y0 - y1 > 1e-9) return len[j]! + ((y0 - y) / (y0 - y1)) * (len[j + 1]! - len[j]!);
    }
    return len[len.length - 1]!;
  };
  return { at, sAt, knots: len };
}

interface HairSpec {
  /** Height of the hair's lower edge by column, in degrees from the front, positive toward +x. */
  line: (deg: number) => number;
  /** Thickness off the skull; u runs from 0 at the crown to 1 at the edge, k is the column and i the row. */
  d: (deg: number, y: number, u: number, k: number, i: number) => number;
  hang?: boolean; rows?: number;
  /** Thin hair: the skull's own columns, so no face can cut into the skin under it. 7 rows reach a nape at 0.12. */
  snap?: boolean;
}
function hairShell(h: HairSpec): Geo {
  const cols = h.snap ? SKULL_DEG : HAIR_DEG, n = cols.length, rows = h.rows ?? 7, grid: V3[][] = [];
  for (let k = 0; k < n; k++) {
    const deg = cols[k]!, a = (deg * Math.PI) / 180, yb = h.line(deg);
    const hang = !!h.hang && yb < 0.2, c = skullColumn(a, hang), sb = c.sAt(yb), top = hang ? c.sAt(0.19) : sb;
    const off = (s: number, d: number): V3 => { const [p, n] = c.at(s); return [p[0] + n[0] * d, p[1] + n[1] * d, p[2] + n[2] * d]; };
    // Down to the widest ring, row j sits on skull ring j in every column, so each quad spans the same skull quad and runs parallel
    // to it; rows past the edge pile up on it. A drape spreads its remaining rows evenly down to its end.
    const s20 = c.sAt(0.2), ss = Array.from({ length: rows }, (_, j) => (j === rows - 1 ? sb
      : Math.min(sb, j < 5 || !hang ? c.knots[j] ?? sb : s20 + ((sb - s20) * (j - 4)) / (rows - 5))));
    const col = ss.map((s, i) => off(s, h.d(deg, c.at(s)[0][1], s / sb, k, i)));
    col.push(off(sb, hang ? HAIR_INNER : HAIR_TUCK), off(top, hang ? HAIR_INNER : HAIR_TUCK), off(top, HAIR_TUCK));
    grid.push(col);
  }
  const avg = (j: number) => grid.reduce((t, c) => t + c[0]![j]!, 0) / n, crown: V3 = [avg(0), avg(1), avg(2)];
  for (const c of grid) c[0] = crown; // the columns meet in one point so no pinhole opens at the crown
  const positions = grid[0]!.flatMap((_, i) => grid.flatMap((c) => [...c[i]!])), indices: number[] = [], R = grid[0]!.length;
  const v = (i: number, k: number): V3 => grid[k % n]![i]!;
  for (let i = 0; i + 1 < R; i++) for (let k = 0; k < n; k++) {
    const a = i * n + k, b = i * n + ((k + 1) % n), c = a + n, d = b + n; // rows run down, so c and d sit below a and b
    for (const [t, p, q, r] of [[[c, a, d], v(i + 1, k), v(i, k), v(i + 1, k + 1)], [[d, a, b], v(i + 1, k + 1), v(i, k), v(i, k + 1)]] as const)
      if (Math.hypot(...cross(sub(q, p), sub(r, p))) > 1e-9) indices.push(...t); // folded edges leave flat slivers, drop them
  }
  return { positions, indices };
}

/** Piecewise linear by |deg| through [deg, value] points, for hairlines that are the same on both sides. */
const pw = (pts: readonly (readonly [number, number])[]) => (deg: number): number => {
  const x = Math.abs(deg);
  for (let j = 0; j + 1 < pts.length; j++) if (x <= pts[j + 1]![0]) return pts[j]![1] + ((x - pts[j]![0]) / (pts[j + 1]![0] - pts[j]![0])) * (pts[j + 1]![1] - pts[j]![1]);
  return pts[pts.length - 1]![1];
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/** Short hair edge: forehead, temples, a sideburn in front of the ear, up over the ear, down to the nape. */
const SHORT_LINE = pw([[0, 0.26], [25, 0.258], [50, 0.242], [68, 0.18], [90, 0.224], [115, 0.222], [145, 0.135], [180, 0.12]]);
/** Edge of the scalp under braids and locs: the strands hang from ear height, so it stops there at the sides. */
const STRAND_LINE = pw([[0, 0.26], [25, 0.258], [50, 0.242], [72, 0.205], [108, 0.205], [144, 0.16], [180, 0.16]]);
/** Every other column, for jagged edges and strand ridges. */
const odd = (k: number) => k % 2, oddDeg = (deg: number) => odd(HAIR_DEG.indexOf(Math.abs(deg)));

/** Strands rooted under the hair at each [angle, end height], hanging and flaring out over the shoulders as they fall (wider at the
 * back to clear a hood). Rings run root, ear level and a blunt end, the least that still reads as a rope at a distance. */
const strands = (list: readonly (readonly [number, number])[], r: number, seg: number, gap: number): Geo =>
  join(...list.map(([deg, end]) => {
    const a = (deg * Math.PI) / 180, c = skullColumn(a, true), [root] = c.at(c.sAt(0.235)), [w, nw] = c.at(c.sAt(0.2));
    const at = (y: number, rad: number) => {
      const out = gap + r + (0.2 - y) * (0.14 + 0.08 * Math.max(0, -Math.cos(a)));
      return { y, rx: rad, rz: rad, x: w[0] + nw[0] * out, z: w[2] + nw[2] * out };
    };
    return loft([at(end, r * 0.8), at(0.2, r), { y: 0.235, rx: r * 0.6, rz: r * 0.6, x: root[0], z: root[2] }], seg, true, false);
  }));
/** Tight hair that follows the skull, for buzz cuts and the pulled back styles. */
const sleek = (d: number, ridge: number) => hairShell({ snap: true, line: SHORT_LINE, d: (_, __, u, k) => d + (u > 0.1 && u < 0.95 ? odd(k) * ridge : 0) });

const FOOT_BACK = -0.075, FOOT_FRONT = 0.215, GROUND = -0.08; // ankle joint space, sole on the ground at riderBody.ankle below
/** Loft along z (heel to toe) as rings of half width w and half height h centered at height cy. */
const alongZ = (rings: readonly { z: number; w: number; h: number; cy: number }[], seg: number): Geo =>
  move(loft(rings.map((r) => ({ y: r.z, rx: r.w, rz: r.h, z: -r.cy })), seg), rotX(Math.PI / 2));
const SHOE_LOW = (): Geo => alongZ([
  { z: FOOT_BACK, w: 0.03, h: 0.02, cy: -0.045 }, { z: -0.05, w: 0.044, h: 0.028, cy: -0.04 }, { z: 0.06, w: 0.048, h: 0.023, cy: -0.045 },
  { z: 0.16, w: 0.055, h: 0.019, cy: -0.052 }, { z: FOOT_FRONT, w: 0.038, h: 0.012, cy: -0.058 },
], 7);

const EYE_X = 0.032, EYE_Y = 0.197, LENS_Z = 0.11;
/** Arms back to the ears and the bridge over the nose. */
const frames = (): Geo => join(pair(box(0.006, 0.006, 0.11, 0.073, EYE_Y + 0.004, 0.055)), pair(box(0.02, 0.005, 0.005, 0.064, EYE_Y + 0.004, LENS_Z)), box(0.018, 0.005, 0.005, 0, EYE_Y + 0.006, LENS_Z));
/** A lens rim of straight sides around one eye. */
const rim = (sides: number, r: number): Geo => join(...Array.from({ length: sides }, (_, i) =>
  move(box(2 * r * Math.tan(Math.PI / sides) + 0.002, 0.004, 0.004, EYE_X, EYE_Y + r, LENS_Z), rotZ((i * 2 * Math.PI) / sides, EYE_X, EYE_Y))));

/** A strap through the points: a thin four sided tube per segment. Each is built bottom to top so it always faces out. */
const strap = (points: readonly V3[], w: number): Geo => join(...points.slice(1).map((q, i) => {
  const [a, b] = points[i]![1] <= q[1] ? [points[i]!, q] : [q, points[i]!];
  return loft([a, b].map(([x, y, z]) => ({ y, rx: w / 2, rz: 0.01, x, z })), 4);
}));

/** Six sided tube with a flat face to the front, for limbs and pant legs. */
const hex = (rings: readonly Ring[], capBottom = true, capTop = true): Geo => move(loft(rings, 6, capBottom, capTop), (p) => {
  const c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6);
  return [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s];
});

const FOREARM: readonly Ring[] = [{ y: -0.255, rx: 0.022, rz: 0.028 }, { y: -0.16, rx: 0.032, rz: 0.036 }, { y: -0.05, rx: 0.04, rz: 0.042 }, { y: 0.035, rx: 0.036, rz: 0.036 }];
const SOFT = [1.45, 1.22, 1.16, 1.05], ANGULAR = [1.6, 1.26, 0.98, 0.91];
const FACIAL_HAIR = CONFIG.avatar.facialHair;
// Two-sided varsity prints. The strokes curve around the chest and back of the shirt.
function letters(pike: boolean): Geo {
  const bars: Geo[] = [];
  for (const side of [-1, 1]) {
    const stroke = (x: number, y: number, u: number, v: number) => {
      const cx = (x + u) / 2, cy = (y + v) / 2;
      bars.push(move(box(Math.hypot(u - x, v - y) + 0.014, 0.024, 0.032, cx, cy),
        (p) => {
          const [a, b] = rotZ(Math.atan2(v - y, u - x), cx, cy)(p);
          return [-side * a, 0.36 + b, side * (0.112 - 1.4 * a * a - p[2])];
        }));
    };
    const triangle = (x: number, alpha = false) => {
      stroke(x - 0.037, -0.05, x, 0.05);
      stroke(x, 0.05, x + 0.037, -0.05);
      const w = alpha ? 0.024 : 0.037, y = alpha ? -0.016 : -0.05;
      stroke(x - w, y, x + w, y);
    };
    if (pike) {
      for (const x of [-0.132, -0.068, -0.03]) stroke(x, -0.05, x, 0.05);
      stroke(-0.132, 0.05, -0.068, 0.05);
      for (const y of [-0.05, 0.05]) stroke(-0.03, 0, 0.033, y);
      triangle(0.1, true);
    } else {
      triangle(-0.1); triangle(0.1);
      stroke(-0.032, 0.05, 0.032, 0.05);
      stroke(0, 0.05, 0, -0.05);
    }
  }
  return join(...bars);
}

const GEO: Record<string, () => Geo> = {
  "head.glasses.round": () => join(frames(), pair(rim(6, 0.021))),
  "head.glasses.square": () => join(frames(), pair(rim(4, 0.019))),
  "head.glasses.shades": () => join(frames(), pair(box(0.044, 0.028, 0.005, EYE_X, EYE_Y, LENS_Z))),
  "head.western": () => join(
    move(loft([{ y: 0.246, rx: 0.216, rz: 0.205 }, { y: 0.258, rx: 0.216, rz: 0.205 }], 16), ([x, y, z]) => [x, y + 1.35 * x * x - 0.35 * z * z, z]),
    loft([{ y: 0.25, rx: 0.11, rz: 0.131 }, { y: 0.365, rx: 0.09, rz: 0.111 }, { y: 0.388, rx: 0.079, rz: 0.092 }, { y: 0.368, rx: 0.05, rz: 0.07 }], 12)),
  "head.band": () => loft([{ y: 0.276, rx: 0.11, rz: 0.131 }, { y: 0.298, rx: 0.106, rz: 0.127 }], 12, false, false),
  // A fitted shell sits just outside the body. Leave shoulders bare on both cuts.
  "torso.bare": () => loft([{ y: 0, rx: 0.14, rz: 0.078 }, ...TORSO_F.slice(1)], 10),
  "torso.crop": () => loft([
    { y: 0.185, rx: 0.181, rz: 0.111 }, ...scaleRings(TORSO_F.slice(2, 4), 1.07),
    { y: 0.415, rx: 0.228, rz: 0.12, z: 0.011 },
  ], 10),
  "torso.mini": () => loft([
    { y: -0.235, rx: 0.225, rz: 0.16 }, { y: -0.055, rx: 0.216, rz: 0.135 },
    ...scaleRings(TORSO_F.slice(0, 4), 1.07), { y: 0.415, rx: 0.228, rz: 0.12, z: 0.011 },
  ], 10),
  "torso.delta": () => letters(false),
  "torso.pike": () => letters(true),
  "shin.boot": () => loft([{ y: -0.397, rx: 0.057, rz: 0.063 }, { y: -0.32, rx: 0.062, rz: 0.066 }, { y: -0.145, rx: 0.085, rz: 0.091 }], 8),
  "head.hat.cap": () => join(shell(1.15, 0.24, 0.15), box(0.11, 0.008, 0.08, 0, 0.262, 0.14)),
  "head.hat.beanie": () => join(shell(1.17, 0.2, 0.36), ellipsoid(0, 0.35, -0.04, 0.028, 0.028, 0.028, 6)),
  "head.hat.bucket": () => join(shell(1.15, 0.24, 0.1), loft([{ y: 0.225, rx: 0.14, rz: 0.155 }, { y: 0.262, rx: 0.088, rz: 0.11 }], 10, false, false)),
  "head.phones": () => join(pair(ellipsoid(0.09, 0.19, -0.005, 0.018, 0.036, 0.028, 6)),
    ...Array.from({ length: 7 }, (_, i) => { const a = ((i + 0.5) / 7) * Math.PI, x = 0.092 * Math.cos(a), y = 0.2 + 0.117 * Math.sin(a); // band arching over the head
      return move(box(0.052, 0.012, 0.022, x, y, -0.005), rotZ(Math.atan2(0.117 * Math.cos(a), -0.092 * Math.sin(a)), x, y)); })),
  "torso.scarf": () => join(loft([{ y: 0.535, rx: 0.1, rz: 0.088 }, { y: 0.58, rx: 0.086, rz: 0.078 }, { y: 0.635, rx: 0.062, rz: 0.06 }], 10, false, false),
    box(0.065, 0.24, 0.022, 0.045, 0.43, 0.128)),
  "head.skin": () => skull(),
  "head.soft.skin": () => skull(SOFT),
  "head.angular.skin": () => skull(ANGULAR),
  "head.nose": () => loft([{ y: 0.2, rx: 0.008, rz: 0.005, z: 0.1 }, { y: 0.175, rx: 0.011, rz: 0.011, z: 0.108 }, { y: 0.157, rx: 0.017, rz: 0.013, z: 0.109 },
    { y: 0.148, rx: 0.012, rz: 0.007, z: 0.103 }], 6),
  "head.eyes": () => pair(ellipsoid(0.032, 0.197, 0.092, 0.012, 0.01, 0.006, 5)),
  "head.lips": () => ellipsoid(0, 0.128, 0.096, 0.019, 0.006, 0.009, 6),
  "head.mustache": () => pair(ellipsoid(...FACIAL_HAIR.mustache)),
  "head.goatee": () => join(pair(ellipsoid(...FACIAL_HAIR.mustache)), ellipsoid(...FACIAL_HAIR.goatee)),
  "head.beard": () => join(pair(ellipsoid(...FACIAL_HAIR.mustache)), ellipsoid(...FACIAL_HAIR.chin), pair(ellipsoid(...FACIAL_HAIR.jaw))),
  "head.brows": () => pair(browPiece(0.028, 0.032, 0.224, -0.12)),
  "head.straight.brows": () => pair(browPiece(0.03, 0.032, 0.223, 0)),
  "head.arched.brows": () => pair(join(browPiece(0.016, 0.025, 0.2245, 0.26), browPiece(0.016, 0.039, 0.2245, -0.42))),
  // Clipper length all over, worn in the stubble color so the scalp reads through. Also the faded sides under the fade.
  "head.hair.buzz": () => sleek(0.004, 0),
  // Textured crop: fuller on top, tighter sides, a choppy fringe falling on the forehead.
  "head.hair.short": () => hairShell({
    line: (deg) => SHORT_LINE(deg) - (Math.abs(deg) <= 50 ? 0.004 + 0.008 * oddDeg(deg) : 0),
    d: (deg, _, u, k) => 0.006 + 0.009 * (1 - u * u) + (u > 0.15 && u < 0.9 ? odd(k) * 0.004 : 0) + (Math.abs(deg) <= 50 && u > 0.75 ? 0.004 : 0),
  }),
  // Tight curls: a thick lumpy top and sides, curls dropping onto the forehead.
  "head.hair.curly": () => hairShell({
    line: pw([[0, 0.248], [25, 0.246], [50, 0.238], [68, 0.19], [90, 0.212], [115, 0.208], [145, 0.145], [180, 0.115]]),
    d: (_, __, u, k, i) => 0.01 + 0.018 * (1 - u * u) + ((k + i) % 2) * 0.009 * (u < 0.97 ? 1 : 0.4),
  }),
  // Past the shoulders: a center part, face framing lengths in front, flaring a little as it falls down the back.
  "head.hair.long": () => hairShell({
    hang: true, rows: 7,
    line: (deg) => pw([[0, 0.262], [25, 0.254], [50, 0.232], [68, 0.07], [90, 0.01], [115, -0.025], [145, -0.06], [180, -0.085]])(deg) - (Math.abs(deg) > 55 ? oddDeg(deg) * 0.015 : 0),
    d: (deg, y, u, k) => (deg === 0 && u < 0.9 ? 0.006 : 0.011 + 0.005 * clamp01((0.3 - y) / 0.1) + Math.max(0, 0.2 - y) * (0.12 + 0.1 * Math.max(0, -Math.cos((deg * Math.PI) / 180))) + (y < 0.25 ? odd(k) * 0.004 : 0)),
  }),
  // Pulled back tight into a hair tie at the back of the head, the tail hanging down the neck.
  "head.hair.ponytail": () => join(sleek(0.006, 0.002), loft([{ y: -0.01, rx: 0.004, rz: 0.004, z: -0.158 }, { y: 0.02, rx: 0.013, rz: 0.013, z: -0.156 },
    { y: 0.08, rx: 0.023, rz: 0.023, z: -0.15 }, { y: 0.15, rx: 0.027, rz: 0.027, z: -0.138 }, { y: 0.205, rx: 0.02, rz: 0.02, z: -0.112 }, { y: 0.215, rx: 0.012, rz: 0.012, z: -0.094 }], 7)),
  // Pulled up into a twisted knot on the crown.
  "head.hair.bun": () => join(sleek(0.006, 0.002), move(loft([{ y: 0.262, rx: 0.02, rz: 0.02 }, { y: 0.28, rx: 0.04, rz: 0.038 }, { y: 0.305, rx: 0.045, rz: 0.043 },
    { y: 0.33, rx: 0.032, rz: 0.03 }, { y: 0.342, rx: 0.012, rz: 0.012 }], 8), (p) => { const t = (p[1] - 0.262) * 14, c = Math.cos(t), s = Math.sin(t);
    return [p[0] * c + p[2] * s, p[1], -0.068 + p[2] * c - p[0] * s]; })),
  // Longer crop on top, blunt at the line where the faded sides take over.
  "head.hair.fade": () => hairShell({
    rows: 4, line: pw([[0, 0.258], [50, 0.258], [68, 0.262], [145, 0.262], [180, 0.245]]),
    d: (deg, _, u, k) => 0.011 + 0.004 * (1 - u) + (u > 0.15 && u < 0.9 ? odd(k) * 0.003 : 0) + (Math.abs(deg) <= 50 && u > 0.6 ? 0.003 : 0),
  }),
  // Classic side part on the left: short sides, the top combed over to the right with a lift at the front.
  "head.hair.sidepart": () => hairShell({
    line: pw([[0, 0.262], [25, 0.26], [50, 0.243], [68, 0.19], [90, 0.224], [115, 0.222], [145, 0.14], [180, 0.125]]),
    d: (deg, y, u, k) => {
      if (deg === -50 && u < 0.9) return 0.002; // the part line
      const top = clamp01((y - 0.235) / 0.03), far = deg > -50 && deg < 160, lift = deg >= -25 && deg <= 50 && u > 0.6 ? 0.007 : 0;
      return 0.006 + top * (far ? 0.011 + lift : 0.003) + (u > 0.1 && u < 0.9 ? odd(k) * 0.002 : 0);
    },
  }),
  // Middle part with the front swept down to each side like curtains, covering the top of the ears and the nape.
  "head.hair.curtains": () => hairShell({
    hang: true, rows: 7, line: pw([[0, 0.272], [25, 0.235], [50, 0.22], [68, 0.16], [90, 0.14], [115, 0.13], [145, 0.1], [180, 0.085]]),
    d: (deg, y, u, k) => (deg === 0 && u < 0.9 ? 0.005 : 0.013 + Math.max(0, 0.2 - y) * 0.06 + (Math.abs(deg) >= 25 && Math.abs(deg) <= 50 && y < 0.255 ? 0.006 : 0) + odd(k) * 0.003),
  }),
  // Chin length and rounded, with blunt bangs above the brows and the ends curling under.
  "head.hair.bob": () => hairShell({
    hang: true, rows: 7, line: pw([[0, 0.238], [25, 0.236], [50, 0.232], [68, 0.1], [90, 0.095], [145, 0.1], [180, 0.11]]),
    d: (_, y, u, k) => 0.012 + 0.01 * clamp01(1 - Math.abs(y - 0.17) / 0.08) + (u > 0.93 ? -0.005 : 0) + odd(k) * 0.002,
  }),
  // A big round natural afro, lumpy all over.
  "head.hair.afro": () => hairShell({
    line: pw([[0, 0.255], [25, 0.252], [50, 0.245], [68, 0.2], [90, 0.205], [145, 0.145], [180, 0.12]]),
    d: (_, __, u, k, i) => 0.014 + 0.044 * (1 - u * u * u) + ((k + i) % 2) * 0.007,
  }),
  // Box braids: a flat gridded scalp and thin plaited braids hanging past the shoulders.
  "head.hair.braids": () => join(hairShell({ snap: true, rows: 6, line: STRAND_LINE, d: (_, __, u, k, i) => 0.005 + (u > 0.1 && u < 0.95 ? ((k + i) % 2) * 0.002 : 0) }),
    strands([[66, 0.06], [-66, 0.06], [92, 0.02], [-92, 0.02], [118, -0.03], [-118, -0.03], [144, -0.06], [-144, -0.06], [166, -0.08], [-166, -0.08]], 0.008, 3, 0.002)),
  // Locs: fewer, thicker rope-like locks of uneven length falling from a textured scalp.
  "head.hair.locs": () => join(hairShell({ snap: true, rows: 6, line: STRAND_LINE, d: (_, __, u, k, i) => 0.007 + (u < 0.95 ? ((k + i) % 2) * 0.004 : 0) }),
    strands([[62, 0.1], [-62, 0.1], [100, 0.0], [-100, -0.03], [138, -0.04], [-138, -0.06], [180, -0.07]], 0.014, 4, 0.004)),
  "torso.male": () => loft(TORSO_M, 10),
  "torso.female": () => loft(TORSO_F, 10),
  "torso.pelvis": () => loft(PELVIS, 10),
  "torso.hood": () => join(ellipsoid(0, 0.56, -0.09, 0.12, 0.06, 0.055, 7), box(0.18, 0.1, 0.02, 0, 0.15, 0.1)), // hood behind the neck, front pocket
  "torso.collar": () => loft([{ y: 0.53, rx: 0.09, rz: 0.075, z: -0.005 }, { y: 0.6, rx: 0.066, rz: 0.06, z: -0.005 }], 10, false, false),
  "torso.skirt": () => loft([{ y: -0.36, rx: 0.23, rz: 0.19 }, { y: -0.12, rx: 0.19, rz: 0.13 }, { y: 0.06, rx: 0.155, rz: 0.1 }], 10, false, true),
  "torso.bag.backpack": () => join(
    loft([{ y: 0.08, rx: 0.11, rz: 0.045, z: -0.15 }, { y: 0.14, rx: 0.15, rz: 0.075, z: -0.17 }, { y: 0.42, rx: 0.145, rz: 0.072, z: -0.167 }, { y: 0.52, rx: 0.09, rz: 0.045, z: -0.135 }], 8),
    loft([{ y: 0.12, rx: 0.08, rz: 0.025, z: -0.235 }, { y: 0.16, rx: 0.1, rz: 0.032, z: -0.245 }, { y: 0.27, rx: 0.085, rz: 0.025, z: -0.238 }], 8), // front pocket
    pair(strap([[0.1, 0.14, -0.1], [0.11, 0.2, 0.108], [0.11, 0.36, 0.128], [0.11, 0.47, 0.11], [0.11, 0.55, 0.082], [0.11, 0.6, 0.0], [0.11, 0.52, -0.11]], 0.04))),
  "torso.bag.messenger": () => join( // satchel behind the left hip, one strap to the right shoulder
    loft([{ y: -0.1, rx: 0.12, rz: 0.04, x: -0.12, z: -0.15 }, { y: -0.06, rx: 0.14, rz: 0.055, x: -0.12, z: -0.16 }, { y: 0.14, rx: 0.14, rz: 0.055, x: -0.12, z: -0.16 }, { y: 0.17, rx: 0.12, rz: 0.04, x: -0.12, z: -0.15 }], 8),
    strap([[-0.19, 0.04, -0.05], [-0.17, 0.08, 0.11], [-0.05, 0.25, 0.118], [0.04, 0.37, 0.13], [0.11, 0.49, 0.108], [0.14, 0.55, 0.082], [0.14, 0.6, 0.0], [0.11, 0.5, -0.108], [-0.1, 0.17, -0.13]], 0.045)),
  "torso.bag.tote": () => join( // hangs from the right shoulder, outside the arm
    loft([{ y: -0.08, rx: 0.036, rz: 0.12, x: 0.315 }, { y: 0.2, rx: 0.042, rz: 0.155, x: 0.318 }], 8),
    ...[-1, 1].map((s) => strap([[0.32, 0.2, s * 0.09], [0.3, 0.47, s * 0.065], [0.225, 0.595, s * 0.04], [0.16, 0.605, 0]], 0.032))),
  "upperArm.skin": () => hex([{ y: -0.33, rx: 0.038, rz: 0.04 }, { y: -0.2, rx: 0.044, rz: 0.046 }, { y: -0.08, rx: 0.052, rz: 0.05 }, { y: -0.02, rx: 0.044, rz: 0.044 }]),
  "upperArm.sleeve": () => hex([{ y: -0.32, rx: 0.047, rz: 0.049 }, { y: -0.2, rx: 0.05, rz: 0.052 }, { y: -0.06, rx: 0.058, rz: 0.058 }, { y: 0.03, rx: 0.046, rz: 0.05 }]),
  // forearm.arm is the bare forearm alone: a full avatar puts an articulated hand on it (hand.ts), the crowd wears forearm.skin's fixed one.
  "forearm.arm": () => hex(FOREARM, false, true),
  "forearm.skin": () => join(
    hex(FOREARM, false, true),
    box(0.028, 0.085, 0.074, 0, -0.3, 0.004), // palm, thin across so it faces the thigh
    box(0.022, 0.065, 0.068, 0, -0.372, 0.004), // fingers
    move(box(0.02, 0.06, 0.02, 0, -0.29, 0.052), rotX(0.35, -0.27, 0.045)), // thumb, forward and down
  ),
  // A paper coffee cup in the left hand, held upright just ahead of the fingers.
  // The cup's axis runs across the forearm (local z), so with the elbow bent to a right angle the forearm is level and the cup stands straight up.
  "forearm.cup": () => move(loft([{ y: -0.055, rx: 0.026, rz: 0.026 }, { y: 0.03, rx: 0.038, rz: 0.038 }, { y: 0.06, rx: 0.04, rz: 0.04 }], 6), (p) => { const [x, y, z] = rotX(Math.PI / 2)(p); return [x, y - 0.32, z + 0.01]; }),
  // A phone lying across the right palm, screen toward the face; the crowd shows it only while the hand is up (see crowd.write).
  "forearm.phone": () => box(0.075, 0.14, 0.012, 0, -0.33, 0.045),
  // An umbrella held in the right hand with the arm raised: the forearm points up then, so the shaft runs along -y and the canopy sits above the fist. Drawn only in rain (see crowd.write).
  "forearm.umbrella": () => join(loft([{ y: -0.22, rx: 0.012, rz: 0.012 }, { y: -0.52, rx: 0.012, rz: 0.012 }], 4, false, false), loft([{ y: -0.5, rx: 0.55, rz: 0.55 }, { y: -0.58, rx: 0.46, rz: 0.46 }, { y: -0.66, rx: 0.28, rz: 0.28 }, { y: -0.7, rx: 0.03, rz: 0.03 }], 6)),
  "forearm.sleeve": () => hex([{ y: -0.248, rx: 0.037, rz: 0.041 }, { y: -0.222, rx: 0.037, rz: 0.041 }, { y: -0.215, rx: 0.033, rz: 0.037 }, { y: -0.1, rx: 0.044, rz: 0.048 }, { y: 0.035, rx: 0.047, rz: 0.049 }], true, false),
  "thigh.skin": () => hex([{ y: -0.47, rx: 0.042, rz: 0.044 }, { y: -0.3, rx: 0.06, rz: 0.062 }, { y: -0.1, rx: 0.077, rz: 0.08 }, { y: 0.07, rx: 0.075, rz: 0.075 }], true, false),
  "thigh.cloth": () => hex([{ y: -0.46, rx: 0.072, rz: 0.074 }, { y: -0.3, rx: 0.078, rz: 0.08 }, { y: -0.1, rx: 0.089, rz: 0.092 }, { y: 0.04, rx: 0.076, rz: 0.08 }], true, false),
  "thigh.shorts": () => hex([{ y: -0.31, rx: 0.082, rz: 0.086 }, { y: -0.1, rx: 0.093, rz: 0.096 }, { y: 0.04, rx: 0.077, rz: 0.081 }], true, false),
  "shin.skin": () => hex([{ y: -0.35, rx: 0.026, rz: 0.028 }, { y: -0.24, rx: 0.034, rz: 0.036 }, { y: -0.1, rx: 0.044, rz: 0.05, z: -0.008 }, { y: 0.03, rx: 0.042, rz: 0.042 }], true, true),
  "shin.cloth": () => hex([{ y: -0.34, rx: 0.066, rz: 0.068 }, { y: -0.1, rx: 0.07, rz: 0.072 }, { y: 0.04, rx: 0.072, rz: 0.074 }], true, true),
  "foot.low": SHOE_LOW,
  "foot.high": () => join(SHOE_LOW(), loft([{ y: -0.05, rx: 0.046, rz: 0.05 }, { y: 0.07, rx: 0.042, rz: 0.046 }], 7, false, true)),
  "foot.sole": () => alongZ([{ z: FOOT_BACK - 0.005, w: 0.036, h: 0.008, cy: GROUND + 0.008 }, { z: -0.04, w: 0.048, h: 0.009, cy: GROUND + 0.008 },
    { z: 0.16, w: 0.054, h: 0.009, cy: GROUND + 0.008 }, { z: FOOT_FRONT + 0.006, w: 0.03, h: 0.008, cy: GROUND + 0.008 }], 6),
};

// Player patterns in joint space. The hem follows the pelvis and the upper rings slope from the sleeve to the neck.
const shirt = (female: boolean) => loft(female ? [
  { y: 0.005, rx: 0.208, rz: 0.128, z: -0.008 }, { y: 0.048, rx: 0.194, rz: 0.12, z: -0.006 },
  { y: 0.185, rx: 0.144, rz: 0.092 }, { y: 0.27, rx: 0.153, rz: 0.101, z: 0.006 },
  { y: 0.37, rx: 0.18, rz: 0.123, z: 0.016 }, { y: 0.445, rx: 0.198, rz: 0.107, z: 0.01 },
  { y: 0.496, rx: 0.214, rz: 0.093 }, { y: 0.554, rx: 0.136, rz: 0.075 }, { y: 0.58, rx: 0.059, rz: 0.06 },
] : [
  { y: 0, rx: 0.195, rz: 0.118 }, { y: 0.04, rx: 0.192, rz: 0.118 },
  { y: 0.16, rx: 0.158, rz: 0.098 }, { y: 0.265, rx: 0.184, rz: 0.114 },
  { y: 0.37, rx: 0.214, rz: 0.128, z: 0.005 }, { y: 0.465, rx: 0.25, rz: 0.115 },
  { y: 0.528, rx: 0.235, rz: 0.098 }, { y: 0.564, rx: 0.168, rz: 0.084 }, { y: 0.585, rx: 0.07, rz: 0.066 },
], 12);

const trainer = (high: boolean) => loft([
  { y: -0.06, rx: 0.074, rz: 0.155, z: 0.075 }, { y: -0.032, rx: 0.076, rz: 0.154, z: 0.075 },
  { y: -0.008, rx: 0.071, rz: 0.131, z: 0.062 }, { y: 0.032, rx: 0.064, rz: 0.08, z: 0.014 },
  ...high ? [{ y: 0.085, rx: 0.069, rz: 0.078 }, { y: 0.118, rx: 0.074, rz: 0.082 }] : [{ y: 0.046, rx: 0.056, rz: 0.062 }],
], 10, false);

// One continuous band with a rectangular cross section, including where it bends over a shoulder.
function band(points: readonly V3[], w: number, d: number): Geo {
  const positions: number[] = [], indices: number[] = [];
  for (const [i, point] of points.entries()) {
    const tangent = unit(sub(points[i + 1] ?? point, points[i - 1] ?? point));
    const normal = unit(cross([1, 0, 0], tangent)), across = cross(tangent, normal);
    for (const [a, b] of [[1, 1], [1, -1], [-1, -1], [-1, 1]] as const)
      positions.push(...point.map((v, k) => v + across[k]! * w * a + normal[k]! * d * b));
    if (!i) continue;
    for (let k = 0; k < 4; k++) {
      const a = (i - 1) * 4 + k, b = (i - 1) * 4 + (k + 1) % 4;
      indices.push(a, a + 4, b, b, a + 4, b + 4);
    }
  }
  return { positions, indices };
}

const glasses = (round: boolean, solid = false): Geo => {
  const segments = round ? 8 : 4, r = round ? 0.026 : 0.04, inner = r * 0.76;
  const lens = loft([{ y: 0.108, rx: r, rz: r }, { y: 0.117, rx: r, rz: r },
    ...solid ? [] : [{ y: 0.117, rx: inner, rz: inner }, { y: 0.108, rx: inner, rz: inner }]], segments, solid, solid);
  const turn = rotZ(round ? 0 : Math.PI / 4), forward = rotX(Math.PI / 2);
  return join(pair(move(lens, (v) => {
    const [x, y, z] = turn(forward(v));
    return [x + 0.034, EYE_Y + y * (round ? 1 : 0.74), z];
  })), box(0.023, 0.006, 0.009, 0, EYE_Y, 0.112),
  pair(move(box(0.007, 0.009, 0.135, 0.071, EYE_Y + 0.005, 0.049), ([x, y, z]) => [x - (z - 0.049) * 0.18, y, z])));
};

export const PLAYER_NECK = loft([
  { y: 0, rx: 0.084, rz: 0.074 }, { y: 0.062, rx: 0.061, rz: 0.057 },
  { y: 0.13, rx: 0.054, rz: 0.054, z: 0.005 }, { y: 0.195, rx: 0.06, rz: 0.06 },
], 8, false, false);
export const PLAYER_PALM = loft([
  { y: -0.09, rx: 0.015, rz: 0.042, z: 0.004 }, { y: -0.045, rx: 0.0145, rz: 0.046, z: 0.004 }, { y: 0.008, rx: 0.023, rz: 0.029 },
], 8);
const PLAYER_GEO: Record<string, () => Geo> = {
  "head.skin": () => skull([], false),
  "head.soft.skin": () => skull(SOFT, false),
  "head.angular.skin": () => skull(ANGULAR, false),
  "head.hair.ponytail": () => move(GEO["head.hair.ponytail"]!(), ([x, y, z]) =>
    z < -0.115 && y < 0.17 ? [x * 1.18, y, z - (0.17 - y) * 0.29] : [x, y, z]),
  "head.glasses.round": () => glasses(true),
  "head.glasses.square": () => glasses(false),
  "head.glasses.shades": () => glasses(false, true),
  "head.hat.cap": () => join(loft([
    { y: 0.234, rx: 0.102, rz: 0.122 }, { y: 0.287, rx: 0.1, rz: 0.117 },
    { y: 0.331, rx: 0.078, rz: 0.085 }, { y: 0.348, rx: 0.042, rz: 0.05 },
  ], 10), move(loft([{ y: 0.24, rx: 0.093, rz: 0.073, z: 0.123 }, { y: 0.252, rx: 0.092, rz: 0.072, z: 0.123 }], 8), rotX(-0.1, 0.245, 0.11))),
  "head.hat.beanie": () => loft([
    { y: 0.223, rx: 0.105, rz: 0.123 }, { y: 0.273, rx: 0.111, rz: 0.13 },
    { y: 0.277, rx: 0.103, rz: 0.12 }, { y: 0.339, rx: 0.089, rz: 0.106, z: -0.014 },
    { y: 0.376, rx: 0.047, rz: 0.065, z: -0.038 },
  ], 10),
  "head.hat.bucket": () => loft([
    { y: 0.216, rx: 0.157, rz: 0.167 }, { y: 0.231, rx: 0.156, rz: 0.166 },
    { y: 0.266, rx: 0.11, rz: 0.126 }, { y: 0.345, rx: 0.093, rz: 0.107 },
  ], 10),
  "head.phones": () => join(pair(ellipsoid(0.104, 0.187, -0.006, 0.027, 0.053, 0.045, 6)),
    move(band([[0, 0.11, -0.19], [0, 0.105, -0.29], [0, 0.07, -0.335], [0, 0, -0.35],
      [0, -0.07, -0.335], [0, -0.105, -0.29], [0, -0.11, -0.19]], 0.015, 0.008), ([x, y, z]) => [y, -z, -x])),
  "torso.scarf": () => join(loft([
    { y: 0.505, rx: 0.143, rz: 0.141 }, { y: 0.554, rx: 0.153, rz: 0.144 },
    { y: 0.616, rx: 0.118, rz: 0.11 }, { y: 0.62, rx: 0.061, rz: 0.058 },
  ], 9, false, false), band([[0, 0.551, 0.135], [0.038, 0.384, 0.152], [0.05, 0.251, 0.128]], 0.036, 0.016)),
  "torso.collar": () => join(loft([
    { y: 0.512, rx: 0.147, rz: 0.121 }, { y: 0.617, rx: 0.101, rz: 0.094 }, { y: 0.621, rx: 0.06, rz: 0.06 },
  ], 8, false, false), pair(move(box(0.075, 0.099, 0.021, 0.057, 0.519, 0.116), rotZ(0.58, 0.057, 0.519)))),
  "torso.hood": () => join(loft([
    { y: 0.323, rx: 0.047, rz: 0.038, z: -0.108 }, { y: 0.471, rx: 0.15, rz: 0.088, z: -0.106 },
    { y: 0.562, rx: 0.17, rz: 0.134, z: -0.05 }, { y: 0.63, rx: 0.133, rz: 0.137, z: -0.022 },
    { y: 0.573, rx: 0.069, rz: 0.07 },
  ], 9, false, false), loft([{ y: 0.062, rx: 0.145, rz: 0.06, z: 0.075 }, { y: 0.178, rx: 0.089, rz: 0.038, z: 0.083 }], 8)),
  "torso.bag.backpack": () => join(loft([
    { y: 0.081, rx: 0.136, rz: 0.077, z: -0.166 }, { y: 0.13, rx: 0.161, rz: 0.089, z: -0.169 },
    { y: 0.38, rx: 0.159, rz: 0.084, z: -0.166 }, { y: 0.459, rx: 0.126, rz: 0.072, z: -0.166 },
    { y: 0.483, rx: 0.084, rz: 0.059, z: -0.162 },
  ], 8), loft([{ y: 0.106, rx: 0.105, rz: 0.047, z: -0.243 }, { y: 0.229, rx: 0.117, rz: 0.062, z: -0.241 },
    { y: 0.252, rx: 0.104, rz: 0.053, z: -0.239 }], 8),
  pair(band([[0.111, 0.149, -0.163], [0.163, 0.173, 0], [0.109, 0.338, 0.118], [0.116, 0.48, 0.1],
    [0.13, 0.558, 0.048], [0.13, 0.559, -0.047], [0.105, 0.414, -0.161]], 0.024, 0.014))),
  "torso.bag.messenger": () => join(move(loft([
    { y: 0.04, rx: 0.173, rz: 0.061 }, { y: 0.08, rx: 0.188, rz: 0.077 },
    { y: 0.185, rx: 0.188, rz: 0.077 }, { y: 0.186, rx: 0.197, rz: 0.093 },
    { y: 0.3, rx: 0.184, rz: 0.081 },
  ], 8), ([x, y, z]) => [x - 0.074, y + 0.22 * x, z - 0.193]),
  band([[-0.194, 0.182, -0.193], [-0.177, 0.155, 0], [-0.096, 0.24, 0.103], [0.018, 0.361, 0.149],
    [0.129, 0.492, 0.091], [0.136, 0.567, 0], [0.119, 0.491, -0.107], [0.049, 0.267, -0.188]], 0.023, 0.012)),
  "torso.bag.tote": () => join(loft([
    { y: -0.035, rx: 0.103, rz: 0.047, x: 0.16, z: -0.189 }, { y: 0.015, rx: 0.133, rz: 0.064, x: 0.158, z: -0.183 },
    { y: 0.265, rx: 0.147, rz: 0.056, x: 0.15, z: -0.175 }, { y: 0.285, rx: 0.152, rz: 0.063, x: 0.15, z: -0.175 },
  ], 8), band([[0.051, 0.263, -0.179], [0.119, 0.501, -0.102], [0.144, 0.562, 0.024],
    [0.146, 0.462, 0.094], [0.18, 0.306, 0.069], [0.219, 0.232, -0.187]], 0.016, 0.012)),
  "torso.pelvis": () => loft([
    { y: -0.129, rx: 0.158, rz: 0.088, z: -0.012 }, { y: -0.047, rx: 0.191, rz: 0.12, z: -0.012 },
    { y: 0.014, rx: 0.183, rz: 0.111, z: -0.007 }, { y: 0.079, rx: 0.148, rz: 0.098 },
  ], 10, true, false),
  "torso.skirt": () => loft([
    { y: -0.338, rx: 0.25, rz: 0.204 }, { y: -0.31, rx: 0.251, rz: 0.205 },
    { y: -0.121, rx: 0.22, rz: 0.164, z: -0.009 }, { y: 0.021, rx: 0.191, rz: 0.123 },
    { y: 0.061, rx: 0.172, rz: 0.11 },
  ], 16, false, false),
  "upperArm.short": () => loft([
    { y: -0.161, rx: 0.076, rz: 0.082 }, { y: -0.142, rx: 0.079, rz: 0.085 },
    { y: -0.036, rx: 0.088, rz: 0.087 }, { y: 0.022, rx: 0.073, rz: 0.074 },
    { y: 0.043, rx: 0.035, rz: 0.041 },
  ], 8),
  "forearm.cup": () => move(loft([
    { y: -0.076, rx: 0.032, rz: 0.032 }, { y: 0.057, rx: 0.043, rz: 0.043 },
    { y: 0.058, rx: 0.05, rz: 0.05 }, { y: 0.076, rx: 0.048, rz: 0.048 },
  ], 8), ([x, y, z]) => [x + 0.044, -z - 0.338, y]),
  "thigh.skin": () => loft([
    { y: -0.459, rx: 0.05, rz: 0.052 }, { y: -0.352, rx: 0.058, rz: 0.062 },
    { y: -0.191, rx: 0.079, rz: 0.085 }, { y: -0.083, rx: 0.087, rz: 0.093 },
  ], 8, true, false),
  // Fitted lining under the free hem keeps a raised knee covered at full sprint.
  "thigh.lining": () => loft([
    { y: -0.313, rx: 0.077, rz: 0.081 }, { y: -0.16, rx: 0.091, rz: 0.097 }, { y: 0.018, rx: 0.09, rz: 0.098 },
  ], 8, true, false),
  "thigh.shorts": () => loft([
    { y: -0.273, rx: 0.098, rz: 0.103 }, { y: -0.245, rx: 0.099, rz: 0.106 },
    { y: -0.12, rx: 0.106, rz: 0.119, z: -0.01 }, { y: 0.043, rx: 0.085, rz: 0.095 },
  ], 8, true, false),
  "shin.skin": () => loft([
    { y: -0.322, rx: 0.032, rz: 0.038 }, { y: -0.235, rx: 0.039, rz: 0.046 },
    { y: -0.122, rx: 0.062, rz: 0.067, z: -0.016 }, { y: 0.036, rx: 0.051, rz: 0.052 },
  ], 8, false),
  "foot.boot": () => loft([
    { y: -0.058, rx: 0.079, rz: 0.154, z: 0.075 }, { y: -0.011, rx: 0.079, rz: 0.156, z: 0.075 },
    { y: 0.041, rx: 0.069, rz: 0.079, z: 0.008 }, { y: 0.14, rx: 0.082, rz: 0.092 },
    { y: 0.168, rx: 0.085, rz: 0.097 },
  ], 8, false),
  "torso.male": () => shirt(false),
  "torso.female": () => shirt(true),
  "upperArm.sleeve": () => loft([
    { y: -0.326, rx: 0.055, rz: 0.057 }, { y: -0.22, rx: 0.062, rz: 0.069 },
    { y: -0.102, rx: 0.079, rz: 0.081 }, { y: -0.025, rx: 0.092, rz: 0.093 },
    { y: 0.035, rx: 0.079, rz: 0.075 }, { y: 0.052, rx: 0.042, rz: 0.038 },
  ], 8),
  "forearm.sleeve": () => loft([
    { y: -0.255, rx: 0.039, rz: 0.043 }, { y: -0.21, rx: 0.041, rz: 0.046 },
    { y: -0.2, rx: 0.052, rz: 0.055 }, { y: -0.096, rx: 0.067, rz: 0.067 }, { y: 0.035, rx: 0.055, rz: 0.057 },
  ], 8, true, false),
  "upperArm.skin": () => loft([
    { y: -0.33, rx: 0.042, rz: 0.042 }, { y: -0.19, rx: 0.057, rz: 0.06 }, { y: -0.09, rx: 0.054, rz: 0.055 },
  ], 8, true, false),
  "forearm.arm": () => loft([
    { y: -0.255, rx: 0.028, rz: 0.033 }, { y: -0.175, rx: 0.034, rz: 0.041 },
    { y: -0.075, rx: 0.05, rz: 0.052 }, { y: 0.035, rx: 0.042, rz: 0.042 },
  ], 8, false),
  "thigh.cloth": () => loft([
    { y: -0.459, rx: 0.062, rz: 0.065 }, { y: -0.36, rx: 0.07, rz: 0.076 },
    { y: -0.19, rx: 0.093, rz: 0.104 }, { y: -0.065, rx: 0.101, rz: 0.112, z: -0.01 }, { y: 0.045, rx: 0.084, rz: 0.092 },
  ], 8, true, false),
  "shin.cloth": () => loft([
    { y: -0.317, rx: 0.048, rz: 0.052 }, { y: -0.266, rx: 0.05, rz: 0.054 },
    { y: -0.25, rx: 0.059, rz: 0.066 }, { y: -0.122, rx: 0.081, rz: 0.087, z: -0.016 }, { y: 0.04, rx: 0.062, rz: 0.065 },
  ], 8),
  "foot.low": () => trainer(false),
  "foot.high": () => trainer(true),
  "foot.sole": () => loft([{ y: GROUND, rx: 0.073, rz: 0.15, z: 0.075 }, { y: -0.048, rx: 0.08, rz: 0.16, z: 0.075 }], 10),
};

const cache = new Map<string, Geo>();
/** Shape of a piece key, built once. */
export function pieceGeo(key: string, player = false): Geo {
  const pattern = player && PLAYER_GEO[key];
  const id = pattern ? `player.${key}` : key;
  let g = cache.get(id);
  if (!g) {
    const make = pattern || GEO[key];
    if (!make) throw new Error(`unknown body piece ${key}`);
    g = make();
    cache.set(id, g);
  }
  return g;
}
export const PIECE_KEYS: readonly string[] = Object.keys(GEO);

const ONE: V3 = [1, 1, 1], ORIGIN: V3 = [0, 0, 0];
const TALL_HAIR: ReadonlySet<string> = new Set(["curly", "bun", "afro", "sidepart"]);
/** A hat sits a little bigger over hair than on a bare scalp, so the hair under it never pokes through. */
const HAT_OVER_HAIR = 1.06, HAT_PIVOT: V3 = [0, 0.19, -0.01];

/** The pieces a look wears, each once (limbs and feet are worn on both sides). `phone` is for the crowd, whose people also carry a phone and an umbrella they show only when needed. */
export function lookPieces(l: CrowdLook, phone = false, player = false): Piece[] {
  const face = HERITAGES[l.heritage]!.face, build = BUILDS[l.build]!, top = TOPS[l.top]!, bottom = BOTTOMS[l.bottom]!.id, shoes = SHOES[l.shoes]!;
  const fit = CONFIG.avatar.player, female = player && l.female;
  const longSleeve = top.longSleeve, limb = build.limb * (l.female ? 0.93 : 1);
  const tx = build.torso[0] * (player ? fit.trim.torso[0] : 1), tz = build.torso[1] * (player ? fit.trim.torso[1] : 1), hips: V3 = [tx * (l.female ? 1.1 : 1), 1, tz * (l.female ? 1.03 : 1)];
  const out: Piece[] = [];
  const add = (bone: Bone, key: string, slot: Slot, scale: V3 = ONE, pivot: V3 = ORIGIN, side?: 0 | 1) => out.push({ bone, key: `${bone}.${key}`, slot, scale, pivot, side });
  const head: V3 = [face.headW, 1, 1];
  const shape = FACE_SHAPES[l.faceShape]!.id, brows = BROWS[l.brows]!.id;
  add("head", shape === "original" ? "skin" : `${shape}.skin`, "skin", head);
  add("head", "nose", "nose", [face.noseW, 1, face.noseP], [0, 0.17, 0.1]);
  add("head", "eyes", "eye", [face.headW, face.eyeH, 1], [0, 0.197, 0.092]);
  add("head", "lips", "lip", [1 + (face.lips - 1) * 0.3, face.lips, face.lips], [0, 0.128, 0.092]);
  if (l.facialHair) add("head", l.facialHair, "hair", head);
  add("head", brows === "original" ? "brows" : `${brows}.brows`, "brow", head);
  const hat = HATS[l.hat]!.id, style = HAIR_STYLES[l.hairStyle]!.id;
  const hair = hat !== "none" && TALL_HAIR.has(style) ? "short" : style; // tall hair would poke through a hat
  if (hair === "buzz" || hair === "fade") add("head", "hair.buzz", "stubble", head);
  if (hair !== "buzz" && hair !== "bald") add("head", `hair.${hair}`, "hair", head);
  if (l.western) {
    add("head", "western", "hat", head);
    add("head", "band", "frame", head);
  } else if (hat !== "none") add("head", `hat.${hat}`, "hat", hair === "bald" || hair === "buzz" ? head : [face.headW * HAT_OVER_HAIR, HAT_OVER_HAIR, HAT_OVER_HAIR], HAT_PIVOT);
  const glasses = GLASSES[l.glasses]!.id;
  if (glasses !== "none") add("head", `glasses.${glasses}`, "frame", head);
  if (l.headphones) {
    const rise = hat !== "none" ? fit.hatBand : hair === "buzz" || hair === "bald" ? fit.bareHeadBand : TALL_HAIR.has(hair) ? 1 : fit.shortHeadBand;
    add("head", "phones", "frame", player ? [face.headW, rise, 1] : head, player ? HAT_PIVOT : ORIGIN);
  }
  if (l.scarf) add("torso", "scarf", "scarf", [tx, 1, tz]);
  const loose = player && top.id === "hoodie" ? fit.hoodieWidth : 1;
  if (l.nightOut) {
    add("torso", "bare", "skin", [tx, 1, tz]);
    add("torso", l.nightOut, "top", [tx, 1, tz]);
  } else add("torso", l.female ? "female" : "male", "top", [tx * loose, 1, tz]);
  add("torso", "pelvis", l.nightOut === "mini" ? "top" : "bottom", hips);
  if (top.id === "hoodie") add("torso", "hood", "top", [tx, 1, tz]);
  else if (top.collar) add("torso", "collar", "top", [tx, 1, tz]);
  if (bottom === "skirt" && !l.nightOut) add("torso", "skirt", "bottom", hips);
  const bag = BAGS[l.bag]!.id;
  if (bag !== "none") add("torso", `bag.${bag}`, "bag", [tx, 1, tz]);
  const thick: V3 = [limb, 1, limb];
  const width = limb * (player && top.id === "longsleeve" ? fit.fittedSleeve : 1);
  const sleeve: V3 = [width, 1, width];
  const [sx, sz] = female ? fit.female.sleeveScale : ONE;
  if (!longSleeve) add("upperArm", "skin", "skin", thick);
  if (l.chapter) add("torso", l.chapter, "print", [tx, 1, tz]);
  if (l.tallBoots) add("shin", "boot", "shoe", thick);
  if (player && !longSleeve) add("upperArm", "short", "top", [width * sx, top.collar ? fit.poloLength : fit.teeLength, width * sz]);
  else if (!l.sleeveless) add("upperArm", "sleeve", "top", longSleeve ? [width * sx, 1, width * sz] : [limb, 0.42, limb]);
  add("forearm", "skin", "skin", thick);
  if (longSleeve) add("forearm", "sleeve", "top", sleeve);
  if (l.cup) add("forearm", "cup", "cup", ONE, ORIGIN, 0);
  if (phone) { add("forearm", "phone", "phone", ONE, ORIGIN, 1); add("forearm", "umbrella", "umbrella", ONE, ORIGIN, 1); }
  if (bottom !== "pants") add("thigh", "skin", "skin", thick);
  if (l.nightOut) add("thigh", "shorts", l.nightOut === "mini" ? "top" : "bottom", [limb, 0.56, limb]);
  else if (player && bottom === "skirt") add("thigh", "lining", "bottom", thick);
  else if (bottom !== "skirt") add("thigh", bottom === "shorts" ? "shorts" : "cloth", "bottom", thick);
  add("shin", bottom === "pants" ? "cloth" : "skin", bottom === "pants" ? "bottom" : "skin", thick);
  const foot = female ? fit.female.shoeScale : ONE;
  add("foot", player && shoes.id === "boots" ? "boot" : shoes.high ? "high" : "low", "shoe", foot);
  add("foot", "sole", "sole", foot);
  return out;
}

export const SIDED: ReadonlySet<Bone> = new Set(["upperArm", "forearm", "thigh", "shin", "foot"]);

const UMBRELLAS: readonly RGB[] = [[0.12, 0.12, 0.14], [0.75, 0.15, 0.15], [0.14, 0.3, 0.6], [0.14, 0.4, 0.26], [0.9, 0.7, 0.15], [0.45, 0.2, 0.55]];
const CUP: RGB = [0.93, 0.9, 0.85], FRAME = [0.09, 0.09, 0.1] as const, LIGHT_SOLE = [0.93, 0.92, 0.9] as const, DARK_SOLE = [0.16, 0.14, 0.13] as const;
/** Color of a slot for a look. Face details are tints of the skin and hair so they suit every tone. */
export function slotColor(l: Look, slot: Slot): RGB {
  const skin = SKIN_TONES[l.skin]!, hair = HAIR_COLORS[l.hair]!, tint = (c: RGB, k: V3): RGB => [c[0] * k[0], c[1] * k[1], c[2] * k[2]];
  switch (slot) {
    case "print": return CLOTH_COLORS[1]!;
    case "skin": return skin;
    case "nose": return tint(skin, [0.96, 0.95, 0.95]);
    case "lip": return tint(skin, [0.84, 0.66, 0.64]);
    case "eye": return EYE_COLORS[l.eyeColor]!;
    case "brow": return tint(hair, [0.75, 0.75, 0.75]);
    case "hair": return hair;
    case "stubble": return mix(skin, hair, 0.7); // clipped hair over the scalp
    case "top": return CLOTH_COLORS[l.cloth]!;
    case "bottom": return BOTTOM_COLORS[l.bottomColor]!;
    case "shoe": return SHOE_COLORS[l.shoeColor]!;
    case "sole": return SHOES[l.shoes]!.darkSole ? DARK_SOLE : LIGHT_SOLE;
    case "bag": return BAG_COLORS[l.bagColor]!;
    case "frame": return FRAME;
    case "hat": return CLOTH_COLORS[l.hatColor]!;
    case "scarf": return CLOTH_COLORS[l.scarfColor]!;
    case "cup": return CUP;
    case "phone": return [0.06, 0.06, 0.07];
    case "umbrella": return UMBRELLAS[l.cloth % UMBRELLAS.length]!;
  }
}
