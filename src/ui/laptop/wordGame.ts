import { GUESSES, letterMarks, scoreGuess, WORD_LENGTH, WORDS } from "../../modes/wordGuess";
import { el } from "../dom";
import type { StartGame } from "./screen";

const ROWS = ["qwertyuiop", "asdfghjkl", "+zxcvbnm-"] as const; // + is Enter, - erases
const SAID = { hit: "right place", near: "wrong place", miss: "not in the word" } as const;

export const wordGame: StartGame = (body, done) => {
  const answer = WORDS[Math.floor(Math.random() * WORDS.length)]!, guesses: string[] = [];
  let typed = "", over = false;
  const box = el("div", "lap-word", "", body);
  // shortcut: any five letters count as a guess, add a dictionary if we find one with a clear license.
  const note = el("p", "lap-note", "Six guesses at a five letter word. Any five letters will do.", box);
  note.setAttribute("role", "status");
  const grid = el("div", "lap-grid", "", box);
  const cells = Array.from({ length: GUESSES * WORD_LENGTH }, () => el("div", "lap-cell", "", grid));
  const board = el("div", "lap-keys", "", box), keys = new Map<string, HTMLButtonElement>();
  for (const row of ROWS) {
    const line = el("div", "lap-keyrow", "", board);
    for (const c of row) {
      const b = el("button", c === "+" || c === "-" ? "lap-key wide" : "lap-key", c === "+" ? "Enter" : c === "-" ? "⌫" : c, line);
      b.type = "button";
      if (c === "-") b.setAttribute("aria-label", "Erase");
      b.onclick = () => press(c);
      keys.set(c, b);
    }
  }

  const draw = (): void => {
    [...guesses, typed].slice(0, GUESSES).forEach((word, row) => {
      const marks = row < guesses.length ? scoreGuess(word, answer) : null;
      for (let i = 0; i < WORD_LENGTH; i++) {
        const cell = cells[row * WORD_LENGTH + i]!, mark = marks?.[i];
        cell.textContent = word[i] ?? "";
        cell.className = `lap-cell ${mark ?? (word[i] ? "typed" : "")}`.trim();
        if (mark) cell.setAttribute("aria-label", `${word[i]}, ${SAID[mark]}`);
      }
    });
    for (const [c, mark] of letterMarks(guesses, answer)) keys.get(c)!.className = `lap-key ${mark}`;
  };

  const press = (c: string): void => {
    if (over) return;
    if (c === "-") typed = typed.slice(0, -1);
    else if (c !== "+") { if (typed.length < WORD_LENGTH) typed += c; }
    else if (typed.length < WORD_LENGTH) { note.textContent = `${WORD_LENGTH - typed.length} more to go.`; return; }
    else {
      guesses.push(typed);
      over = typed === answer || guesses.length === GUESSES;
      const won = typed === answer;
      typed = "";
      if (over) { note.textContent = ""; draw(); done(won ? `${answer.toUpperCase()} in ${guesses.length}. Put it on your transcript.` : `It was ${answer.toUpperCase()}. The curve will save you.`); return; }
      note.textContent = `${GUESSES - guesses.length} guesses left.`;
    }
    draw();
  };

  return {
    key(e) {
      const c = e.key === "Enter" ? "+" : e.key === "Backspace" ? "-" : /^[a-z]$/i.test(e.key) ? e.key.toLowerCase() : "";
      if (!c || over) return; // when it is over, Enter is for the buttons
      e.preventDefault(); // Enter must not also press the button that has the focus
      if (!e.repeat || c === "-") press(c);
    },
    cheat: () => answer,
  };
};
