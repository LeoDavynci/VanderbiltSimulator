import { fitViews, photoView } from "./fitViews";
import type { View } from "./views";

export const B_24TH_ANNEX_VIEWS: View[] = [
  ...fitViews("24th-annex", { grid: 58.9, u: -329.7, w: 325.7, reach: 30, height: 3 }),
  // Street View positions worked out from the building's corners in each photo.
  { ...photoView("24th-annex", 1, 36.144184, -86.803908, 261.9, 2.5), hfov: 101 }, // sv-east, car park, January 2021
  { ...photoView("24th-annex", 2, 36.143956, -86.804268, 40.4, 2.5), hfov: 101 }, // sv-southwest, Kirkland Place, January 2025
];
