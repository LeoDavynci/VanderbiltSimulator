import { describe, expect, it } from "vitest";
import { shownIndices, skylineGeometry, type SkylineInput } from "../../src/world/skyline";

const input: SkylineInput = {
  context: { bounds: { minX: 0, maxX: 0, minZ: 0, maxZ: 0 }, buildings: [], roads: [], parks: [], water: [], rails: [], labels: [] },
  skyline: { towers: [{ p: [1000, 1000, 1030, 1000, 1030, 1030, 1000, 1030, 1000, 1000], h: 150 }, { p: [10, 10, 20, 10, 20, 20], h: 99 }] },
  buildings: [{ footprint: [[40, 40], [60, 40], [60, 60], [40, 60]], height: 30 }],
  chunks: [{ cx: 0, cz: 0 }],
  heightAt: () => 5,
  campus: { minX: 0, maxX: 128, minZ: 0, maxZ: 128 },
};

describe("skylineGeometry", () => {
  const g = skylineGeometry(input);
  const at = (part: typeof g.solid, loaded = new Set<string>()) => [...shownIndices(part, loaded)].map((i) => ({
    x: part.positions[3 * i]!, y: part.positions[3 * i + 1]!, z: part.positions[3 * i + 2]!, nx: part.normals[3 * i]!,
  }));

  it("stands a tower outside the campus with walls facing out, and leaves out a mapped one inside it", () => {
    const v = at(g.solid);
    expect(v.some((p) => p.x === 1000 && p.y > 140 && p.nx === -1)).toBe(true);
    expect(v.some((p) => p.x === 20 && p.z === 20 && p.y > 90)).toBe(false);
  });

  it("stands in for a campus chunk only while it is not loaded", () => {
    const loaded = new Set(["0,0"]);
    expect(at(g.solid).some((p) => p.x === 40 && p.z === 40 && p.y === 35)).toBe(true);
    expect(at(g.solid, loaded).some((p) => p.x === 40 && p.z === 40)).toBe(false);
    expect(at(g.grass).some((p) => p.x === 64 && p.z === 64 && p.y === 5)).toBe(true);
    expect(at(g.grass, loaded).some((p) => p.x > 0 && p.x < 128 && p.z > 0 && p.z < 128)).toBe(false);
  });

  it("treats a second terrain area as the game's own, and never doubles a modelled building", () => {
    const far = skylineGeometry({
      ...input,
      chunks: [{ cx: 0, cz: 0 }, { cx: 10, cz: 10 }],
      buildings: [{ footprint: [[1300, 1300], [1330, 1300], [1330, 1330], [1300, 1330]], height: 12 }],
      skyline: { towers: [{ p: [1305, 1305, 1325, 1305, 1325, 1325, 1305, 1325], h: 150 }] },
    });
    expect(at(far.solid).some((p) => p.x === 1300 && p.y === 17)).toBe(true);
    expect(at(far.solid).some((p) => p.x === 1305 && p.z === 1305 && p.y > 100)).toBe(false);
    expect(at(far.solid, new Set(["10,10"])).some((p) => p.x === 1300)).toBe(false);
  });

  it("leaves campus trees to the game", () => {
    expect(g.trees.some((t) => t.x >= 0 && t.x < 128 && t.z >= 0 && t.z < 128)).toBe(false);
  });
});
