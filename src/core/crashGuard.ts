import type { SaveData } from "./save";

const KEY = "vandy-running";
type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** Keeps a note while the page is on screen. True if the last visit left its note behind: the browser killed that page, which on a phone means it ran out of memory. */
export function crashedLastTime(store: Store = localStorage, page: Document = document, win: Window = window): boolean {
  try {
    const crashed = store.getItem(KEY) !== null;
    const note = (): void => { try { if (page.hidden) store.removeItem(KEY); else store.setItem(KEY, "1"); } catch { /* a full store only costs the note */ } };
    note();
    page.addEventListener("visibilitychange", note);
    win.addEventListener("pagehide", () => store.removeItem(KEY));
    return crashed;
  } catch {
    return false; // no storage in this browser
  }
}

/** Back to the automatic graphics settings. False if nothing had been chosen. */
export function resetGraphics(settings: SaveData["settings"]): boolean {
  const chosen = [settings.style, settings.quality, settings.renderDistance, settings.resolution].some((v) => v !== undefined);
  delete settings.quality;
  delete settings.style;
  delete settings.adminStyle;
  delete settings.renderDistance;
  delete settings.resolution;
  return chosen;
}
