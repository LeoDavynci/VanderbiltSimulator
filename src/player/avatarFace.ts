// The moving parts of a face, as joints of the skinned body: two brows, two eyes, the lips in four quarters and a dark mouth behind
// them. Works on any head whose pieces are named brows, eyes and so on, so the special characters act too.
import { Mesh, TransformNode, Vector3, VertexBuffer, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { box, type Geo } from "./bodyShapes";
import type { SkinBind } from "./avatarSkin";
import type { FacePose } from "./facePose";

const F = CONFIG.avatar.face;
type Kind = "brow" | "eye" | "mouth";
const KIND: Readonly<Record<string, Kind>> = { brows: "brow", eyes: "eye", sclera: "eye", iris: "eye", pupil: "eye", upperLid: "eye", lips: "mouth", mouthOutline: "mouth", teeth: "mouth" };
export const MOUTH_COLOR = [0.16, 0.05, 0.05] as const;
/** The dark inside of the mouth, centered on its joint. */
export const MOUTH_GEO: Geo = box(0.022, 0.016, 0.002);

const clamp01 = (x: number): number => Math.min(1, Math.max(0, x));
const clamp1 = (x: number): number => Math.min(1, Math.max(-1, x));

export interface FaceRig {
  /** Every face joint, all children of the head. */
  joints: TransformNode[];
  /** How the vertices of a head part follow them, or undefined when the part does not move. */
  bindFor(part: Mesh): SkinBind | undefined;
  mouth: TransformNode | null;
  pose(face: FacePose): void;
}

/** parts are the head's meshes, still unplaced (vertices in head space). */
export function faceRig(scene: Scene, head: TransformNode, parts: readonly Mesh[]): FaceRig {
  const points: Record<Kind, Vector3[]> = { brow: [], eye: [], mouth: [] };
  const kindOf = (m: Mesh): Kind | undefined => KIND[m.name.split(".").pop()!];
  let front = -Infinity;
  for (const m of parts) {
    const kind = kindOf(m);
    if (!kind) continue;
    const p = m.getVerticesData(VertexBuffer.PositionKind)!;
    for (let i = 0; i < p.length; i += 3) points[kind].push(new Vector3(p[i]!, p[i + 1]!, p[i + 2]!));
    if (kind === "mouth") for (let i = 2; i < p.length; i += 3) front = Math.max(front, p[i]!);
  }
  const center = (list: Vector3[]): Vector3 => list.reduce((s, v) => s.addInPlace(v), Vector3.Zero()).scaleInPlace(1 / Math.max(1, list.length));
  const node = (name: string, at: Vector3): TransformNode => {
    const n = new TransformNode(name, scene);
    n.parent = head;
    n.position.copyFrom(at);
    return n;
  };
  // Pairs are [left (-x), right (+x)].
  const pair = (kind: "brow" | "eye") => points[kind].length
    ? [-1, 1].map((side) => node(`avatar_${kind}`, center(points[kind].filter((v) => v.x * side > 0)))) : [];
  const brows = pair("brow"), eyes = pair("eye");
  const at = center(points.mouth);
  at.x = 0;
  // Bigger mouths (the mascot's) move and open in proportion.
  const size = Math.max(1, points.mouth.reduce((w, v) => Math.max(w, 2 * Math.abs(v.x)), 0) / 0.038);
  // Upper left, upper right, lower left, lower right, all turning about the middle of the mouth.
  const lips = points.mouth.length ? [0, 1, 2, 3].map(() => node("avatar_lip", at)) : [];
  const bold = F.expressBold / (size * size); // a mascot's features are big already
  const mouth = lips.length ? node("avatar_mouth", new Vector3(0, at.y, front - 0.002)) : null;
  const joints = [...brows, ...eyes, ...lips, ...(mouth ? [mouth] : [])];
  const rest = joints.map((n) => n.position.clone());

  return {
    joints, mouth,
    bindFor(part) {
      const kind = kindOf(part);
      if (kind === "brow" && brows.length) return (v) => [[brows[v.x > 0 ? 1 : 0]!, 1]];
      if (kind === "eye" && eyes.length) return (v) => [[eyes[v.x > 0 ? 1 : 0]!, 1]];
      if (kind !== "mouth" || !lips.length) return undefined;
      // Whole triangles go to one lip (each has its own corners), so the two part cleanly and the dark inside shows between.
      const p = part.getVerticesData(VertexBuffer.PositionKind)!;
      return (v, i) => {
        const tri = 9 * Math.floor(i / 3), right = clamp01(0.5 + v.x / 0.008);
        const up = (p[tri + 1]! + p[tri + 4]! + p[tri + 7]!) / 3 > at.y ? 1 : 0;
        return [[lips[0]!, up * (1 - right)], [lips[1]!, up * right], [lips[2]!, (1 - up) * (1 - right)], [lips[3]!, (1 - up) * right]];
      };
    },
    pose(face) {
      const open = clamp01(face.mouthOpen), wide = 1 + clamp1(face.mouthWide) * F.widen, smile = clamp1(face.smile);
      joints.forEach((n, i) => n.position.copyFrom(rest[i]!));
      brows.forEach((n, i) => {
        const side = i === 0 ? -1 : 1;
        n.position.y += clamp1(i === 0 ? face.browL : face.browR) * F.browLift;
        n.rotation.z = -side * clamp1(face.browInner) * F.browTilt;
        n.scaling.y = 1 + Math.abs(clamp1(face.browInner)) * bold; // a feeling draws the line harder, so it reads from a few meters
      });
      for (const n of eyes) {
        n.position.x += clamp1(face.gazeX) * F.gaze;
        n.position.y += clamp1(face.gazeY) * F.gaze;
        n.scaling.y = 1 - Math.min(1, Math.max(-0.35, face.eyeClose)) * 0.88;
      }
      lips.forEach((n, i) => {
        const side = i % 2 === 0 ? -1 : 1, upper = i < 2;
        n.position.y += (upper ? open * F.upperLift : -open * F.jawDrop) * size;
        n.rotation.z = side * smile * F.smileAngle;
        n.scaling.set(wide * (1 + Math.abs(smile) * bold * 0.5), 1 + Math.abs(smile) * bold, 1);
      });
      if (mouth) {
        mouth.position.y -= open * F.jawDrop * size * 0.4;
        mouth.scaling.set(wide * size, Math.max(0.001, open * size), 1);
      }
    },
  };
}
