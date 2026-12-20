import "./ui.css";
import { el } from "./dom";
import { playerColor, type OtherPlayer } from "./mapMath";
import { isTouchDevice } from "./touch";

// Small outlines, the same two shapes as the name plate icons.
const ICONS = {
  laptop: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M2.5 19h19"/></svg>',
  phone: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/></svg>',
};
function addDevice(row: HTMLElement, mobile: boolean | undefined): void {
  if (mobile === undefined) return;
  const icon = el("span", "u-online-dev", "", row);
  icon.title = mobile ? "On a phone" : "On a laptop";
  icon.innerHTML = mobile ? ICONS.phone : ICONS.laptop;
}

/** Who is in the room, shown beside the full map: you first, then the others with their map dot colour. */
export function buildRoster(you: string, others: readonly OtherPlayer[], youId = 0): HTMLElement {
  const box = el("div", "u-online");
  fillRoster(box, you, others, youId);
  return box;
}

/** Refill a roster box in place, so the open map can keep it current as players join and leave. */
export function fillRoster(box: HTMLElement, you: string, others: readonly OtherPlayer[], youId = 0): void {
  box.replaceChildren();
  el("div", "u-online-head", `ONLINE · ${others.length + 1}`, box);
  const me = el("div", "u-online-row you", "", box);
  el("i", "", "", me).style.background = youId ? playerColor(youId) : "#fff"; // the colour the others see you in
  me.append(document.createTextNode(`${you} (you)`));
  addDevice(me, isTouchDevice());
  for (const o of others) {
    const row = el("div", "u-online-row", "", box);
    el("i", "", "", row).style.background = playerColor(o.id);
    row.append(document.createTextNode(o.name));
    addDevice(row, o.mobile);
  }
}
