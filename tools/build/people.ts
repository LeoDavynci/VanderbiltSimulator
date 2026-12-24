// Builds the Hyper style's people: MakeHuman's CC0 body, clothes and hair, posed on the game's skeleton (bodyRig.ts), with the changes for
// every build, heritage and face shape, into public/assets/people. Raw files go in data/raw/makehuman (see README there once unpacked).
// Run: ./node_modules/.bin/tsx tools/build/people.ts [mesh|textures]
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { MeshoptSimplifier } from "meshoptimizer";
import { BODY_JOINTS, jointIndex, KIND, packPeople, SLOTS, UNIT, UV_UNIT, type Arrays, type BodySet, type PeopleData, type Piece, type Slot } from "../../src/player/realBodyData";
import { CONFIG } from "../../src/core/config";
import { gameWeights, packWeights, poseBones, poseVertices, SHAPES, vertexWeights, type Weights } from "./bodyRig";
import { addTarget, applyFit, gunzipText, parseFit, parseObj, type Obj, type Rig } from "./makehuman";
import { Caster, covered, neighbors, normals, openEdges, plugs, pushOutside, type Surf } from "./meshTools";
import { peopleTextures } from "./peopleTextures";
import { wearables } from "./wear";

const RAW = "data/raw/makehuman", OUT = "public/assets/people", LAYERS = CONFIG.hyper.people.layers as readonly string[];
const layerOf = (n: string): number => { const i = LAYERS.indexOf(n); if (i < 0) throw new Error(`no layer ${n}`); return i; };
type Gender = "male" | "female";
export const GENDERS: readonly Gender[] = ["male", "female"];

// ---- raw files
const base = parseObj(readFileSync(`${RAW}/base.obj`, "utf8")), COUNT = base.pos.length / 3;
const rigFile = JSON.parse(readFileSync(`${RAW}/rigs/rig.default.json`, "utf8")) as { bones?: Rig } & Rig, rig = rigFile.bones ?? rigFile;
const weightFile = (JSON.parse(readFileSync(`${RAW}/rigs/weights.default.json`, "utf8")) as { weights: Record<string, [number, number][]> }).weights;
const cubes: Record<string, number[]> = {};
for (const f of base.faces) if (f.group.startsWith("joint-")) (cubes[f.group] ??= []).push(...f.v);
for (const k of Object.keys(cubes)) cubes[k] = [...new Set(cubes[k])];
const targetText = new Map<string, string>();
const target = (pos: Float64Array, name: string, w: number): void => { let t = targetText.get(name); if (!t) targetText.set(name, (t = gunzipText(`${RAW}/targets/${name}.gz`))); addTarget(pos, t, w); };

// ---- body shapes
const BUILD: Record<string, string> = { slim: "averagemuscle-minweight", average: "averagemuscle-averageweight", athletic: "maxmuscle-averageweight", heavy: "averagemuscle-maxweight" };
const BUILDS = ["slim", "athletic", "heavy"] as const;
/** Race mix and feature changes per entry of HERITAGES, in its order. */
const HERITAGE: { mix: [number, number, number]; extra: [string, number][] }[] = [
  { mix: [1, 0, 0], extra: [["nose-scale-depth-incr", 0.25]] },
  { mix: [0, 0, 1], extra: [["mouth-upperlip-volume-incr", 0.25], ["mouth-lowerlip-volume-incr", 0.2]] },
  { mix: [0, 1, 0], extra: [] },
  { mix: [0.6, 0.1, 0.3], extra: [["nose-scale-depth-incr", 0.2]] },
  { mix: [0.5, 0.28, 0.22], extra: [["nose-scale-horiz-incr", 0.2]] },
  { mix: [0.85, 0, 0.15], extra: [["nose-scale-depth-incr", 0.45]] },
];
const FACE_SHAPES: [string, number][][] = [[["head-round", 0.65], ["head-fat-incr", 0.3], ["chin-width-decr", 0.2]], [["head-square", 0.55], ["chin-bones-incr", 0.6], ["chin-width-incr", 0.35]]];
const THIRD: [number, number, number] = [1 / 3, 1 / 3, 1 / 3];

function shape(g: Gender, build: string, mix = THIRD, extra: readonly [string, number][] = []): Float64Array {
  const p = base.pos.slice(), b = BUILD[build]!;
  (["caucasian", "asian", "african"] as const).forEach((r, i) => { if (mix[i]) target(p, `${r}-${g}-young`, mix[i]!); });
  const k = build === "heavy" ? 0.62 : build === "athletic" ? 0.8 : 1; // the full targets are a sumo wrestler and a body builder
  target(p, `universal-${g}-young-${b}`, k);
  target(p, `${g}-young-${b}-idealproportions`, k);
  if (k < 1) { target(p, `universal-${g}-young-${BUILD["average"]}`, 1 - k); target(p, `${g}-young-${BUILD["average"]}-idealproportions`, 1 - k); }
  for (const [n, w] of extra) target(p, n, w);
  return p;
}

// ---- one gender
const bodyWeights = vertexWeights(weightFile, COUNT);
const find = (dir: string, end: string): string => { const f = readdirSync(dir).find((n) => n.endsWith(end)); if (!f) throw new Error(`no ${end} in ${dir}`); return `${dir}/${f}`; };
const X = `${RAW}/x`, SYS = `${X}/makehuman_system_assets`;

/** A mesh still in work: points in game space per build (average first), plus corners with their own uv. */
export interface Work { at: Float64Array[]; joints: Uint8Array; weights: Uint8Array; corner: { p: number; u: number; v: number; slot: Slot }[]; tri: number[]; kind: number; layer: number }
export const surf = (w: Work, b = 0): Surf => ({ pos: w.at[b]!, tri: w.tri.map((c) => w.corner[c]!.p) });

