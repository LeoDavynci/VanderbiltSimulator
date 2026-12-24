// Turns scanned and hand built Poly Haven trees (CC0, millions of triangles each) into the light models of the Hyper style, public/assets/trees/<name>.bin:
// the real wood at three levels of detail, and the places, directions and openness to the sky of its foliage, where the game hangs sprays of photographed leaves.
// Run: ./node_modules/.bin/tsx tools/build/treeModels.ts [names]. Downloads are kept in data/raw/trees.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { MeshoptSimplifier } from "meshoptimizer";
import { CONFIG } from "../../src/core/config";
import { packTree, type TreeModel } from "../../shared/treeModel";

const RAW = "data/raw/trees", OUT = "public/assets/trees", T = CONFIG.hyper.trees, only = process.argv.slice(2);
type P3 = [number, number, number];
interface Gltf { nodes: { name: string; mesh: number }[]; materials: { name: string }[]; accessors: { bufferView: number; byteOffset?: number; componentType: number; count: number }[]; bufferViews: { byteOffset?: number; byteStride?: number }[]; meshes: { primitives: { material: number; indices: number; attributes: { POSITION: number } }[] }[] }
interface Soup { pos: Float32Array; idx: Uint32Array }

async function fetched(url: string, path: string): Promise<Buffer> {
  if (!existsSync(path)) {
    const r = await fetch(url, { headers: { "User-Agent": "model-fetch" } });
    if (!r.ok) throw new Error(`${url}: ${r.status}`);
    writeFileSync(path, Buffer.from(await r.arrayBuffer()));
  }
  return readFileSync(path);
}

async function load({ asset, node, foliage }: { asset: string; node: string; foliage: string }): Promise<{ wood: Soup[]; leaves: Soup[] }> {
  const dir = `${RAW}/${asset}`;
  mkdirSync(dir, { recursive: true });
  const files = JSON.parse((await fetched(`https://api.polyhaven.com/files/${asset}`, `${dir}/files.json`)).toString()) as { gltf: Record<string, { gltf: { url: string; include: Record<string, { url: string }> } }> };
  const { url, include } = files.gltf["1k"]!.gltf, bin = Object.entries(include).find(([k]) => k.endsWith(".bin"))![1].url;
  const g = JSON.parse((await fetched(url, `${dir}/${asset}.gltf`)).toString()) as Gltf, b = await fetched(bin, `${dir}/${asset}.bin`);
  const floats = (a: number): Float32Array => {
    const A = g.accessors[a]!, V = g.bufferViews[A.bufferView]!, at = (V.byteOffset ?? 0) + (A.byteOffset ?? 0), step = V.byteStride ?? 12, out = new Float32Array(A.count * 3);
    for (let i = 0; i < A.count; i++) for (let k = 0; k < 3; k++) out[i * 3 + k] = b.readFloatLE(at + i * step + k * 4);
    return out;
  };
  const ints = (a: number): Uint32Array => {
    const A = g.accessors[a]!, at = (g.bufferViews[A.bufferView]!.byteOffset ?? 0) + (A.byteOffset ?? 0), wide = A.componentType === 5125;
    return Uint32Array.from({ length: A.count }, (_, i) => (wide ? b.readUInt32LE(at + i * 4) : b.readUInt16LE(at + i * 2)));
  };
  const wood: Soup[] = [], leaves: Soup[] = [];
  for (const p of g.meshes[g.nodes.find((n) => n.name === node)!.mesh]!.primitives) {
    const name = g.materials[p.material]!.name;
    if (/dead/.test(name)) continue;
    (name.endsWith(foliage) ? leaves : wood).push({ pos: floats(p.attributes.POSITION), idx: ints(p.indices) });
  }
  return { wood, leaves };
}

