// The menus of the cafe and Cook Out modeled in 3D, one builder per item in the order of DRINKS. The same models sit on the counter, are held by the
// player and are rendered into the menu pictures (tools/cafe/render.mjs: run it again after changing a model).
// Real size in meters, origin at the base. Everything is a colored, noise shaped grid of vertices, so there are no textures.
import { Color3, Matrix, Mesh, type Scene, StandardMaterial, TransformNode, Vector3, VertexData } from "@babylonjs/core";
import { FresnelParameters } from "@babylonjs/core/Materials/fresnelParameters";
import { fbm, noise3, smooth } from "../world/rockMineral";

type Rgb = readonly [number, number, number];
type Rgba = readonly [number, number, number, number];
type Point = readonly [number, number, number];
/** Color of a grid point: p is where it is, a its angle around the shape (0 to 2 pi), t how far along the shape (0 to 1). */
type Paint = Rgb | Rgba | ((p: Point, a: number, t: number) => Rgb | Rgba);
/** What the animations look for. Things lying on a saucer or plate share its name, so they stay behind with it. */
type Part = "liquid" | "straw" | "pearl" | "saucer" | "plate" | "food" | "extra";
type Finish = "matte" | "gloss" | "clear";

const TAU = Math.PI * 2;
const CREAM: Rgb = [0.98, 0.94, 0.85], CHINA: Rgb = [0.95, 0.94, 0.91], CHOCOLATE: Rgb = [0.17, 0.075, 0.04];

