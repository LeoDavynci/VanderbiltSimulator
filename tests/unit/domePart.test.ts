import { expect, it } from "vitest";
import { gridPoint } from "../../shared/grid";
import { WYATT_INTERIOR } from "../../shared/interiors/wyatt";
import { CONFIG } from "../../src/core/config";
import { emptyMesh } from "../../src/world/buildingGeometry";
import { drawDome } from "../../src/world/domePart";

it("closes each elliptical vault ring and points its smooth normals into the hall", () => {
  const d = WYATT_INTERIOR.dome!, grid = WYATT_INTERIOR.grid;
  const mesh = emptyMesh(), glow = emptyMesh();
  drawDome(mesh, glow, grid, d);
  const [x, z] = gridPoint(grid, ...d.centre);
  const { segments, courses } = CONFIG.planInterior.dome;
  const edges = new Set<string>();
  for (let i = 0; i < courses * segments * 6; i += 3) {
    const face = mesh.indices.slice(i, i + 3);
    for (const v of face) for (const w of face) edges.add(v + ":" + w);
  }
  for (let i = 0; i < (courses + 1) * segments; i++) {
    expect(edges.has(i + ":" + (i % segments === segments - 1 ? i + 1 - segments : i + 1))).toBe(true);
    const k = i * 3;
    const [nx, ny, nz] = mesh.normals.slice(k, k + 3) as [number, number, number];
    expect(Math.hypot(nx, ny, nz)).toBeCloseTo(1);
    expect(nx * (x - mesh.positions[k]!) + nz * (z - mesh.positions[k + 2]!)).toBeGreaterThan(0);
    expect(ny).toBeLessThan(0);
  }
  expect(glow.indices.length).toBe(segments * 6);
  expect(mesh.positions).toContain(d.crown);
});
