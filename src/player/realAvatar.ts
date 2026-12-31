// The skinned mesh of a realistic body (Hyper style): the avatar's own joints plus real fingers, eyelids, eyes, jaw and lips.
import { Bone, Matrix, Mesh, Skeleton, TransformNode, Vector3, VertexBuffer, VertexData, type Scene, type StandardMaterial } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { FaceRig } from "./avatarFace";
import type { Look } from "./character";
import type { FacePose } from "./facePose";
import type { Finger } from "./hand";
import { BODY_JOINTS } from "./realBodyData";
import { composePerson, setOf, type PersonMesh } from "./realBody";
import { WEAR } from "../world/personLook";

const P = CONFIG.hyper.people;
/** A finger joint and its share of the pose's curl. */
export interface Knuckle { node: TransformNode; finger: Finger; share: number; thumb: boolean }
export interface RealJoints { get: (name: string) => TransformNode; knuckles: [Knuckle[], Knuckle[]]; twists: [TransformNode, TransformNode]; cup: TransformNode; toes: TransformNode[]; palette: (out: Float32Array, at: number) => void }
export interface RealRig extends RealJoints { mesh: Mesh; face: FaceRig }

const cache = new Map<string, PersonMesh>();
function meshFor(look: Look): PersonMesh {
  const key = JSON.stringify(look);
  let m = cache.get(key);
  if (m) cache.delete(key); else m = composePerson(look);
  cache.set(key, m);
  if (cache.size > P.cached) cache.delete(cache.keys().next().value!);
  return m;
}

/** nodes: the avatar's joints by the names of BODY_JOINTS, at rest. The ones it lacks are made here. */
export function realJoints(scene: Scene, root: TransformNode, nodes: Map<string, TransformNode>, look: Look): RealJoints {
  const at = setOf(look).joints, rest = new Map<TransformNode, Vector3>([[root, Vector3.Zero()]]);
  const restOf = (n: TransformNode): Vector3 => { let r = rest.get(n); if (!r) rest.set(n, (r = restOf(n.parent as TransformNode).add(n.position))); return r; };
  const make = (name: string, parent: string, p: Vector3): void => {
    const n = new TransformNode(`avatar_${name}`, scene), up = nodes.get(parent)!;
    n.parent = up;
    n.position.copyFrom(p.subtract(restOf(up)));
    nodes.set(name, n);
  };
  const V = (name: string): Vector3 => new Vector3(...at[name]!);
  const knuckles: [Knuckle[], Knuckle[]] = [[], []];
  (["L", "R"] as const).forEach((s, i) => {
    make(`twist${s}`, `elbow${s}`, restOf(nodes.get(`elbow${s}`)!).add(new Vector3(0, -0.13, 0)));
    for (const f of [1, 2, 3, 4, 5]) for (const k of [1, 2, 3]) {
      make(`finger${f}${k}${s}`, k === 1 ? `wrist${s}` : `finger${f}${k - 1}${s}`, V(`finger${f}${k}${s}`));
      knuckles[i]!.push({ node: nodes.get(`finger${f}${k}${s}`)!, finger: f === 1 ? "thumb" : f === 2 ? "index" : f === 3 ? "middle" : f === 4 ? "ring" : "pinky", share: (f === 1 ? P.thumbShare : P.fingerShare)[k - 1]!, thumb: f === 1 });
    }
    make(`toe${s}`, `foot${s}`, restOf(nodes.get(`foot${s}`)!).add(new Vector3(0, -0.06, 0.12)));
    for (const n of ["eye", "lid", "lidLow"]) make(`${n}${s}`, "head", V(`eye${s}`));
    for (const n of ["brow", "corner"]) make(`${n}${s}`, "head", V(`${n}${s}`));
  });
  make("jaw", "head", V("jaw"));
  make("lipUp", "head", V("lipUp"));
  make("cup", "elbowL", restOf(nodes.get("elbowL")!));

  const get = (n: string): TransformNode => nodes.get(n)!, bound = BODY_JOINTS.map((n) => ({ node: get(n), rest: restOf(get(n)) }));
  /** Writes what moves a resting body to where the joints are now, one matrix per joint of BODY_JOINTS. World matrices must be up to date. */
  const palette = (out: Float32Array, at: number): void => bound.forEach(({ node, rest: r }, i) => {
    const w = node.getWorldMatrix().m, o = at + i * 16;
    for (let k = 0; k < 12; k++) out[o + k] = w[k]!;
    for (let k = 0; k < 3; k++) out[o + 12 + k] = w[12 + k]! - r.x * w[k]! - r.y * w[4 + k]! - r.z * w[8 + k]!;
    out[o + 15] = 1;
  });
  return { get, knuckles, twists: [get("twistL"), get("twistR")], cup: get("cup"), toes: [get("toeL"), get("toeR")], palette };
}

