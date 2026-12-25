import { describe, expect, it } from "vitest";
import type { Arm, Junction } from "../../shared/roads";
import { clearance, lightFor, planJunctions, stopLine, walkFor, walkSec } from "../../src/props/junctions";
import { offRoad, roadTest } from "../../src/props/roadSurface";

const roads = [{ width: 16, points: [[0, -50], [0, 50]] as [number, number][] }];
const arm = (deg: number, more: Partial<Arm> = {}): Arm => ({ yaw: deg * Math.PI / 180, line: 15, half: 8, lanes: 2, left: 0, mph: 30, ...more });
const cross = (more: Partial<Junction> = {}): Junction => ({ x: 0, z: 0, radius: 15, control: "signal", axis: 0, name: "A / B", source: "city", arms: [arm(0, { left: 1, name: "A" }), arm(180, { name: "A" }), arm(90, { name: "B" }), arm(-90, { name: "B" })], ...more });
const times = Array.from({ length: 600 }, (_, i) => i * 0.25);

describe("junction timing", () => {
  const j = planJunctions([cross()])[0]!, [north, south, east] = j.arms as [Arm, Arm, Arm];
  it("never lets crossing streets go together, yellow included", () => {
    for (const t of times) expect([lightFor(j, north, t), lightFor(j, north, t, true), lightFor(j, east, t)].filter((l) => l !== "red").length === 0 || lightFor(j, east, t) === "red" || (lightFor(j, north, t) === "red" && lightFor(j, north, t, true) === "red")).toBe(true);
  });
  it("shows the left arrow only while oncoming traffic is held, then lets lefts yield on green", () => {
    const arrow = times.filter((t) => lightFor(j, north, t, true) === "green" && lightFor(j, north, t) === "red");
    expect(arrow.length).toBeGreaterThan(0);
    for (const t of arrow) expect(lightFor(j, south, t)).toBe("red");
    expect(times.some((t) => lightFor(j, north, t, true) === "green" && lightFor(j, south, t) === "green")).toBe(true);
  });
  it("holds a double left on its arrow", () => {
    const d = planJunctions([cross({ arms: [arm(0, { left: 2 }), arm(180), arm(90), arm(-90)] })])[0]!;
    for (const t of times) if (lightFor(d, d.arms[1]!, t) === "green") expect(lightFor(d, d.arms[0]!, t, true)).toBe("red");
  });
  it("goes green, yellow, red in that order", () => {
    const order: string[] = [];
    for (const t of times.slice(0, 400)) { const l = lightFor(j, east, t); if (order.at(-1) !== l) order.push(l); }
    for (let i = 1; i < order.length; i++) expect(`${order[i - 1]} ${order[i]}`).toMatch(/green yellow|yellow red|red green/);
  });
  it("gives walkers time to finish before the cross street goes", () => {
    let from = -1;
    for (const t of times) {
      const w = walkFor(j, 0, t);
      if (w !== "stop") expect(lightFor(j, east, t)).toBe("red");
      if (w === "hurry" && from < 0 && t > j.plan!.cycle) from = t;
      if (w === "stop" && from > 0) { expect(t - from).toBeGreaterThanOrEqual(walkSec(16) - 0.5); break; }
    }
    expect(from).toBeGreaterThan(0);
  });
  it("follows the city's clearance times", () => {
    const c = clearance(30, 20); // 44 ft/s: 1 + 44/20 = 3.2 s yellow, then (65.6 + 20) / 44 = 1.95 s, rounded up together
    expect(c.yellow).toBeCloseTo(3.2);
    expect(c.yellow + c.red).toBeCloseTo(5.5);
  });
  it("runs lights on one street on one cycle, each green as the wave arrives", () => {
    const [a, b] = planJunctions([cross(), cross({ z: 300, arms: [arm(0, { name: "A" }), arm(180, { name: "A" }), arm(90, { half: 14 }), arm(-90, { half: 14 })] })]) as [ReturnType<typeof planJunctions>[0], ReturnType<typeof planJunctions>[0]];
    expect(a.plan!.cycle).toBe(b.plan!.cycle);
    const start = (q: typeof a): number => { let t = 0; while (lightFor(q, q.arms[0]!, t) !== "red") t += 0.05; while (lightFor(q, q.arms[0]!, t) !== "green") t += 0.05; return t; };
    const lag = start(b) - start(a), wave = 300 / (30 * 0.44704), c = a.plan!.cycle;
    expect(Math.abs(((lag - wave) % c + c * 1.5) % c - c / 2)).toBeLessThan(0.2);
  });
});

describe("stop line", () => {
  const list = [cross()];
  it("is seen only when approaching, by the arm the car is on", () => {
    expect(stopLine(list, { x: 4, z: -19, yaw: 0 }, 5)).toMatchObject({ j: list[0], arm: list[0]!.arms[0] });
    expect(stopLine(list, { x: 4, z: 19, yaw: 0 }, 5)).toBeNull();
    expect(stopLine(list, { x: 40, z: -19, yaw: 0 }, 5)).toBeNull();
  });
});

it("cuts a footpath where it crosses the road", () => {
  const runs = offRoad([[-20, 10], [20, 10]], roadTest(roads));
  expect(runs).toHaveLength(2);
  expect(runs[0]!.at(-1)![0]).toBeCloseTo(-8, 0);
  expect(runs[1]![0]![0]).toBeCloseTo(8, 0);
});
