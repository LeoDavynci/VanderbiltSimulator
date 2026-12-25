import { inWarrenCourt } from "../../shared/warrenCourtFit";
import { broadwayTrees } from "../../shared/broadway/street";
import { parkBenches, parkTrees } from "../../shared/centennialPark";
import { cornerTrees } from "../../shared/midtownCorner";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";

const CLEARINGS = CONFIG.trees.clearings.map((box) => { const t = (box.grid * Math.PI) / 180; return { u: box.u, w: box.w, sin: Math.sin(t), cos: Math.cos(t) }; });

export function inTreeClearing(x: number, z: number): boolean {
  return CLEARINGS.some((box) => {
    const u = x * box.sin + z * box.cos, w = x * box.cos - z * box.sin;
    return u >= box.u[0] && u <= box.u[1] && w >= box.w[0] && w <= box.w[1];
  });
}

export function plantedTrees(): { x: number; z: number; height: number; crownRadius: number; genus: string }[] {
  return CONFIG.trees.planted.map(([grid, u, w, height, crownRadius, genus = "Acer"]) => {
    const [x, z] = gridPoint(grid, u, w);
    return { x, z, height, crownRadius, genus }; // broadleaf: tall narrow trees without a genus read as conifers, which are not drawn
  }).concat(parkTrees(), cornerTrees(), broadwayTrees());
}

/** Hand placed benches: grid, u, w, facing in degrees (0 = north, clockwise). */
export function plantedBenches(): { x: number; z: number; yaw: number; court?: boolean; lift?: number }[] {
  return [...parkBenches(), ...CONFIG.trees.benches.map(([grid, u, w, facing]) => {
    const [x, z] = gridPoint(grid, u, w);
    const yaw = facing * Math.PI / 180;
    return inWarrenCourt(x, z)
      ? { x, z, yaw, court: true, lift: CONFIG.paths.heights.sidewalk }
      : { x, z, yaw };
  })];
}
