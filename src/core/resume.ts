// Where a player picks up again. Pure: no engine, no storage.
import { CONFIG } from "./config";

export interface Spot { x: number; y: number; z: number }

/** The spot if it is a real place: finite numbers, inside the world, and not the 0,0,0 that older saves hold for "none". */
export function usableSpot(p: unknown): Spot | null {
  const s = p as Partial<Spot> | null | undefined;
  if (!s || typeof s !== "object") return null;
  const { x, y, z } = s;
  if (typeof x !== "number" || typeof y !== "number" || typeof z !== "number" || ![x, y, z].every(Number.isFinite)) return null;
  if (Math.abs(x) > CONFIG.resume.maxM || Math.abs(z) > CONFIG.resume.maxM || Math.abs(y) > CONFIG.resume.maxM) return null;
  return x === 0 && y === 0 && z === 0 ? null : { x, y, z };
}

/** The account's spot is the default; this browser's is used when the account has none (a guest, or a first sign in). */
export function chooseSpot(account: unknown, local: unknown): Spot | null {
  return usableSpot(account) ?? usableSpot(local);
}

/** Whether the player has moved far enough from the last spot sent to the account to be worth another write. */
export function movedEnough(from: Spot | null, to: Spot): boolean {
  return !from || Math.hypot(to.x - from.x, to.z - from.z) >= CONFIG.resume.minMoveM;
}
