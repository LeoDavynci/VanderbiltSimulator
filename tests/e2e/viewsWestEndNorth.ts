import { fitViews, streetView } from "./fitViews";
import type { View } from "./views";

const HOSPITALITY_LIFT: Record<string, number> = { u1: 7.7, w1: 9.4, u0: 9.9, w0: 8.1, sw: 13.9, nw: 1.7, ne: 1.1, se: 0.8 }; // m, measured on roof corners
const HOUSE_LIFT: Record<string, Record<string, number>> = { // the same for the small houses on 24th Avenue
  "elliston-house-662268991": { ne: 18.5, nw: 18.7, se: 19.1, sw: 19.6, u1: 28.5, w1: 29.7, u0: 29.2, w0: 28.2 },
  "elliston-houses": { ne: 14, nw: 14.2, se: 14.5, sw: 15.1, u1: 25.8, w1: 27.1, u0: 26.8, w0: 25.9 },
};
const lifted = (views: View[], lift: Record<string, number>): View[] => views.map((v) => {
  const up = lift[v.name.split("-").pop()!] ?? 0;
  return { ...v, pos: [v.pos[0], v.pos[1] + up, v.pos[2]], target: [v.target[0], v.target[1] + up, v.target[2]] };
});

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
  // The same here, by an amount that differs from view to view.
  ...lifted(fitViews("twenty-fourth-shops", { grid: 58.1, u: -358.7, w: -358.4, reach: 70, height: 17 }), HOSPITALITY_LIFT),
  streetView("twenty-fourth-shops", 1, "https://www.google.com/maps/@36.1491297,-86.8084797,157a,90y,60h,98t/data"), // Reidhurst
  streetView("twenty-fourth-shops", 2, "https://www.google.com/maps/@36.1493564,-86.8075395,161a,90y,245h,100t/data"), // 24th Avenue across the lot
  ...lifted(fitViews("elliston-house-662268991", { grid: 58.1, u: -324.2, w: -388.6, reach: 30, height: 10 }), HOUSE_LIFT["elliston-house-662268991"]!),
  streetView("elliston-house-662268991", 1, "https://www.google.com/maps/@36.1497552,-86.807839,160a,90y,245h,98t/data"), // 24th Avenue
  ...lifted(fitViews("elliston-houses", { grid: 58.1, u: -322, w: -321.8, reach: 36, height: 10 }), HOUSE_LIFT["elliston-houses"]!),
  streetView("elliston-houses", 1, "https://www.google.com/maps/@36.1490681,-86.8074424,161a,75y,265h,102t/data"), // 24th Avenue, red brick house
  streetView("elliston-houses", 2, "https://www.google.com/maps/@36.1493564,-86.8075395,161a,90y,245h,100t/data"), // 24th Avenue, bungalow
  ...fitViews("elliston-townhouses", { grid: 58, u: -130.6, w: -436.4, reach: 46, height: 10 }),
  ...fitViews("elliston-house-770791896", { grid: 58.8, u: -77.3, w: -412.6, reach: 30, height: 10 }),
  ...fitViews("elliston-house-770804613", { grid: 58.8, u: -125.6, w: -260.2, reach: 30, height: 5 }),
];
