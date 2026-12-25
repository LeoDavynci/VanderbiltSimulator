import { Color3, type InstancedMesh, type Mesh, type Scene, StandardMaterial, TransformNode, VertexBuffer } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { smoothNormals } from "../player/smoothNormals";
import { buildKartDecals, buildKartNumber, type KartSkins, type Skin } from "./kartDecals";
import { add, deg, Geo, mix, plate, type RGB, unit, type V } from "./meshGeo";

// The K1 Speed rental kart (an OTL Superleggero) and its helmet, after photos of the karts on track: a scuffed black bumper all the way round with
// upswept front corners and two triangular windows, a tall narrow nose over a ring headlight, wide side pods, a bucket seat and a roll hoop.
// Every kart is instances of the same few meshes. Shapes below are in meters from the ground under the middle of the wheelbase, +z forward,
// and are moved to the center of mass when a kart is put together. The livery (kartDecals.ts) is laid on the skins described here.

const K = CONFIG.kartModel;
const BLACK: RGB = [0.094, 0.094, 0.102], EDGE: RGB = [0.22, 0.22, 0.235], DARK: RGB = [0.04, 0.04, 0.045], FRAME: RGB = [0.1, 0.1, 0.112], STEEL: RGB = [0.5, 0.51, 0.54];
const SEAT: RGB = [0.09, 0.09, 0.098], STRAP: RGB = [0.15, 0.15, 0.16], TIRE: RGB = [0.17, 0.16, 0.152], RIM: RGB = [0.13, 0.13, 0.14], CARBON: RGB = [0.22, 0.225, 0.24];
const RED: RGB = [0.82, 0.08, 0.07], GREEN: RGB = [0.05, 0.5, 0.3], YELLOW: RGB = [0.9, 0.65, 0.08], BUCKLE: RGB = [0.8, 0.12, 0.08];
const FRONT_AXLE = K.axleF + K.comBack, REAR_AXLE = K.axleR + K.comBack;

/** Straight lines between the rows of a table sorted by its first column, held at the ends: the other columns at t. */
function row(table: readonly (readonly number[])[], t: number): number[] {
  let i = 1;
  while (i < table.length - 1 && t > table[i]![0]!) i++;
  const a = table[i - 1]!, b = table[i]!, k = Math.min(1, Math.max(0, (t - a[0]!) / (b[0]! - a[0]!)));
  return a.slice(1).map((v, j) => v + (b[j + 1]! - v) * k);
}
const mirror = (p: V, s: number): V => [p[0] * s, p[1], p[2]];

// ---- Bumper: x, z of its outer face seen from above, and its bottom and top.
const THICK = 0.032;
/** The front from the middle round to the upswept corner. */
const FRONT: readonly (readonly [number, number])[] = [[0, 1.15], [0.16, 1.143], [0.3, 1.115], [0.43, 1.06], [0.54, 0.975], [0.625, 0.86], [0.675, 0.72], [0.695, 0.57], [0.7, 0.46], [0.7, 0.4]];
const frontZ = (x: number): number => row(FRONT, Math.abs(x))[0]!;
const CORNER: readonly (readonly [number, number, number, number])[] = [
  [0.43, 1.06, 0.045, 0.232], [0.54, 0.975, 0.045, 0.218], [0.625, 0.86, 0.045, 0.208], [0.675, 0.72, 0.047, 0.196], [0.69, 0.63, 0.05, 0.204],
  [0.697, 0.55, 0.055, 0.244], [0.7, 0.49, 0.06, 0.295], [0.7, 0.45, 0.063, 0.31], [0.7, 0.42, 0.064, 0.295], [0.698, 0.385, 0.066, 0.225],
];
/** The front bar over each window, from the V in the middle outward: x, bottom, top. */
const BAR: readonly (readonly [number, number, number])[] = [[0.05, 0.15, 0.178], [0.095, 0.165, 0.232], [0.13, 0.2, 0.28], [0.147, 0.225, 0.289], [0.172, 0.25, 0.288], [0.3, 0.226, 0.264], [0.4, 0.205, 0.242], [0.43, 0.165, 0.232]];
const SIDE: readonly (readonly [number, number, number, number])[] = [
  [0.665, 0.4, 0.075, 0.235], [0.69, 0.3, 0.07, 0.24], [0.7, -0.45, 0.06, 0.255], [0.695, -0.62, 0.06, 0.26], [0.6, -0.8, 0.06, 0.25], [0.52, -0.835, 0.06, 0.238], [0.24, -0.87, 0.06, 0.225], [0.2, -0.872, 0.06, 0.185],
];

/** An upright strip along outer face points (x, z, bottom, top), with its top edge rounded over. */
function wall(g: Geo, st: readonly (readonly [number, number, number, number])[], rgb: RGB, thick = THICK): void {
  const rings = st.map(([x, z, lo, hi], i) => {
    const p = st[Math.max(0, i - 1)]!, q = st[Math.min(st.length - 1, i + 1)]!, l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    let nx = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l;
    if (nx * x + nz * (z - 0.1) < 0) { nx = -nx; nz = -nz; } // out, away from the seat
    const at = (d: number, y: number): V => [x - nx * d, y, z - nz * d];
    return [at(0, lo), at(0, hi - 0.012), at(0.009, hi), at(thick - 0.009, hi), at(thick, hi - 0.012), at(thick, lo)];
  });
  g.loft(rings, (_i, j) => (j === 1 || j === 2 ? EDGE : rgb), { caps: true }); // the top edge is worn pale and catches the light
}

