// Pure checks on what the player types in the suggestion form. The database enforces the same limits (supabase/migrations).
export interface SuggestionLimits { emailMax: number; buildingMax: number; messageMax: number }
export interface Suggestion { email: string; building: string; message: string }

/** The cleaned suggestion, or the sentence to show the player. */
export function suggestionInput(raw: Suggestion, limits: SuggestionLimits): { ok: true; value: Suggestion } | { ok: false; message: string } {
  const email = raw.email.trim().toLowerCase(), building = raw.building.trim(), message = raw.message.trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > limits.emailMax) return { ok: false, message: "Enter a valid email address." };
  if (!message) return { ok: false, message: "Write your idea or request." };
  if (message.length > limits.messageMax) return { ok: false, message: `Keep it under ${limits.messageMax} characters.` };
  if (building.length > limits.buildingMax) return { ok: false, message: "That building name is too long." };
  return { ok: true, value: { email, building, message } };
}
