// Riding along: who may sit with whom, and where the passenger sits. Pure, no engine imports.
import type { RideCode } from "./protocol";

/** Passengers each ride takes besides the driver, by ride code: nobody on foot, one pillion on a scooter or bike, three in a car, nobody on a onewheel. */
export const SEATS: readonly number[] = [0, 1, 1, 3, 0];

/** Metres behind the driver's spot, by ride code. A car passenger is hidden inside, so the spot does not matter. */
export const SEAT_BACK: readonly number[] = [0, 0.5, 0.55, 0, 0];

/** Whether another passenger fits on a ride, given how many already sit on it. */
export const hasRoom = (ride: RideCode, seated: number): boolean => seated < (SEATS[ride] ?? 0);

/** Where a passenger sits on a ride at (x, z) heading yaw: straight behind the driver. */
export const seatSpot = (x: number, z: number, yaw: number, ride: RideCode): { x: number; z: number } => ({ x: x - Math.sin(yaw) * (SEAT_BACK[ride] ?? 0), z: z - Math.cos(yaw) * (SEAT_BACK[ride] ?? 0) });
