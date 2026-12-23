import type { EventBus } from "../core/events";
import { el } from "./dom";

/** The basketball bar on top of the hotbar, like the disc golf one: stop, how the shot went, and the score. */
export function addHoopHud(events: EventBus, dock: HTMLElement): void {
  const root = el("div", "u-panel u-disc u-hoop-bar", "", dock), stop = el("button", "u-btn", "", el("div", "u-disc-side", "", root)), mid = el("div", "u-disc-mid", "", root), title = el("div", "u-disc-title", "", mid), hint = el("div", "u-disc-text", "", mid);
  title.setAttribute("role", "status");
  const right = el("div", "u-disc-side right", "", root), tally = el("div", "u-disc-score", "", right), score = el("b", "", "", tally), best = el("span", "", "", tally), text = el("div", "u-disc-text", "", right);
  el("kbd", "", "L", stop);
  stop.append("Stop");
  stop.onpointerdown = (e) => e.stopPropagation();
  stop.onclick = () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyL" }));
    window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyL" }));
    stop.blur();
  };
  root.hidden = true;
  events.on("hoopView", ({ view: v }) => {
    root.hidden = !v;
    if (!v) return;
    root.dataset.tone = v.tone;
    for (const [node, words] of [[title, v.title], [hint, v.hint], [score, `${v.score}`], [best, v.best ? `Best ${v.best}` : "Score"], [text, v.text]] as const) if (node.textContent !== words) node.textContent = words;
  });
}
