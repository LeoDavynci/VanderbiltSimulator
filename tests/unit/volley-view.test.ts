import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { mulberry32 } from "../../src/props/ambientMath";
import { aimSpot, sideSign, VolleySim, type Side } from "../../src/sim/volleySim";
import { autoAim, ballGaze, camShare, netGaze, volleyView, type VolleyNow } from "../../src/sim/volleyView";

const V = CONFIG.lawnGames.volley, C = V.cam, DT = 1 / 60, SIDES: Side[] = [0, 1];
const turn = (a: number, b: number): number => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));

describe("camera", () => {
  const eye = 1.7;
  it("faces a ball that is away from the player, on either side of the net and behind", () => {
    for (const side of SIDES) for (const [u, v] of [[-3, 6], [3, -6], [0, 7], [2, -7]] as const) {
      expect(turn(ballGaze({ u, v, h: 2 }, { u: 0, v: 0, eye }, side).yaw, Math.atan2(u, v))).toBeLessThan(0.01);
    }
  });
  it("looks over the net when the ball is overhead, and never whips round as it passes", () => {
    for (const side of SIDES) {
      const me = { u: 0, v: sideSign(side) * 5, eye };
      expect(turn(ballGaze({ ...me, h: 4 }, me, side).yaw, netGaze(side).yaw)).toBeLessThan(0.01);
      for (let u = -0.5; u <= 0.5; u += 0.1) expect(turn(ballGaze({ u, v: me.v, h: 3 }, me, side).yaw, netGaze(side).yaw)).toBeLessThan(0.3);
    }
  });
  it("tilts up for a high ball and stays inside its limits", () => {
    const me = { u: 0, v: -5, eye }, at = (h: number): number => ballGaze({ u: 0, v: 2, h }, me, 0).pitch;
    expect(at(5)).toBeGreaterThan(at(1));
    for (const h of [0, 1, 5, 50]) { expect(at(h)).toBeGreaterThanOrEqual(C.pitchMin); expect(at(h)).toBeLessThanOrEqual(C.pitchMax); }
  });
  it("lets go when the mouse moves and comes back after a moment", () => {
    expect(camShare(0)).toBe(0);
    expect(camShare(C.holdSec)).toBe(0);
    expect(camShare(C.holdSec + C.blendSec / 2)).toBeCloseTo(0.5);
    expect(camShare(60)).toBe(1);
  });
});

describe("hits nobody aimed", () => {
  it("land deep and inside the lines, in the corner the player holds toward", () => {
    for (const side of SIDES) for (const u of [-4, 0, 3.8]) for (const steer of [-1, 0, 1]) {
      const ball = { u, v: sideSign(side) * 1.4 }, to = aimSpot(ball, autoAim(ball, side, steer), side);
      expect(Math.abs(to.u)).toBeLessThan(V.width / 2);
      expect(to.v).toBeCloseTo(-sideSign(side) * V.aim.deep);
      if (steer) expect(Math.sign(to.u)).toBe(-sideSign(side) * steer); // right is +u only when looking toward +v
    }
  });
});

describe("serve meter", () => {
  const serve = (side: Side, power: number): string => {
    const sim = new VolleySim(mulberry32(3)), v = sideSign(side) * 7.8, aim = { du: 0, dv: -sideSign(side), down: 0 };
    sim.join(0, v); sim.setHuman(0, v, 0); sim.step(DT);
    for (const p of sim.players) if (!p.human) p.u = 60; // nobody there to touch it
    sim.serve(power, aim);
    for (let t = 0; t < 4; t += DT) {
      sim.step(DT);
      const e = sim.drain().find((x) => x.kind === "point");
      if (e?.kind === "point") return e.side === side ? "in" : e.why;
      if (sim.rally > 1) return "in"; // over, and somebody got to it
    }
    return "nothing";
  };
  it("is green for exactly the serves that go in", () => {
    for (const side of SIDES) {
      const sim = new VolleySim(mulberry32(3)), v = sideSign(side) * 7.8;
      sim.join(0, v); sim.setHuman(0, v, 0); sim.step(DT);
      const z = sim.serveZone({ du: 0, dv: -sideSign(side), down: 0 })!;
      expect(z.to - z.from).toBeGreaterThan(0.2);
      for (const p of [z.from, (z.from + z.to) / 2, z.to]) expect(serve(side, p)).toBe("in");
      expect(serve(side, z.from - 0.08)).not.toBe("in");
      expect(serve(side, z.to + 0.08)).toBe("out");
    }
  });
  it("has no green when the serve would go wide", () => {
    const sim = new VolleySim(mulberry32(3));
    sim.join(0, -7.8); sim.setHuman(0, -7.8, 0); sim.step(DT);
    expect(sim.serveZone({ du: 1, dv: 0.3, down: 0 })).toBeNull();
  });
});

describe("the bar", () => {
  const now: VolleyNow = { phase: "rally", touch: false, mineToServe: false, ourServe: false, behind: false, charge: -1, zone: null, yours: false, ours: false, now: false, touchNo: 1, spike: false, jumping: false, out: false, you: 3, them: 5, said: null };
  const say = (s: Partial<VolleyNow>): string => { const v = volleyView({ ...now, ...s }); return `${v.title}|${v.tone}`; };
  const zone = { from: 0.3, to: 0.7 };
  it("walks the player through a serve", () => {
    const s = { phase: "serve", mineToServe: true, ourServe: true } as const;
    expect(volleyView({ ...now, ...s }).hint).toContain("end line");
    expect(say({ ...s, behind: true, zone })).toBe("Hold click to serve|");
    expect(say({ ...s, behind: true, zone, charge: 0.1 })).toBe("Keep holding|");
    expect(say({ ...s, behind: true, zone, charge: 0.5 })).toBe("Let go now!|good");
    expect(say({ ...s, behind: true, zone, charge: 0.9 })).toBe("Too far|bad");
    expect(say({ ...s, behind: true })).toBe("Face the net|bad");
  });
  it("shows the meter only for our own serve", () => {
    expect(volleyView({ ...now, phase: "serve" }).power).toBeNull();
    expect(volleyView({ ...now, phase: "serve", mineToServe: true, behind: true, zone }).power).toBe(0);
    expect(volleyView(now).power).toBeNull();
  });
  it("says when to hit, and to jump first for a spike", () => {
    expect(say({ yours: true, ours: true })).toBe("Your ball|");
    expect(say({ yours: true, ours: true, now: true })).toBe("Click now!|good");
    expect(say({ yours: true, ours: true, now: true, spike: true })).toBe("Your spike|");
    expect(say({ yours: true, ours: true, now: true, spike: true, jumping: true })).toBe("Click now!|good");
    expect(say({ yours: true, ours: true, out: true })).toBe("Let it go|good");
    expect(say({ yours: true, ours: true, now: true, touch: true })).toBe("Tap HIT now!|good");
  });
  it("counts our touches, calls the point and keeps our score first", () => {
    expect(volleyView({ ...now, ours: true, touchNo: 2 }).text).toBe("Touch 2 of 3");
    const v = volleyView({ ...now, phase: "dead", said: { title: "Your point!", tone: "good", hint: "Out" } });
    expect([v.title, v.tone, v.you, v.them]).toEqual(["Your point!", "good", 3, 5]);
  });
});