const mix = (a: Rgb, b: Rgb, k: number): Rgb => {
  const t = Math.min(1, Math.max(0, k));
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
};
const dim = (c: Rgb, k: number): Rgb => [c[0] * k, c[1] * k, c[2] * k];
/** Small fixed scatter, so every build of a model looks the same. */
const spread = (i: number, k: number): number => { const v = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
/** 1 on a line at angle `at`, fading to 0 at `width` radians either side. */
const streak = (a: number, at: number, width: number): number => 1 - smooth(0, width, Math.abs(Math.atan2(Math.sin(a - at), Math.cos(a - at))));

interface Batch { part: Part; finish: Finish; positions: number[]; colors: number[]; indices: number[] }

/** Collects shapes into one mesh per part and finish. */
class Kit {
  readonly batches = new Map<string, Batch>();
  private frame = Matrix.Identity();

  /** Everything `build` adds is turned (yaw, pitch, roll) and then moved to (x, y, z). */
  placed(at: Point, turn: Point, build: () => void): void {
    const outer = this.frame;
    this.frame = Matrix.RotationYawPitchRoll(...turn).multiply(Matrix.Translation(...at)).multiply(outer);
    build();
    this.frame = outer;
  }

  /** A sheet closed around angle a and running along t, outside face out when t runs up the outside. */
  grid(part: Part, finish: Finish, around: number, along: number, shape: (a: number, t: number) => Point, paint: Paint): void {
    const key = `${part} ${finish}`, b = this.batches.get(key) ?? { part, finish, positions: [], colors: [], indices: [] };
    this.batches.set(key, b);
    const first = b.positions.length / 3;
    for (let j = 0; j <= along; j++) for (let i = 0; i < around; i++) {
      const a = (i / around) * TAU, t = j / along, p = shape(a, t), c = typeof paint === "function" ? paint(p, a, t) : paint;
      b.positions.push(...Vector3.TransformCoordinates(new Vector3(...p), this.frame).asArray());
      b.colors.push(c[0], c[1], c[2], c[3] ?? 1);
      if (j === along) continue;
      const here = first + j * around + i, next = first + j * around + (i + 1) % around;
      b.indices.push(here, next, here + around, next, next + around, here + around);
    }
  }

  /** A profile of [radius, height] corners turned around the y axis, listed up the outside. */
  turn(part: Part, finish: Finish, corners: readonly (readonly [number, number])[], paint: Paint, around = 48, cuts = 1): void {
    const last = corners.length - 1;
    this.grid(part, finish, around, last * cuts, (a, t) => {
      const i = Math.min(last - 1, Math.floor(t * last + 1e-6)), k = t * last - i, [r0, y0] = corners[i]!, [r1, y1] = corners[i + 1]!, r = r0 + (r1 - r0) * k;
      return [Math.cos(a) * r, y0 + (y1 - y0) * k, Math.sin(a) * r];
    }, paint);
  }

  /** A tube along `path`. `side` is any direction the path never points in. */
  sweep(part: Part, finish: Finish, path: (t: number) => Vector3, radius: (t: number, a: number) => number, paint: Paint, along = 32, around = 12, side = Vector3.Up()): void {
    this.grid(part, finish, around, along, (a, t) => {
      const n = Vector3.Cross(side, path(Math.min(1, t + 0.01)).subtract(path(Math.max(0, t - 0.01)))).normalize();
      const b = Vector3.Cross(n, path(Math.min(1, t + 0.01)).subtract(path(Math.max(0, t - 0.01)))).normalize();
      const r = t === 0 || t === 1 ? 0 : radius(t, a); // the ends close
      return path(t).add(n.scale(Math.cos(a) * r)).add(b.scale(Math.sin(a) * r)).asArray() as unknown as Point;
    }, paint);
  }

  /** A lump: round, or toward a box as `square` drops from 1 to 0, with `rough` of its size in bumps. */
  blob(part: Part, finish: Finish, at: Point, size: Point, paint: Paint, o: { turn?: Point; square?: number; rough?: number; seg?: number } = {}): void {
    const { turn = [0, 0, 0], square = 1, rough = 0, seg = 8 } = o, pow = (v: number): number => Math.sign(v) * Math.abs(v) ** square;
    this.placed(at, turn, () => this.grid(part, finish, Math.round(seg * 1.5), seg, (a, t) => {
      const up = (t - 0.5) * Math.PI, x = pow(Math.cos(up)) * pow(Math.cos(a)), y = pow(Math.sin(up)), z = pow(Math.cos(up)) * pow(Math.sin(a));
      const r = 0.5 * (1 + rough * (noise3(x * 1.7 + at[0] * 900, y * 1.7 + at[1] * 900, z * 1.7 + at[2] * 900, 5) - 0.5) * 2);
      return [x * size[0] * r, y * size[1] * r, z * size[2] * r];
    }, paint));
  }
}

/** A round plate or saucer with a raised rim, darker where something `under` meters wide stands on it. */
function dish(k: Kit, part: "saucer" | "plate", d: number, under: number, glaze: Rgb, band: Rgb = glaze): void {
  const R = d / 2, slope = [0.98, 0.935, 0.93, 0.87, 0.865, 0.68].map((q) => [R * q, 0.0065 + (q - 0.68) * 0.0317] as const); // the band's edges are corners, so it stays crisp
  k.turn(part, "gloss", [[0, 0.001], [R * 0.55, 0], [R * 0.6, 0.002], [R * 0.97, 0.013], [R, 0.0145], ...slope, [R * 0.62, 0.005], [Math.min(under * 0.5, R * 0.6), 0.005], [0, 0.005]], ([x, y, z]) => {
    const r = Math.hypot(x, z), shade = 0.66 + 0.34 * smooth(under * 0.44, under * 0.6, r);
    const c = r > R * 0.867 && r < R * 0.933 && y > 0.0123 ? band : glaze;
    return dim(c, r > R * 0.99 ? 1 : shade * (0.86 + 0.14 * smooth(0.005, 0.016, y)));
  }, 56, 2);
}

/** A china cup of radius R and height H on y, its handle toward +x, filled with a drink. `foam` paints a sheet floating on it, seen from above. */
function china(k: Kit, R: number, H: number, y: number, round: number, glaze: Rgb, inside: Rgb, drink: Rgb, foam?: (x: number, z: number, r: number) => Rgb): void {
  // How wide the cup is at height h, from 0 to 1: round bowls stand on a narrow foot, mugs go straight up.
  const wide = (h: number): number => R * (1 - round * (1 - Math.sqrt(1 - (1 - h) ** 2.2)));
  const hs = [0.03, 0.08, 0.16, 0.27, 0.4, 0.55, 0.7, 0.85, 0.97];
  k.placed([0, y, 0], [0, 0, 0], () => {
    k.turn("extra", "gloss", [[0, 0.002], [wide(0.03) * 0.8, 0], [wide(0.03) * 0.86, 0.003], ...hs.map((h) => [wide(h), h * H] as const), [R * 0.985, H], [R * 0.95, H], [R * 0.93, H * 0.97],
      ...[...hs].reverse().slice(1).map((h) => [wide(h) * 0.93, Math.max(0.004, h * H)] as const), [0, 0.005]], (_p, _a, t) => t > 0.55 ? inside : glaze, 48, 1);
    const top = H * 0.9, r1 = wide(0.9) * 0.935;
    k.turn("liquid", "gloss", [[0, 0.006], [wide(0.1) * 0.9, 0.007], [wide(0.4) * 0.91, H * 0.4], [r1, top], [r1 * 0.9, top], [0, top]], drink, 40, 2);
    if (foam) k.grid("extra", "matte", 100, 34, (a, t) => [Math.cos(a) * r1 * (1 - t), top + 0.0007, Math.sin(a) * r1 * (1 - t)], ([x, , z]) => foam(x / r1, z / r1, Math.hypot(x, z) / r1));
    const lift = H * 0.3, mid = H * 0.56, from = wide(0.55) - 0.0005;
    k.sweep("extra", "gloss", (t) => { const a = (0.5 - t) * Math.PI * 1.06; return new Vector3(from + Math.cos(a) * lift * 0.95 + (t - 0.5) * (wide(0.3) - wide(0.8)), mid + Math.sin(a) * lift, 0); },
      (t, a) => 0.0042 + 0.0022 * Math.abs(2 * t - 1) ** 3 + 0.0012 * Math.abs(Math.sin(a)), glaze, 18, 10, Vector3.Forward());
  });
}

/** A teaspoon lying on a saucer. */
function spoon(k: Kit, at: Point, yaw: number): void {
  const steel = ([x, y, z]: Point, a: number): Rgb => dim([0.8, 0.82, 0.86], 0.55 + 0.45 * noise3(x * 60 + a, y * 300, z * 160, 3));
  k.placed(at, [yaw, 0, 0.05], () => {
    k.grid("saucer", "gloss", 20, 10, (a, t) => { // the bowl: down around the outside, back up the hollow
      const r = Math.sin(t * Math.PI) * 0.0125, y = t < 0.5 ? -0.005 * Math.cos(t * Math.PI) : 0.0036 * Math.cos(t * Math.PI);
      return [Math.cos(a) * r * 1.5, y, Math.sin(a) * r];
    }, ([x, , z], _a, t) => dim([0.86, 0.88, 0.92], t < 0.5 ? 0.6 : 0.42 + 0.58 * smooth(-0.009, 0.011, z + x * 0.35))); // the hollow catches light on its far side
    k.sweep("saucer", "gloss", (t) => new Vector3(0.017 + t * 0.066, 0.001 + 0.006 * Math.sin(t * 2.4), 0), (t, a) => (0.0013 + 0.0024 * t * t) * (1 - 0.55 * Math.abs(Math.sin(a))), steel, 10, 8, Vector3.Up());
  });
}

const CUP_H = 0.15;
const cupR = (y: number): number => 0.029 + 0.0135 * (y / CUP_H);

/** A clear takeaway cup, filled to `fill` with a drink painted on its side and top. */
function clearCup(k: Kit, fill: number, drink: Paint, lid: "none" | "flat" | "dome"): void {
  const shine = (base: number) => (_p: Point, a: number): Rgba =>
    [1, 1, 1, base + 0.42 * streak(a, -2.25, 0.16) + 0.25 * streak(a, -0.75, 0.16) + 0.3 * streak(a, 1.2, 0.2)];
  k.grid("liquid", drinkFinish(drink), typeof drink === "function" ? 60 : 32, typeof drink === "function" ? 30 : 10, (a, t) => {
    const y = 0.003 + (fill - 0.003) * Math.min(1, t / 0.8), r = t <= 0.8 ? cupR(y) - 0.0025 : (cupR(fill) - 0.0025) * (1 - t) / 0.2;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  }, drink);
  const side = [0, 0.3, 0.6, 0.78].map((h) => [cupR(h * CUP_H), h * CUP_H] as const);
  k.turn("extra", "clear", [[0, 0.001], ...side, [cupR(0.12) + 0.0012, 0.12], [cupR(0.123) + 0.0012, 0.123], [cupR(CUP_H), CUP_H]], shine(0.05));
  k.turn("extra", "clear", [[0.0425, CUP_H - 0.002], [0.0445, CUP_H - 0.001], [0.0445, CUP_H + 0.002], [0.0425, CUP_H + 0.002]], [0.95, 0.97, 1, 0.55]);
  if (lid === "none") return;
  k.turn("extra", "clear", [[0.0425, CUP_H - 0.005], [0.0462, CUP_H - 0.004], [0.0455, CUP_H + 0.004], [0.0425, CUP_H + 0.0055], [0.0405, CUP_H + 0.004]], [0.93, 0.96, 1, 0.42]);
  if (lid === "flat") k.turn("extra", "clear", [[0.0405, CUP_H + 0.004], [0.039, CUP_H + 0.002], [0.012, CUP_H + 0.002], [0.0105, CUP_H + 0.0035], [0.0085, CUP_H + 0.0035]], [0.93, 0.96, 1, 0.2]);
  else k.turn("extra", "clear", Array.from({ length: 9 }, (_, i) => [0.0415 * Math.cos((i / 8) * 1.27), CUP_H + 0.004 + 0.054 * Math.sin((i / 8) * 1.27)] as const), shine(0.06));
}
/** Water is painted see through; milk drinks are not. */
const drinkFinish = (drink: Paint): Finish => (typeof drink !== "function" && drink.length === 4 ? "clear" : "gloss");

/** A straw standing in the cup, leaning through the middle of the lid. Its end shows the hole. */
function straw(k: Kit, d: number, length: number, lean: number, paint: Paint): void {
  const r = d / 2;
  k.placed([-Math.sin(lean) * 0.145, 0.007, 0], [0, 0, -lean], () => k.turn("straw", "gloss", [[r, 0], [r, length], [r * 0.8, length], [r * 0.8, length - 0.03], [0, length - 0.03]],
    (p, a, t) => t > 0.51 ? [0.12, 0.08, 0.08] : typeof paint === "function" ? paint(p, a, t) : paint, 12, typeof paint === "function" ? 24 : 2));
}

/** A swirl of whipped cream under the dome of a cup, with crumbs `size` times a grain of cinnamon on its upper side. */
function whip(k: Kit, crumb: Rgb, size: number): void {
  const turns = 3.4, path = (t: number): Vector3 => { const a = t * turns * TAU + 2, r = 0.025 * (1 - t) ** 0.85; return new Vector3(Math.cos(a) * r, CUP_H - 0.007 + 0.047 * t, Math.sin(a) * r); };
  const girth = (t: number): number => 0.0125 * (1 - 0.72 * t);
  k.sweep("extra", "matte", path, (t, a) => girth(t) * (1 + 0.13 * Math.cos(5 * a + t * 50)) * smooth(0, 0.03, t) * smooth(1.02, 0.93, t),
    (_p, a, t) => dim(CREAM, 0.9 + 0.1 * Math.cos(5 * a + t * 50)), 90, 20);
  k.turn("extra", "matte", [[0.033, CUP_H - 0.012], [0.02, CUP_H + 0.012], [0.004, CUP_H + 0.03]], dim(CREAM, 0.85), 24);
  for (let i = 0; i < 45; i++) {
    const t = spread(i, 9) ** 1.2 * 0.95, a = spread(i, 11) * TAU, p = path(t), out = 0.25 + spread(i, 12) * 0.75, g = girth(t) * 1.06, d = (0.0011 + spread(i, 10) * 0.0014) * size;
    const l = Math.hypot(p.x, p.z) || 1;
    k.blob("extra", "matte", [p.x + (p.x / l) * g * Math.sin(out) + Math.cos(a) * 0.001, p.y + g * Math.cos(out), p.z + (p.z / l) * g * Math.sin(out)], [d, d * 0.7, d], crumb, { seg: 4 });
  }
}

/** A thick milkshake with bits mixed in, under whipped cream and crumbs of the same. */
function shake(k: Kit, light: Rgb, dark: Rgb, bits: Rgb, tube: Rgb): void {
  clearCup(k, 0.137, ([x, y, z]) => mix(mix(light, dark, fbm(x * 40, y * 24, z * 40, 101)), bits, smooth(0.7, 0.76, noise3(x * 170, y * 170, z * 170, 102))), "dome");
  whip(k, bits, 1.9);
  straw(k, 0.0115, 0.235, 0.13, tube);
}

/** Milk tea over tapioca pearls. `side` colors the drink where it shows through the cup. */
function boba(k: Kit, side: Paint, tube: Rgb): void {
  clearCup(k, 0.128, side, "flat");
  for (let i = 0; i < 74; i++) { // heaped against the wall, thinning out upward
    const layer = Math.floor(i / 17), y = 0.0085 + layer * 0.0086 + (spread(i, 2) - 0.5) * 0.003, a = ((i % 17) / 17 + layer * 0.03 + (spread(i, 1) - 0.5) * 0.016) * TAU;
    if (layer >= 3 && spread(i, 3) < 0.35) continue;
    const r = cupR(y) - 0.006, d = 0.0104 + spread(i, 4) * 0.0008;
    k.blob("pearl", "gloss", [Math.cos(a) * r, y, Math.sin(a) * r], [d, d, d], ([, py]) => mix([0.05, 0.02, 0.015], [0.2, 0.09, 0.05], 0.5 - py * 90), { seg: 5 });
  }
  straw(k, 0.0125, 0.21, 0.13, tube);
}

/** Ice cubes near the top of a cup, frosty in the middle. */
function ice(k: Kit, n: number, low: number, high: number, color: Rgba): void {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4, y = low + (high - low) * (i / Math.max(1, n - 1)), r = (cupR(y) - 0.013) * (0.75 + 0.25 * spread(i, 31)), s = 0.019 + spread(i, 32) * 0.004;
    k.blob("extra", "clear", [Math.cos(a) * r, y, Math.sin(a) * r], [s, s, s], (_p, b, t) => [color[0], color[1], color[2], color[3] * (0.65 + 0.35 * noise3(b * 2, t * 5, i, 8))],
      { square: 0.38, turn: [spread(i, 14) * 6, spread(i, 15) * 0.9, spread(i, 16) * 0.9], seg: 8 });
  }
}