/** A round tube through points, mitered where it bends. */
function tube(g: Geo, path: readonly V[], r: number, rgb: RGB, sides = 8): void {
  const dir = (a: V, b: V): V => unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  let u: V = [0, 0, 0];
  const rings = path.map((p, i) => {
    const d = unit(add(i ? dir(path[i - 1]!, p) : [0, 0, 0], i < path.length - 1 ? dir(p, path[i + 1]!) : [0, 0, 0]));
    if (!i) u = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
    const k = u[0] * d[0] + u[1] * d[1] + u[2] * d[2];
    u = unit(add(u, d, -k)); // carried along, so the tube does not twist
    const w: V = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
    return Array.from({ length: sides }, (_, j) => { const a = (j / sides) * Math.PI * 2; return add(add(p, u, r * Math.cos(a)), w, r * Math.sin(a)); });
  });
  g.loft(rings, rgb, { caps: true });
}

// ---- Nose: a shield leaning back over the driver's shins. t runs from its top edge down to its foot.
const NOSE_TOP: V = [0, 0.68, 0.43], NOSE_FOOT: V = [0, 0.35, 0.94];
const NOSE_HALF: readonly (readonly number[])[] = [[0, 0.088], [0.05, 0.112], [0.16, 0.133], [0.32, 0.146], [0.5, 0.139], [0.75, 0.115], [0.94, 0.09], [1, 0.074]];
const NOSE_OUT: V = unit([0, NOSE_FOOT[2] - NOSE_TOP[2], NOSE_TOP[1] - NOSE_FOOT[1]]); // off its face
const noseAt = (t: number, side: number, off: number): V => {
  const c = add(mix(NOSE_TOP, NOSE_FOOT, t), NOSE_OUT, 0.028 * Math.sin(Math.PI * t) - 0.022 * side * side + off);
  return [side * row(NOSE_HALF, t)[0]!, c[1], c[2]];
};

function buildNose(g: Geo): void {
  const steps = [0, 0.02, 0.05, 0.1, 0.16, 0.24, 0.32, 0.41, 0.5, 0.62, 0.75, 0.85, 0.94, 0.98, 1];
  g.loft(steps.map((t) => {
    const rim = (side: number, off: number, grow: number): V => { const p = noseAt(t, side, off); return [p[0] + Math.sign(side) * grow, p[1], p[2]]; };
    const under = (side: number): V => add(rim(side, 0, -0.022), unit(mix([0, -1, 0], [0, -NOSE_OUT[1], -NOSE_OUT[2]], Math.min(1, t * 2.5))), 0.135 - 0.075 * t); // straight down at the top, where the dash faces the driver
    return [under(-1), rim(-1, -0.02, 0.007), rim(-1, -0.002, 0.004), ...[-0.6, -0.2, 0.2, 0.6].map((s) => noseAt(t, s, -0.003)), rim(1, -0.002, 0.004), rim(1, -0.02, 0.007), under(1)];
  }), BLACK, { caps: true });
  // The neck under it, flaring round the headlight: half width, front and back at each height.
  const neck = [[0.358, 0.07, 0.885, 0.85], [0.335, 0.064, 0.938, 0.87], [0.318, 0.058, 0.965, 0.89], [0.295, 0.066, 0.978, 0.9], [0.27, 0.07, 0.985, 0.9], [0.235, 0.068, 0.985, 0.9], [0.205, 0.05, 0.965, 0.9]] as const;
  g.loft(neck.map(([y, w, zf, zb]): V[] => [[-w, y, zf], [w, y, zf], [w * 1.05, y, zf - 0.02], [w * 0.8, y, zb], [-w * 0.8, y, zb], [-w * 1.05, y, zf - 0.02]]), BLACK, { caps: true });
  // Dash: two round pods facing the driver, the emergency stop on the left and the display on the right.
  for (const s of [-1, 1]) {
    const c = dashAt(s);
    g.rod(c, add(c, DASH_OUT, -0.05), 0.053, EDGE, 18);
    g.rod(c, add(c, DASH_OUT, -0.02), 0.052, BLACK, 18, true);
    if (s > 0) g.rod(c, add(c, DASH_OUT, 0.002), 0.045, [0.05, 0.07, 0.14], 18, true);
  }
  const e = dashAt(-1);
  g.rod(e, add(e, DASH_OUT, 0.003), 0.036, YELLOW, 16, true);
  g.rod(e, add(e, DASH_OUT, 0.02), 0.012, YELLOW, 8);
  g.rod(add(e, DASH_OUT, 0.018), add(e, DASH_OUT, 0.036), 0.021, RED, 14, true);
  // The slim keel between the driver's shins, the struts holding the nose up, and the column.
  g.loft(([[0.34, 0.29], [0.4, 0.36], [0.46, 0.36], [0.88, 0.205]] as const).map(([z, y]): V[] => [[-0.028, 0.06, z], [0.028, 0.06, z], [0.028, y, z], [-0.028, y, z]]), BLACK, { caps: true });
  for (const s of [-1, 1]) tube(g, [[s * 0.03, 0.32, 0.43], [s * 0.08, 0.48, 0.47], [s * 0.09, 0.58, 0.46]], 0.007, FRAME, 5);
  tube(g, [[0, 0.34, 0.46], [0, K.steer.y - 0.02, STEER_Z + 0.03]], 0.011, STEEL, 6);
}
const DASH_OUT: V = unit([0, 0.42, -1]);
const dashAt = (side: number): V => [side * 0.055, 0.612, 0.398]; // the middle of the stop button's pod (-1) and the display's (1)
const STEER_Z = K.steer.z + K.comBack;