/** One soup with shared corners, so the simplifier sees whole branches. */
function weld(parts: Soup[]): Soup {
  const seen = new Map<string, number>(), pos: number[] = [], idx: number[] = [];
  for (const { pos: P, idx: I } of parts) {
    const to = new Uint32Array(P.length / 3);
    for (let i = 0; i < to.length; i++) {
      const x = P[i * 3]!, y = P[i * 3 + 1]!, z = P[i * 3 + 2]!, key = `${Math.round(x * 2e4)},${Math.round(y * 2e4)},${Math.round(z * 2e4)}`;
      let v = seen.get(key);
      if (v === undefined) { v = pos.length / 3; seen.set(key, v); pos.push(x, y, z); }
      to[i] = v;
    }
    for (let t = 0; t < I.length; t += 3) { const a = to[I[t]!]!, b = to[I[t + 1]!]!, c = to[I[t + 2]!]!; if (a !== b && b !== c && a !== c) idx.push(a, b, c); }
  }
  return { pos: Float32Array.from(pos), idx: Uint32Array.from(idx) };
}

/** Whole branches only, the thickest and longest first, until `keep` triangles: dropping the finest twigs leaves the budget to the rest. */
function heaviest(s: Soup, keep: number): Soup {
  const root = Uint32Array.from({ length: s.pos.length / 3 }, (_, i) => i);
  const find = (i: number): number => { while (root[i] !== i) { root[i] = root[root[i]!]!; i = root[i]!; } return i; };
  for (let t = 0; t < s.idx.length; t += 3) { const a = find(s.idx[t]!); root[find(s.idx[t + 1]!)] = a; root[find(s.idx[t + 2]!)] = a; }
  const parts = new Map<number, { area: number; n: number }>();
  for (let t = 0; t < s.idx.length; t += 3) {
    const [a, b, c] = [s.idx[t]! * 3, s.idx[t + 1]! * 3, s.idx[t + 2]! * 3], u = [0, 1, 2].map((k) => s.pos[b + k]! - s.pos[a + k]!), v = [0, 1, 2].map((k) => s.pos[c + k]! - s.pos[a + k]!);
    const r = find(s.idx[t]!), p = parts.get(r) ?? { area: 0, n: 0 };
    p.area += Math.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!); p.n++;
    parts.set(r, p);
  }
  const chosen = new Set<number>();
  let n = 0;
  for (const [r, p] of [...parts].sort((a, b) => b[1].area - a[1].area)) { if (n >= keep) break; chosen.add(r); n += p.n; }
  return { pos: s.pos, idx: s.idx.filter((_, i) => chosen.has(find(s.idx[i - (i % 3)]!))) };
}

function simplified(s: Soup, triangles: number): { pos: Float32Array; nor: Float32Array; idx: Uint32Array } {
  let idx = s.idx;
  if (idx.length / 3 > triangles) [idx] = MeshoptSimplifier.simplify(s.idx, s.pos, 3, triangles * 3, 1, ["Prune"]);
  if (!idx.length) [idx] = MeshoptSimplifier.simplify(s.idx, s.pos, 3, triangles * 3, 1); // pruning may take a small target down to nothing
  const to = new Map<number, number>(), pos: number[] = [], out = idx.map((v) => { let n = to.get(v); if (n === undefined) { n = to.size; to.set(v, n); pos.push(s.pos[v * 3]!, s.pos[v * 3 + 1]!, s.pos[v * 3 + 2]!); } return n; });
  const nor = new Float32Array(pos.length);
  for (let t = 0; t < out.length; t += 3) {
    const [a, b, c] = [out[t]! * 3, out[t + 1]! * 3, out[t + 2]! * 3], u = [0, 1, 2].map((k) => pos[b + k]! - pos[a + k]!), v = [0, 1, 2].map((k) => pos[c + k]! - pos[a + k]!);
    const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    for (const i of [a, b, c]) for (let k = 0; k < 3; k++) nor[i + k]! += n[k]!;
  }
  for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i]!, nor[i + 1]!, nor[i + 2]!) || 1; for (let k = 0; k < 3; k++) nor[i + k]! /= l; }
  return { pos: Float32Array.from(pos), nor, idx: Uint32Array.from(out) };
}

const seeded = (seed: number) => (): number => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };

