import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import type { V3 } from "../../src/modes/snow";
import { avatarPose, type AvatarState } from "../../src/player/avatarAnim";
import { ballPose, BODY_REST, dribbleHandTarget, holdHands, holdSpot, shotBody, shotHands, shotSpot, type HandTarget } from "../../src/player/ballPose";

const S = CONFIG.basketball.shot, R = CONFIG.basketball.ball.r, L = CONFIG.riderBody;
const apart = (a: V3, b: V3): number => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
const dot = (a: V3, b: V3): number => a.x * b.x + a.y * b.y + a.z * b.z;
/** The palm sits this far off the middle of the ball. */
const palmGap = (h: HandTarget, c: V3): number => {
  const p = CONFIG.basketball.pose, k = { x: h.wrist.x + h.fingers.x * p.palmUp, y: h.wrist.y + h.fingers.y * p.palmUp, z: h.wrist.z + h.fingers.z * p.palmUp };
  return apart(k, c);
};

describe("hands on the ball", () => {
  it("touch it with the palm, fingers square to the palm, in a hold and a dribble", () => {
    const c = holdSpot(false);
    for (const h of [...holdHands(c), dribbleHandTarget(c)]) {
      expect(palmGap(h, c)).toBeCloseTo(R + CONFIG.basketball.pose.palmOut, 5);
      expect(dot(h.palm, h.fingers)).toBeCloseTo(0, 5);
    }
  });
  for (const first of [false, true]) it(`carry it through a shot without a jump, ${first ? "first" : "third"} person`, () => {
    const from = holdSpot(first), dt = 1 / 240;
    let ball = shotSpot(0, first, from), hands = shotHands(0, ball, first);
    expect(apart(ball, from)).toBeLessThan(0.001);
    for (let t = dt; t < S.releaseSec + S.followSec + S.lowerSec; t += dt) {
      const b = shotSpot(Math.min(t, S.releaseSec), first, from), h = shotHands(t, b, first);
      expect(apart(b, ball), `ball at ${t}`).toBeLessThan(0.06);
      for (const s of [0, 1] as const) expect(apart(h[s].wrist, hands[s].wrist), `hand ${s} at ${t}`).toBeLessThan(0.07);
      ball = b; hands = h;
    }
    expect(hands[1].weight).toBeLessThan(0.01);
  });
  it("keeps the ball at the bottom of a first person view that tips up", () => {
    const eye = CONFIG.student.eyeHeight, below = (pitch: number): number => { const h = holdSpot(true, 0, pitch); return pitch - Math.atan2(h.y - eye, h.z); };
    expect(below(0.4) - below(0)).toBeLessThan(0.15);
  });
});

describe("the body", () => {
  const stand: AvatarState = { mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: 0, climbT: 0 };
  /** Height of an ankle over the ground from the pose's own angles. */
  const ankle = (drop: number, leg: number, knee: number): number => L.hipY + drop - L.thigh * Math.cos(leg) - L.shin * Math.cos(leg - knee);
  it("keeps the feet on the floor through the crouch and goes up on the toes at the release", () => {
    for (let t = 0; t < 1.3; t += 0.02) {
      const b = shotBody(t, 0.4), p = ballPose(avatarPose(stand), b, 1, [1, 1]);
      expect(Math.abs(ankle(p.drop, p.legL, p.kneeL) - L.ankle - b.rise)).toBeLessThan(0.012); // a straight leg set a little forward is a few mm short
      expect(Math.abs(ankle(p.drop, p.legR, p.kneeR) - L.ankle - b.rise)).toBeLessThan(0.012); // a straight leg set a little forward is a few mm short
    }
  });
  it("leaves the legs of a walk or a jump alone", () => {
    const p = avatarPose({ ...stand, speed: 4, phase: 1 }), q = ballPose(p, { ...BODY_REST, drop: 0.2, lean: 0.2 }, 0, [0, 0]);
    expect([q.legL, q.legR, q.kneeL, q.kneeR, q.drop]).toEqual([p.legL, p.legR, p.kneeL, p.kneeR, p.drop]);
  });
});