// ---- White shells behind the front bumper: at x, their front foot, front edge, crest and back foot, each as (z, y).
const SHELL: readonly (readonly number[])[] = [
  [0, 1.105, 0.1, 1.088, 0.135, 0.995, 0.19, 0.98, 0.1], [0.055, 1.105, 0.1, 1.088, 0.135, 0.995, 0.195, 0.98, 0.1], [0.09, 1.1, 0.1, 1.075, 0.18, 0.96, 0.24, 0.93, 0.1],
  [0.13, 1.1, 0.1, 1.068, 0.195, 0.94, 0.25, 0.905, 0.1], [0.24, 1.09, 0.1, 1.05, 0.195, 0.91, 0.252, 0.875, 0.1], [0.4, 1.03, 0.1, 0.99, 0.18, 0.845, 0.225, 0.81, 0.1],
  [0.52, 0.94, 0.1, 0.905, 0.165, 0.78, 0.195, 0.75, 0.1], [0.62, 0.81, 0.1, 0.79, 0.15, 0.735, 0.16, 0.715, 0.1],
];
/** On the shell at x: t 0 at the crest, 0.6 at its front edge, 1 at its front foot. */
function shellAt(x: number, t: number): V {
  const [z0, y0, z1, y1, z2, y2] = row(SHELL, Math.abs(x)) as [number, number, number, number, number, number];
  const p = t < 0.6 ? mix([x, y2, z2], [x, y1, z1], t / 0.6) : mix([x, y1, z1], [x, y0, z0], (t - 0.6) / 0.4);
  return [p[0], p[1] + 0.003, p[2] + 0.003];
}

// ---- Side pods: z, x inside and outside, height of the top's inner and outer edge, and the bottom (raised over the rear tire).
const POD: readonly (readonly number[])[] = [
  [-0.81, 0.2, 0.55, 0.27, 0.235, 0.15], [-0.63, 0.22, 0.615, 0.4, 0.345, 0.29], [-0.385, 0.24, 0.625, 0.418, 0.362, 0.29], [-0.38, 0.24, 0.625, 0.418, 0.362, 0.09],
  [-0.3, 0.245, 0.62, 0.412, 0.355, 0.08], [0.02, 0.25, 0.605, 0.366, 0.316, 0.08], [0.265, 0.262, 0.58, 0.324, 0.285, 0.08], [0.31, 0.29, 0.545, 0.292, 0.26, 0.08],
];
const podTop = (z: number, t: number, off: number): V => { // t 0 at the seat, 1 at the outer edge
  const [xi, xo, yi, yo] = row(POD, z) as [number, number, number, number];
  return [xi + 0.03 + (xo - xi - 0.075) * t, yi + (yo - yi) * t + off, z];
};
function buildPod(g: Geo, s: number): void {
  g.loft(POD.map(([z, xi, xo, yi, yo, yb]) => [[xi!, yb!], [xo! - 0.015, yb!], [xo!, yo! - 0.055], [xo! - 0.045, yo!], [xi! + 0.03, yi!], [xi!, yi! - 0.035]].map(([x, y]): V => [s * x!, y!, z!])), BLACK, { caps: true });
  for (let k = 0; k < 3; k++) g.box([s * (0.42 + k * 0.034), 0.175, 0.308], 0.013, 0.12, 0.01, [0.004, 0.004, 0.005]); // vents
}

// ---- Cover behind the seat: down its middle, (z, y).
const COVER: readonly (readonly [number, number])[] = [[-0.5, 0.375], [-0.545, 0.408], [-0.67, 0.385], [-0.725, 0.345], [-0.83, 0.17], [-0.84, 0.09]];
const COVER_HALF = 0.235;
const coverTop = (z: number, y: number, x: number, off: number): V => [x, y - 0.03 * (x / COVER_HALF) ** 2 + off, z - off * 0.7];
function coverSkin(from: number, to: number, half: number, off: number): Skin { // from and to: rows of COVER, read from behind
  return (u, v) => { const i = from + (to - from) * v, k = Math.min(COVER.length - 2, Math.floor(i)), p = COVER[k]!, q = COVER[k + 1]!; return coverTop(p[0] + (q[0] - p[0]) * (i - k), p[1] + (q[1] - p[1]) * (i - k), (2 * u - 1) * half, off); };
}

