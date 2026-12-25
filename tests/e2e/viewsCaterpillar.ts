import { fitViews, streetView } from "./fitViews";
import type { View } from "./views";

// Caterpillar Financial Center (way/592153817) and its parking deck (way/770802842), middle in grid 58.8: u 78, w -211.
export const CATERPILLAR_VIEWS: View[] = [
  ...fitViews("caterpillar", { grid: 58.8, u: 78.4, w: -211, reach: 105, height: 50 }),
  streetView("caterpillar", 1, "https://www.google.com/maps/@36.1496255,-86.8030576,164a,90y,345h,110t/data"),
  streetView("caterpillar", 2, "https://www.google.com/maps/@36.1501326,-86.8024307,160a,90y,275h,110t/data"),
];
