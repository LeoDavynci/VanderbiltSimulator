import { fitViews, photoView } from "./fitViews";
import type { View } from "./views";

// Wesley Place Retail (way/544597194) center in grid 7: u ~ -226, w ~ 400.
export const WESLEY_PLACE_VIEWS: View[] = [
  ...fitViews("wesley-place", { grid: 7, u: -226, w: 400, reach: 135, height: 24 }),
  // On 21st Ave S curb edge (east of Central Library) with a wide upward aim showing retail + garage + gables.
  photoView("wesley-place", 1, 36.14570, -86.79950, 95, 16, 45),
  photoView("wesley-place", 2, 36.14620, -86.79945, 145, 11, 70),
];
