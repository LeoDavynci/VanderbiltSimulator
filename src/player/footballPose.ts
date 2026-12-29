// Football poses use the walker's phase and feet. The sim owns world movement, including a jump's height.
import { CONFIG } from "../core/config";
import type { Position, SimPlayer } from "../sim/footballTypes";
import type { Avatar } from "./avatar";
import { avatarPose, blendPose, smoothstep01, type AvatarPose, type AvatarState } from "./avatarAnim";
import { ease } from "./ballPose";
import { setHand } from "./hand";
import { flightSec, knockAt, ragdollPose } from "./knock";
import { reach } from "./rideFit";

const P = CONFIG.football.pose, B = CONFIG.riderBody, R = CONFIG.fieldGoal.ball.radius;
export const THROW_RELEASE = P.releaseSec;
type Point = { x: number; y: number; z: number };
/** facing is the hit direction relative to yaw. The target is in meters from the feet, right/up/forward. */
export interface FootballAct extends Pick<SimPlayer, "act" | "actT" | "facing"> {
  pos: Position; hasBall: boolean; target?: Point;
  holds?: boolean; // down beside the tee, the target being the ball on it. None: it is gone
}

/** Center against the right palm in world space. Read after updating the shared rig's world matrices. */
export function footballBallSpot(rig: Avatar): Point {
  const m = rig.bones.forearm[1]!.getWorldMatrix().m;
  const at = (i: number) => m[12 + i]! - R * m[i]! - B.forearm * m[4 + i]!;
  return { x: at(0), y: at(1), z: at(2) };
}

function planted(p: AvatarPose, feet: { depth: number; stagger: number; wide: number }, step = 0): AvatarPose {
  const { depth, stagger, wide } = feet;
  const leg = (d: number) => {
    const z = d * (stagger + P.drive.step * step), down = B.hipY - depth - B.ankle - P.drive.lift * Math.max(0, d * step);
    // A splayed thigh also shortens the shin's projection along it.
    const { angle, bend } = reach(z, down, B.thigh, B.shin, false);
    const loss = (1 - Math.cos(wide)) * (B.thigh + B.shin * Math.cos(bend));
    return reach(z + loss * Math.sin(angle), down + loss * Math.cos(angle), B.thigh, B.shin, false);
  };
  const l = leg(1), r = leg(-1);
  return { ...p, legIn: -wide, legL: l.angle, legR: r.angle, kneeL: l.bend, kneeR: r.bend,
    drop: -depth, hipX: 0, sway: 0, flat: 1, footL: 0, footR: 0, toeL: 0, toeR: 0 };
}

function tucked(p: AvatarPose): AvatarPose {
  const { out, ...arm } = P.tuck;
  return setHand({ ...p, ...arm, outR: out - p.armOut }, 1, "grip");
}

