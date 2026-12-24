import { fitViews, photoView } from "./fitViews";
import type { View } from "./views";

export const VETERANS_ADMINISTRATION_VIEWS: View[] = [
  ...fitViews("veterans-administration", { grid: 37.1, u: -498, w: 330.5, reach: 40, height: 4.1 }),
  photoView("veterans-administration", 1, 36.1429327, -86.8035991, 120, 2.5),
  photoView("veterans-administration", 2, 36.1426214, -86.8037137, 70, 2.5),
];
