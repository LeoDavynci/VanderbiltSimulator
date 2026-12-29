import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { benchPoints, groundUse } from "../../src/props/placement";
import { CONFIG } from "../../src/core/config";
import { plantedBenches, plantedTrees } from "../../src/props/treeClearings";
import { drawnBenches, drawnTrees, type TreesJson } from "../../src/world/trees";
import { crownFits, crownWalls, fitTreeAtWalls } from "../../tools/build/treeCrowns";
import { settle, settleProps, worldSite } from "../../tools/build/settle";

type P = { x: number; z: number; yaw?: number; crownRadius?: number };
const site = worldSite(), data = JSON.parse(readFileSync("public/world/trees.json", "utf8")) as TreesJson;
const trees = drawnTrees(data, site.buildings, site.paths), benches = drawnBenches(data.benches, site.paths);
const key = ({ x, z }: P): string => `${x},${z}`, hand = new Set([...(data.planted ?? plantedTrees()), ...plantedBenches()].map(key));
const trunkR = (r: number): number => Math.max(CONFIG.trees.settle.edge, Math.min(CONFIG.colliders.trunkMax, Math.max(CONFIG.colliders.trunkMin, r * CONFIG.trees.sizeMul * CONFIG.colliders.trunkFrac)));
/** Non-hand-planted trees and benches must stay strictly on grass (not roads, walks, plazas, paving, buildings, walls or water). */
const bad = (list: readonly P[], bench = false): string[] => list.flatMap((t) => {
  if (hand.has(key(t))) return [];
  const points = bench ? benchPoints({ x: t.x, z: t.z, yaw: t.yaw ?? 0 }) : [[t.x, t.z] as const];
  const r = bench ? 0.35 : trunkR(t.crownRadius ?? 0);
  const hit = points.map(([x, z]) => site.use(x, z) ?? site.use(x, z, r)).find((u) => u !== null);
  return hit ? [`${hit} at ${t.x.toFixed(1)}, ${t.z.toFixed(1)}`] : [];
});

describe("trees and benches on the whole map", () => {
  it("has them all", () => {
    expect(trees.length).toBeGreaterThan(11_500);
    expect(benches.length).toBeGreaterThan(60);
  });
  it("keeps every trunk out of buildings, water, roads and walks", () => expect(bad(trees)).toEqual([]));
  it("keeps standard and Hyper crowns clear of all campus buildings", () => {
    expect(site.walls.length).toBeGreaterThanOrEqual(site.buildings.length);
    expect(data.planted).toHaveLength(plantedTrees().length);
    for (const list of [trees, drawnTrees(data, site.buildings, site.paths, true)]) {
      expect(list.filter(t => !crownFits(t, site.walls))).toEqual([]);
    }
  });
  it("checks fallback footprints and elevated wings while leaving fitted courtyards open", () => {
    const walls = crownWalls([
      { id: "plain", footprint: [[0, 0], [12, 0], [12, 12], [0, 12]] },
      { id: "court", footprint: [[20, 0], [70, 0], [70, 30], [20, 30]] },
    ], [{ id: "court", massing: { grid: 90, volumes: [
      { u: [20, 30], w: [-30, 0], eave: 15, roof: "flat" },
      { u: [60, 70], w: [-30, 0], y0: 6, eave: 15, roof: "flat" },
    ] } }]);
    const fits = (x: number, z: number) => crownFits({ x, z, height: 12, crownRadius: 2 }, walls);
    expect(fits(13, 6)).toBe(false);
    expect(fits(45, 15)).toBe(true);
    expect(fits(59, 15)).toBe(false);
  });
  it("moves a tree trapped against a wall to the open side and keeps the result stable", () => {
    const walls = [[[0, 0], [10, 0], [10, 10], [0, 10]]] as const;
    const tree = { x: 10.1, z: 5, height: 5, crownRadius: 1.5, genus: "Acer" };
    const fitted = fitTreeAtWalls(tree, walls, p => p.x > 10 && p.z >= 5)!;
    expect(fitted.x).toBeGreaterThan(tree.x);
    expect(fitted.z).toBeGreaterThanOrEqual(5);
    expect(fitted.genus).toBe(tree.genus);
    expect(crownFits(fitted, walls)).toBe(true);
    expect(fitTreeAtWalls(fitted, walls, () => true)).toBe(fitted);
  });
  it("keeps every bench out of buildings, water, roads and walks", () => expect(bad(benches, true)).toEqual([]));
  it("has nothing left for the tree build to move (else run npx tsx tools/build/settle.ts)", () => {
    const { moved, dropped, planted } = settle(data, site);
    expect(planted).toEqual(data.planted);
    expect([moved, dropped]).toEqual([0, 0]);
  });
});

