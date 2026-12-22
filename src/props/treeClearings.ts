import { inWarrenCourt } from "../../shared/warrenCourtFit";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";

export function inTreeClearing(x: number, z: number): boolean {
  return CONFIG.trees.clearings.some((box) => {
    const t = (box.grid * Math.PI) / 180, u = x * Math.sin(t) + z * Math.cos(t), w = x * Math.cos(t) - z * Math.sin(t);
    return u >= box.u[0] && u <= box.u[1] && w >= box.w[0] && w <= box.w[1];
  });
}

export function plantedTrees(): { x: number; z: number; height: number; crownRadius: number; genus: string }[] {
  return CONFIG.trees.planted.map(([grid, u, w, height, crownRadius, genus = "Acer"]) => {
    const [x, z] = gridPoint(grid, u, w);
    return { x, z, height, crownRadius, genus }; // broadleaf: tall narrow trees without a genus read as conifers, which are not drawn
  });
}

/** Hand placed benches: grid, u, w, facing in degrees (0 = north, clockwise). */
export function plantedBenches(): { x: number; z: number; yaw: number; court?: boolean; lift?: number }[] {
  return CONFIG.trees.benches.map(([grid, u, w, facing]) => {
    const [x, z] = gridPoint(grid, u, w);
    const yaw = facing * Math.PI / 180;
    return inWarrenCourt(x, z)
      ? { x, z, yaw, court: true, lift: CONFIG.paths.heights.sidewalk }
      : { x, z, yaw };
  });
}
