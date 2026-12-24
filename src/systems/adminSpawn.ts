import { CONFIG } from "../core/config";
import type { RideModel } from "../player/rideFit";
import type { CarKind } from "../world/vehicleMeshes";

// What an admin can spawn from the settings, and where each one goes. Cars and bikes are only on the admin's own screen until
// driven; helicopters and the FSAE car are the shared ones, fetched over.

export type SpawnId = CarKind | Exclude<RideModel, "bike" | "scooter"> | "fsae" | "helicopter";

export const SPAWN_ROWS: readonly (readonly [string, readonly (readonly [SpawnId, string])[]])[] = [
  ["Cars", [["sedan", "Sedan"], ["hatch", "Hatchback"], ["suv", "SUV"]]],
  ["More cars", [["pickup", "Pickup"], ["van", "Van"], ["shuttle", "Shuttle"]]],
  ["Bikes", [["roadBike", "Road"], ["mountainBike", "Mountain"], ["cruiser", "Cruiser"], ["bmx", "BMX"]]],
  ["Scooters", [["kickScooter", "Kick"], ["trailScooter", "Off-road"], ["onewheel", "Onewheel"]]],
  ["Special", [["fsae", "FSAE car"], ["helicopter", "Helicopter"]]],
];

export interface SpawnTargets {
  traffic: { spawn(kind: CarKind, x: number, z: number, yaw: number): boolean; bringFsae(x: number, z: number, yaw: number): boolean };
  rides: { spawn(model: RideModel): boolean };
  helicopter: { bring(x: number, z: number, yaw: number): boolean };
}

/** Put it just ahead of the player, who faces (yaw). False when that one is in use. */
export function adminSpawn(id: SpawnId, p: { x: number; z: number; yaw: number }, t: SpawnTargets): boolean {
  const d = CONFIG.adminSpawnAhead, x = p.x + Math.sin(p.yaw) * d, z = p.z + Math.cos(p.yaw) * d;
  switch (id) {
    case "helicopter": return t.helicopter.bring(x, z, p.yaw);
    case "fsae": return t.traffic.bringFsae(x, z, p.yaw);
    case "roadBike": case "mountainBike": case "cruiser": case "bmx": case "kickScooter": case "trailScooter": case "onewheel": return t.rides.spawn(id);
    default: return t.traffic.spawn(id, x, z, p.yaw);
  }
}
