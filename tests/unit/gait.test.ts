import { NullEngine, Scene, type TransformNode, Vector3 } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Avatar } from "../../src/player/avatar";
import { advancePhase, ankleAt, avatarPose, gaitStyle, hipLimit, poseKind, rockFoot, strideLen, type AvatarState } from "../../src/player/avatarAnim";

const G = CONFIG.avatar.gait, S = { ...CONFIG.student, walk: G.walkRef }, B = CONFIG.riderBody; // walk: a typical walking gait
const base: AvatarState = { mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: 0, climbT: 0 };
const HEEL = new Vector3(0, -B.ankle, -G.heelBack), BALL = new Vector3(0, -B.ankle, G.ballFront);

/** Walk the bare rig in a straight line for two cycles and record, per foot, the heel and ball in world space while that foot is planted. */
function walk(speed: number, scale: number, player: boolean) {
  const rig = new Avatar(new Scene(new NullEngine()), undefined, false), nodes = rig.root.getDescendants(false) as TransformNode[];
  rig.root.scaling.setAll(scale);
  const stride = strideLen(speed), dt = 1 / 240, duty = G.dutyWalk + (G.dutyRun - G.dutyWalk) * Math.min(1, Math.max(0, (speed - G.runBlend[0]) / (G.runBlend[1] - G.runBlend[0])));
  let phase = 0, z = 0;
  const out = [[], []] as { u: number; heel: Vector3; ball: Vector3 }[][];
  for (let t = 0; t < 2 * stride / speed; t += dt) {
    rig.place(0, 0, z, 0);
    rig.apply(avatarPose({ ...base, speed, phase, stride, scale, time: t, player }));
    rig.root.computeWorldMatrix(true);
    for (const n of nodes) n.computeWorldMatrix(true);
    rig.bones.foot.forEach((f, i) => {
      const u = (((phase - Math.PI / 2) / (2 * Math.PI) + i * 0.5) % 1 + 1) % 1;
      if (u < duty) out[i]!.push({ u: u / duty, heel: Vector3.TransformCoordinates(HEEL, f.getWorldMatrix()), ball: Vector3.TransformCoordinates(BALL, f.getWorldMatrix()) });
    });
    phase = advancePhase(phase, speed, dt, stride);
    z += speed * dt;
  }
  return out;
}

/** Largest horizontal drift of a point over a run of samples, and the lowest it went. */
function drift(samples: Vector3[]): { slide: number; low: number } {
  const a = samples[0]!;
  return { slide: Math.max(...samples.map((b) => Math.hypot(b.x - a.x, b.z - a.z))), low: Math.min(...samples.map((b) => b.y)) };
}

