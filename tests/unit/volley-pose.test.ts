import { NullEngine, Scene, Vector3 } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Avatar } from "../../src/player/avatar";
import { avatarPose, type AvatarState } from "../../src/player/avatarAnim";
import { swingSpan, type VolleyAct } from "../../src/player/volleyPose";
import type { Met, Touch } from "../../src/sim/volleySim";

const V = CONFIG.lawnGames.volley, scene = new Scene(new NullEngine()), rig = new Avatar(scene, undefined, false);
const TOP = V.hop ** 2 / (2 * V.hopGravity);
const MET: Record<Touch, Met> = {
  bump: { ...V.stand.bump, up: V.reach.bump }, set: { ...V.stand.set, up: V.reach.set },
  spike: { ...V.stand.spike, up: V.reach.spike - TOP }, serve: V.serve.met,
};
const pose = (volley: VolleyAct, scale = 1, more: Partial<AvatarState> = {}): void => {
  rig.root.scaling.setAll(scale);
  rig.place(0, 0, 0, 0);
  rig.apply(avatarPose({ mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: 1, climbT: 0, stride: 1, scale, volley, ...more }));
  rig.root.computeWorldMatrix(true);
};
const at = (n: { computeWorldMatrix(f: boolean): unknown; getAbsolutePosition(): Vector3; parent: unknown }): Vector3 => {
  const chain = []; for (let x: any = n; x; x = x.parent) chain.unshift(x); // eslint-disable-line @typescript-eslint/no-explicit-any
  for (const x of chain) x.computeWorldMatrix(true);
  return n.getAbsolutePosition().clone();
};
/** Closest the forearm or hand (0 left, 1 right) comes to the middle of the ball. */
const gap = (side: 0 | 1, met: Met): number => {
  const a = at(rig.bones.forearm[side]!), b = rig.handPos(side)!, p = new Vector3(met.side, met.up, met.ahead), ab = b.subtract(a), k = Math.min(1, Math.max(0, Vector3.Dot(p.subtract(a), ab) / ab.lengthSquared()));
  return Vector3.Distance(p, a.add(ab.scale(k)));
};

describe("hands on the ball", () => {
  for (const scale of [0.92, 1, 1.08]) for (const touch of ["bump", "set", "spike", "serve"] as const) it(`${touch}, height ${scale}`, () => {
    pose({ ready: 0, hit: { touch, t: 0, met: MET[touch] }, mood: null }, scale, { grounded: touch !== "spike" });
    const near = touch === "spike" || touch === "serve" ? [gap(1, MET[touch])] : [gap(0, MET[touch]), gap(1, MET[touch])];
    for (const d of near) { expect(d).toBeLessThan(V.ballR + 0.09); expect(d).toBeGreaterThan(0.03); }
  });
  it("holds the ball before a serve", () => {
    pose({ ready: 0, hit: { touch: "serve", t: -Infinity, met: V.serve.met }, mood: null });
    for (const side of [0, 1] as const) expect(gap(side, V.serve.held)).toBeLessThan(V.ballR + 0.06);
  });
});

describe("feet", () => {
  it("stay on the grass in the ready stance and through every swing from the ground", () => {
    const flat = (): number[] => rig.bones.foot.map((f) => at(f as never).y);
    const poses: VolleyAct[] = [{ ready: 1, hit: null, mood: null }];
    for (const touch of ["bump", "set", "serve"] as const) { const [a, b] = swingSpan(touch); for (let t = -a; t < b; t += 0.05) poses.push({ ready: 1, hit: { touch, t, met: MET[touch] }, mood: null }); }
    for (const p of poses) { pose(p); for (const y of flat()) { expect(y - CONFIG.riderBody.ankle).toBeGreaterThan(-0.01); expect(y - CONFIG.riderBody.ankle).toBeLessThan(0.05); } } // up on the toes at most
  });
});

describe("swings", () => {
  it("start and end in the pose under them, and never jump", () => {
    for (const touch of ["bump", "set", "spike"] as const) {
      const [a, b] = swingSpan(touch), s: AvatarState = { mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: 1, climbT: 0 };
      const rest = avatarPose(s), arm = (t: number): number => avatarPose({ ...s, volley: { ready: 0, hit: { touch, t, met: MET[touch] }, mood: null } }).armR;
      expect(arm(-a)).toBeCloseTo(rest.armR); expect(arm(b)).toBeCloseTo(rest.armR);
      for (let t = -a; t < b; t += 1 / 60) expect(Math.abs(arm(t + 1 / 60) - arm(t))).toBeLessThan(0.75);
    }
  });
});
