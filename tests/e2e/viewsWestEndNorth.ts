import { fitViews, streetView } from "./fitViews";
import type { View } from "./views";

// The blocks between West End Avenue, Elliston Place and 25th Avenue North.
export const WEST_END_NORTH_VIEWS: View[] = [
  ...fitViews("loews", { grid: 58.8, u: 190, w: -208.5, reach: 107, height: 56 }),
  streetView("loews", 1, "https://www.google.com/maps/@36.1501487,-86.8019859,159a,90y,325h,110t/data"), // West End Avenue
  streetView("loews", 2, "https://www.google.com/maps/@36.1505271,-86.8012594,155a,90y,270h,110t/data"), // 21st Avenue corner
  ...fitViews("twenty-fifth-apartments", { grid: 58.6, u: -432.3, w: -361.5, reach: 84, height: 30 }),
  streetView("twenty-fifth-apartments", 1, "https://www.google.com/maps/@36.1482696,-86.8090928,157a,90y,40h,118t/data"), // 25th Avenue, sign wall and shops
  streetView("twenty-fifth-apartments", 2, "https://www.google.com/maps/@36.1492116,-86.8085356,157a,90y,235h,110t/data"), // Reidhurst
  // Google Earth stood 18 m higher for the two long walls (measured on the roof corners), so these cameras do too.
  ...fitViews("twenty-fifth-tower", { grid: 58.7, u: -433.9, w: -313.8, reach: 81, height: 49 })
    .map((v): View => /-w[01]$/.test(v.name) ? { ...v, pos: [v.pos[0], v.pos[1] + 18, v.pos[2]], target: [v.target[0], v.target[1] + 18, v.target[2]] } : v),
  streetView("twenty-fifth-tower", 1, "https://www.google.com/maps/@36.1482696,-86.8090928,157a,90y,40h,118t/data"), // 25th Avenue, salon door and entry
  streetView("twenty-fifth-tower", 2, "https://www.google.com/maps/@36.1487387,-86.8081907,158a,90y,250h,118t/data"), // Reidhurst, CrossFit
  ...fitViews("twenty-fourth-shops", { grid: 58.1, u: -358.7, w: -358.4, reach: 70, height: 17 }),
  ...fitViews("elliston-house-662268991", { grid: 58.1, u: -324.2, w: -388.6, reach: 30, height: 10 }),
  ...fitViews("elliston-houses", { grid: 58.1, u: -322, w: -321.8, reach: 36, height: 10 }),
  ...fitViews("elliston-townhouses", { grid: 58, u: -130.6, w: -436.4, reach: 46, height: 10 }),
  ...fitViews("elliston-house-770791896", { grid: 58.8, u: -77.3, w: -412.6, reach: 30, height: 10 }),
  ...fitViews("elliston-house-770804613", { grid: 58.8, u: -125.6, w: -260.2, reach: 30, height: 5 }),
];
