import { fitViews, photoView } from "./fitViews";
import type { View } from "./views";

const slug = "bishop-johnson";

export const BISHOP_JOHNSON_VIEWS: View[] = [
  ...fitViews(slug, { grid: 83.6, u: -60, w: 272, height: 9.4, reach: 46 }),
  // Porch from the east lawn and the glazed gallery from the courtyard sidewalk.
  { ...photoView(slug, 1, 36.14584846, -86.80292807, 271.3, 7.8), hfov: 54 },
  photoView(slug, 2, 36.14576081, -86.8028938, 252.6, 5.5),
];
