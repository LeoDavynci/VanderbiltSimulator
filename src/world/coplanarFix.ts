// Separates faces that share a plane and look different, by standing the smaller one proud of the larger, so hand fits
// and generator parts that land flush never z fight.
// shortcut: only sees one streaming chunk at a time, so two buildings in different chunks can still tie. Rare; widen if seen.
import { CONFIG } from "../core/config";
import type { MeshData } from "./buildingGeometry";
import { areaOf, findOverlaps, type Tri } from "./coplanar";

const F = CONFIG.coplanar;

export interface Layer { mesh: MeshData; material: string }
export interface Face extends Tri { mesh: MeshData; first: number } // first: offset of the triangle in mesh.indices

// The plane the triangle really lies in: draped pavement stores a straight up normal on sloping ground. `side` picks the facing.
function faceNormal([a, b, c]: Tri["p"], side: Tri["n"]): Tri["n"] {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
  const length = Math.hypot(n[0]!, n[1]!, n[2]!), sign = n[0]! * side[0] + n[1]! * side[1] + n[2]! * side[2] < 0 ? -1 : 1;
  return length < 1e-9 ? side : [sign * n[0]! / length, sign * n[1]! / length, sign * n[2]! / length];
}

const NO_UV: Tri["uv"] = [[0, 0], [0, 0], [0, 0]];

export function layerFaces({ mesh, material }: Layer): Face[] {
  const { positions: P, normals: N, uvs: U, colors: C, indices } = mesh;
  const textured = material !== "roof" && material !== "accent"; // those two materials have no texture, so only color shows
  const out: Face[] = [];
  let shade = -1, look = material; // neighboring faces mostly share a color, so its text is only rebuilt when it changes
  for (let first = 0; first < indices.length; first += 3) {
    const ids = [indices[first]!, indices[first + 1]!, indices[first + 2]!] as const;
    const i = ids[0];
    const p = ids.map((v) => [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!]) as unknown as Tri["p"];
    if (C.length && (shade < 0 || C[i * 4] !== C[shade * 4] || C[i * 4 + 1] !== C[shade * 4 + 1] || C[i * 4 + 2] !== C[shade * 4 + 2])) {
      shade = i;
      look = `${material} ${[0, 1, 2].map((k) => C[i * 4 + k]!.toFixed(2)).join(",")}`;
    }
    out.push({
      p,
      uv: textured ? ids.map((v) => [U[v * 2]!, U[v * 2 + 1]!]) as unknown as Tri["uv"] : NO_UV,
      n: faceNormal(p, [N[i * 3]!, N[i * 3 + 1]!, N[i * 3 + 2]!]),
      look, owner: "", mesh, first,
    });
  }
  return out;
}

const MESH = 1e8; // a patch is its mesh's number times this, plus a vertex
const label = (patch: number): string => `${Math.floor(patch / MESH)}:${patch % MESH}`; // orders patches of the same area

/** Triangles joined by shared vertices move together, so a quad never folds. Returns each face's patch and each patch's area. */
function patches(faces: readonly Face[]): { of: (f: Face) => number; area: Map<number, number> } {
  const ids = new Map<MeshData, number>();
  const parent = new Map<MeshData, Int32Array>();
  const root = (p: Int32Array, i: number): number => {
    while (p[i] !== i) i = p[i] = p[p[i]!]!;
    return i;
  };
  for (const { mesh, first } of faces) {
    let p = parent.get(mesh);
    if (!p) {
      ids.set(mesh, ids.size);
      parent.set(mesh, (p = Int32Array.from({ length: mesh.positions.length / 3 }, (_, i) => i)));
    }
    const a = root(p, mesh.indices[first]!);
    p[root(p, mesh.indices[first + 1]!)] = a;
    p[root(p, mesh.indices[first + 2]!)] = a;
  }
  const of = (f: Face) => ids.get(f.mesh)! * MESH + root(parent.get(f.mesh)!, f.mesh.indices[f.first]!);
  const area = new Map<number, number>();
  for (const f of faces) {
    const key = of(f);
    area.set(key, (area.get(key) ?? 0) + areaOf(f));
  }
  return { of, area };
}

