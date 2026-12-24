import { type Mesh, type Scene, type StandardMaterial } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { vertexColorMaterial } from "../player/avatar";
import { add, deg, Geo, mix, type RGB, shift, type V } from "./meshGeo";

const T = CONFIG.traffic;
const COLORS: Record<"scooter" | "bike", RGB> = { scooter: [0.1, 0.7, 0.45], bike: [0.85, 0.3, 0.15] };
const TIRE: RGB = [0.08, 0.08, 0.09], RIM: RGB = [0.75, 0.75, 0.78], METAL: RGB = [0.3, 0.3, 0.33], DARK: RGB = [0.1, 0.1, 0.12];
const LAMP: RGB = [1, 0.96, 0.75], TAIL: RGB = [0.8, 0.08, 0.06];


/** Outer half of a round tire as (radius, x) points; the 6 edges between them are rubber, callers close the loop with the rim. */
const RUBBER_EDGES = 6;
const tireArc = (r: number, tube: number): [number, number][] =>
  Array.from({ length: 7 }, (_, k): [number, number] => { const a = (-90 + k * 30) * deg; return [r - tube + tube * Math.cos(a), tube * Math.sin(a)]; });
const tirePaint = (j: number): RGB => (j < RUBBER_EDGES ? TIRE : RIM);

/** The turning parts of a bike: cranks centered on the bottom bracket (right pedal up), and one pedal centered on its top face. */
export function buildCrankMeshes(scene: Scene, mat: StandardMaterial): { crank: Mesh; pedal: Mesh } {
  const M = CONFIG.rideModel.bike, c = new Geo(), p = new Geo();
  for (const s of [1, -1]) c.rod([s * 0.075, 0, 0], [s * 0.085, s * M.crankR, 0], 0.012, METAL, 4);
  p.box([0, -0.01, 0], 0.09, 0.02, 0.06, DARK);
  return { crank: c.toMesh("bikeCrank", scene, mat), pedal: p.toMesh("bikePedal", scene, mat) };
}

export function buildRideMeshes(scene: Scene, kind: "scooter" | "bike", mat: StandardMaterial): { frame: Mesh; wheel: Mesh } {
  const col = COLORS[kind], f = new Geo(), w = new Geo();
  if (kind === "bike") bike(f, w, col); else scooter(f, w, col);
  return { frame: f.toMesh(kind + "Frame", scene, mat), wheel: w.toMesh(kind + "Wheel", scene, mat) };
}

