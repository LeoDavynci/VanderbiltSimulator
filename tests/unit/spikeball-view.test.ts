import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { netwardGaze, spikeballView, type SpikeNow } from "../../src/sim/spikeballView";

const S = CONFIG.spikeball, C = S.cam;

describe("camera", () => {
  it("faces the net from any side", () => {
    for (const [x, z] of [[0, -3], [3, 0], [0, 3], [-2, -2]] as const) {
      const yaw = netwardGaze({ x: 0, z: 0, h: 1 }, { x, z }).yaw, want = Math.atan2(-x, -z) - C.aside;
      expect(Math.cos(yaw - want)).toBeCloseTo(1);
    }
  });
  it("holds still right by the net, turns freely further out, and tilts within its limit", () => {
    const hold = (r: number): number => netwardGaze({ x: 0, z: 0, h: 1 }, { x: 0, z: -r }).hold;
    expect(hold(C.nearM)).toBe(0); expect(hold(C.farM)).toBe(1); expect(hold(10)).toBe(1);
    expect(netwardGaze({ x: 0, z: 0, h: 50 }, { x: 0, z: -2 }).pitch).toBe(C.pitchMax);
  });
});

describe("the bar", () => {
  const now: SpikeNow = { phase: "rally", touch: false, mineToServe: false, ourServe: false, receiving: false, back: false, second: false, charge: -1, zone: null, yours: false, now: false, touchNo: 0, near: false, you: 3, them: 5, said: null };
  const say = (s: Partial<SpikeNow>): string => { const v = spikeballView({ ...now, ...s }); return `${v.title}|${v.tone}`; };
  const zone = { from: 0.3, to: 0.7 }, mine = { phase: "serve", mineToServe: true, ourServe: true } as const;
  it("walks the player through a serve", () => {
    expect(spikeballView({ ...now, ...mine }).hint).toBe("Step back from the net");
    expect(say({ ...mine, back: true })).toBe("Face the net|bad");
    expect(say({ ...mine, back: true, zone })).toBe("Hold click to serve|");
    expect(say({ ...mine, back: true, zone, touch: true })).toBe("Hold HIT to serve|");
    expect(say({ ...mine, back: true, zone, charge: 0.1 })).toBe("Keep holding|");
    expect(say({ ...mine, back: true, zone, charge: 0.5 })).toBe("Let go now!|good");
    expect(say({ ...mine, back: true, zone, charge: 0.9 })).toBe("Too far|bad");
    expect(spikeballView({ ...now, ...mine, back: true, zone, second: true }).text).toBe("Second try");
    expect(spikeballView({ ...now, ...mine, back: true, zone }).power).toBe(0);
    expect(spikeballView(now).power).toBeNull();
  });
  it("says whose serve it is", () => {
    expect(say({ phase: "serve", ourServe: true })).toBe("Your team serves|");
    expect(say({ phase: "serve", receiving: true })).toBe("Their serve, to you|");
    expect(say({ phase: "serve" })).toBe("Their serve|");
    expect(say({ phase: "toss", mineToServe: true })).toBe("Serving|");
    expect(say({ phase: "toss", ourServe: true })).toBe("Your team serves|");
    expect(say({ phase: "toss" })).toBe("Here it comes|");
  });
  it("says when and how to hit", () => {
    expect(say({ yours: true, touchNo: 1 })).toBe("Your ball|");
    expect(say({ yours: true, touchNo: 3 })).toBe("Your smash|");
    expect(say({ yours: true, touchNo: 1, now: true })).toBe("Click now!|good");
    expect(say({ yours: true, touchNo: 1, now: true, touch: true })).toBe("Tap HIT now!|good");
    expect(say({ touchNo: 2 })).toBe("Partner has it|");
    expect(say({})).toBe("Over to them|");
  });
  it("counts our touches and calls the point, our score first", () => {
    expect(spikeballView({ ...now, touchNo: 2 }).text).toBe("Touch 2 of 3");
    for (const phase of ["dead", "back"] as const) expect(say({ phase })).toBe("Point over|");
    const v = spikeballView({ ...now, phase: "dead", said: { title: "Your point!", tone: "good", hint: "In the grass" } });
    expect([v.title, v.tone, v.you, v.them]).toEqual(["Your point!", "good", 3, 5]);
  });
});
