import { el } from "./dom";

/** Shared sport HUD parts so every dock bar and timer pill stays consistent in layout, keycaps and touch behavior. */
export interface SportBar {
  root: HTMLElement;
  left: HTMLElement;
  mid: HTMLElement;
  title: HTMLElement;
  right: HTMLElement;
  tally: HTMLElement;
  score: HTMLElement;
  meta: HTMLElement;
  text: HTMLElement;
}

/** Updates textContent only when it changed, avoiding unnecessary DOM writes each frame. */
export function setSportText(node: Element, words: string): void {
  if (node.textContent !== words) node.textContent = words;
}

/** A HUD button paired with its laptop keycap that sends the matching key press when clicked or tapped. */
export function sportButton(parent: HTMLElement, code: string, key: string, label: string): HTMLButtonElement {
  const b = el("button", "u-btn", "", parent);
  b.type = "button";
  el("kbd", "", key, b);
  b.append(label);
  b.onpointerdown = (e) => e.stopPropagation();
  b.onclick = () => {
    window.dispatchEvent(new KeyboardEvent("keydown", { code }));
    window.dispatchEvent(new KeyboardEvent("keyup", { code }));
    b.blur();
  };
  return b;
}

/** Creates the standard three-column bottom-dock sport bar sitting above the hotbar. */
export function createSportBar(dock: HTMLElement, extraClass = ""): SportBar {
  const cls = extraClass ? `u-panel u-disc ${extraClass}` : "u-panel u-disc";
  const root = el("div", cls, "", dock);
  const left = el("div", "u-disc-side", "", root);
  const mid = el("div", "u-disc-mid", "", root);
  const title = el("div", "u-disc-title", "", mid);
  title.setAttribute("role", "status");
  const right = el("div", "u-disc-side right", "", root);
  const tally = el("div", "u-disc-score", "", right);
  const score = el("b", "", "", tally);
  const meta = el("span", "", "", tally);
  const text = el("div", "u-disc-text", "", right);
  root.hidden = true;
  return { root, left, mid, title, right, tally, score, meta, text };
}
