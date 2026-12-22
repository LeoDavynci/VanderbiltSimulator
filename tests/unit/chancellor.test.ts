import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { CHANCELLOR_LINES, pickChancellorLine, pickChancellorSpawnNode, rollChancellorSpawn } from "../../src/npc/chancellorMath";
import type { Bone } from "../../src/player/bodyShapes";
import { CHANCELLOR_HAIRLINE, chancellorParts } from "../../src/player/chancellorShape";
import { buildGraph, type Graph } from "../../src/props/sidewalkGraph";

const graph: Graph = buildGraph([{ points: [[0, 0], [15, 0], [45, 0], [70, 0], [160, 0]] }], 0);

describe("chancellorMath", () => {
  it("rolls spawn against the configured 10% chance", () => {
    expect(CONFIG.chancellor.spawnChance).toBe(0.1);
    expect("showRange" in CONFIG.chancellor).toBe(false);
    expect(rollChancellorSpawn(0.1, () => 0)).toBe(true);
    expect(rollChancellorSpawn(0.1, () => 0.099)).toBe(true);
    expect(rollChancellorSpawn(0.1, () => 0.1)).toBe(false);
    expect(rollChancellorSpawn(0.1, () => 0.95)).toBe(false);
  });

  it("picks a nearby sidewalk node inside [minM, maxM]", () => {
    const picked = pickChancellorSpawnNode(graph, 0, 0, 25, 90, () => 0.5);
    expect([2, 3]).toContain(picked);
  });

  it("falls back when no node is in the ring and returns null for an empty graph", () => {
    const empty: Graph = buildGraph([], 0);
    expect(pickChancellorSpawnNode(empty, 0, 0, 25, 90, () => 0)).toBeNull();
    expect(pickChancellorSpawnNode(null, 0, 0, 25, 90, () => 0)).toBeNull();
    expect(pickChancellorSpawnNode(graph, 0, 0, 200, 250, () => 0)).toBe(0);
  });

  it("picks comedic greeting lines without repeating the last one", () => {
    expect(CHANCELLOR_LINES.length).toBeGreaterThan(2);
    for (let avoid = 0; avoid < CHANCELLOR_LINES.length; avoid++) {
      const next = pickChancellorLine(() => 0, avoid);
      expect(next).not.toBe(avoid);
      expect(CHANCELLOR_LINES[next]).toBeTruthy();
    }
  });
});

describe("chancellorShape", () => {
  it("builds finite indexed geometry for every avatar bone", () => {
    const parts = chancellorParts();
    const bones = new Set<Bone>(parts.map((p) => p.bone));
    expect(bones).toEqual(new Set<Bone>(["head", "torso", "upperArm", "forearm", "thigh", "shin", "foot"]));
    for (const p of parts) {
      expect(p.geo.positions.length).toBeGreaterThan(0);
      expect(p.geo.positions.length % 3).toBe(0);
      expect(p.geo.indices.length).toBeGreaterThan(0);
      expect(p.geo.indices.length % 3).toBe(0);
      const verts = p.geo.positions.length / 3;
      for (const v of p.geo.positions) expect(Number.isFinite(v)).toBe(true);
      for (const idx of p.geo.indices) {
        expect(idx).toBeGreaterThanOrEqual(0);
        expect(idx).toBeLessThan(verts);
      }
      for (const c of p.color) {
        expect(c).toBeGreaterThanOrEqual(0);
        expect(c).toBeLessThanOrEqual(1);
      }
    }
  });

  it("keeps the suit, shirt, tie, eyes, and high swept-back hairline distinct", () => {
    const parts = chancellorParts();
    const keys = new Set(parts.map((p) => `${p.bone}.${p.key}`));
    for (const k of ["head.hairBase", "head.hairWaves", "head.hairWings", "head.iris", "head.brows", "head.nose", "head.lips", "torso.jacket", "torso.shirtFront", "torso.lapels", "torso.tie", "torso.belt"]) {
      expect(keys.has(k)).toBe(true);
    }
    // High broad mature hairline sits well above brows (0.221) in front and drops behind ears to the nape
    expect(CHANCELLOR_HAIRLINE(0)).toBeGreaterThan(0.27);
    expect(CHANCELLOR_HAIRLINE(36)).toBeGreaterThan(0.265);
    expect(CHANCELLOR_HAIRLINE(140)).toBeLessThan(0.16);
    expect(CHANCELLOR_HAIRLINE(180)).toBeLessThan(0.13);
  });
});
