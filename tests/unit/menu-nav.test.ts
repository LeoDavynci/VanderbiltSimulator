import { describe, expect, it } from "vitest";
import { backTarget, escapeTarget, isSubScreen } from "../../src/ui/menuNav";

describe("menu navigation", () => {
  it("returns to the game from a screen opened in the world", () => {
    for (const s of ["map", "character", "credits", "howto"] as const) {
      expect(isSubScreen(s)).toBe(true);
      const back = backTarget("none", false);
      expect(back).toBe("none");
      expect(escapeTarget(s, back)).toBe("none");
    }
  });
  it("returns to settings only when the screen was opened from settings", () => {
    expect(backTarget("settings", false)).toBe("settings");
    expect(escapeTarget("map", "settings")).toBe("settings");
  });
  it("returns to the title from the title's screens", () => {
    expect(backTarget("title", true)).toBe("title");
    expect(escapeTarget("howto", "title")).toBe("title");
    expect(escapeTarget("suggest", "settings")).toBe("title");
    expect(escapeTarget("npc", "settings")).toBe("title");
  });
  it("returns from the account forms to the settings panel", () => {
    expect(escapeTarget("account", "none")).toBe("settings");
  });
  it("still opens and closes settings with Esc", () => {
    expect(escapeTarget("none", "none")).toBe("settings");
    expect(escapeTarget("settings", "none")).toBe("none");
  });
  it("closes the first-time sport guide back to the game", () => {
    expect(escapeTarget("sport", "none")).toBe("none");
  });
});