/** Foam art seen from above, (x, z) from -1 to 1 with +z away from the drinker: a rosetta under a small heart. 1 is milk, 0 is coffee. */
function rosetta(x: number, z: number): number {
  const w = Math.abs(x + 0.02 * Math.sin(z * 9)), up = (z + 0.8) / 1.1; // 0 at the foot of the leaf, 1 under the heart
  const half = 1.12 * Math.sqrt(Math.max(0, up)) * Math.max(0, 1.12 - up) ** 0.62;
  const inside = smooth(0.03, -0.03, w - half) * smooth(0, 0.03, up);
  const vein = Math.sin((z - w * 1.05 + 0.5 * w * w) * 30); // strokes sweep up and out from the stem
  const leaf = inside * smooth(-0.35, 0.25, vein + (w / Math.max(0.05, half)) * 0.4) * smooth(0.012, 0.03, w);
  const hx = x / 0.29, hz = (z - 0.45) / 0.29, heart = (hx * hx + hz * hz - 1) ** 3 - hx * hx * hz ** 3;
  return Math.max(leaf, smooth(0.1, -0.1, heart), smooth(0.2, 0, w - half) * smooth(-0.05, 0.1, up) * smooth(1.1, 0.85, up) * 0.3); // over a paler halo
}

function bagel(k: Kit): void {
  const ring = 0.0315, thick = 0.0215, pale: Rgb = [0.93, 0.74, 0.45], gold: Rgb = [0.79, 0.45, 0.14], dark: Rgb = [0.5, 0.23, 0.07];
  /** Half a bagel: a lumpy ring cut flat at `cut` above its middle. */
  const half = (sign: 1 | -1): ((a: number, t: number) => Point) => (a, t) => {
    const s = t * TAU - Math.PI / 2, lump = 1 + 0.13 * (noise3(Math.cos(a) * 1.6 + 4, Math.sin(a) * 1.6, sign, 11) - 0.5) + 0.035 * (fbm(Math.cos(a) * 7, Math.sin(a) * 7, s * 2, 12) - 0.5);
    const r = ring + Math.cos(s) * thick * lump, y = Math.sin(s) * thick * 0.86 * lump;
    return [Math.cos(a) * r, sign > 0 ? Math.max(0, y) : Math.min(0, y), Math.sin(a) * r];
  };
  const crust = ([x, y, z]: Point): Rgb => {
    const r = Math.hypot(x, z), inner = smooth(0.021, 0.013, r), high = Math.abs(y) / thick;
    if (high < 0.012) return mix([0.97, 0.88, 0.66], [0.75, 0.48, 0.2], smooth(0.45, 0.85, fbm(x * 160, 0, z * 160, 13))); // toasted crumb
    const bake = smooth(0.05, 0.55, high) * 0.85 + (fbm(x * 70, y * 70, z * 70, 14) - 0.5) * 0.7 - inner * 0.6;
    return dim(bake < 0.6 ? mix(pale, gold, bake / 0.6) : mix(gold, dark, (bake - 0.6) * 1.1), 1 - inner * 0.25);
  };
  k.placed([0, 0.0235, 0], [0, 0, 0], () => k.grid("food", "matte", 56, 18, half(-1), crust));
  k.grid("food", "gloss", 60, 8, (a, t) => { // cream cheese, squeezed out in waves
    const s = t * TAU, bulge = Math.cos(s) < 0 ? 0.0165 : 0.0195 + 0.0045 * fbm(Math.cos(a) * 5, Math.sin(a) * 5, 0, 15), r = ring + Math.cos(s) * bulge;
    return [Math.cos(a) * r, 0.0272 + Math.sin(s) * 0.0052 - Math.max(0, Math.cos(s)) * 0.004 * noise3(Math.cos(a) * 6, Math.sin(a) * 6, 3, 16), Math.sin(a) * r];
  }, [0.99, 0.965, 0.9]);
  k.placed([0, 0.0315, 0], [0.7, 0.05, -0.04], () => {
    k.grid("food", "matte", 64, 24, half(1), crust);
    for (let i = 0; i < 110; i++) { // sesame
      const a = spread(i, 17) * TAU, t = 0.25 + (0.5 + (spread(i, 18) - 0.42) * 0.72) * 0.5, p = half(1)(a, t), s = t * TAU - Math.PI / 2, spin = spread(i, 19) * 6;
      k.placed(p, [-a, 0, s - Math.PI / 2], () => k.blob("food", "matte", [0, 0.0003, 0], [0.0021, 0.0013, 0.0036], mix([0.98, 0.9, 0.68], [0.86, 0.66, 0.36], spread(i, 20)), { turn: [spin, 0, 0], seg: 3 }));
    }
  });
}

