import { K1_HALL, K1_LAP_M, k1At } from "../../shared/k1Track";
import { KART_LIGHTS, KART_TOP_SIZE, type KartRacer, type KartState } from "../net/kart";
import { formatLap } from "../modes/kartRules";
import type { RaceTime } from "../net/race";
import { el, uiRoot } from "./dom";

export type KartTone = "" | "purple" | "green" | "out";
export interface KartRow { name: string; gap: string; me: boolean; tone: KartTone }
export interface KartView {
  lobby: { title: string; next: string; votes: string; keys: string } | null;
  race: { pos: string; lap: string; current: string; last: string; lastTone: KartTone; best: string; bestTone: KartTone } | null;
  board: { title: string; rows: readonly KartRow[]; results: boolean } | null;
  dots: readonly { x: number; z: number; me: boolean }[] | null; // hall-local meters
  lamps: number | null; // lit, of KART_LIGHTS
  flag: { text: string; tone: "yellow" | "blue" | "checker" | "red" } | null;
}

const MODE = { trial: "Time trial", grid: "Grid race" } as const;
export const modeName = (mode: KartState["mode"]): string => MODE[mode];

const text = (node: Element, words: string): void => { if (node.textContent !== words) node.textContent = words; };
const NS = "http://www.w3.org/2000/svg";
const svg = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string>, parent: Element): SVGElementTagNameMap[K] => {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  parent.appendChild(e);
  return e;
};

const PARTY = 36; // pieces of confetti, matching kickHud.ts

/** The race screen: lobby and race panels and the leaderboard down the left, the track map top right, lights and flags in the middle. */
export class KartHud {
  private readonly root = el("div", "u-kart", "", uiRoot());
  private party: HTMLElement | null = null;
  private partyTimer: ReturnType<typeof setTimeout> | undefined;
  private readonly left = el("div", "u-kart-left", "", this.root);
  private readonly lobby = el("div", "u-panel u-kart-lobby", "", this.left);
  private readonly lobbyText = [el("b", "", "", this.lobby), el("div", "", "", this.lobby), el("div", "u-sub", "", this.lobby), el("div", "u-sub", "", this.lobby)] as const;
  private readonly race = el("div", "u-panel u-kart-race", "", this.left);
  private readonly pos = el("b", "u-kart-pos", "", this.race);
  private readonly lap = el("b", "u-kart-lap", "", this.race);
  private readonly times = (["Current", "Last", "Best"] as const).map((label) => { const row = el("div", "u-kart-time", "", this.race); el("span", "u-lbl", label, row); return el("b", "", "", row); });
  private readonly board = el("div", "u-panel u-kart-board", "", this.left);
  private readonly boardTitle = el("div", "u-lbl", "", this.board);
  private readonly rows: Array<{ row: HTMLElement; cells: HTMLElement[] }> = [];
  private readonly map = el("div", "u-panel u-kart-map", "", this.root);
  private readonly mapSvg: SVGSVGElement;
  private readonly dots: SVGCircleElement[] = [];
  private readonly lamps = el("div", "u-panel u-kart-lamps", "", this.root);
  private readonly bulbs = Array.from({ length: KART_LIGHTS }, () => el("i", "", "", this.lamps));
  private readonly flag = el("div", "u-panel u-kart-flag", "", this.root);

  constructor() {
    this.root.hidden = true;
    this.flag.setAttribute("role", "status");
    const { halfX, halfZ } = K1_HALL;
    this.mapSvg = document.createElementNS(NS, "svg");
    this.mapSvg.setAttribute("viewBox", `${-halfX} ${-halfZ} ${halfX * 2} ${halfZ * 2}`);
    this.map.appendChild(this.mapSvg);
    const points = Array.from({ length: Math.ceil(K1_LAP_M / 3) }, (_, i) => { const p = k1At(i * 3); return `${p.x.toFixed(1)},${(-p.z).toFixed(1)}`; });
    svg("polygon", { points: points.join(" "), class: "track" }, this.mapSvg);
    const start = k1At(0);
    svg("circle", { cx: String(start.x), cy: String(-start.z), r: "1.6", class: "line" }, this.mapSvg);
  }

