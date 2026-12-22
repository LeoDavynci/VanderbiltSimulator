import { fitViews, photoView } from "./fitViews";
import type { View } from "./views";

// 2525 West End (way/1053160441) on grid 58.7: center u ~ -588, w ~ -84.
export const WEST_END_2525_VIEWS: View[] = [
  ...fitViews("2525-west-end", { grid: 58.7, u: -588, w: -84, reach: 90, height: 56 }),
  photoView("2525-west-end", 1, 36.14568, -86.80825, 320, 28, 75),
  photoView("2525-west-end", 2, 36.14628, -86.80965, 105, 28, 75),
];
