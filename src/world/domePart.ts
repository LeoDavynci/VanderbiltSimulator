import { gridPoint } from "../../shared/grid";
import type { InteriorPlan } from "../../shared/interiorPlan";
import { CONFIG } from "../core/config";
import { tri, vert, type MeshData, type V } from "./buildingGeometry";
import { addBeam, type GridPoint3 } from "./interiorParts";

const { segments, courses, ribs } = CONFIG.planInterior.dome;
type Dome = NonNullable<InteriorPlan["dome"]>;
type Course = readonly [scale: number, height: number];
const plaster = [0.96, 0.89, 0.75, 1] as const;
const cream = [1, 0.96, 0.84, 1] as const;

/** Revolve a section from the wall toward the crown. Each ring shares its first vertex across the seam. */
export function drawDome(detail: MeshData, glow: MeshData, grid: number, dome: Dome): void {
  const { centre: [u, w], radiusU, radiusW, spring, trough, crown } = dome;
  const point = ([r, h]: Course, angle: number): GridPoint3 =>
    [u + radiusU * r * Math.cos(angle), w + radiusW * r * Math.sin(angle), h];

  function surface(mesh: MeshData, profile: Course[], color: readonly number[]) {
    for (const [j, ring] of profile.entries()) {
      const [r0, h0] = profile[j - 1] ?? ring, [r1, h1] = profile[j + 1] ?? ring;
      const start = mesh.positions.length / 3;
      const pole = ring[0] === 0;
      for (let i = 0; i < segments; i++) {
        const t = 2 * Math.PI * i / segments;
        const [a, b, y] = point(ring, t), [x, z] = gridPoint(grid, a, b);
        // The ellipse gradient scales the two horizontal components independently.
        const [nx, nz] = gridPoint(grid, (h0 - h1) * Math.cos(t) / radiusU, (h0 - h1) * Math.sin(t) / radiusW);
        const ny = r1 - r0, length = Math.hypot(nx, ny, nz);
        const n: V = pole ? [0, -1, 0] : [nx / length, ny / length, nz / length];
        if (!pole || !i) vert(mesh, [x, y, z], n, [0, 0], color);
      }
      if (!j) continue;
      for (let i = 0; i < segments; i++) {
        const a = start + i, b = start + (i + 1) % segments;
        const k = 3 * (pole ? start : a);
        const n: V = [mesh.normals[k]!, mesh.normals[k + 1]!, mesh.normals[k + 2]!];
        tri(mesh, a - segments, b - segments, pole ? start : a, n);
        if (!pole) tri(mesh, a, b - segments, b, n);
      }
    }
  }

  const shoulder = spring + 1.8;
  const vault = Array.from({ length: courses + 1 }, (_, i): Course => {
    const t = i / courses * Math.PI / 2;
    return [0.24 + 0.64 * Math.cos(t), shoulder + (trough - shoulder) * Math.sin(t)];
  });
  surface(detail, vault, plaster);
  surface(detail, [[1, spring - 0.35], [1, spring], [0.9, spring], [0.9, spring + 0.2], [0.93, spring + 0.29],
    [0.93, shoulder - 0.5], [0.89, shoulder - 0.44], [0.89, shoulder - 0.2], [0.87, shoulder - 0.16], [0.88, shoulder]], cream);
  surface(detail, [[0.24, trough], [0.235, trough - 0.15], [0.22, trough - 0.15], [0.22, trough]], cream);
  surface(glow, [[0.22, trough], [0.18, trough]], [1.5, 1.28, 0.86, 1]);
  surface(detail, Array.from({ length: courses + 1 }, (_, i): Course => {
    const r = 1 - i / courses;
    return [0.18 * r, crown - (crown - trough) * r * r];
  }), plaster);
  for (let i = 0; i < ribs; i++) {
    const t = i * 2 * Math.PI / ribs;
    for (let j = 1; j <= courses; j++) addBeam(detail, grid, point(vault[j - 1]!, t), point(vault[j]!, t), 0.1, 0.14, cream);
  }
}
