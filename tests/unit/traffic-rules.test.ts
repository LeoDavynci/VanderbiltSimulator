import { describe, expect, it } from "vitest";
import type { Arm, Junction } from "../../shared/roads";
import { CONFIG } from "../../src/core/config";
import { lightFor, planJunctions } from "../../src/props/junctions";
import { advance, buildRoadNet, exitsFrom, lanePose, type Road } from "../../src/props/roadMath";
import { type SimCar, TrafficSim } from "../../src/sim/trafficSim";

const rand = (): number => 0;
const line = (id: string, points: [number, number][], more: Partial<Road> = {}): Road => ({ id, width: 12, points, ...more });
const roads = [line("s", [[0, -300], [0, 0]]), line("n", [[0, 0], [0, 300]]), line("w", [[-300, 0], [0, 0]]), line("e", [[0, 0], [300, 0]])];

describe("lanes and turns", () => {
  it("puts lanes on the right, from the curb in, and leaves a middle turn lane empty", () => {
    const net = buildRoadNet([line("a", [[0, 0], [0, 100]], { width: 15, lanes: [2, 2], center: true })]);
    expect([0, 1].map((lane) => lanePose(net, { road: 0, s: 50, dir: 1, lane }).x)).toEqual([6, 3]);
    expect(lanePose(net, { road: 0, s: 50, dir: -1, lane: 0 }).x).toBeCloseTo(-6);
  });
  it("never enters a one-way street the wrong way, and stops at the end of one", () => {
    const net = buildRoadNet([roads[0]!, line("in", [[300, 0], [0, 0]], { lanes: [2, 0] }), roads[1]!]);
    expect(exitsFrom(net, { road: 0, s: 300, dir: 1 }).map((e) => e.road)).toEqual([2]);
    const end = buildRoadNet([line("a", [[0, 0], [0, 100]], { lanes: [1, 0] })]);
    expect(advance(end, { road: 0, s: 99, dir: 1 }, 5, rand)).toEqual({ road: 0, s: 100, dir: 1 });
  });
  it("keeps to the turn rules", () => {
    const at = { x: 0, z: 0 }, from = { road: 0, s: 299, dir: 1 as const }, ids = (net: ReturnType<typeof buildRoadNet>): (string | undefined)[] => exitsFrom(net, from).map((e) => net.lines[e.road]!.id);
    expect(ids(buildRoadNet(roads))).toEqual(["n", "w", "e"]);
    expect(ids(buildRoadNet(roads, [{ ...at, from: "s", to: "w" }]))).toEqual(["n", "e"]);
    expect(ids(buildRoadNet(roads, [{ ...at, from: "s", to: "e", only: true }]))).toEqual(["e"]);
  });
});

const arm = (yaw: number, more: Partial<Arm> = {}): Arm => ({ yaw, line: 15, half: 6, lanes: 1, left: 0, mph: 30, ...more });
const junction = (control: Junction["control"], stops = false): ReturnType<typeof planJunctions> => planJunctions([{ x: 0, z: 0, radius: 15, control, axis: 0, name: "", source: "", arms: [arm(0), arm(Math.PI), arm(Math.PI / 2, stops ? { stops } : {}), arm(-Math.PI / 2, stops ? { stops } : {})] }]);
/** One car on a road, s meters along, heading for the given exit. */
const drive = (j: ReturnType<typeof planJunctions>, road: number, to: number, clock: () => number): { sim: TrafficSim; car: SimCar } => {
  const sim = new TrafficSim(roads, () => 0, () => true, j, clock, 1), car = sim.cars[0]!, spot = { road, s: 260, dir: 1 as const, lane: 0 }, q = lanePose(buildRoadNet(roads), spot);
  Object.assign(car, { active: true, spot, next: { road: to, s: 0, dir: 1, lane: 0 }, ...q, speed: 8 });
  return { sim, car };
};
const you = [{ x: 60, z: 60 }];

describe("drivers", () => {
  it("wait at a red until it is green", () => {
    let t = 0;
    const j = junction("signal"), east = j[0]!.arms[2]!;
    while (lightFor(j[0]!, east, t) !== "red" || lightFor(j[0]!, east, t - 0.1) === "red") t += 0.1; // just turned red
    const { sim, car } = drive(j, 2, 3, () => t);
    for (; lightFor(j[0]!, east, t) === "red"; t += 0.05) sim.update(0.05, you);
    expect(car.x).toBeLessThan(-15);
    expect(car.x).toBeGreaterThan(-24);
    expect(car.speed).toBeLessThan(0.2);
    for (let i = 0; i < 200; i++) { t += 0.05; sim.update(0.05, you); }
    expect(car.x).toBeGreaterThan(0);
  });
  it("turn right on red after stopping", () => {
    let t = 0;
    const j = junction("signal"), east = j[0]!.arms[2]!;
    while (lightFor(j[0]!, east, t) !== "red" || lightFor(j[0]!, east, t - 0.1) === "red") t += 0.1;
    const right = [...roads, line("sout", [[0, 0], [0, -300]])], sim = new TrafficSim(right, () => 0, () => true, j, () => t, 1), car = sim.cars[0]!, spot = { road: 2, s: 260, dir: 1 as const, lane: 0 };
    Object.assign(car, { active: true, spot, next: { road: 4, s: 0, dir: 1, lane: 0 }, ...lanePose(buildRoadNet(right), spot), speed: 8 });
    let slowest = 9;
    for (; lightFor(j[0]!, east, t) === "red" && car.z > -20; t += 0.05) { sim.update(0.05, you); slowest = Math.min(slowest, car.speed); }
    expect(slowest).toBeLessThan(0.2);
    expect(car.z).toBeLessThan(-15);
  });
  it("stop at a stop sign, and the main street does not", () => {
    for (const [road, to, stops] of [[2, 3, true], [0, 1, false]] as const) {
      const { sim, car } = drive(junction("stop", true), road, to, () => 0);
      let slowest = 9;
      for (let i = 0; i < 400; i++) { sim.update(0.05, you); slowest = Math.min(slowest, car.speed); if (car.spot?.road === to) break; }
      expect(car.spot?.road).toBe(to);
      expect(slowest < 0.2).toBe(stops);
    }
  });
  it("turn off a wide road without sliding sideways", () => {
    const wide = [{ ...roads[0]!, width: 24 }, roads[1]!, line("side", [[0, 0], [300, 0]], { width: 6 })], sim = new TrafficSim(wide, () => 0, () => true, [], () => 0, 1), car = sim.cars[0]!, spot = { road: 0, s: 270, dir: 1 as const, lane: 0 };
    Object.assign(car, { active: true, spot, next: { road: 2, s: 0, dir: 1, lane: 0 }, ...lanePose(buildRoadNet(wide), spot), speed: 7 });
    for (let i = 0; i < 200; i++) { const { x, z } = car; sim.update(0.05, you); expect(Math.hypot(car.x - x, car.z - z)).toBeLessThan(1); }
    expect(car.spot!.road).toBe(2);
  });
  it("give way from a stop sign to a car on the main street", () => {
    const { sim, car } = drive(junction("stop", true), 2, 3, () => 0);
    const main: SimCar = { ...car, spot: null, x: 3, z: -18, yaw: 0, speed: 8, pinned: true };
    sim.cars.push(main);
    for (let i = 0; i < 200; i++) sim.update(0.05, you);
    expect(car.x).toBeLessThan(-14);
    main.active = false;
    for (let i = 0; i < 100; i++) sim.update(0.05, you);
    expect(car.x).toBeGreaterThan(-10);
    expect(CONFIG.junctions.patienceSec).toBeGreaterThan(5);
  });
});
