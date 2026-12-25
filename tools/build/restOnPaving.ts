// Fits were measured when ground level paving stood FITTED_LIFT above the terrain. It now lies at walk height, so what rests on it comes down with it:
// slabs and steps grow down to the new surface with their tops kept, tables move.
import type { Massing } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { pointInRing } from "../../src/world/buildingParts";
import { pavementLift } from "../../src/world/buildingPaving";
import { onGround } from "../../src/world/fittedPaving";

const FITTED_LIFT = 0.18, SLACK = 0.03, BURIED = 0.05; // m

export function restOnPaving(mass: Massing, baseY: number, heightAt: (x: number, z: number) => number): Massing {
  const paving = (mass.pavements ?? []).filter(onGround);
  if (!paving.length) return mass;
  /** How far something at (u, w) with its foot at y has to come down, 0 when it does not rest on the paving. */
  const drop = (u: number, w: number, y: number): number => {
    const under = paving.find((p) => pointInRing(u, w, p.points));
    if (!under) return 0;
    const gap = baseY + y - heightAt(...gridPoint(mass.grid, u, w));
    return gap > BURIED && gap <= FITTED_LIFT + SLACK ? gap - pavementLift(under) : 0;
  };
  const mid = ([a, b]: readonly [number, number]): number => (a + b) / 2;
  return {
    ...mass,
    ...(mass.slabs && { slabs: mass.slabs.map((s) => {
      const d = s.y0 === undefined || s.onGround ? 0 : drop(mid(s.u), mid(s.w), s.y0);
      return d ? { ...s, y0: s.y0! - d, h: s.h + d } : s;
    }) }),
    ...(mass.stairs && { stairs: mass.stairs.map((s) => {
      const d = s.y0 === undefined || s.rise === undefined ? 0 : drop(s.u, s.w, s.y0);
      return d ? { ...s, y0: s.y0! - d, rise: s.rise! + d } : s;
    }) }),
    ...(mass.patioTables && { patioTables: mass.patioTables.map((t) => ({ ...t, y: t.y - drop(t.u, t.w, t.y) })) }),
  };
}
