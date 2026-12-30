// The tour's card: what the guide says, or a student's signed tip, which looks like nothing else in the game.
import { keyLabel } from "../core/input";
import { el } from "./dom";

export interface TourButton { id: string; key: string; label: string }
export interface TourView {
  title: string;
  draft: boolean; // some of it is placeholder text
  who: string;
  text: string;
  foot: string;
  tip: { text: string; by: string; real: boolean } | null;
  buttons: readonly TourButton[];
  links: readonly { href: string; label: string }[];
}

export class TourHud {
  private box: HTMLElement;
  private drawn = "";

  constructor(root: HTMLElement, private act: (id: string) => void) {
    document.body.classList.add("is-tour");
    this.box = el("section", "u-panel u-tourcard", "", root);
    this.box.setAttribute("role", "status");
    this.box.hidden = true;
  }

  show(on: boolean): void { if (this.box.hidden === on) this.box.hidden = !on; }

  render(v: TourView): void {
    const key = JSON.stringify(v);
    if (key === this.drawn) return;
    this.drawn = key;
    this.box.replaceChildren();
    const head = el("div", "u-tourcard-head", "", this.box);
    el("span", "u-lbl", v.title, head);
    if (v.draft) el("span", "u-tourcard-draft", "Draft", head);
    if (v.tip) {
      const card = el("blockquote", `u-tourcard-tip${v.tip.real ? "" : " todo"}`, "", this.box);
      el("p", "", v.tip.real ? v.tip.text : `Student tip goes here. ${v.tip.text}`, card);
      el("cite", "", v.tip.by, card);
    } else {
      if (v.who) el("div", "u-sub", v.who, this.box);
      if (v.text) el("p", "u-tourcard-text", v.text, this.box);
    }
    if (v.buttons.length || v.links.length) {
      const row = el("div", "u-tourcard-row", "", this.box);
      for (const b of v.buttons) {
        const button = el("button", "u-tourcard-btn", "", row);
        button.type = "button";
        el("kbd", "", keyLabel(b.key), button);
        el("span", "", b.label, button);
        button.onpointerdown = (e) => e.stopPropagation(); // not a look-around drag
        button.onclick = () => { button.blur(); this.act(b.id); }; // or Enter presses it again
      }
      for (const { href, label } of v.links) el("a", "u-tourcard-btn", label, row).href = href;
    }
    if (v.foot) el("div", "u-sub u-tourcard-foot", v.foot, this.box);
  }
}
