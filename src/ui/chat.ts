import { CHAT_MAX } from "../net/protocol";
import { el, uiRoot } from "./dom";
import { playerColor } from "./mapMath";

const SHOWN_MS = 12000; // every line since the page loaded is kept for scrolling back; a reload starts empty
const IDLE_TEXT = "Press ENTER to chat", LOCKED_TEXT = "Create an account to use chat", OPEN_TEXT = "Say something. Enter sends, Esc cancels";

export interface ChatOptions {
  /** Send a line to the room. False when we are not in one. */
  send: (text: string) => boolean;
  /** Game keys are ignored while the box is open. */
  setGameInput: (on: boolean) => void;
  name: () => string;
  /** Only signed in players may write; everyone can read. */
  canSend: () => boolean;
  /** True while a full screen menu covers the world. */
  menuOpen: () => boolean;
  /** Free the mouse while typing, so Esc closes the box instead of the browser's pointer lock; take it back after. */
  pointer: { release(): void; capture(): void };
}

// Chat, bottom left. The box always shows, faded with a hint until Enter opens it (signed in players only). Enter sends (empty Enter closes), Esc cancels. Lines fade after a few seconds unless the box is open.
export class Chat {
  private readonly root = el("div", "u-chat", "", uiRoot());
  private readonly log = el("div", "u-chat-log", "", this.root);
  private readonly box = el("input", "u-chat-box", "", this.root);
  private open = false;

  constructor(private o: ChatOptions) {
    this.box.maxLength = CHAT_MAX;
    this.refresh();
    this.box.readOnly = true; // the closed box is a faded hint; Enter opens it for typing
    this.box.tabIndex = -1;
    this.box.setAttribute("aria-label", "Chat message");
    window.addEventListener("keydown", (e) => {
      if (e.code !== "Enter" || this.open || e.repeat || o.menuOpen() || !o.canSend() || e.target instanceof HTMLInputElement) return;
      e.preventDefault();
      this.show(true);
    });
    this.box.addEventListener("keydown", (e) => {
      e.stopPropagation(); // typing must not reach the game's key handlers (M, L, WASD...)
      if (e.code === "Escape") { this.show(false, true); return; }
      if (e.code === "PageUp" || e.code === "PageDown") { e.preventDefault(); this.log.scrollTop += (e.code === "PageUp" ? -0.8 : 0.8) * this.log.clientHeight; return; }
      if (e.code !== "Enter") return;
      e.preventDefault();
      const text = this.box.value.trim();
      if (text) this.say(text);
      this.show(false, true);
    });
    this.box.addEventListener("keyup", (e) => e.stopPropagation());
    // While the box is open the wheel scrolls back through the log. The mouse stays locked to the game, so the wheel is read here, not by hovering.
    window.addEventListener("wheel", (e) => {
      if (!this.open) return;
      e.preventDefault();
      this.log.scrollTop += e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? this.log.clientHeight : 1);
    }, { passive: false });
  }

  /** Close the box, and give game keys back. Safe to call when it is already closed. */
  close(): void { if (this.open) this.show(false); }

  /** Signed in or out: close the box if it may no longer be used, and show the matching hint. */
  refresh(): void {
    if (!this.o.canSend()) this.close();
    if (!this.open) this.box.placeholder = this.idleText();
  }

  private idleText(): string { return this.o.canSend() ? IDLE_TEXT : LOCKED_TEXT; }

  /** The relay could not record our last line, so nobody else saw it. */
  notSent(): void { this.line("", "Your last message was not sent.", undefined, true); }

  /** A line from someone else. */
  push(name: string, text: string, color?: string): void { this.line(name, text, color); }

  joined(name: string): void { this.system(`${name} joined the world`); }

  /** A line from the game itself. */
  system(text: string): void { this.line("", text, undefined, true); }

  private say(text: string): void {
    if (this.o.send(text)) this.line(this.o.name(), text, "#fff");
    else this.line("", "Chat is available when connected to the lobby.", undefined, true);
  }

  /** back: closed by the player (Enter or Esc), so the mouse goes straight back to the game. */
  private show(on: boolean, back = false): void {
    this.open = on;
    document.body.classList.toggle("is-chatting", on); // the settings panel ignores this lock release
    if (on) this.o.pointer.release(); else if (back) this.o.pointer.capture();
    this.root.classList.toggle("open", on);
    this.o.setGameInput(!on);
    this.box.readOnly = !on;
    this.box.placeholder = on ? OPEN_TEXT : this.idleText();
    if (on) this.box.focus(); else { this.box.value = ""; this.box.blur(); }
    this.toBottom();
  }

  private toBottom(): void { this.log.scrollTop = this.log.scrollHeight; }

  private line(name: string, text: string, color?: string, sys = false): void {
    const atEnd = this.log.scrollHeight - this.log.scrollTop - this.log.clientHeight < 8; // reading back keeps its place
    const row = el("div", sys ? "u-chat-line sys" : "u-chat-line", "", this.log);
    if (name) { const b = el("b", "", name, row); b.style.color = color ?? playerColor(hash(name)); }
    row.append(document.createTextNode(text)); // text node, never innerHTML: other players write this
    if (atEnd || !this.open) this.toBottom();
    setTimeout(() => row.classList.add("old"), SHOWN_MS);
  }
}

const hash = (s: string): number => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) % 256; };
