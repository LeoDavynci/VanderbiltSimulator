import { EBI_RESIDENCE } from "./ebi";
// Every interior written as a plan. Adding one here puts it in the game and under the shared checks.
import type { InteriorPlan } from "../interiorPlan";
import { CALHOUN_INTERIOR } from "./calhoun";
import { CHAFFIN_FLATS } from "./chaffin";
import { CHAFFIN_TOWNHOUSES } from "./chaffinTown";
import { COOK_OUT_INTERIOR } from "./cookOut";
import { ESB_INTERIOR } from "./esb";
import { FEATHERINGILL_INTERIOR } from "./featheringill";
import { FURMAN_INTERIOR } from "./furman";
import { GARLAND_INTERIOR } from "./garland";
import { MEMORIAL_INTERIOR } from "./memorial";
import { STEVENSON_INTERIOR } from "./stevenson";
import { STUDENT_LIFE_CENTER_INTERIOR } from "./studentLifeCenter";
import { SUTHERLAND_INTERIOR } from "./sutherland";

export const INTERIOR_PLANS: readonly InteriorPlan[] = [
  ...CHAFFIN_FLATS, ...CHAFFIN_TOWNHOUSES, COOK_OUT_INTERIOR, FEATHERINGILL_INTERIOR,
  GARLAND_INTERIOR, CALHOUN_INTERIOR, FURMAN_INTERIOR, MEMORIAL_INTERIOR, STEVENSON_INTERIOR, ESB_INTERIOR, EBI_RESIDENCE, SUTHERLAND_INTERIOR, STUDENT_LIFE_CENTER_INTERIOR,
];