/** Points spread over the leaves, as many as their area earns. */
function scatter(leaves: Soup[], count: number, rand: () => number): P3[] {
  const tris: [Soup, number][] = [], sums: number[] = [];
  let sum = 0;
  for (const s of leaves) for (let t = 0; t < s.idx.length; t += 3) {
    const p = [0, 1, 2].map((k) => [0, 1, 2].map((a) => s.pos[s.idx[t + k]! * 3 + a]!)), u = p[1]!.map((v, a) => v - p[0]![a]!), v = p[2]!.map((q, a) => q - p[0]![a]!);
    sum += Math.hypot(u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!);
    tris.push([s, t]); sums.push(sum);
  }
  return Array.from({ length: count }, (_, i) => {
    const want = (i + rand()) / count * sum;
    let lo = 0, hi = sums.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (sums[m]! < want) lo = m + 1; else hi = m; }
    const [s, t] = tris[lo]!;
    return [0, 1, 2].map((a) => (s.pos[s.idx[t]! * 3 + a]! + s.pos[s.idx[t + 1]! * 3 + a]! + s.pos[s.idx[t + 2]! * 3 + a]!) / 3) as P3;
  });
}

/** k-means: the centers of `n` even bunches of the points, and how wide each bunch is. */
function bunches(points: P3[], n: number, rand: () => number): { at: P3; size: number }[] {
  let mid = Array.from({ length: n }, () => [...points[Math.floor(rand() * points.length)]!] as P3), own = new Uint32Array(points.length);
  for (let round = 0; round < 7; round++) {
    const cell = Math.cbrt(36 / n) * 0.9, grid = new Map<string, number[]>();
    mid.forEach((m, i) => { const k = m.map((v) => Math.floor(v / cell)).join(); const l = grid.get(k); if (l) l.push(i); else grid.set(k, [i]); });
    points.forEach((p, i) => {
      const c = p.map((v) => Math.floor(v / cell)) as P3;
      let best = Infinity, reach = 1;
      while (best === Infinity) { // look one ring of cells further out until a center turns up
        for (let x = -reach; x <= reach; x++) for (let y = -reach; y <= reach; y++) for (let z = -reach; z <= reach; z++) for (const j of grid.get(`${c[0] + x},${c[1] + y},${c[2] + z}`) ?? []) {
          const m = mid[j]!, d = (m[0] - p[0]) ** 2 + (m[1] - p[1]) ** 2 + (m[2] - p[2]) ** 2;
          if (d < best) { best = d; own[i] = j; }
        }
        reach++;
      }
    });
    const sum = mid.map(() => [0, 0, 0, 0]);
    points.forEach((p, i) => { const s = sum[own[i]!]!; s[0]! += p[0]; s[1]! += p[1]; s[2]! += p[2]; s[3]!++; });
    mid = mid.map((m, j) => { const s = sum[j]!; return s[3] ? [s[0]! / s[3]!, s[1]! / s[3]!, s[2]! / s[3]!] : m; });
  }
  const spread = mid.map(() => [0, 0]);
  points.forEach((p, i) => { const m = mid[own[i]!]!, s = spread[own[i]!]!; s[0]! += (m[0] - p[0]) ** 2 + (m[1] - p[1]) ** 2 + (m[2] - p[2]) ** 2; s[1]!++; });
  return mid.map((at, j) => ({ at, size: Math.sqrt(spread[j]![0]! / Math.max(1, spread[j]![1]!)) })).filter((_, j) => spread[j]![1]! > 2);
}

/** Share of sky light that reaches a point past the leaves around it. */
function openness(points: P3[]): (p: P3) => number {
  const N = 28, S = 2.6, grid = new Float32Array(N * N * N), at = (p: readonly number[]): number => { const i = p.map((v, k) => Math.floor((v / S + (k === 1 ? 0.25 : 0.5)) * N)); return i.some((v) => v < 0 || v >= N) ? -1 : i[0]! + N * (i[1]! + N * i[2]!); };
  for (const p of points) { const i = at(p); if (i >= 0) grid[i]! += 1; }
  const full = [...grid].filter((v) => v > 0).sort((a, b) => a - b), typical = full[Math.floor(full.length * 0.6)]!;
  const dirs = Array.from({ length: 40 }, (_, i) => { const y = 1 - (i + 0.5) / 40 * 1.3, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; });
  return (p) => dirs.reduce((sum, d) => {
    let block = 0;
    for (let s = 1.2; s < 14; s++) { const i = at(p.map((v, k) => v + d[k]! * s * S / N)); if (i >= 0) block += Math.min(2, grid[i]! / typical); }
    return sum + Math.exp(-block * 0.42) / dirs.length;
  }, 0);
}

