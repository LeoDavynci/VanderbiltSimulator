import { describe, expect, it } from "vitest";
import { layoutInterior, type InteriorPlan, type PlanFloor } from "../../shared/interiorPlan";
import { checkInterior } from "../../shared/interiorChecks";
import { CONFIG } from "../../src/core/config";
import type { MeshData } from "../../src/world/buildingGeometry";
import { INTERIOR_PLANS } from "../../shared/interiors";
import { planFinishSheet } from "../../src/world/finishPart";
import { FINISH_PATTERNS, finishSheet, finishUv, patternAt, sheetSize, type PatternName } from "../../src/world/finishSheet";
import { buildPlanInterior, PLAN_DIMS } from "../../src/world/planInterior";
import { TEST_PLAN } from "../fixtures/testInterior";

const F = CONFIG.planInterior.finish, NAMES = Object.keys(FINISH_PATTERNS) as PatternName[];

/** Two rooms side by side, 10 by 8 m each, split by a wall with a door. 10 pixels per meter. */
const room = (more: Partial<PlanFloor>): InteriorPlan => ({
  slug: "finishRoom", buildingId: "test/finish", grid: 0, elevation: 1700, storey: 4, frame: { px: [0, 80], uw: [0, 0], pxPerM: 10, top: "+u" },
  floors: [{
    id: "1", y: 0, slabs: [[0, 200, 0, 80]],
    walls: [
      { dir: "x", at: 0, from: 0, to: 200, t: 2 }, { dir: "x", at: 80, from: 0, to: 200, t: 2, openings: [{ kind: "exit", name: "Door", a: 40, b: 52 }] },
      { dir: "y", at: 0, from: 0, to: 80, t: 2 }, { dir: "y", at: 200, from: 0, to: 80, t: 2 }, { dir: "y", at: 100, from: 0, to: 80, t: 2, openings: [{ kind: "door", a: 30, b: 42 }] },
    ],
    rooms: [{ name: "west", at: [50, 40] }, { name: "east", at: [150, 40] }], ...more,
  }],
});
/** Area facing up or down at a height, and corners of a mesh as [x, y, z, normal y, u, v]. */
function level(m: MeshData, y: number, up: 1 | -1, inside = (_x: number): boolean => true): number {
  let sum = 0;
  for (let i = 0; i < m.indices.length; i += 3) {
    const at = m.indices.slice(i, i + 3).map((k) => [m.positions[k * 3]!, m.positions[k * 3 + 1]!, m.positions[k * 3 + 2]!, m.normals[k * 3 + 1]!] as const), [a, b, c] = at;
    if (!at.every((p) => Math.abs(p[1] - y) < 1e-6 && Math.abs(p[3] - up) < 1e-6 && inside(p[0]))) continue;
    sum += Math.abs((b![0] - a![0]) * (c![2] - a![2]) - (c![0] - a![0]) * (b![2] - a![2])) / 2;
  }
  return sum;
}
const triangles = (plan: InteriorPlan): number => { const b = buildPlanInterior(plan); return [b.solid, b.detail, b.glow].reduce((n, m) => n + m.indices.length / 3, 0); };

