import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { CAMPUS_FITS_CORE } from "../../shared/campusFitsCore";
import { gridPoint, toGrid } from "../../shared/grid";
import { inTreeClearing, plantedTrees } from "../../src/props/treeClearings";
import { pointInRing } from "../../src/world/buildingParts";

const GRID = 58.8;
const near = (a: readonly [number, number], b: readonly [number, number]): boolean => Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.6;
const inYard = ([u, w]: readonly [number, number]): boolean => u > -150 && u < -90 && w > 60 && w < 190;
const planted = plantedTrees().map((t) => ({ ...t, at: toGrid(GRID, t.x, t.z) })).filter((t) => inYard(t.at));
const surveyed = (JSON.parse(readFileSync("public/world/trees.json", "utf8")) as { trees: { x: number; z: number }[] }).trees
  .filter((t) => !inTreeClearing(t.x, t.z)).map((t) => toGrid(GRID, t.x, t.z)).filter(inYard);

it("plants the Rand yard trees the photos show, with their species", () => {
  for (const [genus, at] of [
    ["Magnolia", [-128.1, 95]], ["Magnolia", [-117.2, 89]], ["Acer", [-113.3, 100.4]],
    ["Ilex", [-100, 110.5]], ["Magnolia", [-100.3, 173.25]], ["Lagerstroemia", [-101.2, 178.1]],
  ] as const) expect(planted.some((t) => t.genus === genus && near(t.at, at)), `${genus} at ${at.join()}`).toBe(true);
});

it("drops the false lidar peaks and keeps the surveyed elm and magnolias", () => {
  for (const at of [[-103.2, 73.8], [-94.5, 89.7], [-94.3, 103.1], [-94.7, 152.8], [-89.5, 154.7], [-117.6, 83.1]] as const) {
    const [x, z] = gridPoint(GRID, at[0], at[1]);
    expect(inTreeClearing(x, z), at.join()).toBe(true);
  }
  for (const at of [[-101.7, 83.7], [-121.5, 90.3], [-130.6, 90.6]] as const) expect(surveyed.some((t) => near(t, at)), at.join()).toBe(true);
});

it("keeps trunks off the ramps, the stairs and the east walkway", () => {
  const ramps = CAMPUS_FITS_CORE["way/1465205768"]?.ramps ?? [];
  expect(ramps.length).toBeGreaterThan(0);
  for (const [u, w] of [...surveyed, ...planted.map((t) => t.at)]) {
    const label = `${u.toFixed(1)}, ${w.toFixed(1)}`;
    for (const r of ramps) expect(u > r.u[0] && u < r.u[1] && w > r.w[0] && w < r.w[1], label).toBe(false);
    expect(u > -111.2 && u < -108.1 && w > 93.2 && w < 98.4, label).toBe(false); // north flight
    expect(u > -98.8 && u < -96.5 && w > 112 && w < 189, label).toBe(false); // walkway
  }
});

it("keeps trunks off the Sarratt court, its steps and the post office ramp", () => {
  const all = [...plantedTrees(), ...(JSON.parse(readFileSync("public/world/trees.json", "utf8")) as { trees: { x: number; z: number }[] }).trees
    .filter((t) => !inTreeClearing(t.x, t.z))].map((t) => toGrid(GRID, t.x, t.z));
  for (const id of ["way/1465205624", "way/1465205768"]) {
    for (const deck of CAMPUS_FITS_CORE[id]?.pavements ?? []) {
      if (!deck.foundation || deck.y === 1.95 /* tree planter */ || ("finish" in deck && deck.finish === "boards")) continue;
      const hits = all.filter(([u, w]) => (!id.endsWith("768") || w > 186) && pointInRing(u, w, deck.points)); // the yard beds are checked above
      expect(hits, id).toEqual([]);
    }
  }
});
