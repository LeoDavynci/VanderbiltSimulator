// The speech box: who is talking with their picture, their words typed out as they are mouthed, and where a quoted line came from.
import { keyLabel } from "../core/input";
import type { Choice } from "../systems/talk";
import { el } from "./dom";

export class Caption {
  private box: HTMLElement;
  private face: HTMLImageElement;
  private who: HTMLElement;
  private words: HTMLElement;
  private rest: HTMLElement;
  private credit: HTMLElement;
  private answers: HTMLElement;
  private offered = "";
  private text = "";

  constructor(root: HTMLElement) {
    this.box = el("div", "u-panel u-talk", "", root);
    this.box.setAttribute("role", "status");
    this.face = el("img", "u-talk-face", "", this.box);
    this.face.alt = "";
    const body = el("div", "u-talk-body", "", this.box);
    this.who = el("div", "u-lbl", "", body);
    const line = el("div", "u-talk-words", "", body);
    this.words = el("span", "", "", line);
    this.rest = el("span", "u-talk-rest", "", line); // still to be said: holds its place, so the box does not grow while they talk
    this.rest.setAttribute("aria-hidden", "true");
    this.credit = el("div", "u-sub", "", body);
    this.answers = el("div", "u-talk-answers", "", body);
    this.box.hidden = true;
  }

  show(text: string, who: string, credit = ""): void {
    this.text = text;
    this.who.textContent = who;
    this.words.textContent = "";
    this.rest.textContent = text;
    this.words.setAttribute("aria-label", text); // screen readers get the whole line at once
    this.credit.textContent = credit;
    this.box.hidden = false;
  }

  /** What you can say back, each with its key. A tap presses the key. */
  choices(list: readonly Choice[]): void {
    const offered = JSON.stringify(list);
    if (offered === this.offered) return;
    this.offered = offered;
    this.answers.replaceChildren();
    for (const { key, text } of list) {
      const answer = el("button", "u-talk-reply", "", this.answers);
      answer.type = "button";
      el("kbd", "", keyLabel(key), answer);
      el("span", "", text, answer);
      answer.onpointerdown = (e) => e.stopPropagation(); // not a look-around drag
      answer.onclick = () => { for (const type of ["keydown", "keyup"]) window.dispatchEvent(new KeyboardEvent(type, { code: key })); };
    }
  }

  /** Empty leaves the frame blank until the picture is taken. */
  portrait(url: string): void {
    if (url) this.face.src = url;
    else this.face.removeAttribute("src");
  }

  reveal(count: number): void {
    if (this.words.textContent?.length === count) return;
    this.words.textContent = this.text.slice(0, count);
    this.rest.textContent = this.text.slice(count);
  }

  hide(): void { this.box.hidden = true; }
}
