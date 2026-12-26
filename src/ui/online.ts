import "./ui.css";
import { el } from "./dom";
import { markedName, playerColor, realAndBots, type OtherPlayer } from "./mapMath";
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

/** Admins only: the others split into real people and fake players. */
export function fillRealOrBot(box: HTMLElement, others: readonly OtherPlayer[]): void {
  const { real, bots } = realAndBots(others), key = JSON.stringify([real, bots]);
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  box.replaceChildren();
  for (const [title, names] of [["REAL", real], ["BOTS", bots]] as const) {
    el("div", "u-lbl u-online-head", `${title} · ${names.length}`, box);
    for (const name of names) el("div", "", name, box);
  }
}

/** Who is in the room, shown beside the full map: you first, then the others with their map dot colour. */
export function buildRoster(you: string, others: readonly OtherPlayer[], youId = 0, marked = false): HTMLElement {
  const box = el("div", "u-online");
  fillRoster(box, you, others, youId, marked);
  return box;
}

/** Refill a roster box in place, so the open map can keep it current as players join and leave. Rows are buttons: a click asks the map (a "map-goto" event) to slide to that player. */
export function fillRoster(box: HTMLElement, you: string, others: readonly OtherPlayer[], youId = 0, marked = false): void {
  const key = JSON.stringify([you, youId, isTouchDevice(), others.map((o) => [o.id, o.name, o.mobile, o.bot]), marked]);
  if (box.dataset.key === key) return; // unchanged: keep the rows, so a click or keyboard focus is not swallowed by a refill
  box.dataset.key = key;
  const focused = box.contains(document.activeElement) ? (document.activeElement as HTMLElement).dataset.id : undefined;
  box.replaceChildren();
  el("div", "u-lbl u-map-title u-online-head", `ONLINE · ${others.length + 1}`, box);
  const row = (id: number | null, name: string, cls: string, color: string, mobile: boolean | undefined): void => {
    const b = el("button", `u-online-row ${cls}`, "", box);
    b.type = "button"; b.dataset.id = String(id);
    b.title = b.ariaLabel = `Show ${name} on the map`;
    el("i", "", "", b).style.background = color;
    b.append(document.createTextNode(id === null ? `${name} (you)` : name));
    addDevice(b, mobile);
    b.onclick = (e) => { b.dispatchEvent(new CustomEvent("map-goto", { bubbles: true, detail: { id, name } })); if (e.detail) b.blur(); }; // after a mouse click Enter goes back to being the waypoint key
    if (focused === b.dataset.id) b.focus();
  };
  row(null, you, "you", youId ? playerColor(youId) : "#fff", isTouchDevice()); // the colour the others see you in
  for (const o of others) row(o.id, marked && o.bot !== undefined ? markedName(o.name, o.bot) : o.name, "", playerColor(o.id), o.mobile);
}
