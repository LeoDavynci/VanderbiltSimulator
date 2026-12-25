import { Color3, Mesh, MeshBuilder, StandardMaterial, Vector3, VertexBuffer, VertexData, type Scene } from "@babylonjs/core";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";

// "Ascension" on the stair drum of the Stevenson library court (IMG_5734): a bronze ring, an open dome on curved legs, one figure
// crouched under it and one kneeling on top with its head bowed. The figures are plain, stylized casts with no faces. In metres:
// y up from the drum, z to the south (-u) and x to the bridge (west). The crouched figure faces the bridge, the kneeling one turns toward it.
type Ring = readonly [number, number, number, number];

const A = CONFIG.ascensionStatue;

/** Pure: how far down the dome (0 crown, 1 ring) the bronze reaches at a turn t of 0 to 1. Legs run to the ring, arches stop short. */
export function domeReach(t: number): number {
  const { legs, open, arch } = A.dome;
  const x = Math.abs(((t * legs) % 1) * 2 - 1) / open; // 0 at the middle of an arch, 1 at the edge of a leg
  return x >= 1 ? 1 : 1 - arch * Math.sqrt(1 - x * x);
}

function dome(scene: Scene): Mesh {
  const { radius, height, columns, rows } = A.dome;
  const positions: number[] = [], indices: number[] = [], normals: number[] = [];
  for (let i = 0; i <= columns; i++) {
    const turn = i / columns, a = turn * Math.PI * 2, reach = domeReach(turn);
    for (let j = 0; j <= rows; j++) {
      const f = (reach * j * Math.PI) / (2 * rows);
      positions.push(radius * Math.sin(f) * Math.sin(a), A.ring.height * 0.5 + height * Math.cos(f), radius * Math.sin(f) * Math.cos(a));
      if (i < columns && j < rows) {
        const p = i * (rows + 1) + j, q = p + rows + 1;
        indices.push(p, p + 1, q, q, p + 1, q + 1);
      }
    }
  }
  VertexData.ComputeNormals(positions, indices, normals);
  const mesh = new Mesh("cast", scene), data = new VertexData();
  Object.assign(data, { positions, indices, normals, uvs: new Array<number>((positions.length / 3) * 2).fill(0) });
  data.applyToMesh(mesh);
  return mesh;
}

