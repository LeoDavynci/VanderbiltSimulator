import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import type { RoadsJson } from "../../shared/roads";
import { planJunctions } from "../../src/props/junctions";
import type { Road } from "../../src/props/roadMath";
import { roadTest } from "../../src/props/roadSurface";
import { beside, laneSides, layoutSignals } from "../../src/props/signalLayout";

const read = <T>(f: string): T => JSON.parse(readFileSync(f, "utf8")) as T;
const list = planJunctions(read<RoadsJson>("public/world/roads.json").junctions);
const onRoad = roadTest(read<(Road & { kind: string; area?: boolean })[]>("public/world/paths.json").filter((p) => p.kind === "road" && !p.area));
const at = layoutSignals(list, onRoad);

it("puts a point ahead and to the right of a driver", () => {
  const p = beside({ x: 0, z: 0 }, Math.PI / 2, 10, 3); // heading east: ahead is +x, right is -z
  expect(p.x).toBeCloseTo(10);
  expect(p.z).toBeCloseTo(-3);
});
it("stands every pole and sign on the map clear of the roads, and misses hardly any", () => {
  for (const p of [...at.masts, ...at.walks, ...at.stops]) expect(onRoad(p.x, p.z)).toBe(false);
  const lights = list.filter((j) => j.plan).flatMap((j) => j.arms).length, stops = list.flatMap((j) => j.arms).filter((a) => a.stops).length;
  expect(at.masts.length).toBeGreaterThan(lights * 0.97);
  expect(at.walks.length).toBeGreaterThan(lights * 2 * 0.95);
  expect(at.stops.length).toBeGreaterThan(stops * 0.95);
});
it("hangs a light over each lane, at least two for through traffic, on an arm of a real length", () => {
  for (const m of at.masts) {
    expect(m.heads.length).toBeGreaterThan(1);
    if (m.arm.lanes > m.arm.left + 1) expect(m.heads.filter((h) => !h.left).length).toBeGreaterThan(1);
    expect(m.heads.filter((h) => h.left)).toHaveLength(Math.min(4, m.arm.left));
    expect(m.reach).toBeLessThan(24);
  }
  expect(laneSides({ yaw: 0, line: 10, half: 8, lanes: 2, left: 0, mph: 30 }).map((s) => +s.toFixed(3))).toEqual([6.4, 3.2]);
});
