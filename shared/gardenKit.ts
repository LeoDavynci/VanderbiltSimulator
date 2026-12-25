// Metal, wood and lettering of the Garland rock garden (opt-in Massing.gardenKit), drawn by src/world/gardenFurniture.ts.
// Positions are in the building grid. `facing` is a grid angle in degrees: 0 looks along +u, 90 along +w.
export interface GardenSpot { u: number; w: number; facing: number }

/** A rail control point; a third number fixes the foot's height above the building base (stairs), else it stands on the paving. */
export type RailPoint = readonly [number, number] | readonly [number, number, number];

/** Painted steel of Central Library's plaza furniture. */
export type BistroTone = "teal" | "yellow" | "red";

export type GardenItem =
  // Black pipe handrail. Curves are smoothed through the points and follow the paving; `flight` keeps the points as corners and
  // the slope straight between them (stairs). `curb` adds the thin bottom rail.
  | { kind: "rail"; points: RailPoint[]; flight?: true; curb?: true; spacing?: number }
  | ({ kind: "label"; seed: number } & GardenSpot)
  | ({ kind: "lectern" } & GardenSpot)
  | ({ kind: "bench"; length: number; seed: number } & GardenSpot) // long side across `facing`
  | ({ kind: "bollard"; height: number } & GardenSpot)
  | ({ kind: "bandedPost" } & GardenSpot) // round black traffic post with gold bands
  | ({ kind: "grate"; size: [number, number]; rust?: true } & GardenSpot) // size [across, along] facing
  | { kind: "table"; u: number; w: number; tone: "cafe" | "dark" }
  | ({ kind: "bistroTable"; tone: BistroTone } & GardenSpot) // round top on a folding steel cross
  | ({ kind: "chair"; tone: "cafe" | "silver" | "lawn" } & GardenSpot) // slatted armchair; lawn: opt-in low green lawn chair (Ingram Commons)
  | ({ kind: "foldingChair"; tone: BistroTone } & GardenSpot) // slatted seat on a folding steel cross
  | ({ kind: "tub" } & GardenSpot) // silver round-backed rod chair
  | { kind: "bin"; u: number; w: number }
  | ({ kind: "wallLight"; y: number; tone: "white" | "dark" } & GardenSpot); // (u, w) on the wall face, y over the ground
