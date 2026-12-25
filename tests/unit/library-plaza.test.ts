import { describe, expect, it } from "vitest";
import { gridPoint, toGrid } from "../../shared/grid";
import { bronzeTrees, LIBRARY_WALK, PLAZA_RING, plazaKit, plazaWalls } from "../../shared/libraryPlaza";
import { bronzeLimbs } from "../../src/world/bronzeTree";
import { signedArea } from "../../src/world/buildingGeometry";
import { pointInRing } from "../../src/world/buildingParts";
import { CONFIG } from "../../src/core/config";
import { fieldBlocks } from "../../src/world/gardenPaving";
import { fittedTerracePaths } from "../../src/world/paths";
import { indexSurfaces } from "../../src/world/surfaceLayout";

describe("Central Library round plaza", () => {
  it("stands every piece of furniture on the brick, clear of the wall", () => {
    const wall = plazaWalls[0]!.points;
    for (const item of plazaKit) {
      if (!("u" in item)) continue;
      expect(pointInRing(item.u, item.w, PLAZA_RING)).toBe(true);
      expect(Math.min(...wall.map(([u, w]) => Math.hypot(u - item.u, w - item.w)))).toBeGreaterThan(0.45);
    }
  });
  it("lays palette bricks over the whole field", () => {
    const s = CONFIG.massing.garden.bonds.plazaBrick, blocks = fieldBlocks(PLAZA_RING, "plazaBrick", s);
    const laid = blocks.reduce((a, b) => a + Math.abs(signedArea(b.outline)), 0);
    expect(laid / Math.abs(signedArea(PLAZA_RING))).toBeGreaterThan(0.85);
    expect(blocks.length).toBeLessThan(12000);
    expect(new Set(blocks.map((b) => Math.floor(b.pick! * s.palette.length))).size).toBe(s.palette.length);
  });
  it("replaces the mapped stroke along the west front with the pebble walk", () => {
    const line: [number, number][] = [[-291, 213.5], [-262, 214], [-245, 214], [-213.7, 214.5], [-213, 178]].map(([u, w]) => gridPoint(5.4, u!, w!));
    const [walk, rest] = fittedTerracePaths({ id: "way/259811254", kind: "sidewalk", width: 2, points: line });
    expect(walk).toMatchObject({ area: true, aggregate: true });
    expect(toGrid(5.4, ...rest!.points[0]!)[0]).toBeCloseTo(-213.7);
    expect([...indexSurfaces([walk!], []).values()].flat().every((a) => a.kind === "aggregate")).toBe(true);
    expect(LIBRARY_WALK.length).toBeGreaterThan(10);
  });
});

describe("bronze tree", () => {
  it("grows the same bare crown every time, inside its height and spread", () => {
    const t = bronzeTrees[0]!, limbs = bronzeLimbs(t);
    expect(bronzeLimbs(t)).toEqual(limbs);
    const crown = limbs.filter((l) => !l.trunk).flatMap((l) => l.points);
    expect(crown.every((p) => p[1] <= t.height + 1e-6 && Math.hypot(p[0], p[2]) <= t.spread / 2 + 1e-6)).toBe(true);
    expect(Math.max(...crown.map((p) => p[1]))).toBeGreaterThan(t.height * 0.85);
  });
});
