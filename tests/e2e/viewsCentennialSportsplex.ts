import { fitViews, streetView } from "./fitViews";
import type { View } from "./views";

// Centennial Sportsplex (way/544658961) on grid 76.9: center u ~ -487, w ~ -345. photo1 is the main entrance, photo2 the 25th Avenue gable.
export const CENTENNIAL_SPORTSPLEX_VIEWS: View[] = [
  ...fitViews("centennial-sportsplex", { grid: 76.9, u: -487, w: -345, reach: 170, height: 15 }),
  streetView("centennial-sportsplex", 1, "https://www.google.com/maps/@36.1505218,-86.809282,154a,90y,165h,98t/"),
  streetView("centennial-sportsplex", 2, "https://www.google.com/maps/@36.1498467,-86.8103634,156a,90y,65h,102t/"),
];