function buildSeat(g: Geo): void {
  // Each row: height and depth of the shell's back, the way it faces (up, ahead), half width, how far its sides wrap forward.
  const rows = [[0.066, 0.1, 1, 0, 0.17, 0.05], [0.056, -0.1, 1, 0, 0.2, 0.14], [0.06, -0.25, 0.9, 0.4, 0.215, 0.18], [0.13, -0.345, 0.45, 0.9, 0.22, 0.17], [0.39, -0.42, 0.32, 0.95, 0.21, 0.11], [0.58, -0.48, 0.32, 0.95, 0.18, 0.06], [0.67, -0.51, 0.32, 0.95, 0.15, 0.035]] as const;
  g.loft(rows.map(([y, z, up, on, w, wrap]) => {
    const n = unit([0, up, on]), at = (x: number, d: number): V => add([x, y, z], n, d);
    return [at(-w, wrap), at(-w, 0.01), at(-w + 0.03, 0), at(w - 0.03, 0), at(w, 0.01), at(w, wrap), at(w - 0.02, wrap), at(w - 0.05, 0.025), at(-w + 0.05, 0.025), at(-w + 0.02, wrap)];
  }), SEAT);
  for (const s of [-1, 1]) {
    // Towers that lead the shoulder straps over the driver's shoulders.
    const post = (y: number, z: number, w: number, d: number): V[] => [[s * 0.115 - w, y, z - d], [s * 0.115 + w, y, z - d], [s * 0.115 + w, y, z + d], [s * 0.115 - w, y, z + d]];
    g.loft([post(0.42, -0.475, 0.034, 0.035), post(0.56, -0.515, 0.034, 0.035), post(0.735, -0.545, 0.03, 0.03), post(0.755, -0.545, 0.025, 0.022)], BLACK, { caps: true });
    const strap = [[0.115, 0.56, -0.552], [0.115, 0.745, -0.58], [0.113, 0.761, -0.545], [0.11, 0.74, -0.505], [0.105, 0.655, -0.462], [0.09, 0.37, -0.37], [0.06, 0.14, -0.285], [0.03, 0.095, -0.15]] as const;
    g.loft(strap.map(([x, y, z]): V[] => [[s * x - 0.022, y, z], [s * x + 0.022, y, z], [s * x + 0.022, y + 0.004, z + 0.004], [s * x - 0.022, y + 0.004, z + 0.004]]), STRAP, { caps: true });
    g.box([s * 0.17, 0.2, -0.17], 0.03, 0.05, 0.07, STRAP); // belt ends
    g.box([s * 0.165, 0.215, -0.15], 0.036, 0.03, 0.035, s > 0 ? BUCKLE : STEEL);
  }
  g.box([0, 0.52, -0.525], 0.17, 0.2, 0.05, BLACK); // the box between them with the tail light
  // Roll hoop and headrest plate.
  const hoop: V[] = [[0.235, 0.1, -0.44], [0.2, 0.58, -0.535], [0.16, 0.94, -0.562], [0.13, 1.13, -0.57], [0.062, 1.235, -0.572]];
  tube(g, [...hoop, ...hoop.map((p) => mirror(p, -1)).reverse()], 0.0165, FRAME, 8);
  const half = (y: number): number => 0.164 - (y - 0.89) * 0.12;
  plate(g, [[-half(0.89), 0.89, -0.56], [half(0.89), 0.89, -0.56], [half(1.01), 1.01, -0.56], [-half(1.01), 1.01, -0.56]], [0, 0, 1], 0.012, BLACK);
  for (const s of [-1, 1]) plate(g, [[s * 0.06, 1.01, -0.56], [s * half(1.01), 1.01, -0.56], [s * half(1.04), 1.04, -0.56], [s * 0.08, 1.04, -0.56]], [0, 0, 1], 0.012, BLACK);
}

function buildChassis(g: Geo): void {
  g.box([0, 0.048, 0.4], 0.5, 0.012, 1.1, DARK); // floor
  g.box([0, 0.19, -0.6], 0.44, 0.2, 0.2, DARK); // motors under the cover
  for (const s of [-1, 1]) {
    tube(g, [[s * 0.25, 0.075, -0.6], [s * 0.26, 0.075, 0.42], [s * 0.2, 0.075, 0.9], [s * 0.2, 0.09, 1.08]], 0.016, FRAME, 6);
    // Front axle, kingpin, tie rod.
    tube(g, [[s * 0.24, 0.08, FRONT_AXLE - 0.08], [s * 0.33, 0.1, FRONT_AXLE - 0.02], [s * 0.4, 0.12, FRONT_AXLE]], 0.017, FRAME, 6);
    g.rod([s * 0.41, 0.07, FRONT_AXLE], [s * 0.41, 0.2, FRONT_AXLE], 0.018, FRAME, 8, true);
    g.rod([s * 0.41, 0.2, FRONT_AXLE], [s * 0.41, 0.215, FRONT_AXLE], 0.01, STEEL, 6, true);
    g.rod([s * 0.03, 0.14, FRONT_AXLE - 0.06], [s * 0.4, 0.13, FRONT_AXLE - 0.1], 0.007, STEEL, 5);
    // Tubes round the pedals at headlight height, and the lower one the shells hang on.
    tube(g, [[s * 0.06, 0.308, 0.935], [s * 0.28, 0.303, 0.93], [s * 0.345, 0.293, 0.905], [s * 0.37, 0.25, 0.865], [s * 0.37, 0.1, 0.8]], 0.0115, FRAME, 7);
    tube(g, [[s * 0.06, 0.2, 0.93], [s * 0.36, 0.17, 0.87], [s * 0.42, 0.14, 0.76], [s * 0.36, 0.1, 0.62]], 0.0125, FRAME, 6);
    // Pedal frame: green to go on the right, red to stop on the left. The lit pegs are in the lights mesh.
    const col: RGB = s > 0 ? [0.05, 0.42, 0.13] : [0.6, 0.06, 0.08];
    for (const x of [0.09, 0.205]) tube(g, [[s * x, 0.08, 0.86], [s * x, 0.17, 0.815], [s * x, 0.262, 0.848]], 0.008, col, 5);
    for (const z of [0.2, -0.25]) g.rod([s * 0.3, 0.12, z], [s * 0.68, 0.12, z], 0.012, FRAME, 5); // side bumper mounts
    g.rod([s * 0.2, 0.12, -0.7], [s * 0.2, 0.12, -0.86], 0.014, FRAME, 5);
  }
  g.rod([-0.45, K.wheelR, REAR_AXLE], [0.45, K.wheelR, REAR_AXLE], 0.02, STEEL, 8);
}

