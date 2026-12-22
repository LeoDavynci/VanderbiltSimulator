// Scene cues: short timed directions (walk, look, gesture, mood, line) played on any character that has a full Avatar. The owner
// keeps the character; a performance only lays its pose over what the owner draws, and asks the owner to walk.
import { CONFIG } from "../core/config";
import { alongPath } from "../npc/myNpcMath";
import type { Pt } from "../props/sidewalkGraph";
import type { Avatar } from "./avatar";
import type { AvatarPose } from "./avatarAnim";
import { emotePose } from "./emotePose";
import type { Emote } from "./emotes";
import type { Mood } from "./facePose";
import type { Speech } from "../systems/voiceMath";

const C = CONFIG.avatar.cue;

export interface Point3 { x: number; y: number; z: number }
/** Times are seconds from the start of the scene. A lookAt target is where the other's eyes are, or null once they are gone. */
export type ActorCue = { at: number; duration: number } & (
  | { op: "move"; path: readonly Pt[] }
  | { op: "lookAt"; target: () => Point3 | null }
  | { op: "pose"; clip: Emote }
  | { op: "pose"; joints: Partial<AvatarPose> }
  | { op: "express"; mood: Mood; weight?: number }
  | { op: "talk"; text: string; speech?: Speech });
type Op = ActorCue["op"];
export type CueSample = { [K in Op]?: Extract<ActorCue, { op: K }> };

/** Pure: the cue that owns each channel at time t, the latest to start. A walk keeps its channel after it ends, so a skip arrives. */
export function sampleCues(cues: readonly ActorCue[], t: number): CueSample {
  const out: Partial<Record<Op, ActorCue>> = {};
  for (const c of cues) {
    if (t < c.at || (c.op !== "move" && t >= c.at + c.duration)) continue;
    const held = out[c.op];
    if (!held || c.at >= held.at) out[c.op] = c;
  }
  return out as CueSample;
}

export const cuesEnd = (cues: readonly ActorCue[]): number => cues.reduce((end, c) => Math.max(end, c.at + c.duration), 0);

/** How a performance reaches its character. avatar returns null once they are gone, and a new one if they were rebuilt. */
export interface ActorRef {
  avatar(): Avatar | null;
  busy?(): boolean;
  seated?(): boolean;
  /** Only owners that can walk their character. False: that way is blocked, stay put. */
  walk?(x: number, z: number, yaw: number): boolean;
}

export interface PlayOptions {
  /** A line has started: the caller shows its text and plays its sound. */
  onTalk?(text: string): void;
  /** done is false when it was cancelled or cut short. */
  onEnd?(done: boolean): void;
}

const clamp = (x: number, m: number): number => Math.min(m, Math.max(-m, x));
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
/** 0..1 up over easeSec at the start of a cue and down again at its end. */
const ramp = (c: ActorCue, t: number): number => Math.min(1, Math.max(0, Math.min(t - c.at, c.at + c.duration - t) / C.easeSec));

export class ScenePlay {
  elapsed = 0;
  paused = false;
  private ended = false;
  private sample: CueSample = {};
  private blocked = new Set<ActorCue>();
  private said = new Set<ActorCue>();
  private readonly end: number;
  private readonly observer;

  constructor(private readonly ref: ActorRef, private readonly actor: Avatar, private readonly cues: readonly ActorCue[], private readonly opts: PlayOptions) {
    this.end = cuesEnd(cues);
    const scene = actor.root.getScene();
    actor.acting = (p) => this.pose(p);
    this.observer = scene.onBeforeRenderObservable.add(() => { if (!this.paused) this.advance(scene.getEngine().getDeltaTime() / 1000); });
    this.seek(0);
  }

  get playing(): boolean { return !this.ended; }

  advance(dt: number): void { this.seek(this.elapsed + dt); }

  /** Jump to a time in the scene. Past the end it finishes, having walked wherever it was going. */
  seek(t: number): void {
    if (this.ended) return;
    if (this.ref.avatar() !== this.actor || this.actor.root.isDisposed() || this.ref.busy?.()) return this.finish(false);
    this.elapsed = t;
    const was = this.sample, now = this.sample = sampleCues(this.cues, t);
    const move = now.move;
    if (move && !this.blocked.has(move)) {
      const at = alongPath(move.path, Math.min(1, (t - move.at) / move.duration));
      if (!this.ref.walk!(at.x, at.z, at.yaw)) this.blocked.add(move); // never skip ahead past what stopped us
    }
    if (now.lookAt && !now.lookAt.target()) return this.finish(false);
    if (now.express !== was.express || now.talk !== was.talk) {
      const face = this.actor.face;
      face.clear();
      if (now.express) face.express(now.express.mood, now.express.weight, now.express.at + now.express.duration - t);
      if (now.talk) {
        face.talk(now.talk.speech ?? now.talk.text, t - now.talk.at);
        if (!this.said.has(now.talk)) { this.said.add(now.talk); this.opts.onTalk?.(now.talk.text); }
      }
    }
    if (t >= this.end) this.finish(true);
  }

  cancel(): void { this.finish(false); }

  private finish(done: boolean): void {
    if (this.ended) return;
    this.ended = true;
    this.actor.acting = null;
    this.actor.face.clear();
    this.actor.root.getScene().onBeforeRenderObservable.remove(this.observer);
    this.opts.onEnd?.(done);
  }

  /** The owner's pose with the gesture and then the look laid over it. */
  private pose(base: AvatarPose): AvatarPose {
    const { pose, lookAt } = this.sample, t = this.elapsed;
    let p = base;
    if (pose && "clip" in pose) p = emotePose(p, { kind: pose.clip, elapsed: t - pose.at, weight: ramp(pose, t), upperOnly: this.ref.seated?.() });
    else if (pose) {
      const k = ramp(pose, t);
      p = { ...p };
      for (const key of Object.keys(pose.joints) as (keyof AvatarPose)[]) p[key] = lerp(p[key], pose.joints[key]!, k);
    }
    const to = lookAt?.target();
    if (lookAt && to) {
      const root = this.actor.root, dx = to.x - root.position.x, dz = to.z - root.position.z, turn = Math.atan2(dx, dz) - root.rotation.y;
      const yaw = clamp(Math.atan2(Math.sin(turn), Math.cos(turn)), C.maxYaw), k = ramp(lookAt, t);
      const pitch = clamp(Math.atan2(root.position.y + C.eyeY * this.actor.restScale - to.y, Math.hypot(dx, dz)), C.maxPitch); // positive looks down
      p = { ...p, look: lerp(p.look, yaw * C.headShare, k), neckY: lerp(p.neckY, yaw * (1 - C.headShare), k), nod: lerp(p.nod, pitch, k),
        gazeX: clamp(yaw / C.gazeFull, 1) * k, gazeY: clamp(-pitch / C.gazeFull, 1) * k };
    }
    return p;
  }
}

/** Starts the cues on a character, or returns null if they are gone, busy, already acting or cannot walk where asked. */
export function play(ref: ActorRef, cues: readonly ActorCue[], opts: PlayOptions = {}): ScenePlay | null {
  const actor = ref.avatar();
  if (!actor || actor.acting || ref.busy?.() || (cues.some((c) => c.op === "move") && (!ref.walk || ref.seated?.()))) return null;
  return new ScenePlay(ref, actor, cues, opts);
}
