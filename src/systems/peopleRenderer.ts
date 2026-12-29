// Draws the crowd: one thin instanced mesh per shape, and each frame only the people who are live, at their distance level, packed
// to the front of the buffers. The crowd poses a rig and hands it over; positions are kept per person, so one updated every third
// frame is still drawn every frame.
import { Matrix, type Mesh, type Scene, type TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { geoMesh, paint, personMaterial, type Avatar } from "../player/avatar";
import { lodGeo, lodPieces, type Level } from "../player/bodyLod";
import { SIDED, slotColor, type Bone } from "../player/bodyShapes";
import type { Look, RGB } from "../player/character";
import { realPeople } from "../player/realBody";
import { isHyper } from "../world/hyperMaterial";
import { RealCrowd } from "./realCrowd";

export type ClothingColors = Partial<Record<"top" | "bottom" | "shoe", RGB>>;

interface Part { mesh: Mesh; buf: Float32Array; colors: Float32Array; count: number }
/** One worn shape: its host, its size on the joint, and which joint it follows. */
interface Entry { part: Part; local: Matrix; bone: Bone; side: number; color: readonly number[]; phone: boolean; umbrella: boolean }
interface Person { levels: readonly [Entry[], Entry[]]; level: Level; matrices: Float32Array; shown: Uint8Array; live: boolean }
/** Which of the things people hold up are up right now. */
export interface Holding { phone: boolean; umbrella: boolean }

/** Pure: the level for someone d meters from the camera. The band stops a person on the line from flickering between the two. */
export function levelAt(d: number, was: Level, near: number = CONFIG.crowd.lod.near): Level {
  const { band } = CONFIG.crowd.lod;
  return was === 1 ? (d > near + band ? 2 : 1) : d < near - band ? 1 : 2;
}

export class PeopleRenderer {
  readonly parts: Part[] = [];
  private people: Person[];
  private readonly material: ReturnType<typeof personMaterial>;
  /** The Hyper style draws bodies its own way and leaves only phones and umbrellas to this class. */
  private real: RealCrowd | null;

  /** umbrella says who owns one; the others are built without. */
  constructor(scene: Scene, looks: readonly Look[], umbrella: (i: number) => boolean, colors?: readonly ClothingColors[]) {
    this.real = realPeople() && isHyper(scene) ? new RealCrowd(scene, looks, colors) : null;
    this.material = personMaterial(scene, "crowd");
    const byKey = new Map<string, Part>(), room = new Map<string, number>();
    const built = looks.map((look, i) => ([1, 2] as const).map((level) => lodPieces(look, level)
      .filter((p) => (p.slot !== "umbrella" || umbrella(i)) && (!this.real || p.slot === "phone" || p.slot === "umbrella"))
      .flatMap((p) => {
        const override = p.slot === "top" || p.slot === "bottom" || p.slot === "shoe" ? colors?.[i]?.[p.slot] : undefined;
        const color = override ?? slotColor(look, p.slot);
        return (p.side !== undefined ? [p.side] : SIDED.has(p.bone) ? [0, 1] : [0]).map((side) => ({ p, side, color }));
      })));
    for (const levels of built) { // the most of each shape one person can wear, at either level
      const most = new Map<string, number>();
      for (const list of levels) {
        const n = new Map<string, number>();
        for (const { p } of list) n.set(p.key, (n.get(p.key) ?? 0) + 1);
        for (const [k, v] of n) most.set(k, Math.max(v, most.get(k) ?? 0));
      }
      for (const [k, v] of most) room.set(k, (room.get(k) ?? 0) + v);
    }
    for (const [key, n] of room) {
      const mesh = paint(geoMesh(scene, `crowd_${key}`, lodGeo(key)), [1, 1, 1], 0, 0, 0, true);
      mesh.material = this.material;
      mesh.isPickable = false;
      mesh.layerMask = CONFIG.render.sharedLayerMask;
      const part: Part = { mesh, buf: new Float32Array(n * 16), colors: new Float32Array(n * 4), count: 0 };
      mesh.thinInstanceSetBuffer("matrix", part.buf, 16, false);
      mesh.thinInstanceSetBuffer("color", part.colors, 4, false); // multiplies the baked shading
      mesh.thinInstanceCount = 0;
      mesh.isVisible = false; // Babylon draws an empty thin instance host as an ordinary mesh
      mesh.alwaysSelectAsActiveMesh = true;
      byKey.set(key, part);
      this.parts.push(part);
    }
    this.people = built.map((levels) => {
      const [a, b] = levels.map((list) => list.map(({ p, side, color }): Entry => ({ part: byKey.get(p.key)!, bone: p.bone, side, color,
        local: Matrix.Scaling(...p.scale).multiply(Matrix.Translation(...p.offset)), phone: p.slot === "phone", umbrella: p.slot === "umbrella" })));
      const most = Math.max(a!.length, b!.length);
      return { levels: [a!, b!] as const, level: 2 as Level, matrices: new Float32Array(most * 16), shown: new Uint8Array(most), live: false };
    });
  }

  level(i: number): Level { return this.people[i]!.level; }

  /** Takes person i's positions from a posed rig (world matrices up to date). onlyHeld: they are drawn by their own full body, so
   * only what they hold up, which that body does not carry, comes from here. */
  write(i: number, level: Level, rig: Avatar, held: Holding, onlyHeld = false): void {
    const who = this.people[i]!;
    who.level = level; who.live = true;
    if (this.real) { if (onlyHeld) this.real.hide(i); else this.real.write(i, level, rig); }
    who.levels[level - 1]!.forEach((e, at) => {
      const up = (!e.phone || held.phone) && (!e.umbrella || held.umbrella) && (!onlyHeld || e.phone || e.umbrella);
      who.shown[at] = up ? 1 : 0;
      if (up) e.local.multiplyToArray((rig.bones[e.bone][e.side] as TransformNode).getWorldMatrix(), who.matrices, at * 16);
    });
  }

  hide(i: number): void { this.people[i]!.live = false; this.real?.hide(i); }

  /** Once a frame: packs everyone shown into the hosts and uploads. */
  flush(): void {
    this.real?.flush();
    for (const part of this.parts) part.count = 0;
    for (const who of this.people) {
      if (!who.live) continue;
      const list = who.levels[who.level - 1]!;
      for (let at = 0; at < list.length; at++) {
        if (!who.shown[at]) continue;
        const e = list[at]!, part = e.part, n = part.count++, from = at * 16, to = n * 16;
        for (let k = 0; k < 16; k++) part.buf[to + k] = who.matrices[from + k]!;
        for (let k = 0; k < 3; k++) part.colors[n * 4 + k] = e.color[k]!;
        part.colors[n * 4 + 3] = 1;
      }
    }
    for (const { mesh, count } of this.parts) {
      mesh.thinInstanceCount = count;
      mesh.isVisible = count > 0;
      if (!count) continue;
      mesh.thinInstanceBufferUpdated("matrix");
      mesh.thinInstanceBufferUpdated("color");
    }
  }

  private get drawn(): readonly { mesh: Mesh; count: number }[] { return this.real ? [...this.parts, ...this.real.parts] : this.parts; }
  get triangles(): number { return this.drawn.reduce((n, p) => n + (p.mesh.getTotalIndices() / 3) * p.count, 0); }
  get drawCalls(): number { return this.drawn.filter((p) => p.count > 0).length; }

  dispose(): void { this.real?.dispose(); for (const { mesh } of this.parts) mesh.dispose(); this.material.dispose(); }
}