  show(view: KartView | null): void {
    this.root.hidden = !view;
    if (!view) return;
    const { lobby, race, board, dots, lamps, flag } = view;
    this.lobby.hidden = !lobby;
    if (lobby) [lobby.title, lobby.next, lobby.votes, lobby.keys].forEach((words, i) => text(this.lobbyText[i]!, words));
    this.race.hidden = !race;
    if (race) {
      text(this.pos, race.pos); text(this.lap, race.lap);
      [[race.current, ""], [race.last, race.lastTone], [race.best, race.bestTone]].forEach(([words, tone], i) => { text(this.times[i]!, words!); this.times[i]!.dataset.tone = tone!; });
    }
    this.board.hidden = !board;
    if (board) {
      text(this.boardTitle, board.title);
      this.board.classList.toggle("results", board.results);
      while (this.rows.length < board.rows.length) {
        const row = el("div", "u-kart-row", "", this.board);
        this.rows.push({ row, cells: [el("span", "", "", row), el("span", "", "", row), el("span", "", "", row)] });
      }
      this.rows.forEach(({ row, cells }, i) => {
        const r = board.rows[i];
        row.hidden = !r;
        if (!r) return;
        row.classList.toggle("me", r.me);
        row.dataset.tone = r.tone;
        [String(i + 1), r.name, r.gap].forEach((words, k) => text(cells[k]!, words));
      });
    }
    this.map.hidden = !dots;
    if (dots) {
      while (this.dots.length < dots.length) this.dots.push(svg("circle", { r: "2" }, this.mapSvg));
      this.dots.forEach((dot, i) => {
        const d = dots[i];
        dot.style.display = d ? "" : "none";
        if (!d) return;
        dot.setAttribute("cx", d.x.toFixed(1)); dot.setAttribute("cy", (-d.z).toFixed(1));
        dot.setAttribute("class", d.me ? "me" : "");
        if (d.me && this.mapSvg.lastChild !== dot) this.mapSvg.appendChild(dot); // ours on top
      });
    }
    this.lamps.hidden = lamps === null;
    this.bulbs.forEach((b, i) => b.classList.toggle("on", i < (lamps ?? 0)));
    this.flag.hidden = !flag;
    if (flag) { text(this.flag, flag.text); this.flag.dataset.tone = flag.tone; }
  }

  /** Big stamp and confetti burst for a new personal best or all-time record, matching field goal's PERFECT! celebration. */
  celebrate(title: string, subtitle: string, tone: "personal" | "record", calm: boolean): void {
    this.clearParty();
    const party = el("div", calm ? "u-kick-party u-kart-party calm" : "u-kick-party u-kart-party", "", uiRoot());
    party.dataset.tone = tone;
    party.setAttribute("aria-hidden", "true");
    const box = el("div", "u-kart-party-box", "", party);
    el("b", "", title, box);
    if (subtitle) el("span", "", subtitle, box);
    if (!calm) for (let i = 0; i < PARTY; i++) {
      const a = Math.random() * Math.PI * 2, r = 12 + Math.random() * 30, s = el("i", "", "", party).style;
      s.setProperty("--x", `${(Math.cos(a) * r).toFixed(1)}vw`);
      s.setProperty("--y", `${(Math.sin(a) * r * 0.6 - 8).toFixed(1)}vh`);
      s.setProperty("--spin", `${Math.round(Math.random() * 900 - 450)}deg`);
      s.setProperty("--hue", String(Math.floor(Math.random() * 6) * 55));
    }
    this.party = party;
    this.partyTimer = setTimeout(() => this.clearParty(), 2200);
  }

  private clearParty(): void {
    if (this.partyTimer !== undefined) { clearTimeout(this.partyTimer); this.partyTimer = undefined; }
    this.party?.remove();
    this.party = null;
  }

  dispose(): void { this.clearParty(); this.root.remove(); }
}

