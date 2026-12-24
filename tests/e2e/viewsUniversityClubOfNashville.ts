import { fitViews, photoView } from "./fitViews";
import type { View } from "./views";

export const UNIVERSITY_CLUB_OF_NASHVILLE_VIEWS: View[] = [
  ...fitViews("university-club", { grid: 7.2, u: -515.5, w: -59, reach: 51, height: 8.2 }),
  photoView("university-club", 1, 36.143207, -86.8041207, 350, 5), // Garland Ave, south front
  photoView("university-club", 2, 36.1435831, -86.8049107, 88, 3), // west drive, entrance front
];
