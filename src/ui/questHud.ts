import type { EventBus } from "../core/events";
import { el } from "./dom";

/** The quest you are on, under the minimap: what to do now, and how far away it is. */
export function addQuestHud(events: EventBus, parent: HTMLElement): void {
  const root = el("div", "u-panel u-quest", "", parent);
  const title = el("div", "u-lbl", "", root), goal = el("div", "u-quest-goal", "", root), way = el("div", "u-quest-way", "", root), hint = el("div", "u-quest-hint", "", root);
  goal.setAttribute("role", "status"); // read out when it changes, unlike the distance
  root.hidden = true;
  const set = (at: HTMLElement, text: string): void => { if (at.textContent !== text) at.textContent = text; at.hidden = !text; };
  events.on("questView", ({ view }) => {
    root.hidden = !view;
    if (!view) return;
    set(title, view.title); set(goal, view.objective); set(way, view.way); set(hint, view.hint);
  });
}
