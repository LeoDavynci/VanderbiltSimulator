import type { Report } from "../../shared/admin";
import { SUPABASE } from "../../shared/supabase";
// Only the dev server may show demo data: a built dashboard always asks the live relay, behind sign-in.
const origin =
  import.meta.env.VITE_ADMIN_API || (import.meta.env.DEV ? "" : "https://vandy-multiplayer.do-relay-experiment.workers.dev");
export const preview = !origin;
const auth = origin
  ? import("@supabase/supabase-js").then(
      ({ createClient }) =>
        createClient(SUPABASE.url, SUPABASE.key, {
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
export async function report(days: number, room: string): Promise<Report> {
  if (preview) return (await import("./demo")).demo(days, room);
  const token = (await (await auth)!.getSession()).data.session?.access_token;
  if (!token) throw Error("Sign in to continue.");
  const res = await fetch(origin + "/admin/report?days=" + days + "&room=" + encodeURIComponent(room), {
    headers: { Authorization: "Bearer " + token },
    cache: "no-store",
    signal: AbortSignal.timeout(12000),
  });
  if (!res.ok)
    throw Error(
      res.status === 403
        ? "This account does not have permission."
        : res.status === 401
          ? "Sign in to continue."
          : "Request failed. Try again.",
    );
  return res.json();
}
