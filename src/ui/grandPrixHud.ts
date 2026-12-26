import { CONFIG } from "../core/config";
import { circuitLap, courseAt, prixLevels, type PrixLevel } from "../modes/grandPrixDrive";
import { formatLap } from "../modes/kartRules";
import { standings } from "../net/race";
import type { GrandPrixBoard } from "../systems/grandPrixBoard";
import { el, uiRoot } from "./dom";
import type { Minimap } from "./mapView";
import { setSportText as text, sportButton } from "./sportBar";
import "./grandPrix.css";

export interface GrandPrixView {
  phase: "offer" | "countdown" | "racing" | "results";
  level: PrixLevel;
  countdown: number;
  elapsed: number;
  progress: number;
  landmark: string;
  turn: -1 | 0 | 1;
  board: GrandPrixBoard;
}

const gold = CONFIG.ui.sportColors.grandPrix;

// One path for both maps, in meters with north up. The minimap rotates with the camera while the lap overview stays still.
function circuit(canvas: HTMLCanvasElement): { path: Path2D; draw: (progress: number) => void } {
  const path = new Path2D(), g = canvas.getContext("2d")!;
  let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
  const step = CONFIG.grandPrix.mapStepM;
  for (let i = 0; i < circuitLap.samples.length; i += step) {
    const { x, z } = circuitLap.samples[i]!;
    left = Math.min(left, x); right = Math.max(right, x);
    top = Math.min(top, -z); bottom = Math.max(bottom, -z);
    path.lineTo(x, -z);
  }
  path.closePath();
  canvas.width = 176; canvas.height = 112;
  const scale = Math.min((canvas.width - 16) / (right - left), (canvas.height - 16) / (bottom - top));
  let drawn = -1;
  return { path, draw(progress) {
    if (Math.abs(progress - drawn) * circuitLap.length < step && progress >= drawn) return;
    drawn = progress;
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.save();
    g.translate(canvas.width / 2, canvas.height / 2);
    g.scale(scale, scale);
    g.translate(-(left + right) / 2, -(top + bottom) / 2);
    g.lineJoin = g.lineCap = "round";
    g.lineWidth = 5 / scale;
    g.strokeStyle = "#85817a";
    g.stroke(path);
    const meters = progress * circuitLap.length;
    g.setLineDash([meters, circuitLap.length]);
    g.strokeStyle = gold;
    g.stroke(path);
    const at = courseAt(meters);
    g.fillStyle = "#fff";
    g.beginPath(); g.arc(at.x, -at.z, 7 / scale, 0, Math.PI * 2); g.fill();
    g.restore();
  } };
}

/** One lap with turn cues, a personal best and a podium when the chequers fall. */
export class GrandPrixHud {
  private readonly root = el("div", "u-gp", "", uiRoot());
  private readonly offer = el("div", "u-panel gp-offer", "", this.root);
  private readonly timing = el("div", "u-panel gp-timing", "", this.root);
  private readonly map = el("canvas", "gp-map", "", this.timing);
  private track?: ReturnType<typeof circuit>;
  private readonly clock = el("div", "gp-clock", "", this.timing);
  private readonly time = el("b", "", "", this.clock);
  private readonly best = el("span", "", "", this.clock);
  private readonly next = el("div", "gp-next", "", this.timing);
  private readonly pct = el("span", "", "", this.next);
  private readonly name = el("b", "", "", this.next);
  private readonly cue = el("div", "u-panel gp-cue", "", this.root);
  private readonly controls = el("div", "u-panel gp-controls", "", this.root);
  private readonly results = el("div", "u-panel gp-results", "", this.root);
  private readonly finish = el("b", "gp-finish", "", this.results);
  private readonly personal = el("div", "gp-personal", "", this.results);
  private readonly rows = el("div", "gp-rows", "", this.results);
  private readonly picker = el("div", "gp-picker");
  private readonly options = el("div", "gp-options", "", this.picker);
  private readonly help = el("div", "gp-help", "", this.picker);
  private readonly flag = el("div", "gp-flag");
  private readonly actions = el("div", "gp-actions", "", this.results);
  private choice: PrixLevel = "Easy";
  private shown = "";
  private phase: GrandPrixView["phase"] | null = null;

