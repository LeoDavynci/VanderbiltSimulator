import { fitViews, streetView } from "../fitViews";
import type { View } from "../views";

// 21st to 18th Avenue South, Edgehill to Broadway. Slugs that cover a block frame several buildings at once.
// Add photo matches next to the group with streetView("<slug>", 1 to 4, "<Street View address>") from ../fitViews.
export const MIDTOWN_SOUTH_VIEWS: View[] = [
  ...fitViews("usn", { grid: 6.4, u: -359.3, w: 417.8, reach: 169, height: 23 }),
  streetView("usn", 1, "https://www.google.com/maps/@36.1439566,-86.7983383,168a,90y,333h,100t"),
  streetView("usn", 2, "https://www.google.com/maps/@36.1440573,-86.7994578,165a,90y,51h,100t"),
  streetView("usn", 3, "https://www.google.com/maps/@36.1444288,-86.7998029,163a,90y,96h,100t"),
  streetView("usn", 4, "https://www.google.com/maps/@36.1439026,-86.7977768,166a,90y,321h,100t"),
  ...fitViews("usn-west", { grid: 6.4, u: -360, w: 367, reach: 104, height: 18 }),
  ...fitViews("usn-east", { grid: 6.4, u: -385, w: 452, reach: 104, height: 18 }),
  ...fitViews("special-collections", { grid: 8.2, u: -218.2, w: 491.2, reach: 44, height: 12 }),
  ...fitViews("scarritt-bennett", { grid: 8.4, u: -123.5, w: 592.9, reach: 138, height: 33.4 }),
  ...fitViews("scarritt-west", { grid: 8.4, u: -221.5, w: 587.8, reach: 71, height: 12.3 }),
  ...fitViews("scarritt-18th", { grid: 8.4, u: -201.6, w: 655.4, reach: 64, height: 9.8 }),
  ...fitViews("scarritt-house", { grid: 6.8, u: -70.2, w: 563.7, reach: 30, height: 4.3 }),
  ...fitViews("rotc-block", { grid: 7.1, u: -342, w: 593.2, reach: 119, height: 13 }),
  ...fitViews("scarritt-houses", { grid: 8.3, u: -73.1, w: 664.4, reach: 67, height: 8 }),
  ...fitViews("cathedral", { grid: 59.1, u: 410.9, w: -82.8, reach: 93, height: 24 }),
  ...fitViews("center-garage-block", { grid: 58.7, u: 343.2, w: 52, reach: 114, height: 18 }),
  ...fitViews("broadway-20th", { grid: 54.9, u: 496.8, w: 56.6, reach: 97, height: 28 }),
  ...fitViews("hampton", { grid: 58.8, u: 503.2, w: -92.2, reach: 66, height: 18 }),
  ...fitViews("university-square", { grid: 53.7, u: 534.4, w: 386.2, reach: 126, height: 30 }),
  ...fitViews("artison", { grid: 7.9, u: 226, w: 678.6, reach: 132, height: 24 }),
  ...fitViews("grand-houses", { grid: 8.9, u: 22.6, w: 655.8, reach: 89, height: 9 }),
  ...fitViews("nineteenth-ave", { grid: 7.8, u: 39.4, w: 460.8, reach: 46, height: 11 }),
  ...fitViews("universal-music", { grid: 6.5, u: 82.2, w: 546, reach: 36, height: 10 }),
  ...fitViews("broadway-wedge", { grid: 48.2, u: 379.4, w: 188.6, reach: 56, height: 10 }),
  ...fitViews("division-sheds", { grid: 55.8, u: 508, w: 183.7, reach: 59, height: 7 }),
  ...fitViews("music-row-18th", { grid: 8, u: 351.9, w: 680.7, reach: 113, height: 10 }),
  ...fitViews("broadway-lyle", { grid: 57.6, u: 668.5, w: 60.9, reach: 157, height: 8 }),
];
