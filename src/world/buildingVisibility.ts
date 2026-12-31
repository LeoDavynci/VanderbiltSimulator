import type { Material, Mesh } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { Vec3 } from "../props/instanceLod";

export type BuildingLod = "full" | "medium" | "shell" | "hidden";
/** One tile of a planted site: its close-up mesh and the light one that stands in for it. */
export interface SiteTile { near?: Mesh; far?: Mesh }
/** full: the player is close enough to see all of it. */
export interface BuildingVisibility { readonly full: boolean; update(eye: Vec3, fogEnd: number): boolean }

export function distanceToBuildingBounds(eye: Vec3, min: Vec3, max: Vec3): number {
  return Math.hypot(Math.max(0, min.x - eye.x, eye.x - max.x),
    Math.max(0, min.y - eye.y, eye.y - max.y), Math.max(0, min.z - eye.z, eye.z - max.z));
}

export function buildingLod(distance: number, fogEnd: number, previous: BuildingLod, lodMul = 1): BuildingLod {
  const { hysteresisM } = CONFIG.buildingLod, detailM = CONFIG.buildingLod.detailM * lodMul, shellM = CONFIG.buildingLod.shellM * lodMul;
  if (distance > fogEnd + (previous === "hidden" ? 0 : hysteresisM)) return "hidden";
  if (distance <= detailM + (previous === "full" ? hysteresisM : 0)) return "full";
  if (distance <= shellM + (previous === "medium" || previous === "full" ? hysteresisM : 0)) return "medium";
  return "shell";
}

function boundsOf(meshes: readonly Mesh[]): { min: Vec3; max: Vec3 } {
  const min = { x: Infinity, y: Infinity, z: Infinity }, max = { x: -Infinity, y: -Infinity, z: -Infinity };
  for (const mesh of meshes) {
    if (!mesh.getTotalVertices()) continue;
    const { minimumWorld, maximumWorld } = mesh.getBoundingInfo().boundingBox;
    for (const axis of ["x", "y", "z"] as const) {
      min[axis] = Math.min(min[axis], minimumWorld[axis]);
      max[axis] = Math.max(max[axis], maximumWorld[axis]);
    }
  }
  return { min, max };
}

export function buildingVisibility(main: Mesh[], detail: Mesh[], shell: Mesh | undefined, glass: Mesh | undefined,
  fullGlass: Material, midGlass: Material, tiles: readonly SiteTile[] = [], solid?: Mesh, lodMul = 1, plain: readonly (readonly [Mesh, Mesh])[] = []): BuildingVisibility { // solid: what is left of the tiles past detailM. plain: meshes with the version that takes their place in the distance
  const meshesOf = ({ near, far }: SiteTile): Mesh[] => [near, far].filter((mesh) => mesh !== undefined);
  const { min, max } = boundsOf([...main, ...detail, ...(shell ? [shell] : []), ...tiles.flatMap(meshesOf)]);
  const sites = tiles.map((tile) => ({ ...tile, ...boundsOf(meshesOf(tile)), close: true }));
  for (const { far } of sites) if (far) far.isVisible = false;
  for (const [, light] of plain) light.isVisible = false;
  let previous: BuildingLod = "full", wasFar = false, looked = false;
  let lastEyeX = Number.NaN, lastEyeY = Number.NaN, lastEyeZ = Number.NaN, lastFog = Number.NaN;
  return {
    get full() { return looked && previous === "full"; }, // not before the first look
    update(eye, fogEnd) {
      looked = true;
      if (
        fogEnd === lastFog &&
        Math.abs(eye.x - lastEyeX) < 0.5 &&
        Math.abs(eye.y - lastEyeY) < 0.5 &&
        Math.abs(eye.z - lastEyeZ) < 0.5
      ) return previous === "full";
      lastEyeX = eye.x; lastEyeY = eye.y; lastEyeZ = eye.z; lastFog = fogEnd;
      const away = distanceToBuildingBounds(eye, min, max), next = buildingLod(away, fogEnd, previous, lodMul);
      const isFar = away > CONFIG.meshCoarse.buildings.fromM * lodMul + (wasFar ? 0 : CONFIG.buildingLod.hysteresisM);
      if (sites.length) {
        const drawn = next === "full", { nearM, hysteresisM } = CONFIG.siteLod;
        for (const site of sites) {
          site.close = drawn && distanceToBuildingBounds(eye, site.min, site.max) <= nearM + (site.close ? hysteresisM : 0);
          if (site.near) site.near.isVisible = site.close;
          if (site.far) site.far.isVisible = drawn && !site.close;
        }
      }
      if (next === previous && isFar === wasFar) return next === "full";
      previous = next;
      wasFar = isFar;
      const useShell = next === "shell" && !!shell;
      const detailed = next === "full";
      for (const mesh of main) mesh.isVisible = next !== "hidden" && !useShell;
      for (const mesh of detail) mesh.isVisible = detailed;
      if (solid) solid.isVisible = next === "medium";
      if (shell) shell.isVisible = useShell;
      if (glass) glass.material = detailed ? fullGlass : midGlass;
      if (isFar) for (const [mesh, light] of plain) { light.isVisible = mesh.isVisible; mesh.isVisible = false; }
      else for (const [, light] of plain) light.isVisible = false;
      return detailed;
    },
  };
}
