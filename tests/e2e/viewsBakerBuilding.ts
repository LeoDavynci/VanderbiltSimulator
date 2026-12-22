import { fitViews, photoView } from "./fitViews";
import type { View } from "./views";

// Baker Building (way/544413699) center in grid 59: u ~ 285, w ~ -50.
export const BAKER_BUILDING_VIEWS: View[] = [
  ...fitViews("baker-building", { grid: 59, u: 285, w: -50, reach: 68, height: 44 }),
  photoView("baker-building", 1, 36.14952, -86.79995, 315, 22, 55),
  // Pulled slightly out into the alley clearing so the camera is outside the neighboring garage.
  photoView("baker-building", 2, 36.15035, -86.79992, 215, 22, 60),
];