describe("interior finishes", () => {
  it.each(NAMES)("%s has the average color it says", (name) => {
    const { paint, mean } = FINISH_PATTERNS[name], n = F.cell, sum = [0, 0, 0];
    let low = 1, high = 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const rgb = paint((i + 0.5) / n, (j + 0.5) / n);
      for (let c = 0; c < 3; c++) { sum[c]! += rgb[c]! / n / n; low = Math.min(low, rgb[c]!); high = Math.max(high, rgb[c]!); }
    }
    expect(low).toBeGreaterThan(0);
    expect(high).toBeLessThanOrEqual(1);
    sum.forEach((v, c) => expect(v).toBeCloseTo(mean[c]!, 2));
  });

  it("keeps every pattern in its own cell and the corner of the sheet white", () => {
    const sheet = finishSheet([...NAMES, "brick"]);
    expect(sheet.patterns).toHaveLength(NAMES.length);
    for (const plan of INTERIOR_PLANS) { const own = planFinishSheet(plan); if (own) expect(sheetSize(own), plan.slug).toBeLessThanOrEqual(2048); }
    expect(patternAt(sheet, 0, 0)).toBeUndefined();
    for (const name of NAMES) for (const [x, y] of [[0, 0], [1, 1], [0.5, 0.2]] as const) expect(patternAt(sheet, ...finishUv(sheet, name, x, y))).toBe(name);
  });

  it("covers each area once, and lets an area change one part without touching the others", () => {
    const built = buildPlanInterior(room({
      finish: { floor: { kind: "tile" }, ceiling: { kind: "tile", height: 2.7 } },
      areas: [{ rect: [100, 200, 0, 80], ceiling: { kind: "plain", height: 3.2 } }, { rect: [150, 200, 0, 80], floor: false }],
    }));
    expect(level(built.detail, F.layer, 1)).toBeCloseTo(120, 3);
    expect(level(built.detail, 2.7, -1)).toBeCloseTo(80, 3);
    expect(level(built.detail, 3.2, -1)).toBeCloseTo(80, 3);
  });

  it("lays carpet on a platform without lifting the adjacent tile", () => {
    const { detail } = buildPlanInterior(room({
      finish: { floor: { kind: "tile" } },
      areas: [{ rect: [100, 200, 0, 80], floor: { kind: "carpet", rise: 0.79 } }],
    }));
    expect(level(detail, F.layer, 1, (x) => x <= 10)).toBeCloseTo(80, 3);
    expect(level(detail, 0.79 + F.layer, 1, (x) => x >= 10)).toBeCloseTo(80, 3);
  });

  it("puts baseboards and bands on the sides of the walls they belong to, and none across a door", () => {
    const base = [0.1, 0.2, 0.3, 1] as const, rail = [0.4, 0.1, 0.1, 1] as const;
    const { detail, finishes } = buildPlanInterior(room({ areas: [{ rect: [0, 100, 0, 80], base: { color: base }, bands: [{ color: rail, from: 0.9, to: 1 }] }] }));
    const spots = (c: readonly number[]): number[][] => Array.from({ length: detail.colors.length / 4 }, (_, i) => i).filter((i) => c.every((v, k) => detail.colors[i * 4 + k] === v)).map((i) => detail.positions.slice(i * 3, i * 3 + 3));
    const low = spots(base), high = spots(rail);
    expect(Math.max(...low.map((p) => p[1]!))).toBeCloseTo(F.baseHeight);
    // The Hyper style reads from its cell that this is trim, instead of guessing from the color.
    const cells = new Set(Array.from({ length: detail.uvs.length / 2 }, (_, i) => patternAt(finishes!, detail.uvs[i * 2]!, detail.uvs[i * 2 + 1]!)));
    expect([...cells].filter(Boolean)).toEqual(["trim"]);
    expect(Math.max(...[...low, ...high].map((p) => p[0]!))).toBeLessThan(10.01); // the east room has none
    expect(Math.min(...high.map((p) => p[1]!))).toBeCloseTo(0.9);
    // The door is 3.8 to 5 m from the front wall. Only the skirting's own thickness reaches in.
    expect([...low, ...high].filter((p) => p[0]! > 9.8 && p[2]! > 3.85 && p[2]! < 4.95)).toEqual([]);
  });

  it("hangs lamps from the finished ceiling and hides them where the ceiling draws its own", () => {
    const lit = room({ finish: { ceiling: { kind: "tile", height: 2.7 } }, areas: [{ rect: [100, 200, 0, 80], ceiling: { kind: "tile", height: 3, lights: { kind: "can", every: [2.4, 2.4] } } }] });
    expect(layoutInterior(lit, PLAN_DIMS).floors[0]!.lights.map((l) => [l.height, l.unseen])).toEqual([[2.7, false], [3, true]]);
    const { glow, lights } = buildPlanInterior(lit);
    expect(lights[0]!.y).toBeLessThan(1700 + 2.7);
    expect(level(glow, 3 - F.layer, -1)).toBeCloseTo(4 * 3 * 0.5 * F.light.sides * F.light.can ** 2 * Math.sin(2 * Math.PI / F.light.sides), 3);
  });

  it("makes columns that people walk round", () => {
    const wide = room({ columns: [{ at: [105, 36], size: 0.9, color: [1, 1, 1, 1] }] });
    const options = { ...CONFIG.planInterior.check, radius: CONFIG.student.radius, height: CONFIG.student.height, step: 0.3 };
    expect(checkInterior(layoutInterior(room({ columns: [{ at: [150, 20], size: [0.5, 0.4], round: true, color: [1, 1, 1, 1], base: [0, 0, 0, 1] }] }), PLAN_DIMS), options)).toEqual([]);
    expect(checkInterior(layoutInterior(wide, PLAN_DIMS), options)).toContainEqual(expect.stringContaining("east"));
  });

  it("lays scallops with a pale joint round each scale, and subway tile in running bond", () => {
    const scale = FINISH_PATTERNS.scallop.paint, tile = FINISH_PATTERNS.subway.paint, n = 8;
    // The middle of a scale is clay and its side is joint. The row above starts half a scale over.
    expect(scale(0, 0)[2]).toBeLessThan(0.3);
    expect(scale(0.498 / n, 0)[2]).toBeGreaterThan(0.35);
    expect(scale(0.5 / n, 0.5 / n)[2]).toBeLessThan(0.3);
    expect(tile(0.25 - 1e-4, 0.5 / n)[0]).toBeLessThan(tile(0.125, 0.5 / n)[0] * 0.7);
    expect(tile(0.25 - 1e-4, 1.5 / n)[0]).toBeGreaterThan(tile(0.125, 1.5 / n)[0] * 1.3);
  });

  it("draws a sloped panel from both sides and stops the camera with it", () => {
    const color = [0.31, 0.62, 0.93, 1] as const, plan = room({ panels: [{ points: [[20, 20, 2], [40, 20, 2], [40, 40, 3], [20, 40, 3]], color }] });
    const { detail, ceilings } = buildPlanInterior(plan), ids = Array.from({ length: detail.colors.length / 4 }, (_, i) => i).filter((i) => color.every((v, k) => detail.colors[i * 4 + k] === v));
    expect(ids).toHaveLength(8);
    expect([...new Set(ids.map((i) => detail.positions[i * 3 + 1]!))].sort()).toEqual([2, 3]);
    expect(ids.map((i) => Math.sign(detail.normals[i * 3 + 1]!)).reduce((a, b) => a + b, 0)).toBe(0);
    expect(ceilings!.positions).toHaveLength(8 * 3);
  });

  it("draws nothing new for a plan without finishes, and stays cheap with all of them", () => {
    const plain = buildPlanInterior(TEST_PLAN);
    expect(plain.finishes).toBeUndefined();
    expect([plain.solid, plain.detail].every((m) => m.uvs.every((v) => v === 0))).toBe(true);
    const full = room({ finish: { floor: { kind: "tile", size: 0.61 }, ceiling: { kind: "tile", height: 2.7, lights: { kind: "can", every: [2.4, 2.4] } }, wall: { kind: "block" }, base: { color: [0, 0, 0, 1] }, bands: [{ color: [1, 0, 0, 1], from: 0.9, to: 1 }] } });
    expect(triangles(full) - triangles(room({}))).toBeLessThan(5000);
    console.log("finish cost, triangles:", triangles(room({})), triangles(full));
  });
});
