import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { MR_C_LINES, pickMrCLine } from "../../src/npc/mrCMath";
import type { Bone } from "../../src/player/bodyShapes";
import { mrCParts } from "../../src/player/mrCShape";

describe("mrCMath", () => {
  it("uses the configured 10% spawn chance and taller tag/bark lifts for the hat", () => {
    expect(CONFIG.mrC.spawnChance).toBe(0.1);
    expect("showRange" in CONFIG.mrC).toBe(false);
    expect(CONFIG.mrC.tagLift).toBeGreaterThan(CONFIG.chancellor.tagLift);
    expect(CONFIG.mrC.barkLift).toBeGreaterThan(CONFIG.chancellor.barkLift);
  });

  it("picks greeting lines without repeating the last one", () => {
    expect(MR_C_LINES.length).toBeGreaterThan(2);
    for (let avoid = 0; avoid < MR_C_LINES.length; avoid++) {
      const next = pickMrCLine(() => 0, avoid);
      expect(next).not.toBe(avoid);
      expect(MR_C_LINES[next]).toBeTruthy();
    }
  });
});

describe("mrCShape", () => {
  it("builds finite indexed geometry for every avatar bone", () => {
    const parts = mrCParts();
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

  it("includes the iconic hat, fierce brows, teeth, white cords, brass buttons, gold belt, cuffs, gloves, and boots", () => {
    const keys = new Set(mrCParts().map((p) => `${p.bone}.${p.key}`));
    for (const k of [
      "head.hat", "head.hatGold", "head.brows", "head.sclera", "head.pupil", "head.teeth", "head.nose", "head.hair",
      "torso.coat", "torso.goldTrim", "torso.cords", "torso.buttons", "torso.belt", "torso.buckle",
      "forearm.cuffStripes", "forearm.glove", "shin.boot", "foot.boot",
    ]) {
      expect(keys.has(k)).toBe(true);
    }
  });
});
