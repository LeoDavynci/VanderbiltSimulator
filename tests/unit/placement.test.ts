import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { groundUse } from "../../src/props/placement";
import { plantedBenches, plantedTrees } from "../../src/props/treeClearings";
import { drawnBenches, drawnTrees, type TreesJson } from "../../src/world/trees";
import { settle, worldSite } from "../../tools/build/settle";

type P = { x: number; z: number };
const site = worldSite(), data = JSON.parse(readFileSync("public/world/trees.json", "utf8")) as TreesJson;
const trees = drawnTrees(data.trees, site.buildings, site.paths), benches = drawnBenches(data.benches, site.paths);
const key = ({ x, z }: P): string => `${x},${z}`, hand = new Set([...plantedTrees(), ...plantedBenches()].map(key));
/** Paving is fine for a bench or a tree in a well; a planter's walls are fine for what was planted by hand from a photo. */
const bad = (list: readonly (P & { genus?: string })[], bench = false): string[] => list.flatMap((t) => {
  const use = site.use(t.x, t.z), byHand = hand.has(key(t));
  if (use === null || (use === "paving" && (bench || byHand || t.genus)) || (use === "wall" && byHand)) return [];
  return [`${use} at ${t.x.toFixed(1)}, ${t.z.toFixed(1)}`];
});

describe("trees and benches on the whole map", () => {
  it("has them all", () => {
    expect(trees.length).toBeGreaterThan(11_500);
    expect(benches.length).toBeGreaterThan(60);
  });
  it("keeps every trunk out of buildings, water, roads and walks", () => expect(bad(trees)).toEqual([]));
  it("keeps every bench out of buildings, water, roads and walks", () => expect(bad(benches, true)).toEqual([]));
  it("has nothing left for the tree build to move (else run npx tsx tools/build/settle.ts)", () => {
    const { moved, dropped } = settle(data, site);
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
});
