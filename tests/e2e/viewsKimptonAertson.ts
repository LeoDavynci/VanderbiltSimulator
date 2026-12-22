import { fitViews, photoView } from "./fitViews";
import type { View } from "./views";

// Kimpton Aertson Hotel (way/558056309) on grid 55.1: center u ~ 350, w ~ 181.
export const KIMPTON_AERTSON_VIEWS: View[] = [
  ...fitViews("kimpton-aertson", { grid: 55.1, u: 350, w: 181, reach: 82, height: 59 }),
  photoView("kimpton-aertson", 1, 36.14908, -86.79875, 145, 28, 70),
  photoView("kimpton-aertson", 2, 36.14862, -86.79755, 270, 26, 75),
];
