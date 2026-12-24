import { CONFIG } from "../core/config";
import type { Input } from "../core/input";
import type { V3 } from "../modes/snow";
import type { GolfDisc } from "../props/golfDisc";
import type { Hit } from "../sim/ballPhysics";
import { stepDisc, throwDisc, type DiscWorld } from "../sim/discPhysics";
import { DiscArm } from "./discArm";
import type { SolidProbe } from "./solidProbe";
import type { Walker } from "./walker";

const K = CONFIG.discGolf, B = CONFIG.basketball.pose;
const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

export interface DiscGround {
  floorAt(x: number, z: number): number; // the ground, paving included
  /** The way out of a trunk or pole, or of whoever is walking by. */
  blocked(p: V3, r: number, people: boolean): Hit | null;
}
/** What the game being played makes of the throw. */
export interface DiscRules extends DiscGround {
  canThrow(): boolean;
  mark(): V3 | null; // what there is to throw at: how far off the aim is when it is in view
  meets(was: V3, p: V3): boolean; // a disc that moved from was to p is stopped there, for the line of the throw
  thrown(from: V3, dir: V3): void;
  strength?: number; // full power, as a share of what the arm has
  told?(a: "wind" | "hold"): void;
}

/** The way a disc leaves a point to go for another: at it, and a little up. */
function toward(from: V3, to: V3): V3 {
  const x = to.x - from.x, z = to.z - from.z, d = Math.hypot(x, z) || 1, up = Math.min(1.2, Math.atan2(to.y - from.y, d) + K.launch.loft);
  return { x: x / d * Math.cos(up), y: Math.sin(up), z: z / d * Math.cos(up) };
}

/** What a loose disc meets: the ground, trunks and poles, walls and fences. */
export const discWorld = (g: DiscGround, solids: SolidProbe): DiscWorld => ({
  floor: g.floorAt,
  solid: (p, r) => { const h = g.blocked(p, r, false) ?? solids.at(p, r); return h && h.y < 0.7 ? h : null; },
});

/** The player's side of throwing a disc: hold the button for power, lean it with A and D, let go to throw. Shared by disc golf and frisbee catch. */
export class DiscControl {
  readonly arm = new DiscArm();
  tilt = 0; // -1 to 1
  vel = { x: 0, z: 0 };
  /** Where to turn the body when it is not throwing, null for the way we walk. */
  face: number | null = null;
  /** Set to walk the player somewhere, over their own keys. */
  step: { vx: number; vz: number; face: number } | null = null;
  private told = false; // the other players know of this wind up
  private goal: V3 = { x: 0, y: 0, z: 0 };
  private last: { x: number; z: number } | null = null;

  constructor(private input: Input, private walker: Walker, private shown: GolfDisc, private rules: DiscRules) {}

  start(): void {
    this.walker.mouseSwingBlocked = true;
    this.walker.swingMode = false;
    this.input.clearTaps();
    this.last = this.face = this.step = null;
    this.arm.reset("none");
  }

  stop(): void {
    this.walker.drive = this.walker.ballAct = null;
    this.walker.mouseSwingBlocked = false;
    this.input.clearTaps(); // a click for the disc is not a punch
    this.shown.preview(null);
  }

  get power(): number | null { return this.arm.state === "wind" ? this.arm.power / (this.rules.strength ?? 1) : null; }