/** Joins the rim of a patch about to move by d along n to where it was, or a wall that moves would split open at its corners. */
function seal(mesh: MeshData, triangles: readonly number[], n: Tri["n"], d: number): void {
  const { positions: P, normals: N, uvs: U, colors: C, indices } = mesh;
  const edges = new Map<string, [number, number]>();
  for (const first of triangles) for (let k = 0; k < 3; k++) {
    const a = indices[first + k]!, b = indices[first + (k + 1) % 3]!;
    if (!edges.delete(`${b},${a}`)) edges.set(`${a},${b}`, [a, b]); // an edge two triangles share is not on the rim
  }
  for (const [a, b] of edges.values()) {
    const e = [0, 1, 2].map((k) => P[b * 3 + k]! - P[a * 3 + k]!) as [number, number, number];
    const length = Math.hypot(...e);
    if (length < 1e-6) continue;
    const out = [n[1] * e[2] - n[2] * e[1], n[2] * e[0] - n[0] * e[2], n[0] * e[1] - n[1] * e[0]].map((v) => v / length);
    const base = P.length / 3;
    for (const [v, lift] of [[a, 0], [b, 0], [b, d], [a, d]] as const) {
      for (let k = 0; k < 3; k++) { P.push(P[v * 3 + k]! + n[k]! * lift); N.push(out[k]!); }
      U.push(U[v * 2]!, U[v * 2 + 1]!);
      if (C.length) C.push(...C.slice(v * 4, v * 4 + 4));
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

/** Moves the meshes in place, in one search: each patch steps out past every larger patch it overlaps. */
export function separateCoplanar(layers: readonly Layer[]): void {
  const faces = layers.flatMap(layerFaces);
  const hits = findOverlaps(faces, F);
  if (!hits.length) return;
  const { of, area } = patches(faces);
  // For each patch, the larger patches it lies on, and which way is out.
  const under = new Map<number, { on: Set<number>; n: Tri["n"]; mesh: MeshData; ids: Set<number> }>(); // ids: its vertices
  for (const hit of hits) {
    const a = of(hit.a as Face), b = of(hit.b as Face);
    if (a === b) continue;
    const aLarger = area.get(a)! > area.get(b)! || (area.get(a) === area.get(b) && label(a) < label(b));
    const [small, large, face] = aLarger ? [b, a, hit.b as Face] : [a, b, hit.a as Face];
    let row = under.get(small);
    if (!row) under.set(small, (row = { on: new Set(), n: hit.a.n, mesh: face.mesh, ids: new Set() }));
    row.on.add(large);
  }
  for (const f of faces) {
    const row = under.get(of(f));
    if (row) for (let k = 0; k < 3; k++) row.ids.add(f.mesh.indices[f.first + k]!);
  }
  const sides = new Map<number, number[]>(); // the triangles of each patch that moves
  for (const f of faces) {
    const key = of(f);
    if (!under.has(key)) continue;
    let list = sides.get(key);
    if (!list) sides.set(key, (list = []));
    list.push(f.first);
  }
  const steps = new Map<number, number>();
  const stepOf = (key: number): number => { // terminates: every link goes to a patch that ranks higher
    let step = steps.get(key);
    if (step === undefined) steps.set(key, (step = Math.min(F.maxSteps, Math.max(-1, ...[...(under.get(key)?.on ?? [])].map(stepOf)) + 1)));
    return step;
  };
  for (const [key, { n, mesh, ids }] of under) {
    const d = stepOf(key) * F.push;
    if (!d) continue;
    seal(mesh, sides.get(key)!, n, d);
    for (const v of ids) for (let k = 0; k < 3; k++) mesh.positions[v * 3 + k] = mesh.positions[v * 3 + k]! + n[k]! * d;
  }
}
