import type { Override } from "../buildingSpecs";
import { CATERPILLAR_GARAGE } from "../fitCaterpillarGarage";
import { LOEWS_GARAGE } from "../fitLoewsGarage";
import { TWENTY_FIFTH_APARTMENTS, TWENTY_FIFTH_SHOPS } from "../fitTwentyFifthApartments";
import { TWENTY_FIFTH_TOWER } from "../fitTwentyFifthTower";

// The blocks between West End Avenue, Elliston Place and 25th Avenue North. Keyed by OSM id: these records carry no name.
// Type imports only from buildingSpecs, a value import would be a cycle.
const fit = (recipe: string, family: Override["family"], wall: string, levels: number, massing: NonNullable<Override["massing"]>): Override =>
  ({ recipe, family, wall, levels, massing, parts: [], confidence: "medium", needsPhoto: false });

export const TOWERS_ELLISTON: Record<string, Override> = {
  "way/770802842": fit("caterpillar-garage", "F6", "concrete", 2, CATERPILLAR_GARAGE),
  "way/544658977": fit("loews-garage", "F6", "concrete", 4, LOEWS_GARAGE),
  "way/662264299": fit("twenty-fifth-apartments", "F3", "brick_infinity", 8, TWENTY_FIFTH_APARTMENTS),
  "way/837512899": fit("twenty-fifth-shops", "F3", "limestone", 1, TWENTY_FIFTH_SHOPS),
  "way/662264300": fit("twenty-fifth-tower", "F3", "limestone", 12, TWENTY_FIFTH_TOWER),
};
