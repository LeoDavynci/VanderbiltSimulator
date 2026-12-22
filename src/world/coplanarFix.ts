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
  const length = Math.hypot(...n), sign = n[0]! * side[0] + n[1]! * side[1] + n[2]! * side[2] < 0 ? -1 : 1;
  return length < 1e-9 ? side : [sign * n[0]! / length, sign * n[1]! / length, sign * n[2]! / length];
}

export function layerFaces({ mesh, material }: Layer): Face[] {
  const { positions: P, normals: N, uvs: U, colors: C, indices } = mesh;
  const textured = material !== "roof" && material !== "accent"; // those two materials have no texture, so only color shows
  const out: Face[] = [];
  for (let first = 0; first < indices.length; first += 3) {
    const ids = [indices[first]!, indices[first + 1]!, indices[first + 2]!] as const;
    const i = ids[0];
    const p = ids.map((v) => [P[v * 3]!, P[v * 3 + 1]!, P[v * 3 + 2]!]) as unknown as Tri["p"];
    const color = C.length ? [0, 1, 2].map((k) => C[i * 4 + k]!.toFixed(2)).join(",") : "";
    out.push({
      p,
      uv: ids.map((v) => (textured ? [U[v * 2]!, U[v * 2 + 1]!] : [0, 0])) as unknown as Tri["uv"],
      n: faceNormal(p, [N[i * 3]!, N[i * 3 + 1]!, N[i * 3 + 2]!]),
      look: `${material} ${color}`.trim(), owner: "", mesh, first,
    });
  }
  return out;
}

/** Triangles joined by shared vertices move together, so a quad never folds. Returns each vertex's patch and each patch's area. */
function patches(faces: readonly Face[]): { of: (f: Face) => string; area: Map<string, number>; vertices: Map<string, { mesh: MeshData; ids: Set<number> }> } {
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
  const of = (f: Face) => `${ids.get(f.mesh)}:${root(parent.get(f.mesh)!, f.mesh.indices[f.first]!)}`;
  const area = new Map<string, number>();
  const vertices = new Map<string, { mesh: MeshData; ids: Set<number> }>();
  for (const f of faces) {
    const key = of(f);
    area.set(key, (area.get(key) ?? 0) + areaOf(f));
    let v = vertices.get(key);
    if (!v) vertices.set(key, (v = { mesh: f.mesh, ids: new Set() }));
    for (let k = 0; k < 3; k++) v.ids.add(f.mesh.indices[f.first + k]!);
  }
  return { of, area, vertices };
}

/** Moves the meshes in place, in one search: each patch steps out past every larger patch it overlaps. */
export function separateCoplanar(layers: readonly Layer[]): void {
  const faces = layers.flatMap(layerFaces);
  const hits = findOverlaps(faces, F);
  if (!hits.length) return;
  const { of, area, vertices } = patches(faces);
  // For each patch, the larger patches it lies on, and which way is out.
  const under = new Map<string, { on: Set<string>; n: Tri["n"] }>();
  for (const hit of hits) {
    let small = of(hit.a as Face), large = of(hit.b as Face);
    if (small === large) continue;
    if (area.get(small)! > area.get(large)! || (area.get(small) === area.get(large) && small < large)) [small, large] = [large, small];
    let row = under.get(small);
    if (!row) under.set(small, (row = { on: new Set(), n: hit.a.n }));
    row.on.add(large);
  }
  const steps = new Map<string, number>();
  const stepOf = (key: string): number => { // terminates: every link goes to a patch that ranks higher
    let step = steps.get(key);
    if (step === undefined) steps.set(key, (step = Math.min(F.maxSteps, Math.max(-1, ...[...(under.get(key)?.on ?? [])].map(stepOf)) + 1)));
    return step;
  };
  for (const [key, { n }] of under) {
    const { mesh, ids } = vertices.get(key)!, d = stepOf(key) * F.push;
    for (const v of ids) for (let k = 0; k < 3; k++) mesh.positions[v * 3 + k] = mesh.positions[v * 3 + k]! + n[k]! * d;
  }
}
