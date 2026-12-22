import type { EventBus } from "../core/events";
import { el, uiRoot } from "./dom";

/** The running clock at the top of the screen, with restart and cancel (tappable on a phone, keys on a laptop). */
export function addRaceHud(events: EventBus): void {
  const root = el("div", "u-panel u-race", "", uiRoot());
  const time = el("div", "u-race-time", "", root), text = el("div", "u-race-text", "", root), row = el("div", "u-race-row", "", root);
  for (const [code, key, label] of [["KeyK", "K", "Restart"], ["KeyL", "L", "Cancel"]] as const) {
    const b = el("button", "u-btn", "", row);
    el("kbd", "", key, b);
    b.append(label);
    b.onpointerdown = (e) => e.stopPropagation();
    b.onclick = () => {
      window.dispatchEvent(new KeyboardEvent("keydown", { code }));
      window.dispatchEvent(new KeyboardEvent("keyup", { code }));
      b.blur();
    };
  }
  root.hidden = true;
  events.on("raceTimer", (t) => {
    root.hidden = !t.time;
    if (time.textContent !== t.time) time.textContent = t.time;
    if (text.textContent !== t.text) text.textContent = t.text;
  });
}
