import type { Massing } from "./buildingSpecs";
import { HAWKINS_GRANDSTAND, HAWKINS_OUTFIELD } from "./fitHawkinsField";
import { MEMORIAL_MASSING } from "./fitMemorial";
import { SOCCER_STAND } from "./fitSoccerStand";
import { TENNIS_CENTER } from "./fitTennis";

// OSM supplies the plans and 2022 USGS LiDAR supplies the roof elevations.
// The fresh Maps 3D view corroborates Memorial's roof silhouette and the open football bowl.
export const CAMPUS_FITS_ATHLETICS: Readonly<Partial<Record<string, Massing>>> = {
  // Memorial Gymnasium (way/544597209) lives in shared/fitMemorial.ts.
  "way/544597209": MEMORIAL_MASSING,

  // Hawkins Field: the grandstand record carries the infield, the outfield record the wall, videoboard and right field building.
  "way/649567381": HAWKINS_GRANDSTAND,
  "way/649567378": HAWKINS_OUTFIELD,

  // McGugin Center (way/544597210) lives in shared/fitMcGuginCenter.ts.

  // Blair School of Music (way/256716167) and the Ingram Center (way/256716252) live in shared/fitBlair.ts.

  // Soccer and lacrosse stand lives in shared/fitSoccerStand.ts; the tennis hall and courts in shared/fitTennis.ts.
  "way/544597212": SOCCER_STAND,
  "way/544413697": TENNIS_CENTER,

  // FirstBank Stadium (way/187083441) lives in shared/fitStadium.ts.
  // Former Parmer Field House site (demolished Jan 2022): 1-story NE gatehouse pavilion tucked against East Grandstand tip.
  "way/544597255": {
    grid: 50.7,
    baseH: 0,
    doors: [{ u: -630.0, w: -18.0, axis: "u", y: 0.4, width: 1.6, height: 2.3, storefront: true }],
    volumes: [
      { u: [-639.0, -630.0], w: [-24.0, -12.0], eave: 4.5, roof: "flat", solidWall: "stadiumTan", roofColor: "stadiumWhite" },
    ],
  },

  // East stadium support building between East Grandstand and Hawkins Field left field.
  "way/840679510": {
    grid: 9.2,
    baseH: 0,
    doors: [{ u: -550.0, w: -372.3, axis: "w", y: 0.4, width: 1.6, height: 2.4, glazed: true }],
    volumes: [
      {
        u: [-570.5, -531.5], w: [-384.2, -370.5],
        outline: [[-570.5, -384.2], [-531.5, -384.2], [-531.5, -370.5], [-539.5, -370.5], [-539.5, -372.3], [-570.5, -372.3]],
        eave: 8.8, roof: "flat", facade: "brick_divinity_small", floors: 2, bayWidth: 4.5, roofColor: "slate",
      },
    ],
  },
};