await MeshoptSimplifier.ready;
mkdirSync(OUT, { recursive: true });
for (const [name, source] of Object.entries(T.models)) {
  if (only.length && !only.includes(name)) continue;
  const t0 = Date.now(), rand = seeded(name.length * 7 + 5), { wood, leaves } = await load(source);
  const points = scatter(leaves, 36000, rand), solid = weld(wood);
  // Unit size like the other styles' trees: the foot of the trunk at the origin, crown top at 1, crown radius 1.
  let fx = 0, fz = 0, fn = 0;
  const tall = points.map((p) => p[1]).sort((a, b) => a - b)[Math.floor(points.length * 0.998)]!;
  for (let i = 0; i < solid.pos.length; i += 3) if (Math.abs(solid.pos[i + 1]! - tall * 0.03) < tall * 0.02) { fx += solid.pos[i]!; fz += solid.pos[i + 2]!; fn++; }
  fx /= fn; fz /= fn;
  const cx = points.reduce((a, p) => a + p[0], 0) / points.length, cz = points.reduce((a, p) => a + p[2], 0) / points.length;
  const wide = points.map((p) => Math.hypot(p[0] - cx, p[2] - cz)).sort((a, b) => a - b)[Math.floor(points.length * 0.97)]!;
  const unit = (x: number, y: number, z: number): P3 => [(x - fx) / wide, y / tall, (z - fz) / wide];
  const uPoints = points.map((p) => unit(...p)), open = openness(uPoints);
  const levels = T.woodTriangles.map((n, i) => {
    const m = simplified(heaviest(solid, [Infinity, 60000, 6000][i]!), n), pos = new Float32Array(m.pos.length);
    for (let k = 0; k < pos.length; k += 3) pos.set(unit(m.pos[k]!, m.pos[k + 1]!, m.pos[k + 2]!), k);
    return { pos, nor: m.nor, idx: m.idx };
  });
  // The trunk's axis up to where it forks, for squirrels and string lights.
  const trunk: TreeModel["trunk"] = [];
  for (let k = 0; k <= 10; k++) {
    const y = 0.01 + k * 0.035, ring: P3[] = [];
    for (let i = 0; i < solid.pos.length; i += 3) { const p = unit(solid.pos[i]!, solid.pos[i + 1]!, solid.pos[i + 2]!); if (Math.abs(p[1] - y) < 0.012) ring.push(p); }
    if (ring.length < 5) break;
    const x = ring.reduce((a, p) => a + p[0], 0) / ring.length, z = ring.reduce((a, p) => a + p[2], 0) / ring.length, r = ring.reduce((a, p) => a + Math.hypot(p[0] - x, p[2] - z), 0) / ring.length;
    if (trunk.length > 1 && r > trunk[1]![3] * 1.7) break; // the slice now cuts several limbs
    trunk.push([x, y, z, r]);
  }
  const model: TreeModel = { aspect: tall / wide, trunk, wood: levels, leaves: T.sprays.map((n) => bunches(uPoints, n, rand).map(({ at, size }) => ({ at, size, open: open(at) }))) };
  const bytes = packTree(model);
  writeFileSync(`${OUT}/${name}.bin`, bytes);
  const low = uPoints.map((p) => p[1]).sort((a, b) => a - b)[Math.floor(points.length * 0.02)]!;
  console.log(`${name}: ${(bytes.length / 1024).toFixed(0)} KB, wood ${levels.map((l) => l.idx.length / 3)}, sprays ${model.leaves.map((l) => l.length)}, height/radius ${model.aspect.toFixed(2)}, crown from ${low.toFixed(2)}, crown middle ${((cx - fx) / wide).toFixed(2)},${((cz - fz) / wide).toFixed(2)}, trunk ${trunk.length} rings r ${trunk[1]?.[3].toFixed(3)}, open ${Math.min(...model.leaves[0]!.map((l) => l.open)).toFixed(2)}..${Math.max(...model.leaves[0]!.map((l) => l.open)).toFixed(2)}, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
