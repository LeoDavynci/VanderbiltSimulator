import { fitViews, streetView } from "./fitViews";
import type { View } from "./views";

// The Adelicia (relation/9110352) on grid 6.7: center u ~ 96, w ~ 483.
export const ADELICIA_VIEWS: View[] = [
  ...fitViews("adelicia", { grid: 6.7, u: 96, w: 483, reach: 105, height: 64 }),
  streetView("adelicia", 1, "https://www.google.com/maps/@36.1481419,-86.7979762,3a,88y,65.3h,105t"), // solved from sv-w.png, which kept no address
  streetView("adelicia", 2, "https://www.google.com/maps/@36.1488263,-86.7976641,155a,90y,142h,115t"),
  streetView("adelicia", 3, "https://www.google.com/maps/@36.1488271,-86.7972681,156a,90y,203h,110t"),
  streetView("adelicia", 4, "https://www.google.com/maps/@36.1482382,-86.7973878,159a,90y,1h,110t"),
];
