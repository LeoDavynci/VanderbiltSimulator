// Pure: where a laptop stands in front of its seat, and where the camera goes to look straight at its screen.
import { CONFIG } from "../core/config";
import type { FurnitureSeat } from "./furnitureSeats";

const L = CONFIG.laptop, LEAN = (L.leanDeg * Math.PI) / 180;

export interface P3 { x: number; y: number; z: number }
/** Middle of the base on the tabletop. yaw points from the seat to the screen. */
export interface LaptopSpot extends P3 { yaw: number }

export function laptopSpot(seat: FurnitureSeat): LaptopSpot | null {
  if (!seat.laptop) return null;
  const { ahead, top } = seat.laptop;
  return { x: seat.x + Math.sin(seat.yaw) * ahead, y: seat.y + top, z: seat.z + Math.cos(seat.yaw) * ahead, yaw: seat.yaw };
}

/** A point on the lid: up along it from the hinge and out toward the user, in the laptop's own frame (y up, z away from the seat). */
export function onLid(up: number, out: number): { y: number; z: number } {
  return { y: L.base[1] + up * Math.cos(LEAN) + out * Math.sin(LEAN), z: L.base[2] / 2 + up * Math.sin(LEAN) - out * Math.cos(LEAN) };
}

/** The camera that fills the window with the screen (see fillH and fillW), and the middle of the screen it looks at. */
export function screenView(spot: LaptopSpot, aspect: number): { eye: P3; target: P3 } {
  const [w, h] = L.screen;
  const share = Math.min(L.fillH, (L.fillW * aspect * h) / w);
  const dist = h / 2 / Math.tan((L.fovDeg * Math.PI) / 360) / share;
  const at = (out: number): P3 => {
    const p = onLid(L.lid[1] / 2, out);
    return { x: spot.x + Math.sin(spot.yaw) * p.z, y: spot.y + p.y, z: spot.z + Math.cos(spot.yaw) * p.z };
  };
  return { eye: at(dist), target: at(0) };
}
