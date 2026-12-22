// The speech box: who is talking with their picture, their words typed out as they are mouthed, and where a quoted line came from.
import { el } from "./dom";

export class Caption {
  private box: HTMLElement;
  private face: HTMLImageElement;
  private words: HTMLElement;
  private credit: HTMLElement;
  private answer: HTMLElement;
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
    const answer = el("button", "u-talk-reply", "", foot);
    el("kbd", "", "E", answer);
    this.answer = el("span", "", "", answer);
    answer.onpointerdown = (e) => e.stopPropagation(); // not a look-around drag
    answer.onclick = () => { for (const type of ["keydown", "keyup"]) window.dispatchEvent(new KeyboardEvent(type, { code: "KeyE" })); };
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

  /** What E will say. */
  reply(text: string): void { if (this.answer.textContent !== text) this.answer.textContent = text; }

  /** Empty leaves the frame blank until the picture is taken. */
  portrait(url: string): void {
    if (url) this.face.src = url;
    else this.face.removeAttribute("src");
  }

  reveal(count: number): void {
    if (this.words.textContent?.length !== count) this.words.textContent = this.text.slice(0, count);
  }

  hide(): void { this.box.hidden = true; }
}
