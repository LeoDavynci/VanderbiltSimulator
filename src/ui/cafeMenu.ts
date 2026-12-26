// The full menu of the cafe or of Cook Out: a card for every item with its picture, price and number key. The order itself is systems/cafe.ts.
import { DRINKS } from "../props/cafeOrderMath";
import { el, uiRoot } from "./dom";

const TAGS = { coffee: "Coffee", cold: "Cold", boba: "Boba", food: "Food", shake: "Shake" } as const;
/** The key that orders the item at place i of a menu: 1 to 9, then 0 for the tenth. */
export const menuKey = (i: number): string => String((i + 1) % 10);

export class CafeMenu {
  private readonly root = el("div", "u-cafe-back", "", uiRoot());
  private readonly balance: HTMLElement;
  private readonly note: HTMLElement;
  private readonly cards: HTMLElement[];

  /** items: what is on it, as positions in DRINKS. */
  constructor(title: string, private readonly items: readonly number[], pick: (item: number) => void, close: () => void) {
    this.root.hidden = true;
    const panel = el("div", "u-panel u-cafe", "", this.root);
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", `${title} menu`);
    const head = el("div", "u-cafe-head", "", panel);
    el("div", "u-cafe-title", title, head);
    this.balance = el("div", "u-cafe-balance", "", head);
    const grid = el("div", "u-cafe-grid", "", panel);
    this.cards = items.map((item, i) => {
      const d = DRINKS[item]!, card = el("button", "u-cafe-card", "", grid);
      card.type = "button";
      const img = el("img", "", "", card);
      img.src = `/cafe/${item}.png`;
      img.alt = "";
      el("span", "u-cafe-tag", TAGS[d.kind], card);
      el("span", "u-cafe-name", d.name, card);
      const foot = el("span", "u-cafe-foot", "", card);
      el("kbd", "", menuKey(i), foot);
      el("b", "", `$${d.price}`, foot);
      card.onclick = () => pick(item);
      return card;
    });
    const foot = el("div", "u-cafe-head", "", panel);
    this.note = el("div", "u-cafe-note", "", foot);
    this.note.setAttribute("role", "status");
    const leave = el("button", "u-btn", "Never mind (Esc)", foot);
    leave.type = "button";
    leave.onclick = close;
    this.root.onpointerdown = (e) => e.stopPropagation(); // a click on the menu is not a click on the world
  }

  get open(): boolean { return !this.root.hidden; }

  show(balance: number): void {
    this.balance.textContent = `Commodore Cash $${balance}`;
    this.note.textContent = "";
    this.items.forEach((item, i) => this.cards[i]!.classList.toggle("poor", DRINKS[item]!.price > balance));
    this.root.hidden = false;
  }

  say(text: string): void { this.note.textContent = text; }
  hide(): void { this.root.hidden = true; }
  dispose(): void { this.root.remove(); }
}
