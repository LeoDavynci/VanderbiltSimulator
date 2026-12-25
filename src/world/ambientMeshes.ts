import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, VertexBuffer, VertexData } from "@babylonjs/core";

type Rgb = readonly [number, number, number];

/** rgb null keeps the mesh's own vertex colors. */
function finish(m: Mesh, name: string, rgb: Rgb | null, scene: Scene): Mesh {
  if (rgb) {
    const c: number[] = [];
    for (let i = 0; i < m.getTotalVertices(); i++) c.push(rgb[0], rgb[1], rgb[2], 1);
    m.setVerticesData(VertexBuffer.ColorKind, c);
  }
  const mat = new StandardMaterial(name, scene);
  mat.specularColor = Color3.Black();
  mat.backFaceCulling = false;
  mat.twoSidedLighting = true;
  m.name = name;
  m.material = mat;
  m.isPickable = false;
  m.alwaysSelectAsActiveMesh = true; // matrices are rewritten each frame, skip bounds
  return m;
}

/** Everything ambient but the squirrels (squirrelMesh.ts). Bird is a V of two wings, flapped by scaling y. */
export function buildAmbientMeshes(scene: Scene) {
  const bird = new Mesh("bird", scene);
  const vd = new VertexData();
  vd.positions = [0, 0, 0.2, 0, 0, -0.2, -0.6, 0.25, 0, 0.6, 0.25, 0];
  vd.indices = [0, 1, 2, 0, 3, 1];
  vd.normals = [];
  VertexData.ComputeNormals(vd.positions, vd.indices, vd.normals);
  vd.applyToMesh(bird);
  // Flat pointed oval, length 1 along z: two arcs meeting in a tip at each end.
  const leaf = new Mesh("leaf", scene);
  const side = [-0.35, -0.15, 0.1, 0.32].map((z) => [0.3 * (1 - (2 * z) ** 2), z] as const);
  const rim = [[0, -0.5], ...side, [0, 0.5], ...[...side].reverse().map(([x, z]) => [-x, z] as const)] as const;
  const ld = new VertexData();
  ld.positions = rim.flatMap(([x, z]) => [x, 0, z]);
  ld.indices = rim.slice(2).flatMap((_, i) => [0, i + 1, i + 2]);
  ld.normals = rim.flatMap(() => [0, 1, 0]);
  ld.applyToMesh(leaf);
  return {
    rabbit: animal(scene, "rabbit"), owl: animal(scene, "owl"), falcon: animal(scene, "falcon"),
    bird: finish(bird, "ambientBird", [0.12, 0.12, 0.15], scene),
    leaf: finish(leaf, "ambientLeaf", [1, 1, 1], scene),
  };
}

// Low-poly animals facing +z. Bake the markings and silhouette into one mesh per species.
function animal(scene: Scene, species: "rabbit" | "owl" | "falcon"): Mesh {
  const parts: Mesh[] = [];
  const dark: Rgb = [0.055, 0.04, 0.035], cream: Rgb = [0.95, 0.86, 0.7];
  const coat: Rgb = species === "falcon" ? [0.23, 0.28, 0.36] : [0.49, 0.34, 0.23];
  function oval(color: Rgb, x: number, y: number, z: number, w: number, h: number, d: number, tilt = 0, sweep = 0) {
    const m = MeshBuilder.CreateSphere("part", { diameterX: w, diameterY: h, diameterZ: d, segments: 4 }, scene);
    m.position.set(x, y, z);
    m.rotation.set(0, sweep, tilt);
    m.setVerticesData(VertexBuffer.ColorKind, Array.from({ length: m.getTotalVertices() }, () => [...color, 1]).flat());
    parts.push(m);
  }
  if (species === "rabbit") {
    oval(coat, 0, 0.165, 0, 0.27, 0.28, 0.44);
    oval(cream, 0, 0.16, -0.22, 0.12, 0.12, 0.12);
    oval(coat, 0, 0.27, 0.17, 0.21, 0.2, 0.2);
    oval(dark, 0, 0.25, 0.27, 0.035, 0.024, 0.02);
    for (const i of [-1, 1]) {
      oval(coat, i * 0.073, 0.43, 0.14, 0.065, 0.25, 0.055, -i * 0.24);
      oval([0.84, 0.56, 0.49], i * 0.073, 0.43, 0.162, 0.037, 0.19, 0.02, -i * 0.24);
      oval(dark, i * 0.074, 0.29, 0.235, 0.034, 0.034, 0.034);
      oval(coat, i * 0.095, 0.115, -0.095, 0.14, 0.23, 0.23);
      oval(cream, i * 0.064, 0.044, 0.145, 0.075, 0.086, 0.15);
    }
  } else {
    const owl = species === "owl";
    oval(coat, 0, 0, 0, 0.23, 0.22, 0.55);
    oval(cream, 0, -0.066, 0.05, 0.19, 0.13, 0.39);
    oval(coat, 0, 0, -0.28, 0.23, 0.045, 0.31);
    oval(coat, 0, 0.04, 0.22, owl ? 0.3 : 0.18, owl ? 0.27 : 0.17, 0.2);
    oval([0.94, 0.61, 0.14], 0, 0, 0.32, 0.055, 0.075, 0.09);
    for (const i of [-1, 1]) {
      oval(coat, 0.33 * i, 0.04, 0, 0.68, 0.085, owl ? 0.36 : 0.22, i * 0.12, i * 0.12);
      oval(dark, 0.62 * i, 0.07, -0.095, 0.38, 0.045, owl ? 0.26 : 0.11, -i * 0.1, i * 0.5);
      if (owl) oval(cream, i * 0.065, 0.05, 0.305, 0.14, 0.15, 0.04);
      oval(dark, i * 0.06, 0.055, owl ? 0.325 : 0.29, 0.044, 0.044, 0.044);
    }
  }
  return finish(Mesh.MergeMeshes(parts, true)!, species, null, scene);
}
