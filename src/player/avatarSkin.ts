import { Bone, Matrix, Mesh, Skeleton, TransformNode, Vector3, VertexBuffer, type Scene, type StandardMaterial } from "@babylonjs/core";
import { CONFIG } from "../core/config";

/** Painted parts that follow one joint, each placed relative to it. */
export interface SkinGroup { joint: TransformNode; parts: Mesh[] }

/** Merges every part into one skinned mesh in root space, so a body is one draw call. The joint TransformNodes stay the pose
 * controls: each bone is linked to one. joints must be at rest (no rotation) and listed parents first. */
export function skinBody(scene: Scene, name: string, root: TransformNode, joints: readonly TransformNode[], groups: readonly SkinGroup[], mat: StandardMaterial): Mesh {
  const skeleton = new Skeleton(name, name, scene);
  skeleton.useTextureToStoreBoneMatrices = false; // a handful of bones fits in uniforms, with no texture per person
  const bones = new Map<TransformNode, Bone>(), rest = new Map<TransformNode, Vector3>();
  for (const j of joints) {
    const parent = j.parent as TransformNode;
    const bone = new Bone(j.name, skeleton, bones.get(parent) ?? null, Matrix.Translation(j.position.x, j.position.y, j.position.z));
    bone.linkTransformNode(j);
    bones.set(j, bone);
    rest.set(j, (rest.get(parent) ?? Vector3.Zero()).add(j.position));
  }
  const parts: Mesh[] = [], indices: number[] = [];
  for (const g of groups) for (const part of g.parts) {
    part.position.addInPlace(rest.get(g.joint)!);
    const index = skeleton.bones.indexOf(bones.get(g.joint)!);
    for (let i = part.getTotalVertices(); i > 0; i--) indices.push(index, 0, 0, 0);
    parts.push(part);
  }
  const m = Mesh.MergeMeshes(parts, true, true, undefined, false, false) as Mesh;
  m.name = name;
  m.material = mat;
  m.isPickable = false;
  m.checkCollisions = false;
  m.parent = root;
  m.setVerticesData(VertexBuffer.MatricesIndicesKind, indices);
  m.setVerticesData(VertexBuffer.MatricesWeightsKind, indices.map((_, i) => (i % 4 === 0 ? 1 : 0)));
  m.numBoneInfluencers = 1;
  m.skeleton = skeleton;
  // Culling uses the bind pose, so give it room for raised arms, flips and crawling.
  const r = CONFIG.avatar.skinReach;
  m.getBoundingInfo().reConstruct(new Vector3(-r.side, r.low, -r.side), new Vector3(r.side, r.high, r.side), m.getWorldMatrix());
  m.onDisposeObservable.add(() => skeleton.dispose());
  return m;
}
