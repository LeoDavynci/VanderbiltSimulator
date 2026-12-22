import { Bone, Matrix, Mesh, Skeleton, TransformNode, Vector3, VertexBuffer, type Scene, type StandardMaterial } from "@babylonjs/core";
import { CONFIG } from "../core/config";

/** For a part that follows more than its joint: up to four bones and weights for the vertex at v (root space). */
export type SkinBind = (v: Vector3, i: number) => [TransformNode, number][]; // i: the vertex's place in its part
/** Painted parts that follow one joint, each placed relative to it. */
export interface SkinGroup { joint: TransformNode; parts: Mesh[]; bind?: (part: Mesh) => SkinBind | undefined }
/** A soft bend: vertices of either joint share the two bones across band meters each side of the child joint, along axis toward dir. */
export interface SkinRamp { parent: TransformNode; child: TransformNode; axis: "y" | "z"; dir: 1 | -1; band: number }

/** Merges every part into one skinned mesh in root space, so a body is one draw call. The joint TransformNodes stay the pose
 * controls: each bone is linked to one. joints must be at rest (no rotation) and listed parents first. */
export function skinBody(scene: Scene, name: string, root: TransformNode, joints: readonly TransformNode[], groups: readonly SkinGroup[], ramps: readonly SkinRamp[], mat: StandardMaterial): Mesh {
  const skeleton = new Skeleton(name, name, scene);
  const bones = new Map<TransformNode, Bone>(), rest = new Map<TransformNode, Vector3>();
  for (const j of joints) {
    const parent = j.parent as TransformNode;
    const bone = new Bone(j.name, skeleton, bones.get(parent) ?? null, Matrix.Translation(j.position.x, j.position.y, j.position.z));
    bone.linkTransformNode(j);
    bones.set(j, bone);
    rest.set(j, (rest.get(parent) ?? Vector3.Zero()).add(j.position));
  }
  const index = (j: TransformNode): number => skeleton.bones.indexOf(bones.get(j)!);
  const parts: Mesh[] = [], owner: TransformNode[] = [], binds: ([SkinBind, number] | undefined)[] = [];
  for (const g of groups) for (const part of g.parts) {
    const bind = g.bind?.(part);
    part.position.addInPlace(rest.get(g.joint)!);
    for (let i = 0; i < part.getTotalVertices(); i++) { owner.push(g.joint); binds.push(bind && [bind, i]); }
    parts.push(part);
  }
  const m = Mesh.MergeMeshes(parts, true, true, undefined, false, false) as Mesh;
  const positions = m.getVerticesData(VertexBuffer.PositionKind)!, indices: number[] = [], weights: number[] = [];
  owner.forEach((joint, v) => {
    const bind = binds[v];
    if (bind) {
      const list = bind[0](Vector3.FromArray(positions, v * 3), bind[1]);
      for (let k = 0; k < 4; k++) { indices.push(list[k] ? index(list[k]![0]) : 0); weights.push(list[k]?.[1] ?? 0); }
      return;
    }
    const ramp = ramps.find((r) => r.parent === joint || r.child === joint);
    if (!ramp) { indices.push(index(joint), 0, 0, 0); weights.push(1, 0, 0, 0); return; }
    const past = ramp.dir * (positions[v * 3 + (ramp.axis === "y" ? 1 : 2)]! - rest.get(ramp.child)![ramp.axis]);
    const w = Math.min(1, Math.max(0, 0.5 + past / (2 * ramp.band)));
    indices.push(index(ramp.parent), index(ramp.child), 0, 0);
    weights.push(1 - w, w, 0, 0);
  });
  m.name = name;
  m.material = mat;
  m.isPickable = false;
  m.checkCollisions = false;
  m.parent = root;
  m.setVerticesData(VertexBuffer.MatricesIndicesKind, indices);
  m.setVerticesData(VertexBuffer.MatricesWeightsKind, weights);
  m.numBoneInfluencers = 4;
  m.skeleton = skeleton;
  // Culling uses the bind pose, so give it room for raised arms, flips and crawling.
  const r = CONFIG.avatar.skinReach;
  m.getBoundingInfo().reConstruct(new Vector3(-r.side, r.low, -r.side), new Vector3(r.side, r.high, r.side), m.getWorldMatrix());
  m.onDisposeObservable.add(() => skeleton.dispose());
  return m;
}
