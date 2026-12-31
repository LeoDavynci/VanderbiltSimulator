import { Color3, Mesh, MeshBuilder, Scene, StandardMaterial, Matrix } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { writeSave, type SaveData } from "../core/save";
import { formatTime } from "../modes/run";
import { inSphere, ringPoint, stepBall, wanderStep, type V3 } from "../modes/snow";
import type { Walker } from "../player/walker";

const C = CONFIG.snow;
const NPC_H = 1.7;

interface Npc { x: number; z: number; heading: number; jitter: number; jitterT: number; stun: number }
interface Ball { p: V3; v: V3; age: number; mesh: Mesh }

// H starts a 60 second snowball fight: wandering students (generic, harmless) get tagged with snowballs. Click or F throws.
// Comedy only: a hit makes the student spin and say nothing, no injuries. NPCs exist only while the fight runs.
export class SnowFight implements System {
  private npcs: Npc[] = [];
  private npcMesh: Mesh | null = null;
  private balls: Ball[] = [];
  private score = 0;
  private left = 0;
  private cooldown = 0;
  private active = false;
  private buf = new Float32Array(0);

  constructor(
    private scene: Scene, private events: EventBus, private input: Input, private walker: Walker,
    private save: SaveData, private heightAt: (x: number, z: number) => number,
  ) {
    events.on("modeStarted", ({ kind }) => { if (kind !== "snow" && this.active) this.end(false); });
  }

  get playing(): boolean { return this.active; }

  private start(): void {
    this.events.emit("modeStarted", { kind: "snow" });
    this.active = true;
    this.walker.mouseSwingBlocked = true;
    this.score = 0;
    this.left = C.durationSec;
    const p = this.walker.pose;
    this.npcs = Array.from({ length: C.npcCount }, () => {
      const r = ringPoint(p.x, p.z, C.ringMin, C.ringMax, Math.random(), Math.random());
      return { x: r.x, z: r.z, heading: Math.random() * 6.28, jitter: 0, jitterT: 0, stun: 0 };
    });
    // One body, thin instances for the crowd.
    const m = MeshBuilder.CreateCapsule("snowNpc", { height: NPC_H, radius: 0.3 }, this.scene);
    const mat = new StandardMaterial("snowNpc", this.scene);
    mat.diffuseColor = new Color3(0.35, 0.45, 0.85);
    m.material = mat;
    m.isPickable = false;
    m.alwaysSelectAsActiveMesh = true;
    this.buf = new Float32Array(16 * C.npcCount);
    m.thinInstanceSetBuffer("matrix", this.buf, 16, false);
    this.npcMesh = m;
    this.events.emit("toast", { title: "Snowball fight", body: "Click or F to throw. 60 seconds." });
  }

  private end(report: boolean): void {
    this.active = false;
    this.walker.mouseSwingBlocked = false;
    this.npcMesh?.dispose();
    this.npcMesh = null;
    for (const b of this.balls) b.mesh.dispose();
    this.balls = [];
    this.events.emit("modeStatus", { text: "" });
    if (!report) return;
    const best = this.save.bestSnowScore ?? 0;
    const isBest = this.score > best;
    if (isBest) { this.save.bestSnowScore = this.score; writeSave(this.save); this.events.emit("earn", { kind: "best" }); }
    this.events.emit("toast", { title: isBest ? "New best!" : "Time!", body: `${this.score} students tagged` });
  }

  private throwBall(): void {
    if (this.balls.length >= C.maxBalls) this.balls.shift()?.mesh.dispose();
    const { origin, dir } = this.walker.aim;
    const mesh = MeshBuilder.CreateSphere("ball", { diameter: C.ballRadius * 2, segments: 6 }, this.scene);
    mesh.isPickable = false;
    this.balls.push({
      mesh, age: 0,
      p: { x: origin.x + dir.x * 0.6, y: origin.y + dir.y * 0.6, z: origin.z + dir.z * 0.6 },
      v: { x: dir.x * C.ballSpeed, y: dir.y * C.ballSpeed + 2, z: dir.z * C.ballSpeed },
    });
  }

  update(dt: number): void {
    if (!this.active) {
      if (this.input.pressed("KeyH")) this.start();
      return;
    }
    if (this.input.pressed("KeyH")) return this.end(false);
    this.left -= dt;
    this.cooldown -= dt;
    if (this.cooldown <= 0 && (this.input.pressed("Mouse0") || this.input.pressed("KeyF"))) {
      this.throwBall();
      this.cooldown = C.cooldownSec;
    }
    const me = this.walker.pose;
    this.updateNpcs(dt, me);
    this.updateBalls(dt);
    this.events.emit("modeStatus", { text: `Snowball fight  ${formatTime(this.left)}  tagged ${this.score}` });
    if (this.left <= 0) this.end(true);
  }

  private updateNpcs(dt: number, me: { x: number; z: number }): void {
    this.npcs.forEach((n, i) => {
      if (n.stun > 0) n.stun -= dt;
      else {
        if ((n.jitterT -= dt) <= 0) { n.jitter = Math.random() * 2 - 1; n.jitterT = 1 + Math.random() * 2; }
        const s = wanderStep(n.x, n.z, n.heading, n.jitter, C.npcTurn, C.npcSpeed, dt);
        n.x = s.x; n.z = s.z; n.heading = s.heading;
      }
      if (Math.hypot(n.x - me.x, n.z - me.z) > C.leash) {
        const r = ringPoint(me.x, me.z, C.ringMin, C.ringMax, Math.random(), Math.random());
        n.x = r.x; n.z = r.z;
      }
      const spin = n.stun > 0 ? (C.stunSec - n.stun) * 12 : n.heading; // a hit makes them twirl
      const m = Matrix.RotationY(spin).multiply(Matrix.Translation(n.x, this.heightAt(n.x, n.z) + NPC_H / 2, n.z));
      m.copyToArray(this.buf, i * 16);
    });
    this.npcMesh?.thinInstanceBufferUpdated("matrix");
  }

  private updateBalls(dt: number): void {
    this.balls = this.balls.filter((b) => {
      b.age += dt;
      // Swept in 3 sub-steps so a fast ball cannot skip through a student.
      for (let k = 0; k < 3; k++) {
        const s = stepBall(b.p, b.v, dt / 3, C.ballGravity);
        b.p = s.p; b.v = s.v;
        for (const n of this.npcs) {
          if (n.stun <= 0 && inSphere(b.p, { x: n.x, y: this.heightAt(n.x, n.z) + NPC_H / 2, z: n.z }, C.npcHitRadius)) {
            n.stun = C.stunSec;
            this.score++;
            b.age = Infinity;
          }
        }
        if (b.age === Infinity || b.p.y < this.heightAt(b.p.x, b.p.z)) b.age = Infinity;
      }
      b.mesh.position.set(b.p.x, b.p.y, b.p.z);
      const keep = b.age < C.ballLifeSec;
      if (!keep) b.mesh.dispose();
      return keep;
    });
  }
}
