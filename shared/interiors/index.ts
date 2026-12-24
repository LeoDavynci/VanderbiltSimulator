// Every interior written as a plan. Adding one here puts it in the game and under the shared checks.
import type { InteriorPlan } from "../interiorPlan";
import { FEATHERINGILL_INTERIOR } from "./featheringill";
import { MEMORIAL_INTERIOR } from "./memorial";
import { STEVENSON_INTERIOR } from "./stevenson";

export const INTERIOR_PLANS: readonly InteriorPlan[] = [FEATHERINGILL_INTERIOR, MEMORIAL_INTERIOR, STEVENSON_INTERIOR];
