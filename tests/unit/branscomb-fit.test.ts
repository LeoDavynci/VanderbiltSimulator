import { describe, expect, it } from "vitest";
import { LANDMARKS } from "../../shared/buildingSpecs";
import { along, arcPoints, eaveSlab, gardenWall, houseRows, polylineSlabs, roofRail, roofRailPath, walkway } from "../../shared/branscombKit";
import { BRANSCOMB_LUPTON } from "../../shared/fitBranscombLupton";
import { BRANSCOMB_MARKET } from "../../shared/fitBranscombMarket";
import { BRANSCOMB_VAUGHN } from "../../shared/fitBranscombVaughn";
import { BRANSCOMB_SCALES } from "../../shared/fitBranscombScales";
import { BRANSCOMB_STAPLETON } from "../../shared/fitBranscombStapleton";
import { VAUGHN } from "../../shared/fitVaughn";
import { CONFIG } from "../../src/core/config";
import { addPicketFence } from "../../src/world/buildingParts2";
import { facadeKey } from "../../src/world/facade";
import type { MeshData } from "../../src/world/buildingGeometry";

const mesh = (): MeshData => ({ positions: [], normals: [], uvs: [], colors: [], indices: [] });

describe("Branscomb Quad kit", () => {
  it("frames the roof with the white eave slab instead of covering it", () => {
    const frame = eaveSlab([0, 20], [0, 10], 5, 0.6, 0.2, 0.5);
    expect(frame).toHaveLength(4);
    // the centre of the roof stays open so the membrane shows
    const covers = (u: number, w: number) => frame.some(s => u > s.u[0] && u < s.u[1] && w > s.w[0] && w < s.w[1]);
    expect(covers(10, 5)).toBe(false);
    expect(covers(-0.5, 5)).toBe(true);
    expect(covers(10, 10.5)).toBe(true);
  });

  it("puts arc points on the circle and turns slab segments along their chords", () => {
    const pts = arcPoints([0, 10], 10, -90, 90, 4);
    for (const [u, w] of pts) expect(Math.hypot(u, w - 10)).toBeCloseTo(10);
    expect(pts[2]![1]).toBeCloseTo(0); // apex bulges toward -w
    const segs = polylineSlabs([[0, 0], [10, 10]], 0.3, 1, { tone: "brick" });
    expect(segs[0]!.turn).toBeCloseTo(45);
    expect(segs[0]!.u[1] - segs[0]!.u[0]).toBeCloseTo(Math.SQRT2 * 10 + 0.3);
  });

  it("closes the roof rail and spaces walkway posts along the run", () => {
    const rail = roofRail([0, 10], [0, 4], 8);
    expect(rail.points[0]).toEqual(rail.points[rail.points.length - 1]);
    const parts = walkway([[0, 0], [26, 0]], 3, 3);
    const posts = parts.filter(p => p.h === 3);
    expect(posts).toHaveLength(11);
    for (const p of posts) expect((p.w[0] + p.w[1]) / 2).toBeCloseTo(1.35);
  });

  it("draws picket fence geometry that follows the given foot heights", () => {
    const m = mesh();
    addPicketFence(m, [[0, 0], [10, 0]], (_, i) => i * 2, 1.5, 0.5, [0, 0, 0, 1]);
    const ys = m.positions.filter((_, i) => i % 3 === 1);
    expect(Math.min(...ys)).toBeCloseTo(0);
    expect(Math.max(...ys)).toBeCloseTo(2 + 1.5 + CONFIG.landmarkParts2.fence.rail);
  });

  it("maps the opt-in wall kinds to their own window styles", () => {
    expect(facadeKey("brick_branscomb", "limestone").style).toBe("branscomb");
    expect(facadeKey("breeze_branscomb", "limestone").style).toBe("breeze");
    expect(facadeKey("brick_branscomb_plain", "limestone").style).toBe("none");
    expect(facadeKey("louver_branscomb", "limestone").style).toBe("louver");
  });

  it("wires the three low houses, and keeps the historic Vaughn Home separate", () => {
    expect(LANDMARKS["Vaughn House"]?.massing).toBe(BRANSCOMB_VAUGHN);
    expect(LANDMARKS["Vaughn House"]?.recipe).not.toBe("vaughn-house");
    expect(LANDMARKS["Scales House"]?.massing).toBe(BRANSCOMB_SCALES);
    expect(LANDMARKS["Stapleton House"]?.massing).toBe(BRANSCOMB_STAPLETON);
    expect(LANDMARKS["Vaughn Home"]?.massing).toBe(VAUGHN);
    expect(LANDMARKS["Vaughn Home"]?.recipe).toBe("vaughn-house");
  });

  it("places three rows of room windows under the eave", () => {
    const rows = houseRows(9.5);
    expect(rows.y).toHaveLength(3);
    expect(rows.y[2]! + rows.height).toBeLessThan(9.5);
    expect(rows.y[0]).toBeGreaterThan(0.5);
  });

  it("keeps every covered walk roof level with its neighbour where the houses meet", () => {
    const base = { lupton: 0.563, vaughn: 1.565, scales: 1.891, stapleton: 1.677 }; // buildingBase of each footprint (terrain bins)
    const roofs = (m: typeof BRANSCOMB_VAUGHN) => new Set((m.slabs ?? []).filter(s => s.tone === "white" && s.h === 0.18 && s.turn !== undefined).map(s => s.y0));
    const abs = (m: typeof BRANSCOMB_VAUGHN, b: number) => [...roofs(m)].map(y => (y ?? 0) + b);
    expect(abs(BRANSCOMB_VAUGHN, base.vaughn)[0]).toBeCloseTo(0.95 + 3.0 + base.lupton, 1); // Lupton's walk: QUAD 0.95 + 3.0
    expect(Math.min(...abs(BRANSCOMB_STAPLETON, base.stapleton))).toBeCloseTo(abs(BRANSCOMB_VAUGHN, base.vaughn)[0]!, 1);
    expect(Math.max(...abs(BRANSCOMB_STAPLETON, base.stapleton))).toBeCloseTo(Math.max(...abs(BRANSCOMB_SCALES, base.scales)), 1);
  });

  it("builds stepped garden walls and open roof rails", () => {
    const wall = gardenWall([[0, 0], [0, 10], [0, 20]], 1.1);
    expect(wall).toHaveLength(2);
    for (const s of wall) { expect(s.onGround).toBe(true); expect(s.cap).toBe(true); }
    const rail = roofRailPath([[0, 0], [10, 0]], 9.7);
    expect(rail.points[0]).not.toEqual(rail.points[rail.points.length - 1]);
    expect(along([0, 0], [0, 21], 7)).toHaveLength(4);
  });

  it("round 2: tall Lupton floor 1, fence clear of the drive loop, no Market roof railing", () => {
    // floors 2 to 7 start at 5 m over a 5 m ground storey (lidar screens, bay roof, canopy)
    expect(BRANSCOMB_LUPTON.volumes.some(v => v.y0 === 5 && v.floors === 6 && v.facade === "brick_branscomb")).toBe(true);
    // black fence stays inside the drive loop (centreline apex about w 151, legs at u -417 and -372 where w is 141.5)
    const iron = (BRANSCOMB_LUPTON.fences ?? []).filter(f => f.tone === "iron");
    expect(iron).toHaveLength(1);
    for (const [u, w] of iron[0]!.points) expect(u > -416 && u < -377 && w < 149).toBe(true);
    // only the basement well rail is white on the Market: its roof edge is a plain slab
    expect((BRANSCOMB_MARKET.fences ?? []).every(f => typeof f.y !== "number" || f.y < 9)).toBe(true);
  });
});
