import type { Override } from "../buildingSpecs";
import { HILLSBORO_ROW } from "./hillsboro-row";
import { PANCAKE_BELCOURT } from "./pancake-belcourt";
import { BROADWAY_FITS } from "../broadway/compile";
import { MIDTOWN_STRIP } from "./midtown-strip";
import { TWENTY_GRAND } from "./twenty-grand";
import { WESTEND_STRIP } from "./westend-strip";
import { TOWERS_WESTEND } from "./towers-westend";
import { TOWERS_ELLISTON } from "./towers-elliston";
import { TOWERS_LOEWS } from "./towers-loews";
import { TOWERS_MIDTOWN } from "./towers-midtown";
import { GREEK_WEST } from "./greek-west";
import { GREEK_MID } from "./greek-mid";
import { GREEK_VANDY } from "./greek-vandy";
import { GREEK_NORTH } from "./greek-north";
import { GREEK_EAST } from "./greek-east";
import { OFFCAMPUS_GARAGES } from "./garages";

export const OFFCAMPUS: Record<string, Override> = { ...BROADWAY_FITS, ...GREEK_WEST, ...GREEK_MID, ...GREEK_VANDY, ...GREEK_NORTH, ...GREEK_EAST, ...TOWERS_WESTEND, ...TOWERS_ELLISTON, ...TOWERS_LOEWS, ...TOWERS_MIDTOWN, ...HILLSBORO_ROW, ...PANCAKE_BELCOURT, ...MIDTOWN_STRIP, ...TWENTY_GRAND, ...WESTEND_STRIP, ...OFFCAMPUS_GARAGES };