function burritoHalf(k: Kit, seed: number): void { // cut end up the y axis; +z ends up on top
  const L = 0.092, R = 0.0285, slope = 0.55;
  const cut = (y: number, z: number): number => y - slope * z * smooth(L * 0.45, L, y);
  k.grid("food", "matte", 54, 24, (a, t) => {
    const out = Math.min(1, t / 0.8), back = Math.max(0, (t - 0.8) / 0.2), y0 = L * out ** 1.25 - back * 0.012;
    const fold = 1 + 0.12 * (noise3(Math.cos(a) * 2.2, Math.sin(a) * 2.2, seed, 21) - 0.5) * smooth(L * 0.5, 0, y0) + 0.05 * (fbm(Math.cos(a) * 3, y0 * 60, Math.sin(a) * 3, seed) - 0.5);
    const seam = ((a / TAU + 0.62 + y0 * 1.1) % 1) * 0.1; // the wrap ends in a step along its length
    const r = R * Math.min(1, (1 - (1 - Math.min(1, y0 / 0.026)) ** 2.6)) ** 0.5 * fold * (0.96 + seam) * (1 - back * 0.13), x = Math.cos(a) * r, z = Math.sin(a) * r * 0.94;
    return [x, cut(y0, z), z];
  }, ([x, y, z], a, t) => {
    const scorch = smooth(0.62, 0.8, fbm(x * 95 + seed * 7, y * 75, z * 95, 22)) * smooth(-0.6, 0.3, Math.sin(a)), flour = fbm(x * 260, y * 260, z * 260, 23);
    if (t > 0.8) return mix([0.95, 0.85, 0.65], [0.45, 0.25, 0.1], (t - 0.8) * 4);
    return mix(mix([0.93, 0.79, 0.53], [0.98, 0.89, 0.7], flour), [0.52, 0.27, 0.1], scorch * 0.85);
  });
  k.grid("food", "matte", 16, 2, (a, t) => { const r = R * 0.9 * (1 - t), z = Math.sin(a) * r; return [Math.cos(a) * r, cut(L - 0.007, z), z]; }, [0.36, 0.19, 0.08]);
  const RICE: Rgb = [0.96, 0.78, 0.47], fill: readonly (readonly [Rgb, Point, number])[] = [ // color, size, squareness
    [[0.76, 0.5, 0.27], [0.017, 0.011, 0.013], 0.6], [[0.66, 0.38, 0.17], [0.015, 0.01, 0.011], 0.6], [[0.14, 0.06, 0.05], [0.011, 0.008, 0.008], 1], [[0.72, 0.13, 0.07], [0.011, 0.007, 0.009], 0.5],
    [[0.4, 0.56, 0.18], [0.015, 0.006, 0.01], 0.8], [[0.95, 0.7, 0.25], [0.014, 0.005, 0.005], 0.6]];
  for (let i = 0; i < 50; i++) {
    const big = i < 24, r = Math.sqrt((i % 24 + 0.5) / 24) * 0.0212, a = i * 2.4 + seed, x = Math.cos(a) * r, z = Math.sin(a) * r;
    const [color, size, square] = big ? fill[Math.floor(spread(i, 24 + seed) * fill.length)]! : [RICE, [0.0085, 0.0034, 0.0034] as Point, 1];
    k.blob("food", big ? "gloss" : "matte", [x, cut(L - 0.004 + spread(i, 25) * 0.005 + (big ? 0 : 0.002), z), z], size, ([px, py, pz]) => dim(color, 0.72 + 0.45 * fbm(px * 300 + i, py * 300, pz * 300, 26)),
      { square, rough: big ? 0.35 : 0, turn: [spread(i, 27) * 6, spread(i, 28) * 0.8, spread(i, 29) * 0.8], seg: big ? 5 : 4 });
  }
}

