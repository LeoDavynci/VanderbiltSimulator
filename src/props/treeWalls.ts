// Additional walls, canopies and sails for the medical buildings. The campus
// tree build adds these to the fitted volumes and fallback footprints.
import { MEDICAL_CENTER_NORTH, MEDICAL_CENTER_NORTH_CANOPIES } from "../../shared/fitMedicalCenterNorth";
import { ZERFOSS_HEALTH_CENTER } from "../../shared/fitZerfossHealthCenter";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";
import { fitCrown } from "./treeClearance";

type Wall = [number, number][];
type Tree = { x: number; z: number; height: number; crownRadius: number; genus?: string };

/** Footprints of the listed buildings plus the parts of their fits that stand outside the walls, in world x, z. */
export function keepOutWalls(buildings: readonly { id: string; footprint: Wall }[]): Wall[] {
  const ids = CONFIG.trees.crownKeepOut.ids;
  const canopies = MEDICAL_CENTER_NORTH_CANOPIES.map(([u0, u1, w0, w1]): Wall =>
    [[u0, w0], [u1, w0], [u1, w1], [u0, w1]].map(([u, w]) => gridPoint(MEDICAL_CENTER_NORTH.grid, u!, w!)));
  const sails = (ZERFOSS_HEALTH_CENTER.sails ?? []).map((s): Wall => s.points.map(([u, w]) => gridPoint(ZERFOSS_HEALTH_CENTER.grid, u, w)));
  return [...buildings.filter((b) => ids.includes(b.id)).map((b) => b.footprint), ...canopies, ...sails];
}

/** Pure: how far from its trunk a tree of this crown shape is drawn, meters. */
export function crownReach(crownRadius: number, shape: number): number {
  const T = CONFIG.trees;
  const lobes = Math.max(...T.shapes[shape]!.lobes.map(([x, , z, r]) => Math.hypot(x, z) + r));
  return Math.max(crownRadius, 0.5) * T.sizeMul * (T.crownWide * lobes + T.wood.lean[1] + T.clumps.sizeRange[1]); // lobes, the trunk's lean and the rim clumps
}

/** The trees with any that would poke into a wall shrunk to fit, or left out. drawnHeight caps very tall records before scaling. */
export function fitCrowns<T extends Tree>(trees: readonly T[], walls: readonly Wall[], shapeOf: (t: T) => number, drawnHeight: (t: T) => number): T[] {
  const { gap, minScale } = CONFIG.trees.crownKeepOut;
  return trees.flatMap((t) => {
    const reach = crownReach(t.crownRadius, shapeOf(t));
    const fitted = fitCrown(t, reach, walls, gap, minScale);
    if (fitted === t || !fitted) return fitted ? [t] : [];
    const scale = fitted.crownRadius / t.crownRadius;
    return [{ ...fitted, height: drawnHeight(t) * scale }];
  });
}