describe("groundUse", () => {
  const box = (x0: number, z0: number, x1: number, z1: number): [number, number][] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
  const use = groundUse({
    buildings: [{ id: "plain", footprint: box(0, 0, 10, 10) }, { id: "court", footprint: box(20, 0, 40, 20) }],
    // grid 90 puts u along +x and w along -z
    fits: [{ id: "court", massing: { grid: 90, volumes: [{ u: [20, 40], w: [-5, 0], eave: 9, roof: "flat" }, { u: [20, 40], w: [-20, -15], y0: 9, eave: 12, roof: "flat" }],
      pavements: [{ tone: "patio", points: [[20, -14], [40, -14], [40, -6], [20, -6]] }, { tone: "mulch", points: [[28, -11], [32, -11], [32, -9], [28, -9]] }] } }],
    ways: [{ kind: "water", width: 0, area: true, points: box(50, 0, 70, 20), holes: [box(58, 8, 62, 12)] }, { kind: "sidewalk", width: 2, points: [[0, 30], [40, 30]] }],
  });
  it("knows walls, courtyards, high overhangs and planted beds", () => {
    expect(use(5, 5)).toBe("building");
    expect(use(30, 2)).toBe("building");
    expect(use(30, 18)).toBeNull(); // only a volume nine meters up
    expect(use(22, 10)).toBe("paving");
    expect(use(30, 10)).toBeNull(); // the mulch bed in the patio
  });
  it("knows water from its islands, and counts a trunk's width against a walk", () => {
    expect(use(52, 10)).toBe("water");
    expect(use(60, 10)).toBeNull();
    expect(use(20, 30.5)).toBe("path");
    expect(use(20, 31.2)).toBeNull();
    expect(use(20, 31.2, 0.5)).toBe("path");
  });
  it("counts radius against plazas, paving, and road areas", () => {
    expect(use(19.7, 10)).toBeNull();
    expect(use(19.7, 10, 0.4)).toBe("paving");
    const lotUse = groundUse({ buildings: [], fits: [], ways: [{ kind: "road", width: 0, area: true, points: box(0, 0, 10, 10) }] });
    expect(lotUse(-0.3, 5)).toBeNull();
    expect(lotUse(-0.3, 5, 0.4)).toBe("road");
  });
  it("drops bike racks that cannot fit on grass and cuts fences out of roads", () => {
    const roadUse = groundUse({ buildings: [], fits: [], ways: [{ kind: "road", width: 100, points: [[-100, 0], [100, 0]] }] });
    const out = settleProps({
      props: [{ kind: "rack", x: 0, z: 0, yaw: 0.7, n: 6 }],
      fences: [{ kind: "chain", points: [[0, -60], [0, 60]] }],
    }, { use: roadUse });
    expect(out.props).toEqual([]);
    expect(out.dropped).toBe(1);
    expect(out.fences.length).toBe(2);
    expect(out.fences.every((f) => f.points.every(([x, z]) => roadUse(x, z) !== "road"))).toBe(true);
  });
});
