// The Hyper style's crowd: realistic bodies as thin instances of a few shared parts. Every person is one row of joint matrices in a
// texture that the vertex shader reads (Babylon's baked animation, written anew each frame), so limbs bend smoothly in one draw per part.
import { BakedVertexAnimationManager, Bone, Constants, Matrix, Mesh, RawTexture, Skeleton, VertexBuffer, VertexData, type Scene, type StandardMaterial } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { vertexColorMaterial, type Avatar } from "../player/avatar";
import type { Level } from "../player/bodyLod";
import { SHOES, type Look } from "../player/character";
import type { PersonMesh } from "../player/realBody";
import { BODY_JOINTS } from "../player/realBodyData";
import { lodMesh, lodWear } from "../player/realLod";
import { OWN_COLOR, WEAR } from "../world/personLook";
import type { ClothingColors } from "./peopleRenderer";

interface Part { mesh: Mesh; buf: Float32Array; colors: Float32Array; rows: Float32Array; count: number }
interface Person { levels: readonly { part: Part; color: readonly number[] }[][]; level: Level; live: boolean }
const N = BODY_JOINTS.length, WIDE = (N + 1) * 4, IDENTITY = Matrix.Identity().asArray();

/** A mesh of the given arrays, with what the person shader needs. */
export function personMesh(scene: Scene, name: string, g: PersonMesh, material: StandardMaterial, skinned: boolean): Mesh {
  const m = new Mesh(name, scene), d = new VertexData();
  d.positions = g.positions; d.normals = g.normals; d.colors = g.colors; d.indices = g.indices;
  if (skinned) { d.matricesIndices = g.joints; d.matricesWeights = g.weights; m.numBoneInfluencers = 4; }
  d.applyToMesh(m);
  m.setVerticesBuffer(new VertexBuffer(scene.getEngine(), g.wear, WEAR, false, false, 4));
  m.material = material;
  m.isPickable = false;
  m.layerMask = CONFIG.render.sharedLayerMask;
  return m;
}
export const crowdMaterial = (scene: Scene): StandardMaterial => { const m = vertexColorMaterial(scene, "realCrowd"); m.backFaceCulling = false; return m; };

export class RealCrowd {
  readonly parts: Part[] = [];
  private people: Person[];
  private rows: Float32Array;
  private texture: RawTexture;
  private skeleton: Skeleton;
  private manager: BakedVertexAnimationManager;
  private material: StandardMaterial;

  constructor(scene: Scene, looks: readonly Look[], colors?: readonly ClothingColors[]) {
    this.material = crowdMaterial(scene);
    const byKey = new Map<string, Part>(), wear = looks.map((l, i) => ([1, 2] as const).map((level) => lodWear(l, level).map((w) => {
      const slot = w.slot === "top" || w.slot === "bottom" ? w.slot : w.key.includes(`|${SHOES[l.shoes]!.id}|`) ? "shoe" : null;
      return { key: `${w.key}|${level}`, color: (slot && colors?.[i]?.[slot]) ?? w.color };
    }))), room = new Map<string, number>();
    for (const levels of wear) for (const list of levels) for (const { key } of list) room.set(key, (room.get(key) ?? 0) + 1);
    this.rows = new Float32Array(WIDE * 4 * looks.length);
    this.texture = RawTexture.CreateRGBATexture(this.rows, WIDE, looks.length, scene, false, false, Constants.TEXTURE_NEAREST_SAMPLINGMODE, Constants.TEXTURETYPE_FLOAT);
    this.texture.name = "crowdPoses";
    this.manager = new BakedVertexAnimationManager(scene);
    this.manager.texture = this.texture;
    this.skeleton = new Skeleton("crowdBones", "crowdBones", scene); // never posed: it only tells the shaders that these meshes have joints
    for (const n of BODY_JOINTS) new Bone(n, this.skeleton, null, Matrix.Identity());
    for (const [key, n] of room) {
      const at = key.lastIndexOf("|"), g = lodMesh(key.slice(0, at), +key.slice(at + 1) as Level);
      if (!g.indices.length) continue;
      const mesh = personMesh(scene, `crowd_real_${key}`, g, this.material, true), part: Part = { mesh, buf: new Float32Array(n * 16), colors: new Float32Array(n * 4), rows: new Float32Array(n * 4), count: 0 };
      for (let i = 0; i < n; i++) part.buf.set(IDENTITY, i * 16);
      mesh.skeleton = this.skeleton;
      mesh.bakedVertexAnimationManager = this.manager;
      mesh.thinInstanceSetBuffer("matrix", part.buf, 16, true);
      mesh.thinInstanceSetBuffer("color", part.colors, 4, false);
      mesh.thinInstanceSetBuffer("bakedVertexAnimationSettingsInstanced", part.rows, 4, false);
      mesh.thinInstanceCount = 0;
      mesh.isVisible = false;
      mesh.alwaysSelectAsActiveMesh = true;
      byKey.set(key, part);
      this.parts.push(part);
    }
    this.people = wear.map((levels) => ({ level: 2 as Level, live: false, levels: levels.map((list) => list.flatMap(({ key, color }) => { const part = byKey.get(key); return part ? [{ part, color }] : []; })) }));
  }

