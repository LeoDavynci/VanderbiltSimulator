// What is on a laptop's screen once the camera is there: a login that asks for nothing, then a game at random. Loaded on first use.
import { CONFIG } from "../../core/config";
import { el, uiRoot } from "../dom";
import "./laptop.css";
import { rareGame } from "./rareGame";
import { sweeperGame } from "./sweeperGame";
import { wordGame } from "./wordGame";

export interface LaptopGame {
  key?(e: KeyboardEvent): void;
  dispose?(): void;
  /** The solution, for the headless test. */
  cheat?(): unknown;
}
/** Builds a game into body. done shows how it went, with the buttons to go on. */
export type StartGame = (body: HTMLElement, done: (result: string) => void) => LaptopGame;

export const GAMES = [
  { id: "word", title: "Commodordle", start: wordGame },
  { id: "rare", title: "Krillbilt", start: rareGame },
  { id: "sweeper", title: "Squirrel Sweeper", start: sweeperGame },
] as const;
type GameId = (typeof GAMES)[number]["id"];

const NOTES = [
  "Password hint: there is no password. Never type a real one into a game.",
  "No password needed. The last person never logged out.",
  "Security question: is this your laptop? (Any answer is accepted.)",
] as const;
const WAITS = ["Closing 94 open tabs...", "Ignoring 12 updates...", "Moving the essay to tomorrow...", "Finding a game instead of the syllabus..."] as const;

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
let last: GameId | null = null; // not the same game twice in a row

export class LaptopScreen {
  private readonly root = el("div", "lap", "", uiRoot());
  private readonly title: HTMLElement;
  private readonly other: HTMLButtonElement;
  private readonly body: HTMLElement;
  private wait = 0;
  /** The game that is open, for the headless test. */
  game: LaptopGame | null = null;
  playing: GameId | null = null;

  constructor(name: string | null, exit: () => void) {
    const screen = el("div", "lap-screen", "", this.root);
    screen.setAttribute("role", "dialog");
    screen.setAttribute("aria-label", "Laptop");
    const page = el("div", "lap-page", "", screen), bar = el("header", "lap-bar", "", page);
    this.title = el("b", "lap-title", "DoreOS", bar);
    this.title.setAttribute("aria-live", "polite");
    this.other = button(bar, "Different game", () => this.play());
    this.other.hidden = true;
    button(bar, "Log out (Esc)", exit);
    this.body = el("main", "lap-body", "", page);
    this.login(name);
  }

  show(on: boolean): void {
    if (this.root.classList.contains("on") === on) return;
    this.root.classList.toggle("on", on);
    if (on) this.body.querySelector<HTMLElement>("button, input")?.focus();
  }

  key(e: KeyboardEvent): void { this.game?.key?.(e); }

  close(): void {
    clearTimeout(this.wait);
    this.game?.dispose?.();
    this.root.remove();
  }

  private login(name: string | null): void {
    const card = el("div", "lap-login", "", this.body);
    el("div", "lap-face", "🐿️", card).setAttribute("aria-hidden", "true");
    el("h2", "", name ?? "Whoever Left This Open", card);
    el("p", "", pick(NOTES), card);
    const go = button(card, "Log in", () => {
      go.disabled = true;
      go.textContent = pick(WAITS);
      this.wait = window.setTimeout(() => this.play(), CONFIG.laptop.loginMs);
    });
    go.classList.add("main");
  }

  private play(id?: GameId): void {
    clearTimeout(this.wait);
    this.game?.dispose?.();
    this.game = null;
    const next = GAMES.find((g) => g.id === id) ?? pick(GAMES.filter((g) => g.id !== last));
    last = this.playing = next.id;
    this.title.textContent = next.title;
    this.other.hidden = false;
    this.body.replaceChildren();
    this.game = next.start(this.body, (result) => this.finish(next.id, result));
  }

  private finish(id: GameId, result: string): void {
    const end = el("div", "lap-end", "", this.body);
    el("p", "", result, end).setAttribute("role", "status");
    const again = button(end, "Play again", () => this.play(id));
    again.classList.add("main");
    button(end, "Another game", () => this.play());
    again.focus();
  }
}

export function button(parent: HTMLElement, text: string, on: () => void): HTMLButtonElement {
  const b = el("button", "lap-btn", text, parent);
  b.type = "button";
  b.onclick = on;
  return b;
}
