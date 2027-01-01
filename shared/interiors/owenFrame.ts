// The court ring the Owen lounge is built on, in plan centimeters. Centre and radii are the exterior fit's (OWEN in shared/campusFitsCore.ts);
// tests/unit/owen-interior.test.ts holds the two together.
import type { PlanPoint, PlanPrism } from "../interiorPlan";

export type Color = PlanPrism["color"];
/** Degrees run from east (+u) toward south (+w). `glass` and `wall` are the middles of the court glass and the back wall, meters. */
export const RING = { centre: [252.15, 79.37], origin: [240, 50], from: -58, to: 22, step: 5, glass: 15.5, wall: 24.4 } as const;

export const count = (n: number): number[] => Array.from({ length: n }, (_, i) => i);
export const px = (u: number, w: number): PlanPoint => [(u - RING.origin[0]) * 100, (w - RING.origin[1]) * 100];
export const ringPoint = (r: number, deg: number): PlanPoint => [RING.centre[0] + r * Math.cos(deg * Math.PI / 180), RING.centre[1] + r * Math.sin(deg * Math.PI / 180)];
/** A point on the ring as built, in straight bays of `step` degrees, so that everything lines up with the walls. */
export function onRing(r: number, deg: number): PlanPoint {
  const bay = Math.floor((deg - RING.from) / RING.step + 1e-9), a = RING.from + bay * RING.step, t = (deg - a) / RING.step;
  const [x, y] = px(...ringPoint(r, a)), [v, z] = px(...ringPoint(r, a + RING.step));
  return [x + (v - x) * t, y + (z - y) * t];
}
/** The part of the ring between two radii and two angles of one bay. */
export const quad = (r0: number, r1: number, a: number, b: number): PlanPoint[] => [onRing(r0, a), onRing(r1, a), onRing(r1, b), onRing(r0, b)];