function buildBody(g: Geo): void {
  const beam = [-0.43, -0.3, -0.16, 0, 0.16, 0.3, 0.43].map((x) => [x, frontZ(x), 0.045, 0.172] as const);
  wall(g, beam, BLACK);
  for (const s of [-1, 1]) {
    wall(g, CORNER.map(([x, z, lo, hi]) => [s * x, z, lo, hi] as const), BLACK);
    wall(g, BAR.map(([x, lo, hi]) => [s * x, frontZ(x), lo, hi] as const), BLACK);
    // The tall flat pad that closes the gap behind the front corner.
    const pad = ([[0.4, 0.09], [0.4, 0.3], [0.37, 0.335], [0.33, 0.347], [0.235, 0.335], [0.16, 0.24], [0.16, 0.09]] as const).map(([z, y]): V => [s * (0.74 - 0.28 * z), y, z]);
    plate(g, pad, [s, 0, 0.28], 0.024, BLACK);
    buildPod(g, s);
  }
  wall(g, [...SIDE, ...SIDE.map(([x, z, lo, hi]) => [-x, z, lo, hi] as const).reverse()], BLACK);
  const xs = SHELL.map((r) => r[0]!);
  g.loft([...xs.slice(1).map((x) => -x).reverse(), ...xs].map((x): V[] => { const r = row(SHELL, Math.abs(x)); return [0, 2, 4, 6].map((k): V => [x, r[k + 1]!, r[k]!]); }), BLACK, { caps: true });
  const across = [-1, -0.6, -0.2, 0.2, 0.6, 1].map((t) => t * COVER_HALF);
  g.loft(COVER.map(([z, y]): V[] => [[COVER_HALF, 0.08, z + 0.02], [-COVER_HALF, 0.08, z + 0.02], ...across.map((x) => coverTop(z, y, x, 0))]), BLACK, { caps: true });
  buildNose(g); buildSeat(g); buildChassis(g);
}

/** Everything that glows: headlight ring, pedal pegs, tail light and the dash display. */
function buildLights(g: Geo): void {
  const c: V = [0, 0.268, 0.992], n = 28;
  g.loft(Array.from({ length: n }, (_, i): V[] => {
    const a = (i / n) * Math.PI * 2, at = (r: number, z: number): V => [c[0] + r * Math.sin(a), c[1] + r * Math.cos(a), c[2] + z];
    return [at(0.032, -0.006), at(0.034, 0.006), at(0.044, 0.006), at(0.047, -0.006)];
  }), [1, 1, 1], { loop: true });
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) {
    const x = 0.082 + k * 0.022, col: RGB = s > 0 ? [0.06, 0.62, 0.16] : [0.78, 0.07, 0.1];
    g.rod([s * x, 0.27, 0.85], [s * (x + 0.017), 0.27, 0.85], 0.0115, col, 8, true);
  }
  g.box([0, 0.462, -0.553], 0.12, 0.014, 0.008, [1, 0.08, 0.05]);
  const o = add(dashAt(1), DASH_OUT, 0.004), up: V = [0, -DASH_OUT[2], DASH_OUT[1]];
  const at = (x: number, y: number): V => add([o[0] + x, o[1], o[2]], up, y);
  const quad = (p: readonly (readonly [number, number])[], rgb: RGB): void => { const [a, b, d, e] = p.map(([x, y]) => at(x, y)) as [V, V, V, V]; g.tri(a, d, b, rgb); g.tri(a, e, d, rgb); }; // corners clockwise as the driver sees them
  for (let k = 0; k < 14; k++) {
    const a = (k * 21 - 20) * deg, b = a + 17 * deg;
    quad([[0.028 * Math.sin(a), 0.028 * Math.cos(a)], [0.042 * Math.sin(a), 0.042 * Math.cos(a)], [0.042 * Math.sin(b), 0.042 * Math.cos(b)], [0.028 * Math.sin(b), 0.028 * Math.cos(b)]], k < 11 ? [0.75, 0.9, 1] : [0.95, 0.65, 0.15]);
  }
  const D: readonly (readonly [number, number, number, number])[] = [[-0.011, -0.013, -0.005, 0.013], [-0.005, 0.008, 0.007, 0.013], [-0.005, -0.013, 0.007, -0.008], [0.006, -0.009, 0.012, 0.009]];
  for (const [x0, y0, x1, y1] of D) quad([[x0, y0], [x0, y1], [x1, y1], [x1, y0]], [0.55, 1, 0.1]);
}

