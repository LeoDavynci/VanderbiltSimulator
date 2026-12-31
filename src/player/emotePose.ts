// The emotes, sampled from elapsed time: a lead in, the accent, a hold and a way back. Pure.
import { CONFIG } from "../core/config";
import type { AvatarPose } from "./avatarAnim";
import type { Emote, PlayingEmote } from "./emotes";
import { addMood, type Mood } from "./facePose";
import { setHand } from "./hand";
import { legTo } from "./rideFit";

const E = CONFIG.emotes;
const smooth = (x: number): number => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
/** 0 before from, eased up over rise seconds, held, eased down over fall seconds ending at to. */
const span = (t: number, from: number, to: number, rise: number, fall = rise): number => smooth((t - from) / rise) * smooth((to - t) / fall);
/** The lower body: a released or seated emote leaves these to whatever the body is doing. */
const LEGS: readonly (keyof AvatarPose)[] = ["legL", "legR", "kneeL", "kneeR", "footL", "footR", "toeL", "toeR", "drop", "hipX", "sway", "pitch", "shiftZ", "legIn", "flat", "tilt", "stance"];

const blend = (a: AvatarPose, b: AvatarPose, k: number): AvatarPose => {
  const out = { ...b };
  for (const key of Object.keys(b) as (keyof AvatarPose)[]) out[key] = lerp(a[key], b[key], k);
  return out;
};

/** A smooth curve through values v at times ts, without stopping at each (Catmull-Rom). */
function alongKeys(ts: readonly number[], v: readonly number[], t: number): number {
  let i = 1;
  while (i < ts.length - 1 && t > ts[i]!) i++;
  const slope = (j: number): number => (j <= 0 || j >= ts.length - 1 ? 0 : (v[j + 1]! - v[j - 1]!) / (ts[j + 1]! - ts[j - 1]!));
  const h = ts[i]! - ts[i - 1]!, k = Math.min(1, Math.max(0, (t - ts[i - 1]!) / h)), k2 = k * k, k3 = k2 * k;
  return (2 * k3 - 3 * k2 + 1) * v[i - 1]! + (k3 - 2 * k2 + k) * h * slope(i - 1) + (3 * k2 - 2 * k3) * v[i]! + (k3 - k2) * h * slope(i);
}

/** Both arms at once, the same on each side. */
const arms = (p: AvatarPose, arm: number, elbow: number, out: number): AvatarPose => ({ ...p, armL: arm, armR: arm, elbowL: elbow, elbowR: elbow, armOut: out, outR: 0 });
const face = (p: AvatarPose, mood: Mood): AvatarPose => addMood(p, mood);

/** The wave on its own, shared with the crowd's greetings. */
export function waveArm(p: AvatarPose, t: number): AvatarPose {
  const w = E.wave, s = Math.sin(t * w.rate);
  return setHand({ ...p, armR: w.arm, elbowR: w.elbow, outR: w.out + s * w.swing - p.armOut, shrugR: w.shrug, twistR: w.palm, wristR: Math.sin(t * w.rate - w.lag) * w.flick }, 1, "open");
}