export function loadAscensionStatue(scene: Scene): Mesh {
  const pieces: Mesh[] = [dome(scene)];
  let turn = 0; // which way the figure being cast faces, from z toward x
  const facing = (x: number, y: number, z: number): Vector3 => new Vector3(x * Math.cos(turn) + z * Math.sin(turn), y, z * Math.cos(turn) - x * Math.sin(turn));
  const cast = (lift: number, ...rings: Ring[]): void => {
    pieces.push(MeshBuilder.CreateTube("cast", { path: rings.map(([x, y, z]) => facing(x, y + lift, z)), radiusFunction: (i) => rings[i]![3], tessellation: 10, cap: Mesh.CAP_ALL }, scene));
  };
  const oval = (x: number, y: number, z: number, w: number, h: number, d: number): void => {
    const shape = MeshBuilder.CreateSphere("cast", { segments: 6, diameterX: w, diameterY: h, diameterZ: d }, scene);
    shape.position.copyFrom(facing(x, y, z));
    shape.rotation.y = turn;
    shape.bakeCurrentTransformIntoVertices();
    pieces.push(shape);
  };
  const { inner, outer, height } = A.ring;
  const profile = [[inner, 0], [outer, 0], [outer, height], [inner, height * 0.85], [inner, 0]].map(([x, y]) => new Vector3(x, y, 0));
  pieces.push(MeshBuilder.CreateLathe("cast", { shape: profile, tessellation: 40, closed: true }, scene));

  // Kneeling figure: sits on its heels, back curved forward, head bowed, arms down in front.
  turn = A.turn;
  const top = A.dome.height + height * 0.5 - 0.04;
  cast(top, [0, 0.17, -0.2, 0.12], [0, 0.26, -0.18, 0.145], [0, 0.42, -0.12, 0.115], [0, 0.58, -0.03, 0.14], [0, 0.68, 0.06, 0.12], [0, 0.73, 0.12, 0.06]);
  cast(top, [0, 0.72, 0.1, 0.05], [0, 0.76, 0.19, 0.048]);
  oval(0, top + 0.76, 0.27, 0.16, 0.18, 0.21);
  for (const s of [-1, 1]) {
    cast(top, [s * 0.09, 0.18, -0.16, 0.09], [s * 0.15, 0.13, 0.05, 0.08], [s * 0.17, 0.07, 0.24, 0.06]); // thigh
    cast(top, [s * 0.17, 0.05, 0.24, 0.055], [s * 0.15, 0.045, 0.02, 0.052], [s * 0.13, 0.04, -0.26, 0.04], [s * 0.13, 0.03, -0.38, 0.032]); // shin and foot
    cast(top, [s * 0.1, 0.68, 0.05, 0.065], [s * 0.2, 0.63, 0.08, 0.06], [s * 0.21, 0.44, 0.2, 0.046], [s * 0.14, 0.26, 0.33, 0.034], [s * 0.1, 0.2, 0.37, 0.036]); // arm and hand
  }
  // Crouched figure on hands and knees inside the dome.
  turn = Math.PI / 2;
  const low = 0.02;
  cast(low, [0, 0.3, -0.36, 0.11], [0, 0.36, -0.24, 0.125], [0, 0.42, -0.04, 0.11], [0, 0.42, 0.16, 0.12], [0, 0.36, 0.27, 0.07]);
  oval(0, low + 0.27, 0.36, 0.15, 0.2, 0.17);
  for (const s of [-1, 1]) {
    cast(low, [s * 0.1, 0.3, -0.34, 0.08], [s * 0.14, 0.14, -0.2, 0.065], [s * 0.15, 0.04, -0.12, 0.05]);
    cast(low, [s * 0.15, 0.04, -0.12, 0.048], [s * 0.15, 0.04, -0.5, 0.034]);
    cast(low, [s * 0.12, 0.4, 0.16, 0.06], [s * 0.2, 0.22, 0.26, 0.044], [s * 0.2, 0.04, 0.38, 0.036]);
  }

  const mesh = Mesh.MergeMeshes(pieces, true, true)!;
  mesh.name = "ascensionStatue";
  // Patina gathers on the faces that catch rain.
  const pos = mesh.getVerticesData(VertexBuffer.PositionKind)!, normal = mesh.getVerticesData(VertexBuffer.NormalKind)!, colors: number[] = [];
  for (let i = 0; i < pos.length; i += 3) {
    const fleck = Math.sin(19 * pos[i]! + 7 * pos[i + 1]!) * Math.sin(23 * pos[i + 2]! - 11 * pos[i + 1]!);
    const t = Math.min(1, Math.max(0, 0.3 + 0.35 * normal[i + 1]! + 0.3 * fleck));
    for (let k = 0; k < 3; k++) colors.push(A.bronze[k]! + (A.patina[k]! - A.bronze[k]!) * t);
    colors.push(1);
  }
  mesh.setVerticesData(VertexBuffer.ColorKind, colors);
  const [x, z] = gridPoint(A.grid, A.u, A.w), [fx, fz] = gridPoint(A.grid, -1, 0);
  mesh.position.set(x, A.y, z);
  mesh.rotation.y = Math.atan2(fx, fz);
  const mat = new StandardMaterial("ascensionBronze", scene);
  mat.specularColor = new Color3(...A.specular);
  mat.specularPower = A.power;
  mat.backFaceCulling = false; // the dome is a single skin, seen from inside through its arches
  mat.twoSidedLighting = true;
  mesh.material = mat;
  mesh.freezeWorldMatrix();
  return mesh;
}
