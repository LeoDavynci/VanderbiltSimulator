import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../core/config";

export interface FurnitureSeat {
  x: number;
  y: number;
  z: number;
  yaw: number;
  height: number;
  /** Keep private seats available to the player without spawning ambient students. */
  playerOnly?: boolean;
  /** A moving seat supplies its current sidewalk exit and, for pedal seats, crank angle. */
  tour?: { id: number; exit: { x: number; y: number; z: number }; crank?: number };
  /** One of thousands: the people in it are drawn by standCrowd.ts, not one by one. */
  crowd?: boolean;
  kind: "bench" | "chair" | "toilet";
  /** For a seat that is more than a seat: what E says, and how far off it works, with nothing checked in between. */
  ride?: { name: "Kevin" | "Sir Loin"; prompt: string; reach: number };
  /** A laptop on the table in front: meters ahead of the seat to its middle, and the height of the tabletop above the seat's floor. */
  laptop?: { ahead: number; top: number };
}

/** How good a seat is to sit in, lower is better: meters away plus a penalty for being off to the side of or behind where the player faces (yaw). */
export function seatScore(seat: { x: number; z: number }, p: { x: number; z: number; yaw: number }, aimWeight: number = CONFIG.furniture.aimWeight): number {
  const dx = seat.x - p.x, dz = seat.z - p.z, dist = Math.hypot(dx, dz);
  return dist > 0 ? dist + aimWeight * (1 - (dx * Math.sin(p.yaw) + dz * Math.cos(p.yaw)) / dist) : 0;
}

/** A seat at a table. A steady share of them get a laptop, and those are kept free for the player. */
export function tableSeat(seat: FurnitureSeat, ahead: number, top: number, share: number = CONFIG.laptop.share): FurnitureSeat {
  const n = Math.sin(seat.x * 12.9898 + seat.y * 37.719 + seat.z * 78.233) * 43758.5453;
  return n - Math.floor(n) < share ? { ...seat, laptop: { ahead, top }, playerOnly: true } : seat;
}

/** Register the seat alongside the geometry, at the same floor elevation and facing. */
export function gridSeat(grid: number, u: number, w: number, y: number, du: number, dw: number, height: number, kind: FurnitureSeat["kind"] = "chair"): FurnitureSeat {
  const [x, z] = gridPoint(grid, u, w);
  const [dx, dz] = gridPoint(grid, du, dw);
  return { x, y, z, yaw: Math.atan2(dx, dz), height, kind };
}

export function benchSeats(base: Omit<FurnitureSeat, "kind" | "height">, height: number): FurnitureSeat[] {
  const offset = CONFIG.furniture.benchSlot;
  const dx = Math.cos(base.yaw) * offset, dz = -Math.sin(base.yaw) * offset;
  return [
    { ...base, x: base.x - dx, z: base.z - dz, height, kind: "bench" },
    { ...base, x: base.x + dx, z: base.z + dz, height, kind: "bench" },
  ];
}

type Position = Pick<FurnitureSeat, "x" | "y" | "z">;

export function sameSeat(a: Position, b: Position): boolean {
  return Math.abs(a.y - b.y) < CONFIG.furniture.floorTolerance
    && Math.hypot(a.x - b.x, a.z - b.z) < CONFIG.furniture.occupiedRadius;
}
