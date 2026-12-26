// The Hyper style's trees: the wood of real tree models (public/assets/trees) with sprays of photographed leaves hung where the model had its leaves.
import { Mesh, VertexBuffer, VertexData, type Scene, type StandardMaterial } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { rand01 } from "../props/streetProps";
import { unpackTree, type TreeModel } from "../../shared/treeModel";
import { leafCode, type LeafKind } from "./hyperLeaves";

const T = CONFIG.hyper.trees, S = T.spray;
export type ModelName = keyof typeof T.models;
type P3 = [number, number, number];

let models: Promise<Record<ModelName, TreeModel>> | null = null;
export function treeModels(): Promise<Record<ModelName, TreeModel>> {
  return models ??= Promise.all((Object.keys(T.models) as ModelName[]).map(async (name) => {
    const r = await fetch(`/assets/trees/${name}.bin`);
    if (!r.ok) throw new Error(`${name}: ${r.status}`);
    return [name, unpackTree(await r.arrayBuffer())] as const;
  })).then((all) => Object.fromEntries(all) as Record<ModelName, TreeModel>);
}

/** Pure: which leaves a tree wears. Trees nobody surveyed take one of the common shade trees of Nashville, picked by position. */
export function leafKind(genus: string | undefined, variant: "green" | "yellow" | "gold" | "orange" | "red", pick: number): LeafKind {
  if (variant !== "green") return variant === "gold" ? "yellow" : variant;
  const known = (T.genusLeaf as Readonly<Record<string, LeafKind>>)[genus ?? ""];
  return known ?? (genus ? "beech" : pick < 0.34 ? "oak" : pick < 0.62 ? "maple" : pick < 0.9 ? "beech" : "heart");
}

/** Pure: instance colors for real leaves: a slight tint per tree, and the leaf kind with the crown's fullness in alpha. */
export function leafColors<T extends { x: number; z: number; genus?: string }>(
  trees: readonly T[],
  variant: Parameters<typeof leafKind>[1] | ((t: T) => Parameters<typeof leafKind>[1]),
  fullness: (t: T) => number,
): Float32Array {
  const c = new Float32Array(trees.length * 4);
  trees.forEach((t, i) => {
    const seed = Math.round(t.x * 13 + t.z * 7), light = 0.86 + 0.26 * rand01(seed, 1);
    const v = typeof variant === "function" ? variant(t) : variant;
    c.set([light * (0.88 + 0.26 * rand01(seed, 2)), light, light * (0.85 + 0.25 * rand01(seed, 3)), leafCode(leafKind(t.genus, v, rand01(seed, 4)), T.leastFull + (1 - T.leastFull) * fullness(t))], i * 4);
  });
  return c;
}

