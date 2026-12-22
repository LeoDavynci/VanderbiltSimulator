import { fitViews, photoView } from "./fitViews";
import type { View } from "./views";

// Aertson Midtown (way/558056308) on grid 1.3 (~N-S/E-W): center u ~ 3, w ~ 353.
export const AERTSON_MIDTOWN_VIEWS: View[] = [
  ...fitViews("aertson-midtown", { grid: 1.3, u: 3, w: 353, reach: 120, height: 46 }),
  photoView("aertson-midtown", 1, 36.14815, -86.79955, 90, 24, 70),
  photoView("aertson-midtown", 2, 36.14742, -86.79880, 355, 22, 80),
];
