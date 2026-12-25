// Rare roaming Chancellor NPC: rolls a 10% spawn chance once per play session/load once gameplay starts,
// shows a brief toast hint when spawned nearby, strolls the sidewalk graph, and pops a comedic line when approached.
import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { speechBeats } from "./voiceMath";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { CHANCELLOR_HINT_BODY, CHANCELLOR_HINT_TITLE, CHANCELLOR_LINES, pickChancellorLine, pickChancellorSpawnNode, rollChancellorSpawn } from "../npc/chancellorMath";
import { barkAlpha } from "../npc/barkMath";
import { Wanderer } from "../npc/wanderMath";
import { play, type ActorRef, type ScenePlay } from "../player/actorCue";
import { isSpoken, talkScene } from "../player/talkScene";
import { Avatar, geoMesh, paint, personMaterial } from "../player/avatar";
import { advancePhase, avatarPose, smoothYaw, strideLen } from "../player/avatarAnim";
import { CHANCELLOR_COLORS, chancellorParts } from "../player/chancellorShape";
import type { Graph } from "../props/sidewalkGraph";
import { SpeakerLabel } from "../ui/speakerLabel";

const K = CONFIG.chancellor;

export class Chancellor implements System {
  private rolled = false;
  private avatar: Avatar | null = null;
  private label: SpeakerLabel | null = null;
  private line = "";
  private saidAt = -Infinity;
  private wanderer: Wanderer | null = null;
  private time = 0;
  private phase = 0;
  private lastGreet = -Infinity;
  private lastLine = -1;
  private talking: ScenePlay | null = null;
  private lines = 0;

  /** Moves the spot it is drawn at out of a wall its walk clips. Set from main. */
  aside: (who: object, x: number, z: number, dt: number) => { x: number; z: number } = (_who, x, z) => ({ x, z });

  constructor(
    private scene: Scene,
    private events: EventBus,
    private heightAt: (x: number, z: number) => number,
    private player: () => { x: number; z: number },
    private isPlaying: () => boolean,
    private graph: Graph,
  ) {}

  /** For scene cues. He stands still while performing. */
  get actor(): ActorRef { return { avatar: () => this.avatar }; }
  get spawned(): boolean { return this.avatar !== null; }
  get position(): { x: number; z: number; yaw: number } | null {
    return this.wanderer ? { x: this.wanderer.x, z: this.wanderer.z, yaw: this.wanderer.yaw } : null;
  }

  /** Builds the custom Chancellor avatar meshes onto an empty Avatar rig so every animation works cleanly. */
  private buildAvatar(): Avatar {
    const av = new Avatar(this.scene, undefined, false);
    av.root.name = "chancellorAvatar";
    av.root.scaling.setAll(K.heightScale);
    const mat = personMaterial(this.scene, "chancellorMat");
    const parts = chancellorParts();
    av.addBody((bone, side) => parts
      .filter((p) => p.key !== "hand" && p.bone === bone && (p.side === undefined || p.side === side))
      .map((p) => paint(geoMesh(this.scene, `ch.${p.key}`, p.geo), p.color, 0, 0, 0, true)), mat, CHANCELLOR_COLORS.skin);
    return av;
  }

  /** Says the line with the whole body, to the player. In a scene already, only the mouth moves. */
  private act(text: string): void {
    const listener = () => { const p = this.player(); return { x: p.x, y: this.heightAt(p.x, p.z) + CONFIG.avatar.cue.eyeY, z: p.z }; };
    this.talking = play(this.actor, talkScene("chancellor", text, listener, this.lines++));
    if (!this.talking) this.avatar?.face.talk(speechBeats(text, 1));
  }

  private showLine(text: string): void {
    this.act(text);
    if (this.wanderer && isSpoken(text)) this.events.emit("speech", { text, x: this.wanderer.x, y: this.heightAt(this.wanderer.x, this.wanderer.z), z: this.wanderer.z, seed: 1 });
    this.line = text;
    this.saidAt = this.time;
  }

  /** Spawns the Chancellor on a nearby sidewalk node (used on successful roll, or directly in dev for visual checks). */
  spawnAt(x: number, z: number, yaw = 0, emitHint = true): void {
    this.clear();
    this.avatar = this.buildAvatar();
    this.label = new SpeakerLabel("Chancellor\nDiermeier");
    this.wanderer = new Wanderer(x, z, yaw, this.graph, K.wander);
    this.rolled = true;
    if (emitHint) this.events.emit("toast", { title: CHANCELLOR_HINT_TITLE, body: CHANCELLOR_HINT_BODY });
  }

  /** Triggers a greeting line immediately (also handy for dev screenshot checks). */
  greetNow(index?: number): void {
    if (!this.avatar) return;
    const i = index !== undefined ? index % CHANCELLOR_LINES.length : pickChancellorLine(Math.random, this.lastLine);
    this.lastLine = i;
    this.lastGreet = this.time;
    this.showLine(CHANCELLOR_LINES[i]!);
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
    this.label?.dispose();
    this.label = null;
    this.saidAt = -Infinity;
    this.wanderer = null;
  }

  update(dt: number): void {
    this.time += dt;
    if (!this.rolled && this.isPlaying()) this.trySpawn();
    const av = this.avatar, w = this.wanderer;
    if (!av || !w) return;
    if (!av.acting) w.step(dt);
    const p = this.player();
    if (this.talking?.playing) w.yaw = smoothYaw(w.yaw, Math.atan2(p.x - w.x, p.z - w.z), dt * CONFIG.avatar.talk.turnScale); // turns to who it is talking to
    const speed = av.acting ? 0 : w.speed;
    const d = Math.hypot(w.x - p.x, w.z - p.z);
    // Never despawn or hide by distance: once spawned, he stays visible and roaming for the whole session.
    const at = this.aside(w, w.x, w.z, dt), y = this.heightAt(at.x, at.z);
    this.phase = advancePhase(this.phase, speed, dt, strideLen(speed));
    av.apply(avatarPose({
      mode: "walk", speed: speed, grounded: true, vy: 0, slide: false, ride: null,
      phase: this.phase, time: this.time, climbT: 0, stride: strideLen(speed), scale: K.heightScale,
    }), speed > 0.1 ? 0 : dt);
    av.place(at.x, y, at.z, w.yaw);
    av.setVisible(true);
    const headTopY = y + CONFIG.student.height * K.heightScale;
    if (d < K.greetM && !av.acting && this.isPlaying() && this.time - this.lastGreet >= K.greetCooldownSec) {
      this.greetNow();
    }
    const age = this.time - this.saidAt;
    if (age < K.barkLifeSec) this.label?.say(this.line, barkAlpha(age, K.barkLifeSec, CONFIG.crowd.barks.fadeIn, CONFIG.crowd.barks.fadeOut));
    else this.label?.hush();
    this.label?.place(this.scene, at.x, headTopY + K.tagLift, at.z, dt);
  }
}
