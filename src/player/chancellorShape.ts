// Pure low-poly geometry for the Vanderbilt Chancellor NPC (suit, shirt, tie, swept-back wavy hair, and facial features).
// Shares the Avatar rig joint spaces so every walk and idle animation works unchanged. No Babylon imports so Vitest can test it.
import { box, ellipsoid, join, loft, move, rotX, rotZ, type Bone, type Geo } from "./bodyShapes";
import type { RGB } from "./character";

export interface PaintedPart {
  bone: Bone;
  side?: 0 | 1;
  key: string;
  color: RGB;
  geo: Geo;
}

const hex = (h: string): RGB => [
  parseInt(h.slice(1, 3), 16) / 255,
  parseInt(h.slice(3, 5), 16) / 255,
  parseInt(h.slice(5, 7), 16) / 255,
];

// Palette sampled visually from private reference portraits (2020 official look: medium-charcoal suit, white shirt, slate-navy tie, salt-and-pepper ash-grey hair).
export const CHANCELLOR_COLORS = {
  skin: hex("#e3b699"),
  skinNose: hex("#ddac8f"),
  skinShadow: hex("#d4a487"),
  skinCrease: hex("#cca084"),
  lip: hex("#c48f82"),
  sclera: hex("#e8eaec"),
  iris: hex("#637f90"),
  pupil: hex("#1d242a"),
  brow: hex("#7c7163"),
  hairBase: hex("#7c766b"), // warm salt-and-pepper ash-grey-brown
  hairDark: hex("#5a544a"),
  hairSilver: hex("#9f9b92"),
  suit: hex("#505256"), // medium-charcoal grey tailored suit
  suitLapel: hex("#434549"),
  suitShadow: hex("#323438"),
  shirt: hex("#f2efe8"),
  tie: hex("#2d3c4e"),
  tieDot: hex("#8d9cad"),
  belt: hex("#1e1e21"),
  buckle: hex("#adb0b5"),
  shoe: hex("#1c1b1e"),
  sole: hex("#111113"),
} as const;

type V3 = readonly [number, number, number];
interface Ring { y: number; rx: number; rz: number; x?: number; z?: number }

const mirrorX = (g: Geo): Geo => {
  const m = move(g, (p) => [-p[0], p[1], p[2]]);
  const indices: number[] = [];
  for (let i = 0; i < m.indices.length; i += 3) indices.push(m.indices[i]!, m.indices[i + 2]!, m.indices[i + 1]!);
  return { positions: m.positions, indices };
};
const pair = (g: Geo): Geo => join(g, mirrorX(g));

const hexTube = (rings: readonly Ring[], capBottom = true, capTop = true): Geo =>
  move(loft(rings, 6, capBottom, capTop), (p) => {
    const c = Math.cos(Math.PI / 6), s = Math.sin(Math.PI / 6);
    return [p[0] * c + p[2] * s, p[1], p[2] * c - p[0] * s];
  });

const alongZ = (rings: readonly { z: number; w: number; h: number; cy: number }[], seg: number): Geo =>
  move(loft(rings.map((r) => ({ y: r.z, rx: r.w, rz: r.h, z: -r.cy })), seg), rotX(Math.PI / 2));

const rotY = (angle: number, cx = 0, cz = 0) => (p: V3): V3 => {
  const c = Math.cos(angle), s = Math.sin(angle), x = p[0] - cx, z = p[2] - cz;
  return [cx + x * c + z * s, p[1], cz - x * s + z * c];
};

// Broad, sturdy square-oval skull matching Daniel Diermeier's jaw, cheeks, and tall forehead.
const CHANCELLOR_HEAD: readonly Ring[] = [
  { y: 0.072, rx: 0.042, rz: 0.032, z: 0.052 },
  { y: 0.094, rx: 0.064, rz: 0.064, z: 0.037 },
  { y: 0.125, rx: 0.075, rz: 0.082, z: 0.02 },
  { y: 0.163, rx: 0.08, rz: 0.094, z: 0.01 },
  { y: 0.202, rx: 0.082, rz: 0.1, z: 0.004 },
  { y: 0.248, rx: 0.08, rz: 0.099, z: 0.001 },
  { y: 0.284, rx: 0.067, rz: 0.086, z: -0.004 },
  { y: 0.308, rx: 0.036, rz: 0.048, z: -0.009 },
];

