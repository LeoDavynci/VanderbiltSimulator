import { describe, expect, it } from "vitest";
import type { Sculpture } from "../../shared/buildingSpecs";
import { CONFIG } from "../../src/core/config";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { addSculpture, addTube, collarRadius, sculptureBars } from "../../src/world/buildingSculpture";

const slope = (x: number, z: number): number => 0.05 * x - 0.03 * z;
const sculpture: Sculpture = {
  at: [0, 0], joint: 1.7, radius: 0.37, tone: "zerfossRust",
  bars: [{ az: 340, pitch: -40 }, { az: 220, pitch: -40 }, { az: 100, pitch: -40 }, { az: 135, pitch: 60, length: 2.9 }],
  collar: { radius: 0.6, endRadius: 0.44, length: 1.05, tone: "zerfossStone" },
};

describe("lawn sculpture", () => {
  it("rests each leg on sloped ground and keeps the raised arm's length", () => {
    const { joint, bars } = sculptureBars(6.4, sculpture, slope);
    for (const leg of bars.slice(0, 3)) {
      const rim = leg.end[1] - sculpture.radius * Math.hypot(leg.dir[0], leg.dir[2]);
      expect(rim).toBeCloseTo(slope(leg.end[0], leg.end[2]) - CONFIG.massing.sculpture.sink, 2);
    }
    const arm = bars[3]!;
    expect(Math.hypot(...arm.end.map((v, i) => v - joint[i]!))).toBeCloseTo(2.9);
    expect(arm.end[1]).toBeGreaterThan(joint[1] + 2);
  });

  it("sleeves the collar up each arm and narrows it toward the sleeve end", () => {
    const { collar } = sculpture;
    expect(collarRadius([1, 0, 0], [[1, 0, 0]], collar)).toBeCloseTo(collar.length);
    const rim = Math.hypot(collar.length, collar.endRadius);
    expect(collarRadius([collar.length / rim, collar.endRadius / rim, 0], [[1, 0, 0]], collar)).toBeCloseTo(rim);
    expect(collarRadius([-1, 0, 0], [[1, 0, 0]], collar)).toBeCloseTo(collar.radius);
  });

  it("builds one finite mesh whose top is the raised arm", () => {
    const mesh = emptyMesh();
    addSculpture(mesh, 6.4, sculpture, () => 0);
    expect(mesh.positions.every(Number.isFinite)).toBe(true);
    expect(mesh.colors.length / 4).toBe(mesh.positions.length / 3);
    const heights = mesh.positions.filter((_, i) => i % 3 === 1);
    expect(Math.max(...heights)).toBeGreaterThan(4);
    expect(Math.min(...heights)).toBeGreaterThanOrEqual(-CONFIG.massing.sculpture.sink - 1e-9);
  });
});

describe("massing tubes", () => {
  it("tapers to the end radius and caps the end with a smaller dark mouth", () => {
    const { mouth, lip } = CONFIG.massing.tube;
    const mesh = emptyMesh();
    addTube(mesh, 0, { from: [0, 0, 1], to: [0, 0, 4], radius: 2, endRadius: 1, tone: "recIron", mouth: "blairDark" }, 10);
    const radiusAt = (y: number): number => {
      let widest = 0;
      for (let i = 0; i < mesh.positions.length; i += 3)
        if (Math.abs(mesh.positions[i + 1]! - y) < 1e-6) widest = Math.max(widest, Math.hypot(mesh.positions[i]!, mesh.positions[i + 2]!));
      return widest;
    };
    expect(radiusAt(11)).toBeCloseTo(2);
    expect(radiusAt(14)).toBeCloseTo(1);
    expect(radiusAt(14 + lip)).toBeCloseTo(mouth);
  });
});