const POSES: Readonly<Record<Emote, (p: AvatarPose, t: number) => AvatarPose>> = {
  wave: (p, t) => face({ ...waveArm(p, t), neckY: E.wave.lookIn }, "happy"),
  // Palms face each other in front of the chest and meet; the gaps between claps are a little uneven.
  clap: (p, t) => {
    const c = E.clap, open = (1 + Math.cos(t * c.rate + c.uneven * Math.sin(t * c.unevenRate))) / 2, turn = c.turn + c.open * open;
    const both = setHand(setHand(arms(p, c.arm, c.elbow, c.out), 0, "open"), 1, "open");
    return face({ ...both, turnL: turn, turnR: turn, twistL: 0, twistR: 0, wristL: 0, wristR: 0 }, "happy");
  },
  // A sidelong grin, then a lean in with the mouth wide open, eyes rolled up and the tongue whipping side to side.
  tongue: (p, t) => {
    const q = E.tongue, out = span(t, q.outAt, E.duration.tongue, q.outSec), s = Math.sin((t - q.outAt) * q.rate) * out;
    return { ...p, lean: p.lean + q.lean * out, neckX: p.neckX + q.neck * out, neckY: p.neckY + q.shake * Math.sin((t - q.outAt) * q.shakeRate) * out, shrugL: q.shrug * out, shrugR: q.shrug * out,
      smile: 1, mouthOpen: q.mouth * out, mouthWide: q.wide * out, gazeX: q.glance * (1 - out), gazeY: smooth((t - q.rollAt) / q.rollSec), eyeClose: q.eyes * out,
      browL: q.brows[0] * out, browR: q.brows[1] * out, browInner: q.scowl * out, tongueOut: out, tongueSide: s };
  },
  // A crouch to load, then fists punch the sky on staggered beats.
  cheer: (p, t) => {
    const c = E.cheer, load = span(t, 0, c.loadSec * 2, c.loadSec), up = smooth((t - c.loadSec) / c.riseSec);
    const low = setHand(setHand({ ...p, drop: p.drop - c.drop * load, kneeL: p.kneeL + c.knee * load, kneeR: p.kneeR + c.knee * load, lean: p.lean + c.lean * load }, 0, "fist"), 1, "fist");
    return face({ ...low, armL: lerp(p.armL, c.arm + Math.sin(t * c.rate) * c.swing, up), armR: lerp(p.armR, c.arm + Math.sin(t * c.rate - c.stagger) * c.swing, up),
      elbowL: c.elbow, elbowR: c.elbow, armOut: c.out, outR: 0, shrugL: c.shrug * up, shrugR: c.shrug * up, chestX: c.chest * up, mouthOpen: c.mouth * up }, "happy");
  },
  // Weight on one foot while the other taps out, shoulders a beat behind, wrists a beat behind those.
  // A low kick-through, switching the supporting arm and sweeping the straight leg across.
  breakdance: (p, t) => {
    const k = span(t, 0, E.duration.breakdance, 0.55), s = Math.sin(t * 5), left = (1 + s) / 2;
    return face(blend(p, { ...p, drop: -0.59, stance: 1.55 * s, lean: -0.39, roll: 0.26 * s,
      armL: -0.65 + 2.4 * left, armR: 1.75 - 2.4 * left, armOut: 0.48, outR: 0,
      elbowL: 0.12, elbowR: 0.12, legIn: -0.48, legL: 2.25 - 0.73 * left, legR: 1.52 + 0.73 * left,
      kneeL: 2.12 * (1 - left), kneeR: 2.12 * left, chestY: -0.44 * s }, k), "happy");
  },
  floss: (p, t) => {
    const swing = Math.sin(9 * t), side = Math.cos(4.5 * t), hipX = -0.14 * swing;
    return face({ ...p, hipX, sway: -Math.asin(hipX / CONFIG.riderBody.hipY), drop: -0.035,
      armOut: -0.91 * swing, outR: 1.82 * swing, armL: 0.22 + 0.67 * side, armR: 0.22 - 0.67 * side,
      elbowL: 0.07, elbowR: 0.07, twist: -0.32 * side, roll: 0.14 * swing }, "happy");
  },
  fratFlick: (p, t) => {
    const beat = Math.sin(7 * t), snap = Math.max(0, Math.sin(7 * t - 0.6)) ** 3;
    return face({ ...p, armR: 1.25 + 0.38 * beat, elbowR: 1.2 - snap, wristR: 0.55 - 1.65 * snap,
      twistR: -0.8 * snap, armL: 0.24, elbowL: 1.45, armOut: 0.35, outR: 0.3,
      chestY: 0.34 * beat, nod: 0.22 * beat, drop: -0.055 * (1 - beat), kneeL: 0.34, kneeR: 0.34 }, "happy");
  },
  shuffle: (p, t) => {
    const s = Math.sin(t * 9), l = Math.max(s, 0), r = Math.max(-s, 0);
    return face({ ...p, legL: l - 0.26 * r, legR: r - 0.26 * l, kneeL: l, kneeR: r,
      toeL: 0.5 * r, toeR: 0.5 * l, armL: -s * 0.65, armR: s * 0.65, elbowL: 1, elbowR: 1,
      drop: 0.065 * Math.abs(s), stance: 0.28 * Math.cos(t * 9), lean: 0.14 }, "happy");
  },
  dance: (p, t) => {
    const d = E.dance, s = Math.sin(t * d.rate), lag = Math.sin(t * d.rate - d.lag);
    const hipX = p.hipX + d.hip * s, legs = CONFIG.riderBody.hipY - CONFIG.riderBody.ankle;
    return face({ ...p, armL: d.arm + lag * d.swing, armR: d.arm - lag * d.swing, elbowL: d.elbow, elbowR: d.elbow, armOut: d.out, outR: 0, chestY: d.twist * lag,
      wristL: d.flick * Math.sin(t * d.rate - 2 * d.lag), wristR: -d.flick * Math.sin(t * d.rate - 2 * d.lag),
      hipX, sway: p.sway - Math.asin(d.hip * s / legs), drop: p.drop - d.drop * Math.abs(s),
      legL: p.legL + d.tap * Math.max(-s, 0), legR: p.legR + d.tap * Math.max(s, 0), kneeL: p.kneeL + d.knee * Math.max(-s, 0), kneeR: p.kneeR + d.knee * Math.max(s, 0),
      toeL: d.toe * Math.max(-s, 0), toeR: d.toe * Math.max(s, 0), neckY: d.look * lag }, "happy");
  },
  // Look, turn the chest, then the arm goes out with one finger and a raised brow.
  point: (p, t) => {
    const q = E.point, look = smooth(t / q.lookSec), out = smooth((t - q.lookSec) / q.rigSec), jab = Math.max(0, Math.sin((t - q.lookSec - q.rigSec) * q.rate)) * q.jab;
    const posed = { ...p, neckY: q.neck * look, chestY: q.chest * out, lean: lerp(p.lean, q.lean, out), armR: lerp(p.armR, q.arm + jab, out), elbowR: lerp(p.elbowR, q.elbow, out), outR: lerp(p.outR, -p.armOut, out), shrugR: q.shrug * out };
    return face(setHand(posed, 1, "point"), "skeptical");
  },
  // A breath in, two uneven bursts folding at the chest with a hand on the belly, then a long breath out.
  laugh: (p, t) => {
    const l = E.laugh, intake = span(t, 0, l.intakeSec * 2, l.intakeSec);
    const burst = span(t, l.first[0], l.first[1], l.edge) + l.second * span(t, l.later[0], l.later[1], l.edge);
    const shake = Math.abs(Math.sin(t * l.rate)) * burst;
    return face({ ...p, chestX: -l.breath * intake + l.fold * burst + l.shake * shake, shrugL: l.shrug * (intake + shake), shrugR: l.shrug * (intake + shake),
      armL: l.belly.arm, elbowL: l.belly.elbow, turnL: l.belly.turn, armR: l.arm, elbowR: l.elbow, armOut: l.belly.out, outR: 0,
      neckX: l.headBack * burst, drop: p.drop - l.bounce * shake, kneeL: p.kneeL + l.knee * shake, kneeR: p.kneeR + l.knee * shake,
      eyeClose: l.eyes * Math.min(1, burst), mouthOpen: l.mouth * Math.min(1, burst) + l.shake * shake }, "happy");
  },
  // On all fours, palms flat, one diagonal pair lifting at a time, then a look up.
  crawl: (p, t) => {
    const c = E.crawl, step = Math.sin(t * c.rate), liftL = Math.max(0, Math.cos(t * c.rate)), liftR = Math.max(0, -Math.cos(t * c.rate));
    const hands = setHand(setHand(p, 0, "open"), 1, "open"), up = smooth((t - c.lookAt) / c.lookSec);
    return face({ ...hands, pitch: c.pitch, drop: c.drop, shiftZ: c.shiftZ, lean: 0, flat: 0, legL: c.pitch - step * c.step, legR: c.pitch + step * c.step,
      kneeL: c.knee + liftR * c.lift, kneeR: c.knee + liftL * c.lift, armL: c.pitch + step * c.step, armR: c.pitch - step * c.step,
      elbowL: c.elbow + liftL * c.lift, elbowR: c.elbow + liftR * c.lift, armOut: 0, outR: 0, twistL: c.palm, twistR: c.palm, wristL: c.wrist, wristR: c.wrist,
      nod: c.nod * (1 - up), neckX: c.lookUp * up }, "worried");
  },
  // Shrug, palms up, the forearms weighing one side against the other.
  sixSeven: (p, t) => {
    const q = E.sixSeven, s = Math.sin(t * q.rate), lag = Math.sin(t * q.rate - q.lag);
    const hands = setHand(setHand(p, 0, "open"), 1, "open");
    return face({ ...hands, armL: q.arm + s * q.swing, armR: q.arm - s * q.swing, elbowL: q.elbow + s * q.bend, elbowR: q.elbow - s * q.bend, armOut: q.out, outR: 0,
      twistL: q.palm, twistR: q.palm, wristL: lag * q.flick, wristR: -lag * q.flick, shrugL: q.shrug + s * q.shrug, shrugR: q.shrug - s * q.shrug, neckY: q.head * s }, "skeptical");
  },
  // Feet apart, arms crossed with the right over the left, a slow breath, and a cape out of nowhere.
  aura: (p, t) => {
    const a = E.aura, up = smooth(t / (a.crossSec * 0.7)), across = smooth((t - a.crossSec * 0.3) / (a.crossSec * 0.7)), breath = Math.sin(t * a.breathRate) * a.breath;
    const hands = setHand(setHand(p, 0, "relaxed"), 1, "relaxed"), L = a.left, R = a.right;
    return face({ ...hands, armL: lerp(p.armL, L.arm, up), armR: lerp(p.armR, R.arm, up), elbowL: lerp(p.elbowL, L.elbow, up), elbowR: lerp(p.elbowR, R.elbow, up),
      armOut: lerp(p.armOut, L.out, up), outR: lerp(p.outR, R.out - L.out, up), turnL: L.turn * across, turnR: R.turn * across,
      wristL: L.wrist * across, wristR: R.wrist * across, legL: 0, legR: 0, kneeL: 0, kneeR: 0, legIn: -a.stance, drop: a.drop, lean: 0, chestX: a.chest * up + breath, nod: a.chin * up,
      cape: smooth((t - a.capeAt) / a.burstSec) }, "annoyed");
  },
  // Holding the nose with one hand, fanning with the other: the hips swing low from foot to foot while the head stays put.
  scuba: (p, t) => {
    const q = E.scuba, B = CONFIG.riderBody, u = q.startAt + t / q.loopSec, TAU = Math.PI * 2;
    const on = span(t, E.easeSec, E.duration.scuba - E.easeSec, q.settleSec), side = -Math.sin(u * TAU) * on, fan = Math.sin(u * TAU * q.waves);
    const hipX = q.hip * side, drop = -on * (q.drop + q.dip * Math.cos(2 * u * TAU) + q.bob * Math.cos(4 * u * TAU));
    // Each ankle has a place on the floor and only leaves it to step, so the feet never slide.
    const leg = (i: 0 | 1) => {
      const s = i ? 1 : -1, v = u + (i ? 0 : 0.5), [from, to] = q.feet[i];
      const inside = span(v - Math.floor(v), q.in[0], q.in[1], q.inSec, q.outSec), dancing = span(t, from, to, q.stepSec);
      const step = 4 * Math.max(inside * (1 - inside) * dancing, dancing * (1 - dancing));
      return { ...legTo(lerp(B.hipX, lerp(q.wide, q.narrow, inside), dancing) - s * hipX - B.hipX, 0, B.hipY + drop - B.ankle - q.lift * step), toe: -q.toe * step };
    };
    const l = leg(0), r = leg(1), out = q.nose.out + side * q.rollOut;
    return { ...setHand(setHand(p, 0, "open"), 1, "relaxed"), hipX, drop, roll: q.roll * side, legIn: -(l.out + r.out) / 2, sway: (r.out - l.out) / 2, flat: 1,
      legL: l.angle, legR: r.angle, kneeL: l.bend, kneeR: r.bend, footL: l.toe, footR: r.toe, toeL: 0, toeR: 0,
      lean: 0, tilt: 0, twist: 0, look: 0, nod: 0, chestX: 0, chestY: 0, neckX: 0, neckY: 0,
      armL: q.nose.arm, elbowL: q.nose.elbow, armOut: out, turnL: q.nose.turn, twistL: q.nose.palm, wristL: q.nose.wrist, shrugL: q.nose.shrug + side * q.rollShrug,
      armR: q.fan.arm, elbowR: q.fan.elbow, outR: q.fan.out - out, turnR: q.fan.turn - fan * q.waveTurn, twistR: q.fan.palm - fan * q.wavePalm, wristR: q.fan.wrist + fan * q.wave, shrugR: 0 };
  },
  // Underhand: the arm swings back, comes through and lets go.
  feedToss: (p, t) => {
    const q = E.feedToss, back = smooth(t / q.backSec), swing = smooth((t - q.swingAt) / q.swingSec);
    return face({ ...setHand(p, 1, swing > 0.6 ? "open" : "grip"), armR: lerp(lerp(p.armR, q.back, back), q.through, swing), elbowR: q.elbow, lean: p.lean + q.lean * back, nod: q.nod }, "happy");
  },
  // A place kick with the right foot: plant, whip the leg through, follow through high. The hips sink as the planted leg bends.
  kick: (p, t) => {
    const q = E.kick, B = CONFIG.riderBody, at = (key: Exclude<keyof typeof q.keys, "t">): number => alongKeys(q.keys.t, q.keys[key], t);
    const legL = at("legL"), kneeL = at("kneeL");
    return { ...p, legR: at("legR"), kneeR: at("kneeR"), footR: q.toe * span(t, 0.27, 0.8, 0.12), legL, kneeL, legIn: 0,
      drop: B.thigh * (Math.cos(legL) - 1) + B.shin * (Math.cos(legL - kneeL) - 1),
      armL: at("armL"), armR: at("armR"), elbowL: 0.35, elbowR: 0.5, armOut: q.armOut, outR: 0, lean: at("lean"), chestY: at("twist"), nod: 0.25 * span(t, 0, 0.6, 0.15) };
  },
  // Down on one knee, the open hand held out low and the other arm resting on the raised knee.
  feedHand: (p, t) => {
    const q = E.feedHand, k = smooth(t / q.downSec) * smooth((E.duration.feedHand - t) / q.downSec), s = Math.sin(t * q.swayRate) * q.sway;
    const down = { ...setHand(p, 1, "open"), drop: q.drop, legL: q.legL, kneeL: q.kneeL, legR: q.legR, kneeR: q.kneeR, flat: 1, lean: q.lean, armR: q.arm + s, elbowR: q.elbow, armOut: 0, outR: 0, twistR: q.palm,
      armL: q.rest.arm, elbowL: q.rest.elbow, nod: q.nod };
    return face(blend(p, down, k), "happy");
  },
};

const eased = (e: PlayingEmote): number => (e.weight ?? 1) * span(e.elapsed, 0, E.duration[e.kind], E.easeSec);

/** The pose with the emote laid over it, fading in and out. */
export function emotePose(p: AvatarPose, emote: PlayingEmote): AvatarPose {
  const to = POSES[emote.kind](p, emote.elapsed), k = eased(emote), out = { ...p };
  for (const key of Object.keys(out) as (keyof AvatarPose)[]) if (!(emote.upperOnly && LEGS.includes(key))) out[key] = lerp(p[key], to[key], k);
  return out;
}