/** Turn toward the pass, then solve each arm in the tilted shoulder frame. Overhead reaches continue past vertical. */
function receiving(p: AvatarPose, a: FootballAct, scale: number): AvatarPose {
  const C = P.reach, swat = a.act === "swat", target = a.target ?? (swat ? P.tip : P.receive);
  const x = target.x / scale - p.hipX, y = target.y / scale - p.drop, z = target.z / scale;
  const high = ease(C.low, C.high, y), lean = C.lean + (C.back - C.lean) * high;
  const twist = Math.max(-C.yaw, Math.min(C.yaw, Math.atan2(x, Math.max(C.aimMin, z))));
  const ahead = x * Math.sin(twist) + z * Math.cos(twist), up = y - B.hipY;
  const dz = ahead * Math.cos(lean) - up * Math.sin(lean), down = B.shoulder - up * Math.cos(lean) - ahead * Math.sin(lean);
  const arm = (side: number) => {
    const dx = side * (x * Math.cos(twist) - z * Math.sin(twist)) + (swat ? 0 : R) - B.shoulderX;
    const turn = Math.max(CONFIG.avatar.limits.turn[0], Math.min(CONFIG.avatar.limits.turn[1], Math.atan2(dx, Math.max(C.aimMin, dz))));
    const forward = dz * Math.cos(turn) + dx * Math.sin(turn);
    // Above the helmet a yaw alone cannot bring the hands together. Roll the elbow plane inward too.
    const lateral = dx * Math.cos(turn) - dz * Math.sin(turn);
    const { bend } = reach(Math.hypot(forward, lateral), down, B.upperArm, B.forearm, true);
    const span = B.upperArm + B.forearm * Math.cos(bend);
    const out = Math.asin(Math.max(-1, Math.min(1, lateral / Math.max(C.aimMin, span))));
    const swing = Math.atan2(forward, down);
    const angle = (swing < -Math.PI / 2 ? swing + 2 * Math.PI : swing) - Math.atan2(B.forearm * Math.sin(bend), span * Math.cos(out));
    return { angle, bend, turn, out };
  };
  const l = arm(-1), r = arm(1);
  const pose = { ...p, lean, twist, nod: C.neck * (1 - 2 * high), look: C.look * twist,
    armR: r.angle, elbowR: r.bend, turnR: r.turn, armOut: 0, outR: 0 };
  if (swat) return { ...pose, armOut: C.spread, outR: r.out - C.spread, armR: pose.armR - C.spread * smoothstep01(a.actT / C.swatSec) };
  const miss = a.act === "drop" ? C.spread * ease(C.readySec, C.secureSec, a.actT) : 0;
  const caught = { ...pose, armL: l.angle, elbowL: l.bend, turnL: l.turn + miss, turnR: r.turn + miss, armOut: l.out + miss, outR: r.out - l.out };
  return a.act === "catch" && a.hasBall ? blendPose(caught, tucked(p), ease(C.readySec, C.secureSec, a.actT)) : caught;
}

function fall(p: AvatarPose, a: FootballAct): AvatarPose {
  const F = P.fall, t = a.actT, { q, g } = knockAt(0, t, F.restSec);
  const rag = ragdollPose(0, t, F.restSec), down = -rag.tumble / (Math.PI / 2);
  const lift = F.lift * Math.sin(Math.PI * q) + F.rebound * Math.sin(Math.PI * smoothstep01((t - flightSec(0)) / F.bounceSec));
  // Swing the legs up as the hips fall, then rock off the turf on the way back up.
  const kick = Math.sin(Math.PI * down), floppy = F.flail * (1 - smoothstep01(g / CONFIG.avatar.knock.rise));
  const flat = { ...rag, stance: Math.atan2(Math.sin(a.facing), Math.cos(a.facing)) * down, drop: -CONFIG.avatar.knock.drop * (1 - Math.cos(down * Math.PI / 2)) + lift,
    legL: F.tuck * kick + F.kick * down * (1 - smoothstep01(g / CONFIG.avatar.knock.rise)), legR: F.tuck * kick, kneeL: F.tuck * kick, kneeR: F.kick * kick,
    twist: rag.twist * floppy, roll: rag.roll * floppy, nod: rag.nod * floppy,
    armL: Math.min(Math.PI - rag.elbowL, rag.armL), armR: Math.min(Math.PI - rag.elbowR, rag.armR) };
  const body = blendPose(p, flat, smoothstep01(t / P.blendSec) * (1 - ease(1 - CONFIG.avatar.knock.rise, 1, g)));
  return a.hasBall ? tucked(body) : body;
}

