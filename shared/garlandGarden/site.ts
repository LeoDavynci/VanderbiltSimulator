import type { Massing } from "../buildingSpecs";

// Garland Hall's grounds: the rock garden walk between the east addition and the Divinity School, the pavilion terrace and
// the north plaza. Grid 6.6 like the building: u north-ish, w east-ish. Positions were read off Google Earth top-downs
// (2025-10-12) and the look comes from the user's walking video (2026-12-18). Each part file returns only what it adds.
export const GARDEN_GRID = 6.6;

/** The Massing lists a garden part may add to. */
export type GardenPart = Partial<Pick<Massing, "gardenKit" | "pavements" | "slabs" | "stairs" | "ramps" | "pathRamps" | "fences" | "groundRails" | "beams"
  | "boulders" | "tufts" | "plants" | "patioTables" | "signs" | "groundPaint" | "pavingCourses" | "gardenWalls">>;
