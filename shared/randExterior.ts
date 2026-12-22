import type { FeatureWindow, Massing, Slab, SlabTone } from "./buildingSpecs";
import { WINDOW_TYPES } from "./windowTypes";

// Service side of Rand, against the OSM outline. The south entrances are in shared/randSouth.ts.
type Exterior = Required<Pick<Massing, "slabs" | "featureWindows">>;
const box = (u: Slab["u"], w: Slab["w"], y0: number, h: number, tone: SlabTone): Slab => ({ u, w, y0, h, tone });
const glass = WINDOW_TYPES.bronzeGlass;
export const randExterior: Exterior = {
  slabs: [
    // Aggregate belt between the floors of the service side.
    box([-136.1, -135.88], [169.7, 181.9], 7.28, 1.04, "libraryAggregate"),
    // On the service side the continuous dock roof shelters two ribbed roll-up doors.
    box([-138.73, -135.88], [169.7, 181.9], 4.09, 0.29, "iron"),
    ...[171.25, 177.1].flatMap(w => [
      box([-136.05, -135.9], [w, w + 3.45], 0.23, 3.48, "towerConcrete"),
      ...Array.from({ length: 8 }, (_, i) =>
        box([-136.08, -136.05], [w, w + 3.45], 0.58 + i * 0.4, 0.045, "slate")),
    ]),
    ...[167.6, 169.9].map((w): Slab => ({
      u: [-142.8, -141.35], w: [w, w + 2.04], h: 1.42, tone: "umbrellaGreen", onGround: true, cap: true, capTone: "iron",
    })),
  ],
  featureWindows: [
    // Small pale windows high over the dock (0636, 0638).
    ...[171.5, 175.8, 179.6].map((w): FeatureWindow => ({ ...glass, u: -135.9, w, flip: true, y: 9.2, width: 1.25, height: 1.6, columns: 1 })),
    ...[151, 157, 163.5, 173, 179].map((w): FeatureWindow => ({
      ...glass, u: w < 154 ? -139.7 : w < 162 ? -139.2 : w < 168 ? -138.7 : -135.9,
      w, flip: true, y: 5.25, width: 3.86, height: 1.49, columns: 2,
    })),
  ],
};
