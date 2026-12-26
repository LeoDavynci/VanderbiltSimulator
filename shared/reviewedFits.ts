import { CAMPUS_FITS_ACADEMIC } from "./campusFitsAcademic";
import { CAMPUS_FITS_ATHLETICS } from "./campusFitsAthletics";
import { CAMPUS_FITS_COMMONS } from "./campusFitsCommons";
import { CAMPUS_FITS_CORE } from "./campusFitsCore";
import { CAMPUS_FITS_MEDICAL } from "./campusFitsMedical";
import { CAMPUS_FITS_SOUTH } from "./campusFitsSouth";
import { CAMPUS_FITS_WEST } from "./campusFitsWest";
import { WYATT_CENTER } from "./wyattCenterFit";
import { COMMONS_CENTER } from "./commonsCenterFit";
import type { Massing } from "./buildingSpecs";

export const REVIEWED_FITS: Readonly<Partial<Record<string, Massing>>> = {
  ...CAMPUS_FITS_ACADEMIC,
  ...CAMPUS_FITS_ATHLETICS,
  ...CAMPUS_FITS_CORE,
  ...CAMPUS_FITS_COMMONS,
  ...COMMONS_CENTER,
  ...CAMPUS_FITS_MEDICAL,
  ...CAMPUS_FITS_SOUTH, ...WYATT_CENTER,
  ...CAMPUS_FITS_WEST,
};