function cookie(k: Kit): void {
  const R = 0.055, H = 0.0125;
  const top = (x: number, z: number): number => H * (1 - Math.min(1, Math.hypot(x, z) / R) ** 5) ** 0.5;
  const crack = (x: number, z: number): number => { // broken rings of noise make the crackle
    const bend = fbm(x * 120, 0, z * 120, 41) * 0.35;
    return smooth(0.84, 0.95, 1 - Math.abs(2 * noise3(x * 100 + bend * 1.6, 0, z * 100 + 9, 42) - 1)) * smooth(0.32, 0.5, noise3(x * 45, 3, z * 45, 43));
  };
  const edge = (a: number): number => R * (0.97 + 0.07 * noise3(Math.cos(a) * 2.4, Math.sin(a) * 2.4, 0, 44));
  k.grid("food", "matte", 100, 44, (a, t) => {
    const under = t < 0.08, q = under ? t / 0.08 * 0.93 : 0.93 + 0.07 * Math.sin(Math.min(1, (t - 0.08) / 0.1) * Math.PI / 2), r = edge(a) * (t > 0.18 ? (1 - t) / 0.82 : q);
    const x = Math.cos(a) * r, z = Math.sin(a) * r, s = r / edge(a) * R / Math.max(1e-6, r);
    const y = under ? 0 : top(x * s, z * s) + 0.0028 * (fbm(x * 90, 0, z * 90, 45) - 0.5) + 0.0013 * (fbm(x * 330, 0, z * 330, 46) - 0.5) - 0.0026 * crack(x, z);
    return [x, Math.max(0, t > 0.18 ? y : y * (t - 0.08) * 10), z];
  }, ([x, y, z]) => {
    const r = Math.hypot(x, z) / R, base = mix([0.87, 0.65, 0.37], [0.7, 0.42, 0.18], smooth(0.62, 1, r) * 0.9 + (fbm(x * 80, 1, z * 80, 47) - 0.5) * 0.55);
    return dim(mix(base, [0.36, 0.17, 0.06], crack(x, z) * 0.9), (0.88 + 0.24 * fbm(x * 380, y, z * 380, 48)) * (0.7 + 0.3 * smooth(0, 0.006, y)));
  });
  for (let i = 0; i < 21; i++) {
    const a = i * 2.4 + spread(i, 50) * 0.8, r = Math.sqrt((i + 0.4) / 21) * 0.049, x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.0065 + spread(i, 51) * 0.005;
    k.blob("food", "gloss", [x, top(x, z) - 0.0002, z], [s * 1.15, s * 0.75, s], ([, y]) => mix(CHOCOLATE, [0.3, 0.14, 0.075], y * 160), { square: 0.8, rough: 0.18, turn: [spread(i, 52) * 6, 0.25, 0.2], seg: 6 });
  }
}

