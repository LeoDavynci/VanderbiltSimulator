import type { Override } from "../buildingSpecs";
import { CATERPILLAR_GARAGE } from "../fitCaterpillarGarage";
import { HOUSE_662268971, HOUSE_662268991, HOUSE_662269001, HOUSE_770791896, HOUSE_770804613, TOWNHOUSES_770791890 } from "../fitEllistonHouses";
import { LOEWS_GARAGE } from "../fitLoewsGarage";
import { TWENTY_FIFTH_APARTMENTS, TWENTY_FIFTH_SHOPS } from "../fitTwentyFifthApartments";
import { TWENTY_FIFTH_TOWER } from "../fitTwentyFifthTower";
import { TWENTY_FOURTH_SHOPS } from "../fitTwentyFourthShops";
import { TWENTY_THIRD_CORNER, TWENTY_THIRD_GARAGE } from "../fitTwentyThirdGarage";

// The blocks between West End Avenue, Elliston Place and 25th Avenue North. Keyed by OSM id: these records carry no name.
// Type imports only from buildingSpecs, a value import would be a cycle.
const fit = (recipe: string, family: Override["family"], wall: string, levels: number, massing: NonNullable<Override["massing"]>): Override =>
  ({ recipe, family, wall, levels, massing, parts: [], confidence: "medium", needsPhoto: false });

export const TOWERS_ELLISTON: Record<string, Override> = {
  "way/770802842": fit("caterpillar-garage", "F6", "concrete", 2, CATERPILLAR_GARAGE),
  "way/544658977": fit("loews-garage", "F6", "concrete", 4, LOEWS_GARAGE),
  "way/662264299": fit("twenty-fifth-apartments", "F3", "var_office_grey", 7, TWENTY_FIFTH_APARTMENTS),
  "way/837512899": fit("twenty-fifth-shops", "F3", "var_office_grey", 1, TWENTY_FIFTH_SHOPS),
  "way/662264300": fit("twenty-fifth-tower", "F3", "var_mid_red", 12, TWENTY_FIFTH_TOWER),
  "way/662268998": fit("twenty-fourth-shops", "F3", "var_office_grey", 2, TWENTY_FOURTH_SHOPS),
  "way/662268991": fit("elliston-house", "F7", "var_house_white", 2, HOUSE_662268991),
  "way/662269001": fit("elliston-house", "F7", "var_house_sage", 2, HOUSE_662269001),
  "way/662268971": fit("elliston-house", "F7", "var_house_brick", 1, HOUSE_662268971),
  "way/770791890": fit("elliston-townhouses", "F7", "var_mid_red", 3, TOWNHOUSES_770791890),
  "way/770791896": fit("elliston-house", "F7", "var_house_sage", 2, HOUSE_770791896),
  "way/770804613": fit("elliston-house", "F7", "var_house_sage", 1, HOUSE_770804613),
  "way/730886700": fit("twenty-third-garage", "F6", "concrete", 6, TWENTY_THIRD_GARAGE),
  "way/730886703": fit("elliston-23-corner", "F3", "var_office_grey", 7, TWENTY_THIRD_CORNER),
};
