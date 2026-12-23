// Pure: the shrubs, hedges and flowers of Centennial Park's beds, for the shared shrub and flower instances (src/world/streetProps.ts).
import { GARDEN_BEDS, HEDGES, PARK_BEDS, inside, promenadePlanters, type Bed } from "../../shared/centennialPark";
import { CONFIG } from "../core/config";
import { rand01, type PropPoint } from "./streetProps";

type Rgb = readonly [number, number, number];
/** `bloom` puts flower heads of that color on the plant. */
export interface ParkPlant { p: PropPoint; size: readonly [number, number, number]; bloom?: Rgb; mass?: true } // mass: so many flowers that the leaves take their color

const K = CONFIG.centennialPark, SEED = 1897;

function scatter(ring: Bed["ring"], spacing: number, seed: number, plant: (t: number, i: number) => Omit<ParkPlant, "p">): ParkPlant[] {
  const xs = ring.map((p) => p[0]), zs = ring.map((p) => p[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), out: ParkPlant[] = [];
  const across = Math.ceil((Math.max(...xs) - x0) / spacing), along = Math.ceil((Math.max(...zs) - z0) / spacing);
  for (let i = 0; i <= across; i++) for (let j = 0; j <= along; j++) {
    const k = i * 131 + j, t = rand01(seed, k);
    const x = x0 + (i + (j % 2) / 2 + 0.35 * (rand01(seed + 1, k) - 0.5)) * spacing, z = z0 + (j + 0.35 * (rand01(seed + 2, k) - 0.5)) * spacing;
    if (inside(x, z, ring)) out.push({ p: { x, z, yaw: t * Math.PI * 2, t }, ...plant(t, k) });
  }
  return out;
}

export function bedPlanting({ ring, plant, hue: chosen }: Bed, index: number): ParkPlant[] {
  const palette = K.annuals, seed = SEED + index * 17, hue = palette[chosen ?? index % palette.length]!, second = palette[chosen ?? (index + 2) % palette.length]!;
  switch (plant) {
    case "annuals": return scatter(ring, K.annualSpacing, seed, (t) => ({ size: [0.78, 0.5 + t * 0.18, 0.78], bloom: t < 0.72 ? hue : second, mass: true }));
    case "border": return scatter(ring, K.bedShrub, seed, (t, k) => ({ size: [1.1 + t * 0.4, 0.6 + t * 0.75, 1.1 + t * 0.3], ...(rand01(seed + 5, k) < 0.55 ? { bloom: palette[Math.floor(rand01(seed + 6, k) * palette.length)]! } : {}) }));
    case "shade": return scatter(ring, 1.7, seed, (t) => ({ size: [1.5 + t * 0.6, 0.7 + t * 0.6, 1.4 + t * 0.6] }));
    case "hedge": return scatter(ring, 0.8, seed, (t) => ({ size: [1.1, 0.9 + t * 0.1, 1.1] }));
    case "cover": return scatter(ring, K.coverSpacing, seed, (t) => ({ size: [1, 0.34 + t * 0.12, 1] }));
  }
}

export function parkPlanting(): ParkPlant[] {
  const out = [...GARDEN_BEDS, ...PARK_BEDS].flatMap(bedPlanting);
  // Low evergreen cover under every promenade tree.
  promenadePlanters().forEach(({ x, z }, i) => {
    for (let k = 0; k < 5; k++) {
      const a = k * 1.2566 + i, t = rand01(SEED + 3, i * 5 + k);
      out.push({ p: { x: x + Math.sin(a) * 0.92, z: z + Math.cos(a) * 0.92, yaw: a, t }, size: [0.95, 0.38 + t * 0.14, 0.95] });
    }
  });
  for (const { line, height, width } of HEDGES) for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1]!, [bx, bz] = line[i]!, length = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(length / K.hedgeStep));
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n;
      out.push({ p: { x: ax + (bx - ax) * t, z: az + (bz - az) * t, yaw: Math.atan2(-(bz - az), bx - ax), t: rand01(SEED + 9, i * 50 + k) }, size: [width * 1.05, height * 1.12, width] });
    }
  }
  return out;
}