const BUILDERS: ReadonlyArray<(k: Kit) => void> = [
  (k) => { // oat milk latte, a rosetta in the foam
    dish(k, "saucer", 0.158, 0.06, CHINA);
    china(k, 0.052, 0.06, 0.005, 0.62, CHINA, CHINA, [0.5, 0.27, 0.12], (x, z, r) => {
      const crema = mix([0.62, 0.34, 0.14], [0.42, 0.2, 0.08], smooth(0.72, 1, r) * 0.8 + (fbm(x * 9, 0, z * 9, 61) - 0.5) * 0.5);
      return mix(crema, CREAM, rosetta(x, z) + smooth(0.75, 0.95, fbm(x * 40, 1, z * 40, 62)) * 0.12);
    });
    spoon(k, [-0.024, 0.0195, -0.054], 0.12);
  },
  (k) => { // quad shot: a small dark mug, thick crema, two beans and a spoon
    const slate: Rgb = [0.2, 0.225, 0.27];
    dish(k, "saucer", 0.124, 0.05, slate);
    china(k, 0.033, 0.056, 0.005, 0.12, slate, slate, [0.16, 0.07, 0.03], (x, z, r) => {
      const swirl = fbm(x * 2.4 + z * 1.2, 0, z * 5 - x, 63), fleck = fbm(x * 16, 2, z * 16, 64);
      return mix(mix([0.78, 0.5, 0.22], [0.52, 0.27, 0.09], swirl * 0.75 + (fleck - 0.5) * 0.35), [0.93, 0.7, 0.4], smooth(0.84, 1, r) * 0.7);
    });
    spoon(k, [-0.022, 0.021, -0.0455], 0.14);
    for (const [x, z, yaw] of [[-0.047, -0.012, 0.6], [-0.045, 0.006, 2.1]] as const) // the crease runs along the bean
      k.blob("saucer", "gloss", [x, 0.0135, z], [0.0115, 0.0065, 0.0078], ([px, py, pz]) => py > 0 && Math.abs(pz + Math.sin(px * 500) * 0.0004) < 0.0007 ? [0.09, 0.04, 0.02] : [0.33, 0.17, 0.08], { turn: [yaw, 0, -0.2], seg: 14 });
  },
  (k) => { // decaf: a plain red mug of black coffee
    const red: Rgb = [0.72, 0.13, 0.1];
    dish(k, "saucer", 0.15, 0.076, red);
    china(k, 0.044, 0.08, 0.005, 0.2, red, CREAM, [0.085, 0.035, 0.018]);
  },
  (k) => { // pumpkin spice: iced, whipped cream and cinnamon under a dome
    clearCup(k, 0.137, ([x, y, z]) => {
      const milk = fbm(x * 45, y * 26, z * 45, 71), cube = smooth(0.6, 0.72, noise3(x * 75, y * 75, z * 75, 72)) * smooth(0.05, 0.08, y);
      return mix(mix(mix([0.62, 0.33, 0.12], [0.84, 0.56, 0.29], smooth(0, 0.11, y) + (milk - 0.5) * 0.7), [0.95, 0.79, 0.57], cube * 0.55), CREAM, smooth(0.128, 0.135, y + (milk - 0.5) * 0.012));
    }, "dome");
    whip(k, [0.55, 0.24, 0.07], 1); // cinnamon
    straw(k, 0.008, 0.235, 0.13, [0.9, 0.42, 0.1]);
  },
  (k) => { // iced water, but fancy: lemon, mint and a paper straw
    clearCup(k, 0.132, [0.62, 0.83, 0.95, 0.34], "none");
    ice(k, 14, 0.045, 0.139, [0.9, 0.97, 1, 0.62]);
    const lemon = (d: number): void => { // a wheel lying on y, painted with its segments
      const R = d / 2;
      k.turn("extra", "gloss", [[0, 0], [R * 0.95, 0], [R, 0.001], [R, 0.0045], [R * 0.95, 0.0055], [0, 0.0055]], ([x, , z], a) => {
        const r = Math.hypot(x, z) / R, wedge = Math.abs(((a / TAU) * 9) % 1 - 0.5) * 2; // 1 on the skin between two segments
        if (r > 0.93) return [0.96, 0.74, 0.08];
        if (r > 0.8 || wedge > 1 - 0.09 / Math.max(0.1, r) || r < 0.08) return [0.99, 0.95, 0.74];
        return mix([0.98, 0.84, 0.25], [0.99, 0.92, 0.5], fbm(x * 700, 0, z * 700, 81));
      }, 72, 3);
    };
    k.placed([-0.036, CUP_H + 0.006, -0.018], [0.45, -1.35, 0], () => lemon(0.05));
    k.placed([0.012, 0.062, -0.0275], [-0.35, -1.62, 0], () => lemon(0.036));
    for (const [yaw, pitch, s] of [[0.4, -0.9, 1], [1.7, -0.6, 0.9], [2.9, -0.8, 0.85], [-0.9, -0.5, 0.95], [0.9, -1.35, 0.7]] as const) // mint, leaves out from one stem
      k.placed([0.017, 0.139, 0.004], [yaw, pitch, 0], () => k.grid("extra", "matte", 12, 8, (a, t) => {
        const w = Math.sin(t * Math.PI) ** 0.8 * 0.0105 * (1 + 0.08 * Math.sin(t * 60)), x = Math.cos(a) * w;
        return [x * s, (Math.sin(a) * 0.0008 + Math.abs(x) * 0.35 - 0.006 * t * t) * s, t * 0.031 * s];
      }, ([x, , z]) => mix([0.16, 0.46, 0.14], [0.45, 0.74, 0.3], Math.abs(x) < 0.0009 ? 1 : 0.5 + 0.5 * Math.sin(z * 1300 - Math.abs(x) * 900) * 0.6)));
    straw(k, 0.0075, 0.215, 0.13, ([, y], a) => (((a / TAU) * 2 + y * 55) % 1 < 0.45 ? [0.13, 0.4, 0.62] : [0.97, 0.95, 0.9]));
  },
  (k) => boba(k, ([x, y, z], a) => { // brown sugar: syrup runs down the wall in tiger stripes
    const bend = noise3(Math.cos(a) * 2, y * 30, Math.sin(a) * 2, 91) * 0.6, run = fbm(Math.cos(a + bend) * 8, y * 9, Math.sin(a + bend) * 8, 92), wall = smooth(0.02, 0.026, Math.hypot(x, z)) * smooth(0.1275, 0.112, y);
    const syrup = smooth(0.4, 0.56, run + (0.07 - y) * 1.6) * wall;
    return mix(mix([0.9, 0.73, 0.52], [0.97, 0.88, 0.73], smooth(0.05, 0.128, y)), [0.36, 0.15, 0.045], syrup * 0.92);
  }, [0.96, 0.75, 0.32]),
  (k) => boba(k, ([x, y, z]) => { // taro: purple, cloudy, with flecks of root and a pale froth on top
    const cloud = fbm(x * 40, y * 28, z * 40, 93), fleck = smooth(0.8, 0.88, noise3(x * 330, y * 330, z * 330, 94));
    return mix(mix(mix([0.58, 0.42, 0.74], [0.77, 0.64, 0.88], cloud), [0.4, 0.24, 0.52], fleck * 0.7), [0.93, 0.87, 0.97], smooth(0.112, 0.121, y + (cloud - 0.5) * 0.02) * 0.85);
  }, [0.5, 0.3, 0.72]),
  (k) => { dish(k, "plate", 0.17, 0.1, [0.42, 0.53, 0.63], [0.78, 0.83, 0.86]); k.placed([0, 0.0005, 0], [0, 0, 0], () => bagel(k)); },
  (k) => { // burrito, cut in half with both cut ends toward the front
    dish(k, "plate", 0.205, 0.12, [0.17, 0.36, 0.38], [0.85, 0.7, 0.4]);
    k.placed([-0.05, 0.033, 0.045], [-0.2, -Math.PI / 2, 0], () => burritoHalf(k, 1));
    k.placed([0.06, 0.033, 0.05], [0.33, -Math.PI / 2, 0], () => burritoHalf(k, 2));
  },
  (k) => { dish(k, "plate", 0.16, 0.115, CHINA, [0.8, 0.62, 0.28]); k.placed([0, 0.0055, 0], [0, 0, 0], () => cookie(k)); },
  (k) => shake(k, [0.6, 0.38, 0.24], [0.38, 0.2, 0.11], CHOCOLATE, [0.82, 0.1, 0.1]), // chocolate
  (k) => shake(k, [0.98, 0.74, 0.77], [0.93, 0.5, 0.56], [0.8, 0.12, 0.18], [0.97, 0.95, 0.9]), // strawberry
  (k) => shake(k, [0.98, 0.93, 0.82], [0.9, 0.78, 0.58], [0.42, 0.22, 0.1], [0.82, 0.1, 0.1]), // cookie dough
  (k) => shake(k, [1, 0.93, 0.66], [0.97, 0.83, 0.42], [0.76, 0.5, 0.22], [0.97, 0.95, 0.9]), // banana pudding, with wafer crumbs
];

