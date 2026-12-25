import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CHUNK_SIZE } from "../../shared/world";
import { CONFIG } from "../../src/core/config";
import { allLamps } from "../../src/world/lamps";
import type { PathJson } from "../../src/world/paths";
import { indexSurfaces, surfaceLayout } from "../../src/world/surfaceLayout";
import { besideWalks, outlines, strips, walkTest, type Walks } from "../../src/world/walkShapes";
import { traceWalks } from "../../tools/build/walks";

const square = (x0: number, z0: number, x1: number, z1: number): { X: number; Y: number }[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => ({ X: x! * 1000, Y: z! * 1000 }));
const line = (id: string, points: [number, number][]): PathJson => ({ id, kind: "sidewalk", width: 2, points });

describe("traced walks", () => {
  // Two lawns 4 m apart, x 10 to 60, and a mapped 2 m line that runs on past them to x 100.
  const lawns = [square(10, 10, 60, 30), square(10, 34, 60, 60)], walk = line("a", [[12, 32.5], [100, 32.5]]);
  const out = traceWalks({ planted: lawns, built: [], streets: [], walks: [walk, line("b", [[12, 90], [60, 90]])] }), on = walkTest(out);
  it("paves the ground between the lawns, from edge to edge", () => {
    for (const z of [30.2, 32, 33.8]) expect(on(35, z)).toBe(true);
    for (const z of [29.8, 34.2]) expect(on(35, z)).toBe(false);
  });
  it("keeps the mapped strip where the lawns end, and whole lines they say nothing about", () => {
    const left = strips([walk, line("b", [[12, 90], [60, 90]])], out);
    expect(left.map((p) => p.id)).toEqual(["a", "b"]);
    expect(left[0]!.points[0]![0]).toBeGreaterThan(55);
    expect(left[0]!.points.at(-1)![0]).toBe(100);
  });
  it("drops a line drawn on the lawn beside its real walk", () => {
    const off = traceWalks({ planted: lawns, built: [], streets: [], walks: [line("a", [[12, 32], [58, 32]]), line("c", [[12, 35], [58, 35]])] });
    expect(strips([line("c", [[12, 35], [58, 35]])], off)).toEqual([]);
  });
  it("stops at a street", () => {
    const cut = walkTest(traceWalks({ planted: lawns, built: [], streets: [square(30, 0, 36, 70)], walks: [walk] }));
    expect([cut(25, 32), cut(33, 32), cut(45, 32)]).toEqual([true, false, true]);
  });
  it("follows a footpath off the mapped line to its end", () => {
    const four = [square(10, 10, 30, 30), square(33, 10, 60, 30), square(10, 34, 60, 60)]; // a 3 m gap from the walk down to z 10, not on the map
    expect(walkTest(traceWalks({ planted: four, built: [], streets: [], walks: [walk] }))(31.5, 12)).toBe(true);
  });
  it("moves a lamp out to the edge, never onto closed ground", () => {
    const [lamp] = besideWalks([{ x: 35, z: 33 }], on, (_, z) => z < 32, 0.2, 5);
    expect(lamp!.z).toBeLessThan(30);
    expect(besideWalks([{ x: 35, z: 33 }], on, () => false, 0.2, 5)).toEqual([]);
  });
});

describe("the campus walks", () => {
  const read = <T>(file: string): T => JSON.parse(readFileSync(`public/world/${file}`, "utf8")) as T;
  const walks = read<Walks>("walks.json"), paths = read<PathJson[]>("paths.json");
  it("keeps every outline inside one chunk", () => {
    const wrong = walks.shapes.filter(([outer]) => [0, 1].some((k) => { const v = outer!.map((p) => p[k]!); return Math.floor(Math.min(...v) / CHUNK_SIZE) !== Math.ceil(Math.max(...v) / CHUNK_SIZE) - 1; }));
    expect(wrong).toEqual([]);
  });
  it("replaces only walks that are on the map", () => {
    const ids = new Set(paths.filter((p) => p.kind === "sidewalk").map((p) => p.id));
    expect(Object.keys(walks.lines).filter((id) => !ids.has(id))).toEqual([]);
  });
  it("draws outlines as sidewalk", () => {
    const [cx, cz] = [0, 0], { result } = surfaceLayout(indexSurfaces(outlines(walks), []).get(`${cx},${cz}`)!, cx, cz);
    expect([...new Set(result.map((a) => a.kind))].sort()).toEqual(["edge", "sidewalk"]);
  });
  it("leaves no lamp standing on the outlined paving", () => {
    const on = walkTest(walks), r = CONFIG.colliders.lampR, before = allLamps(paths), lamps = besideWalks(before, on, () => true, r, CONFIG.lamps.maxShift);
    expect(before.some((l) => on(l.x, l.z, r))).toBe(true);
    expect(lamps.filter((l) => on(l.x, l.z, r))).toEqual([]);
  });
});
