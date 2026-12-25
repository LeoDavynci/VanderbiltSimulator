import type { EventBus } from "../core/events";
import { el } from "./dom";
import { createSportBar, setSportText, sportButton } from "./sportBar";

/** The volleyball and spikeball bar on top of the hotbar: stop, what to do now over the serve meter, and the score. */
export function addVolleyHud(events: EventBus, dock: HTMLElement): void {
  const bar = createSportBar(dock, "u-volley-bar");
  sportButton(bar.left, "KeyL", "L", "Stop");
  const hint = el("div", "u-disc-text", "", bar.mid);
  const meter = el("div", "u-disc-bar", "", bar.mid);
  meter.setAttribute("aria-hidden", "true");
  const track = el("div", "u-volley-track", "", meter);
  const zone = el("div", "u-volley-zone", "", track);
  const fill = el("div", "u-volley-fill", "", track);
  setSportText(bar.meta, "You : Them");
  events.on("volleyView", ({ view: v }) => {
    bar.root.hidden = !v;
    if (!v) return;
    bar.root.dataset.tone = v.tone;
    bar.root.classList.toggle("live", v.power !== null);
    meter.hidden = v.power === null; // the meter takes the hint's line, so the bar keeps its height
    hint.hidden = v.power !== null;
    fill.style.width = `${((v.power ?? 0) * 100).toFixed(1)}%`;
    zone.hidden = !v.zone;
    if (v.zone) {
      zone.style.left = `${(v.zone.from * 100).toFixed(1)}%`;
      zone.style.width = `${((v.zone.to - v.zone.from) * 100).toFixed(1)}%`;
    }
    setSportText(bar.title, v.title);
    setSportText(hint, v.hint);
    setSportText(bar.score, `${v.you} : ${v.them}`);
    setSportText(bar.text, v.text);
  });
}
