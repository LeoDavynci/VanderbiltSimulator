import { CONFIG } from "../core/config";
import { grandPrixGround } from "./grandPrixCourse";
import { circuitLap } from "./grandPrixDrive";

const G = CONFIG.grandPrix, road = CONFIG.paths.heights.road;

/** A single height profile for the wheels and the painted lane. Taper the temporary surface
 * back into the street over several meters instead of stepping up as a wheel crosses a sidewalk. */
export function grandPrixSurface(ground: (x: number, z: number) => number, paved: (x: number, z: number) => boolean) {
  const { samples, spacing } = circuitLap, n = samples.length;
  const apron = G.stadiumApron;
  const lifts: number[] = samples.map(({ x, z }) => {
    if ((x - apron.x) ** 2 + (z - apron.z) ** 2 <= apron.radiusM ** 2) return apron.lift;
    const y = ground(x, z);
    return !paved(x, z) || grandPrixGround(x, z, y) > y ? G.matLift : road;
  });
  const taper = G.matGrade * spacing;
  const reach = Math.ceil((Math.max(G.matLift, apron.lift) - road) / taper);
  for (let i = -reach; i < n; i++) {
    const k = (n + i) % n;
    lifts[k] = Math.max(lifts[k]!, lifts[(k + n - 1) % n]! - taper);
  }
  for (let i = n + reach; i >= 0; i--) {
    const k = i % n;
    lifts[k] = Math.max(lifts[k]!, lifts[(k + 1) % n]! - taper);
  }

  function lift(m: number): number {
    const f = m / spacing, i = Math.floor(f);
    return lifts[i % n]! + (lifts[(i + 1) % n]! - lifts[i % n]!) * (f - i);
  }
  return {
    raised: (i: number) => lifts[i]! > road || lifts[(i + 1) % n]! > road,
    height: (x: number, z: number, m: number, minLift = 0) =>
      grandPrixGround(x, z, ground(x, z)) + Math.max(minLift, lift(m)),
  };
}
