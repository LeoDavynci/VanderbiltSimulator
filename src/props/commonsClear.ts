// Pure: keeps street benches, trees and lamps off the paving, stairs, ramp and walks of The Ingram Commons.
import { CAMPUS_FITS_COMMONS } from "../../shared/campusFitsCommons";
import { COMMONS_CENTER } from "../../shared/commonsCenterFit";
import { RAMP } from "../../shared/commonsGrounds";
import type { Massing } from "../../shared/buildingSpecs";
import { gridPoint } from "../../shared/grid";
import { pointInRing } from "../world/buildingParts";

type Pt = [number, number];
interface Zone { ring: Pt[]; box: [number, number, number, number] }

function zones(): Zone[] {
  const fits = [...Object.values(CAMPUS_FITS_COMMONS), ...Object.values(COMMONS_CENTER)].filter((fit): fit is Massing => !!fit);
  const rings = fits.flatMap((fit) => [
    ...(fit.pavements ?? []).filter((p) => p.tone !== "mulch").map(({ points }) => points.map(([u, w]) => gridPoint(fit.grid, u, w) as Pt)),
    ...(fit.stairs ?? []).map((st): Pt[] => {
      const reach = (st.landing ?? 2) + (st.risers ?? 6) * (st.tread ?? 0.3) + 1.2, half = st.width / 2 + 0.4, sign = st.flip ? -1 : 1;
      const [cx, cz] = gridPoint(fit.grid, st.u, st.w), grid = fit.grid + (st.turn ?? 0);
      return ([[-0.5, -half], [-0.5, half], [reach, half], [reach, -half]] as const).map(([out, side]): Pt => {
        const [dx, dz] = st.axis === "w" ? gridPoint(grid, side, out * sign) : gridPoint(grid, out * sign, side);
        return [cx + dx, cz + dz];
      });
    }),
  ]);
  for (let i = 1; i < RAMP.length; i++) {
    const a = RAMP[i - 1]!, b = RAMP[i]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * 1.1, nz = (b[0] - a[0]) / l * 1.1;
    rings.push([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]]);
  }
  return rings.map((ring) => {
    const xs = ring.map(([x]) => x), zs = ring.map(([, z]) => z);
    return { ring, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] };
  });
}

let cached: Zone[] | undefined, reach: Zone["box"] | undefined;
export function onCommonsPaving(x: number, z: number): boolean {
  cached ??= zones();
  reach ??= [0, 1, 2, 3].map((k) => (k < 2 ? Math.min : Math.max)(...cached!.map((c) => c.box[k]!))) as Zone["box"]; // most of campus is outside all of them
  if (x < reach[0] || x > reach[2] || z < reach[1] || z > reach[3]) return false;
  return cached.some(({ ring, box }) => x >= box[0] && x <= box[2] && z >= box[1] && z <= box[3] && pointInRing(x, z, ring));
}

interface Way { kind: string; width: number; area?: boolean; points: readonly (readonly [number, number])[] }
const AREA = { x: [250, 610], z: [-965, -650] } as const;
export const inCommons = (x: number, z: number): boolean => x > AREA.x[0] && x < AREA.x[1] && z > AREA.z[0] && z < AREA.z[1];

/** How far a point stands outside the edge of the nearest Commons walk or road (negative inside one). */
export function commonsWayGap(paths: readonly Way[], kinds: readonly string[]): (x: number, z: number) => number {
  const ways = paths.filter((p) => !p.area && kinds.includes(p.kind) && p.points.some(([x, z]) => inCommons(x, z)));
  return (x, z) => {
    let best = Infinity;
    for (const p of ways) for (let i = 1; i < p.points.length; i++) {
      const a = p.points[i - 1]!, b = p.points[i]!, dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      best = Math.min(best, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - p.width / 2);
    }
    return best;
  };
}
export const COMMONS_WALK_KINDS = ["sidewalk", "steps"] as const;
