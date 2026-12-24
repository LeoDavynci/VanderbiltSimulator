import { describe, expect, it } from "vitest";
import { barPhase, dayPhase, goalWeights, pickWeighted } from "../../src/props/campusSchedule";
import { buildGraph, nearestNode, shortestPath } from "../../src/props/sidewalkGraph";

describe("campus day", () => {
  it("is empty at night and fuller at lunch and dinner than mid-morning", () => {
    expect(dayPhase(3).target).toBeLessThan(0.1);
    expect(dayPhase(12).target).toBeGreaterThan(dayPhase(10.3).target);
    expect(dayPhase(18.5).meal).toBeGreaterThan(0.9);
  });
  it("rushes the moment a class lets out and calms by the next class", () => {
    expect(dayPhase(10.85).rush).toBe(1);
    expect(dayPhase(10.55).rush).toBe(0);
    expect(dayPhase(16.9).rush).toBe(0); // no classes let out after 4pm
  });
  it("moves onto the lawns after 4pm", () => {
    expect(dayPhase(14).lawn).toBe(0);
    expect(dayPhase(17).lawn).toBeGreaterThan(0.9);
    expect(goalWeights(17).hang).toBeGreaterThan(goalWeights(10.3).hang);
  });
  it("sends people to meals at noon and class at the bell", () => {
    expect(goalWeights(12).dine).toBeGreaterThan(goalWeights(10.3).dine * 4);
    expect(goalWeights(10.85).class).toBeGreaterThan(goalWeights(12).class * 0.9);
  });
  it("picks by weight", () => {
    expect(pickWeighted([0, 1, 0], 0.5)).toBe(1);
    expect(pickWeighted([0, 0], 0.5)).toBe(-1);
  });
});

describe("sidewalk graph", () => {
  const g = buildGraph([{ points: [[0, 0], [10, 0], [20, 0]] }, { points: [[20.5, 0.5], [20, 30]] }, { points: [[100, 100], [110, 100]] }], 3.5);
  it("joins lines whose ends nearly touch and finds the way", () => {
    const a = nearestNode(g, 0, 0, 2), b = nearestNode(g, 20, 30, 2);
    const path = shortestPath(g, a, b)!;
    expect(path.length).toBeGreaterThanOrEqual(4);
    expect(path[0]).toBe(a);
    expect(path[path.length - 1]).toBe(b);
  });
  it("returns null between separate networks", () => {
    expect(shortestPath(g, nearestNode(g, 0, 0, 2), nearestNode(g, 110, 100, 2))).toBeNull();
  });
});

import { distToLine, flight, huddleSlots, inPoly, lawnScene, seatsAlong } from "../../src/props/crowdScenes";

describe("crowd scenes", () => {
  it("rings 2 to 5 people around a shared middle, facing each other at talking distance", () => {
    for (let n = 2; n <= 5; n++) {
      const s = huddleSlots(n, 10, 20, 0.3);
      expect(s).toHaveLength(n);
      s.forEach((p) => expect(Math.hypot(p.x - 10, p.z - 20)).toBeCloseTo(0.6 + 0.2 * (n - 2)));
    }
    const two = huddleSlots(2, 0, 0, 0);
    expect(Math.hypot(two[0]!.x - two[1]!.x, two[0]!.z - two[1]!.z)).toBeCloseTo(1.2);
  });
  it("puts benches beside a walk facing it", () => {
    const seats = seatsAlong([{ points: [[0, 0], [0, 200]] }], 50, 2.3, 1, () => 0);
    expect(seats.length).toBe(4);
    for (const s of seats) { expect(Math.abs(s.x)).toBeCloseTo(2.3); expect(Math.sign(Math.sin(s.yaw))).toBe(-Math.sign(s.x)); }
  });
  it("lays out a lawn with a net, two sides of three, blankets and chairs, all on the grass", () => {
    const poly: [number, number][] = [[0, 0], [90, 0], [90, 90], [0, 90]];
    let k = 1; const rnd = () => ((k = (k * 16807) % 2147483647) / 2147483647);
    const sc = lawnScene(poly, ["volley", "throw"], 6, 600, 1500, () => true, rnd);
    expect(sc.spots.filter((s) => s.kind === "volley")).toHaveLength(6);
    expect(sc.spots.filter((s) => s.kind === "throw")).toHaveLength(4);
    expect(sc.nets).toHaveLength(1);
    expect(sc.blankets.length).toBeGreaterThanOrEqual(2);
    expect(sc.spots.every((s) => inPoly(s.x, s.z, poly))).toBe(true);
  });
  it("arcs a throw", () => {
    expect(flight({ x: 0, z: 0 }, { x: 4, z: 0 }, 0.5, 1, 2)).toEqual({ x: 2, y: 3, z: 0 });
  });
});

describe("distance to a line", () => {
  it("measures to the nearest segment, and around a closed ring", () => {
    expect(distToLine(5, 3, [[0, 0], [10, 0]])).toBe(3);
    expect(distToLine(12, 0, [[0, 0], [10, 0]])).toBe(2);
    expect(distToLine(5, 0, [[0, 0], [10, 0], [10, 10]], true)).toBeCloseTo(0, 5); // the closing edge passes through (5,5), not (5,0): still on the first edge
  });
});

describe("a night out on Lower Broadway", () => {
  it("fills up after dark and empties once the bars close", () => {
    expect(barPhase(21).target).toBeGreaterThan(barPhase(13).target);
    expect(barPhase(13).target).toBeGreaterThan(barPhase(8).target);
    expect(barPhase(4).target).toBeLessThan(0.1);
    expect(barPhase(23.99).target).toBeCloseTo(barPhase(0).target, 2);
    for (let h = 0; h < 24; h += 0.25) { const p = barPhase(h); expect(p.target).toBeGreaterThan(0); expect(p.target).toBeLessThanOrEqual(1); expect([p.rush, p.meal, p.lawn]).toEqual([0, 0, 0]); }
  });
});
