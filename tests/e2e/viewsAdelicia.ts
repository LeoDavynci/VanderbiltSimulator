import { fitViews, photoView } from "./fitViews";
import type { View } from "./views";

// The Adelicia (relation/9110352) on grid 6.7: center u ~ 96, w ~ 483.
export const ADELICIA_VIEWS: View[] = [
  ...fitViews("adelicia", { grid: 6.7, u: 96, w: 483, reach: 105, height: 64 }),
  photoView("adelicia", 1, 36.14824, -86.79792, 62, 26, 82),
  photoView("adelicia", 2, 36.14895, -86.79725, 185, 26, 75),
];
