import { BROADWAY, CROSS, curbsAt, downtown, street, toStreet } from "../../shared/broadway/frame";
import { CONFIG } from "../core/config";

import type { Road } from "./roadMath";

/** Reserve the curb lanes for the tours, keeping the drawn street and the junctions intact. Downtown's side streets count as quiet, so its cars go to Broadway first. */
export function tourTrafficRoad(road: Road): Road {
  if (road.width < 18 && road.points.length && downtown(road.points[0]![0])) return { cars: CONFIG.traffic.busy * CONFIG.traffic.quiet, ...road };
  if (road.width < 18 || !road.points.length) return road;
  const [u, w] = toStreet(...road.points[0]!), [end, far] = toStreet(...road.points.at(-1)!);
  if (Math.max(Math.abs(w), Math.abs(far)) > 3 || Math.min(u, end) > 220 || Math.max(u, end) < -220) return road;
  const [along, against] = road.lanes ?? [1, 1];
  return { ...road, width: 11.5, lanes: [Math.min(2, along), Math.min(2, against)] };
}

const T = CONFIG.broadway.tours;
// Order also determines blocks of four network seats. Append new vehicles last.
export const tours = ["bus", "tavern", "express"] as const;
export type Tour = typeof tours[number];
export const tourPeriod = (T.dwell + T.travel) * 2 * T.stopsPerSide;
export interface TourPose { x: number; z: number; yaw: number; u: number; w: number; distance: number; stopped: boolean }

/** Equal length legs on a stadium loop. Each end spends half a semicircle on each side.
 * The wall clock keeps all vehicles in the same place for everyone in the lobby. */
export function tourAt(kind: Tour, seconds: number): TourPose {
  const t = (seconds + tours.indexOf(kind) * T.stagger) % tourPeriod;
  const leg = Math.floor(t / (T.dwell + T.travel)), elapsed = t % (T.dwell + T.travel);
  const f = Math.max(0, (elapsed - T.dwell) / T.travel);
  // Accelerate for the first tenth, cruise, then brake into the next pickup.
  const progress = (f < 0.1 ? 5 * f * f : f > 0.9 ? 0.9 - 5 * (1 - f) ** 2 : f - 0.05) / 0.9;
  const distance = (leg + progress) * T.spacing, half = T.spacing * T.stopsPerSide;
  const arc = Math.PI * T.lane, straight = half - arc, start = T.first - (T.spacing - arc) / 2;
  const s = (distance + T.first - start) % (2 * half), back = s >= half, local = back ? s - half : s;
  const angle = Math.max(0, local - straight) / T.lane, dir = back ? -1 : 1;
  const u = start + (back ? straight : 0) + dir * (Math.min(straight, local) + T.lane * Math.sin(angle));
  const w = dir * T.lane * Math.cos(angle), [x, z] = street(u, w);
  return { x, z, u, w, yaw: BROADWAY.grid * Math.PI / 180 - angle - (back ? Math.PI : 0), distance, stopped: elapsed < T.dwell };
}

/** Step to the sidewalk on this side of Broadway, clear of cross streets. */
export function tourExit(p: TourPose): [number, number] {
  let u = p.u;
  for (const cross of CROSS) {
    const d = u - cross.u;
    if (Math.abs(d) < cross.half + 3) u = cross.u + (d < 0 ? -1 : 1) * (cross.half + 3);
  }
  const [north, south] = curbsAt(u);
  return street(u, p.w < 0 ? north - 1.65 : south + 1.65);
}

export interface TourSeat { x: number; z: number; yaw: number }
export const tourSeats = (kind: Tour): TourSeat[] => [-1, 1].flatMap((side) =>
  (kind === "express" ? [-4.9, -3.9, -2.9, -1.9, -0.9, 0.1, 1.1] : kind === "bus" ? [-2.9, -1.9, -0.9, 0.1, 1.1] : [-2, -1, 0, 1]).map((z) =>
    ({ x: side * (kind === "tavern" ? 0.94 : 0.9), z, yaw: -side * Math.PI / 2 })));

export function tourPoint(p: TourPose, x: number, z: number): [number, number] {
  const c = Math.cos(p.yaw), s = Math.sin(p.yaw);
  return [p.x + c * x + s * z, p.z - s * x + c * z];
}