function corners(obj: Obj, use: (f: Obj["faces"][number]) => boolean, slot: (u: number, v: number, f: Obj["faces"][number]) => Slot, remap: (p: number) => number = (p) => p): Pick<Work, "corner" | "tri"> {
  const corner: Work["corner"] = [], tri: number[] = [], seen = new Map<string, number>();
  for (const f of obj.faces) {
    if (!use(f)) continue;
    const cu = f.t.reduce((s, t) => s + (t < 0 ? 0 : obj.uv[t * 2]!), 0) / f.t.length, cv = f.t.reduce((s, t) => s + (t < 0 ? 0 : 1 - obj.uv[t * 2 + 1]!), 0) / f.t.length, sl = slot(cu, cv, f);
    const ids = f.v.map((v, k) => {
      const t = f.t[k]!, u = t < 0 ? 0 : obj.uv[t * 2]!, w = t < 0 ? 0 : 1 - obj.uv[t * 2 + 1]!, key = `${v}_${t}_${sl}`;
      let c = seen.get(key);
      if (c === undefined) { seen.set(key, (c = corner.length)); corner.push({ p: remap(v), u, v: w, slot: sl }); }
      return c;
    });
    for (let k = 1; k < ids.length - 1; k++) tri.push(ids[0]!, ids[k]!, ids[k + 1]!);
  }
  return { corner, tri };
}
/** Drops points no corner uses. */
export function compact(w: Work): Work {
  const map = new Map<number, number>();
  for (const c of w.corner) if (!map.has(c.p)) map.set(c.p, map.size);
  const old = [...map.keys()], pick = <T extends Float64Array | Uint8Array>(a: T, n: number): T => { const o = new (a.constructor as new (n: number) => T)(old.length * n); old.forEach((p, i) => { for (let k = 0; k < n; k++) o[i * n + k] = a[p * n + k]!; }); return o; };
  return { ...w, at: w.at.map((a) => pick(a, 3)), joints: pick(w.joints, 4), weights: pick(w.weights, 4), corner: w.corner.map((c) => ({ ...c, p: map.get(c.p)! })) };
}
/** Keeps the triangles `use` likes and drops the corners left over. */
export function only(w: Work, use: (a: number, b: number, c: number) => boolean): Work {
  const tri: number[] = [];
  for (let t = 0; t < w.tri.length; t += 3) if (use(w.tri[t]!, w.tri[t + 1]!, w.tri[t + 2]!)) tri.push(w.tri[t]!, w.tri[t + 1]!, w.tri[t + 2]!);
  const map = new Map<number, number>();
  for (const c of tri) if (!map.has(c)) map.set(c, map.size);
  return compact({ ...w, corner: [...map.keys()].map((c) => w.corner[c]!), tri: tri.map((c) => map.get(c)!) });
}
/** Turns the open edges in: a strip on the inside, so cloth has a thickness at sleeves, collar and hem. */
export function hem(w: Work, thick: number, deep: number): Work {
  const s = surf(w), edges = openEdges(s.tri), near = neighbors(s), rim = new Set(edges.flat()), inside = new Map<number, number>(), n0 = w.at[0]!.length / 3;
  const list = [...rim];
  list.forEach((p, i) => inside.set(p, n0 + i));
  const at = w.at.map((pos) => {
    const n = normals({ pos, tri: s.tri }), out = new Float64Array(pos.length + list.length * 3);
    out.set(pos);
    list.forEach((p, i) => {
      const d = [0, 0, 0], inner = near[p]!.filter((q) => !rim.has(q));
      for (const q of inner) for (let k = 0; k < 3; k++) d[k]! += pos[q * 3 + k]! - pos[p * 3 + k]!;
      const l = Math.hypot(...d) || 1;
      for (let k = 0; k < 3; k++) out[(n0 + i) * 3 + k] = pos[p * 3 + k]! - n[p * 3 + k]! * thick + (d[k]! / l) * deep;
    });
    return out;
  });
  const grow = (a: Uint8Array): Uint8Array => { const o = new Uint8Array(a.length + list.length * 4); o.set(a); list.forEach((p, i) => o.set(a.subarray(p * 4, p * 4 + 4), a.length + i * 4)); return o; };
  const corner = w.corner.slice(), tri = w.tri.slice(), first = new Map<number, number>();
  w.corner.forEach((c, i) => { if (!first.has(c.p)) first.set(c.p, i); });
  const inner = (p: number): number => { const c = w.corner[first.get(p)!]!; corner.push({ ...c, p: inside.get(p)! }); return corner.length - 1; };
  const ic = new Map<number, number>(), I = (p: number): number => { let i = ic.get(p); if (i === undefined) ic.set(p, (i = inner(p))); return i; };
  for (const [a, b] of edges) { const A = first.get(a)!, B = first.get(b)!; tri.push(A, I(a), B, B, I(a), I(b)); }
  return { ...w, at, joints: grow(w.joints), weights: grow(w.weights), corner, tri };
}

const bytes = (bits: Uint8Array): Uint8Array => { const o = new Uint8Array(Math.ceil(bits.length / 8)); bits.forEach((b, i) => { if (b) o[i >> 3]! |= 1 << (i & 7); }); return o; };
const q16 = (a: ArrayLike<number>): Int16Array => Int16Array.from(a, (v) => Math.max(-32767, Math.min(32767, Math.round(v * UNIT))));
const diff = (a: Float64Array, b: Float64Array): Float64Array => a.map((v, i) => v - b[i]!);
const REACH = [2600, 700]; // most triangles the two crowd levels keep per piece, before the piece's own share

function pack(w: Work, lods: readonly number[] = [0.35, 0.1], extra: Arrays = {}): Piece {
  const base = w.at[0]!, a: Arrays = { pos: q16(base), src: Uint16Array.from(w.corner, (c) => c.p), uv: Int16Array.from(w.corner.flatMap((c) => [Math.round(c.u * UV_UNIT / 4), Math.round(c.v * UV_UNIT / 4)])), index: Uint16Array.from(w.tri), slot: Uint8Array.from(w.corner, (c) => SLOTS.indexOf(c.slot)) };
  if (w.at.length > 1) for (const [i, b] of BUILDS.entries()) a[b] = q16(diff(w.at[i + 1]!, base));
  if (w.joints.length) { a["joints"] = w.joints; a["weights"] = w.weights; }
  const pos = new Float32Array(w.corner.length * 3);
  w.corner.forEach((c, i) => { for (let k = 0; k < 3; k++) pos[i * 3 + k] = base[c.p * 3 + k]!; });
  lods.forEach((share, i) => { a[`lod${i + 1}`] = simplify(w, pos, Math.min(REACH[i]! * 3, w.tri.length * share)); });
  return { points: base.length / 3, verts: w.corner.length, layer: w.layer, kind: w.kind, a: { ...a, ...extra } };
}
/** Fewer triangles on the same points. Works on the welded surface and gives each point one of its corners back: uv seams smear a little, which does not show at crowd distance. */
function simplify(w: Work, _pos: Float32Array, want: number): Uint16Array {
  const s = surf(w), pos = Float32Array.from(s.pos), tri = Uint32Array.from(s.tri), goal = Math.max(12, Math.floor(want / 3) * 3);
  let [index] = MeshoptSimplifier.simplify(tri, pos, 3, goal, 0.2, w.kind === KIND.hair ? [] : ["Prune"]);
  if (!index.length) [index] = MeshoptSimplifier.simplify(tri, pos, 3, goal, 0.2);
  const first = new Map<number, number>();
  w.corner.forEach((c, i) => { if (!first.has(c.p)) first.set(c.p, i); });
  return Uint16Array.from(index, (p) => first.get(p)!);
}

