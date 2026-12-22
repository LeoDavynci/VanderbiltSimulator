import { fitViews, photoView } from "./fitViews";
import type { View } from "./views";

// Centennial Sportsplex (way/544658961) on grid 76.9: center u ~ -487, w ~ -345.
export const CENTENNIAL_SPORTSPLEX_VIEWS: View[] = [
  ...fitViews("centennial-sportsplex", { grid: 76.9, u: -487, w: -345, reach: 170, height: 15 }),
  photoView("centennial-sportsplex", 1, 36.15080, -86.80910, 165, 7, 75),
  photoView("centennial-sportsplex", 2, 36.14965, -86.80875, 345, 7, 75),
];
