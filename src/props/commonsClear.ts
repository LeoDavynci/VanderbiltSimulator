// Pure: true where the Ingram Commons fits lay their own paving, stairs or ramp, so street benches and trees keep off them.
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

let cached: Zone[] | undefined;
export function onCommonsPaving(x: number, z: number): boolean {
  cached ??= zones();
  return cached.some(({ ring, box }) => x >= box[0] && x <= box[2] && z >= box[1] && z <= box[3] && pointInRing(x, z, ring));
}