describe("planted-foot gait", () => {
  it("the stride grows with speed and matches the phase advance", () => {
    expect(strideLen(0)).toBe(0);
    expect(strideLen(1.4)).toBeLessThan(strideLen(S.walk));
    expect(strideLen(S.sprint)).toBeCloseTo(G.strideSprint, 6);
    expect(advancePhase(0, 2, 1, 4)).toBeCloseTo(Math.PI, 6);
    expect(advancePhase(1, 0, 1, 0)).toBe(1); // no stride, no step
  });
  it("rocking the foot keeps the heel or ball where the flat foot had it", () => {
    const heel = (a: ReturnType<typeof rockFoot>) => [a.z - G.heelBack * Math.cos(a.pitch) + B.ankle * Math.sin(a.pitch), a.y - G.heelBack * Math.sin(a.pitch) - B.ankle * Math.cos(a.pitch)];
    const [hz, hy] = heel(rockFoot(0.2, 0, 0.3));
    expect(hz).toBeCloseTo(0.2 - G.heelBack, 6);
    expect(hy).toBeCloseTo(0, 6);
    const a = rockFoot(-0.2, 0, -0.5), q = 0.5;
    expect(a.z + G.ballFront * Math.cos(q) - B.ankle * Math.sin(q)).toBeCloseTo(-0.2 + G.ballFront, 6);
    expect(a.y - G.ballFront * Math.sin(q) - B.ankle * Math.cos(q)).toBeCloseTo(0, 6);
  });
  it("the stance ankle moves back at a steady rate", () => {
    const zs = [0.3, 0.4, 0.5].map((u) => ankleAt(u * 0.6, 0.6, 0.4, 0.1, 0, 1).z);
    expect(zs[0]! - zs[1]!).toBeCloseTo(zs[1]! - zs[2]!, 6);
    expect(hipLimit({ z: 0, y: B.ankle, pitch: 0 })).toBeLessThanOrEqual(B.hipY);
  });
  for (const [label, speed, scale] of [["crowd walk", 1.4, 1], ["walk", S.walk, 1], ["jog", 4.5, 1], ["sprint", S.sprint, 1], ["short walk", S.walk, 0.92], ["tall sprint", S.sprint, 1.08]] as const) {
    it(`${label}: planted feet do not slide or sink`, () => {
      for (const player of [false, true]) for (const all of walk(speed, scale, player)) {
        const start = all.findIndex((f, i) => i > 0 && f.u < all[i - 1]!.u), end = all.findIndex((f, i) => i > start && f.u < all[i - 1]!.u);
        const foot = all.slice(start, end); // one whole stance, strike to push off
        // The heel is planted from strike until it lifts; the ball from flat until push off.
        const heel = drift(foot.filter((f) => f.u < G.toePhase).map((f) => f.heel)), ball = drift(foot.filter((f) => f.u > G.heelPhase).map((f) => f.ball));
        expect(heel.slide, "heel slide").toBeLessThan(0.015 * scale);
        expect(ball.slide, "ball slide").toBeLessThan(0.015 * scale);
        expect(Math.min(heel.low, ball.low), "sinks").toBeGreaterThan(-0.012);
        expect(Math.min(...foot.map((f) => Math.min(f.heel.y, f.ball.y))), "floats").toBeLessThan(0.012);
      }
    });
  }
  it("the player drives the opposite arm and shoulder forward and bounces above the planted legs", () => {
    for (const speed of [CONFIG.student.walk, S.sprint]) {
      const phase = Math.PI / 2 + G.lag, state = { ...base, speed, phase };
      const npc = avatarPose(state), strike = avatarPose({ ...state, player: true });
      const pass = avatarPose({ ...state, player: true, phase: phase + Math.PI / 2 });
      expect(strike.armR - strike.armL).toBeGreaterThan(npc.armR - npc.armL + 0.5);
      expect(strike.lean).toBeGreaterThan(npc.lean + 0.06);
      expect(strike.twist).toBeGreaterThan(0.05);
      expect(strike.twist + strike.chestY).toBeLessThan(-0.2);
      expect(pass.chestLift - strike.chestLift).toBeGreaterThan(0.05);
      expect(strike.drop).toBe(npc.drop);
    }
  });
  it("a sprint has a flight phase and a walk never does", () => {
    const air = (speed: number) => { const d = G.dutyWalk + (G.dutyRun - G.dutyWalk) * Math.min(1, Math.max(0, (speed - G.runBlend[0]) / (G.runBlend[1] - G.runBlend[0]))); return d < 0.5; };
    expect(air(S.sprint)).toBe(true);
    expect(air(S.walk)).toBe(false);
  });
  it.each([false, true])("standing feet stay planted through weight shifts and glances (player %s)", (player) => {
    const rig = new Avatar(new Scene(new NullEngine()), undefined, false), nodes = rig.root.getDescendants(false) as TransformNode[];
    const ankles: Vector3[][] = [[], []];
    let shifted = 0, looked = 0;
    for (let t = 0; t < 20; t += 0.25) {
      const p = avatarPose({ ...base, time: t, idleT: t, player, noStretch: player });
      shifted = Math.max(shifted, Math.abs(p.hipX)); looked = Math.max(looked, Math.abs(p.look));
      rig.apply(p);
      rig.root.computeWorldMatrix(true);
      for (const n of nodes) n.computeWorldMatrix(true);
      rig.bones.foot.forEach((f, i) => ankles[i]!.push(Vector3.TransformCoordinates(BALL, f.getWorldMatrix())));
    }
    expect(shifted).toBeGreaterThan(player ? 0.03 : 0.02);
    expect(looked).toBeGreaterThan(player ? 0.5 : 0.2);
    for (const a of ankles) expect(drift(a).slide).toBeLessThan(0.01);
  });
  it("a long idle stretches, a crosswalk wait looks both ways, a talker gestures", () => {
    const I = CONFIG.avatar.idle, stretch = avatarPose({ ...base, idleT: I.stretchAfter + I.stretchSec / 2 });
    expect(stretch.armL).toBeGreaterThan(2.5);
    const looks = [0, 1, 2, 3, 4, 5].map((t) => avatarPose({ ...base, wait: true, time: t, idleT: t }).look);
    expect(Math.max(...looks)).toBeGreaterThan(0.4);
    expect(Math.min(...looks)).toBeLessThan(-0.4);
    const talk = avatarPose({ ...base, chat: { talk: true, t: 1 } });
    expect(talk.elbowL).toBeGreaterThan(1);
  });
  it("landing squashes the hips by impact, a soft step does not", () => {
    const hard = avatarPose({ ...base, landT: 0.06, landVy: -12 }), soft = avatarPose({ ...base, landT: 0.06, landVy: -2 }), rest = avatarPose(base);
    expect(hard.drop).toBeLessThan(rest.drop - 0.12);
    expect(soft.drop).toBeCloseTo(rest.drop, 6);
    expect(hard.kneeL).toBeGreaterThan(rest.kneeL + 0.5); // the knees take it, the feet stay down
  });
  it("leans into a start and into a turn", () => {
    const walk = { ...base, speed: S.walk };
    expect(avatarPose({ ...walk, accel: 10 }).lean).toBeGreaterThan(avatarPose(walk).lean + 0.05);
    expect(avatarPose({ ...walk, accel: -10 }).lean).toBeLessThan(avatarPose(walk).lean);
    expect(avatarPose({ ...base, speed: S.sprint, yawRate: 2 }).bank).toBeLessThan(-0.1); // turning right tips the head right
  });
  it("weight: the chest folds after each strike, the shoulders oppose late, toes stay down at push off", () => {
    const walk = { ...base, speed: S.walk, stride: strideLen(S.walk) }, at = (phase: number) => avatarPose({ ...walk, phase });
    const strike = Math.PI / 2 + G.lag;
    expect(at(strike).chestX).toBeCloseTo(G.chestWalk, 6);
    expect(at(strike + Math.PI).chestX).toBeCloseTo(G.chestWalk, 6);
    expect(at(strike + Math.PI / 2).chestX).toBeCloseTo(-G.chestWalk, 6);
    for (let i = 0; i < 32; i++) {
      const p = at((i / 32) * 2 * Math.PI);
      expect(p.neckX).toBeCloseTo(-p.chestX, 9);
      if (p.footL > -0.01) expect(p.toeL).toBeLessThan(0.02);
    }
    const pushOff = at(Math.PI / 2 + 2 * Math.PI * (G.dutyWalk - 0.01));
    expect(pushOff.toeL).toBeCloseTo(-pushOff.footL, 6);
    const rest = avatarPose(base);
    for (const v of [rest.chestX, rest.chestY, rest.neckY, rest.toeL, rest.toeR]) expect(Math.abs(v)).toBe(0);
  });
  it("starts, stops and turns carry the upper body", () => {
    const walk = { ...base, speed: S.walk }, steady = avatarPose(walk), go = avatarPose({ ...walk, accel: 8 }), stop = avatarPose({ ...walk, accel: -8 });
    expect(go.armL).toBeLessThan(steady.armL);
    expect(stop.armL).toBeGreaterThan(steady.armL);
    expect(go.chestX).toBeLessThan(steady.chestX);
    expect(avatarPose({ ...walk, yawRate: 2 }).neckY).toBeGreaterThan(0.1);
    expect(avatarPose({ ...walk, yawRate: 100 }).neckY).toBeCloseTo(G.yawRateMax * G.turnHead, 6);
  });
  it("students differ, deterministically", () => {
    expect(gaitStyle(3)).toEqual(gaitStyle(3));
    expect(gaitStyle(3).arms).not.toBeCloseTo(gaitStyle(4).arms, 3);
    for (let i = 0; i < 50; i++) { const g = gaitStyle(i); expect(g.stride).toBeGreaterThanOrEqual(0.9); expect(g.stride).toBeLessThanOrEqual(1.1); }
  });
  it("walking, idling and landing share one pose kind, so the walker never blends (and skates) the gait; jumps and slides do not", () => {
    const k = poseKind(base);
    for (const extra of [{ speed: S.sprint }, { speed: 1.4, wait: true }, { idleT: 30 }, { landT: 0.01, landVy: -10 }, { chat: { talk: true, t: 1 } }]) expect(poseKind({ ...base, ...extra })).toBe(k);
    expect(poseKind({ ...base, grounded: false })).not.toBe(k);
    expect(poseKind({ ...base, slide: true })).not.toBe(k);
    expect(poseKind({ ...base, ride: "bike" })).not.toBe(k);
  });
});

