import { fitViews, photoView } from "./fitViews";
import type { View } from "./views";

// Caterpillar Financial Center (way/592153817) center in grid 58.8: u ~ 78, w ~ -211 with the garage behind it.
export const CATERPILLAR_VIEWS: View[] = [
  ...fitViews("caterpillar", { grid: 58.8, u: 78.4, w: -211, reach: 105, height: 50 }),
  photoView("caterpillar", 1, 36.14932, -86.80300, 345, 26, 80),
  photoView("caterpillar", 2, 36.15020, -86.80225, 245, 24, 80),
];
