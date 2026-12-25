import { fitViews, streetView } from "./fitViews";
import type { View } from "./views";

// Homewood Suites by Hilton Nashville Vanderbilt (way/662260823) on grid 58: center u ~ -341, w ~ -194.
export const HOMEWOOD_SUITES_VIEWS: View[] = [
  ...fitViews("homewood-suites", { grid: 58, u: -341, w: -194, reach: 95, height: 26 }),
  // The whole West End front and the wall on Elliston Place, Street View January 2025.
  streetView("homewood-suites", 1, "https://www.google.com/maps/@36.1476041,-86.8069069,161a,90y,340h,110t/"),
  streetView("homewood-suites", 2, "https://www.google.com/maps/@36.1482745,-86.8074742,160a,90y,134h,110t/"),
];