/** Slick tire on a dark rim, hub facing +x. */
function buildWheel(g: Geo): void {
  const R = K.wheelR, h = K.wheelW / 2, rim = R * 0.52;
  g.lathe([0, 0, 0], [[rim, -h * 0.9], [R * 0.86, -h], [R * 0.96, -h * 0.9], [R, -h * 0.68], [R, h * 0.68], [R * 0.96, h * 0.9], [R * 0.86, h], [rim, h * 0.9]], 24, TIRE);
  g.lathe([0, 0, 0], [[rim + 0.003, -h * 0.9], [rim + 0.003, h * 0.92], [rim - 0.007, h * 0.92], [rim - 0.012, h * 0.35], [0.012, h * 0.35], [0.012, -h * 0.35], [rim - 0.012, -h * 0.35], [rim - 0.007, -h * 0.9]], 24, (j) => (j === 1 ? STEEL : RIM));
  g.rod([h * 0.3, 0, 0], [h * 0.85, 0, 0], 0.024, RIM, 10, true);
  g.rod([h * 0.85, 0, 0], [h, 0, 0], 0.01, STEEL, 6, true);
  for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4; g.rod([h * 0.3, 0.04 * Math.cos(a), 0.04 * Math.sin(a)], [h * 0.5, 0.04 * Math.cos(a), 0.04 * Math.sin(a)], 0.006, STEEL, 5, true); }
}

/** Butterfly steering wheel: a flat plate with a grip each side. The driver looks along +z at it, top toward +y. */
function buildSteering(g: Geo): void {
  const w = K.steer.halfW, half: V[] = [[0.11, 0.055, 0], [0.11, -0.06, 0], [0.075, -0.082, 0]];
  plate(g, [[-0.05, 0.03, 0], [0.05, 0.03, 0], ...half, ...half.map((p) => mirror(p, -1)).reverse()], [0, 0, 1], 0.02, CARBON);
  for (const s of [-1, 1]) {
    tube(g, ([[0.085, 0.04], [0.115, 0.066], [0.15, 0.08], [w - 0.008, 0.064], [w, 0.03], [w, -0.04], [w - 0.012, -0.07], [0.145, -0.082], [0.09, -0.07]] as const).map(([x, y]): V => [s * x, y, 0]), 0.0145, CARBON, 8);
    g.rod([s * 0.088, 0.034, -0.008], [s * 0.088, 0.034, -0.019], 0.011, s > 0 ? GREEN : RED, 10, true);
    g.box([s * 0.135, 0, 0.022], 0.045, 0.07, 0.004, STEEL); // shift paddle
  }
  g.rod([0, -0.03, -0.008], [0, -0.03, -0.015], 0.032, DARK, 14, true);
  for (let k = 0; k < 3; k++) { const a = k * 2.094; g.rod([0.02 * Math.sin(a), -0.03 + 0.02 * Math.cos(a), -0.014], [0.02 * Math.sin(a), -0.03 + 0.02 * Math.cos(a), -0.018], 0.005, STEEL, 6, true); }
  g.rod([0, -0.03, 0], [0, -0.03, 0.06], 0.02, DARK, 8, true);
}

// ---- Where the livery goes.
/** Just off the bumper along points (x, z) of its outer face, from height top down to bottom. Each point gets an equal share of u. */
function strip(path: readonly (readonly [number, number])[], top: number, bottom: number): Skin {
  return (u, v) => {
    const i = Math.min(path.length - 2, Math.floor(u * (path.length - 1))), k = u * (path.length - 1) - i, p = path[i]!, q = path[i + 1]!;
    const x = p[0] + (q[0] - p[0]) * k, z = p[1] + (q[1] - p[1]) * k, l = Math.hypot(x, z);
    return [x * (1 + 0.003 / l), top + (bottom - top) * v, z * (1 + 0.003 / l)];
  };
}
function skins(): KartSkins {
  const OFF = 0.0025, both = <T>(f: (s: 1 | -1) => T): T[] => [f(1), f(-1)];
  const sideAt = (z: number): number => { const r = SIDE.slice(0, 5).map(([x, at]) => [at, x]).reverse(); return row(r, z)[0]!; };
  return {
    nose: (u, v) => noseAt(0.004 + v * 0.992, 1 - 2 * u, 0),
    pod: both((s) => (u, v) => mirror(podTop(s > 0 ? -0.62 + 0.88 * u : 0.26 - 0.88 * u, v, OFF), s)), // read from outside
    podRear: both((s) => (u, v) => { const p = podTop(-0.635 - 0.17 * v, s > 0 ? u : 1 - u, OFF); return [s * p[0], p[1], p[2] - OFF]; }),
    shell: both((s) => (u, v) => { const k = (s > 0 ? 1 - u : u) * 5, i = Math.min(4, Math.floor(k)), a = SHELL[2 + i]![0]!, b = SHELL[3 + i]![0]!; return shellAt(s * (a + (b - a) * (k - i)), v); }), // bends where the shell does
    badge: (u, v) => shellAt(0.052 - 0.104 * u, 0.02 + 0.6 * v),
    front: strip([...FRONT.slice(1, 8).map(([x, z]) => [-x, z] as const).reverse(), ...FRONT.slice(0, 8)].reverse(), 0.16, 0.056), // right to left, as someone ahead of it reads
    back: strip([[-0.6, -0.8], [-0.52, -0.835], [-0.24, -0.87], [-0.2, -0.872], [0.2, -0.872], [0.24, -0.87], [0.52, -0.835], [0.6, -0.8]], 0.172, 0.068),
    side: both((s) => (u, v) => { const z = s > 0 ? -0.6 + 0.9 * u : 0.3 - 0.9 * u; return [s * (sideAt(z) + 0.002), 0.222 - 0.15 * v, z]; }),
    rear: coverSkin(1, 4, 0.2, 0.004),
    headrest: (u, v) => [-0.145 + 0.29 * u, 0.99 - 0.085 * v, -0.568],
    floor: both((s) => (u, v) => [s * 0.13 - 0.06 + 0.12 * u, 0.057, 0.5 - 0.12 * v]),
  };
}
const NUMBER_SKINS: readonly Skin[] = [
  (u, v) => noseAt(0.06 + 0.225 * v, 0.8 * (1 - 2 * u), 0.002),
  coverSkin(2.8, 3.42, 0.09, 0.006),
];