function bike(f: Geo, w: Geo, col: RGB): void {
  const M = CONFIG.rideModel.bike, R = M.wheelR;
  const hubF: V = [0, R, M.frontZ], hubR: V = [0, R, M.rearZ], bb: V = [0, 0.3, -0.05];
  const steer: V = [0, M.barY - 0.1, M.barZ - 0.04], axis = (t: number) => mix(hubF, steer, t);
  const head0 = axis(0.55), head1 = axis(0.88), seat: V = [0, M.seatY - 0.03, M.seatZ], st = mix(bb, seat, 0.82);
  // Diamond frame, rear triangle on both sides, fork blades converging on the crown.
  f.rod(bb, st, 0.022, col); f.rod(st, head1, 0.02, col); f.rod(bb, head0, 0.025, col); f.rod(head0, head1, 0.03, col, 8);
  for (const s of [-1, 1]) {
    f.rod(shift(bb, s * 0.035), shift(hubR, s * 0.06), 0.012, col);
    f.rod(shift(st, s * 0.015), shift(hubR, s * 0.06), 0.011, col);
    f.rod(shift(hubF, s * 0.05), shift(axis(0.5), s * 0.03), 0.014, METAL);
  }
  f.rod(shift(axis(0.5), -0.045), shift(axis(0.5), 0.045), 0.018, METAL, 6, true); // fork crown
  f.rod(st, seat, 0.013, METAL); // seatpost
  f.rod(head1, [0, M.barY, M.barZ], 0.016, METAL); // stem
  // Swept-back city bars with grips.
  const y = M.barY, z = M.barZ;
  const bar: V[] = [[-0.29, y, z - 0.05], [-0.2, y + 0.008, z - 0.02], [-0.08, y, z], [0.08, y, z], [0.2, y + 0.008, z - 0.02], [0.29, y, z - 0.05]];
  for (let i = 0; i < bar.length - 1; i++) f.rod(bar[i]!, bar[i + 1]!, 0.012, METAL, 5);
  f.rod(bar[0]!, mix(bar[0]!, bar[1]!, 0.95), 0.019, DARK, 6, true);
  f.rod(bar[5]!, mix(bar[5]!, bar[4]!, 0.95), 0.019, DARK, 6, true);
  // Saddle: narrow nose, wide back.
  const sad: [number, number, number, number][] = [[0.13, 0.022, 0.016, -0.01], [0.07, 0.035, 0.022, 0], [0, 0.06, 0.028, 0.005], [-0.07, 0.085, 0.032, 0.008], [-0.1, 0.075, 0.026, 0.006]];
  f.loft(sad.map(([dz, rx, ry, dy]) => Array.from({ length: 6 }, (_, k): V => [rx * Math.cos((k / 6) * Math.PI * 2), M.seatY + dy + ry * Math.sin((k / 6) * Math.PI * 2), M.seatZ + dz])), DARK, { caps: true });
  // Drivetrain on the right (+x): chainring, chain runs, cranks and pedals.
  const ring: [number, number][] = [[0.1, -0.005], [0.1, 0.005], [0.02, 0.005], [0.02, -0.005]];
  f.lathe(shift(bb, 0.06), ring, 10, METAL);
  for (const s of [1, -1]) f.rod([0.06, bb[1] + s * 0.1, bb[2]], [0.06, hubR[1] + s * 0.04, hubR[2]], 0.005, DARK, 4);
  f.arc(hubF, R + 0.035, -35, 75, 6, 0.03, 0.008, col);
  f.arc(hubR, R + 0.035, -115, 25, 7, 0.03, 0.008, col);
  f.box([0, R + (R + 0.04) * Math.cos(60 * deg), M.rearZ - (R + 0.04) * Math.sin(60 * deg)], 0.05, 0.03, 0.015, TAIL); // reflector
  // Wheel: rubber torus, silver rim band, hub and laced spokes.
  w.lathe([0, 0, 0], [...tireArc(R, 0.022), [R - 0.045, 0.012], [R - 0.045, -0.012]], 12, tirePaint);
  w.rod([-0.04, 0, 0], [0.04, 0, 0], 0.02, RIM, 6, true);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2, s = k % 2 ? 1 : -1;
    w.rod([s * 0.03, 0.02 * Math.cos(a), 0.02 * Math.sin(a)], [0, (R - 0.045) * Math.cos(a + 0.25), (R - 0.045) * Math.sin(a + 0.25)], 0.004, RIM, 3);
  }
}

