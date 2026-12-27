// What every floor of Sutherland House shares. The Ready drawings (building 274) have a scale per sheet, so all five were brought into one
// frame first: 20 px per meter, the west end of the building at x 20, the face of the front wings at y 20. Elevator and stairs then line up
// within 2 cm from floor to floor.
import type { PlanFrame } from "../interiorPlan";

export const SUTHERLAND_FRAME: PlanFrame = { px: [505.8, 20], uw: [-869.56, 592.19], pxPerM: 20, top: "+u" };

/** Risers as drawn: 11 and 10 from floor 1 to 2, 10 and 10 above. At 0.173 m each the floors meet the window rows outside. */
export const RISER = 0.173;
export const LEVELS = { "1": 0, "2": 21 * RISER, "3": 41 * RISER, "4": 61 * RISER, "5": 81 * RISER } as const;
/** Pixels the narrow stretches of the corridors on floors 2 to 5 are wider than drawn, on each side: 0.2 m, so 2.23 m between the walls and not
 * 1.83 m. True to the drawing they feel cramped in the game. The closets behind them are that much shallower. */
export const HALL_EXTRA = 4;
/** Floor 5 to the roof slab. */
export const TOP_STOREY = 3;
