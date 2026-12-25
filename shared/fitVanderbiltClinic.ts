// The Vanderbilt Clinic (1988): two low brick pavilions with cut corners on two roof levels around a light court. The street-level entry,
// links and unloading lane stay in fitMedicalDrive.ts. Plan and levels: 0.5 m USGS roof heights. Skins: Google Earth 3D dated 10/12/2025.
import type { Volume, WallBand } from "./buildingSpecs";
import { box, planVolume, type Plan } from "./wallBands";

const brick: Partial<Volume> = { facade: "brick_mcn_plain", roofColor: "mcguginRust" };
// Both levels are cut at u = -813 so that the light court stays open.
// The north edge runs 1.2 m into the hospital, whose grid is turned a tenth of a degree, so that no slit of daylight is left between them.
const lowerNorth: Plan = [[-765.8, 149], [-765.8, 196], [-767, 196], [-772.5, 201.5], [-813, 201.5], [-813, 168], [-808, 168], [-808, 159], [-813, 159], [-813, 129.5], [-792, 129.5], [-785.5, 136], [-785.5, 149]];
const lowerSouth: Plan = [[-813, 129.5], [-813, 159], [-818, 159], [-818, 168], [-813, 168], [-813, 201.5], [-825.5, 201.5], [-852, 175.5], [-857.5, 169], [-870, 169], [-870, 149], [-828, 149], [-828, 136.5], [-821, 129.5]];
const upperNorth: Plan = [[-782, 155], [-782, 190], [-789, 196.6], [-813, 196.6], [-813, 168], [-808, 168], [-808, 159], [-813, 159], [-813, 155]];
const upperSouth: Plan = [[-813, 155], [-813, 159], [-818, 159], [-818, 168], [-813, 168], [-813, 196.6], [-820, 196.6], [-846, 170], [-871, 169], [-871, 151], [-859, 151], [-855, 155]];

export const CLINIC_VOLUMES: Volume[] = [
  planVolume(lowerNorth, 17.6, brick),
  planVolume(lowerSouth, 17.6, brick),
  planVolume(upperNorth, 21.6, { ...brick, y0: 17.6 }),
  planVolume(upperSouth, 21.6, { ...brick, y0: 17.6 }),
  box([-791.5, -782], [155, 171.6], 26, { ...brick, y0: 17.6 }),
  // Metal stair shaft against the hospital's care tower.
  box([-782, -767], [152.1, 171.6], 49.8, { solidWall: "medSilver" }),
  // South pavilion.
  planVolume([[-870, 149], [-870, 195.6], [-899, 195.6], [-911, 184], [-911, 157], [-903, 149]], 13.4, brick),
  planVolume([[-870, 149], [-870, 155], [-898, 155], [-905, 162], [-903, 149]], 17.6, { ...brick, y0: 13.4 }),
  planVolume([[-870, 155], [-870, 181], [-879, 191.5], [-898, 191.5], [-905, 184.5], [-905, 162], [-898, 155]], 22.6, { ...brick, y0: 13.4 }),
  box([-901, -876], [179, 187], 24.8, { y0: 22.6, solidWall: "medPlant" }),
  // Low blocks on the research side.
  box([-777.4, -759.2], [128.7, 133.9], 7.6, brick),
  box([-785.2, -767], [133.9, 148.2], 9.6, brick),
  box([-767, -735.8], [135.2, 148.2], 9.9, brick),
  box([-785.2, -735.8], [148.2, 152.1], 16.5, brick),
];
export const CLINIC_BANDS: WallBand[] = [
  // Shopfront glass under the awning, between the piers.
  { path: [[-775.6, 201.5], [-820, 201.5]], y: [0.95], h: 2.7, glass: "dark", frame: "iron", pitch: 1.7, rails: [2.1], bays: { width: 5.4, every: 7.4 } },
  { path: [[-767, 196], [-772.5, 201.5]], y: [5.86, 10.14, 14.42], h: 1.97, glass: "bronze", frame: "iron", pitch: 1.5 },
  { path: [[-782, 190], [-789, 196.6], [-820, 196.6], [-846, 170]], y: [18.7], h: 1.5, glass: "bronze", frame: "iron", pitch: 1.5 },
  { path: [[-879, 191.5], [-898, 191.5], [-905, 184.5], [-905, 162], [-898, 155]], y: [14.4, 18.6], h: 1.8, glass: "bronze", frame: "iron", pitch: 1.5 },
  { path: [[-899, 195.6], [-911, 184], [-911, 157], [-903, 149], [-828, 149]], y: [5.86, 10.14], h: 1.8, glass: "bronze", frame: "iron", pitch: 1.6 },
  { path: [[-828, 136.5], [-821, 129.5], [-792, 129.5], [-785.5, 136]], y: [5.86, 10.14, 14.42], h: 1.8, glass: "bronze", frame: "iron", pitch: 1.6 },
];
