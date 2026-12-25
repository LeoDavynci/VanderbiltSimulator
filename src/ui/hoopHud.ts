import type { EventBus } from "../core/events";
import { el } from "./dom";
import { createSportBar, setSportText, sportButton } from "./sportBar";

/** The basketball bar on top of the hotbar: stop, how the shot went, and the score. */
export function addHoopHud(events: EventBus, dock: HTMLElement): void {
  const bar = createSportBar(dock, "u-hoop-bar");
  sportButton(bar.left, "KeyL", "L", "Stop");
  const hint = el("div", "u-disc-text", "", bar.mid);
  events.on("hoopView", ({ view: v }) => {
    bar.root.hidden = !v;
    if (!v) return;
    bar.root.dataset.tone = v.tone;
    setSportText(bar.title, v.title);
    setSportText(hint, v.hint);
    setSportText(bar.score, `${v.score}`);
    setSportText(bar.meta, v.best ? `Best ${v.best}` : "Score");
    setSportText(bar.text, v.text);
  });
}
