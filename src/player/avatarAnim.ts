import { strikeIsKick, strikeSide, type MountedAction } from "./mountedStrike";
import type { PlayingEmote } from "./emotes";
import { reach, ridePose, type RideModel } from "./rideFit";
import { CONFIG } from "../core/config";
import { setHand, type HandShape } from "./hand";
import { FACE_REST } from "./facePose";
import { emotePose, waveArm } from "./emotePose";
import { volleyPose, type VolleyAct } from "./volleyPose";

const A = CONFIG.avatar;
const S = CONFIG.student, B = CONFIG.riderBody, G = A.gait;
const TAU = Math.PI * 2;
const clamp01 = (x: number): number => Math.min(Math.max(x, 0), 1);
export const smoothstep01 = (x: number): number => { const t = clamp01(x); return t * t * (3 - 2 * t); };


/** Ways to hit or throw a ball: arms up, forearms together down low, a swing over the head, a throw. */
export type PlayKind = "volley" | "bump" | "spike" | "throw";

export interface AvatarState {
  swim?: number; // 0 at the coping, 1 at full immersion
  mode: "walk" | "hang" | "climb";
  speed: number; // horizontal speed, m/s
  grounded: boolean;
  vy: number;
  slide: boolean;
  slideP?: number; // 0..1 through a slide; omitted holds the full slide pose (charge crouch)
  ride: RideModel | null;
  phase: number; // gait phase, radians
  time: number; // seconds, for idle motion
  climbT: number; // 0..1 while climbing
  glide?: boolean; // holding the glider overhead
  web?: "swing" | "zip" | "squirrel" | null; // swinging, hanging on a zip web before the fling, or flying (after a zip, or leaping from a vehicle)
  webTilt?: 1 | -1; // lean direction while swinging, set by which side the anchor is on (the arm never changes)
  webHand?: 0 | 1; // 0 left, 1 right: the hand the web comes from
  webSpeed?: number; // 0..1 of the swing speed cap, banks the body harder
  zipT?: number; // seconds since the zip fired
  zipSec?: number; // the zip's flight time: with it, "squirrel" is the zip fling (crouch, superman, landing); without, the plain superman
  zipFlip?: boolean; // this fling somersaults
  zipAim?: number; // radians the zip web points above level, for the catch pose's arms
  tumbleP?: number | null; // 0..1 through the landing roll, null when not rolling
  flip?: FlipKind; // which way the roll goes (default front)
  // Optional extras for the walking gait; all default to neutral, so a bare state still poses.
  stride?: number; // world meters per gait cycle, the same value advancePhase was given (default strideLen(speed))
  scale?: number; // the rig's root scale, so a short student's feet plant with a shorter local stride
  accel?: number; // forward acceleration, m/s2 (smoothed): lean into a start, back into a stop
  yawRate?: number; // rad/s, positive turning right: bank into the turn
  idleT?: number; // seconds standing still, drives fidgets, looks and the stretch
  noStretch?: boolean; // skip the big arms-up stretch (the player: it read as random hands in the air)
  landT?: number; landVy?: number; // seconds since touching down and the vertical speed at impact (negative)
  player?: boolean; // local, undisguised walker
  style?: GaitStyle;
  wait?: boolean; // waiting at a crosswalk
  chat?: { talk: boolean; t: number; walk?: number } | null; // talking or listening, t seconds into this turn; walk: how much of the gestures (0..1) are kept while walking
  seed?: number; // per-person offset for fidget timing
  punchP?: number | null; // 0..1 through a right-handed attack
  punchMove?: number; // index into CONFIG.avatar.punch.moves
  emote?: PlayingEmote;
  mountedStrike?: MountedAction;
  pedalAngle?: number;
  seatHeight?: number; // hip height above the floor when sitting on furniture
  seat?: SeatKind | null; // sitting on a bench, a lawn chair or the grass
  play?: { kind: PlayKind; k: number } | null; // 0..1 pulse while hitting, throwing or catching in a game
  volley?: VolleyAct | null; // in a volleyball match
  hands?: HandsKind | null; // a phone, a call, a wave or a hand held over the head against rain
  glance?: number; // radians the head is turned, positive right
  sip?: number; // 0..1: the left hand lifts a cup to the mouth
  cup?: boolean; // holding a cup: the left elbow stays at a right angle with the forearm level
  pilot?: boolean; // flying a drone: standing with the radio at the chest, watching it
  pilotUp?: number; // radians the head tips up toward the drone; omitted holds the least (CONFIG.droneNet.nod)
  throwP?: number | null; // 0..1 through taking a drone out of a pocket and throwing it
}

/** 0 front flip, 1 back flip, 2 side flip to the left, 3 side flip to the right. */
export type FlipKind = 0 | 1 | 2 | 3;

export type HandsKind = "look" | "call" | "wave" | "cover" | "umbrella" | "bump" | "hug" | "door" | "blower";

export type SeatKind = "bench" | "chair" | "ground" | "racecar";

/** Per-person walking style: multipliers on stride, arm swing, swing lift and hip sway; slouch, extra elbow bend and arm splay in radians. */
export interface GaitStyle { stride: number; arms: number; lift: number; slouch: number; elbow: number; out: number; sway: number }
export const NEUTRAL_STYLE: GaitStyle = { stride: 1, arms: 1, lift: 1, slouch: 0, elbow: 0, out: 0, sway: 1 };

