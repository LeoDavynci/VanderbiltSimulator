// Fit trees against the actual building volumes, including upper floors over recessed walls.
// Do the search at build time so colliders, foliage and climbing all use the same tree record.
import type { BuildingSpec } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { boxRing } from "../../src/props/placement";
import type { Pt } from "../../src/props/streetProps";
import { signedDistToFootprint, treeHitsBuilding } from "../../src/props/treeClearance";
import { crownReach } from "../../src/props/treeWalls";
import { cappedTreeHeight, treeShape } from "../../src/world/trees";
import type { TreeOut } from "./inventory";

type Walls = readonly (readonly Pt[])[];

export function crownWalls(fits: readonly BuildingSpec[]): Walls {
  const { fittedIds } = CONFIG.trees.crownKeepOut;
  return fits.flatMap(({ id, massing: m }) => !m || !fittedIds.includes(id) ? [] :
    m.volumes.map(v => v.outline ? v.outline.map(([u, w]) => gridPoint(m.grid, u, w)) : boxRing(m.grid, v)));
}

// The same location can get different crowns in standard and Hyper. Include the
// horizontal displacement from tipping the whole instance about its base.
export function treeReach(t: TreeOut): number {
  const T = CONFIG.trees;
  const reach = (hyper: boolean) => {
    const shape = treeShape(t, hyper);
    const top = Math.max(...T.shapes[shape]!.lobes.map(([, y, , , h]) => y + h * (2 * T.crownTall - 1) + T.clumps.sizeRange[1]));
    return crownReach(t.crownRadius, shape) + top * cappedTreeHeight(t.height) * Math.sin(T.wood.tilt);
  };
  return Math.max(reach(false), reach(true));
}

export function crownFits(t: TreeOut, walls: Walls): boolean {
  return !treeHitsBuilding(t.x, t.z, treeReach(t) + CONFIG.trees.crownKeepOut.gap, walls, 1);
}

/** Prefer a short move on grass over heavy pruning. A tree can stay at its surveyed point if only its rim needs trimming. */
export function fitTreeAtWalls(t: TreeOut, walls: Walls, open: (tree: TreeOut) => boolean): TreeOut | null {
  const { settle: { step, maxMove }, crownKeepOut: { gap, minScale, moveCost }, sizeMul } = CONFIG.trees;
  if (crownFits(t, walls)) return t;

  let best: TreeOut | null = null, score = -Infinity;
  for (let r = 0; r <= maxMove && 1 - r * moveCost > score; r += step) {
    const n = Math.max(1, Math.ceil(2 * Math.PI * r / step));
    for (let i = 0; i < n; i++) {
      const angle = 2 * Math.PI * i / n;
      const p = r === 0 ? t : { ...t, x: +(t.x + r * Math.cos(angle)).toFixed(2), z: +(t.z + r * Math.sin(angle)).toFixed(2) };
      const room = Math.min(...walls.map(w => signedDistToFootprint(p.x, p.z, w))) - gap;
      if (room <= 0) continue;
      const scale = Math.min(1, room / treeReach(p));
      if (scale < minScale || scale - r * moveCost <= score) continue;
      // Round down to centimetres. Scale the rendered height since tall records are capped.
      const candidate = scale === 1 ? p : { ...p, crownRadius: Math.floor(t.crownRadius * scale * 100) / 100,
        height: Math.floor(cappedTreeHeight(t.height) / sizeMul * scale * 100) / 100 };
      if (treeReach(candidate) > room || !open(candidate)) continue;
      best = candidate;
      score = scale - r * moveCost;
    }
  }
  return best;
}
