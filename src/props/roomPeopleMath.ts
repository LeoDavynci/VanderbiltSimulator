// Pure: which seats in a room have a student sitting in them. No engine imports.
import { CONFIG } from "../core/config";
import { mulberry32 } from "./ambientMath";
import type { FurnitureSeat } from "./furnitureSeats";

const R = CONFIG.roomPeople;

/** A seat's identity: where it is, to a centimeter. */
export const seatKey = (s: Pick<FurnitureSeat, "x" | "y" | "z">): string => `${s.x.toFixed(2)},${s.y.toFixed(2)},${s.z.toFixed(2)}`;

/** A number in [0, 1) that is always the same for the same text. */
export function hash01(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  return mulberry32(h >>> 0)();
}

/** Whether someone is sitting in this seat: a fixed chance per seat (R.fill, or the stands' own), so the same seats are taken every visit. Toilets are never taken. */
export function taken(seat: FurnitureSeat): boolean {
  return !seat.playerOnly && seat.kind !== "toilet" && hash01(seatKey(seat)) < (seat.crowd ? CONFIG.arena.crowd.fill : R.fill);
}

/** The taken seats to draw now, stands left out: within rangeM of the player (and on their floor, within floorM up or down) and at least clearM from them, nearest first, at most max. */
export function seatsToShow(seats: readonly FurnitureSeat[], player: { x: number; y: number; z: number }): FurnitureSeat[] {
  return seats
    .filter((s) => !s.crowd)
    .map((s) => ({ s, d: Math.hypot(s.x - player.x, s.z - player.z) }))
    .filter(({ s, d }) => d >= R.clearM && d <= R.rangeM && Math.abs(s.y - player.y) <= R.floorM && taken(s))
    .sort((a, b) => a.d - b.d)
    .slice(0, R.max)
    .map((o) => o.s);
}