  /** Person i stands as the rig does now. */
  write(i: number, level: Level, rig: Avatar): void {
    const who = this.people[i]!;
    who.level = level; who.live = true;
    rig.palette(this.rows, i * WIDE * 4);
  }
  hide(i: number): void { this.people[i]!.live = false; }

  flush(): void {
    for (const p of this.parts) p.count = 0;
    this.people.forEach((who, i) => {
      if (!who.live) return;
      for (const { part, color } of who.levels[who.level - 1]!) {
        const n = part.count++ * 4;
        part.colors[n] = color[0]!; part.colors[n + 1] = color[1]!; part.colors[n + 2] = color[2]!; part.colors[n + 3] = 1;
        part.rows[n] = part.rows[n + 1] = i; // first and last frame of its "animation": its own row
      }
    });
    let total = 0;
    for (const { mesh, count } of this.parts) {
      total += count;
      mesh.thinInstanceCount = count;
      mesh.isVisible = count > 0;
      if (!count) continue;
      mesh.thinInstanceBufferUpdated("color");
      mesh.thinInstanceBufferUpdated("bakedVertexAnimationSettingsInstanced");
    }
    if (total > 0) this.texture.update(this.rows);
  }

  dispose(): void { for (const { mesh } of this.parts) mesh.dispose(); this.manager.dispose(); this.texture.dispose(); this.skeleton.dispose(); this.material.dispose(); }
}

/** Several into one, each in its own color. */
export function joined(list: readonly { mesh: PersonMesh; color: readonly number[] }[]): PersonMesh {
  const cat = (pick: (m: PersonMesh) => Float32Array): Float32Array => { const all = list.map((l) => pick(l.mesh)), out = new Float32Array(all.reduce((n, a) => n + a.length, 0)); let at = 0; for (const a of all) { out.set(a, at); at += a.length; } return out; };
  const indices: number[] = [];
  let first = 0;
  for (const { mesh } of list) { for (const i of mesh.indices) indices.push(i + first); first += mesh.positions.length / 3; }
  const colors = cat((m) => m.colors);
  let v = 0;
  for (const { mesh, color } of list) for (let i = 0; i < mesh.wear.length; i += 4, v += 4) if (mesh.wear[i + 3]! < OWN_COLOR) for (let k = 0; k < 3; k++) colors[v + k]! *= color[k]!;
  return { positions: cat((m) => m.positions), normals: cat((m) => m.normals), colors, wear: cat((m) => m.wear), joints: cat((m) => m.joints), weights: cat((m) => m.weights), indices: Uint32Array.from(indices) };
}

/** The same mesh with the skin moved to a pose for good. */
export function posed(g: PersonMesh, palette: Float32Array): PersonMesh {
  const positions = new Float32Array(g.positions.length), normals = new Float32Array(g.normals.length);
  for (let v = 0; v < positions.length / 3; v++) for (let q = 0; q < 4; q++) {
    const w = g.weights[v * 4 + q]!, o = g.joints[v * 4 + q]! * 16;
    if (!w) continue;
    const [x, y, z] = [g.positions[v * 3]!, g.positions[v * 3 + 1]!, g.positions[v * 3 + 2]!], [a, b, c] = [g.normals[v * 3]!, g.normals[v * 3 + 1]!, g.normals[v * 3 + 2]!];
    for (let k = 0; k < 3; k++) {
      positions[v * 3 + k]! += w * (x * palette[o + k]! + y * palette[o + 4 + k]! + z * palette[o + 8 + k]! + palette[o + 12 + k]!);
      normals[v * 3 + k]! += w * (a * palette[o + k]! + b * palette[o + 4 + k]! + c * palette[o + 8 + k]!);
    }
  }
  return { ...g, positions, normals };
}
