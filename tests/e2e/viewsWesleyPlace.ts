import { fitViews, streetView } from "./fitViews";
import type { View } from "./views";

// Wesley Place (way/544597194) between 21st and 19th along Scarritt Place, center in grid 7.
export const WESLEY_PLACE_VIEWS: View[] = [
  ...fitViews("wesley-place", { grid: 7, u: -226, w: 400, reach: 135, height: 24 }),
  streetView("wesley-place", 1, "https://www.google.com/maps/@36.1458861,-86.7996154,161a,90y,114h,105t"),
  streetView("wesley-place", 2, "https://www.google.com/maps/@36.1460342,-86.7990514,160a,90y,157h,102t"),
  streetView("wesley-place", 3, "https://www.google.com/maps/@36.1459354,-86.7978482,162a,90y,234h,102t"),
  // No address was kept for this one: camera solved from seven wall corners in the picture.
  streetView("wesley-place", 4, "@36.1462815,-86.7995829,3a,90y,144.3h,96.9t"),
];
