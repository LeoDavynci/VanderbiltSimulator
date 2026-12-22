// Sends a title screen suggestion to Supabase through the add_suggestion function, with a plain request so the library is not loaded.
import { suggestionInput, type Suggestion } from "../../shared/suggestionInput";
import { CONFIG } from "./config";

export type SuggestionResult = { ok: true } | { ok: false; message: string };

export async function sendSuggestion(raw: Suggestion, post: typeof fetch = fetch): Promise<SuggestionResult> {
  const checked = suggestionInput(raw, CONFIG.suggestion);
  if (!checked.ok) return checked;
  const { url, key } = CONFIG.account, { email, building, message } = checked.value;
  try {
    const res = await post(`${url}/rest/v1/rpc/add_suggestion`, {
      method: "POST",
      headers: { apikey: key, "Content-Type": "application/json" },
      body: JSON.stringify({ email, building, message }),
    });
    if (res.ok) return { ok: true };
    return { ok: false, message: (await res.text()).includes("too many") ? "You have sent a lot today. Try again tomorrow." : "Could not send that. Try again later." };
  } catch {
    return { ok: false, message: "Could not reach the server. Try again later." };
  }
}
