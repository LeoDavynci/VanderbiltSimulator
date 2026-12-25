import { describe, expect, it } from "vitest";
import { STADIUM_MASSING } from "../../shared/fitStadium";
import { CONFIG } from "../../src/core/config";
import { bounceOff, callOf, ENDS, goalYaw, inZone, kickDistance, kickVelocity, launch, needleAt, onField, stepFlight, sweepRate, teeProblem, toLocal, toWorld, yards, zoneHalf, type Flight, type Spot } from "../../src/modes/kick";
import { kickCounts } from "../../src/net/kickBoard";
import { parseKickOut } from "../../src/net/protocol";

const K = CONFIG.fieldGoal, F = CONFIG.stadium.field;

/** Fly a kick until it is called and lies still. */
function fly(s: Spot, needle: number): Flight & { high: number; sec: number } {
  let f = launch(s, kickVelocity(s, needle, zoneHalf(kickDistance(s)))), high = 0, sec = 0;
  while (sec < 30 && !(f.result && f.rest)) { f = stepFlight(f, K.stepSec, 0, () => 0.5); high = Math.max(high, f.p.y); sec += K.stepSec; }
  return { ...f, high, sec };
}
const spots: Spot[] = [];
for (let z = K.minM; z <= F.uEnd - F.uStart; z += 4) for (const slope of [-K.maxSlope, -0.5, 0, 0.3, K.maxSlope]) if (!teeProblem(1, { x: slope * z * 0.999, z: -z })) spots.push({ x: slope * z * 0.999, z: -z });

describe("the field", () => {
  it("shares the stadium's bearing and puts both goals on their end lines, facing each other", () => {
    expect(K.grid).toBe(STADIUM_MASSING.grid);
    const [n, s] = ENDS.map((e) => toWorld(e, { x: 0, z: 0 })) as [Spot, Spot];
    expect(n.x).toBeCloseTo(-539.82, 1); expect(n.z).toBeCloseTo(-410.47, 1);
    expect(s.x).toBeCloseTo(-557.34, 1); expect(s.z).toBeCloseTo(-518.66, 1);
    for (const end of ENDS) {
      const p = { x: 3, z: -30 }, w = toWorld(end, p), back = toLocal(end, w), post = toWorld(end, { x: 3, z: 0 });
      expect(back.x).toBeCloseTo(p.x, 6); expect(back.z).toBeCloseTo(p.z, 6);
      expect(Math.sin(goalYaw(end) - Math.atan2(post.x - w.x, post.z - w.z))).toBeCloseTo(0, 6); // +z is the way the kicker looks
    }
  });

  it("lets you tee up anywhere back to the far end line, but not off the field, too close or too far to the side", () => {
    expect(teeProblem(1, { x: 0, z: -K.haloM })).toBe("");
    expect(teeProblem(1, { x: 0, z: -109 })).toBe("");
    expect(teeProblem(1, { x: 0, z: -112 })).toContain("field");
    expect(teeProblem(1, { x: 0, z: -8 })).toContain("back up");
    expect(teeProblem(1, { x: 22, z: -16 })).toContain("angle");
    expect(onField(1, { x: 27, z: -30 })).toBe(false);
    expect(onField(1, { x: 27, z: -30 }, 5)).toBe(true);
    expect(yards(kickDistance({ x: 0, z: -45.72 }))).toBe(50);
  });
});

describe("the meter", () => {
  it("sweeps left, right, left at a steady speed", () => {
    expect([0, 0.5, 1, 1.5, 2, 2.5].map(needleAt)).toEqual([-1, 0, 1, 0, -1, 0]);
  });

  it("gets faster and its zone smaller with distance, and never closes", () => {
    let zone = Infinity, rate = 0;
    for (let d = K.minM; d <= K.hardestM; d += 5) {
      expect(zoneHalf(d)).toBeLessThan(zone); expect(sweepRate(d)).toBeGreaterThan(rate);
      zone = zoneHalf(d); rate = sweepRate(d);
    }
    expect(zoneHalf(500)).toBeCloseTo(K.zone.far, 9);
    expect(sweepRate(500)).toBe(K.sweep.far);
    expect((2 * K.zone.far) / (2 * K.sweep.far)).toBeGreaterThan(2 / 60); // the hardest kick is still open for more than two frames
  });

  it("counts the edges of the zone as in", () => {
    expect(inZone(0.2, 0.2)).toBe(true); expect(inZone(-0.2, 0.2)).toBe(true); expect(inZone(0.21, 0.2)).toBe(false);
  });
});

