// The speech box: who is talking with their picture, their words typed out as they are mouthed, and where a quoted line came from.
import { el } from "./dom";

export class Caption {
  private box: HTMLElement;
  private face: HTMLImageElement;
  private words: HTMLElement;
  private credit: HTMLElement;
  private text = "";

  constructor(root: HTMLElement) {
    this.box = el("div", "u-panel u-talk", "", root);
    this.box.setAttribute("role", "status");
    this.face = el("img", "u-talk-face", "", this.box);
    this.face.alt = "";
    const body = el("div", "u-talk-body", "", this.box);
    el("div", "u-lbl", "Student", body);
    this.words = el("div", "u-talk-words", "", body);
    const foot = el("div", "u-talk-foot", "", body);
    const more = el("div", "u-sub", "", foot);
    el("kbd", "", "E", more);
    more.append("More");
    this.credit = el("div", "u-sub", "", foot);
    this.box.hidden = true;
  }

  show(text: string, credit = ""): void {
    this.text = text;
    this.words.textContent = "";
    this.words.setAttribute("aria-label", text); // screen readers get the whole line at once
    this.credit.textContent = credit;
    this.box.hidden = false;
  }

  /** Empty leaves the frame blank until the picture is taken. */
  portrait(url: string): void {
    if (url) this.face.src = url;
    else this.face.removeAttribute("src");
  }

  /** share of the line typed so far, 0 to 1. */
  reveal(share: number): void { this.words.textContent = this.text.slice(0, Math.ceil(this.text.length * Math.min(1, Math.max(0, share)))); }

  hide(): void { this.box.hidden = true; }
}
