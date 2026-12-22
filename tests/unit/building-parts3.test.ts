import { readFileSync, existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { emptyMesh, planGable, type Pt } from "../../src/world/buildingGeometry";
import { addEntranceCanopy, addEntranceDoor, addLoadingDock, addSteeple, doorStyle } from "../../src/world/buildingParts3";

const rect: Pt[] = [[0, 0], [40, 0], [40, 20], [0, 20]];
const plan = planGable(rect)!;
const tris = (m: ReturnType<typeof emptyMesh>) => m.indices.length / 3;
const colored = (m: ReturnType<typeof emptyMesh>) => m.colors.length === (m.positions.length / 3) * 4;
const valid = (m: ReturnType<typeof emptyMesh>) => m.indices.every((i) => i >= 0 && i < m.positions.length / 3) && m.positions.every(Number.isFinite);
const zs = (m: ReturnType<typeof emptyMesh>) => m.positions.filter((_, k) => k % 3 === 2);
const maxY = (m: ReturnType<typeof emptyMesh>) => Math.max(...m.positions.filter((_, k) => k % 3 === 1));

describe("entrance parts", () => {
  it("maps families to door styles", () => {
    expect([doorStyle("F1"), doorStyle("F6"), doorStyle("F7"), doorStyle(undefined)]).toEqual(["wood", "glass", "house", "house"]);
  });
  it("doors sit on the front (south) wall, colored, and are 2.6 m tall for non-houses", () => {
    for (const fam of ["F1", "F3", "F7"]) {
      const m = emptyMesh();
      addEntranceDoor(m, plan, fam, 0, 0, 10, "a");
      expect(tris(m)).toBeGreaterThan(0);
      expect(colored(m) && valid(m)).toBe(true);
      zs(m).forEach((z) => expect(z).toBeLessThanOrEqual(0.021));
      expect(Math.min(...zs(m))).toBeLessThan(-0.05);
    }
    const w = emptyMesh();
    addEntranceDoor(w, plan, "F3", 0, 0, 10, "a");
    expect(maxY(w)).toBeCloseTo(2.75, 5); // 2.6 door plus steel frame
    const xs = w.positions.filter((_, k) => k % 3 === 0);
    expect((Math.max(...xs) + Math.min(...xs)) / 2).toBeCloseTo(20, 3); // centered
  });
  it("fits double doors between the jambs without sidelights", () => {
    const m = emptyMesh();
    addEntranceDoor(m, plan, "F3", 0, 0, 10, "a", { width: 1.76, height: 2.94, storefront: "double" });
    const xs = m.positions.filter((_, i) => i % 3 === 0);
    expect(Math.max(...xs) - Math.min(...xs)).toBeCloseTo(1.96);
    expect(valid(m)).toBe(true);
  });
  it("skips doors on walls too low and lifts them by the sill", () => {
    const low = emptyMesh();
    addEntranceDoor(low, plan, "F1", 0, 0, 2, "a");
    expect(tris(low)).toBe(0);
    const m = emptyMesh();
    addEntranceDoor(m, plan, "F1", 0, 1.44, 10, "a");
    expect(Math.min(...m.positions.filter((_, k) => k % 3 === 1))).toBeCloseTo(1.44, 5);
  });
  it("canopy is 2 to 3 m deep on the front, under the eave", () => {
    const m = emptyMesh();
    expect(addEntranceCanopy(m, plan, 0, 0, 10)).toBe(true);
    const zmin = Math.min(...zs(m));
    expect(-zmin).toBeGreaterThanOrEqual(2);
    expect(-zmin).toBeLessThanOrEqual(3);
    zs(m).forEach((z) => expect(z).toBeLessThanOrEqual(0.021));
    expect(maxY(m)).toBeLessThan(10);
    expect(colored(m) && valid(m) && tris(m) <= 48).toBe(true);
    expect(addEntranceCanopy(emptyMesh(), plan, 0, 0, 3)).toBe(false);
  });
  it("loading dock is on the back (north) wall with a roll door", () => {
    const m = emptyMesh();
    expect(addLoadingDock(m, plan, 0, 10, "x")).toBe(true);
    zs(m).forEach((z) => expect(z).toBeGreaterThanOrEqual(19.979));
    expect(Math.max(...zs(m))).toBeGreaterThan(20.5);
    expect(colored(m) && valid(m) && tris(m) <= 72).toBe(true);
    expect(addLoadingDock(emptyMesh(), plan, 0, 3, "x")).toBe(false);
  });
  it("steeple is 3 to 8 m tall and octagonal", () => {
    for (const r of [[[0, 0], [6, 0], [6, 4], [0, 4]], rect] as Pt[][]) {
      const m = emptyMesh();
      const h = addSteeple(m, planGable(r)!, 5);
      expect(h).toBeGreaterThanOrEqual(3);
      expect(h).toBeLessThanOrEqual(8);
      expect(maxY(m)).toBeCloseTo(5 + h, 5);
      expect(tris(m)).toBe(30);
      expect(colored(m) && valid(m)).toBe(true);
    }
  });
  it("total triangle estimate over the real specs stays modest", () => {
    const f = "public/world/building-specs.json";
    if (!existsSync(f)) return;
    const specs = JSON.parse(readFileSync(f, "utf8")) as { family?: string; parts?: string[] }[];
    let total = 0, worst = 0;
    for (const s of specs) {
      const m = emptyMesh();
      addEntranceDoor(m, plan, s.family, 0, 0, 10, "a");
      if (s.parts?.includes("P32")) addEntranceCanopy(m, plan, 0, 0, 10);
      if (s.parts?.includes("P33")) addLoadingDock(m, plan, 0, 10, "a");
      if (s.parts?.includes("P36")) addSteeple(m, plan, 10);
      total += tris(m); worst = Math.max(worst, tris(m));
    }
    console.log(`entrance tris total=${total} worst=${worst}`);
    expect(total).toBeLessThan(100000);
  });
});
