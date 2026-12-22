import { describe, expect, it } from "vitest";
import { GARDEN_HARDSCAPE, WALK_EAST, WALK_ENDS, WALK_WEST } from "../../shared/garlandGarden/hardscape";
import { toGrid } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { emptyMesh, levelsOf, signedArea, type Pt } from "../../src/world/buildingGeometry";
import { pointInRing } from "../../src/world/buildingParts";
import { raisedGround } from "../../src/world/buildingPaving";
import { addPavingCourse, fieldBlocks, plantingGround, rowBlocks } from "../../src/world/gardenPaving";
import { addGardenWall, offsetLine, wallStones } from "../../src/world/gardenWall";

const { pavements = [], pavingCourses = [], gardenWalls = [] } = GARDEN_HARDSCAPE;
const B = CONFIG.massing.garden.bonds;
const area = (rings: readonly { outline: readonly Pt[] }[]) => rings.reduce((sum, r) => sum + Math.abs(signedArea(r.outline)), 0);

function crosses(a: Pt, b: Pt, c: Pt, d: Pt): boolean {
  const side = (p: Pt, q: Pt, r: Pt) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return side(a, b, c) * side(a, b, d) < -1e-9 && side(c, d, a) * side(c, d, b) < -1e-9;
}
function selfCrossing(ring: readonly Pt[]): boolean {
  return ring.some((a, i) => ring.some((c, j) => j > i + 1 && crosses(a, ring[(i + 1) % ring.length]!, c, ring[(j + 1) % ring.length]!)));
}
const bodyOf = ({ points, side, width }: (typeof gardenWalls)[number]): Pt[] => {
  const line = points.map(([u, w]): Pt => [u, w]);
  return [...line, ...offsetLine(line, side * width).reverse()];
};

describe("Garland rock garden hardscape", () => {
  it("has no ring that crosses itself", () => {
    for (const { points } of [...pavements, ...pavingCourses.filter((c) => c.width === undefined)]) expect(selfCrossing(points), JSON.stringify(points.slice(0, 4))).toBe(false);
    for (const wall of gardenWalls) expect(selfCrossing(bodyOf(wall)), JSON.stringify(wall.points[0])).toBe(false);
  });

  it("keeps 1.8 m of clear walk between the walls and across the curve", () => {
    const west: Pt[] = [], east: Pt[] = [];
    for (let u = WALK_ENDS[0]; u <= WALK_ENDS[1]; u += 0.1) { west.push([u, WALK_WEST(u)]); east.push([u, WALK_EAST(u)]); }
    for (const [u, w] of west) expect(Math.min(...east.map((p) => Math.hypot(p[0] - u, p[1] - w))), `u ${u.toFixed(1)}`).toBeGreaterThan(1.8);
    const walk = [...west, ...east.reverse()];
    for (const wall of gardenWalls) for (const [u, w] of offsetLine(bodyOf(wall), 0)) {
      if (!pointInRing(u, w, walk)) continue;
      expect(Math.min(w - WALK_WEST(u), WALK_EAST(u) - w)).toBeLessThan(0.05);
    }
  });

  it("covers a field once with every bond, leaving only the joints", () => {
    const ring: [number, number][] = [[0.13, 0.2], [0.4, 5.1], [3.9, 4.6], [2.6, 2.2], [4.2, 0.1]];
    const whole = Math.abs(signedArea(ring));
    for (const bond of ["herringbone", "running", "plank"] as const) {
      const s = { ...B[bond], notch: 0 };
      expect(area(fieldBlocks(ring, bond, { ...s, gap: 0 }))).toBeCloseTo(whole, 1);
      const share = (1 - s.gap / s.length) * (1 - s.gap / s.width);
      expect(area(fieldBlocks(ring, bond, s)) / whole).toBeCloseTo(share, 1);
    }
  });

  it("cuts a row into even blocks along a bend", () => {
    const row = rowBlocks([[0, 0], [3, 0], [3, 3]], 0.3, B.band);
    expect(area(row)).toBeGreaterThan(1.6);
    expect(area(row)).toBeLessThan(1.8);
  });

  it("stacks stones from the cap down without overlap", () => {
    for (const kind of ["ashlar", "sill", "brick"] as const) {
      const k = CONFIG.massing.garden.walls[kind], stones = wallStones(5, 0.7, k, 3);
      expect(stones.length).toBeGreaterThan(5);
      stones.forEach((a, i) => stones.slice(i + 1).forEach((b) =>
        expect(Math.min(a.to, b.to) - Math.max(a.from, b.from) > 1e-6 && Math.min(a.low, b.low) - Math.max(a.high, b.high) > 1e-6).toBe(false)));
    }
  });

  it("raises planter soil for plants and stays inside the triangle budget", () => {
    const ground = (x: number, z: number) => 2 + (x + z) * 0.01;
    const bed = { tone: "planterSoil" as const, points: [[0, 0], [0, 4], [6, 4], [6, 0]] as [number, number][], raise: [0.6, 0.2] as [number, number] };
    expect(raisedGround(0, bed, 0, ground)(2, 0) - ground(2, 0)).toBeCloseTo(0.6);
    const at = plantingGround({ grid: 0, volumes: [], pavements: [bed] }, 0, ground);
    expect(at(2, 5.9)).toBeGreaterThan(ground(2, 5.9) + 0.15);
    expect(at(2, 9)).toBeCloseTo(ground(2, 9));
    const solid = emptyMesh(), levels = levelsOf(solid), detail = levels.near;
    const slope = (x: number, z: number) => 3.2 - 0.05 * (toGrid(6.6, x, z)[0] + 200); // the graded fall of the walk
    for (const course of pavingCourses) addPavingCourse(levels, 6.6, course, 0.34, slope);
    expect(detail.indices.length / 3).toBeLessThan(45000);
    const paving = detail.indices.length;
    for (const wall of gardenWalls) addGardenWall(solid, levels, 6.6, wall, 0.34, slope);
    expect((detail.indices.length - paving + solid.indices.length) / 3).toBeLessThan(25000);
    expect([...solid.positions, ...detail.positions].every(Number.isFinite)).toBe(true);
  });
});
