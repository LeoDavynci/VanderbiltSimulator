import { fitViews, streetView } from "./fitViews";
import type { View } from "./views";

// Aertson Midtown (way/558056308) on grid 1.3 (~N-S/E-W): center u ~ 3, w ~ 353.
export const AERTSON_MIDTOWN_VIEWS: View[] = [
  ...fitViews("aertson-midtown", { grid: 1.3, u: 3, w: 353, reach: 120, height: 46 }),
  streetView("aertson-midtown", 1, "https://www.google.com/maps/@36.1478912,-86.7993201,156a,90y,86h,108t"),
  streetView("aertson-midtown", 2, "https://www.google.com/maps/@36.1482338,-86.7993611,155a,90y,105h,108t"),
  streetView("aertson-midtown", 3, "https://www.google.com/maps/@36.1474303,-86.7993856,157a,90y,54h,108t"),
  streetView("aertson-midtown", 4, "https://www.google.com/maps/@36.1483094,-86.7985246,156a,90y,224h,105t"),
];
