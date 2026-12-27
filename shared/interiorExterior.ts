import { LANDMARKS } from "./buildingSpecs";
import { CHAFFIN_FITS } from "./chaffinFit";
import { gridPoint, toGrid } from "./grid";
import type { InteriorPlan, Uw } from "./interiorPlan";
import { REVIEWED_FITS } from "./reviewedFits";

export function fittedInteriorDoors(plan: InteriorPlan): Uw[] | undefined {
  // The specs builder uses a landmark's own model before any older reviewed fit.
  const massing = (plan.landmark ? LANDMARKS[plan.landmark]?.massing : undefined)
    ?? REVIEWED_FITS[plan.buildingId] ?? CHAFFIN_FITS[plan.buildingId];
  if (!massing) return undefined;
  return [...(massing.doors ?? []), ...(massing.archDoors ?? [])]
    .filter((d) => !plan.entranceNames || ("name" in d && plan.entranceNames.includes(d.name ?? "")))
    .map((d) => toGrid(plan.grid, ...gridPoint(massing.grid, d.u, d.w)));
}
