// Pure: what is going on around campus, from the clock alone, so everyone in a room finds the same thing in the same place without a message being sent.
import { CONFIG } from "../core/config";
import { isPartyNight } from "./campusSchedule";
import { rand01 } from "./streetProps";

const E = CONFIG.campusEvents;
export type EventKind = "clubs" | "singers" | "truck" | "squirrels" | "clown";
export interface CampusEvent { id: number; kind: EventKind; venue: number }
/** What someone at an event is doing. */
export type Role = "perform" | "watch" | "queue" | "mingle" | "work";
export interface StageSpot { x: number; z: number; yaw: number; role: Role }

/** The event on at a wall clock time (seconds since 1970) and campus hour, or null in the gap between two and when nothing suits the hour. */
export function eventAt(unixSec: number, hour: number): CampusEvent | null {
  const id = Math.floor(unixSec / E.everySec);
  if (unixSec - id * E.everySec > E.lastSec) return null;
  const kinds = (Object.keys(E.hours) as EventKind[]).filter((k) => E.hours[k].some(([a, b]) => hour >= a && hour < b));
  if (!kinds.length) return null;
  return { id, kind: kinds[Math.floor(rand01(E.seed, id) * kinds.length)]!, venue: Math.floor(rand01(E.seed + 1, id) * E.venues.length) };
}

/** Where people stand around (x, z), facing yaw: local x is to the right, z ahead. */
export function stageSpots(kind: EventKind, x: number, z: number, yaw: number): StageSpot[] {
  const s = Math.sin(yaw), c = Math.cos(yaw), out: StageSpot[] = [];
  const put = (lx: number, lz: number, turn: number, role: Role): void => { out.push({ x: x + c * lx + s * lz, z: z - s * lx + c * lz, yaw: yaw + turn, role }); };
  const arc = (n: number, r: number, spread: number, inward: boolean, role: Role, off = 0): void => {
    for (let k = 0; k < n; k++) { const a = ((k + off) / Math.max(1, n - 1) - 0.5) * spread; put(Math.sin(a) * r, Math.cos(a) * r, inward ? a + Math.PI : a, role); }
  };
  if (kind === "singers") { arc(7, 1.9, 2.2, false, "perform"); arc(6, 5.2, 1.4, true, "watch"); arc(4, 6.4, 1.0, true, "watch"); }
  if (kind === "squirrels") arc(9, 4.6, Math.PI * 1.7, true, "watch");
  if (kind === "truck") for (let k = 0; k < 8; k++) put(k * 0.95 - 0.6 + Math.sin(k * 1.9) * 0.15, 2.4 + Math.cos(k * 2.3) * 0.2, k === 0 ? Math.PI : -Math.PI / 2, "queue");
  if (kind === "clubs") for (let t = -1; t <= 1; t++) { put(t * 3, -0.75, 0, "perform"); if (t !== 1) put(t * 3 + 0.4, 1.1, Math.PI, "mingle"); if (t === 0) put(-0.5, 1.2, Math.PI, "mingle"); }
  return out;
}

/** The houses with people out front tonight, picked from names by date, or none. day counts days, so a night keeps its houses past midnight. */
export function partyHouses(names: readonly string[], day: number, hour: number, weekday: number): string[] {
  if (!isPartyNight(hour, weekday) || !(hour >= E.party.from || hour < E.party.to)) return [];
  const night = hour < 12 ? day - 1 : day;
  return names.map((n, i) => ({ n, r: rand01(E.seed + 2, night * 97 + i) })).sort((a, b) => a.r - b.r).slice(0, E.party.houses).map((q) => q.n);
}
/** People on the lawn of a party: loose rings either side of the front walk. */
export function partySpots(x: number, z: number, nx: number, nz: number): StageSpot[] {
  return Array.from({ length: E.party.guests }, (_, k) => {
    const side = k % 2 ? 1 : -1, cx = x + nx * 3.4 + nz * side * 2.4, cz = z + nz * 3.4 - nx * side * 2.4, a = (Math.floor(k / 2) * 2 * Math.PI) / Math.ceil(E.party.guests / 2);
    return { x: cx + Math.sin(a) * 0.95, z: cz + Math.cos(a) * 0.95, yaw: a + Math.PI, role: "mingle" as const };
  });
}
