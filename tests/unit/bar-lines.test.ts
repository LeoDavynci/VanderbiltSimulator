import { NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { curbsAt, onAsphalt, toStreet } from "../../shared/broadway/frame";
import { LOTS } from "../../shared/broadway/lots";
import { clearOfDoor } from "../../shared/broadway/street";
import { CONFIG } from "../../src/core/config";
import { barLines } from "../../src/props/barLines";
import { barRush } from "../../src/props/campusSchedule";
import { Colliders } from "../../src/props/colliders";
import { TrafficSim } from "../../src/sim/trafficSim";
import { Crowd } from "../../src/systems/crowd";

describe("Lower Broadway at night", () => {
  it("fills up at nine and empties when the bars close", () => {
    for (const h of [4, 12, 20, 20.9]) expect(barRush(h), `${h}`).toBe(0);
    for (const h of [21.2, 23.9, 0, 1.9]) expect(barRush(h), `${h}`).toBe(1);
    expect(barRush(2.5)).toBeCloseTo(0.5);
  });

  it("lines up along the wall, off the street and clear of every door", () => {
    const lines = barLines(), at = lines.flatMap((l) => l.spots.map((s) => ({ name: l.name, s, uw: toStreet(s.x, s.z) })));
    expect(lines.length).toBeGreaterThan(20);
    for (const name of Object.keys(CONFIG.broadway.night.lines)) expect(LOTS.some((l) => l.name === name && !l.closed), name).toBe(true);
    for (const { name, s, uw: [u, w] } of at) {
      expect(Math.abs(w), name).toBeGreaterThan(Math.abs(curbsAt(u)[w < 0 ? 0 : 1]) + 1.5); // room to walk past
      expect(onAsphalt(s.x, s.z), name).toBe(false);
      expect(clearOfDoor(u, w < 0 ? "N" : "S", 0.2), name).toBe(true);
    }
    at.forEach((a, i) => { for (const b of at.slice(i + 1)) expect(Math.hypot(a.s.x - b.s.x, a.s.z - b.s.z), `${a.name} and ${b.name}`).toBeGreaterThan(0.5); });
    for (const l of lines) { // the first in line is the nearest, looking at the door
      const [a, z] = [l.spots[0]!, l.spots.at(-1)!], far = (s: { x: number; z: number }): number => Math.hypot(s.x - l.door.x, s.z - l.door.z);
      expect(far(a), l.name).toBeLessThanOrEqual(far(z));
      expect(Math.sin(a.yaw) * (l.door.x - a.x) + Math.cos(a.yaw) * (l.door.z - a.z), l.name).toBeGreaterThan(0);
    }
  });

  it("lets the first in line in and everyone behind steps up", () => {
    const engine = new NullEngine(), scene = new Scene(engine);
    try {
      const crowd = new Crowd(scene, () => 0, () => ({ x: 0, z: 0 }), new Colliders(), () => true, () => false, undefined, null, undefined, undefined, undefined, undefined, undefined, undefined, 40);
      crowd.scale = 0;
      const spots = Array.from({ length: 6 }, (_, k) => ({ x: 40, z: k, yaw: Math.PI, role: "queue" as const })), door = { x: 40, z: -1.5 };
      for (let k = 0; k < 3; k++) crowd.stage("line", spots, 12); // two arrive a call
      const before = [...crowd.castOf("line")];
      expect(before).toHaveLength(6);
      crowd.admit("line", spots, door);
      expect(crowd.castOf("line")).toEqual(before.slice(1));
      for (let t = 0; t < 3; t += 0.05) crowd.update(0.05);
      const second = crowd.poseAt(before[1]!)!;
      expect(Math.hypot(second.x - spots[0]!.x, second.z - spots[0]!.z)).toBeLessThan(0.3);
    } finally { engine.dispose(); }
  }, 30_000);

  it("sends the extra cars out for the night and takes them back out of sight", () => {
    const road = { points: [[0, -400], [0, 400]] as [number, number][], width: 12 }, sim = new TrafficSim([road], () => 0, () => true, [], () => 0, 20), you = [{ x: 0, z: 0 }];
    const out = (): number => sim.cars.filter((c) => c.active).length, run = (sec: number): void => { for (let t = 0; t < sec; t += 0.1) sim.update(0.1, you); };
    sim.fleet = 4;
    run(10);
    expect(out()).toBeLessThanOrEqual(4);
    sim.fleet = 20;
    run(10);
    expect(out()).toBeGreaterThan(8);
    sim.fleet = 4;
    run(0.1);
    for (const c of sim.cars.slice(4)) if (c.active) expect(Math.hypot(c.x, c.z)).toBeLessThanOrEqual(CONFIG.traffic.spawnMin + 2);
  });
});