const sub = (p: V3, q: V3): V3 => [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
const cross = (p: V3, q: V3): V3 => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
const unit = (p: V3): V3 => { const n = Math.hypot(p[0], p[1], p[2]) || 1; return [p[0] / n, p[1] / n, p[2] / n]; };
const mix = (p: V3, q: V3, f: number): V3 => [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f];

function headColumn(a: number): { at: (s: number) => [V3, V3]; sAt: (y: number) => number; knots: readonly number[] } {
  const sa = Math.sin(a), ca = Math.cos(a);
  const pts: V3[] = [[0, 0.308, -0.009]];
  const side: V3[] = [[ca, 0, -sa]];
  for (let i = CHANCELLOR_HEAD.length - 1; i >= 1; i--) {
    const r = CHANCELLOR_HEAD[i]!;
    pts.push([r.rx * sa, r.y, (r.z ?? 0) + r.rz * ca]);
    side.push([r.rx * ca, 0, -r.rz * sa]);
  }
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

const pw = (pts: readonly (readonly [number, number])[]) => (deg: number): number => {
  const x = Math.abs(deg);
  for (let j = 0; j + 1 < pts.length; j++) {
    if (x <= pts[j + 1]![0]) return pts[j]![1] + ((x - pts[j]![0]) / (pts[j + 1]![0] - pts[j]![0])) * (pts[j + 1]![1] - pts[j]![1]);
  }
  return pts[pts.length - 1]![1];
};

// Broad, mature swept-back hairline: slightly lower soft widow's peak in center, recedes cleanly at the temples,
// exposes the ears while tucking behind them down to the nape.
const CHANCELLOR_HAIR_DEG = [0, 18, 36, 54, 72, 92, 115, 140, 162, 180, -162, -140, -115, -92, -72, -54, -36, -18];
export const CHANCELLOR_HAIRLINE = pw([
  [0, 0.273],
  [18, 0.275],
  [36, 0.278],
  [54, 0.266],
  [72, 0.214],
  [92, 0.205],
  [115, 0.172],
  [140, 0.145],
  [162, 0.128],
  [180, 0.12],
]);

function chancellorHairBase(): Geo {
  const cols = CHANCELLOR_HAIR_DEG, n = cols.length, rows = 7, grid: V3[][] = [];
  for (let k = 0; k < n; k++) {
    const deg = cols[k]!, abs = Math.abs(deg), a = (deg * Math.PI) / 180;
    const yb = CHANCELLOR_HAIRLINE(deg);
    const c = headColumn(a), sb = c.sAt(yb);
    const off = (s: number, d: number): V3 => { const [p, nr] = c.at(s); return [p[0] + nr[0] * d, p[1] + nr[1] * d, p[2] + nr[2] * d]; };
    const ss = Array.from({ length: rows }, (_, j) => (j === rows - 1 ? sb : Math.min(sb, (sb * j) / (rows - 1))));
    const col = ss.map((s, i) => {
      const u = sb > 0 ? s / sb : 0;
      // Smoothly sweeps back tighter at the forehead, gently fuller at the sides above the ears.
      const topSweep = abs <= 58 ? 0.011 * (1 - u * 0.55) : 0.008;
      const sideFull = abs >= 62 && abs <= 145 ? 0.013 * Math.sin(u * Math.PI * 0.9) : 0;
      const wave = ((k + i) % 2) * 0.0038 * (u > 0.1 && u < 0.95 ? 1 : 0.25);
      // Slight backward rake along the top and sides
      const p = off(s, 0.007 + topSweep + sideFull + wave);
      const rakeZ = abs >= 60 && abs <= 150 ? -0.009 * u : 0;
      return [p[0], p[1], p[2] + rakeZ] as V3;
    });
    col.push(off(sb, -0.004));
    grid.push(col);
  }
  const avg = (j: number) => grid.reduce((t, c) => t + c[0]![j]!, 0) / n;
  const crown: V3 = [avg(0), avg(1), avg(2)];
  for (const c of grid) c[0] = crown;
  const positions = grid[0]!.flatMap((_, i) => grid.flatMap((c) => [...c[i]!]));
  const indices: number[] = [];
  const R = grid[0]!.length;
  const v = (i: number, k: number): V3 => grid[k % n]![i]!;
  for (let i = 0; i + 1 < R; i++) for (let k = 0; k < n; k++) {
    const a = i * n + k, b = i * n + ((k + 1) % n), c = a + n, d = b + n;
    for (const [t, p, q, r] of [[[c, a, d], v(i + 1, k), v(i, k), v(i + 1, k + 1)], [[d, a, b], v(i + 1, k + 1), v(i, k), v(i, k + 1)]] as const) {
      if (Math.hypot(...cross(sub(q, p), sub(r, p))) > 1e-9) indices.push(...t);
    }
  }
  return { positions, indices };
}

/** Silver-grey swept-back front/temple waves framing the broad forehead (pushed back smoothly, not puffy). */
function chancellorHairWaves(): Geo {
  const strand = (x: number, y: number, z: number, rx: number, ry: number, rz: number, tz: number, ty: number) =>
    move(move(ellipsoid(x, y, z, rx, ry, rz, 6), rotZ(tz, x, y)), rotY(ty, x, z));
  return join(
    // Swept-back crest with subtle left-to-right asymmetry matching the 2020 portrait
    strand(-0.02, 0.296, 0.022, 0.036, 0.014, 0.048, 0.14, 0.1),
    strand(0.028, 0.294, 0.018, 0.034, 0.015, 0.046, -0.18, -0.12),
    // Sleek temple waves curving smoothly back above the ears
    strand(-0.068, 0.264, -0.004, 0.022, 0.019, 0.056, 0.2, -0.34),
    strand(0.069, 0.266, -0.006, 0.024, 0.02, 0.058, -0.22, 0.34),
    // Subtle soft light sweep blending from temples behind the ears
    pair(strand(0.088, 0.215, -0.044, 0.02, 0.026, 0.042, -0.22, 0.26)),
  );
}

/** Swept-back feathered side volume behind the ears merging smoothly into the nape. */
function chancellorSideWings(): Geo {
  const sweep = (x: number, y: number, z: number, rx: number, ry: number, rz: number, tx: number, ty: number, tz: number) =>
    move(move(move(ellipsoid(x, y, z, rx, ry, rz, 6), rotX(tx, y, z)), rotZ(tz, x, y)), rotY(ty, x, z));
  return join(
    // Smooth swept-back upper side flow (continuous from temple past top of ear)
    pair(sweep(0.086, 0.236, -0.026, 0.022, 0.028, 0.054, -0.18, 0.22, -0.18)),
    // Natural wavy side volume framing behind the ears (tucked in so it flows softly)
    pair(sweep(0.09, 0.198, -0.048, 0.022, 0.028, 0.042, -0.12, 0.34, -0.24)),
    // Smooth nape taper behind ear level
    pair(sweep(0.072, 0.165, -0.078, 0.022, 0.028, 0.034, 0.12, 0.2, -0.1)),
    // Continuous back mass down to the collar line
    ellipsoid(0, 0.19, -0.096, 0.072, 0.056, 0.028, 7),
  );
}

/** Darker warm ash-brown under-layers giving realistic salt-and-pepper depth. */
function chancellorHairDarkAccents(): Geo {
  return join(
    move(ellipsoid(-0.044, 0.28, -0.008, 0.022, 0.012, 0.04, 6), rotY(-0.22, -0.044, -0.008)),
    move(ellipsoid(0.045, 0.282, -0.01, 0.023, 0.012, 0.04, 6), rotY(0.22, 0.045, -0.01)),
    pair(ellipsoid(0.08, 0.238, -0.028, 0.016, 0.02, 0.038, 5)),
    ellipsoid(0, 0.236, -0.094, 0.068, 0.042, 0.025, 6),
  );
}

// Executive broad-shouldered tailored suit torso.
const SUIT_JACKET_CORE: readonly Ring[] = [
  { y: -0.08, rx: 0.212, rz: 0.124, z: -0.004 },
  { y: 0.04, rx: 0.206, rz: 0.121, z: -0.002 },
  { y: 0.18, rx: 0.208, rz: 0.122, z: 0.004 },
  { y: 0.31, rx: 0.216, rz: 0.124, z: 0.007 },
  { y: 0.42, rx: 0.228, rz: 0.122, z: 0.008 },
  { y: 0.495, rx: 0.274, rz: 0.11, z: 0.0 },
  { y: 0.542, rx: 0.246, rz: 0.088, z: -0.008 },
  { y: 0.556, rx: 0.118, rz: 0.07, z: -0.01 },
];

const SUIT_PELVIS: readonly Ring[] = [
  { y: -0.1, rx: 0.156, rz: 0.094 },
  { y: -0.02, rx: 0.18, rz: 0.106 },
  { y: 0.06, rx: 0.168, rz: 0.098 },
];

/** Builds all vertex-colored geometry pieces for the Chancellor, grouped by Avatar bone. */
export function chancellorParts(): PaintedPart[] {
  const C = CHANCELLOR_COLORS;
  const out: PaintedPart[] = [];
  const add = (bone: Bone, key: string, color: RGB, geo: Geo, side?: 0 | 1) => out.push({ bone, key, color, geo, side });

  // HEAD: broad face, sturdy rounded chin/jaw, solid continuous neck, proportional ears.
  add("head", "skin", C.skin, join(
    loft(CHANCELLOR_HEAD, 12, true, true),
    loft([
      { y: -0.065, rx: 0.068, rz: 0.064, z: -0.002 },
      { y: 0.048, rx: 0.063, rz: 0.058, z: 0.003 },
      { y: 0.118, rx: 0.056, rz: 0.054, z: -0.006 },
    ], 10, true, false),
    pair(ellipsoid(0.081, 0.186, -0.01, 0.012, 0.029, 0.018, 5)),
  ));
  // Subtle forehead crease lines (soft warm tint, not harsh dark lines)
  add("head", "foreheadLines", C.skinCrease, join(
    box(0.062, 0.0018, 0.005, 0, 0.252, 0.0985),
    box(0.052, 0.0016, 0.005, 0, 0.24, 0.101),
  ));
  // Calm, slightly hooded deep-set blue-grey eyes: sclera, iris, dark pupil, soft upper lid line
  add("head", "sclera", C.sclera, pair(ellipsoid(0.031, 0.197, 0.098, 0.013, 0.0056, 0.005, 6)));
  add("head", "iris", C.iris, pair(ellipsoid(0.031, 0.197, 0.1018, 0.0062, 0.005, 0.003, 6)));
  add("head", "pupil", C.pupil, pair(ellipsoid(0.031, 0.197, 0.104, 0.0032, 0.003, 0.002, 5)));
  add("head", "upperLid", C.skinShadow, pair(move(box(0.028, 0.0035, 0.006, 0.031, 0.2035, 0.101), rotZ(-0.06, 0.031, 0.2035))));
  // Straight-to-slightly-furrowed warm ash-brown eyebrows sitting close over the eyes
  add("head", "brows", C.brow, pair(move(box(0.035, 0.0074, 0.009, 0.031, 0.217, 0.1015), rotZ(-0.09, 0.031, 0.217))));
  // Softly shaded nose centered on the face (rings ordered bottom-to-top so normals face outward)
  add("head", "nose", C.skinNose, join(
    move(hexTube([
      { y: 0.146, rx: 0.015, rz: 0.009 },
      { y: 0.156, rx: 0.022, rz: 0.015 },
      { y: 0.174, rx: 0.015, rz: 0.013 },
      { y: 0.201, rx: 0.011, rz: 0.008 },
    ]), (p) => [p[0], p[1], p[2] + (p[1] >= 0.19 ? 0.099 : p[1] >= 0.165 ? 0.107 : p[1] >= 0.15 ? 0.109 : 0.103)]),
    pair(ellipsoid(0.015, 0.154, 0.105, 0.009, 0.007, 0.008, 5)),
  ));
  // Warm, wide, relaxed closed-mouth smile + soft nasolabial smile folds
  add("head", "lips", C.lip, join(
    ellipsoid(0, 0.125, 0.101, 0.03, 0.0052, 0.006, 6),
    pair(move(box(0.013, 0.0032, 0.005, 0.025, 0.1275, 0.099), rotZ(0.2, 0.025, 0.1275))),
  ));
  add("head", "smileFolds", C.skinCrease, pair(
    move(box(0.0024, 0.031, 0.004, 0.034, 0.142, 0.097), rotZ(0.3, 0.034, 0.142)),
  ));
  // Swept-back wavy salt-and-pepper hair with high rounded hairline and feathered swept side volume
  add("head", "hairBase", C.hairBase, chancellorHairBase());
  add("head", "hairWaves", C.hairSilver, chancellorHairWaves());
  add("head", "hairWings", C.hairBase, chancellorSideWings());
  add("head", "hairDark", C.hairDark, chancellorHairDarkAccents());

  // TORSO: medium-charcoal tailored suit jacket, crisp white V-front dress shirt, notched lapels, slate-navy dotted tie, belt & buckle.
  add("torso", "pelvis", C.suit, loft(SUIT_PELVIS, 10));
  add("torso", "jacket", C.suit, loft(SUIT_JACKET_CORE, 10));
  // Crisp white dress shirt panel forming a tailored V down the open blazer front
  add("torso", "shirtFront", C.shirt, join(
    loft([
      { y: 0.09, rx: 0.048, rz: 0.018, z: 0.123 },
      { y: 0.25, rx: 0.062, rz: 0.018, z: 0.125 },
      { y: 0.44, rx: 0.08, rz: 0.02, z: 0.124 },
      { y: 0.562, rx: 0.088, rz: 0.032, z: 0.108 },
    ], 4),
    // Spread white dress shirt collar meeting the neck smoothly
    loft([
      { y: 0.525, rx: 0.096, rz: 0.086, z: 0.002 },
      { y: 0.585, rx: 0.076, rz: 0.068, z: -0.001 },
    ], 10, false, false),
  ));
  // Notched charcoal lapels flanking the white shirt V-opening
  add("torso", "lapels", C.suitLapel, join(
    pair(move(box(0.068, 0.34, 0.025, 0.09, 0.405, 0.129), rotZ(-0.22, 0.09, 0.405))),
    pair(move(box(0.048, 0.115, 0.023, 0.112, 0.518, 0.115), rotZ(-0.42, 0.112, 0.518))),
    // Subtle jacket collar band wrapping behind the white collar
    loft([
      { y: 0.535, rx: 0.108, rz: 0.09, z: -0.018 },
      { y: 0.578, rx: 0.092, rz: 0.076, z: -0.02 },
    ], 10, false, false),
    // Subtle chest pocket welt on the wearer's left (+x) and lower side pocket flaps
    box(0.072, 0.011, 0.018, 0.135, 0.415, 0.134),
    pair(box(0.092, 0.018, 0.016, 0.125, 0.1, 0.127)),
  ));
  // Open blazer lower front edges framing the shirt and belt cleanly
  add("torso", "jacketEdges", C.suitLapel, join(
    pair(box(0.052, 0.25, 0.022, 0.084, 0.05, 0.127)),
    ellipsoid(-0.066, 0.2, 0.139, 0.011, 0.011, 0.006, 5),
    ellipsoid(-0.066, 0.115, 0.137, 0.011, 0.011, 0.006, 5),
  ));
  // Slate-navy tie with subtle dot highlights sitting proud of the white dress shirt
  add("torso", "tie", C.tie, join(
    box(0.042, 0.046, 0.024, 0, 0.542, 0.133), // knot
    box(0.036, 0.37, 0.018, 0, 0.34, 0.14), // main blade
    box(0.043, 0.055, 0.018, 0, 0.142, 0.139), // lower blade
    move(box(0.031, 0.031, 0.018, 0, 0.116, 0.139), rotZ(Math.PI / 4, 0, 0.116)), // pointed tip
  ));
  add("torso", "tieDots", C.tieDot, join(
    box(0.006, 0.006, 0.004, -0.009, 0.47, 0.1505),
    box(0.006, 0.006, 0.004, 0.008, 0.415, 0.1505),
    box(0.006, 0.006, 0.004, -0.01, 0.36, 0.1505),
    box(0.006, 0.006, 0.004, 0.009, 0.305, 0.1505),
    box(0.006, 0.006, 0.004, -0.009, 0.25, 0.1505),
    box(0.006, 0.006, 0.004, 0.01, 0.195, 0.1505),
    box(0.006, 0.006, 0.004, -0.006, 0.148, 0.1495),
  ));
  // Belt and metallic buckle peeking cleanly in the open front waist
  add("torso", "belt", C.belt, box(0.114, 0.036, 0.028, 0, 0.072, 0.123));
  add("torso", "buckle", C.buckle, box(0.04, 0.032, 0.016, 0, 0.072, 0.137));

  // ARMS: charcoal tailored suit sleeves + crisp white dress shirt cuffs + natural hands.
  add("upperArm", "sleeve", C.suit, hexTube([
    { y: -0.32, rx: 0.056, rz: 0.058 },
    { y: -0.2, rx: 0.06, rz: 0.062 },
    { y: -0.06, rx: 0.068, rz: 0.068 },
    { y: 0.035, rx: 0.054, rz: 0.058 },
  ]));
  add("forearm", "sleeve", C.suit, hexTube([
    { y: -0.232, rx: 0.044, rz: 0.048 },
    { y: -0.1, rx: 0.052, rz: 0.056 },
    { y: 0.035, rx: 0.055, rz: 0.057 },
  ], true, false));
  add("forearm", "cuff", C.shirt, hexTube([
    { y: -0.258, rx: 0.037, rz: 0.041 },
    { y: -0.23, rx: 0.04, rz: 0.044 },
  ], false, false));
  add("forearm", "hand", C.skin, join(
    box(0.03, 0.085, 0.074, 0, -0.3, 0.004),
    box(0.024, 0.065, 0.068, 0, -0.372, 0.004),
    move(box(0.021, 0.06, 0.021, 0, -0.29, 0.052), rotX(0.35, -0.27, 0.045)),
  ));

  // LEGS: tailored charcoal suit trousers.
  add("thigh", "trouser", C.suit, hexTube([
    { y: -0.46, rx: 0.082, rz: 0.084 },
    { y: -0.3, rx: 0.089, rz: 0.091 },
    { y: -0.1, rx: 0.101, rz: 0.103 },
    { y: 0.04, rx: 0.086, rz: 0.09 },
  ], true, false));
  add("shin", "trouser", C.suit, hexTube([
    { y: -0.34, rx: 0.074, rz: 0.076 },
    { y: -0.1, rx: 0.079, rz: 0.082 },
    { y: 0.04, rx: 0.082, rz: 0.084 },
  ], true, true));

  // FEET: polished dark leather dress shoes with slim soles.
  add("foot", "shoe", C.shoe, alongZ([
    { z: -0.075, w: 0.032, h: 0.022, cy: -0.045 },
    { z: -0.045, w: 0.046, h: 0.028, cy: -0.04 },
    { z: 0.06, w: 0.05, h: 0.022, cy: -0.045 },
    { z: 0.16, w: 0.048, h: 0.017, cy: -0.052 },
    { z: 0.215, w: 0.028, h: 0.01, cy: -0.058 },
  ], 7));
  add("foot", "sole", C.sole, alongZ([
    { z: -0.08, w: 0.036, h: 0.008, cy: -0.072 },
    { z: -0.04, w: 0.048, h: 0.009, cy: -0.072 },
    { z: 0.16, w: 0.052, h: 0.009, cy: -0.072 },
    { z: 0.22, w: 0.029, h: 0.008, cy: -0.072 },
  ], 6));

  return out;
}