function scooter(f: Geo, w: Geo, col: RGB): void {
  const M = CONFIG.rideModel.scooter, R = M.wheelR;
  const hubF: V = [0, R, M.frontZ], hubR: V = [0, R, M.rearZ], top: V = [0, M.barY, M.barZ], axis = (t: number) => mix(hubF, top, t);
  // Deck: rounded slab with dark grip tape on top.
  const deck = ([z, hw]: readonly [number, number]): V[] => {
    const t = M.deckY + 0.02, b = M.deckY - 0.025, mid = M.deckY;
    return [[-hw, t, z], [hw, t, z], [hw + 0.012, mid, z], [hw, b, z], [-hw, b, z], [-hw - 0.012, mid, z]];
  };
  const deckZ: [number, number][] = [[0.37, 0.05], [0.31, 0.075], [-0.3, 0.075], [-0.37, 0.055]];
  f.loft(deckZ.map(deck), (_i, j) => (j === 0 ? DARK : col), { caps: true });
  f.rod([0, M.deckY, 0.3], axis(0.17), 0.03, col, 6, true); // neck up to the steering tube
  f.rod(axis(0.16), axis(0.5), 0.027, col, 8);
  f.rod(axis(0.49), axis(0.54), 0.033, DARK, 8, true); // folding clamp
  f.rod(axis(0.5), top, 0.019, METAL, 8);
  for (const s of [-1, 1]) f.rod(shift(hubF, s * 0.03), shift(axis(0.17), s * 0.028), 0.012, METAL);
  f.rod(shift(axis(0.17), -0.04), shift(axis(0.17), 0.04), 0.016, METAL, 6, true);
  // T bar, grips, a brake lever and a round headlight on the stem.
  f.rod([-0.26, M.barY, M.barZ], [0.26, M.barY, M.barZ], 0.013, METAL);
  for (const s of [-1, 1]) f.rod([s * 0.17, M.barY, M.barZ], [s * 0.27, M.barY, M.barZ], 0.02, DARK, 6, true);
  f.rod([0.13, M.barY, M.barZ + 0.01], [0.22, M.barY - 0.01, M.barZ + 0.06], 0.006, METAL, 4);
  const lamp = add(axis(0.78), [0, 0, 0.02]);
  f.rod(lamp, add(lamp, [0, 0, 0.05]), 0.035, col, 8, true);
  f.rod(add(lamp, [0, 0, 0.05]), add(lamp, [0, 0, 0.056]), 0.028, LAMP, 8, true);
  // Fenders, the rear one doubling as the foot brake, with a tail light.
  f.arc(hubF, R + 0.025, -20, 75, 5, 0.03, 0.008, col);
  f.arc(hubR, R + 0.025, -100, 55, 7, 0.045, 0.01, col);
  f.box([0, R + 0.025, M.rearZ - R - 0.03], 0.05, 0.025, 0.012, TAIL);
  // Wheel: fat rubber tire around a solid hub disc.
  w.lathe([0, 0, 0], [...tireArc(R, 0.022), [R - 0.05, 0.014], [0, 0.014], [0, -0.014], [R - 0.05, -0.014]], 14, tirePaint);
}
export type CarKind = keyof typeof T.models;
type Keys = readonly (readonly [number, number])[];
const GLASS: RGB = [0.12, 0.17, 0.22], TRIM: RGB = [0.16, 0.16, 0.18], UNDER: RGB = [0.06, 0.06, 0.07], CHROME: RGB = [0.72, 0.72, 0.76], LINER: RGB = [0.13, 0.13, 0.14];

/** A body as side profiles, front (+z) to back, sampled along z: y of the floor line, belt line, shoulder and roof, and the half widths there. */
interface Body {
  base: Keys; belt: Keys; shoulder: Keys; roof: Keys; hw: Keys; hws: Keys; hwr: Keys;
  /** Strip j (3 and 5 side windows, 4 the top) at z is glass. */
  glass: (j: number, z: number) => boolean;
  /** Strip j at z is bed liner (pickups). */
  liner?: (j: number, z: number) => boolean;
  lampY: number; tailY: number; mirror: V;
}
const inZ = (z: number, a: number, b: number) => z > a && z < b;

