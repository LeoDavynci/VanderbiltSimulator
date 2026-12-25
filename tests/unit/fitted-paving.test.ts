import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { Massing } from "../../shared/buildingSpecs";
import type { SpecJson } from "../../src/world/buildings";
import { pavementLift } from "../../src/world/buildingPaving";
import { FITTED, fittedColor, fittedPaving, LAID } from "../../src/world/fittedPaving";
import { indexSurfaces, surfaceLayout } from "../../src/world/surfaceLayout";
import { restOnPaving } from "../../tools/build/restOnPaving";

type P = [number, number];
const square = (a: number, b: number): P[] => [[a, a], [b, a], [b, b], [a, b]];
const spec = (massing: Partial<Massing>): SpecJson => ({ id: "b", wall: "brick_red", trim: "limestone", roof: "flat", floorHeight: 4, massing: { grid: 0, volumes: [], ...massing } });
const areaOf = (rings: P[][]): number => rings.reduce((sum, r) => sum + r.reduce((a, p, i) => a + (p[0] * r[(i + 1) % r.length]![1] - r[(i + 1) % r.length]![0] * p[1]) / 2, 0), 0);

describe("fitted paving in the ground layer", () => {
  const plaza = { tone: "patio" as const, points: square(20, 40) };
  const walk = { kind: "sidewalk", width: 4, points: [[5, 30], [55, 30]] as P[] };
  const areas = (specs: SpecJson[]): Map<string, number> => {
    const out = new Map<string, number>();
    const { result } = surfaceLayout(indexSurfaces([walk, ...fittedPaving(specs)], []).get("0,0")!, 0, 0);
    for (const { kind, rings } of result) out.set(kind, (out.get(kind) ?? 0) + Math.abs(areaOf(rings as P[][])));
    return out;
  };

  it("stops a walk at the edge of a plaza", () => {
    const got = areas([spec({ pavements: [plaza] })]);
    expect(got.get(`${FITTED}sidewalk`)).toBeCloseTo(400, 0);
    expect(got.get("sidewalk")).toBeCloseTo(4 * 30, 0); // 50 m long, 20 m of it under the plaza
  });

  it("keeps the ground clear under brick the building lays, and lets a small inlay win over the paving round it", () => {
    const brick = areas([spec({ pavements: [{ ...plaza, tone: "redBrick" }] })]);
    expect(brick.get("sidewalk")).toBeCloseTo(4 * 30, 0);
    expect(brick.has(LAID)).toBe(false);
    const inlay = areas([spec({ pavements: [plaza, { tone: "deck", points: square(28, 32) }] })]);
    expect(inlay.get(`${FITTED}deck`)).toBeCloseTo(16, 0);
    expect(inlay.get(`${FITTED}sidewalk`)).toBeCloseTo(384, 0);
  });

  it("leaves raised decks to the building and clears the ground under its garden beds", () => {
    expect(fittedPaving([spec({ pavements: [{ ...plaza, y: 1 }, { ...plaza, y: 1, foundation: true }, { ...plaza, tone: "planterSoil" }] })]).map((p) => p.kind)).toEqual([LAID]);
  });

  it("has a color for every surface the campus ships", () => {
    const kinds = new Set(fittedPaving(JSON.parse(readFileSync("public/world/building-specs.json", "utf8")) as SpecJson[]).map((p) => p.kind));
    for (const kind of kinds) if (kind.startsWith(FITTED)) for (const v of fittedColor(kind)) expect(v, kind).toBeGreaterThanOrEqual(0);
    expect(kinds.size).toBeGreaterThan(5);
  });

  it("lowers what rested on the old, higher paving and nothing else", () => {
    const slab = { u: [25, 26] as P, w: [25, 26] as P, h: 0.5, tone: "patio" as const }, table = { u: 30, w: 30, tone: "patio" as const };
    const got = restOnPaving({ grid: 0, volumes: [], pavements: [plaza], slabs: [{ ...slab, y0: 0.168 }, { ...slab, y0: 3 }, { ...slab, y0: -0.2 }], patioTables: [{ ...table, y: 0.168 }, { ...table, u: 90, y: 0.168 }] }, 0, () => 0);
    const lift = pavementLift(plaza);
    expect(got.slabs![0]!.y0).toBeCloseTo(lift);
    expect(got.slabs![0]!.y0! + got.slabs![0]!.h).toBeCloseTo(0.668);
    expect(got.slabs!.slice(1).map((s) => s.y0)).toEqual([3, -0.2]);
    expect(got.patioTables!.map((t) => +t.y.toFixed(3))).toEqual([lift, 0.168]);
  });
});
