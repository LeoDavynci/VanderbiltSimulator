import { LANDMARKS } from "./buildingSpecs";
import { CHAFFIN_FITS } from "./chaffinFit";
import { passageDoor } from "./buildingPassage";
import { gridPoint, toGrid } from "./grid";
import type { InteriorPlan, Uw } from "./interiorPlan";
import { REVIEWED_FITS } from "./reviewedFits";

export function fittedInteriorDoors(plan: InteriorPlan): Uw[] | undefined {
  const massing = REVIEWED_FITS[plan.buildingId] ?? CHAFFIN_FITS[plan.buildingId]
    ?? (plan.landmark ? LANDMARKS[plan.landmark]?.massing : undefined);
  if (!massing) return undefined;
  const vaults = (massing.passages ?? []).flatMap((p) => p.recesses.filter((r) => !r.separateDoor)
    .map((r) => ({ door: passageDoor(p, r), grid: massing.grid + (p.bearingOffset ?? 0) })));
  return [...[...(massing.doors ?? []), ...(massing.archDoors ?? [])].map((door) => ({ door, grid: massing.grid })), ...vaults]
    .filter(({ door }) => !plan.entranceNames || ("name" in door && plan.entranceNames.includes(door.name ?? "")))
    .map(({ door, grid }) => toGrid(plan.grid, ...gridPoint(grid, door.u, door.w)));
}
