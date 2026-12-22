import { describe, expect, it } from "vitest";
import { emptyMesh, planGable, type Pt } from "../../src/world/buildingGeometry";
import { addBattlement, addBellTower, addEntranceStair, addGothicTower, addMansard, addPorch } from "../../src/world/buildingParts2";

const rect: Pt[] = [[0, 0], [40, 0], [40, 20], [0, 20]];
const plan = planGable(rect)!;
const c = [1, 0.5, 0.25, 1];
const tris = (m: ReturnType<typeof emptyMesh>) => m.indices.length / 3;
const colored = (m: ReturnType<typeof emptyMesh>) => m.colors.length === (m.positions.length / 3) * 4;
const valid = (m: ReturnType<typeof emptyMesh>) => m.indices.every((i) => i >= 0 && i < m.positions.length / 3) && m.positions.every(Number.isFinite);

describe("building parts 2", () => {
  it("battlement tops out at wall plus merlon height over the eave and stays near the ring", () => {
    const m = emptyMesh();
    addBattlement(m, rect, 20, c);
    const ys = m.positions.filter((_, k) => k % 3 === 1);
    expect(Math.max(...ys)).toBeCloseTo(20 + 0.9 + 0.75, 5);
    expect(Math.min(...ys)).toBeCloseTo(20 - 0.5, 5);
    for (let k = 0; k < m.positions.length; k += 3) expect(m.positions[k]!).toBeLessThan(40.5); // nothing far outside the 40 m edge
    expect(colored(m) && valid(m)).toBe(true);
  });
  it("stair has 0.16 risers capped at maxRise, sits on the front, colors every vertex", () => {
    const m = emptyMesh();
    const n = addEntranceStair(m, plan, 0, 1.5, c);
    expect(n).toBe(9);
    expect(addEntranceStair(emptyMesh(), plan, 0, 99, c)).toBe(13); // capped at 2 m
    expect(Math.max(...m.positions.filter((_, k) => k % 3 === 1))).toBeCloseTo(1.44 + 0.9, 5);
    for (let k = 2; k < m.positions.length; k += 3) expect(m.positions[k]!).toBeLessThanOrEqual(0.01); // all on the south side or in the wall line
    expect(tris(m)).toBeGreaterThan(40);
    expect(colored(m) && valid(m)).toBe(true);
  });
  it("porch is small, stays under the eave and is fully colored", () => {
    const m = emptyMesh();
    addPorch(m, plan, 0, 3.2, c, c);
    expect(tris(m)).toBeLessThanOrEqual(96); // 8 boxes
    expect(Math.max(...m.positions.filter((_, k) => k % 3 === 1))).toBeLessThan(3.2);
    expect(colored(m) && valid(m)).toBe(true);
  });
  it("mansard adds two slopes plus dormers on both sides", () => {
    const m = emptyMesh();
    const d = addMansard(m, plan, 10, c, c);
    expect(d).toBe(2 * Math.floor(38 / 3.5));
    expect(tris(m)).toBe(2 * (4 * 2 + 2) + d * 18);
    expect(Math.max(...m.positions.filter((_, k) => k % 3 === 1))).toBeGreaterThan(12.3);
    expect(colored(m) && valid(m)).toBe(true);
  });
  it("narrow buildings keep a positive top for the mansard", () => {
    const m = emptyMesh();
    addMansard(m, planGable([[0, 0], [30, 0], [30, 6], [0, 6]])!, 0, c, c);
    expect(valid(m)).toBe(true);
  });
  it("bell tower has a 4x4 vent grid on four faces", () => {
    const m = emptyMesh();
    addBellTower(m, plan, 5, c, c, c, c);
    expect(tris(m)).toBe(12 + 64 * 12 + 12 + 6);
    expect(colored(m) && valid(m)).toBe(true);
  });
  it("gothic tower is tall with a pyramid cap", () => {
    const m = emptyMesh();
    addGothicTower(m, plan, 5, c, c, c, c);
    expect(tris(m)).toBe(12 + 12 + 4 * 12 + 12 + 6);
    expect(Math.max(...m.positions.filter((_, k) => k % 3 === 1))).toBeCloseTo(5 + 20 + 0.4 + 7, 5);
    expect(colored(m) && valid(m)).toBe(true);
  });
});