describe("level hips", () => {
  it("walking, running and idling do not bob", () => {
    for (const speed of [0, 1.4, S.walk, 4.5, S.sprint]) {
      const drops = Array.from({ length: 64 }, (_, i) => avatarPose({ ...base, speed, phase: (i / 64) * 2 * Math.PI, stride: strideLen(speed), time: i / 8 }).drop);
      expect(Math.max(...drops) - Math.min(...drops), `speed ${speed}`).toBeLessThan(0.008);
    }
  });
});

describe("punch and knockdown", () => {
  it("each move draws back, strikes with the right arm and ends where it began", () => {
    const rest = avatarPose(base), P = CONFIG.avatar.punch;
    P.moves.forEach((m, punchMove) => {
      const at = (punchP: number) => avatarPose({ ...base, punchMove, punchP });
      expect(at(P.windup).armR).toBeCloseTo(m.back.arm, 6);
      expect(at(P.windup + P.strike).armR).toBeCloseTo(m.hit.arm, 6);
      expect(at(1).armR).toBeCloseTo(rest.armR, 6);
      expect(at(1).outR).toBeCloseTo(0, 6);
    });
  });
});

describe("shoes in the air and chase speeds", () => {
  it("a sprinter's swinging shoe points well down, a planted one stays flat", () => {
    const swing = ankleAt(0.6, 0.26, 0.4, 0.4, 1, 1), planted = ankleAt(0.13, 0.26, 0.4, 0.4, 1, 1);
    expect(swing.pitch).toBeLessThan(-0.8);
    expect(Math.abs(planted.pitch)).toBeLessThan(0.1);
  });
  it("nobody who is out to get the player can catch a sprint, and the slow ones cannot catch a run", () => {
    const C = CONFIG.avatar.chase;
    expect(C.speedMax).toBeLessThan(S.sprint);
    expect(C.speedMin).toBeLessThan(S.run);
  });
});
