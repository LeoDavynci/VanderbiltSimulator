import type { EventBus } from "../core/events";
import type { PongLevel } from "../sim/beerPong";
import { el, uiRoot } from "./dom";
import { celebrate } from "./kickHud";
import { sportButton } from "./sportBar";
import { isTouchDevice } from "./touch";

/** The card at the end of a beer pong game. */
export interface PongCard { won: boolean; body: string; stats: readonly (readonly [string, string])[] }

const LEVELS: readonly (readonly [PongLevel, string, readonly string[]])[] = [ // lines under the choice, about the one across the table: one of them each time the box opens
  ["easy", "Easy", ["They've had a few. You'll be fine.", "Throws like they're holding a phone in the other hand.", "Training wheels on. Nobody's judging. Everyone's judging."]],
  ["medium", "Medium", ["A fair fight. Probably.", "They've been here every weekend since August.", "They'll make some. You'll make excuses."]],
  ["hard", "Hard", ["They redshirted for this.", "Bring a ride home. You'll need it.", "You will be seeing Cook Out tonight."]],
];

/** What the volleyball bar does not show of beer pong: the difficulty choice and the win and lose card. */
export function addPongHud(events: EventBus, calm: () => boolean): void {
  const card = el("div", "u-panel u-pong-card", "", uiRoot());
  card.setAttribute("role", "status");
  const title = el("div", "u-pong-title", "", card), body = el("p", "", "", card), stats = el("dl", "", "", card), row = el("div", "u-pong-row", "", card);
  sportButton(row, "KeyE", "E", "Rematch").classList.add("primary");
  sportButton(row, "KeyL", "L", isTouchDevice() ? "Leave" : "Walk away");
  card.hidden = true;
  const pick = el("div", "u-panel u-pong-card", "", uiRoot());
  pick.setAttribute("role", "dialog"); pick.setAttribute("aria-label", "Beer pong difficulty");
  el("div", "u-pong-title", "DO YOU HAVE THE SKILLS?", pick);
  el("p", "", "Pick how well the other end of the table throws.", pick);
  const levels = el("div", "u-pong-row", "", pick), tip = el("p", "u-pong-tip", "", pick);
  levels.setAttribute("role", "group"); levels.setAttribute("aria-label", "Difficulty");
  tip.setAttribute("aria-live", "polite");
  let chosen: PongLevel = "easy", line = 0;
  const choose = (level: PongLevel): void => {
    chosen = level;
    picks.forEach((b, i) => { const on = LEVELS[i]![0] === level; b.classList.toggle("primary", on); b.setAttribute("aria-pressed", String(on)); });
    const lines = LEVELS.find(([l]) => l === level)![2];
    tip.textContent = lines[line % lines.length]!;
  };
  const button = (parent: HTMLElement, label: string, click: () => void): HTMLButtonElement => {
    const b = el("button", "u-btn", label, parent);
    b.type = "button";
    b.onpointerdown = (e) => e.stopPropagation();
    b.onclick = click;
    return b;
  };
  const picks = LEVELS.map(([level, label]) => button(levels, label, () => choose(level)));
  const go = el("div", "u-pong-row", "", pick), start = button(go, "Start", () => events.emit("pongLevel", { level: chosen }));
  start.classList.add("primary");
  const back = el("div", "u-pong-row", "", pick);
  sportButton(back, "KeyL", "L", "Never mind");
  pick.hidden = true;
  events.on("pongPick", ({ level }) => {
    pick.hidden = !level;
    document.body.classList.toggle("is-pong-pick", !!level); // the menus ignore the mouse coming free
    if (!level) return;
    line = Math.floor(Math.random() * 3);
    choose(level);
    start.focus();
  });
  events.on("pongCard", ({ card: c }) => {
    card.hidden = !c;
    if (!c) return;
    card.dataset.tone = c.won ? "good" : "bad";
    title.textContent = c.won ? "YOU WIN" : "YOU LOSE";
    body.textContent = c.body;
    stats.replaceChildren(...c.stats.map(([name, value]) => { const d = el("div"); el("dt", "", name, d); el("dd", "", value, d); return d; }));
    row.hidden = !c.won; // the loser has somewhere to be
    if (c.won) celebrate(calm(), "");
  });
}
