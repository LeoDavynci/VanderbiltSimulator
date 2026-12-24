import { readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { dirname, join } from "node:path";
import { parseEnv } from "node:util";
import type { Audience } from "../shared/admin";
import type { Plugin } from "vite";
import { SUPABASE } from "../shared/supabase";

type Account = { id: string; last_sign_in_at?: string; user_metadata?: { name?: unknown } };
type Save = {
  user_id: string;
  time_played_sec: number;
  updated_at: string;
  webs_swung: number;
  discovered: string[];
  distance_m: number;
  golden_squirrels: number[];
};
const origin = "http://127.0.0.1:5180";

export async function readSaves(key: string, request = fetch) {
  const get = async (path: string) => {
    const r = await request(SUPABASE.url + path, {
      headers: { apikey: key, ...(key.startsWith("sb_secret_") ? {} : { authorization: "Bearer " + key }) },
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) {
      if (path === "/rest/v1/rpc/ops_audience" && r.status === 404 && (await r.json()).code === "PGRST202")
        return null;
      throw Error("Read failed");
    }
    return r.json();
  };
  async function pages<T>(load: (page: number) => Promise<T[]>) {
    const rows: T[] = [];
    for (let page = 0; ; page++) {
      const batch = await load(page);
      rows.push(...batch);
      if (batch.length < 100) return rows;
    }
  }
  const [audience, users, stats, lobby] = await Promise.all([
    get("/rest/v1/rpc/ops_audience")
      .then((value): Audience | null => {
        if (value === null) return null;
        if (!Array.isArray(value.windows) || value.windows.length !== 3) throw Error("Invalid counts");
        return value;
      })
      .catch(() => "unavailable" as const),
    pages<Account>(async (i) => (await get("/auth/v1/admin/users?page=" + (i + 1) + "&per_page=100")).users),
    pages<Save>((i) =>
      get(
        "/rest/v1/player_stats?select=user_id,time_played_sec,updated_at,webs_swung,discovered,distance_m,golden_squirrels&order=user_id&limit=100&offset=" +
          i * 100,
      ),
    ),
    request("https://vandy-multiplayer.do-relay-experiment.workers.dev/status?room=lobby", {
      signal: AbortSignal.timeout(4000),
      redirect: "error",
    })
      .then(async (r) => (r.ok ? (await r.json()).productionOnline : null))
      .catch(() => null),
  ]);
  const byId = new Map(stats.map((s) => [s.user_id, s]));
  const players = users.map((u) => {
    const s = byId.get(u.id),
      name = u.user_metadata?.name;
    return {
      id: u.id.slice(0, 8),
      name: typeof name === "string" && name.trim() ? name.trim() : "Unnamed player",
      login: u.last_sign_in_at ?? null,
      saved: s?.updated_at ?? null,
      lifetime: s?.time_played_sec ?? null,
      discoveries: s?.discovered.length ?? null,
      webs: s?.webs_swung ?? null,
      meters: s?.distance_m ?? null,
      squirrels: s?.golden_squirrels.length ?? null,
    };
  });
  return { audience, at: new Date().toISOString(), lobby: Number.isInteger(lobby) ? lobby : null, players };
}
export type SavedReport = Awaited<ReturnType<typeof readSaves>>;

export function localSaves(file: string): Plugin {
  return {
    name: "private-local-saves",
    apply: "serve",
    configureServer(server) {
      const key = parseEnv(readFileSync(file, "utf8")).SUPABASE_SERVICE_ROLE_KEY;
      if (!key) throw Error("Missing Supabase server key");
      const token = randomBytes(32).toString("hex");
      const launcher = join(dirname(file), "Open-dashboard.html");
      server.httpServer?.once("listening", () => {
        writeFileSync(
          launcher,
          `<!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>Open Vanderbilt Admin</title><a href="${origin}/#local=${token}">Open private dashboard</a><script>location.replace(document.links[0].href)</script>`,
          { mode: 0o600 },
        );
      });
      server.middlewares.use((req, res, next) => {
        if (req.url !== "/local/saves") return next();
        res.setHeader("Cache-Control", "private, no-store");
        if (
          req.headers.host !== "127.0.0.1:5180" ||
          req.socket.remoteAddress !== "127.0.0.1" ||
          req.method !== "POST" ||
          req.headers.origin !== origin ||
          req.headers.authorization !== "Bearer " + token
        ) {
          res.writeHead(403).end();
          return;
        }
        readSaves(key)
          .then((data) => {
            res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(data));
          })
          .catch(() => res.writeHead(503).end());
      });
    },
  };
}
