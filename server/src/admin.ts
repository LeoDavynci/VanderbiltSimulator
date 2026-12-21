import { SUPABASE } from "../../shared/supabase";
import { roles, moderation, validCommand, type Command, type Role, type Report, uuid } from "../../shared/admin";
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
  const user = await r.json<{ id: string; app_metadata?: { dashboard_role?: Role } }>();
  return uuid.test(user.id) ? user : null;
}
export const internal = (env: Env, room: string, body?: object) =>
  env.ROOM.get(env.ROOM.idFromName(room)).fetch(
    "https://room/internal",
    body ? { method: "POST", body: JSON.stringify(body) } : {},
  );
export const hub = "!presence";
type Snapshot = Record<string, string[]>;
// Only the private registry object handles presence. No connection IDs are written to storage.
export class Registry {
  private rooms = new Map<string, { ids: string[]; at: number }>();
  async handle(req: Request, env: Env) {
    const now = Date.now();
    for (const [key, row] of this.rooms) if (now - row.at > 60000) this.rooms.delete(key);
    if (req.method === "GET")
      return Response.json(Object.fromEntries([...this.rooms].map(([k, v]) => [k, v.ids])));
    const { room, ids } = await req.json<{ room: string; ids: string[] }>();
    if (ids.length) this.rooms.set(room, { ids, at: now });
    else this.rooms.delete(room);
    const all = new Set([...this.rooms.values()].flatMap((r) => r.ids));
    await Promise.all([
      rpc(env, "peak", { place: "", n: all.size }),
      rpc(env, "peak", { place: room === "lobby" ? "lobby" : "indoors", n: new Set(ids).size }),
    ]);
    return new Response(null, { status: 204 });
  }
}
export async function admin(req: Request, env: Env) {
  if (!env.ADMIN_ORIGIN || !env.SUPABASE_SERVICE_ROLE_KEY) return new Response(null, { status: 503 });
  if (req.headers.get("Origin") !== env.ADMIN_ORIGIN) return new Response(null, { status: 403 });
  const headers = {
    "Access-Control-Allow-Origin": env.ADMIN_ORIGIN,
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Cache-Control": "no-store",
    Vary: "Origin",
  };
  const reply = (status: number, body: object = {}) => Response.json(body, { status, headers });
  if (req.method === "OPTIONS") return new Response(null, { headers, status: 204 });
  try {
    const user = await identity(req.headers.get("Authorization")?.match(/^Bearer (\S+)$/)?.[1] || "");
    if (!user) return reply(401);
    const role = user.app_metadata?.dashboard_role;
    if (!role || !roles.includes(role)) return reply(403);
    const url = new URL(req.url);
    const snapshot = async () => (await internal(env, hub)).json<Snapshot>();
    if (url.pathname === "/admin/report" && req.method === "GET") {
      const period = Number(url.searchParams.get("days")),
        place = url.searchParams.get("room") || "";
      if (![1, 7, 30].includes(period) || !/^[\w-]{0,32}$/.test(place)) return reply(400);
      const [data, live] = await Promise.all([
        rpc<Report>(env, "report", {
          access_level: role,
          period,
          place: place && place !== "lobby" ? "indoors" : place,
        }),
        snapshot(),
      ]);
      const ids = [
        ...new Set(place ? (Object.hasOwn(live, place) ? live[place] : []) : Object.values(live).flat()),
      ];
      const online = ids.filter((i) => uuid.test(i)),
        guests = ids.filter((i) => !uuid.test(i));
      if (role === "Analyst") {
        online.fill("");
        guests.fill("");
        data.players = [];
        data.chat = [];
        data.audit = [];
      }
      return reply(200, {
        ...data,
        at: new Date().toISOString(),
        role,
        rooms: Object.keys(live),
        counts: Object.fromEntries(Object.entries(live).map(([k, v]) => [k, new Set(v).size])),
        online,
        guests,
      });
    }
    if (url.pathname !== "/admin/command" || req.method !== "POST") return reply(404);
    const c = await req.json<Command>().catch(() => null);
    if (!c || !validCommand(c, role)) return reply(403);
    const live = await snapshot();
    const mod = moderation.some((a) => a === c.action);
    const targets = Object.keys(live).filter((k) => (mod ? live[k].includes(c.target) : k === c.target));
    if (!(await rpc(env, "begin", { cmd: c, operator_id: user.id }))) return reply(409);
    let status = "rejected";
    try {
      if (targets.length) {
        const results = await Promise.all(targets.map((k) => internal(env, k, { command: c })));
        if (results.every((r) => r.ok)) status = "confirmed";
      } else if (mod && uuid.test(c.target) && c.action !== "Kick") status = "confirmed";
    } catch {
      status = "timed out";
    }
    await rpc(env, "finish", { request_id: c.id, outcome: status });
    return reply(200, { status });
  } catch {
    return reply(503);
  }
}
