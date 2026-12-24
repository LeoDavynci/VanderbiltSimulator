import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import { el } from "./dom";

/** The one-time call for help that drops in from the top of the screen. */
export function addQuestFound(events: EventBus, parent: HTMLElement): void {
  const root = el("div", "u-panel u-abs u-quest-found out", "", parent);
  root.setAttribute("role", "status");
  const title = el("div", "u-lbl", "", root), body = el("div", "u-val", "", root);
  let hide = 0;
  events.on("questFound", (q) => {
    title.textContent = "Someone needs help";
    body.textContent = `New quest found: ${q.title}`;
    root.classList.remove("out");
    clearTimeout(hide);
    hide = window.setTimeout(() => root.classList.add("out"), CONFIG.quest.foundSec * 1000);
  });
}