/** The joints with the skinned body on them. */
export function realRig(scene: Scene, root: TransformNode, nodes: Map<string, TransformNode>, look: Look, mat: StandardMaterial): RealRig {
  const made = realJoints(scene, root, nodes, look);
  const skeleton = new Skeleton("avatarBodyMesh", "avatarBodyMesh", scene), bones = new Map<TransformNode, Bone>();
  for (const name of BODY_JOINTS) {
    const n = made.get(name), b = new Bone(name, skeleton, bones.get(n.parent as TransformNode) ?? null, Matrix.Translation(n.position.x, n.position.y, n.position.z));
    b.linkTransformNode(n);
    bones.set(n, b);
  }
  const g = meshFor(look), m = new Mesh("avatarBodyMesh", scene), data = new VertexData();
  data.positions = g.positions; data.normals = g.normals; data.colors = g.colors; data.indices = g.indices; data.matricesIndices = g.joints; data.matricesWeights = g.weights;
  data.applyToMesh(m);
  m.setVerticesBuffer(new VertexBuffer(scene.getEngine(), g.wear, WEAR, false, false, 4));
  m.material = mat;
  m.isPickable = false;
  m.checkCollisions = false;
  m.parent = root;
  m.numBoneInfluencers = 4;
  m.skeleton = skeleton;
  const r = CONFIG.avatar.skinReach;
  m.getBoundingInfo().reConstruct(new Vector3(-r.side, r.low, -r.side), new Vector3(r.side, r.high, r.side), m.getWorldMatrix());
  m.onDisposeObservable.add(() => skeleton.dispose());
  return { ...made, mesh: m, face: faceOf(made.get) };
}

const clamp1 = (x: number): number => Math.min(1, Math.max(-1, x));
function faceOf(get: (n: string) => TransformNode): FaceRig {
  const F = P.face, pair = (n: string): [TransformNode, TransformNode] => [get(`${n}L`), get(`${n}R`)];
  const eyes = pair("eye"), lids = pair("lid"), low = pair("lidLow"), brows = pair("brow"), corners = pair("corner"), jaw = get("jaw"), lip = get("lipUp");
  const joints = [...eyes, ...lids, ...low, ...brows, ...corners, jaw, lip], rest = joints.map((n) => n.position.clone());
  return {
    joints, mouth: null, bindFor: () => undefined,
    pose(f: FacePose): void {
      joints.forEach((n, i) => n.position.copyFrom(rest[i]!));
      const open = Math.max(0, clamp1(f.mouthOpen)), smile = clamp1(f.smile), wide = clamp1(f.mouthWide), look = -clamp1(f.gazeY) * F.gaze[1];
      for (const [i, side] of [[0, -1], [1, 1]] as const) {
        eyes[i].rotation.set(look, clamp1(f.gazeX) * F.gaze[0], 0);
        const shut = Math.min(1, Math.max(-0.35, f.eyeClose + Math.max(0, smile) * F.squint));
        lids[i].rotation.x = shut * F.lid + look * 0.6;
        low[i].rotation.x = -Math.max(0, shut) * F.lidLow + look * 0.3;
        brows[i].position.y += clamp1(i ? f.browR : f.browL) * F.browLift + clamp1(f.browInner) * F.browLift * 0.3;
        brows[i].rotation.z = -side * clamp1(f.browInner) * F.browTilt;
        corners[i].position.addInPlaceFromFloats(side * (Math.max(0, smile) * F.smile[0] + wide * F.wide), smile * F.smile[1] - open * F.open * 0.018, -Math.abs(smile) * F.smile[2]);
      }
      jaw.rotation.x = open * F.open;
      lip.position.y += open * F.lipLift;
    },
  };
}
