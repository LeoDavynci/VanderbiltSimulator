// Fit trees against the actual building volumes, including upper floors over recessed walls.
// Do the search at build time so colliders, foliage and climbing all use the same tree record.
import type { BuildingSpec } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { boxRing } from "../../src/props/placement";
import type { Pt } from "../../src/props/streetProps";
import { nearbyFootprints, nearestFootprint, treeHitsBuilding } from "../../src/props/treeClearance";
import { keepOutWalls } from "../../src/props/treeWalls";
import { cappedTreeHeight } from "../../src/world/trees";
import type { TreeOut } from "./inventory";
import { searchReach, treeReach } from "./treeEnvelope";

type Walls = readonly (readonly Pt[])[];
type Buildings = readonly { id: string; footprint: [number, number][] }[];

/** Include upper-storey projections, courtyards between wings and the medical center canopies. */
export function crownWalls(buildings: Buildings, fits: readonly Pick<BuildingSpec, "id" | "massing">[]): Walls {
  const byId = new Map(fits.map(f => [f.id, f.massing]));
  const walls = buildings.flatMap(({ id, footprint }) => {
    const m = byId.get(id);
    if (!m?.volumes.length) return [footprint];
    return m.volumes.map(v => v.outline ? v.outline.map(([u, w]) => gridPoint(m.grid, u, w)) : boxRing(m.grid, v));
  });
  return [...walls, ...keepOutWalls(buildings)];
}

export function crownFits(t: TreeOut, walls: Walls): boolean {
  return !treeHitsBuilding(t.x, t.z, treeReach(t) + CONFIG.trees.crownKeepOut.gap, walls, 1);
}

/** Prefer a short move on grass over heavy pruning. A tree can stay at its surveyed point if only its rim needs trimming. */
export function fitTreeAtWalls(t: TreeOut, walls: Walls, open: (tree: TreeOut) => boolean, anchored = false): TreeOut | null {
  const { settle: { step, maxMove }, crownKeepOut: { gap, minScale, moveCost, replantMax, replantStep }, sizeMul } = CONFIG.trees;
  if (crownFits(t, walls)) return t;

  // Restrict the search to walls within reach even after moving and changing shape.
  const extent = searchReach(t) + gap;
  const nearby = nearbyFootprints(t.x, t.z, extent + replantMax, walls);
  const height = cappedTreeHeight(t.height) / sizeMul;
  let best: TreeOut | null = null, score = -Infinity;
  let stride: number = step;
  for (let r = 0; r <= replantMax && 1 - r * moveCost > score; r += stride) {
    if (r > maxMove) {
      if (best) break;
      stride = replantStep;
    }
    const n = Math.max(1, Math.ceil(2 * Math.PI * r / stride));
    for (let i = 0; i < n; i++) {
      const angle = 2 * Math.PI * i / n;
      const p = r === 0 ? t : { ...t, x: +(t.x + r * Math.cos(angle)).toFixed(2), z: +(t.z + r * Math.sin(angle)).toFixed(2) };
      const room = nearestFootprint(p.x, p.z, nearby, extent) - gap;
      if (room <= 0) continue;
      let scale = Math.min(1, room / treeReach(p));
      if (scale < minScale || scale - r * moveCost <= score) continue;
      // Hyper cards shrink more slowly than the branches. Recheck the rounded
      // tree and reduce it further when the first proportional fit falls short.
      let candidate = p;
      while (scale < 1) {
        candidate = { ...p, crownRadius: Math.floor(t.crownRadius * scale * 100) / 100,
          height: Math.floor(height * scale * 100) / 100 };
        const reach = treeReach(candidate);
        if (reach <= room) break;
        if (scale === minScale) { scale = 0; break; }
        // Rounding can step past a viable minimum by one centimetre.
        scale = Math.max(minScale, Math.min(scale * room / reach, (candidate.crownRadius - 0.01) / t.crownRadius));
        if (scale < minScale || scale - r * moveCost <= score) break;
      }
      if (scale < minScale || scale - r * moveCost <= score || !open(candidate)) continue;
      if (anchored && !r) return candidate;
      best = candidate;
      score = scale - r * moveCost;
    }
  }
  return best;
}
