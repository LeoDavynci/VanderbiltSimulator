// Lightweight K1 Speed layout constants shared with kartRace.ts so k1Hall.ts stays lazy-loaded.
import { K1_HALL, K1_TRACK_WIDTH, k1At, k1Project, k1World } from "../../shared/k1Track";
import { CONFIG } from "../core/config";

const K = CONFIG.k1Hall;
const K1_EDGE = K1_TRACK_WIDTH / 2;
const clearOfTrack = (x: number, z: number): number => Math.abs(k1Project(x, z).side) - K1_EDGE;

export const K1_COLUMNS: readonly (readonly [number, number])[] = Array.from(
  { length: K.columns.nx * K.columns.nz },
  (_, i): readonly [number, number] => [
    K.columns.x0 + (i % K.columns.nx) * K.columns.stepX,
    K.columns.z0 + Math.floor(i / K.columns.nx) * K.columns.stepZ,
  ],
).filter(([x, z]) => clearOfTrack(x, z) > K.columns.clear);

/** The five start lamps, left to right as the grid sees them: the middle of each lens, world x/z and height. */
export const K1_LAMPS: readonly { x: number; y: number; z: number }[] = Array.from({ length: 5 }, (_, i) => {
  const p = k1World(k1At(K.gantry.s, (i - 2) * K.gantry.lampGap));
  return { x: p.x, y: K1_HALL.y + K.gantry.lampY, z: p.z };
});

export const K1_PIT = { from: 264.4, to: 283 } as const; // meters round the lap, in the corner outside the grid
/** Where karts not in the race stand: two rows with the chargers between them, less the bay a column stands in. World x/z. */
export const K1_PIT_BAYS: readonly { x: number; z: number; yaw: number }[] = [5.75, 8.65]
  .flatMap((side) => Array.from({ length: 8 }, (_, i) => k1At(K1_PIT.from + 1.9 + i * 2.25, side)))
  .filter((p) => K1_COLUMNS.every(([x, z]) => Math.hypot(p.x - x, p.z - z) > 1.1))
  .map((p) => ({ ...k1World(p), yaw: p.yaw }));
