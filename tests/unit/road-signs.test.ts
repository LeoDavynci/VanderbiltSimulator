import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { RoadInfo, RoadsJson } from "../../shared/roads";
import { planJunctions } from "../../src/props/junctions";
import type { Road } from "../../src/props/roadMath";
import { planRoadSigns, shortName } from "../../src/props/roadSigns";
import { roadTest } from "../../src/props/roadSurface";
import { layoutSignals } from "../../src/props/signalLayout";

const read = <T>(f: string): T => JSON.parse(readFileSync(f, "utf8")) as T;
const data = read<RoadsJson>("public/world/roads.json");
const roads = read<(Road & { kind: string; area?: boolean })[]>("public/world/paths.json").filter((p) => p.kind === "road" && !p.area).map((r) => ({ ...r, ...data.ways[r.id!] }) as Road & Partial<RoadInfo>);
const onRoad = roadTest(roads), plan = planRoadSigns(data, roads, layoutSignals(planJunctions(data.junctions), onRoad), onRoad);
const kinds = (k: string): typeof plan.faces => plan.faces.filter((f) => f.art.startsWith(k));

describe("road signs", () => {
  it("shortens street names the way the city writes them", () => expect(shortName("21st Avenue South")).toBe("21st Ave S"));
  it("stands every post off the road", () => { for (const p of plan.posts) expect(onRoad(p.x, p.z)).toBe(false); });
  it("only names streets and limits that are in the data", () => {
    const names = new Set([...Object.values(data.ways).map((w) => w.name), ...data.junctions.flatMap((j) => j.arms.map((a) => a.name))].filter((n): n is string => !!n).map(shortName));
    for (const f of kinds("name:")) expect(names).toContain(f.art.slice(5));
    const posted = new Set(Object.values(data.ways).filter((w) => w.posted).map((w) => `limit:${w.mph}`));
    for (const f of kinds("limit:")) expect(posted).toContain(f.art);
  });
  it("has every kind of sign", () => { for (const k of ["name:", "stop", "allway", "oneway-left", "oneway-right", "noentry", "limit:", "no_left_turn", "crosswalk", "bus"]) expect(kinds(k).length, k).toBeGreaterThan(0); });
  it("points one-way arrows along the flow and faces do not enter at whoever comes the wrong way", () => {
    const one: Road & Partial<RoadInfo> = { id: "a", name: "One", width: 8, lanes: [2, 0], points: [[0, 0], [0, 100]] };
    const arm = { line: 12, half: 4, lanes: 2, left: 0, mph: 30 }, j = (z: number, oneway: boolean): RoadsJson["junctions"][number] => ({ x: 0, z, radius: 14, control: "none", axis: 0, name: "One", source: "", arms: [{ yaw: 0, ...arm, ...(oneway ? { oneway: true as const } : {}) }] });
    const p = planRoadSigns({ ways: {}, turns: [], crossings: [], unpainted: [], buses: [], junctions: [j(0, false), j(100, true)] }, [one], { masts: [], walks: [], stops: [] }, roadTest([one]));
    const left = p.faces.find((f) => f.art === "oneway-left")!, stop = p.faces.find((f) => f.art === "noentry")!;
    expect(left.yaw).toBeCloseTo(Math.PI / 2); // a driver heading east sees north to the left
    expect(Math.cos(stop.yaw)).toBeCloseTo(-1);
    expect(stop.x).toBeLessThan(-4); // on the right of someone heading south
  });
});