  constructor(private minimap: Minimap) {
    this.root.hidden = true;
    this.root.style.setProperty("--gp-gold", gold);
    this.cue.setAttribute("role", "status");
    const header = el("div", "gp-header", "", this.offer);
    const title = el("div", "", "", header);
    el("b", "", "Campus Grand Prix", title);
    el("div", "", "Formula SAE  /  One lap", title);
    sportButton(header, "KeyR", "R", "Start");
    const hint = el("div", "gp-switch", "Press ", this.picker);
    el("kbd", "", "[", hint);
    hint.append(" or ");
    el("kbd", "", "]", hint);
    hint.append(" to change difficulty");
    this.picker.prepend(hint);
    this.help.setAttribute("aria-live", "polite");
    const prev = sportButton(this.options, "BracketLeft", "‹", "");
    prev.setAttribute("aria-label", "Previous difficulty");
    this.options.setAttribute("role", "group");
    this.options.setAttribute("aria-label", "Driving difficulty");
    for (const level of prixLevels) {
      const button = el("button", "gp-level", level, this.options);
      button.type = "button";
      button.onpointerdown = (e) => e.stopPropagation();
      button.onclick = () => { this.select(level); button.blur(); };
    }
    const next = sportButton(this.options, "BracketRight", "›", "");
    next.setAttribute("aria-label", "Next difficulty");
    this.select("Easy");
    el("span", "gp-drive", "W  Gas    S  Brake    A / D  Steer", this.controls);
    sportButton(this.controls, "KeyR", "R", "Reset");
    sportButton(this.controls, "KeyQ", "Q", "Leave");
    this.results.prepend(this.flag);
    sportButton(this.actions, "KeyR", "R", "Race again");
    sportButton(this.actions, "KeyQ", "Q", "Leave");
  }

  get selected(): PrixLevel { return this.choice; }

  cycle(direction: number): void {
    this.select(prixLevels[(prixLevels.indexOf(this.choice) + direction + prixLevels.length) % prixLevels.length]!);
  }

  private select(level: PrixLevel): void {
    this.choice = level;
    for (const button of this.options.querySelectorAll(".gp-level")) button.setAttribute("aria-pressed", String(button.textContent === level));
    const tips = { Easy: "Auto-centering and corner assist", Medium: "Light centering. Tap to adjust your line.", Hard: "No centering. Steer out of each turn." };
    text(this.help, tips[level]);
  }

  show(view: GrandPrixView | null): void {
    const phase = view?.phase ?? null;
    if (phase !== this.phase) {
      this.phase = phase;
      const racing = phase === "racing" || phase === "countdown";
      this.root.hidden = !phase;
      this.offer.hidden = phase !== "offer";
      this.controls.hidden = this.timing.hidden = !racing;
      this.results.hidden = phase !== "results";
      if (phase === "offer") this.offer.append(this.picker);
      if (phase === "results") {
        this.actions.before(this.picker);
        text(this.flag, `Campus Grand Prix  /  ${view!.level}`);
      }
      if (racing) this.track ??= circuit(this.map);
      this.minimap.circuit = racing ? this.track!.path : null;
      document.body.classList.toggle("in-gp", racing || phase === "results");
      document.body.classList.toggle("gp-done", phase === "results");
    }
    if (!view) return;
    const { board, elapsed, landmark, countdown, turn, progress } = view;
    this.cue.hidden = phase !== "countdown" && (phase !== "racing" || !turn);
    if (phase === "offer") return;
    if (phase === "results") {
      text(this.finish, formatLap(elapsed));
      text(this.personal, board.best === elapsed ? "Personal best" : board.best ? `Your best  ${formatLap(board.best)}` : "Lap complete");
      const key = JSON.stringify([elapsed, board.online, board.me, board.board]);
      if (key === this.shown) return;
      this.shown = key;
      this.rows.replaceChildren();
      el("div", "gp-ranks", board.online ? "Room  /  Fastest laps" : "Your fastest laps", this.rows);
      for (const lap of standings(board.board, board.me)) {
        const row = el("div", "u-race-rank", "", this.rows);
        row.classList.toggle("mine", board.online ? lap.name === board.me : lap.sec === elapsed);
        el("span", "", `${lap.rank}.  ${lap.name}`, row);
        el("span", "", formatLap(lap.sec), row);
      }
      if (!board.board.length) el("span", "", "Waiting for lap times", this.rows);
      return;
    }
    text(this.time, formatLap(elapsed));
    text(this.best, board.best ? `${view.level}  /  PB ${formatLap(board.best)}` : `${view.level}  /  Grand Prix`);
    text(this.pct, `${Math.floor(progress * 100)}%  /  Next`);
    text(this.name, landmark);
    this.track!.draw(progress);
    if (!this.cue.hidden) {
      this.cue.classList.toggle("lights", phase === "countdown");
      text(this.cue, phase === "countdown" ? `${Math.ceil(countdown)}   ·   Follow the racing line` : turn < 0 ? "←  A   Left" : "Right   D  →");
    }
  }

  dispose(): void {
    this.show(null);
    this.root.remove();
  }
}
