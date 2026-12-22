import { toLatLon, toLocal } from "../../shared/coords";
import { PLANT_GRID } from "../../shared/plantKit";
import { gridPoint, toGrid } from "../../shared/grid";
import { fitViews, photoView, type FitSpot } from "./fitViews";
import type { View } from "./views";

// Power House, the plant and switchyard west of it, and Bryan Building. Centres and reach match the Google Earth captures.
const spot = (lat: number, lon: number, reach: number, height: number): FitSpot => {
  const { x, z } = toLocal({ lat, lon }), [u, w] = toGrid(PLANT_GRID, x, z);
  return { grid: PLANT_GRID, u, w, reach, height };
};
/** The Street View captures are 90 degrees tall (116 wide) and pitched up 10: aim about 7 m above the eye at the default 40 m reach. */
const street = (...args: Parameters<typeof photoView>): View => ({ ...photoView(...args), hfov: 116 });

const [x, z] = gridPoint(PLANT_GRID, -188, 268);
const garden = toLatLon({ x, z });

export const POWER_PLANT_VIEWS: View[] = [
  ...fitViews("power-house", spot(36.145767, -86.80374, 68, 19.6)),
  street("power-house", 1, 36.1460713, -86.8038337, 200, 9.5),
  street("power-house", 2, 36.1461287, -86.8043033, 135, 9.5),
  ...fitViews("plant-west", spot(36.145299, -86.804186, 90, 13.3)),
  street("plant-west", 1, 36.1455605, -86.8045795, 100, 9.5),
  street("plant-west", 2, 36.1452559, -86.8045376, 75, 9.5),
  ...fitViews("bryan-building", spot(36.14528, -86.803541, 60, 5.5)),
  street("bryan-building", 1, 36.1449861, -86.8033842, 0, 9.5),
  photoView("bryan-building", 2, garden.lat, garden.lon, 285, 4), // no photo: the south east corner from the garden
];
