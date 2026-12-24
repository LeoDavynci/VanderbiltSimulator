import { Vector3, type TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { RideModel } from "../player/rideFit";
import type { Walker } from "../player/walker";
import type { ModeId } from "../ui/hotbarMath";
import { SQUIRREL_BUILDS } from "../world/squirrelMesh";
import type { Drone } from "./drone";
import type { Left, Rides, Staged } from "./rides";
import type { TransitionFx } from "./transitionFx";
import {
  advanceRun, dropOffset, hopArc, morphScale, popScale, smooth, startRun, stepSec, transitionPlan, webSpinYaw, type Run, type Step, type Vehicle,
} from "./transitionPlan";

const X = CONFIG.transition;
const H = CONFIG.hotbar;

export interface TransitionDeps {
  walker: Walker;
  rides: Rides;
  drone: () => Drone | null;
  fx: TransitionFx;
  events: EventBus;
  /** Show a refusal or a failure above the hotbar. */
  warn: (text: string) => void;
  /** False when the player cannot be switched right now (indoors, riding along, in dev flight): a running switch stops there. */
  allowed: () => boolean;
}

/** A ride left behind that is shrinking away. */
interface Poof { root: TransformNode; left: Left; t: number }

/** Plays a mode switch: the pure plan from transitionPlan.ts, one step at a time. Each step makes one clean state change (at its start or its midpoint) and animates around it,
 * so stopping after any step, or when one fails, leaves the player in a valid mode with the walker enabled. */
export class ModeTransition {
  private steps: Step[] = [];
  private durations: number[] = [];
  private run: Run = startRun();
  private to: ModeId | null = null;
  private model: RideModel | null = null; // which bike or scooter is on its way
  private staged: Staged | null = null; // a ride put down by a spawn step and not yet boarded
  private left: Left | null = null; // a ride just got off, for the vanish step
  private poofs: Poof[] = [];
  // Per step bookkeeping, reset when a step begins.
  private committed = false;
  private fired = new Set<string>();
  private studentBase = new Vector3(1, 1, 1); // the scale each body rests at, read when it is first in play during a step
  private squirrelBase: Vector3 | null = null;

  constructor(private readonly d: TransitionDeps) {}

  /** A switch (or a ride still shrinking away) is playing: new presses are ignored until it is done. */
  get busy(): boolean { return this.run.index < this.steps.length || this.poofs.length > 0; }

  /** The mode being switched to, for the hotbar to light while the animation plays. Null when idle. */
  get target(): ModeId | null { return this.run.index < this.steps.length ? this.to : null; }

  start(from: ModeId, to: ModeId, model: RideModel | null = null): void {
    if (this.busy) return;
    this.steps = transitionPlan(from, to);
    this.durations = this.steps.map(stepSec);
    this.run = startRun();
    this.to = to;
    this.model = model;
    this.staged = this.left = null;
  }

  update(dt: number): void {
    for (const p of [...this.poofs]) this.tickPoof(p, dt);
    if (this.run.index >= this.steps.length) return;
    const { run, events } = advanceRun(this.run, this.durations, dt);
    this.run = run;
    for (const e of events) {
      const step = this.steps[e.index]!;
      if (e.kind === "begin") { if (!this.guarded(() => this.begin(step))) return; }
      else if (!this.guarded(() => { this.tick(step, 1); this.end(step); })) return;
    }
    const step = this.steps[run.index];
    if (step && !this.guarded(() => this.tick(step, this.durations[run.index]! > 0 ? run.t / this.durations[run.index]! : 1))) return;
    if (run.index >= this.steps.length) this.finish();
  }

  /** Run one piece of a step. A throw or a false (the step could not be done) stops the whole switch where it is. */
  private guarded(f: () => boolean | void): boolean {
    try {
      if (f() !== false) return true;
    } catch (err) {
      console.error("mode switch step failed", err);
      this.abort("Couldn't switch");
      return false;
    }
    return false;
  }

  /** Stop here, leaving the player as they are: put away a ride that was never boarded, give back scales. */
  abort(why: string): void {
    const w = this.d.walker;
    if (this.staged) { this.d.rides.unstage(); this.staged = null; }
    if (w.squirrel && this.squirrelBase) w.squirrel.root.scaling.copyFrom(this.squirrelBase); // never left squashed
    this.run = { index: this.steps.length, t: 0, begun: false };
    this.to = null;
    if (why) this.d.warn(why);
  }

  private finish(): void {
    this.to = null;
    this.left = null;
  }

  // ---- steps ----

  private begin(step: Step): boolean | void {
    this.committed = false;
    this.fired.clear();
    const w = this.d.walker;
    if (!this.d.allowed()) return this.fail("Not right now");
    switch (step.kind) {
      case "morph":
        this.squirrelBase = null;
        if (step.to === "squirrel") this.studentBase.copyFrom(w.avatarView.root.scaling);
        else if (w.squirrel) this.squirrelBase = w.squirrel.root.scaling.clone();
        break;
      case "spawn": {
        const ok = step.vehicle === "car" ? this.d.rides.stageCar(H.carRoadM) : this.d.rides.stage(this.model ?? step.vehicle);
        if (!ok) return this.fail(step.vehicle === "car" ? "Stand near a road to get a car" : "No room for that here");
        this.staged = ok;
        break;
      }
      case "mount": this.studentBase.copyFrom(w.avatarView.root.scaling); break;
      case "dismount": {
        const left = this.d.rides.release();
        if (!left) return this.fail("Land first");
        this.left = left;
        break;
      }
      case "vanish": {
        const left = this.left;
        this.left = null;
        if (!left) break;
        const root = this.d.rides.retire(left); // a car goes back to traffic and drives off by itself
        if (root) {
          this.d.fx.puff(root.position.x, root.position.y + 0.3, root.position.z, 1);
          this.d.fx.sparkle(root.position.x, root.position.y + 0.8, root.position.z, 0.7);
          this.poofs.push({ root, left, t: 0 });
        }
        break;
      }
      case "launch": if (!this.d.drone()?.start()) return this.fail("Couldn't launch the drone"); break;
      case "land": this.d.drone()?.stop(); break;
      case "web": w.swingMode = step.on; break;
    }
  }

  private fail(why: string): false {
    this.abort(why);
    return false;
  }

  /** Once per step: run `f` the first time `key` is asked for. */
  private once(key: string, f: () => void): void {
    if (this.fired.has(key)) return;
    this.fired.add(key);
    f();
  }

  private tick(step: Step, p: number): boolean | void {
    const w = this.d.walker, fx = this.d.fx;
    switch (step.kind) {
      case "morph": return this.tickMorph(step.to, p);
      case "spawn": return this.tickSpawn(step.vehicle, p);
      case "mount": return this.tickMount(step.vehicle, p);
      case "dismount": {
        const left = this.left;
        if (!left || !w.enabled) break;
        const k = 1 - smooth(p), root = w.avatarView.root; // the body stepped aside at once; the picture hops across
        root.position.x += left.step.x * k;
        root.position.z += left.step.z * k;
        root.position.y += hopArc(p, X.hopOff);
        break;
      }
      case "vanish": break;
      case "launch": {
        const at = this.d.drone()?.rest;
        if (at && p >= X.droneThrow.landAt) this.once("dust", () => fx.puff(at.x, at.y + 0.1, at.z, 1.1)); // where the thrown drone lands
        if (at && p >= X.droneThrow.gogglesAt) this.once("goggles", () => fx.sparkle(w.pose.x, w.pose.y + 0.8, w.pose.z, 0.7));
        break;
      }
      case "land": {
        const at = this.d.drone()?.rest;
        if (at && p >= 0.72) this.once("dust", () => fx.puff(at.x, at.y + 0.1, at.z, 0.9));
        break;
      }
      case "web": return this.tickWeb(step.on, p);
    }
  }

  private end(step: Step): boolean | void {
    switch (step.kind) {
      case "morph": if (!this.committed) this.commitMorph(step.to); break; // the last tick already set the new body to its full size
      case "spawn": this.restStaged(); break;
      case "mount": if (!this.committed) return this.commitMount(); break;
      case "launch": case "land": case "dismount": case "vanish": case "web": break;
    }
  }

  // ---- morph: squash and stretch out of one body, a puff, squash and stretch into the other ----

  private commitMorph(to: "squirrel" | "human"): void {
    const w = this.d.walker, at = w.pose;
    if (to === "squirrel") {
      w.setSquirrel(Math.floor(Math.random() * SQUIRREL_BUILDS.length));
      this.d.events.emit("modeChanged", { mode: "squirrel" });
      this.squirrelBase = w.squirrel?.root.scaling.clone() ?? null;
    } else {
      w.setSquirrel(null);
      this.d.events.emit("modeChanged", { mode: "student" });
      this.studentBase.copyFrom(w.avatarView.root.scaling);
    }
    this.committed = true;
    this.d.fx.puff(at.x, at.y + 0.2, at.z, 1.3);
    this.d.fx.sparkle(at.x, at.y + 0.6, at.z, 1);
    this.scaleBody(to, morphScale(0, false)); // the new body starts tiny; the next tick grows it
  }

  /** Scale one of the two bodies about its feet: the student ("human") or the squirrel. */
  private scaleBody(body: "squirrel" | "human", s: { xz: number; y: number }): void {
    const w = this.d.walker, rig = w.squirrel;
    const [root, base] = body === "squirrel" ? [rig?.root, this.squirrelBase] : [w.avatarView.root, this.studentBase];
    if (root && base) root.scaling.set(base.x * s.xz, base.y * s.y, base.z * s.xz);
  }

  private tickMorph(to: "squirrel" | "human", p: number): void {
    const out = p < 0.5, at = this.d.walker.pose;
    if (!out && !this.committed) this.commitMorph(to);
    if (out) this.once("start", () => this.d.fx.sparkle(at.x, at.y + 0.9, at.z, 0.6));
    // The body being left squashes and stretches away; the one arriving does it backwards.
    this.scaleBody(out ? (to === "squirrel" ? "human" : "squirrel") : to, morphScale(out ? p * 2 : (p - 0.5) * 2, out));
  }

  // ---- a ride appears: it drops in from above (or pops in, on a road) and bounces once ----

  private tickSpawn(vehicle: Vehicle, p: number): void {
    const s = this.staged;
    if (!s) return;
    const h = vehicle === "car" ? X.carDropHeight : X.dropHeight;
    s.root.position.set(s.x, s.y + dropOffset(p, h), s.z);
    s.root.scaling.setAll(popScale(Math.min(1, p * 1.6)));
    this.once("puff", () => this.d.fx.puff(s.x, s.y + 0.2, s.z, vehicle === "car" ? 1.5 : 1));
    if (p >= 0.72) this.once("land", () => this.d.fx.puff(s.x, s.y + 0.1, s.z, 0.6));
  }

  private restStaged(): void {
    const s = this.staged;
    if (!s) return;
    s.root.position.set(s.x, s.y, s.z);
    s.root.scaling.setAll(1);
  }

  // ---- getting on ----

  private tickMount(vehicle: Vehicle, p: number): boolean | void {
    const w = this.d.walker, at = w.pose;
    if (vehicle === "car") { // the rider shrinks away at their feet and is in the driver's seat when it ends
      const out = p < 0.5;
      this.once("start", () => this.d.fx.sparkle(at.x, at.y + 0.9, at.z, 0.7));
      if (!out && !this.committed) return this.commitMount();
      const s = morphScale(out ? p * 2 : (p - 0.5) * 2, out);
      w.avatarView.root.scaling.set(this.studentBase.x * s.xz, this.studentBase.y * s.y, this.studentBase.z * s.xz);
      return;
    }
    const s = this.staged;
    if (s && p < 0.5) { // the ride rolls up to the rider's feet
      const k = smooth(p / 0.5);
      s.root.position.set(s.x + (at.x - s.x) * k, s.y + (at.y - s.y) * k, s.z + (at.z - s.z) * k);
    } else if (!this.committed) return this.commitMount();
    if (w.enabled) w.avatarView.root.position.y += hopArc(p, X.mountHop); // the hop onto it
  }

  /** The rider gets on. False when they could not (the switch stops and the player stays as they are). */
  private commitMount(): boolean {
    const at = this.d.walker.pose;
    this.committed = true;
    const ok = this.d.rides.boardStaged();
    this.staged = null;
    if (!ok) return this.fail("Couldn't get on");
    const now = this.d.walker.pose;
    this.d.fx.puff(now.x, now.y + 0.15, now.z, 0.6);
    this.d.fx.sparkle(at.x, at.y + 0.8, at.z, 0.5);
    return true;
  }

  // ---- swing mode on or off: the player jumps up and spins once, no web ----

  private tickWeb(on: boolean, p: number): void {
    const w = this.d.walker;
    if (!w.enabled) return;
    const root = w.avatarView.root;
    root.rotation.y += webSpinYaw(p, on);
    root.position.y += hopArc(p, X.swingHop);
  }

  // ---- a ride left behind shrinks away in a poof ----

  private tickPoof(p: Poof, dt: number): void {
    p.t += dt;
    const k = Math.min(1, p.t / X.vanishSec), s = morphScale(k, true);
    p.root.scaling.set(s.xz, s.y, s.xz);
    if (k < 1) return;
    this.d.rides.finishRetire(p.left);
    this.poofs = this.poofs.filter((q) => q !== p);
  }

  dispose(): void {
    if (this.staged) this.d.rides.unstage();
    for (const p of this.poofs) this.d.rides.finishRetire(p.left);
    this.poofs = [];
  }
}