/** The body point each point of a head piece moves with. */
function nearest(points: Float64Array, body: Float64Array, use: readonly number[]): Uint16Array {
  const out = new Uint16Array(points.length / 3);
  for (let i = 0; i < out.length; i++) {
    let best = Infinity;
    for (const v of use) { const d = (points[i * 3]! - body[v * 3]!) ** 2 + (points[i * 3 + 1]! - body[v * 3 + 1]!) ** 2 + (points[i * 3 + 2]! - body[v * 3 + 2]!) ** 2; if (d < best) { best = d; out[i] = v; } }
  }
  return out;
}

const smooth = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const gauss = (d: number, r: number): number => Math.exp(-((d / r) ** 2));

function build(g: Gender): BodySet {
  const S = SHAPES[g], raws = ["average", ...BUILDS].map((b) => shape(g, b)), poses = raws.map((p) => poseBones(rig, p, cubes, S));
  const bodies = raws.map((p, i) => poseVertices(p, bodyWeights, poses[i]!)), avg = bodies[0]!;
  const J = poses[0]!.joints, joints: BodySet["joints"] = {};
  for (const [k, v] of Object.entries(J)) joints[k] = [-v[0], v[1], v[2]].map((x) => +x.toFixed(5)) as [number, number, number];
  const gw = gameWeights(bodyWeights);

  // Bare feet and shoes stand on the ground.
  const ANKLE = 0.075;
  const settle = (pos: Float64Array, use: Iterable<number>): void => {
    const list = [...use];
    let lo = Infinity;
    for (const i of list) lo = Math.min(lo, pos[i * 3 + 1]!);
    const k = ANKLE / (ANKLE - lo);
    for (const i of list) { const y = pos[i * 3 + 1]!; if (y < ANKLE) pos[i * 3 + 1] = ANKLE - (ANKLE - y) * k; }
  };
  const isBody = new Uint8Array(COUNT);
  for (const f of base.faces) if (f.group === "body") for (const v of f.v) isBody[v] = 1;
  const bodyPoints = [...isBody.keys()].filter((i) => isBody[i]);
  for (const b of bodies) settle(b, bodyPoints);

  const every = (use: (f: Obj["faces"][number]) => boolean, slot: Slot, kind: number, layer: number): Work => ({ at: bodies.map((b) => b.slice()), joints: gw.joints.slice(), weights: gw.weights.slice(), ...corners(base, use, () => slot), kind, layer });
  const cloth = (dir: string, kind: number, layer: number, slot: (u: number, v: number) => Slot = () => "main", file = ".obj"): Work => {
    const obj = parseObj(readFileSync(find(dir, file), "utf8")), fit = parseFit(readFileSync(find(dir, ".mhclo"), "utf8"));
    const w: Weights = Array.from({ length: fit.v.length / 3 }, (_, i) => {
      const m = new Map<string, number>();
      for (let k = 0; k < 3; k++) { const s = Math.max(0, fit.w[i * 3 + k]!); if (s) for (const [b, x] of bodyWeights[fit.v[i * 3 + k]!]!) m.set(b, (m.get(b) ?? 0) + x * s); }
      const t = [...m.values()].reduce((a, b) => a + b, 0) || 1;
      return [...m].map(([b, x]): [string, number] => [b, x / t]);
    });
    const at = raws.map((r, i) => poseVertices(applyFit(fit, r), w, poses[i]!)), jw = gameWeights(w);
    return compact({ at, joints: jw.joints, weights: jw.weights, ...corners(obj, () => true, slot), kind, layer });
  };

  // ---- clothes
  const male = g === "male", clothes = `${SYS}/clothes`;
  const suit = (dir: string, layer: string): { top: Work; legs: Work } => {
    const all = cloth(`${clothes}/${dir}`, KIND.jersey, layerOf(layer));
    // Shirt and jeans share one mesh but not their points. Split it by which piece hangs together, the jeans being the one that reaches the ankles.
    const s = surf(all), near = neighbors(s), id = new Int32Array(s.pos.length / 3).fill(-1), low: number[] = [];
    for (let i = 0; i < id.length; i++) if (id[i]! < 0) {
      const n = low.length, stack = [i];
      low.push(Infinity); id[i] = n;
      while (stack.length) { const p = stack.pop()!; low[n] = Math.min(low[n]!, s.pos[p * 3 + 1]!); for (const q of near[p]!) if (id[q]! < 0) { id[q] = n; stack.push(q); } }
    }
    const legs = low.map((y) => y < 0.7);
    return { top: only(all, (c) => !legs[id[all.corner[c]!.p]!]), legs: { ...only(all, (c) => legs[id[all.corner[c]!.p]!]!), kind: KIND.denim } };
  };
  const a = suit(male ? "male_casualsuit06" : "female_casualsuit01", male ? "teeM" : "teeF"), b = suit("male_casualsuit02", "longM");
  const tops: Record<string, Work> = {
    tee: a.top, polo: cloth(`${X}/shirts01/clothes/namuhekam_male_polo_shirt`, KIND.jersey, layerOf("polo")), longsleeve: b.top,
    hoodie: { ...cloth(`${X}/shirts01/clothes/toigo_fisherman_sweater`, KIND.fleece, layerOf("plain")) },
  };
  const near0 = (w: Work): number[][] => neighbors(surf(w));
  // Cloth hangs: below the chest it does not follow every hollow of the body.
  const loosen = (w: Work, amount: number, rounds: number, from: number, to: number): void => {
    const near = near0(w);
    for (const pos of w.at) {
      for (let r = 0; r < rounds; r++) { const old = pos.slice(); near.forEach((l, i) => { if (!l.length) return; for (const k of [0, 2]) { let s = 0; for (const j of l) s += old[j * 3 + k]!; pos[i * 3 + k]! += (s / l.length - old[i * 3 + k]!) * 0.5; } }); }
      const n = normals({ pos, tri: surf(w).tri });
      for (let i = 0; i < pos.length; i += 3) { const y = pos[i + 1]!, k = amount * smooth(from, to, y); pos[i]! += n[i]! * k; pos[i + 2]! += n[i + 2]! * k; }
    }
  };
  { // the sweater it is made from has a small lace hole at the chest
    const h = tops["hoodie"]!, at = new Map(h.corner.map((c, i) => [c.p, i]));
    h.tri.push(...plugs(surf(h).tri, 14).map((p) => at.get(p)!));
  }
  { // The polo's band is cut in uneven steps: two straight lines instead.
    const w = tops["polo"]!, low = Math.min(...w.at[0]!.filter((_, i) => i % 3 === 1 && Math.abs(w.at[0]![i - 1]!) < 0.19)) + 0.003;
    for (const at of w.at) for (let i = 1; i < at.length; i += 3) { const y = at[i]!; if (y < low + 0.022) at[i] = low; else if (y < low + 0.047) at[i] = low + 0.028; }
  }
  loosen(tops["hoodie"]!, 0.007, 2, 0.6, 0.8);
  if (!male) for (const t of ["polo", "longsleeve"]) loosen(tops[t]!, 0.002, 1, 0.6, 0.8);

  const pants = a.legs, legX = (x: number): number => Math.sign(x) * S.legX;
  // Shorts are the trousers cut above the knee, a bit wider at the hem.
  const CUT = 0.5;
  const shorts = ((): Work => {
    const p = pants.at[0]!, w = only(pants, (x, y, z) => [x, y, z].every((c) => p[pants.corner[c]!.p * 3 + 1]! > CUT - 0.012));
    const rim = new Set(openEdges(surf(w).tri).flat());
    for (const at of w.at) for (let i = 0; i < at.length / 3; i++) {
      const y = at[i * 3 + 1]!;
      if (rim.has(i) && y < 0.7) at[i * 3 + 1] = CUT;
      const k = 1 + 0.17 * smooth(0.8, CUT, at[i * 3 + 1]!), x0 = legX(at[i * 3]!);
      at[i * 3] = x0 + (at[i * 3]! - x0) * k; at[i * 3 + 2]! *= k;
    }
    return { ...w, kind: KIND.canvas };
  })();
  const skirt = cloth(`${X}/skirts01/clothes/toigo_skirt_with_lace_ruffle`, KIND.canvas, layerOf("plain"));
  for (const at of skirt.at) for (let i = 0; i < at.length; i += 3) { at[i + 1] = Math.max(0.46, at[i + 1]!); const k = 1 - 0.13 * smooth(0.95, 0.75, at[i + 1]!); at[i]! *= k; at[i + 2]! *= k; }
  // The skirt swings between the legs instead of clinging to each one.
  for (let i = 0; i < skirt.at[0]!.length / 3; i++) {
    const x = skirt.at[0]![i * 3]!, y = skirt.at[0]![i * 3 + 1]!, w = smooth(1.0, 0.8, y), right = smooth(-0.1, 0.1, x);
    packWeights([[jointIndex("body"), 1 - w], [jointIndex("legL"), w * (1 - right)], [jointIndex("legR"), w * right]], i, skirt.joints, skirt.weights);
  }
  const TUCK = Math.max(...skirt.at[0]!.filter((_, i) => i % 3 === 1)) - 0.015;
  const bottoms: Record<string, Work> = { pants, shorts, skirt };

  const shoeSlot = (u: number, v: number): Slot => (u > 0.75 && v > 0.84 ? "sock" : v < 0.26 ? "rubber" : "main");
  const sneakers = cloth(`${clothes}/shoes06`, KIND.leather, layerOf("sneaker"), shoeSlot);
  const boots = cloth(`${X}/shoes01/clothes/toigo_ankle_boots_male`, KIND.leather, layerOf("boot"), (_u, v) => (v < 0.42 ? "rubber" : "main"));
  for (const w of [sneakers, boots]) for (const at of w.at) settle(at, Array.from({ length: at.length / 3 }, (_, i) => i));
  const highTops: Work = { ...sneakers, at: sneakers.at.map((p) => p.slice()), corner: sneakers.corner.map((c) => ({ ...c })) };
  const TOP = 0.155;
  for (const c of highTops.corner) if (c.slot === "sock" && highTops.at[0]![c.p * 3 + 1]! < TOP) c.slot = "main";
  for (const at of highTops.at) { const n = normals({ pos: at, tri: surf(highTops).tri }); for (let i = 0; i < at.length; i += 3) { const y = at[i + 1]!; if (y > 0.07 && y < TOP) for (const k of [0, 2]) at[i + k]! += n[i + k]! * 0.005; } }
  // The rubber wall of a sneaker's sole.
  for (const w of [sneakers, highTops]) for (const c of w.corner) if (c.slot === "main" && w.at[0]![c.p * 3 + 1]! < 0.021) c.slot = "white";
  const shoes: Record<string, Work> = { sneakers, highTops, boots };

  const partOf = (w: { joints: Uint8Array }, p: number): string => BODY_JOINTS[w.joints[p * 4]!]!, SLEEVE = /^(arm|elbow|twist|wrist)/;
  const noArms = (w: Work): Work => only(w, (...c) => c.every((k) => !SLEEVE.test(partOf(w, w.corner[k]!.p))));
  const hipTri = base.faces.filter((f) => f.group === "body" && f.v.every((v) => /^(body|torso|leg)/.test(partOf(gw, v)))).flatMap((f) => (f.v.length > 3 ? [f.v[0]!, f.v[1]!, f.v[2]!, f.v[0]!, f.v[2]!, f.v[3]!] : f.v)), hips = (pos: Float64Array): Surf => ({ pos, tri: hipTri });
  // ---- layering: shirts outside trousers, trousers outside shoes
  for (let i = 0; i < bodies.length; i++) {
    const shoeRays = Object.values(shoes).map((w) => new Caster(surf(w, i)));
    for (const r of shoeRays) pushOutside(surf(pants, i), r, 0.006, (y) => y < 0.3, legX);
    // Shirts are tucked into the skirt, so only trousers and shorts push them out. Sleeves next to the hip stay as they are.
    const legRays = [pants, shorts].map((w) => new Caster(surf(w, i)));
    for (const t of Object.values(tops)) for (const r of legRays) pushOutside(surf(t, i), r, 0.006, (y, p) => y < 1.06 && !SLEEVE.test(partOf(t, p)), () => 0);
    pushOutside(surf(skirt, i), new Caster(hips(bodies[i]!)), 0.012, (y) => y < 1, () => 0);
    for (const t of Object.values(tops)) pushOutside(surf(skirt, i), new Caster(surf(noArms(t), i)), 0.003, (y) => y > 0.95, () => 0);
  }
  // What each layer hides of the ones below.
  const hide: Record<string, Arrays> = {}, bodyWork = every((f) => f.group === "body", "skin", KIND.skin, male ? 0 : 1), bs = surf(bodyWork), bn = normals(bs);
  const triMask = (w: { tri: number[]; corner: Work["corner"] }, hit: Uint8Array): Uint8Array => {
    // Leave one ring under the edge of the cloth.
    const near = neighbors({ pos: new Float64Array(hit.length * 3), tri: w.tri.map((c) => w.corner[c]!.p) }), deep = hit.map((h, i) => (h && near[i]!.every((j) => hit[j]) ? 1 : 0));
    const out = new Uint8Array(w.tri.length / 3);
    for (let t = 0; t < out.length; t++) out[t] = [0, 1, 2].every((k) => deep[w.corner[w.tri[t * 3 + k]!]!.p]) ? 1 : 0;
    return out;
  };
  const never = new Uint8Array(bodyWork.tri.length / 3).fill(1), masks: Record<string, Uint8Array> = {};
  // Rays also hit cloth on another limb, so each garment only covers the parts it is worn on.
  const TRUNK = /^(body|torso|chest|neck|clavicle|arm|leg)/, LEG = /^(body|torso|leg|knee|foot)/, FOOT = /^(foot|toe|knee)/;
  const on: Record<string, RegExp[]> = { tee: [TRUNK], polo: [TRUNK], longsleeve: [TRUNK, /^(elbow|twist)/], hoodie: [TRUNK, /^(elbow|twist)/], pants: [LEG], shorts: [LEG], skirt: [LEG], sneakers: [FOOT], highTops: [FOOT], boots: [FOOT] };
  const part = Array.from({ length: COUNT }, (_, i) => partOf(gw, i));
  for (const [name, w] of [...Object.entries(tops), ...Object.entries(bottoms), ...Object.entries(shoes)]) {
    const ray = new Caster(surf(w)), hit = covered(bs, bn, ray, name === "skirt" ? 0.012 : 0.09, 0.035);
    for (let i = 0; i < hit.length; i++) if (avg[i * 3 + 1]! > 1.47 || !on[name]!.some((r) => r.test(part[i]!))) hit[i] = 0; else if (/^(foot|toe)/.test(part[i]!) && avg[i * 3 + 1]! < 0.09) hit[i] = 1;
    masks[name] = triMask(bodyWork, hit);
  }
  // Underwear: whatever a shirt and shorts both hide is never in the file. The skirt gets a pair of shorts of its own from the same skin.
  const under = new Uint8Array(bodyWork.tri.length / 3);
  for (let t = 0; t < under.length; t++) {
    const p = [0, 1, 2].map((k) => bodyWork.corner[bodyWork.tri[t * 3 + k]!]!.p), y = p.map((i) => avg[i * 3 + 1]!);
    under[t] = Math.max(...y) < 1.0 && Math.min(...y) > 0.66 && p.every((i) => /^(body|torso|leg)/.test(part[i]!)) ? 1 : 0;
    const top = ["tee", "polo", "longsleeve", "hoodie"].every((n) => masks[n]![t]);
    never[t] = top || (masks["pants"]![t] && masks["shorts"]![t] && Math.min(...y) > 0.62) ? 1 : 0;
  }
  const slip = only(bodyWork, ((): ((a: number, b: number, c: number) => boolean) => { let t = 0; return () => under[t++] === 1; })());
  slip.kind = KIND.jersey; slip.layer = layerOf("plain");
  for (const c of slip.corner) c.slot = "dark";
  for (const at of slip.at) { const n = normals({ pos: at, tri: surf(slip).tri }); for (let i = 0; i < at.length; i++) at[i]! += n[i]! * 0.004; }
  const keep: number[] = [];
  for (let t = 0; t < never.length; t++) if (!never[t] && !under[t]) keep.push(t);
  const bare: Work = { ...bodyWork, tri: keep.flatMap((t) => bodyWork.tri.slice(t * 3, t * 3 + 3)) };
  for (const [name, m] of Object.entries(masks)) hide[name] = { hideBody: bytes(Uint8Array.from(keep, (t) => m[t]!)) };
  const over = (outer: string, w: Work, inner: string, target: Work, reach: number, use: (y: number) => boolean): void => {
    const s = surf(target), hit = covered(s, normals(s), new Caster(surf(w)), reach, 0.012);
    for (let i = 0; i < hit.length; i++) if (!use(s.pos[i * 3 + 1]!)) hit[i] = 0;
    hide[outer]![`hide_${inner}`] = bytes(triMask(target, hit));
  };
  for (const [t, w] of Object.entries(tops)) {
    for (const [n, x] of Object.entries(bottoms)) if (n !== "skirt") over(t, w, n, x, 0.08, (y) => y > 0.7);
    const pos = w.at[0]!, low = (c: number): boolean => { const q = w.corner[c]!.p; return pos[q * 3 + 1]! < TUCK && !SLEEVE.test(partOf(w, q)); };
    hide["skirt"]![`hide_${t}`] = bytes(Uint8Array.from({ length: w.tri.length / 3 }, (_, k) => ([0, 1, 2].every((j) => low(w.tri[k * 3 + j]!)) ? 1 : 0)));
  }
  for (const [t, w] of Object.entries(bottoms)) for (const [n, x] of Object.entries(shoes)) if (t === "pants") over(t, w, n, x, 0.08, (y) => y > 0.06);

  // ---- the head: shape changes, face joints, hair cover
  const head = bodyPoints.filter((i) => avg[i * 3 + 1]! > 1.38 && Math.abs(avg[i * 3]!) < 0.13), headMask = (i: number): number => smooth(1.4, 1.47, avg[i * 3 + 1]!);
  const changes = (mix: [number, number, number], extra: readonly [string, number][]): Float64Array => {
    const raw = shape(g, "average", mix, extra), pos = poseVertices(raw, bodyWeights, poseBones(rig, raw, cubes, S));
    // Bodies stay on the shared joints, so only what differs around the head's own middle counts.
    const out = new Float64Array(COUNT * 3);
    for (let i = 0; i < COUNT; i++) { const m = headMask(i); if (m && avg[i * 3 + 1]! > 1.38) for (let k = 0; k < 3; k++) out[i * 3 + k] = (pos[i * 3 + k]! - avg[i * 3 + k]!) * m; }
    return out;
  };
  const headList = [...head, ...Array.from({ length: COUNT }, (_, i) => i).filter((i) => !isBody[i] && avg[i * 3 + 1]! > 1.45 && Math.abs(avg[i * 3]!) < 0.1)];
  const heritage = HERITAGE.map((h) => changes(h.mix, h.extra)), faces = FACE_SHAPES.map((x) => changes(THIRD, x));
  const pickHead = (d: Float64Array): number[] => headList.flatMap((i) => [d[i * 3]!, d[i * 3 + 1]!, d[i * 3 + 2]!]);

  // Landmarks: the front of the face near the middle line.
  const lipJoint = jointIndex("jaw"), P = (i: number): [number, number, number] => [avg[i * 3]!, avg[i * 3 + 1]!, avg[i * 3 + 2]!];
  const lowLip = weightFile["oris01"]!.reduce((b, e) => (e[1] > b[1] ? e : b))[0], upLip = weightFile["oris05"]!.reduce((b, e) => (e[1] > b[1] ? e : b))[0];
  const mouth: [number, number, number] = [0, (P(lowLip)[1] + P(upLip)[1]) / 2, (P(lowLip)[2] + P(upLip)[2]) / 2];
  // The corner: where the strongest corner bone and its neighbors meet, farthest out on the lips.
  let corner = 0;
  for (const i of head) { const [x, y, z] = P(i); if (Math.abs(y - mouth[1]) < 0.004 && z > mouth[2] - 0.03 && gw.joints.slice(i * 4, i * 4 + 4).includes(lipJoint) && x > corner && x < 0.032) corner = x; }
  const eye = joints["eyeR"]!, brow: [number, number, number] = [0.032, eye[1] + 0.022, 0];
  joints["mouth"] = mouth; joints["cornerR"] = [corner, mouth[1], mouth[2] - 0.012]; joints["cornerL"] = [-corner, mouth[1], mouth[2] - 0.012];
  joints["browR"] = [brow[0], brow[1], eye[2] + 0.02]; joints["browL"] = [-brow[0], brow[1], eye[2] + 0.02]; joints["lipUp"] = [0, mouth[1] + 0.006, mouth[2]];
  for (const i of headList) {
    const [x, y, z] = P(i), front = smooth(eye[2] - 0.015, eye[2] + 0.005, z), list = new Map<number, number>();
    for (let k = 0; k < 4; k++) if (gw.weights[i * 4 + k]) list.set(gw.joints[i * 4 + k]!, (list.get(gw.joints[i * 4 + k]!) ?? 0) + gw.weights[i * 4 + k]! / 255);
    if (!isBody[i]) continue;
    const add = (name: string, w: number): void => { if (w < 0.02) return; for (const [j, v] of list) list.set(j, v * (1 - w)); list.set(jointIndex(name), (list.get(jointIndex(name)) ?? 0) + w); };
    for (const s of ["L", "R"] as const) {
      const o = s === "L" ? -1 : 1;
      add(`brow${s}`, 0.9 * front * gauss(Math.max(0, Math.abs(x * o - brow[0]) - 0.012), 0.013) * gauss(y - brow[1] - 0.004, 0.012) * smooth(eye[1] + 0.009, eye[1] + 0.017, y));
      add(`corner${s}`, 0.85 * front * gauss(Math.hypot(x * o - corner, (y - mouth[1]) * 0.9), 0.0145));
    }
    if (y > mouth[1]) add("lipUp", 0.8 * front * gauss(x, 0.017) * gauss(y - mouth[1] - 0.003, 0.0075) * (list.has(lipJoint) && list.get(lipJoint)! > 0.5 ? 0 : 1));
    packWeights([...list], i, gw.joints, gw.weights);
  }
  bare.joints = gw.joints; bare.weights = gw.weights;

  // How much hair grows at each head point: scalp, then the three beards.
  const top = Math.max(...head.map((i) => avg[i * 3 + 1]!)), ear = eye[1] - 0.012, zs = head.map((i) => avg[i * 3 + 2]!), zMid = (Math.max(...zs.filter((_, k) => avg[head[k]! * 3 + 1]! > eye[1])) + Math.min(...zs)) / 2;
  const chinY = Math.min(...head.filter((i) => Math.abs(avg[i * 3]!) < 0.01 && avg[i * 3 + 2]! > mouth[2] - 0.025 && avg[i * 3 + 1]! > mouth[1] - 0.07).map((i) => avg[i * 3 + 1]!));
  const isEar = (i: number): boolean => { const [x, y, z] = P(i); return Math.abs(x) > 0.066 && y > eye[1] - 0.05 && y < eye[1] + 0.022 && z > zMid - 0.035 && z < zMid + 0.03; };
  const scalp = headList.map((i) => {
    if (!isBody[i] || isEar(i)) return 0;
    const [x, y, z] = P(i), az = Math.atan2(Math.abs(x), z - zMid) / Math.PI; // 0 front, 0.5 side, 1 back
    const line = az < 0.17 ? eye[1] + 0.066 - 0.1 * az * az : az < 0.36 ? eye[1] + 0.063 - (az - 0.17) * 0.12 : az < 0.47 ? eye[1] + 0.04 - (az - 0.36) * 0.62 : az < 0.56 ? eye[1] - 0.028 + (az - 0.47) * 0.5 : eye[1] + 0.017 - (az - 0.56) * 0.24;
    return Math.round(255 * smooth(line - 0.006, line + 0.006, y));
  });
  const beard = headList.map((i) => {
    if (!isBody[i]) return [0, 0, 0];
    const [x, y, z] = P(i), ax = Math.abs(x), front = smooth(eye[2] - 0.075, eye[2] - 0.05, z), lip = Math.hypot(ax / 1.9, (y - mouth[1]) * 1.15), offLips = smooth(0.0085, 0.0125, lip);
    const must = offLips * gauss(Math.max(0, ax - 0.018), 0.008) * smooth(mouth[1] + 0.001, mouth[1] + 0.006, y) * smooth(mouth[1] + 0.024, mouth[1] + 0.017, y) * front;
    const goat = Math.max(must, offLips * front * smooth(0.034, 0.026, ax) * smooth(chinY - 0.022, chinY - 0.006, y) * smooth(mouth[1] + 0.012, mouth[1], y));
    const cheek = mouth[1] + 0.008 + 0.5 * Math.max(0, ax - 0.03), side = smooth(eye[2] - 0.085, eye[2] - 0.07, z);
    const full = Math.max(must, offLips * side * smooth(cheek + 0.006, cheek - 0.004, y) * smooth(chinY - 0.03, chinY - 0.008, y));
    return [must, goat, full].map((v) => Math.round(255 * Math.min(1, v)));
  });

  const near = (w: Work, use: readonly number[] = head): Arrays => ({ near: nearest(w.at[0]!, avg, use) });
  const onHead = (w: Work, lods?: readonly number[], use?: readonly number[]): Piece => { const n = near(w, use); return pack({ ...w, at: [w.at[0]!], joints: new Uint8Array(0), weights: new Uint8Array(0) }, lods, n); };
  const pieces: Record<string, Piece> = {};
  const add = (name: string, p: Piece): void => { pieces[name] = p; };

  // The body keeps only the points it draws or that something hangs on.
  const wanted = new Set([...bare.tri.map((c) => bare.corner[c]!.p), ...headList]), order = [...wanted].sort((x, y) => x - y), index = new Map(order.map((p, i) => [p, i]));
  const slim = <T extends Float64Array | Uint8Array>(arr: T, n: number): T => { const o = new (arr.constructor as new (n: number) => T)(order.length * n); order.forEach((p, i) => { for (let k = 0; k < n; k++) o[i * n + k] = arr[p * n + k]!; }); return o; };
  const usedCorners = [...new Set(bare.tri)], cm = new Map(usedCorners.map((c, i) => [c, i]));
  const bodyPiece: Work = { ...bare, at: bare.at.map((x) => slim(x, 3)), joints: slim(bare.joints, 4), weights: slim(bare.weights, 4), corner: usedCorners.map((c) => ({ ...bare.corner[c]!, p: index.get(bare.corner[c]!.p)! })), tri: bare.tri.map((c) => cm.get(c)!) };
  add("body", pack(bodyPiece, [0.12, 0.035], { head: Uint16Array.from(headList, (i) => index.get(i)!), scalp: Uint8Array.from(scalp), beard: Uint8Array.from(beard.flat()), heritage: q16(heritage.flatMap(pickHead)), faces: q16(faces.flatMap(pickHead)) }));
  const toIndex = (p: Piece): Piece => { const n = p.a["near"]; if (n) p.a["near"] = Uint16Array.from(n, (v) => index.get(v)!); return p; };

  add("slip", pack(slip));
  for (const [n, w] of Object.entries(tops)) add(n, pack(n === "polo" ? w : hem(w, 0.003, 0.014), [0.25, 0.08], hide[n]));
  for (const [n, w] of Object.entries(bottoms)) add(n, pack(hem(w, 0.003, 0.014), [0.25, 0.08], hide[n]));
  for (const [n, w] of Object.entries(shoes)) add(n, pack(w, [0.25, 0.08], hide[n]));

  // Teeth and tongue come with the base mesh. They hang from head and jaw, so they carry joints and take the head's shape changes from the nearest lip.
  const inner = (re: RegExp, slot: Slot): Work => compact(every((f) => re.test(f.group), slot, KIND.wet, layerOf("plain")));
  const lipPoints = head.filter((i) => Math.hypot(P(i)[0], P(i)[1] - mouth[1]) < 0.02 && P(i)[2] > mouth[2] - 0.01);
  for (const [n, w] of [["teethUp", inner(/upper-teeth/, "white")], ["teethLow", inner(/lower-teeth/, "white")], ["tongue", inner(/tongue/, "gum")]] as const) {
    for (let i = 0; i < w.joints.length / 4; i++) packWeights([[jointIndex(n === "teethUp" ? "head" : "jaw"), 1]], i, w.joints, w.weights);
    add(n, toIndex(pack({ ...w, at: [w.at[0]!] }, [], near(w, lipPoints))));
  }
  // Eyeballs: a clean ball where the base mesh has its stand in, with uv as the direction it looks.
  for (const s of ["l", "r"] as const) {
    const e = compact(every((f) => f.group === `helper-${s}-eye`, "eye", KIND.eye, layerOf("plain"))), p = e.at[0]!, lo = [9, 9, 9], hi = [-9, -9, -9];
    for (let i = 0; i < p.length; i++) { lo[i % 3] = Math.min(lo[i % 3]!, p[i]!); hi[i % 3] = Math.max(hi[i % 3]!, p[i]!); }
    const c = lo.map((v, k) => (v + hi[k]!) / 2), r = (hi[0]! - lo[0]! + hi[1]! - lo[1]!) / 4, rows = 10, cols = 20, pts: number[] = [], corner: Work["corner"] = [], tri: number[] = [], S2 = s === "l" ? "L" : "R";
    joints[`eye${S2}`] = c as [number, number, number];
    for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) {
      const th = (y / rows) * Math.PI * 0.62, ph = (x / cols) * Math.PI * 2, bulge = 1 + 0.045 * smooth(0.62, 0.3, th); // the clear dome over the iris
      const d = [Math.sin(th) * Math.cos(ph), Math.sin(th) * Math.sin(ph), Math.cos(th)] as const;
      corner.push({ p: pts.length / 3, u: d[0] * 0.5 + 0.5, v: d[1] * 0.5 + 0.5, slot: "eye" });
      pts.push(...d.map((v, k) => c[k]! + v * r * bulge));
      if (y && x) { const i = corner.length - 1; tri.push(i, i - 1, i - cols - 2, i, i - cols - 2, i - cols - 1); }
    }
    const w: Work = { at: [Float64Array.from(pts)], joints: new Uint8Array((pts.length / 3) * 4), weights: new Uint8Array((pts.length / 3) * 4), corner, tri, kind: KIND.eye, layer: layerOf("plain") };
    for (let i = 0; i < pts.length / 3; i++) packWeights([[jointIndex(`eye${S2}`), 1]], i, w.joints, w.weights);
    const lids = head.filter((i) => Math.hypot(P(i)[0] - c[0]!, P(i)[1] - c[1]!) < 0.017 && P(i)[2] > c[2]!);
    // The whole ball moves as one, with the lids around it: every point takes the same body point.
    const mid = lids.reduce((m, i) => (Math.hypot(P(i)[0] - c[0]!, P(i)[1] - c[1]!) > 0.01 && P(i)[2] < P(m)[2] ? i : m), lids[0]!);
    add(`eye${S2}`, toIndex(pack(w, [0.2, 0.05], { near: new Uint16Array(pts.length / 3).fill(mid) })));
  }
  const quarter = (w: Work, qx: number, qy: number): Work => ({ ...w, corner: w.corner.map((c) => ({ ...c, u: (c.u + qx) / 2, v: (c.v + qy) / 2 })) });
  const faceSkin = head.filter((i) => P(i)[2] > eye[2] - 0.02);
  for (const [i, n] of ["eyebrow001", "eyebrow009", "eyebrow002"].entries()) add(`brow${i}`, toIndex(onHead(quarter(cloth(`${SYS}/eyebrows/${n}`, KIND.hair, layerOf("brows"), () => "hair"), i % 2, i >> 1), [0.3, 0.1], faceSkin)));
  add("lashes", toIndex(onHead(quarter(cloth(`${SYS}/eyelashes/eyelashes01`, KIND.hair, layerOf("brows"), () => "dark"), 1, 1), [], faceSkin)));

  // ---- hair
  const HAIR: Record<string, [string, string, Slot?]> = {
    short: [`${SYS}/hair/short02`, "short02"], curly: [`${SYS}/hair/short01`, "short01"], long: [`${SYS}/hair/long01`, "long01"], ponytail: [`${SYS}/hair/ponytail01`, "ponytail01"],
    bun: [`${X}/hair01/hair/rehmanpolanski_hair_bun_brown`, "bun"], sidepart: [`${SYS}/hair/short04`, "short04"], curtains: [`${SYS}/hair/short03`, "short03"],
    bob: [`${X}/hair01/hair/toigo_blunt_bob_with_bangs`, "bob"], afro: [`${SYS}/hair/afro01`, "afro01"], braids: [`${X}/hair01/hair/elvs_double_mh_braid`, "braids"],
  };
  for (const [n, [dir, layer]] of Object.entries(HAIR)) {
    const w = cloth(dir, KIND.hair, layerOf(layer), () => "hair");
    const p = toIndex(onHead(w, [0.35, 0.14]));
    // Hair past the neck lies on the shoulders and stays with the chest when the head turns.
    const pos = w.at[0]!, j = new Uint8Array((pos.length / 3) * 4), wt = new Uint8Array(j.length);
    for (let i = 0; i < pos.length / 3; i++) { const k = 0.75 * smooth(1.5, 1.36, pos[i * 3 + 1]!); packWeights([[jointIndex("head"), 1 - k], [jointIndex("chest"), k]], i, j, wt); }
    p.a["joints"] = j; p.a["weights"] = wt;
    add(n, p);
  }

  // ---- what we shape ourselves: hats, bags, scarf, headphones, locs, hood
  const ctx = { gender: g, avg, bodies, head, bn, tops, bottoms, joints, eye, mouth, top, zMid, ear, scalp: new Map(headList.map((i, k) => [i, scalp[k]!])), bodyTri: bs.tri, layerOf, noArms, trunkTri: bodyWork.tri.map((c) => bodyWork.corner[c]!.p).filter((_, k, all) => [0, 1, 2].every((j) => !SLEEVE.test(partOf(gw, all[k - (k % 3) + j]!)))) };
  for (const [n, { work, hat, near: hang, lods }] of Object.entries(wearables(ctx))) {
    const p = hang ? toIndex(onHead(work, lods)) : pack(work, lods);
    if (hat) p.a["shell"] = hat;
    add(n, p);
  }
  { // A hoodie's pocket goes into the skirt with the rest of it.
    const h = pieces["hood"]!, pos = h.a["pos"]!, src = h.a["src"]!, index = h.a["index"]!;
    pieces["skirt"]!.a["hide_hood"] = bytes(Uint8Array.from({ length: index.length / 3 }, (_, t) => ([0, 1, 2].every((k) => pos[src[index[t * 3 + k]!]! * 3 + 1]! / UNIT < 1.12) ? 1 : 0)));
  }
  for (const [n, dir, file] of [["round", "toigo_round_glasses_leopard", ".obj"], ["square", "spamrakuen_tbm_glasses_frames_01", ".obj"]] as const) {
    const w = cloth(`${X}/glasses01/clothes/${dir}`, KIND.plastic, layerOf("plain"), () => "main", file);
    add(`glasses.${n}`, toIndex(onHead(w, [0.2, 0.06], faceSkin)));
  }
  // Every head point the pieces hang on must be in the body.
  for (const [n, p] of Object.entries(pieces)) if (p.verts > 65535) throw new Error(`${n} has too many corners`);
  return { joints, pieces };
}

const what = process.argv[2];
mkdirSync(OUT, { recursive: true });
if (what !== "textures") {
  await MeshoptSimplifier.ready;
  const data = Object.fromEntries(GENDERS.map((g) => [g, build(g)])) as PeopleData, raw = packPeople(data), gz = gzipSync(raw, { level: 9 });
  writeFileSync(`${OUT}/people.bin`, gz);
  for (const g of GENDERS) console.log(g, Object.entries(data[g].pieces).map(([n, p]) => `${n} ${p.a["index"]!.length / 3}/${(p.a["lod1"]?.length ?? 0) / 3}/${(p.a["lod2"]?.length ?? 0) / 3}`).join(", "));
  console.log(`people.bin ${(raw.length / 1e6).toFixed(1)} MB, ${(gz.length / 1e6).toFixed(2)} MB zipped, ${BODY_JOINTS.length} joints`);
}
if (what !== "mesh") await peopleTextures(OUT, SYS, X);
