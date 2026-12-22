import { GARDEN_FURNITURE } from "./furniture";
import { GARDEN_HARDSCAPE } from "./hardscape";
import { GARDEN_PLANTS } from "./plants";
import { GARDEN_ROCKS } from "./rocks";
import type { GardenPart } from "./site";

const PARTS: GardenPart[] = [GARDEN_HARDSCAPE, GARDEN_ROCKS, GARDEN_PLANTS, GARDEN_FURNITURE];

function collect<K extends keyof GardenPart>(key: K): NonNullable<GardenPart[K]> {
  return PARTS.flatMap((part) => (part[key] ?? []) as unknown[]) as NonNullable<GardenPart[K]>;
}

/** Everything on Garland's grounds, spread into its Massing next to the building's own parts. */
export const GARLAND_SITE = {
  gardenKit: collect("gardenKit"),
  pavements: collect("pavements"), slabs: collect("slabs"), stairs: collect("stairs"), ramps: collect("ramps"),
  pathRamps: collect("pathRamps"), fences: collect("fences"), groundRails: collect("groundRails"), beams: collect("beams"),
  boulders: collect("boulders"), tufts: collect("tufts"), plants: collect("plants"), patioTables: collect("patioTables"), signs: collect("signs"),
  groundPaint: collect("groundPaint"), pavingCourses: collect("pavingCourses"), gardenWalls: collect("gardenWalls"),
} satisfies Required<GardenPart>;
