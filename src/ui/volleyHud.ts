import type { EventBus } from "../core/events";
import { el } from "./dom";

/** The volleyball bar on top of the hotbar, like the disc golf one: stop, what to do now over the serve meter, and the score. */
export function addVolleyHud(events: EventBus, dock: HTMLElement): void {
  const root = el("div", "u-panel u-disc u-volley-bar", "", dock), stop = el("button", "u-btn", "", el("div", "u-disc-side", "", root)), mid = el("div", "u-disc-mid", "", root), title = el("div", "u-disc-title", "", mid), hint = el("div", "u-disc-text", "", mid);
  title.setAttribute("role", "status");
  const bar = el("div", "u-disc-bar", "", mid), track = el("div", "u-volley-track", "", bar), zone = el("div", "u-volley-zone", "", track), fill = el("div", "u-volley-fill", "", track);
  bar.setAttribute("aria-hidden", "true");
  const right = el("div", "u-disc-side right", "", root), tally = el("div", "u-disc-score", "", right), score = el("b", "", "", tally), text = el("div", "u-disc-text", "", right);
  el("span", "", "You : Them", tally);
  el("kbd", "", "L", stop);
  stop.append("Stop");
  stop.onpointerdown = (e) => e.stopPropagation();
  stop.onclick = () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyL" }));
    window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyL" }));
    stop.blur();
  };
  root.hidden = true;
  events.on("volleyView", ({ view: v }) => {
    root.hidden = !v;
    if (!v) return;
    root.dataset.tone = v.tone;
    root.classList.toggle("live", v.power !== null);
    bar.hidden = v.power === null; // the meter takes the hint's line, so the bar keeps its height
    hint.hidden = v.power !== null;
    fill.style.width = `${((v.power ?? 0) * 100).toFixed(1)}%`;
    zone.hidden = !v.zone;
    if (v.zone) { zone.style.left = `${(v.zone.from * 100).toFixed(1)}%`; zone.style.width = `${((v.zone.to - v.zone.from) * 100).toFixed(1)}%`; }
    for (const [node, words] of [[title, v.title], [hint, v.hint], [score, `${v.you} : ${v.them}`], [text, v.text]] as const) if (node.textContent !== words) node.textContent = words;
  });
}
