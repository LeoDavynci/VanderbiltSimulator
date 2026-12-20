// Where Esc and Back lead from each screen. Pure, so the rules can be unit tested.
export type Screen = "none" | "title" | "name" | "account" | "connecting" | "settings" | "character" | "map" | "credits" | "howto" | "suggest" | "npc" | "news";

/** Screens that sit on top of another screen (or the world) and hand back to it. */
export const isSubScreen = (s: Screen): boolean => s === "map" || s === "character" || s === "credits" || s === "howto";

/** Where a sub screen returns to, decided when it opens: the title, the game when it was opened from the world (M, a HUD button), else the settings panel. */
export function backTarget(opener: Screen, inTitle: boolean): Screen {
  if (inTitle) return "title";
  return opener === "none" ? "none" : "settings";
}

/** What one Esc press does on `screen`. Esc closes the screen you are on and never jumps to the settings panel unless you came from it. */
export function escapeTarget(screen: Screen, back: Screen): Screen {
  if (screen === "name" || screen === "suggest" || screen === "npc") return "title"; // open only from the title
  if (screen === "account") return "settings"; // opens only from the profile tab
  if (screen === "none") return "settings";
  if (screen === "settings") return "none";
  return back;
}
