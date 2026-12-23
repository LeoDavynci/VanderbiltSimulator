import { SUPABASE } from "../../shared/supabase";
import { cleanName } from "../../src/net/protocol";

/** True when Supabase says the login token belongs to an admin account (app_metadata.admin, which a user cannot edit). */
export async function isAdmin(token: string, send: typeof fetch = fetch): Promise<boolean> {
  try {
    const r = await send(`${SUPABASE.url}/auth/v1/user`, { headers: { apikey: SUPABASE.key, authorization: `Bearer ${token}` } });
    const user = r.ok ? (await r.json() as { app_metadata?: { admin?: unknown } }) : null;
    return user?.app_metadata?.admin === true;
  } catch {
    return false;
  }
}

/** Keep a signed in runner's race time in Supabase, which checks the token. Best effort: the room's board does not wait for it. */
export async function logRace(token: string, route: string, sec: number, send: typeof fetch = fetch): Promise<void> {
  try {
    await send(`${SUPABASE.url}/rest/v1/rpc/log_race`, {
      method: "POST", headers: { apikey: SUPABASE.key, authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ route, sec }),
    });
  } catch { /* history only */ }
}

/** Keep a signed-in player's sport score in Supabase's history. Like logRace, a failure only loses history. */
export async function logScore(token: string, game: "basketball" | "fieldgoal" | "discgolf", score: number, send: typeof fetch = fetch): Promise<void> {
  try {
    await send(`${SUPABASE.url}/rest/v1/rpc/log_score`, {
      method: "POST", headers: { apikey: SUPABASE.key, authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ game, score }),
    });
  } catch { /* history only */ }
}

/** The account id a login token claims to be for. Not proof: only Supabase checks the token, so act on it after logChat has accepted the same token. */
export function accountOf(token: string): string {
  try {
    const { sub } = JSON.parse(atob(token.split(".")[1]!.replace(/-/g, "+").replace(/_/g, "/"))) as { sub?: unknown };
    return typeof sub === "string" ? sub : "";
  } catch { return ""; }
}

/** Record a chat line under the sender's account; Supabase checks the login token. Returns the account's name, or null when the line must not be shown. */
export async function logChat(token: string, message: string, send: typeof fetch = fetch): Promise<string | null> {
  try {
    const r = await send(`${SUPABASE.url}/rest/v1/rpc/log_chat`, {
      method: "POST", headers: { apikey: SUPABASE.key, authorization: `Bearer ${token}`, "content-type": "application/json" }, body: JSON.stringify({ message }),
    });
    const name: unknown = r.ok ? await r.json() : null;
    return typeof name === "string" ? cleanName(name) : null;
  } catch {
    return null; // not recorded means not shown
  }
}
