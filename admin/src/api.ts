import type { Command, Report, Role } from "../../shared/admin";
const origin = import.meta.env.VITE_ADMIN_API;
export const preview = !origin;
const auth = origin
  ? import("@supabase/supabase-js").then(
      ({ createClient }) =>
        createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY, {
          auth: { storageKey: "vandy-admin" },
        }).auth,
    )
  : null;
export async function login(email: string, password: string) {
  const result = await (await auth)!.signInWithPassword({ email, password });
  if (result.error) throw Error("Sign-in failed. Check your account details.");
}
export async function logout() {
  await (await auth)?.signOut({ scope: "local" });
}
async function request(path: string, body?: Command) {
  const token = (await (await auth)!.getSession()).data.session?.access_token;
  if (!token) throw Error("Sign in to continue.");
  const res = await fetch(origin + "/admin/" + path, {
    method: body ? "POST" : "GET",
    headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok)
    throw Error(
      res.status === 403
        ? "This account does not have permission."
        : res.status === 401
          ? "Sign in to continue."
          : "Request failed. Check the audit log before retrying.",
    );
  return res.json();
}
export async function report(role: Role, days: number, room: string): Promise<Report> {
  if (preview) return (await import("./demo")).demo(role, days, room);
  return request("report?days=" + days + "&room=" + encodeURIComponent(room));
}
export const send = (cmd: Command): Promise<{ status: string }> => request("command", cmd);
