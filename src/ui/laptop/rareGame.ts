import { answersOf, depthOf, DIVES, findAnswer, METERS_PER_POINT, pickPrompts, SECONDS, TIERS, type Found } from "../../modes/rareAnswers";
import { el } from "../dom";
import { button, type StartGame } from "./screen";

export const rareGame: StartGame = (body, done) => {
  const prompts = pickPrompts(Math.random), found: (Found | null)[] = [];
  const max = DIVES * TIERS.at(-1)!.points * METERS_PER_POINT;
  const box = el("div", "lap-rare", "", body);
  const gauge = el("div", "lap-gauge", "", box), sub = el("i", "", "🦐", gauge), depth = el("b", "", "0 m", gauge);
  const side = el("div", "lap-dive", "", box);
  const count = el("p", "lap-note", "", side), ask = el("h2", "", "", side);
  const clock = el("div", "lap-clock", "", side), hand = el("i", "", "", clock);
  const form = el("form", "lap-form", "", side), input = el("input", "lap-input", "", form);
  input.type = "text"; input.maxLength = 60; input.autocomplete = "off"; input.spellcheck = false;
  input.placeholder = "The rarer your answer, the deeper you go";
  input.setAttribute("aria-label", "Your answer");
  const send = button(form, "Dive", () => {});
  send.type = "submit"; send.classList.add("main");
  const note = el("p", "lap-note", "", side);
  note.setAttribute("role", "status");
  const next = button(side, "Next dive", () => { if (found.length < DIVES) start(); else finish(); });
  next.classList.add("main");
  let until = 0, open = false;

  const sink = (): void => {
    const m = depthOf(found);
    depth.textContent = `${m.toLocaleString("en-US")} m`;
    sub.style.setProperty("--down", String(m / max));
  };
  const start = (): void => {
    count.textContent = `Dive ${found.length + 1} of ${DIVES}`;
    ask.textContent = prompts[found.length]!.ask;
    note.textContent = "";
    input.value = "";
    input.disabled = send.disabled = false;
    next.hidden = true;
    until = performance.now() + SECONDS * 1000;
    open = true;
    input.focus();
  };
  const land = (answer: Found | null): void => {
    const best = answersOf(prompts[found.length]!).find((a) => a.tier === TIERS.length - 1)!;
    open = false;
    found.push(answer);
    input.disabled = send.disabled = true;
    const top = answer?.tier === TIERS.length - 1 ? "" : ` The deepest was ${best.name}.`;
    note.textContent = answer ? `${answer.name}: ${TIERS[answer.tier]!.name}, +${TIERS[answer.tier]!.points * METERS_PER_POINT} m.${top}` : `Out of air, +0 m.${top}`;
    next.textContent = found.length < DIVES ? "Next dive" : "Surface";
    next.hidden = false;
    next.focus();
    sink();
  };
  const finish = (): void => {
    const m = depthOf(found);
    side.replaceChildren();
    for (const [i, f] of found.entries()) {
      const row = el("div", "lap-row", "", side);
      el("span", "", prompts[i]!.ask, row);
      el("b", "", f ? `${f.name} +${TIERS[f.tier]!.points * METERS_PER_POINT} m` : "nothing", row);
    }
    done(`${m.toLocaleString("en-US")} m down. ${m > max * 0.6 ? "The krill know your name." : m > max * 0.25 ? "Deep enough to miss office hours." : "Your ears did not even pop."}`);
  };
  form.onsubmit = (e) => {
    e.preventDefault();
    if (!open || !input.value.trim()) return;
    const hit = findAnswer(prompts[found.length]!, input.value);
    if (hit) land(hit);
    else { note.textContent = `"${input.value.trim()}" is not on the list. Try another.`; input.select(); }
  };
  const tick = window.setInterval(() => {
    if (!open) return;
    const left = Math.max(0, until - performance.now()) / 1000;
    hand.style.setProperty("--left", String(left / SECONDS));
    clock.setAttribute("aria-label", `${Math.ceil(left)} seconds left`);
    if (!left) land(null);
  }, 100);
  sink();
  start();
  return { dispose: () => clearInterval(tick), cheat: () => (open ? answersOf(prompts[found.length]!).find((a) => a.tier === TIERS.length - 1)!.name : null) };
};
