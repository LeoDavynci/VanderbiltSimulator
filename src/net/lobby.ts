// Lobby helpers with no engine imports: how full a room is, and how big the crowd should be with other players around.
import { parseStatus, type Status } from "./protocol";

/** Every room there is. The relay refuses any other name, so nobody can open rooms of their own on it. A test checks each interior's networkRoom is here. */
export const ROOMS: readonly string[] = ["lobby", "featheringill-hall", "k1-speed"];

/** http(s) address of the status endpoint that sits next to the relay's ws(s) address. */
export const statusUrl = (wsUrl: string, room: string): string => `${wsUrl.replace(/^ws/, "http").replace(/\/ws$/, "/status")}?room=${encodeURIComponent(room)}`;

/** Distinguishes explicit quota errors from an unavailable relay. */
export async function fetchStatus(wsUrl: string, room: string, get: typeof fetch = fetch, timeoutMs = 3000): Promise<Status | "quota" | null> {
  try {
    const r = await get(statusUrl(wsUrl, room), { signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
    if (r.ok) return parseStatus(await r.json());
    if (r.status === 429 && r.headers.get("content-type")?.includes("application/json")) {
      const body: unknown = await r.json();
      return body && typeof body === "object" && "error" in body && body.error === "quota" ? "quota" : null;
    }
    if (/\b(?:error\s+1027|daily request limit exceeded for Cloudflare Workers)\b/i.test(await r.text())) return "quota";
    return null;
  } catch { return null; }
}

export const isFull = (s: Status): boolean => s.online >= s.max;

/** Multiplier on the crowd size with `others` other players in the room: each takes `step` off, never below `min`. */
export const npcScale = (others: number, base: number, step: number, min: number): number => Math.max(min, base - step * Math.max(0, others));
