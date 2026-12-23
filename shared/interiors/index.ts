// Every interior written as a plan. Adding one here puts it in the game and under the shared checks.
import type { InteriorPlan } from "../interiorPlan";
import { FEATHERINGILL_INTERIOR } from "./featheringill";
import { MEMORIAL_INTERIOR } from "./memorial";
import { RAND_SARRATT_INTERIOR } from "./randSarratt";

export const INTERIOR_PLANS: readonly InteriorPlan[] = [FEATHERINGILL_INTERIOR, MEMORIAL_INTERIOR, RAND_SARRATT_INTERIOR];
