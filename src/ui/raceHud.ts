import type { EventBus } from "../core/events";
import { el } from "./dom";
import { createSportBar, setSportText, sportButton } from "./sportBar";

/** The track dash and daily speed run bar above the hotbar: cancel and restart, distance or status, and the running clock. */
export function addRaceHud(events: EventBus, dock: HTMLElement): void {
  const bar = createSportBar(dock, "u-race-bar");
  const hint = el("div", "u-disc-text", "", bar.mid);
  sportButton(bar.left, "KeyL", "L", "Cancel");
  sportButton(bar.left, "KeyK", "K", "Restart");
  setSportText(bar.meta, "Time");
  events.on("raceTimer", (t) => {
    bar.root.hidden = !t.time;
    if (!t.time) return;
    const [title = "", sub = ""] = t.text.split(/\s+·\s+/);
    setSportText(bar.title, title);
    setSportText(hint, sub);
    hint.hidden = !sub;
    setSportText(bar.score, t.time);
    setSportText(bar.meta, t.time.includes("s") || t.time.includes(":") ? "Time" : "Start");
  });
}
