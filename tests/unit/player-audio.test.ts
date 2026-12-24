import { describe, expect, it } from "vitest";
import { Colliders } from "../../src/props/colliders";
import { CONFIG } from "../../src/core/config";
import { airGain, earGain, engineTone, rideTone, rustleGain, stepInterval, stepSurface, SurfaceMap, tireSqueal } from "../../src/systems/playerAudioMath";

describe("player audio math", () => {
  it("steps faster when running and not at all when standing", () => {
    expect(stepInterval(0, false, 0.8, 1.3)).toBe(Infinity);
    expect(stepInterval(5.5, true, 0.8, 1.3)).toBeLessThan(stepInterval(2, false, 0.8, 1.3));
  });
  it("wind rush is silent on foot and ramps with speed in the air", () => {
    expect(airGain(40, false, 8, 34)).toBe(0);
    expect(airGain(5, true, 8, 34)).toBe(0);
    expect(airGain(20, true, 8, 34)).toBeGreaterThan(0);
    expect(airGain(50, true, 8, 34)).toBe(1);
  });
  it("leaves are loud at a trunk and gone out of range", () => {
    expect(rustleGain(0, 16)).toBe(1);
    expect(rustleGain(Infinity, 16)).toBe(0);
    expect(rustleGain(16, 16)).toBe(0);
  });
  it("voices and horns fade with height, but level ground sounds as it did", () => {
    expect(earGain(6, 0, 8, 20, 2.5)).toBeCloseTo(1 - 10 / 20);
    expect(earGain(6, 2, 8, 20, 2.5)).toBeCloseTo(1 - 10 / 20); // head vs feet offset is inside the slack
    expect(earGain(0, 12, 0, 20, 2.5)).toBeLessThan(earGain(0, 4, 0, 20, 2.5));
    expect(earGain(0, -12, 0, 20, 2.5)).toBeCloseTo(earGain(0, 12, 0, 20, 2.5));
    expect(earGain(0, 30, 0, 20, 2.5)).toBe(0);
    expect(earGain(30, 0, 0, 20, 2.5)).toBe(0);
  });
  it("nearestTree ignores non-tree colliders", () => {
    const c = new Colliders();
    c.add({ x: 3, z: 0, r: 0.3, y0: 0, h: 8 });
    c.add({ x: 10, z: 0, r: 0.5, y0: 0, h: 10, tree: true });
    expect(c.nearestTree(0, 0, 20)).toBe(10);
    expect(c.nearestTree(0, 0, 5)).toBe(Infinity);
  });
});

it("a ride is silent at a stop and climbs in pitch and loudness to top speed", () => {
  const P = CONFIG.audio.ride.pitch;
  expect(rideTone(0, 8, P)).toEqual({ gain: 0, pitch: P[0] });
  expect(rideTone(4, 8, P).gain).toBeGreaterThan(0.5);
  expect(rideTone(20, 8, P)).toEqual({ gain: 1, pitch: P[1] });
});

describe("SurfaceMap", () => {
  const map = new SurfaceMap([
    { kind: "sidewalk", width: 3, points: [[0, 0], [10, 0]] },
    { kind: "plaza", width: 0, area: true, points: [[20, 20], [30, 20], [30, 30], [20, 30]] },
    { kind: "lawn", width: 0, area: true, points: [[-50, -50], [50, -50], [50, 50], [-50, 50]] },
    { kind: "sidewalk", width: 3, brick: true, points: [[5, -10], [5, 10]] },
    { kind: "sidewalk", width: 3, aggregate: true, points: [[-30, 0], [-20, 0]] },
    { kind: "water", width: 0, area: true, points: [[60, 60], [70, 60], [70, 70], [60, 70]] },
  ], 0.4, [{ kind: "mulch", rings: [[[-45, 5], [-35, 5], [-35, 15], [-45, 15]], [[-42, 8], [-38, 8], [-38, 12], [-42, 12]]] }, { kind: "gravel", rings: [[[0, 0], [1, 0], [1, 2], [0, 2]]] }]);
  it("is paved on a walk or plaza and grass elsewhere, lawn included", () => {
    expect(map.at(1, 1)).toBe("concrete");
    expect(map.at(25, 25)).toBe("concrete");
    expect(map.at(5, 0)).toBe("brick"); // the brick walk wins where they cross
    expect(map.at(-25, 0)).toBe("gravel");
    expect(map.at(65, 65)).toBe("grass");
    expect(map.at(-44, 6)).toBe("leaves");
    expect(map.at(-40, 10)).toBe("grass"); // a hole in the bed
    expect(map.at(0.5, 1)).toBe("concrete"); // paving over a bed
    expect(map.at(1, 5)).toBe("grass");
    expect(map.at(40, 40)).toBe("grass");
  });

  it("picks the footstep from the room floor, snow, or the ground", () => {
    const out = { indoors: false, floor: null, snow: false };
    expect(stepSurface({ ...out, indoors: true, floor: "planks", snow: true }, "grass")).toBe("wood");
    expect(stepSurface({ ...out, indoors: true, floor: "carpet" }, "grass")).toBe("carpet");
    expect(stepSurface({ ...out, indoors: true }, "grass")).toBe("tile");
    expect(stepSurface({ ...out, snow: true }, "brick")).toBe("snow");
    expect(stepSurface({ ...out, floor: "slate" }, "grass")).toBe("concrete");
    expect(stepSurface({ ...out, floor: "wood" }, "grass")).toBe("wood"); // a deck
    expect(stepSurface({ ...out, floor: "metal" }, "grass")).toBe("metal");
    expect(stepSurface({ ...out, indoors: true, floor: "metal" }, "grass")).toBe("tile");
    expect(stepSurface(out, "gravel")).toBe("gravel");
  });

  it("computes tire squeal and engine tone from skid, speed and rpm", () => {
    expect(tireSqueal(0, 20, 0.25, 0.9, 2, 12, 680, 380).gain).toBe(0);
    const sq = tireSqueal(0.85, 14, 0.25, 0.9, 2, 12, 680, 380);
    expect(sq.gain).toBeGreaterThan(0.9);
    expect(sq.hz).toBeGreaterThan(950);
    const idle = engineTone(900, 900, 7000, 28, 75, 0);
    const high = engineTone(6000, 900, 7000, 28, 75, 25);
    expect(high.hz).toBeGreaterThan(idle.hz + 50);
    expect(high.gain).toBeGreaterThan(idle.gain);
  });
});
