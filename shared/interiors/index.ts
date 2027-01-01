// Every interior written as a plan. Adding one here puts it in the game and under the shared checks.
import type { InteriorPlan } from "../interiorPlan";
import { BENTON_CHAPEL_INTERIOR } from "./bentonChapel";
import { BISHOP_JOHNSON_INTERIOR } from "./bishopJohnson";
import { BUTTRICK_INTERIOR } from "./buttrick";
import { CALHOUN_INTERIOR } from "./calhoun";
import { CENTRAL_LIBRARY_INTERIOR } from "./centralLibrary";
import { CHAFFIN_FLATS } from "./chaffin";
import { CHAFFIN_TOWNHOUSES } from "./chaffinTown";
import { COHEN_INTERIOR } from "./cohen";
import { COMMONS_CENTER_INTERIOR } from "./commonsCenter";
import { COOK_OUT_INTERIOR } from "./cookOut";
import { EBI_RESIDENCE } from "./ebi";
import { ESB_INTERIOR } from "./esb";
import { FEATHERINGILL_INTERIOR } from "./featheringill";
import { FURMAN_INTERIOR } from "./furman";
import { GARLAND_INTERIOR } from "./garland";
import { GRINS_INTERIOR } from "./grins";
import { INGRAM_HALL_INTERIOR } from "./ingramHall";
import { KC_POTTER_INTERIOR } from "./kcPotter";
import { LAW_SCHOOL_INTERIOR } from "./lawSchool";
import { MEMORIAL_INTERIOR } from "./memorial";
import { NEELY_INTERIOR } from "./neely";
import { OWEN_INTERIOR } from "./owen";
import { PEABODY_LIBRARY_INTERIOR } from "./peabodyLibrary";
import { RAND_SARRATT_INTERIOR } from "./randSarratt";
import { REC_FIELD_HOUSE } from "./recFieldHouse";
import { STEVENSON_INTERIOR } from "./stevenson";
import { STUDENT_LIFE_CENTER_INTERIOR } from "./studentLifeCenter";
import { SUTHERLAND_INTERIOR } from "./sutherland";
import { TURNER_HALL_INTERIOR } from "./turnerHall";
import { WYATT_INTERIOR } from "./wyatt";
import { ZEPPOS_DINING_INTERIOR } from "./zepposDining";

export const INTERIOR_PLANS: readonly InteriorPlan[] = [
  TURNER_HALL_INTERIOR, ...CHAFFIN_FLATS, ...CHAFFIN_TOWNHOUSES, COOK_OUT_INTERIOR,
  FEATHERINGILL_INTERIOR, GARLAND_INTERIOR, CALHOUN_INTERIOR, FURMAN_INTERIOR,
  MEMORIAL_INTERIOR, STEVENSON_INTERIOR, ESB_INTERIOR, EBI_RESIDENCE,
  SUTHERLAND_INTERIOR, RAND_SARRATT_INTERIOR, NEELY_INTERIOR, BENTON_CHAPEL_INTERIOR,
  COMMONS_CENTER_INTERIOR, CENTRAL_LIBRARY_INTERIOR, WYATT_INTERIOR, INGRAM_HALL_INTERIOR,
  KC_POTTER_INTERIOR, COHEN_INTERIOR, OWEN_INTERIOR, REC_FIELD_HOUSE,
  LAW_SCHOOL_INTERIOR, PEABODY_LIBRARY_INTERIOR, ZEPPOS_DINING_INTERIOR, STUDENT_LIFE_CENTER_INTERIOR,
  BUTTRICK_INTERIOR, GRINS_INTERIOR, BISHOP_JOHNSON_INTERIOR,
];