const norm = ([x, y, z]: P3): P3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Pure: one level of a tree as vertex data. wide and high: the size of the crown shape it stands in for, in unit-tree space. */
export function treeGeometry(model: TreeModel, level: number, wide: number, high: number, bark: readonly number[]) {
  const wood = model.wood[level]!, sprays = model.leaves[level]!, pos: number[] = [], nor: number[] = [], col: number[] = [], uv: number[] = [], at: number[] = [], to: number[] = [], idx: number[] = [];
  for (let i = 0; i < wood.pos.length; i += 3) {
    pos.push(wood.pos[i]! * wide, wood.pos[i + 1]! * high, -wood.pos[i + 2]! * wide);
    nor.push(wood.nor[i]!, wood.nor[i + 1]!, -wood.nor[i + 2]!);
    col.push(bark[0]!, bark[1]!, bark[2]!, 1); uv.push(0.25, 0.25); at.push(0, 0, 0, 0); to.push(0, 0, 0, 0);
  }
  for (const i of wood.idx) idx.push(i);
  const mid = [0, 1, 2].map((k) => sprays.reduce((a, l) => a + l.at[k]!, 0) / sprays.length) as P3, half = Math.max(...sprays.map((l) => Math.abs(l.at[1] - mid[1])));
  const grow = Math.sqrt(model.leaves[0]!.length / sprays.length) * (level ? S.farShrink : 1), rows = level ? 1 : 2, built = S.half * grow / S.castAt; // fewer sprays are larger ones
  sprays.forEach(({ at: p, open }, i) => {
    const r = (k: number): number => rand01(level * 100000 + i, k) * 2 - 1;
    const out = norm([(p[0] - mid[0]), (p[1] - mid[1]) / half * 0.8, (p[2] - mid[2])]);
    const up = norm([out[0] + r(1) * 0.7, out[1] * 0.5 + 0.15 + r(2) * 0.6, out[2] + r(3) * 0.7]); // the twig grows outward
    const across = norm(cross(up, norm([out[0] * 0.5 + r(4) * 0.8, 0.8 + r(5) * 0.5, out[2] * 0.5 + r(6) * 0.8]))); // leaves turn their faces to the light
    const tile = Math.floor(rand01(i, 7) * 4), flip = r(8) < 0 ? -1 : 1, base = pos.length / 3, x = p[0] * wide, y = p[1] * high, z = -p[2] * wide;
    for (let row = 0; row <= rows; row++) for (const side of [-1, 1]) {
      const v = row / rows * 2 - 1, droop = -0.22 * ((v + 1) / 2) ** 2; // the tip hangs a little
      const c = [0, 1, 2].map((k) => (across[k]! * side * flip + up[k]! * v + (k === 1 ? droop : 0)) * grow) as P3;
      c[2] = -c[2];
      pos.push(x + c[0] * built / grow, y + c[1] * built / grow / 2.6, z + c[2] * built / grow);
      nor.push(out[0], out[1] + 0.25, -out[2]);
      col.push(0.22, 0.4, 0.14, 0.5);
      uv.push((tile % 2 + (side + 1) / 2) / 2, ((tile >> 1) + (1 - (v + 1) / 2)) / 2);
      at.push(x, y, z, rand01(i, 9)); to.push(...c, Math.max(0.02, open));
    }
    for (let row = 0; row < rows; row++) { const b = base + row * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); }
  });
  return { pos, nor, col, uv, at, to, idx };
}

export function treeMesh(scene: Scene, name: string, mat: StandardMaterial, geometry: ReturnType<typeof treeGeometry>): Mesh {
  const mesh = new Mesh(name, scene), vd = new VertexData();
  vd.positions = geometry.pos; vd.normals = geometry.nor; vd.colors = geometry.col; vd.uvs = geometry.uv; vd.indices = geometry.idx;
  vd.applyToMesh(mesh);
  mesh.setVerticesBuffer(new VertexBuffer(scene.getEngine(), geometry.at, "hyLeafAt", false, false, 4));
  mesh.setVerticesBuffer(new VertexBuffer(scene.getEngine(), geometry.to, "hyLeafTo", false, false, 4));
  mesh.material = mat;
  return mesh;
}

/** The same tree for the shadow pass: only what that pass reads. */
export function treeCaster(scene: Scene, name: string, mat: StandardMaterial, geometry: ReturnType<typeof treeGeometry>): Mesh {
  const mesh = new Mesh(name, scene), vd = new VertexData(), firstLeaf = geometry.to.findIndex((v, i) => i % 4 === 3 && v > 0) >> 2;
  vd.positions = geometry.pos; vd.normals = geometry.nor;
  vd.indices = geometry.idx.filter((_, i) => { const v = geometry.idx[i - (i % 3)]!; return v < firstLeaf || geometry.at[v * 4 + 3]! < S.cast; }); // some sprays cast none, so sun flecks reach the ground
  vd.uvs = geometry.uv.map((v, i) => (i < firstLeaf * 2 ? (i % 2 ? T.solidTexel[1] : T.solidTexel[0]) : v)); // wood reads a spot of the cutout that is always leaf
  vd.applyToMesh(mesh);
  mesh.material = mat;
  mesh.layerMask = 0; // only the shadow render list can see it
  return mesh;
}

/** Shrubs are the model of a real one in the same place and size as the other styles' round ones. */
export async function shrubMeshes(scene: Scene, mat: StandardMaterial): Promise<Mesh[]> {
  const { shrub } = await treeModels();
  return [1, 2].map((level, i) => treeMesh(scene, `street_shrub_${i}_`, mat, treeGeometry(shrub, level, 0.52, 0.8, T.shrubBark)));
}