/** Menu item `index` as a node with one mesh per part and finish under it. Dispose with `dispose(false, true)` to free the materials too. */
export function buildFood(scene: Scene, index: number): TransformNode {
  const root = new TransformNode(`food${index}`, scene), kit = new Kit(), materials = new Map<Finish, StandardMaterial>();
  BUILDERS[index]?.(kit);
  for (const { part, finish, positions, colors, indices } of kit.batches.values()) {
    let m = materials.get(finish);
    if (!m) {
      materials.set(finish, m = new StandardMaterial(`food ${finish}`, scene));
      m.emissiveColor = new Color3(0.16, 0.16, 0.16); // times the vertex color: readable in the dim aisle
      m.specularColor = finish === "matte" ? new Color3(0.06, 0.06, 0.06) : finish === "gloss" ? new Color3(0.4, 0.4, 0.4) : new Color3(0.8, 0.8, 0.8);
      m.specularPower = finish === "matte" ? 12 : finish === "gloss" ? 70 : 110;
      if (finish === "clear") { // walls seen edge on are whiter, which draws the outline of the cup
        m.useSpecularOverAlpha = true;
        m.opacityFresnelParameters = new FresnelParameters({ leftColor: new Color3(0.5, 0.5, 0.5), rightColor: Color3.Black(), bias: 0, power: 1.4 });
      }
    }
    const mesh = new Mesh(part, scene), normals: number[] = [], data = new VertexData();
    // Each mesh hangs from the middle of its own base, so scaling it down shrinks it onto the plate or the bottom of the cup.
    let low = Infinity;
    for (let i = 1; i < positions.length; i += 3) low = Math.min(low, positions[i]!);
    for (let i = 1; i < positions.length; i += 3) positions[i]! -= low;
    VertexData.ComputeNormals(positions, indices, normals);
    Object.assign(data, { positions, indices, normals, colors });
    data.applyToMesh(mesh);
    mesh.hasVertexAlpha = finish === "clear";
    mesh.parent = root;
    mesh.position.y = low;
    mesh.material = m;
    mesh.isPickable = false;
  }
  return root;
}
