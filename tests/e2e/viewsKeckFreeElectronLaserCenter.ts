import { fitViews, photoView } from "./fitViews";
import type { View } from "./views";

const slug = "keck-fel-center";
export const KECK_FREE_ELECTRON_LASER_CENTER_VIEWS: View[] = [
  ...fitViews(slug, { grid: 4.3, u: -445, w: -13.5, reach: 43, height: 16.9 }),
  // Street View: the glass entrance front, then the north service door from a metre south, clear of the modelled Featheringill wall.
  { ...photoView(slug, 1, 36.144141, -86.8037176, 70, 9.5), hfov: 116 },
  { ...photoView(slug, 2, 36.144384, -86.803645, 120, 9.5), hfov: 116 },
];