describe("the flight", () => {
  it("is good from every spot exactly when the needle was in the zone, and misses on the needle's side", () => {
    expect(spots.length).toBeGreaterThan(40);
    for (const s of spots) {
      const zone = zoneHalf(kickDistance(s));
      for (const share of [-1, -0.6, 0, 0.6, 1]) expect(fly(s, share * zone).result, JSON.stringify({ s, share })).toBe("good");
      for (const past of [1e-4, 0.01, 0.05, 0.2, 0.5, 1]) for (const side of [-1, 1] as const) {
        const f = fly(s, side * (zone + (1 - zone) * past));
        expect(f.result, JSON.stringify({ s, past, side })).not.toBe("good");
        if (f.result !== "short") expect(f.result).toBe(side < 0 ? "left" : "right");
      }
    }
  });

  it("clears the crossbar without touching anything, higher from further out", () => {
    const near = fly({ x: 0, z: -20 }, 0), far = fly({ x: 0, z: -60 }, 0);
    expect(near.doink).toBeNull(); expect(far.doink).toBeNull();
    expect(near.high).toBeGreaterThan(F.crossbarH + 2);
    expect(far.high).toBeGreaterThan(near.high);
  });

  it("hits the upright just outside the zone, and falls short when badly mistimed from far away", () => {
    const s = { x: 0, z: -30 }, zone = zoneHalf(30);
    expect(fly(s, zone + 0.001)).toMatchObject({ doink: "right", result: "right" });
    expect(fly(s, -zone - 0.001)).toMatchObject({ doink: "left", result: "left" });
    expect(fly({ x: 0, z: -90 }, 0.99).result).toBe("short");
  });

  it("does not count a ball that comes in under the bar or off it", () => {
    const drive = (vy: number): Flight => { let f = launch({ x: 0, z: -15 }, { x: 0, y: vy, z: 25 }); while (!f.result) f = stepFlight(f, K.stepSec, 0, () => 0.5); return f; };
    expect(drive(4).result).toBe("short");
    const results = Array.from({ length: 60 }, (_, i) => drive(6 + i * 0.05));
    expect(results.some((f) => f.doink === "bar" && f.result === "short")).toBe(true);
  });

  it("tumbles in the air, bounces lower each time and ends lying on its side", () => {
    let f = launch({ x: 0, z: -25 }, kickVelocity({ x: 0, z: -25 }, 0, 0.3)), top = 0;
    const tops: number[] = [], spin = f.spin;
    for (let i = 0; i < 60; i++) f = stepFlight(f, K.stepSec, 0, () => 0.5);
    expect(f.spin).toBeLessThan(spin - 2); // backwards, end over end
    for (let i = 0; i < 20 / K.stepSec && !f.rest; i++) {
      const was = f.v.y;
      f = stepFlight(f, K.stepSec, 0, () => 0.5);
      top = Math.max(top, f.p.y);
      if (was < 0 && f.v.y > 0) { tops.push(top); top = 0; }
    }
    expect(tops.length).toBeGreaterThan(2);
    for (let i = 1; i < tops.length; i++) expect(tops[i]!).toBeLessThan(tops[i - 1]!);
    expect(f.rest).toBe(true);
    expect(Math.abs(Math.cos(f.spin))).toBeLessThan(0.03);
    expect(f.p.y).toBeCloseTo(K.ball.radius, 5);
  });

  it("bounces off a wall once, and leaves a ball already moving away alone", () => {
    const v = bounceOff({ x: 1, y: 2, z: 10 }, { x: 0, y: 0, z: -1 }, 0.5);
    expect(v).toEqual({ x: 1, y: 2, z: -5 });
    expect(bounceOff(v, { x: 0, y: 0, z: -1 }, 0.5)).toBe(v);
  });

  it("reads out the call", () => {
    expect(callOf({ result: "good", doink: null }, 43)).toBe("GOOD! 43 yards");
    expect(callOf({ result: "left", doink: null }, 43)).toContain("Wide left");
    expect(callOf({ result: "right", doink: "right" }, 43)).toContain("Doink");
    expect(callOf({ result: "short", doink: null }, 43)).toContain("Short");
  });
});

describe("the practice field", () => {
  it("takes kicks toward its own post, on its own turf, and the relay accepts them", () => {
    const post = toWorld(2, { x: 0, z: 0 }), tee = toWorld(2, { x: 0, z: -40 });
    expect(Math.sin(goalYaw(2) - Math.atan2(post.x - tee.x, post.z - tee.z))).toBeCloseTo(0, 6);
    expect(teeProblem(2, { x: 0, z: -K.haloM })).toBe("");
    expect(teeProblem(2, { x: 0, z: -K.hardestM })).toBe("");
    expect(teeProblem(2, { x: 0, z: -90 })).toContain("field");
    expect(parseKickOut(JSON.stringify({ t: "kick", end: 2, x: 0, z: -30, needle: 0 }))).not.toBeNull();
    expect(kickCounts({ end: 2, x: 0, z: -30, needle: 0 }, toWorld(2, { x: 0, z: -30 }))).toBe(true);
  });
});
