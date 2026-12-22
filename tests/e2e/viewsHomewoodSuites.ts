import { fitViews, photoView } from "./fitViews";
import type { View } from "./views";

// Homewood Suites by Hilton Nashville Vanderbilt (way/662260823) on grid 58: center u ~ -341, w ~ -194.
export const HOMEWOOD_SUITES_VIEWS: View[] = [
  ...fitViews("homewood-suites", { grid: 58, u: -341, w: -194, reach: 95, height: 26 }),
  photoView("homewood-suites", 1, 36.14765, -86.80655, 315, 13, 60),
  photoView("homewood-suites", 2, 36.14830, -86.80775, 115, 13, 65),
];