type Write = (words: string, x: number, y: number, size: number, color: string, align?: CanvasTextAlign, max?: number) => void;
const writer = (g: CanvasRenderingContext2D): Write => {
  g.textBaseline = "middle";
  return (words, x, y, size, color, align = "left", max = g.canvas.width) => { g.font = `700 ${size}px Barlow, sans-serif`; g.fillStyle = color; g.textAlign = align; g.fillText(words, x, y, max); };
};

/** The hall's all time screen: the top ten fastest laps ever driven, best first. */
export function paintRecords(g: CanvasRenderingContext2D, top: readonly RaceTime[]): void {
  const { width: w, height: h } = g.canvas, unit = h / 15, write = writer(g), gold = "#ffd23f";
  const headH = unit * 2, rowH = (h - headH - unit * 0.6) / KART_TOP_SIZE, pad = unit * 0.9;
  g.fillStyle = "#0b0b0e"; g.fillRect(0, 0, w, h);
  g.fillStyle = gold; g.fillRect(0, 0, w, headH);
  write(`TOP ${KART_TOP_SIZE} OF ALL TIME`, w / 2, headH / 2 + unit * 0.05, unit * 1.45, "#0b0b0e", "center", w * 0.92);
  if (!top.length) {
    write("Nobody yet.", w / 2, h * 0.48, unit * 1.8, "#fff", "center");
    write("Drive any lap and this is you.", w / 2, h * 0.66, unit * 0.9, "#b9b9c2", "center");
    return;
  }
  const size = rowH * 0.72, nameMax = w - unit * 9.5;
  top.slice(0, KART_TOP_SIZE).forEach((e, i) => {
    const y = headH + unit * 0.3 + (i + 0.5) * rowH;
    if (i === 0) { g.fillStyle = "rgba(255, 210, 63, 0.16)"; g.fillRect(pad, y - rowH * 0.44, w - pad * 2, rowH * 0.88); }
    else if (i % 2 === 0) { g.fillStyle = "rgba(255, 255, 255, 0.04)"; g.fillRect(pad, y - rowH * 0.44, w - pad * 2, rowH * 0.88); }
    write(String(i + 1), unit * 2.3, y, size, gold, "right");
    write(e.name, unit * 3.2, y, size, "#fff", "left", nameMax);
    write(formatLap(e.sec), w - unit * 1.4, y, size, i === 0 ? gold : "#c58cff", "right");
  });
}

/** The hall's timing boards: the same leaderboard, or an idle screen. */
export function paintBoard(g: CanvasRenderingContext2D, state: KartState | null, order: readonly KartRacer[]): void {
  const { width: w, height: h } = g.canvas, unit = h / 15;
  g.fillStyle = "#0b0b0e"; g.fillRect(0, 0, w, h);
  g.fillStyle = "#d8232f"; g.fillRect(0, 0, w, unit * 2);
  const write = writer(g);
  const live = !!state && order.length > 0;
  write(live ? `${modeName(state.mode).toUpperCase()}${state.phase === "results" ? " RESULTS" : ""}` : "K1 SPEED", w / 2, unit, unit * 1.3, "#fff", "center");
  if (!live) {
    write("Who is fast today?", w / 2, h * 0.45, unit * 1.6, "#fff", "center");
    write("Check in at the desk. Helmets provided, ego optional.", w / 2, h * 0.64, unit * 0.8, "#b9b9c2", "center", w * 0.94);
    return;
  }
  order.forEach((r, i) => {
    const y = unit * (2.7 + i);
    write(String(i + 1), unit, y, unit * 0.8, "#ffd23f");
    write(r.name, unit * 2.4, y, unit * 0.8, r.out ? "#77777f" : "#fff", "left", w * 0.5);
    write(r.best === null ? "" : formatLap(r.best), w - unit * 3, y, unit * 0.8, "#c58cff", "right");
    write(r.out ? "OUT" : r.done ? "FIN" : `L${r.laps}`, w - unit * 0.6, y, unit * 0.8, "#b9b9c2", "right");
  });
}