/** Pure 0..1 hash of an integer seed and a channel. */
const hash = (seed: number, k: number): number => { const x = Math.sin(seed * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };

/** Pure: a student's style from a seed, each field uniform in its CONFIG.crowd.style range. */
export function gaitStyle(seed: number): GaitStyle {
  const R = CONFIG.crowd.style, at = (r: readonly number[], k: number): number => r[0]! + (r[1]! - r[0]!) * hash(seed, k);
  return { stride: at(R.stride, 1), arms: at(R.arms, 2), lift: at(R.lift, 3), slouch: at(R.slouch, 4), elbow: at(R.elbow, 5), out: at(R.out, 6), sway: at(R.sway, 7) };
}

/** Pure: world meters per gait cycle (two steps) at a speed. Slow steps are short, running strides grow with speed. */
export function strideLen(speed: number, mul = 1): number {
  const v = Math.max(0, speed);
  const s = v <= G.walkRef ? G.strideWalk * (v / G.walkRef) ** G.strideExp : G.strideWalk + (G.strideSprint - G.strideWalk) * (v - G.walkRef) / (S.sprint - G.walkRef);
  return s * mul;
}

/** Swing angles are positive forward (arms and legs), lean is positive forward, drop, shiftZ and hipX are meters.
 * Knee and elbow are flex angles (>= 0). Twist turns the shoulders, roll tips the trunk sideways. */
/** The fine joints, all neutral unless something sets them: chest and neck bend (X, positive forward) and turn (Y), shoulder shrug,
 * forearm twist, wrist bend toward the palm, finger curls (0..1, curl controls the last three fingers by default) and toe bend. L and R are the sides. */
export const JOINT_REST = {
  chestLift: 0, chestX: 0, chestY: 0, neckX: 0, neckY: 0, shrugL: 0, shrugR: 0, turnL: 0, turnR: 0, twistL: 0, twistR: 0, wristL: 0, wristR: 0,
  goggles: 0, // both hands form circles around the eyes
  plantR: 0, // right palm supporting the windmill entry
  pairR: 0, // 1 makes the right middle finger follow the index instead of the ring and pinky
  thumbL: 0, thumbR: 0, indexL: 0, indexR: 0, curlL: 0, curlR: 0, toeL: 0, toeR: 0,
  armIn: 0, // meters both arms sit closer to the body than their joints
  cape: 0, // how far a cape is out, 0 none to 1 streaming in the wind
  ...FACE_REST,
};
export type JointPose = typeof JOINT_REST;

export interface AvatarPose extends JointPose {
  legIn: number; flat: number; // thighs angled inward, and feet held level
  legL: number; legR: number; armL: number; armR: number; armOut: number; outR: number; lean: number; drop: number; shiftZ: number;
  kneeL: number; kneeR: number; elbowL: number; elbowR: number; twist: number; roll: number; hipX: number;
  tilt: number; // whole-body roll about the hips, radians, positive tips the head toward the avatar's left
  tumble: number; // whole-body forward rotation about the hips, radians (not blended: the avatar applies it directly)
  spin: number; // whole-body sideways roll about the hips for side flips, radians, positive like tilt (not blended)
  pitch: number; // whole-body forward lean about the hips, radians (blended, unlike tumble)
  footL: number; footR: number; // extra foot pitch, toes up positive (heel strike, push off)
  sway: number; // both legs rolled sideways (radians) so the feet stay put while the hips shift
  stance: number; // whole body turned right of the way it is heading, radians: riding sideways on a board
  look: number; nod: number; // head yaw (positive right) and pitch (positive down), added to the head's own leveling
  bank: number; // lean of the whole body about the feet, radians, positive tips the head to the avatar's left
}

/** Move every pose field a fraction k (0..1) of the way from cur to target. */
export function blendPose(cur: AvatarPose, target: AvatarPose, k: number): AvatarPose {
  const o = { ...target } as AvatarPose;
  for (const key of Object.keys(target) as (keyof AvatarPose)[]) o[key] = cur[key] + (target[key] - cur[key]) * k;
  // A spinning dancer crosses the yaw seam each turn. Ease across it by the short arc.
  const yaw = target.stance - cur.stance;
  if (Math.abs(yaw) > Math.PI) o.stance = target.stance - Math.atan2(Math.sin(yaw), Math.cos(yaw)) * (1 - k);
  return o;
}

/** Gait phase advances with distance travelled, so feet never skate. Pass the stride the pose is given. */
export const advancePhase = (phase: number, speed: number, dt: number, stride: number = A.strideM): number =>
  stride > 1e-6 ? (phase + (speed * dt / stride) * TAU) % TAU : phase;

/** Smoothly turn yaw toward a target along the shortest arc. Exponential, frame rate independent. */
export function smoothYaw(cur: number, target: number, dt: number): number {
  const d = Math.atan2(Math.sin(target - cur), Math.cos(target - cur));
  return cur + d * (1 - Math.exp(-A.yawRate * dt));
}

/** Wheel rotation after rolling dist meters, wrapped to one turn. */
export const wheelSpin = (angle: number, dist: number, radius: number): number => (angle + dist / radius) % TAU;


/** Pure: which branch of avatarPose a state takes. The walker blends poses only for a moment after this changes: blending the gait
 * itself would lag the feet behind the body and make them skate. */
export const poseKind = (s: AvatarState): string =>
  s.swim ? "swim" : s.tumbleP != null ? "tumble" : s.glide ? "glide" : s.web ? s.web : s.mode !== "walk" ? s.mode : s.pilot ? "pilot" : s.seat ? "seat" : s.ride ? "ride" : s.slide ? "slide" : s.grounded ? "ground" : "air";

/** An ankle relative to the hip (z forward) and the ground (y up), local meters, with the foot's pitch (toes up positive). */
export interface Ankle { z: number; y: number; pitch: number }

/** Pure: the ankle for a foot whose flat-foot ankle point is f ahead of the hip, lifted up, pitched. The foot rolls about the heel
 * when the toes are up and about the ball when the heel is up, so whichever point touches the ground does not move. */
export function rockFoot(f: number, up: number, pitch: number): Ankle {
  const c = Math.cos(pitch), sn = Math.sin(Math.abs(pitch)), ah = B.ankle;
  return pitch >= 0
    ? { z: f - G.heelBack * (1 - c) - ah * sn, y: up + G.heelBack * sn + ah * c, pitch }
    : { z: f + G.ballFront * (1 - c) + ah * sn, y: up + G.ballFront * sn + ah * c, pitch };
}

/** Pure: one leg's ankle through its cycle. u is 0..1 from heel strike; the foot is on the ground until duty and its flat-foot point
 * slides back from +e to -e at a steady rate (body speed, so it stays planted), then swings forward along a lifted arc.
 * runT 0..1 turns the walk shape (heel strike) into the run shape (ball strike, heel kicked up behind). roll scales heel and toe pitch. */
export function ankleAt(u: number, duty: number, e: number, lift: number, runT: number, roll: number, extraPitch = 0): Ankle {
  const strike = (G.heelUp + (G.runStrike - G.heelUp) * runT) * roll, off = G.toeOff * roll, back = G.runBack * runT;
  if (u < duty) {
    const k = u / duty;
    const pitch = k < G.heelPhase ? strike * (1 - smoothstep01(k / G.heelPhase)) : k > G.toePhase ? -off * smoothstep01((k - G.toePhase) / (1 - G.toePhase)) : 0;
    return rockFoot(e * (1 - 2 * k) - back, 0, pitch + extraPitch);
  }
  const t = (u - duty) / (1 - duty);
  const f = -e - back + 2 * e * smoothstep01(t ** (1 + G.kickDelay * runT)); // a runner's heel kicks up behind before the knee drives through
  const arc = Math.sin(Math.PI * t ** (1 - G.kickEarly * runT));
  const a = rockFoot(f, lift * arc, -off + (strike + off) * smoothstep01(t) + extraPitch);
  // The shoe hangs from the kicked-up shin instead of staying level; only the shoe turns, the ankle path is unchanged.
  return { ...a, pitch: a.pitch - G.swingPoint * lerp(G.swingPointWalk, 1, runT) * roll * arc };
}

const LEG_MAX = (B.thigh + B.shin) * G.reach;
/** Pure: highest hip (above the ground) that still lets a planted ankle reach the ground with the knee not quite locked. */
export const hipLimit = (a: Ankle): number => a.y + Math.sqrt(Math.max(0, LEG_MAX * LEG_MAX - a.z * a.z));

const wrap01 = (x: number): number => x - Math.floor(x);
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
/** Smooth square wave in -1..1 (holds, then swings over), for weight shifts and looks. */
const holdWave = (x: number): number => Math.tanh(2.5 * Math.sin(x)) / Math.tanh(2.5);
/** Smoothed piecewise target: a new random value in -1..1 every sec seconds, eased over the first ease seconds (a glance, then a hold). */
function glance(t: number, sec: number, ease: number, seed: number): number {
  const n = Math.floor(t / sec), k = smoothstep01((t - n * sec) / ease);
  return lerp(hash(seed, n - 1) * 2 - 1, hash(seed, n) * 2 - 1, k);
}
/** Envelope 0..1 for an action of len seconds starting at t0: eases in and out over edge seconds. */
const envelope = (t: number, len: number, edge: number): number => (t < 0 || t > len ? 0 : smoothstep01(t / edge) * smoothstep01((len - t) / edge));

/** Pure: sitting. Hips drop to the seat, thighs reach forward, feet as far ahead as the seat allows (on the grass the legs stretch out and the arms prop behind). */
function seatPose(p: AvatarPose, s: AvatarState): AvatarPose {
  if (s.seat === "racecar") return racecarPose(p, s);
  const kind = s.seat!, grass = kind === "ground", hipY = s.seatHeight === undefined ? (grass ? 0.12 : kind === "chair" ? 0.4 : 0.46) : s.seatHeight / (s.scale ?? 1);
  const leg = reach(grass ? 0.72 : 0.4, hipY - (grass ? 0.04 : 0) - B.ankle, B.thigh, B.shin, false);
  const pedal = (side: number) => {
    if (s.pedalAngle === undefined) return leg;
    const r = CONFIG.broadway.tours.crankRadius * side;
    return reach(0.31 + r * Math.sin(s.pedalAngle), hipY - B.ankle - 0.14 - r * Math.cos(s.pedalAngle), B.thigh, B.shin, false);
  };
  const left = pedal(-1), right = pedal(1);
  const seed = s.seed ?? 0, sway = Math.sin(s.time * 0.5 + seed) * 0.25;
  return { ...p, drop: hipY - B.hipY, legL: left.angle, legR: right.angle, kneeL: left.bend, kneeR: right.bend, flat: 1,
    armL: grass ? -0.5 : 0.5, armR: grass ? -0.5 : 0.5, elbowL: grass ? 0.1 : 1.1, elbowR: grass ? 0.1 : 1.1, armOut: grass ? 0.25 : 0,
    lean: grass ? -0.12 : 0.06, look: sway, nod: 0.05 };
}

/** Pure: strapped into an open wheel race car: reclined, legs straight out ahead at hip height, both hands forward on the wheel. */
function racecarPose(p: AvatarPose, s: AvatarState): AvatarPose {
  const hipY = (s.seatHeight ?? 0.25) / (s.scale ?? 1), leg = reach(0.9, Math.max(0.02, hipY - B.ankle - 0.12), B.thigh, B.shin, false);
  return { ...p, drop: hipY - B.hipY, legL: leg.angle, legR: leg.angle, kneeL: leg.bend, kneeR: leg.bend, flat: 1, legIn: 0,
    armL: 0.75, armR: 0.75, elbowL: 0.55, elbowR: 0.55, armOut: 0.02, outR: 0, lean: -0.32, look: 0, nod: -0.15, twist: 0, tilt: 0, bank: 0 };
}

/** Pure: flying a drone from the ground. Feet a little apart, knees soft, both hands forward at the chest holding a radio, elbows in, the head tipped up
 * to watch it, and a slow weight shift so the pilot is not a statue. */
function pilotPose(p: AvatarPose, s: AvatarState): AvatarPose {
  const P = CONFIG.droneNet, Q = P.pose, sway = Math.sin(s.time * TAU * Q.swayHz) * Q.sway;
  return { ...p, armL: Q.arm, armR: Q.arm, elbowL: Q.elbow, elbowR: Q.elbow, armOut: Q.armOut, outR: 0, lean: Q.lean + sway, legIn: Q.legIn, flat: 1, hipX: sway * 0.5, nod: -Math.min(P.nodMax, Math.max(P.nod, s.pilotUp ?? 0)) };
}

/** Keys of the drone throw, right arm only: [time, arm swing, elbow, out, lean, twist]. Out of the pocket at the hip, up in front of the chest, wound back, thrown, followed through. */
const THROW_KEYS: readonly (readonly [number, number, number, number, number, number])[] = [
  [0, 0, 0.3, 0, 0, 0], [0.2, -0.55, 0.9, 0.12, 0.02, 0.05], [0.4, 0.9, 1.9, 0.1, 0.03, 0.1], [0.55, -1.1, 0.9, 0.1, -0.04, 0.35], [0.7, 2.1, 0.15, 0.05, 0.1, -0.35], [0.85, 1.6, 0.3, 0.05, 0.06, -0.15], [1, 0.7, 1.2, 0, 0.02, 0],
];

/** Pure: the right arm taking something out of a pocket and throwing it forward, easing through THROW_KEYS. */
export function throwPose(p: AvatarPose, t: number): AvatarPose {
  const q = clamp01(t);
  let i = 1;
  while (i < THROW_KEYS.length - 1 && q > THROW_KEYS[i]![0]) i++;
  const a = THROW_KEYS[i - 1]!, b = THROW_KEYS[i]!, k = smoothstep01((q - a[0]) / (b[0] - a[0]));
  const at = (n: 1 | 2 | 3 | 4 | 5): number => a[n] + (b[n] - a[n]) * k;
  return { ...p, armR: at(1), elbowR: at(2), outR: at(3), lean: p.lean + at(4), twist: p.twist + at(5) };
}

/** Pure: arms up for a volleyball hit or a catch, both forearms out low for a bump, one arm over the head for a spike, a sidearm swing for a throw. */
function playPose(p: AvatarPose, s: AvatarState): AvatarPose {
  const { kind, k } = s.play!;
  if (kind === "volley") return { ...p, armL: p.armL + (1.7 - p.armL) * k, armR: p.armR + (1.7 - p.armR) * k, elbowL: 0.2, elbowR: 0.2, armOut: 0.1, drop: p.drop - 0.08 * k, kneeL: p.kneeL + 0.4 * k, kneeR: p.kneeR + 0.4 * k };
  if (kind === "bump") return { ...p, armL: p.armL + (0.85 - p.armL) * k, armR: p.armR + (0.85 - p.armR) * k, elbowL: p.elbowL * (1 - k), elbowR: p.elbowR * (1 - k), armOut: p.armOut + (-0.12 - p.armOut) * k, outR: p.outR * (1 - k),
    lean: p.lean + 0.28 * k, drop: p.drop - 0.1 * k, kneeL: p.kneeL + 0.5 * k, kneeR: p.kneeR + 0.5 * k };
  if (kind === "spike") return { ...p, armR: p.armR + (2.9 - p.armR) * k, elbowR: p.elbowR + (0.35 - p.elbowR) * k, armL: p.armL + (1.3 - p.armL) * k, twist: p.twist - 0.35 * k, lean: p.lean + 0.12 * k };
  return { ...p, armR: p.armR + (2.1 - p.armR) * k, elbowR: 0.3, armL: p.armL + (0.8 - p.armL) * k, twist: p.twist - 0.4 * k, lean: p.lean + 0.1 * k };
}

/** Pure: what the hands are up to. A phone held at the chest with the head bowed, a phone at the ear, a wave, or both arms over the head. */
function handsPose(p: AvatarPose, s: AvatarState): AvatarPose {
  switch (s.hands) {
    case "look": return { ...p, armR: 0.5, elbowR: 1.5, outR: 0, nod: p.nod + 0.8, lean: p.lean + 0.1 }; // slouched over a phone held low at the belly
    case "call": return { ...p, armR: 0.25, elbowR: 2.5, outR: 0.2, nod: p.nod + 0.05, tilt: p.tilt + 0.07 }; // elbow at the side, forearm up to the ear
    case "wave": return waveArm(p, s.time);
    case "umbrella": return { ...p, armR: 2.2, elbowR: 0.9, outR: 0.12 }; // right fist up holding an umbrella over the head
    case "bump": return { ...p, armR: 1.35, elbowR: 0.25, outR: -0.1 }; // a fist held out to meet another
    case "hug": return { ...p, armL: 1.35, armR: 1.35, elbowL: 0.75, elbowR: 0.75, armOut: 0.28, outR: 0, lean: p.lean + 0.12 };
    case "door": return { ...p, armL: 0.9, elbowL: 0.15, armOut: 0.55, outR: 0 }; // one arm back against a door
    case "blower": return { ...p, armR: 0.55, elbowR: 0.75, outR: 0.1, lean: p.lean + 0.08 }; // a leaf blower at the hip
    case "cover": return { ...p, armL: 2.6, armR: 2.6, elbowL: 1.9, elbowR: 1.9, armOut: 0.15, nod: p.nod + 0.2 };
    default: return p;
  }
}

function mountedStrikePose(p: AvatarPose, action: MountedAction): AvatarPose {
  const config = A.mountedStrike;
  if (action.elapsed >= config.duration) return p;
  const side = strikeSide(action.kind);
  const progress = action.elapsed < config.contactSec
    ? action.elapsed / config.contactSec
    : (config.duration - action.elapsed) / (config.duration - config.contactSec);
  const k = smoothstep01(progress);
  if (strikeIsKick(action.kind)) {
    const { leg, knee, out, lean } = config.kick;
    // Combine sway and leg separation so only the kicking leg moves out from the frame.
    const motion = { sway: p.sway + side * out * k / 2, legIn: p.legIn - out * k / 2, tilt: p.tilt - side * lean * k };
    return side === 1
      ? { ...p, ...motion, legR: lerp(p.legR, leg, k), kneeR: lerp(p.kneeR, knee, k) }
      : { ...p, ...motion, legL: lerp(p.legL, leg, k), kneeL: lerp(p.kneeL, knee, k) };
  }
  const { arm, elbow, out, twist } = config.slap;
  return side === 1
    ? { ...p, armR: lerp(p.armR, arm, k), elbowR: lerp(p.elbowR, elbow, k), outR: p.outR + out * k, twist: p.twist + twist * k }
    : { ...p, armL: lerp(p.armL, arm, k), elbowL: lerp(p.elbowL, elbow, k), armOut: p.armOut + out * k, outR: p.outR - out * k, twist: p.twist - twist * k };
}

/** Emotes that need the cup arm too. */
const TWO_HANDED: ReadonlySet<string> = new Set(["clap", "cheer", "dance", "breakdance", "floss", "griddy", "laugh", "crawl", "sixSeven", "scuba", "aura"]);

/** Pure: the hand shapes that suit what the body is doing. */
function handShapes(p: AvatarPose, s: AvatarState): AvatarPose {
  const both = (shape: HandShape) => setHand(setHand(p, 0, shape), 1, shape);
  p = both((s.ride && s.ride !== "onewheel") || s.web || s.glide || s.pilot || s.mode !== "walk" ? "grip" : "relaxed");
  if (s.hands === "wave") p = setHand(p, 1, "open");
  if (s.hands === "bump") p = setHand(p, 1, "fist");
  if (s.hands === "look" || s.hands === "call" || s.hands === "umbrella" || s.hands === "blower") p = setHand(p, 1, "grip");
  if (s.cup && !s.ride) p = setHand(p, 0, "grip");
  if (s.punchP != null) p = setHand(p, 1, "fist");
  return p;
}

export function avatarPose(s: AvatarState): AvatarPose {
  let p = handShapes(basePose(s), s);
  if (s.swim) return p;
  if (s.hands) p = handsPose(p, s);
  if (s.emote) p = emotePose(p, s.seat ? { ...s.emote, upperOnly: true } : s.emote);
  if (s.mountedStrike && s.ride) p = mountedStrikePose(p, s.mountedStrike);
  if (s.play) p = playPose(p, s);
  if (s.volley) p = volleyPose(p, s.volley, s.speed, s.scale ?? 1, s.grounded);
  if (s.throwP != null) p = throwPose(p, s.throwP);
  if (s.cup && !s.ride && !(s.emote && TWO_HANDED.has(s.emote.kind))) p = s.player
    ? { ...p, armL: p.lean + p.chestX, turnL: 0, elbowL: Math.PI / 2, armOut: A.player.cupOut, outR: p.outR + p.armOut - A.player.cupOut }
    : { ...p, armL: 0.15, elbowL: Math.PI / 2, armOut: 0.03 };
  if (s.sip) {
    const D = A.player.sip, k = s.sip, out = lerp(p.armOut, D.out, k);
    p = { ...p, armL: lerp(p.armL, D.arm, k), elbowL: lerp(p.elbowL, D.elbow, k), turnL: lerp(p.turnL, D.turn, k), shrugL: lerp(p.shrugL, D.shrug, k), armOut: out, outR: p.outR + p.armOut - out, nod: p.nod + D.nod * k };
  }
  if (s.glance) p = { ...p, look: p.look + s.glance };
  const q = s.punchP;
  if (q == null) return p;
  const P = A.punch, M = P.moves[s.punchMove ?? 0]!;
  const w = smoothstep01(q / P.windup), x = smoothstep01((q - P.windup) / P.strike); // draw back, then strike
  const k = w * (1 - smoothstep01((q - 1 + P.recover) / P.recover)); // and ease home
  const at = (key: keyof typeof M.back): number => lerp(M.back[key], M.hit[key], x);
  return { ...p, armR: lerp(p.armR, at("arm"), k), elbowR: lerp(p.elbowR, at("elbow"), k), outR: at("outR") * k, twist: p.twist + at("twist") * k, lean: p.lean + at("lean") * k };
}

type FlingPart = Pick<AvatarPose, "pitch" | "lean" | "armL" | "armR" | "armOut" | "outR" | "elbowL" | "elbowR" | "legL" | "legR" | "kneeL" | "kneeR" | "nod" | "tumble">;
const mixPart = (a: FlingPart, b: FlingPart, k: number): FlingPart => {
  const o = { ...a };
  for (const key of Object.keys(a) as (keyof FlingPart)[]) o[key] = a[key] + (b[key] - a[key]) * k;
  return o;
};

/** Pure: the zip fling t seconds into a flight of sec. Crouched, then superman (the web-hand arm ahead, the other spread wide, the
 * web-hand leg tucked, body flat), held however long the flight runs. A flip somersaults through the middle with knees tucked. */
export function zipFlingPose(t: number, sec: number, hand: 0 | 1, flip: boolean): FlingPart {
  const Z = A.zip, m = clamp01(t / sec), L = hand === 0;
  const sym = (k: { pitch: number; arm: number; elbow: number; out: number; lean: number; leg: number; knee: number }): FlingPart =>
    ({ pitch: k.pitch, lean: k.lean, armL: k.arm, armR: k.arm, armOut: k.out, outR: 0, elbowL: k.elbow, elbowR: k.elbow, legL: k.leg, legR: k.leg, kneeL: k.knee, kneeR: k.knee, nod: 0, tumble: 0 });
  const F = Z.fly, outL = L ? F.leadOut : F.freeOut, outRight = L ? F.freeOut : F.leadOut; // the left arm splays by armOut, the right by armOut + outR
  const fly: FlingPart = { pitch: F.pitch, lean: F.lean, armL: L ? F.lead : F.free, armR: L ? F.free : F.lead, armOut: outL, outR: outRight - outL,
    elbowL: L ? F.leadElbow : F.freeElbow, elbowR: L ? F.freeElbow : F.leadElbow, legL: L ? F.tuck : F.trail, legR: L ? F.trail : F.tuck,
    kneeL: L ? F.tuckKnee : F.trailKnee, kneeR: L ? F.trailKnee : F.tuckKnee, nod: F.nod, tumble: 0 };
  let o = mixPart(sym(Z.crouch), fly, smoothstep01(m / Z.crouchTo));
  if (flip && m > Z.crouchTo && m < Z.flipTo) {
    const q = (m - Z.crouchTo) / (Z.flipTo - Z.crouchTo), T = Z.flipTuck, k = Math.sin(Math.PI * q);
    o = mixPart(o, { ...o, armL: T.arm, armR: T.arm, armOut: 0, outR: 0, elbowL: T.elbow, elbowR: T.elbow, legL: T.leg, legR: T.leg, kneeL: T.knee, kneeR: T.knee }, k);
    o.tumble = smoothstep01(q) * TAU;
  }
  return o;
}

function basePose(s: AvatarState): AvatarPose {
  const p: AvatarPose = { legL: 0, legR: 0, armL: 0, armR: 0, armOut: 0, outR: 0, lean: 0, drop: 0, shiftZ: 0, kneeL: 0, kneeR: 0, elbowL: A.elbowRest, elbowR: A.elbowRest, twist: 0, roll: 0, hipX: 0, tilt: 0, tumble: 0, spin: 0, pitch: 0, legIn: 0, flat: 0,
    footL: 0, footR: 0, sway: 0, stance: 0, look: 0, nod: 0, bank: 0, ...JOINT_REST };
  if (s.swim) {
    const depth = s.swim, effort = clamp01(s.speed / CONFIG.swim.sprint);
    const phase = s.time * TAU * CONFIG.swim.strokeHz;
    const pull = Math.sin(phase), fold = Math.cos(phase), kick = Math.sin(phase * 2);
    const pitch = (.44 + .47 * effort) * depth;
    // Counter-rotate the neck as the torso tips forward. Elbows fold on
    // recovery, then the forearms reach forward and sweep down in opposition.
    return { ...p, pitch, nod: -pitch, shiftZ: -.38 * Math.sin(pitch),
      drop: depth * (-1.27 + .18 * effort + .028 * Math.cos(phase * 2)),
      roll: .09 * pull * depth, twist: .15 * fold * depth,
      armL: pitch + depth * (.90 + .42 * pull), armR: pitch + depth * (.90 - .42 * pull),
      elbowL: .72 - .32 * fold - .16 * pull, elbowR: .72 + .32 * fold + .16 * pull, armOut: .38 * depth,
      legL: depth * (.13 + .32 * kick), legR: depth * (.13 - .32 * kick),
      kneeL: .52 - .32 * kick, kneeR: .52 + .32 * kick, footL: -.5, footR: -.5 };
  }
  if (s.tumbleP != null) {
    const T = A.tumble, e = s.tumbleP * s.tumbleP * (3 - 2 * s.tumbleP); // eased so it starts and ends gently
    const f = s.flip ?? 0, turn = e * TAU, drop = f === 0 ? T.drop : A.releaseFlip.drop;
    return { ...p, tumble: f === 0 ? turn : f === 1 ? -turn : 0, spin: f === 2 ? turn : f === 3 ? -turn : 0, drop, lean: f === 1 ? -T.lean * 0.5 : T.lean,
      armL: T.arm, armR: T.arm, elbowL: T.elbow, elbowR: T.elbow, legL: T.leg, legR: T.leg, kneeL: T.knee, kneeR: T.knee };
  }
  // The glider wins over every web pose: opening it mid swing or zip flight hangs us under the wing instead of keeping Superman.
  if (s.glide) return { ...p, armL: 2.9, armR: 2.9, armOut: 0.12, elbowL: 0.1, elbowR: 0.1, lean: 0.15, legL: -0.15, legR: -0.1, kneeL: 0.2, kneeR: 0.35 };
  if (s.web === "zip") { // the web caught: pitched toward the hit, both hands up the rope, knees tucked
    const C = A.zip.catch, arm = Math.PI / 2 - C.pitch + Math.min(Math.max(s.zipAim ?? 0, -0.6), 1.2); // a very steep web would twist the arms back
    return { ...p, pitch: C.pitch, lean: C.lean, armL: arm, armR: arm, armOut: C.out, elbowL: C.elbow, elbowR: C.elbow, legL: C.leg, legR: C.leg * 0.8, kneeL: C.knee, kneeR: C.knee * 1.1, nod: C.nod };
  }
  if (s.web === "squirrel" && s.zipSec) return { ...p, ...zipFlingPose(s.zipT ?? 0, s.zipSec, s.webHand ?? 1, !!s.zipFlip) };
  if (s.web === "squirrel") { // Superman: first the firing arm points at the web, then both arms stretch ahead
    const Q = A.squirrel, L = s.webHand === 0, shooting = (s.zipT ?? 1) < Q.shootSec;
    const armL = shooting && !L ? Q.trail : Q.reach, armR = shooting && L ? Q.trail : Q.reach;
    const out = shooting ? Q.trailOut : Q.armOut;
    return { ...p, lean: Q.lean, armL, armR, armOut: shooting ? (L ? -out : out) : Q.armOut, legL: Q.leg, legR: Q.leg * 1.05, kneeL: Q.knee, kneeR: Q.knee, elbowL: Q.elbow, elbowR: Q.elbow };
  }
  if (s.mode === "hang") {
    const sway = Math.sin(s.time * 2) * A.hangSway;
    return { ...p, armL: A.hangArm, armR: A.hangArm, legL: sway, legR: -sway, kneeL: 0.2 + sway, kneeR: 0.2 - sway, elbowL: 0.1, elbowR: 0.1 };
  }
  if (s.mode === "climb") {
    const w = Math.sin(s.climbT * 2 * TAU);
    return { ...p, armL: A.climbArm + A.climbSwing * w, armR: A.climbArm - A.climbSwing * w, legL: A.climbSwing * w, legR: -A.climbSwing * w, lean: 0.3 * s.climbT,
      kneeL: 0.7 + 0.5 * w, kneeR: 0.7 - 0.5 * w, elbowL: 0.6 - 0.4 * w, elbowR: 0.6 + 0.4 * w };
  }
  if (s.web) { // swinging: the anchor-side arm reaches up, legs stay straight together, the body banks away from the anchor
    const w = A.web.swing, L = s.webHand === 0;
    return { ...p, armL: L ? w.reach : w.other, armR: L ? w.other : w.reach, armOut: L ? w.out : -w.out, lean: w.lean, twist: L ? 0.25 : -0.25,
      legL: w.leg, legR: w.leg, kneeL: w.knee, kneeR: w.knee, elbowL: L ? 0.15 : 0.7, elbowR: L ? 0.7 : 0.15,
      tilt: (s.webTilt ?? (L ? 1 : -1)) * (w.tiltBase + w.tiltSpeed * (s.webSpeed ?? 0)) };
  }
  if (s.pilot) return pilotPose(p, s);
  if (s.seat) return seatPose(p, s);
  if (s.ride) return { ...p, ...ridePose(s.ride, s.phase) }; // phase is the crank angle on a bike
  if (s.slide) { // drop in fast, glide, then stand back up; lead leg straight, the other tucked under, a trailing hand and a small bank
    const q = s.slideP, e = q == null ? 1 : Math.min(smoothstep01(q / A.slideIn), smoothstep01((1 - q) / (1 - A.slideOut)));
    return { ...p, legL: A.slideLeg * e, legR: A.slideLeg * e * A.slideTuck, armL: A.slideArm * e, armR: -A.slideArm * 0.5 * e, armOut: 0.3 * e, lean: A.slideLean * e, drop: -A.slideDrop * e,
      kneeL: 0.1 * e, kneeR: A.slideTuckKnee * e, elbowL: 0.4, elbowR: 0.4, tilt: A.slideTilt * e, nod: A.slideNod * e };
  }
  if (!s.grounded) {
    // Rising: the lead knee drives up and the other leg trails. Apex: both tuck. Falling: legs reach down for the ground, and in a long fall the arms flail.
    const R = A.air, up = Math.min(Math.max(s.vy / A.vyRef, -1), 1), rise = clamp01(up), fall = clamp01(-up), apex = 1 - rise - fall;
    const mix = (k: { rise: readonly number[]; apex: readonly number[]; fall: readonly number[] }, j: number): number => k.rise[j]! * rise + k.apex[j]! * apex + k.fall[j]! * fall;
    const leadLeg = mix(R.lead, 0), leadKnee = mix(R.lead, 1), trailLeg = mix(R.trail, 0), trailKnee = mix(R.trail, 1);
    const leftLeads = Math.sin(s.phase) >= 0, arm = A.airArm + A.airArmRise * up; // whichever leg was swinging forward leads
    const flail = clamp01((fall - R.flailFrom) / (1 - R.flailFrom)) * Math.sin(s.time * R.flailRate) * R.flail;
    return { ...p, legL: leftLeads ? leadLeg : trailLeg, legR: leftLeads ? trailLeg : leadLeg, kneeL: leftLeads ? leadKnee : trailKnee, kneeR: leftLeads ? trailKnee : leadKnee,
      armL: arm + flail, armR: arm - flail, armOut: A.airArmOut, lean: R.lean + R.leanRise * rise, elbowL: R.elbow, elbowR: R.elbow, nod: R.nodRise * rise + R.nodFall * fall };
  }
  return groundPose(s, p);
}

/** Standing, walking and running: planted-foot IK legs, then idle, waiting, chatting and landing on top. */
function groundPose(s: AvatarState, p: AvatarPose): AvatarPose {
  const st = s.style ?? NEUTRAL_STYLE, v = s.speed, t = s.time, seed = s.seed ?? 0;
  const move = clamp01(v / G.fullWalkAt), runT = clamp01((v - G.walkRef) / (S.sprint - G.walkRef));
  const gaitT = clamp01((v - G.runBlend[0]) / (G.runBlend[1] - G.runBlend[0])), still = 1 - clamp01(v / A.idle.stillSpeed);
  const stride = (s.stride ?? strideLen(v)) / (s.scale ?? 1), duty = lerp(G.dutyWalk, G.dutyRun, gaitT), e = duty * stride / 2;
  const roll = move, lift = lerp(G.liftWalk, G.liftRun, gaitT) * move * st.lift;
  const idleT = s.idleT ?? 0, I = A.idle, W = A.wait, C = A.chat, ST = I.stretch;

  // Idle weight shift: positive puts the weight on the right leg; the free leg relaxes with its heel up.
  const player = s.player && !s.emote && !s.pilot && s.throwP == null && s.punchP == null;
  const P = A.player;
  const shift = still * holdWave(TAU * (idleT + seed * I.seedSec) / (player ? P.idleSec : I.shiftSec));
  let pitchL = -I.relaxHeel * Math.max(0, shift), pitchR = -I.relaxHeel * Math.max(0, -shift);
  if (s.wait) pitchR = W.tap * still * Math.max(0, Math.sin(TAU * W.tapHz * t)); // toe tap, heel down
  // Stretch: a long idle ends in a big reach overhead, up on the toes.
  const sc = idleT - I.stretchAfter, stretch = s.noStretch || s.wait || s.chat || sc < 0 ? 0 : still * envelope(sc % I.stretchEvery, I.stretchSec, ST.edge);
  pitchL -= ST.toes * stretch; pitchR -= ST.toes * stretch;
  // People laugh at the end of their own line, and the listener a little less as the turn passes: a short shake of the hips (before the IK, so the feet stay down).
  const talking = s.chat ? Math.max(still, s.chat.walk ?? 0) : 0;
  const laugh = !s.chat ? 0 : talking * (s.chat.talk ? clamp01((s.chat.t - C.turnSec) / C.laughSec + 1) : CONFIG.crowd.social.laugh.listener * clamp01(1 - s.chat.t / C.laughSec));

  const uL = wrap01((s.phase - Math.PI / 2) / TAU), uR = wrap01(uL + 0.5);
  const aL = ankleAt(uL, duty, e, lift, gaitT, roll, pitchL), aR = ankleAt(uR, duty, e, lift, gaitT, roll, pitchR);
  // Hips ride level through the whole stride, no bob: as low as the longest reach (heel strike or push off) needs to keep that foot planted.
  const midL = Math.PI / 2 + Math.PI * duty;
  const level = Math.min(B.hipY - lerp(G.crouchWalk, G.crouchRun, gaitT) * move,
    hipLimit(ankleAt(0, duty, e, lift, gaitT, roll)), hipLimit(ankleAt(duty * 0.999, duty, e, lift, gaitT, roll)));
  const L = A.land, impact = clamp01((-(s.landVy ?? 0) - L.minVy) / (L.fullVy - L.minVy)), lt = s.landT ?? Infinity;
  const squash = impact * (lt < L.inSec ? lt / L.inSec : Math.exp(-(lt - L.inSec) / L.outSec));
  const breathe = Math.sin(t * TAU * A.breathHz);
  let hip = level + A.breathAmp * still * breathe - L.drop * squash + ST.rise * stretch + C.laugh.shake * laugh * Math.sin(TAU * C.laugh.shakeHz * (s.chat?.t ?? 0));
  if (uL < duty || e < 0.02) hip = Math.min(hip, hipLimit(aL));
  if (uR < duty || e < 0.02) hip = Math.min(hip, hipLimit(aR));
  const ikL = reach(aL.z, hip - aL.y, B.thigh, B.shin, false), ikR = reach(aR.z, hip - aR.y, B.thigh, B.shin, false);

  // Weight: the chest folds just after each heel strike, shoulders and forearms arrive late, and both trail a change of speed.
  const late = s.phase - G.lag, load = lerp(G.chestWalk, G.chestRun, runT) * Math.cos(2 * (late - Math.PI / 2)) * move;
  const accel = Math.min(Math.max(s.accel ?? 0, -G.accelMax), G.accelMax), turn = Math.min(Math.max(s.yawRate ?? 0, -G.yawRateMax), G.yawRateMax);
  const chestX = load - accel * G.accelChest, drag = G.dragElbow * Math.sin(late) * move;
  // Toes stay on the ground while the heel lifts, then straighten in the air. Standing, both feet count as down.
  const toe = (u: number, pitch: number) => Math.max(0, -pitch) * lerp(1, 1 - clamp01((u - duty) / G.toeRelease), move);
  const hipX = -A.hipShift * st.sway * move * Math.cos(s.phase - midL) + (player ? P.idleShift : I.shiftHip) * shift;
  const accelLean = Math.min(Math.max((s.accel ?? 0) * G.accelLean, -G.accelLeanMax), G.accelLeanMax);
  let armL, armR, elbowL, elbowR, armOut, lean, twist, chestY, shoulderRoll;
  const drop = hip - B.hipY;
  let look = 0, nod = 0;

  let turnL = 0, turnR = 0, chestLift = 0, neckY = turn * G.turnHead;
  if (player) {
    const strideValue = ([walk, run]: readonly [number, number]) => lerp(walk, run, runT) * move;
    const drive = Math.sin(s.phase - P.armLag), forearm = Math.sin(late);
    const swing = strideValue(P.swing) * drive + P.relaxArm * shift;
    const back = P.armBack * move + accel * G.accelArm;
    armL = -swing - back;
    armR = swing - back;
    armOut = P.armOut + P.driveOut * Math.abs(drive) * move + I.breathOut * still * breathe;
    // Clear the pack on the backswing, especially when the chest is turned into a sprint.
    turnL = -strideValue(P.elbowOut) * Math.max(0, drive);
    turnR = -strideValue(P.elbowOut) * Math.max(0, -drive);
    const bend = A.elbowRest + strideValue(P.elbow);
    elbowL = bend + strideValue(P.pump) * Math.max(0, -forearm) + P.relaxArm * Math.max(0, -shift);
    elbowR = bend + strideValue(P.pump) * Math.max(0, forearm) + P.relaxArm * Math.max(0, shift);
    lean = strideValue(P.lean);
    // The lower shirt and pelvis follow the leading leg. Turn the chest back past center and steady the gaze.
    twist = strideValue(P.pelvis) * Math.sin(s.phase);
    chestY = -twist - strideValue(P.shoulders) * forearm + turn * G.turnChest + P.idleTurn * shift;
    neckY -= P.follow * (chestY + twist * (1 - A.headTwist));
    shoulderRoll = strideValue(P.roll) * Math.cos(late) - P.idleRoll * shift;
    chestLift = strideValue(P.bounce) * Math.cos(2 * late) + P.breathe * still * breathe;
    const glanceIn = still * smoothstep01((idleT - P.glanceAfter) / I.lookIn);
    look = P.glanceYaw * glanceIn * glance(idleT, P.glanceSec, I.lookEase, seed + 11);
    nod = P.glancePitch * glanceIn * glance(idleT, P.glanceSec, I.lookEase, seed + 12);
  } else {
    const amp = lerp(A.walkSwing, A.runSwing, runT) * move * st.arms, sw = Math.sin(s.phase) * amp;
    const elbow = (arm: number): number => A.elbowRest + st.elbow + move * lerp(A.elbowWalk, A.elbowRun, runT) + A.elbowSwing * Math.max(0, arm) * move;
    const armMid = (G.armFwd - A.walkSwingBack * (1 - runT)) * move; // a walk swings further back than forward
    armL = -sw * A.armScale + armMid - accel * G.accelArm;
    armR = sw * A.armScale + armMid - accel * G.accelArm;
    elbowL = elbow(armL) + Math.max(0, -drag);
    elbowR = elbow(armR) + Math.max(0, drag);
    armOut = A.armRestOut + st.out + I.breathOut * still * breathe;
    twist = -sw * A.twist;
    chestY = -G.shoulderTurn * Math.sin(late) * move + turn * G.turnChest;
    shoulderRoll = Math.cos(s.phase) * A.roll * move + Math.sin(t * TAU * A.idleHz) * A.idleRoll * still - I.counterRoll * I.shiftHip * shift;
    lean = A.leanRun * clamp01(v / S.sprint) + st.slouch;
    if (idleT > I.lookAfter && !s.chat) look = I.look * still * smoothstep01((idleT - I.lookAfter) / I.lookIn) * glance(idleT, I.lookSec, I.lookEase, seed + 11);
  }
  lean += accelLean + L.lean * squash;
  if (s.wait) { // look both ways for cars, now and then a glance at the watch
    look = W.look * still * holdWave(TAU * (t + seed) / (2 * W.lookSec));
    const H = W.watch, watch = still * envelope(((t + seed * W.seedSec) % W.watchEvery) - (W.watchEvery - W.watchSec), W.watchSec, H.edge);
    armL = lerp(armL, H.arm, watch); elbowL = lerp(elbowL, H.elbow, watch); nod = lerp(nod, H.nod, watch); look = lerp(look, H.look, watch);
  }
  if (s.chat) { // the talker talks with the hands in beats, the listener nods and laughs when the turn passes
    const k = talking, beat = TAU * C.beatHz * s.chat.t, T = C.talk, Q = C.laugh;
    if (s.chat.talk) { // two hands on unrelated slow waves, forearms popping up on the beat
      armL = lerp(armL, T.armL + T.waveL * Math.sin(beat * 0.5 + seed), k); armR = lerp(armR, T.armR + T.waveR * Math.sin(beat * 0.37 + 2 + seed), k);
      elbowL = lerp(elbowL, T.elbowL + T.beat * Math.max(0, Math.sin(beat)), k); elbowR = lerp(elbowR, T.elbowR + T.beat * Math.max(0, Math.sin(beat + 2)), k);
      armOut += T.out * k; nod = T.nod * Math.sin(beat) * k; lean += T.lean * k;
    } else {
      nod = C.listen.nod * Math.max(0, Math.sin(TAU * C.listen.nodHz * s.chat.t)) ** 2 * k;
    }
    lean += Q.lean * laugh; nod += Q.nod * laugh; armOut += Q.out * laugh;
  }
  if (stretch > 0) {
    armL = lerp(armL, ST.armL, stretch); armR = lerp(armR, ST.armR, stretch); elbowL = lerp(elbowL, ST.elbowL, stretch); elbowR = lerp(elbowR, ST.elbowR, stretch);
    armOut = lerp(armOut, ST.out, stretch); lean = lerp(lean, ST.lean, stretch); nod = lerp(nod, ST.nod, stretch); look *= 1 - stretch;
  }
  if (squash > 0) { armOut += L.out * squash; armL += L.arm * squash; armR += L.arm * squash; nod += L.nod * squash; }
  // Runners bank into turns like a cyclist (centripetal over gravity); the turn rate is capped so a sudden about-face does not lurch.
  const bank = -Math.min(Math.max(v * turn / S.gravity * G.bank * gaitT, -G.bankMax), G.bankMax);

  return {
    ...p,
    legL: ikL.angle, legR: ikR.angle, kneeL: ikL.bend, kneeR: ikR.bend, footL: aL.pitch, footR: aR.pitch, flat: 1,
    armL, armR, armOut, elbowL, elbowR,
    twist, roll: shoulderRoll,
    hipX, sway: -Math.asin(Math.min(Math.max(hipX / (hip - B.ankle), -0.5), 0.5)), // legs roll under the shifted hips so the feet stay put
    lean, drop, look, nod, bank,
    chestX, neckX: -chestX, // the head stays level over a folding chest
    chestLift, chestY, neckY, turnL, turnR, armIn: player ? P.trim.armIn : 0,
    toeL: toe(uL, aL.pitch), toeR: toe(uR, aR.pitch),
  };
}
