import { NullEngine, Scene } from "@babylonjs/core";
import { expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { circuitLap, courseAt } from "../../src/modes/grandPrixDrive";
import { grandPrixSurface } from "../../src/modes/grandPrixSurface";
import { grandPrixTrack } from "../../src/world/grandPrixTrack";

const G = CONFIG.grandPrix;

it("tapers the temporary pavement into existing streets, including across the grid", () => {
  const { length, spacing, samples } = circuitLap;
  const surface = grandPrixSurface(() => 10, (_, z) => z < courseAt(0).z);
  const heights = samples.map(({ x, z }, i) => surface.height(x, z, i * spacing));
  expect(Math.min(...heights)).toBeCloseTo(10 + CONFIG.paths.heights.road);
  expect(Math.max(...heights)).toBeCloseTo(10 + G.stadiumApron.lift);
  const entrance = courseAt(626);
  expect(surface.height(entrance.x, entrance.z, 626)).toBeGreaterThan(10.17);
  const grades = heights.map((h, i) => Math.abs(h - heights[(i + 1) % heights.length]!) / spacing);
  expect(Math.max(...grades)).toBeLessThanOrEqual(G.matGrade + 1e-8);
  const { x, z } = courseAt(0);
  expect(surface.height(x, z, length)).toBeCloseTo(surface.height(x, z, 0));
});

it("draws only nearby sections, reuses them on retry and removes them after the race", () => {
  const engine = new NullEngine(), scene = new Scene(engine);
  try {
    const track = grandPrixTrack(scene, () => 0, () => false);
    const sections = Math.ceil(circuitLap.length / G.sectionM);
    for (let i = 0; i <= sections; i++) {
      track.show(circuitLap.length * i / sections + 1);
      const visible = scene.meshes.filter(mesh => mesh.isEnabled());
      expect(visible).toHaveLength(G.ahead + G.behind + 1);
      expect(visible.reduce((n, mesh) => n + mesh.getTotalIndices() / 3, 0)).toBeLessThan(12000);
    }
    const firstLap = scene.meshes.slice();
    expect(firstLap).toHaveLength(sections);
    track.show(0);
    expect(scene.meshes.every((mesh, i) => firstLap[i] === mesh)).toBe(true);
    track.dispose();
    expect(scene.meshes).toHaveLength(0);
  } finally {
    engine.dispose();
  }
});
