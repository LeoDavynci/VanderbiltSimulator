// Rare roaming Mr. C mascot NPC: rolls a 10% spawn chance once per play session/load once gameplay starts,
// shows a brief toast hint when spawned nearby, strolls the sidewalk graph, and pops a comedic line when approached.
import { Color3, DynamicTexture, Mesh, MeshBuilder, StandardMaterial, type Scene, type TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { barkAlpha } from "../npc/barkMath";
import { pickChancellorSpawnNode, rollChancellorSpawn } from "../npc/chancellorMath";
import { MR_C_HINT_BODY, MR_C_HINT_TITLE, MR_C_LINES, pickMrCLine } from "../npc/mrCMath";
import { Wanderer } from "../npc/wanderMath";
import { Avatar, geoMesh, merge, paint, vertexColorMaterial } from "../player/avatar";
import { advancePhase, avatarPose, strideLen } from "../player/avatarAnim";
import type { Bone } from "../player/bodyShapes";
import { mrCParts } from "../player/mrCShape";
import type { Graph } from "../props/sidewalkGraph";
import { disposeTag, makeNameTag, placeTag } from "./nameTag";

const K = CONFIG.mrC;
const MESH_NAME: Record<Bone, string> = {
  torso: "mrCTorso", head: "mrCHead", upperArm: "mrCUpperArm",
  forearm: "mrCForearm", thigh: "mrCThigh", shin: "mrCShin", foot: "mrCFoot",
};

interface Bubble { mesh: Mesh; tex: DynamicTexture; mat: StandardMaterial; born: number; active: boolean }

export class MrC implements System {
  private rolled = false;
  private avatar: Avatar | null = null;
  private tag: Mesh | null = null;
  private bubble: Bubble | null = null;
  private wanderer: Wanderer | null = null;
  private time = 0;
  private phase = 0;
  private lastGreet = -Infinity;
  private lastLine = -1;

  constructor(
    private scene: Scene,
    private events: EventBus,
    private heightAt: (x: number, z: number) => number,
    private player: () => { x: number; z: number },
    private isPlaying: () => boolean,
    private graph: Graph,
  ) {}

  get spawned(): boolean { return this.avatar !== null; }
  get position(): { x: number; z: number; yaw: number } | null {
    return this.wanderer ? { x: this.wanderer.x, z: this.wanderer.z, yaw: this.wanderer.yaw } : null;
  }

  private buildAvatar(): Avatar {
    const av = new Avatar(this.scene, undefined, false);
    av.root.name = "mrCAvatar";
    av.root.scaling.setAll(K.heightScale);
    const mat = vertexColorMaterial(this.scene, "mrCMat");
    const parts = mrCParts();
    const attach = (meshes: Mesh[], name: string, parent: TransformNode): void => {
      if (!meshes.length) return;
      const m = merge(meshes, name, mat);
      m.parent = parent;
      m.layerMask = CONFIG.render.sharedLayerMask | CONFIG.render.streetlightReceiverMask;
      av.meshes.push(m);
    };
    for (const bone of Object.keys(MESH_NAME) as Bone[]) {
      for (const [side, parent] of av.bones[bone].entries()) {
        const meshes = parts
          .filter((p) => p.bone === bone && (p.side === undefined || p.side === side))
          .map((p) => paint(geoMesh(this.scene, `mrc.${p.key}`, p.geo), p.color, 0, 0, 0, true));
        attach(meshes, MESH_NAME[bone], parent);
      }
    }
    return av;
  }

  private makeBubble(): Bubble {
    const tex = new DynamicTexture("mrCBarkTex", { width: 768, height: 128 }, this.scene, true);
    tex.hasAlpha = true;
    const mat = new StandardMaterial("mrCBarkMat", this.scene);
    mat.diffuseTexture = tex;
    mat.emissiveColor = Color3.White();
    mat.disableLighting = true;
    mat.useAlphaFromDiffuseTexture = true;
    mat.backFaceCulling = false;
    const mesh = MeshBuilder.CreatePlane("mrCBark", { width: K.barkWidth, height: K.barkWidth / 6 }, this.scene);
    mesh.material = mat;
    mesh.billboardMode = Mesh.BILLBOARDMODE_ALL;
    mesh.isPickable = false;
    mesh.layerMask = CONFIG.render.sharedLayerMask;
    mesh.setEnabled(false);
    return { mesh, tex, mat, born: 0, active: false };
  }

  private showLine(text: string): void {
    if (!this.bubble) this.bubble = this.makeBubble();
    const { tex, mesh } = this.bubble;
    const ctx = tex.getContext() as CanvasRenderingContext2D;
    ctx.clearRect(0, 0, 768, 128);
    let size = 40;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (ctx.font = `bold ${size}px Barlow, sans-serif`; ctx.measureText(text).width > 690 && size > 20; ctx.font = `bold ${size}px Barlow, sans-serif`) size -= 2;
    const w = ctx.measureText(text).width + 44, h = size + 24;
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "rgba(18, 18, 22, 0.82)";
    ctx.beginPath();
    ctx.roundRect(384 - w / 2, 64 - h / 2, w, h, h / 2);
    ctx.fill();
    ctx.shadowColor = "rgba(0,0,0,0.85)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetX = 2;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = "#f2c64d";
    ctx.fillText(text, 384, 66);
    tex.update();
    this.bubble.born = this.time;
    this.bubble.active = true;
    mesh.setEnabled(true);
  }

  spawnAt(x: number, z: number, yaw = 0, emitHint = true): void {
    this.clear();
    this.avatar = this.buildAvatar();
    this.tag = makeNameTag(this.scene, "mrC", "Mr. C");
    this.wanderer = new Wanderer(x, z, yaw, this.graph, K.wander);
    this.rolled = true;
    if (emitHint) this.events.emit("toast", { title: MR_C_HINT_TITLE, body: MR_C_HINT_BODY });
  }

  greetNow(index?: number): void {
    if (!this.avatar) return;
    const i = index !== undefined ? index % MR_C_LINES.length : pickMrCLine(Math.random, this.lastLine);
    this.lastLine = i;
    this.lastGreet = this.time;
    this.showLine(MR_C_LINES[i]!);
  }

  private trySpawn(): void {
    this.rolled = true;
    if (!rollChancellorSpawn(K.spawnChance, Math.random)) return;
    const p = this.player();
    const node = pickChancellorSpawnNode(this.graph, p.x, p.z, K.spawnMinM, K.spawnMaxM, Math.random);
    if (node === null) return;
    const x = this.graph.xs[node]!, z = this.graph.zs[node]!;
    const yaw = Math.atan2(p.x - x, p.z - z);
    this.spawnAt(x, z, yaw, true);
  }

  clear(): void {
    this.avatar?.dispose();
    this.avatar = null;
    if (this.tag) disposeTag(this.tag);
    this.tag = null;
    if (this.bubble) {
      this.bubble.mesh.dispose();
      this.bubble.mat.dispose();
      this.bubble.tex.dispose();
      this.bubble = null;
    }
    this.wanderer = null;
  }

  update(dt: number): void {
    this.time += dt;
    if (!this.rolled && this.isPlaying()) this.trySpawn();
    const av = this.avatar, w = this.wanderer;
    if (!av || !w) return;
    w.step(dt);
    const p = this.player();
    const d = Math.hypot(w.x - p.x, w.z - p.z);
    if (d > K.showRange) {
      av.setVisible(false);
      this.tag?.setEnabled(false);
      this.bubble?.mesh.setEnabled(false);
      return;
    }
    const y = this.heightAt(w.x, w.z);
    this.phase = advancePhase(this.phase, w.speed, dt, strideLen(w.speed));
    av.apply(avatarPose({
      mode: "walk", speed: w.speed, grounded: true, vy: 0, slide: false, ride: null,
      phase: this.phase, time: this.time, climbT: 0, stride: strideLen(w.speed), scale: K.heightScale,
    }), w.speed > 0.1 ? 0 : dt);
    av.place(w.x, y, w.z, w.yaw);
    av.setVisible(true);
    const headTopY = y + CONFIG.student.height * K.heightScale;
    if (this.tag) placeTag(this.scene, this.tag, w.x, headTopY + K.tagLift, w.z);
    if (d < K.greetM && this.isPlaying() && this.time - this.lastGreet >= K.greetCooldownSec) {
      this.greetNow();
    }
    if (this.bubble?.active) {
      const age = this.time - this.bubble.born;
      if (age >= K.barkLifeSec) {
        this.bubble.active = false;
        this.bubble.mesh.setEnabled(false);
      } else {
        this.bubble.mesh.position.set(w.x, headTopY + K.barkLift + K.barkRise * age, w.z);
        this.bubble.mesh.visibility = barkAlpha(age, K.barkLifeSec, CONFIG.crowd.barks.fadeIn, CONFIG.crowd.barks.fadeOut);
        this.bubble.mesh.setEnabled(true);
      }
    }
  }
}