interface Sources { body: Mesh; lights: Mesh; wheel: Mesh; steering: Mesh; decals: Mesh; numbers: Map<number, Mesh>; plastic: StandardMaterial; visor: StandardMaterial; helmets: Map<string, readonly [Mesh, Mesh]> }
const sources = new WeakMap<Scene, Sources>();

/** Rounds off the flat shading except across real edges. */
function smooth(m: Mesh): Mesh {
  const n = smoothNormals(m.getVerticesData(VertexBuffer.PositionKind)!, m.getVerticesData(VertexBuffer.NormalKind)!, K.smoothCos);
  m.setVerticesData(VertexBuffer.NormalKind, new Float32Array(n));
  return m;
}

function shared(scene: Scene): Sources {
  let src = sources.get(scene);
  if (src) return src;
  const plastic = new StandardMaterial("kartBody", scene), glow = new StandardMaterial("kartLights", scene), rubber = new StandardMaterial("kartRubber", scene), visor = new StandardMaterial("kartVisor", scene);
  plastic.specularColor.set(K.gloss, K.gloss, K.gloss);
  plastic.specularPower = K.glossPower;
  rubber.specularColor.set(0, 0, 0);
  glow.disableLighting = true;
  glow.emissiveColor = Color3.White(); // times the vertex colors
  visor.diffuseColor.set(0.05, 0.055, 0.07);
  visor.specularColor.set(0.8, 0.8, 0.85);
  visor.specularPower = 90;
  visor.alpha = K.visorAlpha;
  const make = (name: string, mat: StandardMaterial, build: (g: Geo) => void): Mesh => { const g = new Geo(); build(g); return smooth(g.toMesh(name, scene, mat)); };
  src = {
    body: make("kartBody", plastic, buildBody), lights: make("kartLights", glow, buildLights), wheel: make("kartWheel", rubber, buildWheel), steering: make("kartSteering", plastic, buildSteering),
    decals: buildKartDecals(scene, skins()), numbers: new Map(), plastic, visor, helmets: new Map(),
  };
  sources.set(scene, src);
  return src;
}

/** An instance under a node, which no ray or collision ever tests (instances do not take that from their mesh). */
function instance(mesh: Mesh, parent: TransformNode): InstancedMesh {
  const i = mesh.createInstance(mesh.name), dispose = i.dispose.bind(i);
  i.parent = parent;
  i.isPickable = i.checkCollisions = false;
  mesh.layerMask = i.layerMask = CONFIG.render.sharedLayerMask; // an instance draws with its source's mask
  i.dispose = (keepChildren) => dispose(keepChildren, false); // an avatar goes with its materials, and the helmet on its head would take every kart's
  return i;
}

export interface KartRig { root: TransformNode; wheels: TransformNode[] /* front left, front right, rear left, rear right */; steering: TransformNode; dispose(): void }

/** One kart. Local +z is forward, y 0 the ground, the origin at its center of mass. */
export function buildKart(scene: Scene, number: number): KartRig {
  const src = shared(scene), root = new TransformNode("kart", scene), S = K.steer;
  let digits = src.numbers.get(number);
  if (!digits) src.numbers.set(number, (digits = buildKartNumber(scene, number, NUMBER_SKINS)));
  for (const m of [src.body, src.lights, src.decals, digits]) instance(m, root).position.z = K.comBack;
  const wheels = ([[-1, K.wheelFX, K.axleF], [1, K.wheelFX, K.axleF], [-1, K.wheelRX, K.axleR], [1, K.wheelRX, K.axleR]] as const).map(([side, x, z], i) => {
    const n = new TransformNode("kartWheel", scene), w = instance(src.wheel, n);
    n.parent = root;
    n.position.set(side * x, K.wheelR, z);
    if (side < 0) w.rotation.y = Math.PI; // the hub faces out
    if (i > 1) w.scaling.x = K.rearWide;
    return n;
  });
  const column = new TransformNode("kartColumn", scene), steering = new TransformNode("kartSteering", scene);
  column.parent = root;
  column.position.set(0, S.y, S.z);
  column.rotation.x = S.tiltDeg * deg;
  steering.parent = column;
  instance(src.steering, steering);
  return { root, wheels, steering, dispose: () => root.dispose() }; // the meshes and materials stay for the other karts
}

/** Turn the front wheels and the steering wheel (steer -1 left to 1 right) and roll all four to spin radians. */
export function poseKart(rig: KartRig, steer: number, spin: number): void {
  rig.wheels.forEach((w, i) => w.rotation.set(spin, i < 2 ? steer * K.maxSteer : 0, 0));
  rig.steering.rotation.z = -steer * K.wheelTurn;
}

