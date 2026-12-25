// Bronze seated figure on the lower quad of The Ingram Commons, in an armchair with one leg over the other and a hand at the chin (the
// August 2026 photo in the private reference folder). An original, stylized figure built from lathe tubes, ovals and boxes, with no face
// or likeness, merged into one mesh. Profiles are in metres: y up from the plinth top, z toward the front.
import { Color3, Mesh, MeshBuilder, StandardMaterial, Vector3, type Scene } from "@babylonjs/core";
import { HANK_BASE } from "../../shared/commonsCuts";
import { STATUE, STATUE_PLINTH, UPPER_WALK } from "../../shared/commonsGrounds";
import { CONFIG } from "../core/config";
import type { Colliders } from "../props/colliders";

type Ring = readonly [number, number, number, number];
type P3 = readonly [number, number, number];

const LIMBS: readonly (readonly Ring[])[] = [
  [[0, 0.52, -0.14, 0.19], [0, 0.66, -0.13, 0.175], [0.01, 0.86, -0.1, 0.17], [0.02, 1.02, -0.05, 0.18], [0.02, 1.13, -0.02, 0.15], [0.02, 1.18, 0, 0.08]], // jacket
  [[0.02, 1.16, 0, 0.055], [0.03, 1.27, 0.035, 0.05]], // neck
  [[-0.1, 0.54, -0.08, 0.115], [-0.1, 0.55, 0.2, 0.1], [-0.09, 0.53, 0.4, 0.085], [-0.08, 0.3, 0.42, 0.07], [-0.07, 0.07, 0.4, 0.05]], // standing leg
  [[0.1, 0.56, -0.08, 0.115], [0.08, 0.66, 0.2, 0.105], [0.02, 0.7, 0.42, 0.09], [-0.12, 0.5, 0.53, 0.07], [-0.22, 0.3, 0.6, 0.05]], // crossed leg
  [[-0.07, 0.05, 0.38, 0.045], [-0.07, 0.035, 0.5, 0.05], [-0.07, 0.03, 0.62, 0.028]], // shoes
  [[-0.22, 0.28, 0.58, 0.045], [-0.27, 0.23, 0.68, 0.05], [-0.31, 0.2, 0.78, 0.028]],
  [[0.2, 1.08, -0.03, 0.085], [0.24, 0.9, 0.12, 0.07], [0.14, 0.78, 0.29, 0.065], [0.09, 0.98, 0.24, 0.052], [0.06, 1.17, 0.17, 0.036]], // arm to the chin
  [[-0.18, 1.08, -0.03, 0.085], [-0.3, 0.9, 0.03, 0.07], [-0.33, 0.77, 0.12, 0.065], [-0.24, 0.72, 0.3, 0.05], [-0.14, 0.73, 0.38, 0.036]], // arm along the chair
];
const OVALS: readonly { at: P3; size: P3 }[] = [
  { at: [0.02, 1.1, -0.03], size: [0.5, 0.17, 0.27] }, { at: [0.035, 1.385, 0.055], size: [0.175, 0.235, 0.2] },
  { at: [0.035, 1.43, 0.02], size: [0.245, 0.22, 0.25] }, // short full hair
  { at: [0.055, 1.24, 0.15], size: [0.08, 0.1, 0.08] }, { at: [-0.12, 0.735, 0.4], size: [0.08, 0.06, 0.11] },
];
/** Chair and base: centre, size, tilt about the side axis in radians. */
const BOXES: readonly { at: P3; size: P3; tilt?: number }[] = [
  { at: [0, 0.4, 0], size: [0.68, 0.14, 0.64] }, { at: [0, 0.84, -0.34], size: [0.66, 0.84, 0.09], tilt: -0.12 },
  ...[-1, 1].flatMap((s) => [
    { at: [s * 0.29, 0.16, 0.26] as P3, size: [0.065, 0.34, 0.065] as P3 }, { at: [s * 0.29, 0.16, -0.27] as P3, size: [0.065, 0.34, 0.065] as P3, tilt: 0.12 },
    { at: [s * 0.33, 0.68, 0] as P3, size: [0.075, 0.05, 0.56] as P3 }, { at: [s * 0.33, 0.56, 0.22] as P3, size: [0.06, 0.24, 0.07] as P3 },
    { at: [s * 0.29, 0.12, 0] as P3, size: [0.035, 0.035, 0.5] as P3 },
  ]),
];

export function loadIngramStatue(scene: Scene, colliders?: Colliders): Mesh {
  const S = CONFIG.ingramStatue, pieces: Mesh[] = [];
  for (const rings of LIMBS) {
    pieces.push(MeshBuilder.CreateTube("cast", { path: rings.map(([a, b, c]) => new Vector3(a, b, c)), radiusFunction: (i) => rings[i]![3], tessellation: S.sides, cap: Mesh.CAP_ALL }, scene));
  }
  for (const { at, size } of OVALS) {
    const shape = MeshBuilder.CreateSphere("cast", { segments: 6, diameterX: size[0], diameterY: size[1], diameterZ: size[2] }, scene);
    shape.position.set(...at);
    pieces.push(shape);
  }
  const [bw, bh, bd] = S.base;
  for (const { at, size, tilt = 0 } of [...BOXES, { at: [0, -bh / 2, 0.08] as P3, size: [bw, bh, bd] as P3 }]) {
    const part = MeshBuilder.CreateBox("cast", { width: size[0], height: size[1], depth: size[2] }, scene);
    part.position.set(...at);
    part.rotation.x = tilt;
    pieces.push(part);
  }
  const mesh = Mesh.MergeMeshes(pieces, true, true)!;
  mesh.name = "ingramStatue";
  mesh.scaling.setAll(S.scale);
  const y0 = HANK_BASE + UPPER_WALK, foot = y0 + STATUE_PLINTH;
  mesh.position.set(STATUE.x, foot + bh * S.scale, STATUE.z);
  mesh.rotation.y = Math.PI; // local +z looks south, away from the Commons Center
  const mat = new StandardMaterial("ingramBronze", scene);
  mat.diffuseColor = new Color3(...S.color);
  mat.specularColor = new Color3(...S.specular);
  mat.specularPower = S.power;
  mesh.material = mat;
  mesh.freezeWorldMatrix();
  colliders?.add({ x: STATUE.x, z: STATUE.z, r: S.collisionR, y0, h: STATUE_PLINTH + 1.7 });
  return mesh;
}