function action(s: AvatarState, a: FootballAct): AvatarPose {
  const t = Math.max(0, a.actT), seed = s.seed ?? 0;
  const gait = avatarPose({ ...s, noStretch: true });
  const p = { ...gait, chestX: 0, chestY: 0, neckX: 0, neckY: 0, chestLift: 0, roll: 0, look: 0 };
  const set = () => blendPose(planted(p, P.plant), p, smoothstep01(s.speed / P.stepMps));
  const run = { ...p, lean: p.lean + P.sprintLean };
  const pocket = () => ({ ...set(), ...P.pocket });
  if (a.holds) return !a.target ? { ...planted(p, P.holder), ...P.read } : receiving(planted(p, P.holder), { ...a, act: "catch", hasBall: false }, s.scale ?? 1);
  switch (a.act) {
    case "stance": return { ...planted(p, P.line), ...P.threePoint };
    case "ready":
      if (a.pos === "QB") return pocket();
      return a.pos === "LB" || a.pos === "S" || a.pos === "CB" ? { ...planted(p, P.linebacker), ...P.read } : { ...planted(p, P.receiver), ...P.start };
    case "run":
      if (!a.hasBall) return run;
      return a.pos === "QB" ? blendPose(pocket(), tucked(run), ease(P.stepMps, P.scrambleMps, s.speed)) : tucked(run);
    case "block": {
      const D = P.drive, beat = Math.sin(t * D.rate + seed), pump = beat * D.punch;
      return { ...planted(p, P.linebacker, beat), lean: D.lean, armOut: D.out, turnL: D.turn, turnR: D.turn,
        armL: D.arm + pump, armR: D.arm - pump, elbowL: D.elbow - pump, elbowR: D.elbow + pump };
    }
    case "throw": {
      const base = set(), wind = { ...base, ...P.wind }, release = { ...base, ...P.release };
      if (t < P.windSec) return blendPose({ ...base, ...P.pocket }, wind, smoothstep01(t / P.windSec));
      if (t < THROW_RELEASE) return blendPose(wind, release, ease(P.windSec, THROW_RELEASE, t));
      return blendPose(release, { ...base, ...P.follow }, ease(THROW_RELEASE, P.followSec, t));
    }
    case "handoff": return blendPose(pocket(), { ...set(), ...P.give }, smoothstep01(t / P.giveSec) * (1 - ease(P.giveSec, P.pullSec, t)));
    case "catch": case "swat": case "drop": return receiving(p, a, s.scale ?? 1);
    case "juke": {
      const J = P.juke, k = Math.PI * Math.min(1, t / J.sec);
      const lean = J.bank * Math.sin(k) * (1 - J.opposite * Math.cos(2 * k));
      return tucked({ ...run, bank: lean, roll: -lean, armOut: p.armOut + J.arm * Math.sin(k) });
    }
    case "stiffArm": return tucked({ ...run, ...P.stiff });
    case "dive": {
      const { sec, height, lift, ...limbs } = P.dive, k = smoothstep01(t / sec);
      const body = blendPose(a.hasBall ? tucked(run) : run, { ...p, ...limbs, lean: 0, pitch: Math.PI / 2, elbowL: 0, elbowR: 0, legL: 0, legR: 0, twist: 0 }, k);
      body.drop = p.drop * (1 - k) - (B.hipY - height) * (1 - Math.cos(body.pitch)) + lift * Math.sin(Math.PI * k);
      return body;
    }
    case "tackle": {
      const W = P.wrap, wrap = smoothstep01(t / W.sec);
      return { ...run, lean: W.lean, armL: W.arm, armR: W.arm, armOut: W.out * (1 - wrap),
        turnL: W.turn * wrap, turnR: W.turn * wrap, elbowL: W.elbow * wrap, elbowR: W.elbow * wrap };
    }
    case "down": return fall(p, a);
    case "celebrate": {
      const D = P.dance, wave = Math.sin(D.rate * t), kind = Math.abs(seed) % 3;
      const left = kind === 1 ? D.out : D.arms, right = kind === 2 ? D.out : D.arms;
      return { ...p, drop: p.drop + D.bounce * wave ** 2, armL: left, armR: right, armOut: D.out,
        elbowL: D.pump * (1 - wave), elbowR: D.pump * (1 + wave), roll: D.sway * wave, nod: -D.sway };
    }
    case "slump": return { ...p, ...P.slump };
  }
}

/** Pass last frame's displayed pose and dt per player. Only ease across a cut, so strides and releases stay on time. */
export function footballPose(s: AvatarState, a: FootballAct, previous?: AvatarPose, dt = 1 / 60): AvatarPose {
  const pose = action(s, a);
  if (!previous) return pose;
  const k = 1 - Math.exp(-CONFIG.avatar.blendRate * dt) * (1 - smoothstep01(a.actT / P.blendSec));
  const out = k < 1 ? blendPose(previous, pose, k) : pose;
  const limit = P.jointRate * dt;
  for (const key of Object.keys(out) as (keyof AvatarPose)[]) {
    out[key] = Math.max(previous[key] - limit, Math.min(previous[key] + limit, out[key]));
  }
  return out;
}