// ---- Helmet. Rows from the chin up: y, half width, reach ahead and behind of the middle of the head, in meters as worn by the player,
// whose head joint is scaled up. The mesh is made that much smaller, so that parented to any head joint it fits that head.
const [HEAD_X, HEAD_Y, HEAD_Z] = CONFIG.avatar.player.headScale;
const SHELL_ROWS: readonly (readonly [number, number, number, number])[] = [
  [-0.165, 0.092, 0.135, 0.07], [-0.145, 0.112, 0.168, 0.1], [-0.1, 0.13, 0.182, 0.132], [-0.045, 0.14, 0.176, 0.155], [0.01, 0.145, 0.166, 0.166], [0.062, 0.143, 0.158, 0.168],
  [0.1, 0.132, 0.14, 0.158], [0.135, 0.112, 0.11, 0.134], [0.16, 0.08, 0.07, 0.096], [0.175, 0.038, 0.03, 0.046],
];
const PORT = [3, 5] as const; // the rows the visor opening runs between
/** Columns round the helmet, degrees from the front, 0 to 180: denser where the stripes and the opening's edge run. */
const COLS = [0, 10, 21, 33, 48, 64, 80, 96, 116, 138, 160, 180] as const;

function helmetShell(g: Geo, color: RGB): void {
  const angles = [...COLS.slice(1, -1).map((a) => -a).reverse(), ...COLS], white: RGB = [0.93, 0.93, 0.92], black: RGB = [0.035, 0.035, 0.04];
  const at = (i: number, a: number, k: number): V => helmetAt(SHELL_ROWS[i]!, a, k);
  const n = SHELL_ROWS.length;
  for (let j = 0; j < angles.length; j++) {
    const a = angles[j]!, b = angles[(j + 1) % angles.length]! + (j === angles.length - 1 ? 360 : 0), m = Math.abs((a + b) / 2 > 180 ? (a + b) / 2 - 360 : (a + b) / 2);
    for (let i = 0; i < n - 1; i++) {
      if (i >= PORT[0] && i < PORT[1] && m < 80) continue; // the opening
      const rgb: RGB = i === 0 || (i < 5 && i > 2 && m < 96) ? black
        : i < 3 ? (i === 1 && m < 21 ? (m < 10 ? black : [0.45, 0.46, 0.48]) : m < 64 ? white : color)
        : i >= 5 && m < 10 ? white : i >= 5 && m < 21 ? black : i >= 5 && m < 48 ? white : i > 5 && m < 64 ? black : color;
      const p = at(i, a, 1), q = at(i, b, 1), r = at(i + 1, b, 1), s = at(i + 1, a, 1);
      g.tri(p, s, r, rgb); g.tri(p, r, q, rgb);
      const p2 = at(i, a, 0.94), q2 = at(i, b, 0.94), r2 = at(i + 1, b, 0.94), s2 = at(i + 1, a, 0.94); // lining, seen through the visor
      g.tri(p2, r2, s2, black); g.tri(p2, q2, r2, black);
    }
    const c = at(n - 1, a, 1), d = at(n - 1, b, 1);
    g.tri(c, [0, 0.179 / HEAD_Y, -0.008], d, m < 10 ? white : color);
  }
  for (const s of [-1, 1]) g.rod([s * 0.102, 0.016, 0.017], [s * 0.123, 0.016, 0.017], 0.022, black, 12, true); // visor pivots
}
function helmetAt([y, w, ahead, behind]: readonly [number, number, number, number], a: number, k: number): V {
  const s = Math.sin(a * deg), c = Math.cos(a * deg);
  return [w * k * Math.sign(s) * Math.abs(s) ** 0.86 / HEAD_X, y * (0.5 + k / 2) / HEAD_Y, (c > 0 ? ahead : behind) * k * Math.sign(c) * Math.abs(c) ** 0.86 / HEAD_Z];
}

/** A full face helmet with a tinted visor, facing +z. The origin is the middle of the wearer's head: parent it to the avatar's head joint, helmetUp above it. */
export function buildHelmet(scene: Scene, color: RGB): TransformNode {
  const src = shared(scene), key = color.map((v) => v.toFixed(3)).join();
  let parts = src.helmets.get(key);
  if (!parts) {
    const shell = new Geo(), visor = new Geo();
    helmetShell(shell, color);
    const cols = Array.from({ length: 13 }, (_, i) => -84 + i * 14), rows = [[-0.052, 0.143, 0.18, 0.156], [0.01, 0.15, 0.177, 0.166], [0.072, 0.144, 0.162, 0.168]] as const;
    for (let i = 0; i < 2; i++) for (let j = 0; j < 12; j++) {
      const p = helmetAt(rows[i]!, cols[j]!, 1.012), q = helmetAt(rows[i]!, cols[j + 1]!, 1.012), r = helmetAt(rows[i + 1]!, cols[j + 1]!, 1.012), s = helmetAt(rows[i + 1]!, cols[j]!, 1.012);
      visor.tri(p, s, r, [1, 1, 1]); visor.tri(p, r, q, [1, 1, 1]);
    }
    src.helmets.set(key, (parts = [smooth(shell.toMesh("kartHelmet", scene, src.plastic)), smooth(visor.toMesh("kartVisor", scene, src.visor))]));
  }
  const root = new TransformNode("kartHelmet", scene);
  for (const m of parts) instance(m, root);
  return root;
}