  /** What the player asks for. */
  keys(dt: number): void {
    const i = this.input, w = this.walker, p = w.pose, arm = this.arm;
    if (dt > 0) {
      const k = 1 - Math.exp(-B.velRate * dt), was = this.last ?? p;
      this.vel.x += ((p.x - was.x) / dt - this.vel.x) * k; this.vel.z += ((p.z - was.z) / dt - this.vel.z) * k;
      this.last = { x: p.x, z: p.z };
    }
    const click = arm.state === "hold" && arm.t > 0.05 && i.pressed("Mouse0"); // a press while the disc is on its way back waits for it
    if (click && w.motion.grounded && this.rules.canThrow()) {
      this.tilt = 0;
      w.finishEmote(0);
      this.told = false;
      arm.windUp();
    }
    if (arm.state !== "wind") return;
    if (!this.told && arm.t > K.tapSec) { this.told = true; this.rules.told?.("wind"); } // taps are not told
    if (!i.active || i.held("Mouse2")) return this.putDown();
    const lean = (i.held("KeyD") ? 1 : 0) - (i.held("KeyA") ? 1 : 0);
    this.tilt = Math.max(-1, Math.min(1, this.tilt + lean * K.tiltRate * dt));
    arm.lean = this.tilt * K.launch.maxTilt;
    if (i.held("Mouse0")) { arm.power = Math.min(1, arm.t / K.chargeSec) * (this.rules.strength ?? 1); return; }
    if (arm.t < K.tapSec) return this.putDown(); // a tap is not a throw
    this.goal = this.aimedAt();
    arm.pull(w.inFirstPerson);
  }

  private putDown(): void {
    this.walker.drive = null;
    this.arm.lower();
    if (this.told) this.rules.told?.("hold");
  }

  /** What the middle of the view is on: as far off as the mark when it is in view, else a fixed way ahead. */
  private aimedAt(): V3 {
    const w = this.walker, eye = w.camera.position, d = w.aim.dir, at = this.rules.mark(), level = Math.max(0.2, Math.hypot(d.x, d.z));
    const off = at ? Math.atan2(at.x - eye.x, at.z - eye.z) - w.pose.yaw : Math.PI, far = at && Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < K.aimYaw ? flat(eye, at) : flat(eye, w.pose) + K.freeM;
    return { x: eye.x + d.x * far / level, y: eye.y + d.y * far / level, z: eye.z + d.z * far / level };
  }

  /** The arm and the body, after keys() and whatever the game did with the disc. */
  act(dt: number): void {
    const w = this.walker, p = w.pose, arm = this.arm, first = w.inFirstPerson, speed = Math.hypot(this.vel.x, this.vel.z), pitch = Math.asin(w.aim.dir.y);
    if (arm.state === "wind") arm.line = { yaw: p.yaw, pitch };
    const out = arm.step(dt, { avatar: w.avatarView, yaw: first ? p.yaw : w.avatarView.root.rotation.y, pitch, speed, grounded: w.motion.grounded, first });
    const face = arm.line.yaw + arm.body.face, swinging = arm.swinging;
    w.drive = arm.planting ? { vx: 0, vz: 0, face } : this.step;
    w.ballAct = { yaw: swinging && speed < B.moveTo ? face : first ? p.yaw : this.face, pose: arm.pose };
    arm.place();
    if (out) {
      const from = arm.held.at, dir = toward(from, this.goal);
      arm.gone();
      this.rules.thrown(from, dir);
    }
    this.shown.preview(arm.state === "wind" && arm.t > K.tapSec ? this.path() : null);
  }

  /** The flight this throw would make now, to whatever stops it, a trunk or the first touch of the grass. lands: it ends on the grass. shortcut: walls are left out, check them too if a lawn gets some. */
  private path(): { points: V3[]; lands: boolean } {
    const from = this.arm.release, d = throwDisc(from, toward(from, this.aimedAt()), this.arm.power, this.arm.lean), points = [from], { floorAt, blocked } = this.rules;
    for (let i = 0; i < K.liveSec * K.preview.hz && d.state === "air" && !d.touched; i++) {
      const was = d.p;
      stepDisc(d, { floor: floorAt, solid: (p, r) => blocked(p, r, false) }, 1 / K.preview.hz);
      points.push(d.p);
      if (this.rules.meets(was, d.p)) return { points, lands: false };
    }
    return { points, lands: d.p.y - floorAt(d.p.x, d.p.z) < K.disc.r };
  }
}
