import { SUPABASE } from "../../shared/supabase";
import { uuid, type LiveDot, type Report } from "../../shared/admin";
import type { Env } from "./worker";

export async function rpc<T>(env: Env, name: string, args: object): Promise<T> {
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw Error("Disabled");
  const res = await fetch(SUPABASE.url + "/rest/v1/rpc/ops_" + name, {
    method: "POST",
    headers: {
      apikey: key,
      // Only legacy service-role keys are JWTs.
      ...(key.startsWith("sb_secret_") ? {} : { authorization: "Bearer " + key }),
      "content-type": "application/json",
    },
    body: JSON.stringify(args),
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) throw Error("Storage unavailable");
  const data = await res.text();
  return (data ? JSON.parse(data) : null) as T;
}
export async function identity(token: string) {
  if (!token || token.length > 8192) return null;
  const r = await fetch(SUPABASE.url + "/auth/v1/user", {
    headers: { apikey: SUPABASE.key, authorization: "Bearer " + token },
    signal: AbortSignal.timeout(4000),
  });
  if (!r.ok) return null;
  const user = await r.json<{ id: string; app_metadata?: { dashboard_role?: string } }>();
  return uuid.test(user.id) ? user : null;
}
export const internal = (env: Env, room: string, body?: object, query = "") =>
  env.ROOM.get(env.ROOM.idFromName(room)).fetch(
    "https://room/internal" + query,
    body ? { method: "POST", body: JSON.stringify(body) } : {},
  );
export const hub = "!presence";
type Snapshot = Record<string, string[]>;
type LiveSnapshot = { rooms: Snapshot; dots: LiveDot[] };
function cleanDots(raw: unknown, room: string): LiveDot[] {
  if (!Array.isArray(raw)) return [];
  const out: LiveDot[] = [];
  for (const d of raw.slice(0, 255)) {
    if (!d || typeof d !== "object") continue;
    const { id, name, x, z, guest, ride } = d as Partial<LiveDot>;
    if (
      typeof x !== "number" ||
      typeof z !== "number" ||
      !Number.isFinite(x) ||
      !Number.isFinite(z) ||
      Math.abs(x) > 3000 ||
      Math.abs(z) > 3000
    )
      continue;
    const r = ride === 1 || ride === 2 || ride === 3 ? ride : 0;
    out.push({ id: Number.isInteger(id) ? id! : 0, name: typeof name === "string" ? name.slice(0, 40) : "", x: Math.round(x), z: Math.round(z), room, guest: guest === true, ride: r });
  }
  return out;
}
// Only the private registry object handles presence. No connection IDs or live coordinates are written to storage.
export class Registry {
  private rooms = new Map<string, { ids: string[]; dots: LiveDot[]; at: number }>();
  async handle(req: Request, env: Env) {
    const now = Date.now();
    for (const [key, row] of this.rooms) if (now - row.at > 60000) this.rooms.delete(key);
    if (req.method === "GET") {
      const rooms = Object.fromEntries([...this.rooms].map(([k, v]) => [k, v.ids]));
      if (new URL(req.url).searchParams.get("dots") === "1") {
        const dots = [...this.rooms.values()].flatMap((v) => v.dots);
        return Response.json({ rooms, dots } satisfies LiveSnapshot);
      }
      return Response.json(rooms);
    }
    const body = await req.json<{ room: string; ids: string[]; dots?: unknown }>();
    const { room, ids } = body;
    if (ids.length) this.rooms.set(room, { ids, dots: cleanDots(body.dots, room), at: now });
    else this.rooms.delete(room);
    const all = new Set([...this.rooms.values()].flatMap((r) => r.ids));
    await Promise.all([
      rpc(env, "peak", { place: "", n: all.size }),
      rpc(env, "peak", { place: room === "lobby" ? "lobby" : "indoors", n: new Set(ids).size }),
    ]);
    return new Response(null, { status: 204 });
  }
}
/** The dashboard's one route, read only, for accounts marked Owner. */
export async function admin(req: Request, env: Env) {
  if (!env.ADMIN_ORIGIN || !env.SUPABASE_SERVICE_ROLE_KEY) return new Response(null, { status: 503 });
  if (req.headers.get("Origin") !== env.ADMIN_ORIGIN) return new Response(null, { status: 403 });
  const headers = {
    "Access-Control-Allow-Origin": env.ADMIN_ORIGIN,
    "Access-Control-Allow-Headers": "Authorization",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Cache-Control": "no-store",
    Vary: "Origin",
  };
  const reply = (status: number, body: object = {}) => Response.json(body, { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { headers, status: 204 });
  try {
    const user = await identity(req.headers.get("Authorization")?.match(/^Bearer (\S+)$/)?.[1] || "");
    if (!user) return reply(401);
    if (user.app_metadata?.dashboard_role !== "Owner") return reply(403);
    const url = new URL(req.url);
    if (url.pathname !== "/admin/report" || req.method !== "GET") return reply(404);
    const period = Number(url.searchParams.get("days")),
      place = url.searchParams.get("room") || "";
    if (![1, 7, 30].includes(period) || !/^[\w-]{0,32}$/.test(place)) return reply(400);
    const stored = place && place !== "lobby" ? "indoors" : place;
    const [data, snapshot, log, chat] = await Promise.all([
      rpc<Report>(env, "report", { period, place: stored }),
      internal(env, hub, undefined, "?dots=1").then((r) => r.json<LiveSnapshot>()),
      // Its own migration: without it the rest of the report still loads.
      rpc<Report["log"]>(env, "sessions", { period, place: stored }).catch(() => null),
      rpc<Report["chat"]>(env, "chat", { period }).catch(() => null),
    ]);
    const live = snapshot.rooms;
    const ids = [
      ...new Set(place ? (Object.hasOwn(live, place) ? live[place] : []) : Object.values(live).flat()),
    ];
    const dots = place ? snapshot.dots.filter((d) => d.room === place) : snapshot.dots;
    return reply(200, {
      ...data,
      at: new Date().toISOString(),
      rooms: Object.keys(live),
      counts: Object.fromEntries(Object.entries(live).map(([k, v]) => [k, new Set(v).size])),
      online: ids.filter((i) => uuid.test(i)),
      guests: ids.filter((i) => !uuid.test(i)),
      live: dots,
      log,
      chat,
    });
  } catch {
    return reply(503);
  }
}
