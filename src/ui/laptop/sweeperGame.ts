import { cleared, dig, nearby, plantLawn, SIDE, SQUIRRELS, type Lawn } from "../../modes/squirrelSweeper";
import { el } from "../dom";
import { button, type StartGame } from "./screen";

const STEPS: Record<string, readonly [number, number]> = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] };

export const sweeperGame: StartGame = (body, done) => {
  let lawn: Lawn | null = null, over = false, flagging = false;
  const box = el("div", "lap-sweep", "", body), side = el("div", "lap-sweepside", "", box);
  el("p", "lap-note", "Dig up the lawn without waking a squirrel. A number says how many sleep beside it.", side);
  const left = el("b", "", "", side);
  left.setAttribute("role", "status");
  const mode = button(side, "Flag instead (F)", () => { flagging = !flagging; mode.setAttribute("aria-pressed", String(flagging)); });
  mode.setAttribute("aria-pressed", "false");
  el("p", "lap-note", "Right click flags too. Arrow keys move, Enter digs.", side);
  const grid = el("div", "lap-lawn", "", box);
  const tiles = Array.from({ length: SIDE * SIDE }, (_, i) => {
    const b = el("button", "lap-tile", "", grid);
    b.type = "button";
    b.onclick = () => { if (flagging) flag(i); else open(i); };
    b.oncontextmenu = (e) => { e.preventDefault(); flag(i); };
    return b;
  });

  const draw = (woken = -1): void => {
    left.textContent = `${SQUIRRELS - (lawn?.flags.size ?? 0)} squirrels left to flag`;
    tiles.forEach((b, i) => {
      const n = lawn?.open.has(i) ? nearby(lawn, i) : -1, flagged = !!lawn?.flags.has(i), squirrel = over && !!lawn?.squirrels.has(i);
      b.textContent = squirrel ? "🐿️" : flagged ? "🚩" : n > 0 ? String(n) : "";
      b.className = `lap-tile${n >= 0 ? " open" : ""}${i === woken ? " woken" : ""}`;
      if (n > 0) b.dataset.n = String(n);
      b.setAttribute("aria-label", `Row ${Math.floor(i / SIDE) + 1}, column ${(i % SIDE) + 1}: ${squirrel ? "squirrel" : flagged ? "flagged" : n >= 0 ? `${n} beside it` : "lawn"}`);
    });
  };
  const open = (i: number): void => {
    if (over) return;
    lawn ??= plantLawn(i, Math.random);
    const woke = dig(lawn, i);
    over = woke || cleared(lawn);
    draw(woke ? i : -1);
    if (over) done(woke ? "You woke a squirrel. It knows where you live now." : "Lawn cleared, squirrels asleep. Plant Operations salutes you.");
  };
  const flag = (i: number): void => {
    if (over || !lawn || lawn.open.has(i)) return;
    if (!lawn.flags.delete(i)) lawn.flags.add(i);
    draw();
  };

  draw();
  return {
    key(e) {
      if (over) return;
      const at = tiles.indexOf(document.activeElement as HTMLButtonElement), step = STEPS[e.key];
      if (step) {
        e.preventDefault();
        const x = Math.min(SIDE - 1, Math.max(0, (at < 0 ? 4 : at % SIDE) + step[0])), y = Math.min(SIDE - 1, Math.max(0, (at < 0 ? 4 : Math.floor(at / SIDE)) + step[1]));
        tiles[y * SIDE + x]!.focus();
      } else if (e.code === "KeyF" && !e.repeat) { if (at >= 0 && lawn) flag(at); else mode.click(); }
    },
    cheat: () => (lawn ? [...lawn.squirrels] : null),
  };
};