// Side profiles per kind. The sedan is the original traffic car; the others share its wheel layout scheme from CONFIG.traffic.models.
const BODIES: Record<CarKind, Body> = {
  sedan: {
    base: [[2.15, 0.4], [2.0, 0.27], [-2.0, 0.27], [-2.15, 0.42]],
    belt: [[2.15, 0.6], [2.05, 0.78], [-2.05, 0.82], [-2.15, 0.68]],
    shoulder: [[2.15, 0.74], [2.05, 0.84], [0.75, 0.98], [-1.6, 1.0], [-2.05, 1.0], [-2.15, 0.92]],
    roof: [[2.15, 0.74], [2.05, 0.84], [0.75, 0.98], [-0.05, 1.46], [-1.0, 1.44], [-1.6, 1.0], [-2.05, 1.0], [-2.15, 0.92]],
    hw: [[2.15, 0.84], [2.0, 0.925], [-2.0, 0.925], [-2.15, 0.86]],
    hws: [[2.15, 0.74], [2.0, 0.86], [-2.0, 0.86], [-2.15, 0.78]],
    hwr: [[2.15, 0.74], [2.0, 0.86], [0.75, 0.86], [-0.05, 0.68], [-1.0, 0.68], [-1.6, 0.86], [-2.0, 0.86], [-2.15, 0.78]],
    glass: (j, z) => j === 4 ? inZ(z, -0.05, 0.75) || inZ(z, -1.6, -1.0) : inZ(z, -1.0, 0.75) && !inZ(z, -0.55, -0.42),
    lampY: 0.67, tailY: 0.84, mirror: [0.9, 1.01, 0.6],
  },
  // Short two-box hatchback with a near upright tailgate.
  hatch: {
    base: [[1.95, 0.4], [1.8, 0.27], [-1.75, 0.27], [-1.85, 0.42]],
    belt: [[1.95, 0.6], [1.85, 0.78], [-1.8, 0.84], [-1.85, 0.72]],
    shoulder: [[1.95, 0.74], [1.85, 0.86], [0.85, 0.98], [-1.55, 1.02], [-1.85, 0.98]],
    roof: [[1.95, 0.74], [1.85, 0.86], [0.85, 0.98], [0.05, 1.5], [-1.5, 1.48], [-1.85, 1.0]],
    hw: [[1.95, 0.8], [1.8, 0.875], [-1.75, 0.875], [-1.85, 0.83]],
    hws: [[1.95, 0.72], [1.8, 0.82], [-1.75, 0.82], [-1.85, 0.77]],
    hwr: [[1.95, 0.72], [1.8, 0.82], [0.85, 0.82], [0.05, 0.66], [-1.5, 0.66], [-1.85, 0.77]],
    glass: (j, z) => j === 4 ? inZ(z, 0.05, 0.85) || z < -1.5 : inZ(z, -1.35, 0.85) && !inZ(z, -0.42, -0.3),
    lampY: 0.7, tailY: 0.95, mirror: [0.85, 1.02, 0.7],
  },
  // Tall wagon-backed SUV with roof rails.
  suv: {
    base: [[2.3, 0.5], [2.15, 0.36], [-2.15, 0.36], [-2.3, 0.5]],
    belt: [[2.3, 0.72], [2.2, 0.95], [-2.25, 0.98], [-2.3, 0.85]],
    shoulder: [[2.3, 0.9], [2.2, 1.06], [1.15, 1.15], [-2.2, 1.2], [-2.3, 1.14]],
    roof: [[2.3, 0.9], [2.2, 1.06], [1.15, 1.15], [0.4, 1.78], [-2.05, 1.78], [-2.3, 1.2]],
    hw: [[2.3, 0.9], [2.15, 0.97], [-2.15, 0.97], [-2.3, 0.93]],
    hws: [[2.3, 0.84], [2.15, 0.93], [-2.15, 0.93], [-2.3, 0.88]],
    hwr: [[2.3, 0.84], [2.15, 0.93], [1.15, 0.93], [0.4, 0.8], [-2.05, 0.8], [-2.3, 0.88]],
    glass: (j, z) => j === 4 ? inZ(z, 0.4, 1.15) || z < -2.05 : inZ(z, -1.95, 1.15) && !inZ(z, -0.4, -0.28) && !inZ(z, -1.45, -1.3),
    lampY: 0.9, tailY: 1.12, mirror: [0.98, 1.22, 0.95],
  },
  // Crew cab pickup: the cab drops to the bed rail behind -0.75, the bed is open on top.
  pickup: {
    base: [[2.6, 0.5], [2.45, 0.38], [-2.6, 0.38], [-2.7, 0.5]],
    belt: [[2.6, 0.75], [2.5, 0.95], [-2.65, 0.95], [-2.7, 0.85]],
    shoulder: [[2.6, 0.95], [2.5, 1.08], [1.15, 1.15], [-0.7, 1.18], [-0.78, 0.98], [-2.7, 0.98]],
    roof: [[2.6, 0.95], [2.5, 1.08], [1.15, 1.15], [0.4, 1.85], [-0.68, 1.85], [-0.78, 0.98], [-2.7, 0.98]],
    hw: [[2.6, 0.92], [2.45, 0.98], [-2.6, 0.98], [-2.7, 0.96]],
    hws: [[2.6, 0.88], [2.45, 0.95], [-0.7, 0.95], [-0.78, 0.95], [-2.7, 0.95]],
    hwr: [[2.6, 0.84], [2.45, 0.9], [1.15, 0.9], [0.4, 0.8], [-0.68, 0.8], [-0.78, 0.95], [-2.7, 0.95]],
    glass: (j, z) => j === 4 ? inZ(z, 0.4, 1.15) || inZ(z, -0.78, -0.68) : inZ(z, -0.62, 1.15) && !inZ(z, 0.18, 0.3),
    liner: (j, z) => j === 4 && z < -0.78,
    lampY: 0.95, tailY: 0.9, mirror: [1.02, 1.28, 1.0],
  },
  // Boxy delivery van: windows only around the cab, a tall cargo box behind.
  van: {
    base: [[2.5, 0.48], [2.35, 0.34], [-2.4, 0.34], [-2.5, 0.45]],
    belt: [[2.5, 0.72], [2.4, 0.95], [-2.45, 0.98], [-2.5, 0.85]],
    shoulder: [[2.5, 0.92], [2.4, 1.05], [1.85, 1.12], [-2.45, 1.15], [-2.5, 1.12]],
    roof: [[2.5, 0.92], [2.4, 1.05], [1.85, 1.12], [1.2, 2.1], [-2.45, 2.12], [-2.5, 2.0]],
    hw: [[2.5, 0.92], [2.35, 0.98], [-2.4, 0.98], [-2.5, 0.95]],
    hws: [[2.5, 0.88], [2.35, 0.96], [-2.4, 0.96], [-2.5, 0.92]],
    hwr: [[2.5, 0.8], [1.85, 0.9], [1.2, 0.86], [-2.45, 0.88], [-2.5, 0.84]],
    glass: (j, z) => j === 4 ? inZ(z, 1.2, 1.85) : inZ(z, 0.6, 1.85),
    lampY: 0.88, tailY: 1.3, mirror: [1.02, 1.12, 1.75],
  },
  // Campus shuttle: a tall square minibus with a row of windows down each side.
  shuttle: {
    base: [[3.45, 0.5], [3.3, 0.36], [-3.3, 0.36], [-3.45, 0.5]],
    belt: [[3.45, 0.8], [3.38, 1.05], [-3.4, 1.05], [-3.45, 0.95]],
    shoulder: [[3.45, 1.0], [3.38, 1.25], [-3.4, 1.25], [-3.45, 1.2]],
    roof: [[3.45, 1.0], [3.38, 1.25], [3.05, 2.55], [2.8, 2.7], [-3.35, 2.7], [-3.45, 2.6]],
    hw: [[3.45, 1.0], [3.3, 1.08], [-3.3, 1.08], [-3.45, 1.04]],
    hws: [[3.45, 0.98], [3.3, 1.07], [-3.3, 1.07], [-3.45, 1.02]],
    hwr: [[3.45, 0.96], [3.05, 1.0], [2.8, 1.0], [-3.35, 1.0], [-3.45, 0.96]],
    glass: (j, z) => j === 4 ? inZ(z, 3.05, 3.38) : inZ(z, -3.1, 3.05) && ((z + 3.1) % 1.02) > 0.13,
    lampY: 0.85, tailY: 1.0, mirror: [1.14, 1.75, 3.0],
  },
};

