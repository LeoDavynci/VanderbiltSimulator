import { describe, expect, it } from "vitest";
import type { GardenPatch, GardenPlant } from "../../shared/buildingSpecs";
import { GARDEN_KEEP_CLEAR, GARDEN_PLANTS, GARDEN_WALK } from "../../shared/garlandGarden/plants";
import { emptyMesh, levelsOf, type MeshData } from "../../src/world/buildingGeometry";
import { CONFIG } from "../../src/core/config";
import { gardenBush, gardenBushes } from "../../src/world/gardenBushes";
import { GARLAND } from "../../shared/fitGarland";
import { addGardenPatch, addGardenPlant, insideBed, patchSpots } from "../../src/world/gardenPlants";

const items = GARDEN_PLANTS.plants!;
const plants = items.filter((p): p is GardenPlant => !("points" in p)), patches = items.filter((p): p is GardenPatch => "points" in p);
const isLitter = (p: GardenPatch): boolean => p.kind === "straw" || p.kind === "mulch" || p.kind === "leaves" || p.kind === "paleLeaves";
const walk = [...GARDEN_WALK.map(([u, w]): [number, number] => [u, w]), ...[...GARDEN_WALK].reverse().map(([u, , w]): [number, number] => [u, w])];
const flat = (): number => 2;
const build = (farOnly = false): MeshData => {
  const m: MeshData = { ...emptyMesh(), farOnly };
  for (const p of items) if ("points" in p) addGardenPatch(m, 6.6, p, flat); else addGardenPlant(m, 6.6, p, flat);
  return m;
};
const triangles = (m: MeshData): number => (m.indices.length + (m.near?.indices.length ?? 0)) / 3;

describe("Garland garden plants", () => {
  it("leave the walk, steps, terrace and door path free", () => {
    const paved: [number, number][][] = [walk,
      [[-203, 162.7], [-203, 166], [-195.6, 166], [-195.6, 162.7]], [[-151.7, 162.3], [-151.7, 165.5], [-150.1, 165.5], [-150.1, 162.3]],
      [[-153.2, 156.2], [-153.2, 159.6], [-152.1, 159.6], [-152.1, 156.2]], [[-147.8, 140], [-147.8, 157], [-145.7, 157], [-145.7, 140]], [[-164.4, 161], [-164.4, 163.2], [-161.7, 163.2], [-161.7, 161]]];
    const spots = [...plants.map((p) => [p.kind, p.u, p.w] as const), ...patches.flatMap((p) => patchSpots(p).map(([u, w]) => [p.kind, u, w] as const))];
    expect(spots.length).toBeGreaterThan(5000);
    for (const area of paved) expect(spots.filter(([, u, w]) => insideBed(area, u, w)).slice(0, 5)).toEqual([]);
  });
  it("stay off rocks, benches, lamps and signs", () => {
    const stems = [...plants.map((p) => [p.kind, p.u, p.w] as const), ...patches.filter((p) => !isLitter(p)).flatMap((p) => patchSpots(p).map(([u, w]) => [p.kind, u, w] as const))];
    for (const [u, w, r] of GARDEN_KEEP_CLEAR) expect(stems.filter(([, pu, pw]) => Math.hypot(pu - u, pw - w) < r), `at ${u}, ${w}`).toEqual([]);
  });
  it("build the same mesh every time, inside the triangle budget", () => {
    const a = build(), b = build();
    expect(a.near!.positions).toEqual(b.near!.positions);
    expect(a.near!.colors).toEqual(b.near!.colors);
    expect(triangles(a)).toBeLessThan(95000); // rounded leaves cost more corners; the bushes are shared instances and cost none here
    expect(a.indices.length / 3).toBeLessThan(1000); // only trunks are solid
    expect([...a.positions, ...a.near!.positions].every(Number.isFinite)).toBe(true);
    expect(a.near!.colors.every((c) => c >= 0 && c <= 1)).toBe(true);
  });
  it("have a light version of the same bulk with far fewer triangles", () => {
    const { near, far } = levelsOf(build());
    const top = (m: MeshData): number => m.positions.reduce((y, v, i) => (i % 3 === 1 ? Math.max(y, v) : y), 0);
    expect(far.indices.length).toBeLessThan(near.indices.length * 0.45);
    expect(Math.abs(top(far) - top(near))).toBeLessThan(0.4);
    expect(far.positions.every(Number.isFinite)).toBe(true);
  });
  it("on phones drop only the close-up version", () => {
    const full = build(), phone = build(true);
    expect(phone.near).toBeUndefined();
    expect(phone.far).toEqual(full.far);
    expect(phone.positions).toEqual(full.positions); // the trunks walkers bump into
    expect(phone.indices).toEqual(full.indices);
  });
  it("keep each plant within its size and its trunk by the ground", () => {
    for (const p of plants) {
      const m = emptyMesh();
      addGardenPlant(m, 6.6, { ...p, u: 0, w: 0, y: 0 }, flat);
      if (gardenBush(6.6, p, flat)) { expect(triangles(m), p.kind).toBe(0); continue; } // drawn as an instance instead
      expect(triangles(m), p.kind).toBeGreaterThan(0);
      const ys = m.near!.positions.filter((_, i) => i % 3 === 1);
      expect(Math.max(...ys) - 2, p.kind).toBeLessThan(p.h * 1.25 + 0.35);
      expect(Math.min(...ys, ...m.positions.filter((_, i) => i % 3 === 1)), p.kind).toBeGreaterThan(1.8);
      expect(triangles(m), p.kind).toBeLessThan(3500);
    }
  });
  it("draw every leafy bush with the campus shrub, on the soil and near its planned size", () => {
    const bushes = gardenBushes(GARLAND, 0, flat), planned = plants.filter((p) => p.kind in CONFIG.gardenPlants.bushes);
    expect(planned.length).toBeGreaterThan(80);
    expect(bushes.length).toBe(planned.length);
    expect(bushes).toEqual(gardenBushes(GARLAND, 0, flat));
    bushes.forEach((b, i) => {
      const p = planned[i]!;
      expect(b.y).toBeGreaterThanOrEqual(2); // never sunk under the terrain
      expect(b.size[0] / (p.r * 2)).toBeCloseTo(1, 0);
      expect(b.size[1] / p.h).toBeCloseTo(1, 0);
      expect(b.color.every((c) => c > 0 && c <= 1)).toBe(true);
      expect(Boolean(b.flower)).toBe(p.kind === "aster");
    });
  });
  it("have leaves that are rounded, not pointed", () => {
    const R = CONFIG.gardenPlants.leafShape;
    const sharpest = (ring: readonly (readonly number[])[]): number => Math.min(...ring.map((p, i) => {
      const a = ring[(i + ring.length - 1) % ring.length]!, b = ring[(i + 1) % ring.length]!;
      const one = [(a[0]! - p[0]!) * 1.7, a[1]! - p[1]!], two = [(b[0]! - p[0]!) * 1.7, b[1]! - p[1]!]; // leaves are about 1.7 times as long as wide
      return Math.acos((one[0]! * two[0]! + one[1]! * two[1]!) / Math.hypot(...one) / Math.hypot(...two)) * 180 / Math.PI;
    }));
    const whole = [...R.half, ...R.half.slice(1, -1).reverse().map(([t, w]) => [t, -w])];
    for (const outline of [whole, R.small, R.far]) expect(sharpest(outline)).toBeGreaterThan(90);
  });
});
