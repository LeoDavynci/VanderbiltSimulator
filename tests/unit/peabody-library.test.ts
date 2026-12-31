// The Peabody Library hall: the shared plan checks do not see what the rotunda module adds on top of the plan.
import { describe, expect, it } from "vitest";
import { PEABODY_LIBRARY_INTERIOR as PLAN } from "../../shared/interiors/peabodyLibrary";
import { CONFIG } from "../../src/core/config";
import type { MeshData } from "../../src/world/buildingGeometry";
import { addPeabodyRotunda } from "../../src/world/peabodyLibraryRotunda";
import { buildPlanInterior, type PlanInteriorBuild } from "../../src/world/planInterior";

const parts = (b: PlanInteriorBuild): MeshData[] => [b, ...b.storeys!].flatMap((s) => [s.solid, s.detail, s.glow, s.glass]);
const triangles = (meshes: readonly (MeshData | undefined)[]): number => meshes.reduce((sum, m) => sum + (m?.indices.length ?? 0) / 3, 0);

describe("Peabody Library rotunda", () => {
  const plain = parts(buildPlanInterior(PLAN)), built = addPeabodyRotunda(buildPlanInterior(PLAN)), decorated = parts(built);
  const added = decorated.map((m, i) => ({ positions: m.positions.slice(plain[i]!.positions.length), indices: m.indices.slice(plain[i]!.indices.length) }));

  it("adds whole, finite geometry to the plan", () => {
    for (const m of decorated) {
      expect([...m.positions, ...m.normals, ...m.colors].every(Number.isFinite)).toBe(true);
      expect(m.normals.length).toBe(m.positions.length);
      expect(m.colors.length / 4).toBe(m.positions.length / 3);
      expect(m.indices.every((i) => i >= 0 && i < m.positions.length / 3)).toBe(true);
    }
  });

  it("stays above head height and out of the meshes people bump into", () => {
    const heights = added.flatMap((m) => m.positions.filter((_, i) => i % 3 === 1));
    expect(heights.length).toBeGreaterThan(0);
    expect(heights.reduce((low, y) => Math.min(low, y), Infinity)).toBeGreaterThanOrEqual(2.3);
    for (const [i, m] of added.entries()) if (i % 4 === 0 || i % 4 === 3) expect(m.positions).toHaveLength(0);
  });

  it("keeps the decorated interior within the detail limits", () => {
    const limits = CONFIG.planInterior.limits, own = added.reduce((sum, m) => sum + m.indices.length / 3, 0);
    const drawn = [...decorated, built.tintedWindows, built.exteriorWindows, built.backdrop, built.decals?.mesh, built.signs?.mesh].filter((m) => m?.indices.length);
    const lamps = [built, ...built.storeys!].reduce((sum, s) => sum + s.lights.length, 0);
    const load = `rotunda ${own}, all ${triangles(drawn)} triangles, ${drawn.length} meshes, ${lamps} lamps`;
    if (process.env.INTERIOR) console.info(load);
    expect(own, load).toBeLessThanOrEqual(60_000);
    expect(triangles(drawn), load).toBeLessThanOrEqual(limits.triangles);
    expect(drawn.length, load).toBeLessThanOrEqual(limits.meshes);
    expect(lamps, load).toBeLessThanOrEqual(limits.lamps);
  });
});