const at = (k: Keys, z: number): number => {
  if (z >= k[0]![0]) return k[0]![1];
  for (let i = 1; i < k.length; i++) if (z >= k[i]![0]) { const [z0, v0] = k[i - 1]!, [z1, v1] = k[i]!; return v1 + ((v0 - v1) * (z - z1)) / (z0 - z1); }
  return k[k.length - 1]![1];
};

/** Tire as a closed (radius, x) loop scaled from the original 0.34 m car tire. */
const carTire = (r: number): [number, number][] => ([[0.2, -0.12], [0.29, -0.125], [0.34, -0.08], [0.34, 0.08], [0.29, 0.125], [0.2, 0.12]] as const).map(([a, x]): [number, number] => [(a * r) / 0.34, x * Math.min(1.15, r / 0.34)]);

function buildCarGeo(g: Geo, kind: CarKind, color: RGB, withWheels: boolean): void {
  const M = T.models[kind], B = BODIES[kind], R = M.wheelR;
  const front = B.base[0]![0], back = B.base[B.base.length - 1]![0];
  const arch = R + 0.1, archTop = 2 * R + 0.08, axles = [M.axleF, M.axleR];
  const zs = new Set<number>([...B.roof, ...B.shoulder, ...B.hw, ...B.hwr, ...B.base, ...B.belt].map(([z]) => z));
  for (const c of axles) for (let k = 0; k <= 6; k++) zs.add(+(c + arch * Math.cos((k * Math.PI) / 6)).toFixed(4));
  for (let z = back; z < front; z += 0.12) zs.add(+z.toFixed(4)); // dense enough that window edges land close to their z
  const zl = [...zs].sort((a, b) => b - a);
  const bottom = (z: number) => {
    let y = at(B.base, z);
    for (const c of axles) { const d = Math.abs(z - c) / arch; if (d < 1) y = Math.max(y, at(B.base, z) + (archTop - at(B.base, z)) * Math.sqrt(1 - d * d)); }
    return y;
  };
  const rings = zl.map((z): V[] => {
    const yb = bottom(z), hw = at(B.hw, z), hb = hw - 0.07, belt = at(B.belt, z), ys = at(B.shoulder, z), yr = at(B.roof, z), hs = at(B.hws, z), hr = at(B.hwr, z);
    return [[-hb, yb, z], [hb, yb, z], [hw, belt, z], [hs, ys, z], [hr, yr, z], [-hr, yr, z], [-hs, ys, z], [-hw, belt, z]];
  });
  // Strips: 0 underside, 1 and 7 lower sides, 2 and 6 shoulders, 3 and 5 side windows, 4 hood, roof and trunk.
  g.loft(rings, (i, j) => {
    if (i < 0) return color;
    const z = (zl[i]! + zl[i + 1]!) / 2;
    if (j === 0) return UNDER;
    if (B.liner?.(j, z)) return LINER;
    if ((j === 3 || j === 5 || j === 4) && B.glass(j, z)) return GLASS;
    return color;
  }, { caps: true });
  // Bumpers, grille, lights, a blank plate and mirrors.
  const fw = 2 * (at(B.hw, front - 0.15) - 0.04), fy = at(B.base, front) - 0.02, by = at(B.base, back);
  g.box([0, fy, front - 0.05], fw, 0.16, 0.16, TRIM);
  g.box([0, by, back + 0.05], fw, 0.18, 0.16, kind === "pickup" ? CHROME : TRIM);
  g.box([0, (fy + B.lampY) / 2 + 0.03, front - 0.02], fw * 0.45, B.lampY - fy - 0.02, 0.06, UNDER);
  g.box([0, by + 0.22, back - 0.04], 0.34, 0.12, 0.04, CHROME);
  for (const s of [-1, 1]) {
    g.box([s * fw * 0.33, B.lampY, front - 0.02], fw * 0.2, 0.09, 0.06, LAMP);
    g.box([s * fw * 0.36, B.tailY, back - 0.03], kind === "van" || kind === "suv" ? 0.12 : fw * 0.2, kind === "van" || kind === "suv" ? 0.4 : 0.1, 0.06, TAIL);
    g.box([s * (B.mirror[0] - 0.05), B.mirror[1] - 0.01, B.mirror[2] + 0.02], 0.06, 0.04, 0.06, TRIM);
    g.box([s * B.mirror[0], B.mirror[1], B.mirror[2]], 0.08, 0.1, 0.16, color);
  }
  if (kind === "suv") for (const s of [-1, 1]) {
    g.rod([s * 0.66, 1.84, 0.25], [s * 0.66, 1.84, -1.95], 0.025, TRIM, 5, true); // roof rails
    for (const z of [0.25, -1.95]) g.box([s * 0.66, 1.81, z], 0.05, 0.06, 0.1, TRIM);
  }
  if (kind === "pickup") { // bed walls and tailgate on the rail, a rear bumper step
    for (const s of [-1, 1]) g.box([s * 0.92, 1.13, -1.74], 0.08, 0.3, 1.92, color);
    g.box([0, 1.13, -2.66], 1.92, 0.3, 0.08, color);
    g.box([0, 1.13, -0.79], 1.76, 0.3, 0.06, color);
  }
  if (kind === "van") { // a contrast stripe along the cargo box and a roof marker strip
    for (const s of [-1, 1]) g.box([s * 0.985, 1.45, -0.6], 0.02, 0.14, 3.4, DARK);
  }
  if (kind === "shuttle") { // gold and black stripes, a dark door on the curb side and a destination sign
    for (const s of [-1, 1]) { g.box([s * 1.085, 0.98, 0], 0.02, 0.12, 6.4, [0.8, 0.62, 0.25]); g.box([s * 1.085, 0.86, 0], 0.02, 0.06, 6.4, DARK); }
    g.box([1.07, 1.45, 2.2], 0.05, 1.95, 0.95, GLASS);
    g.box([0, 2.55, 3.1], 1.3, 0.24, 0.1, DARK); g.box([0, 2.55, 3.155], 1.1, 0.13, 0.02, [0.95, 0.7, 0.2]);
  }
  if (!withWheels) return;
  for (const s of [-1, 1]) for (const z of axles) {
    g.lathe([s * M.wheelX, R, z], carTire(R), 14, TIRE);
    g.rod([s * (M.wheelX + 0.07), R, z], [s * (M.wheelX + 0.13), R, z], R * 0.56, CHROME, 10, true);
  }
}

/** Local +z is forward, origin on the road under the middle of the car. */
export function buildCarMesh(scene: Scene, color: RGB, kind: CarKind = "sedan"): Mesh {
  const g = new Geo();
  buildCarGeo(g, kind, color, true);
  return g.toMesh("carMesh", scene, vertexColorMaterial(scene, "car"));
}

/** Car chassis without wheels so wheels can steer and spin independently while the body pitches and rolls. */
export function buildCarBodyMesh(scene: Scene, color: RGB, mat: StandardMaterial, kind: CarKind = "sedan"): Mesh {
  const g = new Geo();
  buildCarGeo(g, kind, color, false);
  return g.toMesh(kind + "Body", scene, mat);
}

/** Single car wheel of radius r centered on its axle with the hubcap facing +x (left wheels turn PI around y). */
export function buildCarWheelMesh(scene: Scene, mat: StandardMaterial, r = 0.34): Mesh {
  const g = new Geo();
  g.lathe([0, 0, 0], carTire(r), 14, TIRE);
  g.rod([0.07, 0, 0], [0.13, 0, 0], r * 0.56, CHROME, 10, true);
  return g.toMesh("carWheel", scene, mat);
}

