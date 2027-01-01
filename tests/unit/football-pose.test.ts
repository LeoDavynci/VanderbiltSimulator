import { NullEngine, Scene, Vector3 } from "@babylonjs/core";
import { afterAll, describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Avatar } from "../../src/player/avatar";
import { advancePhase, type AvatarPose, type AvatarState } from "../../src/player/avatarAnim";
import { footballBallSpot, footballPose, THROW_RELEASE, type FootballAct } from "../../src/player/footballPose";
import type { Act } from "../../src/sim/footballTypes";

const actions: Act[] = ["ready", "stance", "run", "block", "throw", "handoff", "catch", "drop", "swat", "juke", "stiffArm", "dive", "tackle", "down", "celebrate", "slump"];
const state: AvatarState = { mode: "walk", speed: 0, phase: 0, time: 0, grounded: true, vy: 0, climbT: 0, slide: false, ride: null };
const base: FootballAct = { act: "ready", actT: 0, pos: "QB", facing: 0, hasBall: true };
const engine = new NullEngine(), scene = new Scene(engine), rig = new Avatar(scene, undefined, "crowd");
afterAll(() => engine.dispose());
function place(a: Partial<FootballAct>, s = state) {
  rig.apply(footballPose(s, { ...base, ...a }));
  rig.root.computeWorldMatrix(true);
  for (const node of rig.root.getDescendants()) node.computeWorldMatrix(true);
  const palm = (i: number) => Vector3.TransformCoordinates(new Vector3(0, -CONFIG.riderBody.forearm, 0), rig.bones.forearm[i]!.getWorldMatrix());
  const { x, y, z } = footballBallSpot(rig);
  return { left: palm(0), right: palm(1), ball: new Vector3(x, y, z) };
}

describe("football poses", () => {
  it("keeps every joint finite at rest and at full stride, including after an act has finished", () => {
    for (const act of actions) for (const speed of [0, 9]) for (const t of [0, 0.1, 0.12, 0.6, 1, 120]) {
      const p = footballPose({ ...state, speed, phase: t, time: t }, { ...base, act, actT: t, hasBall: speed > 0 });
      expect(Object.values(p).every(Number.isFinite), act).toBe(true);
    }
  });

  it("limits changes across every cut and through a sprint, windup, hit and recovery", () => {
    const dt = 1 / 60;
    let largest = 0;
    function compare(p: AvatarPose, q: AvatarPose) {
      for (const k of Object.keys(p) as (keyof AvatarPose)[]) largest = Math.max(largest, Math.abs(q[k] - p[k]));
    }
    for (const act of actions) {
      let pose = footballPose(state, { ...base, act, actT: 0.4 }), phase = 0;
      for (const next of actions) compare(pose, footballPose(state, { ...base, act: next }, pose, dt));
      for (let frame = 0; frame < 90; frame++) {
        phase = advancePhase(phase, 9, dt);
        const next = footballPose({ ...state, speed: 9, time: frame * dt, phase }, { ...base, act, actT: frame * dt, facing: Math.PI }, pose, dt);
        compare(pose, next);
        pose = next;
      }
    }
    expect(largest).toBeLessThan(0.36);
  });

  it("plants both feet before the snap, with the third point at turf level, and drives off a planted foot", () => {
    for (const act of ["ready", "stance", "block"] as const) for (const pos of ["QB", "WR", "LB"] as const) {
      const { right } = place({ act, pos, actT: 0.1 });
      const soles = rig.bones.foot.map((foot) => Vector3.TransformCoordinates(new Vector3(0, -CONFIG.riderBody.ankle, 0), foot.getWorldMatrix()).y);
      expect(Math.min(...soles)).toBeCloseTo(0, 2);
      if (act !== "block") expect(Math.max(...soles)).toBeCloseTo(0, 2);
      if (act === "stance") expect(right.y).toBeCloseTo(0.05, 2);
    }
  });

  it("keeps the grip through the exchange and releases overhead at the sim's 0.12 seconds", () => {
    for (const act of ["ready", "handoff"] as const) {
      const { left, right, ball } = place({ act, actT: 0.19 });
      for (const palm of [left, right]) expect(Vector3.Distance(palm, ball)).toBeLessThan(0.105);
    }
    expect([THROW_RELEASE, CONFIG.football.sim.releaseSec]).toEqual([0.12, 0.12]);
    const wind = place({ act: "throw", actT: CONFIG.football.pose.windSec }), release = place({ act: "throw", actT: THROW_RELEASE });
    expect(wind.ball.z).toBeLessThan(0);
    expect(release.ball.y).toBeGreaterThan(1.65);
    expect(release.ball.z).toBeGreaterThan(0.4);
    expect(Vector3.Distance(release.right, release.ball)).toBeCloseTo(CONFIG.fieldGoal.ball.radius);
    expect(place({ act: "throw", actT: 0.41, hasBall: false }).right.y).toBeLessThan(release.right.y);
  });

  it("aims the palms low, high and back over the shoulder", () => {
    for (const target of [new Vector3(0.07, 0.72, 0.74), new Vector3(0, 1.83, 0.32), new Vector3(0.33, 1.78, -0.13)]) {
      const { left, right } = place({ act: "catch", target, hasBall: false });
      expect(Vector3.Distance(Vector3.Center(left, right), target)).toBeLessThan(0.075);
    }
  });

  it("lies down briefly, faces the hit and springs back to the feet", () => {
    const down = (actT: number) => footballPose(state, { ...base, act: "down", actT, facing: 0.7 });
    expect(down(0.6).stance).toBeCloseTo(0.7);
    expect(down(0.6).tumble).toBeCloseTo(-Math.PI / 2);
    expect(down(1.2).drop).toBeCloseTo(0, 2);
    expect(down(1.2).tumble).toBe(0);
  });
});
