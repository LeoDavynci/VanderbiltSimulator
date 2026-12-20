import type { Material, Mesh } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { Vec3 } from "../props/instanceLod";

export type BuildingLod = "full" | "medium" | "shell" | "hidden";
export interface BuildingVisibility { update(eye: Vec3, fogEnd: number): void }

export function distanceToBuildingBounds(eye: Vec3, min: Vec3, max: Vec3): number {
  return Math.hypot(Math.max(0, min.x - eye.x, eye.x - max.x),
    Math.max(0, min.y - eye.y, eye.y - max.y), Math.max(0, min.z - eye.z, eye.z - max.z));
}

export function buildingLod(distance: number, fogEnd: number, previous: BuildingLod): BuildingLod {
  const { detailM, shellM, hysteresisM } = CONFIG.buildingLod;
  if (distance > fogEnd + (previous === "hidden" ? 0 : hysteresisM)) return "hidden";
  if (distance <= detailM + (previous === "full" ? hysteresisM : 0)) return "full";
  if (distance <= shellM + (previous === "medium" || previous === "full" ? hysteresisM : 0)) return "medium";
  return "shell";
}

export function buildingVisibility(main: Mesh[], detail: Mesh[], shell: Mesh | undefined, glass: Mesh | undefined,
  fullGlass: Material, midGlass: Material): BuildingVisibility {
  const min = { x: Infinity, y: Infinity, z: Infinity };
  const max = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const mesh of [...main, ...detail, ...(shell ? [shell] : [])]) {
    if (!mesh.getTotalVertices()) continue;
    const { minimumWorld, maximumWorld } = mesh.getBoundingInfo().boundingBox;
    for (const axis of ["x", "y", "z"] as const) {
      min[axis] = Math.min(min[axis], minimumWorld[axis]);
      max[axis] = Math.max(max[axis], maximumWorld[axis]);
    }
  }
  let previous: BuildingLod = "full";
  return {
    update(eye, fogEnd) {
      const next = buildingLod(distanceToBuildingBounds(eye, min, max), fogEnd, previous);
      if (next === previous) return;
      previous = next;
      const useShell = next === "shell" && !!shell;
      const detailed = next === "full";
      for (const mesh of main) mesh.isVisible = next !== "hidden" && !useShell;
      for (const mesh of detail) mesh.isVisible = detailed;
      if (shell) shell.isVisible = useShell;
      if (glass) glass.material = detailed ? fullGlass : midGlass;
    },
  };
}
