// Where someone is set down at Cook Out on Broadway: the one place that says so. Grid meters of the building, as in its fit and its interior plan.
// While the building has no interior registered they arrive outside its front door. Once it has one (shared/interiors), they arrive inside at the counter.
import { gridPoint } from "./grid";

const GRID = 59.1;
const spot = (u: number, w: number, turn: number): { x: number; z: number; yaw: number } => {
  const [x, z] = gridPoint(GRID, u, w);
  return { x, z, yaw: ((GRID + turn) * Math.PI) / 180 };
};

export const COOK_OUT = {
  building: "road/way/575898140", // as the interior plan and the loaded road buildings call it
  /** On the lot in front of the steps, facing the front door (+w). Leaving the dining room by a door comes out at that door. */
  outside: spot(720.9, -118.6, 90),
  /** In the dining room at the counter, facing the menu boards (+w): plan point [905, 300] of shared/interiors/cookOut.ts. */
  counter: spot(731, -112.95, 90),
} as const;
