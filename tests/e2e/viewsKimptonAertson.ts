import { fitViews, streetView } from "./fitViews";
import type { View } from "./views";

// Kimpton Aertson Hotel (way/558056309) on grid 55.1: center u ~ 350, w ~ 181.
export const KIMPTON_AERTSON_VIEWS: View[] = [
  ...fitViews("kimpton-aertson", { grid: 55.1, u: 350, w: 181, reach: 82, height: 59 }),
  streetView("kimpton-aertson", 1, "https://www.google.com/maps/@36.1491538,-86.7984776,152a,90y,168h,115t"),
  streetView("kimpton-aertson", 2, "https://www.google.com/maps/@36.1488554,-86.7981626,154a,90y,223h,105t"),
  streetView("kimpton-aertson", 3, "https://www.google.com/maps/@36.1489798,-86.7986602,153a,90y,151h,105t"),
  streetView("kimpton-aertson", 4, "https://www.google.com/maps/@36.1486269,-86.7979319,155a,90y,247h,105t"),
];
