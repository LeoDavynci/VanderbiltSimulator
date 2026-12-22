import type { Road } from "./roadMath";
import { roadTest } from "./roadSurface";
import { pointInPolygon } from "./streetProps";
import { toGrid } from "../../shared/grid";

// Exclude ambient scatter only. Fitted shrubs and individually planted trees bypass this filter.
export function inGreekRow(x: number, z: number): boolean {
  const [u, w] = toGrid(58.6, x, z);
  return u >= -490 && u <= -237 && w >= -57 && w <= 122;
}

// Broad paved walks include flared landings that a centerline test misses.
export function greekWalkTest(paths: readonly (Road & { area?: boolean; pavers?: boolean })[]) {
  const walks = paths.filter(p => p.pavers);
  const onLine = roadTest(walks.filter(p => !p.area));
  const aprons = walks.filter(p => p.area);
  return (x: number, z: number, radius: number) =>
    onLine(x, z, radius) || aprons.some(p => pointInPolygon(x, z, p.points));
}
