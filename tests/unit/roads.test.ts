import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { RoadsJson } from "../../shared/roads";
import { toLatLon } from "../../shared/coords";
import { buildRoads, type Geo, type OsmEl } from "../../tools/build/roads";

const read = <T>(f: string): T => JSON.parse(readFileSync(f, "utf8")) as T;
const roads = read<RoadsJson>("public/world/roads.json");
const none: Geo = { features: [] };
const ll = (x: number, z: number): { lat: number; lon: number } => toLatLon({ x, z });
/** A street through the middle (node 1) or, with cut, ending there. */
const way = (id: number, pts: [number, number][], nodes: number[], tags: Record<string, string>): OsmEl => ({ type: "way", id, nodes, geometry: pts.map(([x, z]) => ll(x, z)), tags });
const light = (x: number, z: number): OsmEl => ({ type: "node", id: 99, ...ll(x, z), tags: { highway: "traffic_signals" } });
const build = (els: OsmEl[]): RoadsJson => buildRoads(els, none, none, null, []);
const big = { highway: "primary", lanes: "4", name: "Big" }, small = { highway: "residential", name: "Small" };
const ns = (tags: Record<string, string>): OsmEl => way(1, [[0, -80], [0, 0], [0, 80]], [10, 1, 11], tags), ew = (tags: Record<string, string>): OsmEl => way(2, [[-80, 0], [0, 0], [80, 0]], [20, 1, 21], tags);

describe("road builder", () => {
  it("stops the small street and not the big one", () => {
    const [j] = build([ns(big), ew(small)]).junctions;
    expect(j).toMatchObject({ control: "stop", name: "Big / Small" });
    expect(j!.arms.filter((a) => a.stops).every((a) => a.name === "Small")).toBe(true);
    expect(j!.arms.filter((a) => a.stops)).toHaveLength(2);
  });
  it("makes equal streets that cross an all-way stop, and a mapped light a light", () => {
    expect(build([ns(small), ew(small)]).junctions[0]!.control).toBe("allWay");
    expect(build([ns(small), ew(small), light(0, 0)]).junctions[0]).toMatchObject({ control: "signal", source: "osm" });
  });
  it("puts a divided road's two halves in one junction", () => {
    const half = (id: number, x: number, up: boolean, n: number): OsmEl => way(id, (up ? [[x, -80], [x, 0], [x, 80]] : [[x, 80], [x, 0], [x, -80]]) as [number, number][], [n, n + 1, n + 2], { ...big, lanes: "2", oneway: "yes" });
    const list = build([half(1, 5, true, 10), half(2, -5, false, 20), way(3, [[-80, 0], [-5, 0], [5, 0], [80, 0]], [30, 21, 11, 31], small), light(5, 0), light(-5, 0)]).junctions;
    expect(list).toHaveLength(1);
    expect(list[0]!.arms).toHaveLength(4);
    expect(list[0]!.arms.filter((a) => a.name === "Big").map((a) => a.lanes)).toEqual([2, 2]);
  });
  it("has no arm for a one-way street that only leaves", () => {
    const j = build([ns(big), way(2, [[0, 0], [80, 0]], [1, 21], { ...small, oneway: "yes" })]).junctions[0]!;
    expect(j.arms.map((a) => a.name)).toEqual(["Big", "Big"]);
    expect(j.control).toBe("none");
  });
});

describe("public/world/roads.json", () => {
  it("takes every light from the city or the map", () => {
    const lights = roads.junctions.filter((j) => j.control === "signal");
    expect(lights.length).toBeGreaterThanOrEqual(46);
    for (const j of lights) expect(j.source).toMatch(/city|osm/);
  });
  it("has each junction once, with sane arms", () => {
    roads.junctions.forEach((a, i) => { for (const b of roads.junctions.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z), `${a.name} and ${b.name}`).toBeGreaterThan(15); });
    for (const j of roads.junctions) for (const a of j.arms) { expect(a.left).toBeLessThanOrEqual(a.lanes); expect(a.line).toBeLessThanOrEqual(36); expect(!!a.stops).toBe(j.control === "allWay" || (j.control === "stop" && !!a.stops)); }
  });
  it("covers every street on the map in the report", () => {
    const report = readFileSync("docs/road-report.md", "utf8"), ids = new Set(read<{ id: string }[]>("public/world/paths.json").map((p) => p.id));
    for (const [id, w] of Object.entries(roads.ways)) { expect(ids.has(id), id).toBe(true); if (w.name) expect(report).toContain(`| ${w.name} |`); }
    for (const j of roads.junctions) expect(report).toContain(`[${j.name}]`);
  });
});
