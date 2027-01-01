import "./football.css";
import { CONFIG } from "../core/config";
import { type Card, type DefensePlay, type Difficulty, type FootballPlayer, type FootballTeam, type GameState, type OffensePlay, type Side, type TeamId, type TeamStats } from "../sim/footballTypes";
import { el } from "./dom";
import { ANNOUNCER, BLOCKED, cardColors, clockText, COACH_TIPS, type CoachTip, css, DEFENSE_TUTORIAL, DIFFICULTIES, downShort, finalLine, gamePaints, HINTS, HOW_TO_PLAY, KICK_CARDS, type HintId, type Paint, quarterShort, type ResultView, spotText, statRows, teamPaint, TEXT } from "./footballText";
import { splitKeys } from "./howToPlayData";
import { celebrate } from "./kickHud";
import { setSportText } from "./sportBar";
import { edgeMark } from "./waypointMath";

const H = CONFIG.football.hud, NS = "http://www.w3.org/2000/svg";
const INTRO = "vs_fb_intro_v1", TIPS = "vs_fb_tips_v1";

export interface Opponent extends FootballTeam { readonly record: { readonly wins: number; readonly losses: number } }
export interface OpponentsView { readonly teams: readonly Opponent[]; readonly difficulty: Difficulty; readonly friend: boolean } // friend: show "Play a friend"
/** Playing a friend. The host is Vanderbilt (side 0) and waits, the friend (side 1) picks a team, and the match starts right away. */
export interface FriendView {
  readonly phase: "waiting" | "picking"; readonly you: Side;
  readonly teams: readonly [FootballTeam, FootballTeam | null]; readonly choices: readonly Opponent[]; // choices: for the friend, who picks
  readonly note: string;
}
export type Teams = readonly [FootballTeam, FootballTeam];
export interface BugView { readonly teams: Teams; readonly state: GameState; readonly playClock: number | null } // null: not running
export interface CallView {
  readonly firstPlay?: boolean;
  readonly cards: readonly Card[]; readonly defense: boolean; readonly onTry: boolean; // onTry: after a touchdown, so the kick is for one point
  readonly seconds: number; readonly timeouts: number; readonly waiting: boolean; // waiting: you have picked, the other side has not
}
/** CSS pixels from the top left of the window. */
export interface ScreenPoint { readonly x: number; readonly y: number }
export interface FieldView {
  readonly badges: readonly (ScreenPoint | null)[]; // keys 1 to 3, null for none
  readonly primary?: number; // first read, 0 to 2, or -1
  readonly blocked?: ScreenPoint | null;
  readonly held?: { readonly key: number; readonly power: number } | null;
  readonly you: ScreenPoint | null; // over the head of the player you control
  readonly ball: (ScreenPoint & { readonly behind: boolean }) | null; // the arrow shows by itself when this is off the screen. behind: the camera
  readonly stamina: number | null; // 0 to 1
  readonly man: Pick<FootballPlayer, "name" | "number" | "pos"> & { readonly side: Side }; // the player you control
}
export interface FinalView { readonly teams: Teams; readonly score: readonly [number, number]; readonly stats: readonly [TeamStats, TeamStats]; readonly friend: boolean }
/** What the screens ask for. Keys of the match itself (1 to 6, T, L) are read by the game system; these are the clicks, and the keys of the full screens. */
export interface FootballHudCallbacks {
  opponent(team: TeamId, difficulty: Difficulty): void; friend(): void; back(): void;
  friendTeam(team: TeamId): void; friendBack(): void;
  card(index: number): void; timeout(): void; skip(): void; askLeave(): void;
  leave(): void; stay(): void; again(): void; done(): void;
}

// The drawing on a play card, straight from the play's own numbers.

export type Mark =
  | { readonly kind: "dot"; readonly x: number; readonly y: number; readonly role: "us" | "ball" | "them" }
  | { readonly kind: "line"; readonly points: readonly (readonly [number, number])[]; readonly role: "route" | "carry" | "rush" | "blitz" | "man" | "drop"; readonly arrow: boolean }
  | { readonly kind: "bar"; readonly x: number; readonly y: number }
  | { readonly kind: "zone"; readonly x: number; readonly y: number; readonly rx: number; readonly ry: number };
export interface PlayArt { readonly box: readonly [number, number, number, number]; readonly marks: readonly Mark[] } // box: an SVG viewBox. y 0 is the line of scrimmage

const DEEP = 17, BACK = 8, HALF = 25; // yards drawn past the line of scrimmage, behind it, and to each side
/** Where an ordinary offense stands in front of a drawn defense, in OFFENSE_SLOTS order. What they really line up in is not known yet. */
const SPREAD: readonly (readonly [number, number])[] = [[0, -5], [-2, -5.2], [-16, -0.6], [16, -0.6], [-8.5, -1.6], [-1.6, -0.6], [1.6, -0.6]];
/** Widen the middle so the back and the linemen still read as separate dots on a small card. */
const wide = (x: number): number => Math.sign(x) * (Math.min(Math.abs(x), 5) * 1.6 + Math.max(0, Math.abs(x) - 5) * 0.9);
/** True for the first ten yards, then ever shorter, so a 40 yard route still ends on the card. */
const deep = (z: number): number => (z <= 10 ? z : 10 + (DEEP - 11) * (1 - Math.exp((10 - z) / 12)));

export function offenseArt(play: OffensePlay): PlayArt {
  const at = (x: number, z: number): [number, number] => [wide(x), -deep(z)];
  const under: Mark[] = [], dots: Mark[] = [];
  play.jobs.forEach((job, i) => {
    const [x, z] = play.line[i]!, [px, py] = at(x, z);
    if (job.kind === "route") {
      const out = x < 0 ? -1 : 1; // dx is toward the nearer sideline
      under.push({ kind: "line", role: "route", arrow: true, points: [[px, py], ...job.steps.map(([dx, dz]) => at(x + dx * out, z + dz))] });
    } else if (job.kind === "carry") under.push({ kind: "line", role: "carry", arrow: true, points: [[px, py], ...(Math.abs(x) > 5 ? [at(0, -3.5)] : []), at(job.dx, -0.5), at(job.dx * 1.15, 6)] }); // a receiver comes round behind the line
    else if (job.kind !== "quarterback") under.push({ kind: "bar", x: px + (job.kind === "runBlock" ? Math.sign(job.dx) * 0.8 : 0), y: py - (job.kind === "runBlock" ? 2.4 : 1.7) }); // a run block is met further on
    dots.push({ kind: "dot", x: px, y: py, role: job.kind === "quarterback" || job.kind === "carry" ? "ball" : "us" });
  });
  return { box: [-HALF, -DEEP, HALF * 2, DEEP + BACK], marks: [...under, ...dots] };
}

/** Seen from behind the defense, as it is played: they stand at the bottom and rush up the card. */
export function defenseArt(play: DefensePlay): PlayArt {
  const at = (x: number, z: number): [number, number] => [-wide(x), deep(z)];
  const zones: Mark[] = [], under: Mark[] = [], dots: Mark[] = SPREAD.map(([x, z]) => { const [px, py] = at(x, z - 0.6); return { kind: "dot", role: "them", x: px, y: py }; });
  play.jobs.forEach((job, i) => {
    const [x, z] = play.line[i]!, from = at(x, z + 0.6);
    if (job.kind === "zone") {
      const zx = -wide(job.x), near = deep(Math.max(0, job.z - job.r)), far = deep(job.z + job.r), zy = (near + far) / 2;
      zones.push({ kind: "zone", x: zx, y: zy, rx: job.r * 0.9, ry: (far - near) / 2 });
      if (Math.hypot(zx - from[0], zy - from[1]) > 2) under.push({ kind: "line", role: "drop", arrow: false, points: [from, [zx, zy]] });
    } else if (job.kind === "man") {
      const [rx, rz] = SPREAD[job.slot]!;
      under.push({ kind: "line", role: "man", arrow: false, points: [from, at(rx, rz - 0.6)] });
    } else under.push({ kind: "line", role: job.kind === "blitz" ? "blitz" : "rush", arrow: true, points: [from, job.kind === "contain" ? at(x + Math.sign(x) * 2, -1) : at(x * 0.8, -1), at(job.kind === "contain" ? x : x * 0.55, -4)] });
    dots.push({ kind: "dot", role: "us", x: from[0], y: from[1] });
  });
  return { box: [-HALF, -BACK, HALF * 2, DEEP + BACK], marks: [...zones, ...under, ...dots] };
}

/** Which button the arrow key goes to: the closest one that way, sideways distance counting double. Stays put when there is none. */
export function arrowTarget(boxes: readonly { readonly x: number; readonly y: number }[], from: number, dx: number, dy: number): number {
  const a = boxes[from];
  let best = from, cost = Infinity;
  if (a) boxes.forEach((b, i) => {
    const on = (b.x - a.x) * dx + (b.y - a.y) * dy, off = Math.abs((b.x - a.x) * dy) + Math.abs((b.y - a.y) * dx);
    if (on > 1 && on + off * 2 < cost) { best = i; cost = on + off * 2; }
  });
  return best;
}

// Pieces

const svg = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent: Element): SVGElementTagNameMap[K] => {
  const e = parent.appendChild(document.createElementNS(NS, tag));
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
};
function button(parent: HTMLElement, cls: string, words: string, does: () => void, key = ""): HTMLButtonElement {
  const b = el("button", cls, "", parent);
  b.type = "button";
  if (key) el("kbd", "", key, b);
  b.append(words);
  b.onpointerdown = (e) => e.stopPropagation(); // not a click on the world
  b.onclick = () => { if (!b.closest(".u-fb-screen")) b.blur(); does(); }; // Space snaps the ball next, it must not press a card again
  return b;
}
/** side: for the two teams of a game, set on the root. */
const paintOn = (node: HTMLElement, p: Paint, side: Side | "" = ""): void => { const c = cardColors(p); for (const k of ["main", "edge", "ink"] as const) node.style.setProperty(`--${k}${side}`, css(c[k])); };

/** The logo on a white disc. With no logo, or one that does not load, the short name on the team's own color turned round. */
function crest(parent: HTMLElement, team: FootballTeam): HTMLElement {
  const disc = el("span", "u-fb-crest", "", parent);
  el("b", "", team.short, disc);
  disc.setAttribute("aria-hidden", "true"); // the name is always written beside it
  if (!team.logo) return disc;
  const img = el("img", "", "", disc);
  img.alt = "";
  img.onload = () => disc.classList.add("has");
  img.onerror = () => img.remove();
  img.src = team.logo;
  return disc;
}

function drawArt(parent: HTMLElement, art: PlayArt): void {
  const root = svg("svg", { viewBox: art.box.join(" "), class: "u-fb-art", "aria-hidden": "true" }, parent);
  const [left, top, w, h] = art.box;
  for (const y of [-15, -10, -5, 5, 10, 15]) if (y > top && y < top + h) svg("path", { d: `M ${left} ${y} H ${left + w}`, class: "yard" }, root);
  svg("path", { d: `M ${left} 0 H ${left + w}`, class: "scrimmage" }, root);
  for (const m of art.marks) {
    if (m.kind === "dot") svg("circle", { cx: m.x, cy: m.y, r: m.role === "them" ? 0.75 : 0.95, class: m.role }, root);
    else if (m.kind === "bar") svg("path", { d: `M ${m.x - 1} ${m.y} h 2`, class: "bar" }, root);
    else if (m.kind === "zone") svg("ellipse", { cx: m.x, cy: m.y, rx: m.rx, ry: m.ry, class: "zone" }, root);
    else {
      svg("polyline", { points: m.points.map((p) => p.map((v) => v.toFixed(2)).join(",")).join(" "), class: m.role }, root);
      if (!m.arrow) continue;
      const [x, y] = m.points.at(-1)!, [bx, by] = m.points.at(-2)!, turn = (Math.atan2(y - by, x - bx) * 180) / Math.PI;
      svg("path", { d: "M 0.9 0 L -1.1 -1.2 L -1.1 1.2 Z", transform: `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${turn.toFixed(1)})`, class: `tip ${m.role}` }, root);
    }
  }
}
function kickArt(parent: HTMLElement, kind: "punt" | "fieldGoal" | "kickoff" | "onside"): void {
  if (kind === "kickoff" || kind === "onside") {
    const short = kind === "onside", x = short ? 12 : 0, y = short ? -6 : -13;
    return drawArt(parent, { box: [-HALF, -DEEP, HALF * 2, DEEP + BACK], marks: [
      { kind: "zone", x, y, rx: 6, ry: 3 },
      { kind: "line", role: "carry", points: short ? [[0, 3], [4, -2], [6, -1], [x, y]] : [[0, 3], [x, y]], arrow: true },
      ...[-18, -12, -6, 0, 6, 12, 18].map((x) => ({ kind: "dot", x, y: x ? 2 : 4, role: x ? "us" : "ball" } as const)),
    ] });
  }
  const punt = kind === "punt";
  const root = svg("svg", { viewBox: "-25 -17 50 25", class: "u-fb-art", "aria-hidden": "true" }, parent);
  if (!punt) svg("path", { d: "M 0 5 V -3 M -6 -14 V -3 H 6 V -14", class: "posts" }, root);
  svg("path", { d: punt ? "M -18 4 Q 2 -30 18 0" : "M 0 7 Q 5 -4 1 -10", class: "flight" }, root);
  svg("ellipse", { cx: punt ? 18 : 1, cy: punt ? 1 : -10, rx: 1.3, ry: 2, class: "leather" }, root);
}

const cardWords = (c: Card, onTry: boolean): { readonly name: string; readonly blurb: string } =>
  "play" in c ? c.play : KICK_CARDS[onTry && c.kind === "fieldGoal" ? "onePoint" : c.kind];

/** A full screen with buttons: it takes the keyboard while it is up. start: what Enter does on a team card. */
interface Screen { readonly root: HTMLElement; key: string; first: () => HTMLElement | null | undefined; start: (() => void) | null; esc: () => void; at: number }

/** Everything on the football game's screen that is not 3D. Each show takes a small view and null to hide, and may be called every frame: nothing is touched that did not change. */
export class FootballHud {
  private readonly root: HTMLElement;
  private readonly bug: HTMLElement;
  private readonly sides: { box: HTMLElement; score: HTMLElement; marks: HTMLElement[] }[] = [];
  private readonly bugWords: Record<"quarter" | "clock" | "down" | "spot" | "play", HTMLElement>;
  private readonly result: HTMLElement; private readonly line: HTMLElement; private readonly announcer: HTMLElement;
  private readonly moment: HTMLElement; private readonly momentWords: [HTMLElement, HTMLElement];
  private readonly low: HTMLElement;
  private readonly hint: HTMLElement; private readonly hintWords: HTMLElement; private readonly hintSkip: HTMLElement;
  private readonly man: HTMLElement; private readonly manWords: readonly [HTMLElement, HTMLElement, HTMLElement]; // number, name, position
  private readonly stamina: HTMLElement; private readonly staminaFill: HTMLElement;
  private readonly call: HTMLElement; private readonly callWords: HTMLElement; private readonly callClock: HTMLElement;
  private readonly timeout: HTMLButtonElement; private readonly timeoutLeft: HTMLElement; private readonly callSkip: HTMLElement; private readonly row: HTMLElement;
  private readonly field: HTMLElement; private readonly badges: HTMLElement[]; private readonly you: HTMLElement; private readonly arrow: HTMLElement;
  private readonly blocked: HTMLElement; private readonly tutorial: HTMLElement;
  private solo = false;
  private introSeen = false;
  private readonly seen = new Set<string>();
  private tip: CoachTip | null = null;
  private tipOpen = false;
  private tipAt = 0;
  private readonly screens: Record<"guide" | "leave" | "final" | "friend" | "opponents", Screen>; // the topmost first
  private readonly drawn = new Map<string, string>(); // what each part shows now
  private bugTeams: Teams | null = null;
  private w = window.innerWidth; private h = window.innerHeight; // kept, since asking each frame makes the browser lay the page out

  /** calm: "Reduce camera motion" of the settings. The system's own reduced motion setting is honored either way. */
  constructor(parent: HTMLElement, private readonly on: FootballHudCallbacks, private readonly calm: () => boolean = () => false) {
    const root = this.root = el("div", "u-fb", "", parent);

    this.field = el("div", "u-fb-field", "", root);
    this.badges = [1, 2, 3].map((n) => { const b = el("div", "u-fb-badge", "", this.field); el("b", "", String(n), b); return b; });
    this.you = el("div", "u-fb-you", "", this.field);
    this.blocked = el("div", "u-fb-blocked", "", this.field);
    keyLine(this.blocked, BLOCKED);
    this.arrow = el("div", "u-fb-arrow", "", this.field);
    svg("path", { d: "M 12 2 L 21 20 L 12 15.5 L 3 20 Z" }, svg("svg", { viewBox: "0 0 24 24", "aria-hidden": "true" }, this.arrow));

    this.bug = el("div", "u-panel u-fb-bug", "", root);
    for (let i = 0; i < 2; i++) this.sides.push({ box: el("div", "u-fb-side", "", this.bug), score: el("b", "u-fb-score"), marks: [0, 1, 2].map(() => el("i")) });
    const time = el("div", "u-fb-time", "", this.bug);
    const down = el("div", "u-fb-down", "", this.bug);
    this.bugWords = { quarter: el("span", "", "", time), clock: el("b", "", "", time), down: el("b", "", "", down), spot: el("span", "", "", down), play: el("div", "u-fb-play", "", this.bug) };
    const help = button(this.bug, "u-btn u-fb-help", "?", () => this.showGuide());
    help.title = HOW_TO_PLAY.title;
    help.setAttribute("aria-label", HOW_TO_PLAY.title);

    const top = el("div", "u-fb-top", "", root);
    this.result = el("div", "u-panel u-fb-result", "", top);
    this.result.setAttribute("role", "status");
    this.line = el("b", "", "", this.result);
    this.announcer = el("div", "u-panel u-fb-announcer", "", top);
    this.announcer.setAttribute("role", "status");

    this.moment = el("div", "u-panel u-fb-moment", "", root);
    this.moment.setAttribute("role", "status");
    this.momentWords = [el("b", "", "", this.moment), el("span", "", "", this.moment)];

    this.low = el("div", "u-fb-low", "", root);
    this.man = el("div", "u-panel u-fb-man", "", this.low);
    this.manWords = [el("b", "", "", this.man), el("span", "", "", this.man), el("i", "", "", this.man)];
    this.stamina = el("div", "u-fb-stamina", "", this.low);
    this.stamina.setAttribute("aria-hidden", "true");
    this.staminaFill = el("i", "", "", this.stamina);
    this.hint = el("div", "u-panel u-fb-hint", "", this.low);
    this.hintWords = el("span", "", "", this.hint);
    this.hintSkip = button(this.hint, "u-btn u-fb-skip", TEXT.skip, () => { if (this.tipOpen) this.showCoach(null); on.skip(); });
    this.call = el("div", "u-fb-call", "", this.low);
    const head = el("div", "u-panel u-fb-callhead", "", this.call);
    this.callClock = el("b", "u-fb-play", "", head);
    this.callWords = el("span", "", "", head);
    this.callSkip = button(head, "u-btn u-fb-skip", TEXT.skip, () => { if (this.tipOpen) this.showCoach(null); on.skip(); });
    this.timeout = button(head, "u-btn", TEXT.timeout, () => { if (this.tipOpen) this.showCoach(null); on.timeout(); }, "T");
    this.timeoutLeft = el("span", "u-fb-count", "", this.timeout);
    button(head, "u-btn", TEXT.leave, () => on.askLeave(), "L");
    this.row = el("div", "u-fb-cards", "", this.call);

    this.tutorial = el("aside", "u-panel u-fb-coach", "", this.low);
    this.tutorial.hidden = true;
    this.tutorial.setAttribute("aria-live", "polite");
    try {
      this.introSeen = localStorage.getItem(INTRO) === "1";
      const tips = localStorage.getItem(TIPS);
      if (tips) for (const tip of tips.split(",")) this.seen.add(tip);
      else if (localStorage.getItem("vs_fb_def_tut_v1") === "1") this.seen.add("defense");
    } catch { /* Storage is optional. */ }

    const screen = (label: string, esc: () => void): Screen => {
      const s = el("div", "u-fb-screen", "", root);
      s.setAttribute("role", "dialog"); s.setAttribute("aria-modal", "true"); s.setAttribute("aria-label", label);
      s.onpointerdown = (e) => e.stopPropagation();
      return { root: s, key: "", first: () => null, start: null, esc, at: 0 };
    };
    const guide = screen(HOW_TO_PLAY.title, () => {
      if (this.solo && !this.introSeen) this.finishIntro(true);
      this.open(guide, null, () => {});
      this.screens.opponents.root.querySelector<HTMLButtonElement>(".u-fb-learn")?.focus({ preventScroll: true });
    });
    guide.root.classList.add("u-fb-guide");
    guide.root.onclick = (e) => { if (e.target === guide.root) guide.esc(); };
    this.screens = { guide, leave: screen(TEXT.leaveTitle, () => on.stay()), final: screen("Final", () => on.done()), friend: screen(TEXT.friendTitle, () => on.friendBack()), opponents: screen(TEXT.chooseTitle, () => on.back()) };
    for (const part of [this.field, this.bug, this.result, this.announcer, this.moment, this.man, this.stamina, this.hint, this.call, ...Object.values(this.screens).map((s) => s.root)]) part.hidden = true;
    window.addEventListener("keydown", this.onKey, true);
    window.addEventListener("resize", this.onResize);
  }

  /** Against a friend no drive is skipped. */
  friendly(on: boolean): void { this.root.classList.toggle("friendly", on); }

  /** The 15 cards, the difficulty and "Play a friend". */
  showOpponents(view: OpponentsView | null): void {
    this.open(this.screens.opponents, view && [view.friend, view.teams.map((t) => t.id)], (s) => {
      const { teams, friend } = view!, panel = el("div", "u-panel u-fb-pick", "", s.root);
      let difficulty = view!.difficulty;
      heading(panel, TEXT.chooseTitle, TEXT.chooseSub);
      const chosen = this.teamGrid(panel, teams, s), foot = el("div", "u-fb-foot", "", panel);
      button(foot, "u-btn", TEXT.back, () => this.on.back());
      button(foot, "u-btn u-fb-learn", HOW_TO_PLAY.title, () => this.showGuide());
      const levels = el("div", "u-fb-levels", "", foot);
      levels.setAttribute("role", "group"); levels.setAttribute("aria-label", "Difficulty");
      const picks = DIFFICULTIES.map(([id, label]) => button(levels, "u-btn", label, () => { difficulty = id; light(); }));
      const light = (): void => picks.forEach((b, i) => b.setAttribute("aria-pressed", String(DIFFICULTIES[i]![0] === difficulty)));
      light();
      if (friend) button(foot, "u-btn", TEXT.friend, () => this.on.friend());
      s.start = () => this.on.opponent(chosen(), difficulty);
      button(foot, "u-btn primary", TEXT.kickOff, s.start);
    });
  }

  startTutorial(solo: boolean): void {
    this.solo = solo;
    this.showCoach(null);
    if (solo && !this.introSeen) this.showGuide(true);
  }

  private finishIntro(skip: boolean): void {
    this.introSeen = true;
    if (skip) this.skipTips();
    try { localStorage.setItem(INTRO, "1"); } catch { /* Remember for this session. */ }
  }

  private replay(): void {
    this.introSeen = false;
    this.seen.clear();
    this.showCoach(null);
    try {
      localStorage.removeItem(INTRO);
      localStorage.removeItem(TIPS);
      localStorage.removeItem("vs_fb_def_tut_v1");
    } catch { /* Remember for this session. */ }
    if (this.solo) this.showGuide(true);
    else this.screens.guide.esc(); // From the picker or a friend game, wait for the next solo kickoff.
  }

  private showGuide(intro = false): void {
    this.open(this.screens.guide, [intro], (s) => {
      const panel = el("div", "u-panel", "", s.root);
      const head = heading(panel, HOW_TO_PLAY.title, "");
      el("span", "", HOW_TO_PLAY.live, head);
      const strip = el("div", "u-fb-levels", "", head);
      strip.setAttribute("role", "tablist");
      strip.setAttribute("aria-label", HOW_TO_PLAY.title);
      const pages = el("div", "u-fb-pages", "", panel), foot = el("div", "u-fb-foot", "", panel);
      let current = 0;
      const tabs = HOW_TO_PLAY.tabs.map(({ title, rows }, i) => {
        const tab = button(strip, "u-btn", title, () => select(i));
        const page = el("div", "u-fb-page", "", pages);
        tab.id = `fb-tab-${i}`; page.id = `fb-page-${i}`;
        tab.setAttribute("role", "tab"); tab.setAttribute("aria-controls", page.id);
        page.setAttribute("role", "tabpanel"); page.setAttribute("aria-labelledby", tab.id);
        if (!i) drawField(page);
        const glossary = title === "Plays & Terms";
        if (glossary) page.classList.add("u-fb-glossary");
        for (const [label, words] of rows) {
          const entry = glossary ? el("div", "", "", page) : page;
          el("b", "", label, entry);
          keyLine(el("p", "", "", entry), words);
        }
        return { tab, page };
      });
      const prev = button(foot, "u-btn", HOW_TO_PLAY.prev, () => select(current - 1));
      const next = button(foot, "u-btn", HOW_TO_PLAY.next, () => select(current + 1));
      if (intro) {
        button(foot, "u-btn", HOW_TO_PLAY.skip, s.esc);
        button(foot, "u-btn primary", HOW_TO_PLAY.start, () => { this.finishIntro(false); s.esc(); });
      } else {
        button(foot, "u-btn", HOW_TO_PLAY.replay, () => this.replay());
        button(foot, "u-btn primary", TEXT.done, s.esc);
      }
      function select(index: number): void {
        current = index;
        tabs.forEach(({ tab, page }, i) => {
          tab.setAttribute("aria-selected", String(i === index));
          tab.tabIndex = i === index ? 0 : -1;
          page.setAttribute("aria-hidden", String(i !== index));
        });
        prev.disabled = index === 0;
        next.disabled = index === tabs.length - 1;
        pages.scrollTop = 0;
        tabs[index]!.tab.focus({ preventScroll: true });
      }
      s.first = () => tabs[current]!.tab;
      select(0);
    });
  }

  showFriend(view: FriendView | null): void {
    this.open(this.screens.friend, view && [view.phase, view.you, view.teams[0].id, view.teams[1]?.id ?? "", view.note, view.choices.length], (s) => {
      const { phase, you, teams, note, choices } = view!, picking = phase === "picking" && you === 1;
      const panel = el("div", picking ? "u-panel u-fb-pick" : "u-panel u-fb-card", "", s.root);
      heading(panel, picking ? TEXT.friendPick : TEXT.friendTitle, picking ? TEXT.friendPickSub : note || (phase === "waiting" ? TEXT.waiting : TEXT.friendPicking)).setAttribute("role", "status");
      const chosen = picking ? this.teamGrid(panel, choices, s) : null;
      if (!picking) {
        const row = el("div", "u-fb-match", "", panel);
        teams.forEach((team) => {
          const box = el("div", team ? "u-fb-seat" : "u-fb-seat empty", "", row);
          if (team) { paintOn(box, teamPaint(team)); crest(box, team); } else el("span", "u-fb-crest", "", box).append(el("b", "", "?"));
          el("b", "u-fb-name", team?.name ?? "Your friend", box);
        });
      }
      const foot = el("div", "u-fb-foot", "", panel);
      const back = button(foot, "u-btn", TEXT.back, () => this.on.friendBack());
      if (chosen) { s.start = () => this.on.friendTeam(chosen()); button(foot, "u-btn primary", TEXT.pickTeam, s.start); return; }
      s.first = () => back;
    });
  }

  showBug(view: BugView | null): void {
    document.body.classList.toggle("is-football", !!view); // football.css puts the campus HUD away
    this.bug.hidden = !view;
    if (!view) return;
    const { teams, state: s, playClock } = view;
    if (this.bugTeams?.[0] !== teams[0] || this.bugTeams[1] !== teams[1]) {
      this.bugTeams = teams;
      const paints = gamePaints(teams);
      for (const i of [0, 1] as const) paintOn(this.root, paints[i], i); // the result line uses them too
      this.sides.forEach(({ box, score, marks }, i) => {
        box.replaceChildren();
        paintOn(box, paints[i]!);
        crest(box, teams[i]!);
        const name = el("div", "u-fb-who", "", box), top = el("div", "", "", name);
        el("b", "", teams[i]!.short, top).title = teams[i]!.name;
        const ball = svg("g", { transform: "rotate(-28 12 7)" }, svg("svg", { viewBox: "0 -2.5 24 19", class: "u-fb-has", "aria-hidden": "true" }, top));
        svg("path", { d: "M 1 7 Q 12 -5 23 7 Q 12 19 1 7 Z" }, ball); svg("path", { d: "M 9 7 H 15 M 5 2.6 V 11.4 M 19 2.6 V 11.4", class: "lace" }, ball);
        const left = el("span", "u-fb-marks", "", name);
        left.setAttribute("role", "img");
        left.append(...marks);
        box.append(score);
      });
    }
    this.sides.forEach(({ box, score, marks }, i) => {
      const side = i as Side, has = s.offense === side && s.stage !== "over", left = s.timeouts[side];
      setSportText(score, String(s.score[side]));
      if (this.changed(`side${i}`, `${has} ${left}`)) {
        box.classList.toggle("has", has);
        marks.forEach((m, n) => m.classList.toggle("on", n < left));
        marks[0]!.parentElement!.setAttribute("aria-label", `${left} timeouts left`);
      }
    });
    const w = this.bugWords, over = s.stage === "over", late = playClock !== null && playClock <= H.lateSec;
    setSportText(w.quarter, over ? "" : quarterShort(s.quarter));
    setSportText(w.clock, over || s.quarter > 4 ? "" : clockText(s.clock)); // no clock in overtime
    setSportText(w.down, downShort(s)); setSportText(w.spot, spotText(s, teams));
    w.play.hidden = playClock === null || over;
    setSportText(w.play, String(Math.max(0, Math.ceil(playClock ?? 0))));
    if (this.changed("late", String(late))) w.play.classList.toggle("late", late);
  }

  /** The play cards along the bottom. No cards: only the head of the row, for a side with nothing to choose. */
  showCall(view: CallView | null): void {
    this.call.hidden = !view;
    if (!view) return;
    const { cards, defense, onTry, seconds, timeouts, waiting, firstPlay } = view;
    const dealt = this.changed("cards", `${onTry} ${cards.map((c) => (c.kind === "offense" || c.kind === "defense" ? `${c.kind} ${c.play.id}` : c.kind)).join(", ")}`);
    if (dealt) {
      this.row.replaceChildren(...cards.map((c, i) => {
        const words = cardWords(c, onTry), b = button(this.row, "u-panel u-fb-play-card", "", () => {
          if (this.tipOpen && (this.tip === "call" || this.tip === "fourth")) this.showCoach(null);
          this.on.card(i);
        }), top = el("span", "u-fb-play-name", "", b);
        el("kbd", "", String(i + 1), top); el("b", "", words.name, top);
        if (c.kind === "offense") drawArt(b, offenseArt(c.play)); else if (c.kind === "defense") drawArt(b, defenseArt(c.play)); else kickArt(b, c.kind);
        el("span", "u-fb-blurb", words.blurb, b);
        return b;
      }));
    }
    if (this.changed("call", `${defense} ${timeouts} ${waiting} ${firstPlay}`) || dealt) {
      this.callSkip.hidden = !defense;
      setSportText(this.timeoutLeft, String(timeouts));
      this.timeout.disabled = timeouts <= 0;
      this.timeout.setAttribute("aria-label", `${TEXT.timeout}, ${timeouts} left`);
      this.row.classList.toggle("waiting", waiting);
      for (const b of this.row.querySelectorAll("button")) b.disabled = waiting;
      keyLine(this.callWords, waiting || !cards.length ? TEXT.waitingCall : firstPlay ? HINTS.firstCall : HINTS.call.replace("[6]", `[${cards.length}]`));
    }
    setSportText(this.callClock, String(Math.max(0, Math.ceil(seconds))));
    if (this.changed("callLate", String(seconds <= H.lateSec))) this.callClock.classList.toggle("late", seconds <= H.lateSec);
  }

  /** What the keys do now, one line of HINTS. On defense it brings the skip button. */
  showHint(id: HintId | null, firstPlay = false): void {
    if (id === "set" && firstPlay) id = "firstSnap";
    if (!this.changed("hint", id ?? "")) return;
    this.hint.hidden = !id;
    if (!id) return;
    keyLine(this.hintWords, HINTS[id]);
    this.hintSkip.hidden = id !== "defense";
  }

  private skipTips(): void {
    this.seen.add("all");
    this.showCoach(null);
    this.saveTips();
  }

  private saveTips(): void {
    try { localStorage.setItem(TIPS, [...this.seen].join(",")); } catch { /* Remember for this session. */ }
  }

  /** Keep the tip on screen for the whole moment, including repeated frames. In solo mode it pauses play until acknowledged. */
  showCoach(id: CoachTip | null): void {
    if (id === this.tip || (id && (!this.solo || !this.introSeen))) return;
    this.tip = id;
    const panel = this.tutorial;
    if (!id || this.seen.has("all") || this.seen.has(id)) {
      this.tipOpen = false;
      panel.hidden = true;
      return;
    }
    this.seen.add(id);
    this.saveTips();
    this.tipOpen = true;
    this.tipAt = performance.now();
    panel.replaceChildren();
    panel.classList.toggle("u-fb-deftut", id === "defense");
    panel.classList.toggle("u-fb-kicktip", id === "kick");
    const head = el("div", "u-fb-coach-head", "", panel);
    el("b", "", id === "defense" ? DEFENSE_TUTORIAL.title : "Coach", head);
    el("small", "u-fb-coach-paused", HOW_TO_PLAY.paused, head);
    if (id === "defense") for (const line of DEFENSE_TUTORIAL.lines) keyLine(el("span", "", "", panel), line);
    else keyLine(el("span", "", "", panel), COACH_TIPS[id]);
    const actions = el("div", "u-fb-coach-actions", "", panel);
    button(actions, "u-btn primary", DEFENSE_TUTORIAL.dismiss, () => this.showCoach(null));
    button(actions, "u-btn", HOW_TO_PLAY.skipTips, () => this.skipTips());
    panel.hidden = false;
  }

  showField(view: FieldView | null): void {
    this.field.hidden = this.man.hidden = !view;
    const stamina = view?.stamina ?? null;
    this.stamina.hidden = stamina === null;
    if (stamina !== null && this.changed("stamina", stamina.toFixed(2))) {
      this.staminaFill.style.transform = `scaleX(${stamina.toFixed(2)})`;
      this.stamina.classList.toggle("low", stamina < 0.25);
    }
    if (!view) return;
    const { number, name, pos, side } = view.man;
    if (this.changed("man", `${side} ${number} ${name} ${pos}`)) {
      this.man.dataset.side = String(side);
      [String(number), name, pos].forEach((text, i) => { this.manWords[i]!.textContent = text; this.manWords[i]!.hidden = !text; });
    }
    this.badges.forEach((b, i) => {
      const raw = view.badges[i] ?? null, pad = H.badgePad;
      const clamped = raw ? { x: Math.min(this.w - pad, Math.max(pad, raw.x)), y: Math.min(this.h - pad, Math.max(pad, raw.y)) } : null;
      this.place(b, `badge${i}`, clamped);
      b.classList.toggle("primary", view.primary === i);
    });
    this.place(this.you, "you", view.you);
    this.place(this.blocked, "blocked", view.blocked ?? null);
    const mark = view.ball && edgeMark(view.ball.x, view.ball.y, view.ball.behind, this.w, this.h, H.arrowInset);
    const off = !!mark && (view.ball!.behind || view.ball!.x < 0 || view.ball!.y < 0 || view.ball!.x > this.w || view.ball!.y > this.h); // not merely under the score bug
    this.place(this.arrow, "arrow", off ? mark : null, off ? ` rotate(${mark!.angle.toFixed(2)}rad)` : "");
  }

  /** The result of a play (resultView), or any other short note as { text, size: "small", side: null, cheer: false }. */
  showResult(view: ResultView | null): void {
    if (!this.changed("result", view ? `${view.size} ${view.side} ${view.text}` : "")) return;
    this.result.hidden = !view;
    if (!view) return;
    this.root.classList.toggle("calm", this.calm());
    this.line.textContent = view.text;
    this.result.dataset.size = view.size;
    this.result.dataset.side = String(view.side ?? "");
    if (view.cheer) celebrate(this.calm() || matchMedia("(prefers-reduced-motion: reduce)").matches, "");
  }

  /** Null hides it. */
  showAnnouncer(line: keyof typeof ANNOUNCER | null): void {
    this.announcer.hidden = !line;
    if (line) setSportText(this.announcer, ANNOUNCER[line]);
  }

  /** The card at the start of a quarter, at halftime and in overtime: a title, and the score under it. */
  showMoment(view: { readonly title: string; readonly sub: string } | null): void {
    this.moment.hidden = !view;
    if (view) { this.root.classList.toggle("calm", this.calm()); [view.title, view.sub].forEach((words, i) => setSportText(this.momentWords[i]!, words)); }
  }

  showFinal(view: FinalView | null): void {
    this.open(this.screens.final, view && [view.teams[0].id, view.teams[1].id, view.score, view.friend], (s) => {
      const { teams, score, stats, friend } = view!, panel = el("div", "u-panel u-fb-card wide", "", s.root), paints = gamePaints(teams);
      heading(panel, finalLine(teams, score, friend), "");
      const row = el("div", "u-fb-match", "", panel);
      teams.forEach((team, i) => {
        const box = el("div", "u-fb-seat", "", row);
        paintOn(box, paints[i]!); crest(box, team);
        el("b", "u-fb-name", team.name, box); el("b", "u-fb-points", String(score[i]), box);
      });
      const table = el("table", "u-fb-stats", "", panel), head = el("tr", "", "", el("thead", "", "", table)), body = el("tbody", "", "", table);
      for (const words of [teams[0].short, "", teams[1].short]) el("th", "", words, head).scope = "col";
      for (const [a, label, b] of statRows(stats)) { const tr = el("tr", "", "", body); el("td", "", a, tr); el("th", "", label, tr).scope = "row"; el("td", "", b, tr); }
      const foot = el("div", "u-fb-foot", "", panel);
      button(foot, "u-btn", TEXT.done, () => this.on.done());
      const again = button(foot, "u-btn primary", TEXT.again, () => this.on.again());
      s.first = () => again;
    });
  }

  /** Asked on L. Nothing is left until Leave is pressed. */
  showLeave(open: boolean): void {
    this.open(this.screens.leave, open ? [1] : null, (s) => {
      const panel = el("div", "u-panel u-fb-card", "", s.root);
      heading(panel, TEXT.leaveTitle, TEXT.leaveBody);
      const foot = el("div", "u-fb-foot", "", panel);
      button(foot, "u-btn", TEXT.leave, () => this.on.leave());
      const stay = button(foot, "u-btn primary", TEXT.stay, () => this.on.stay());
      s.first = () => stay;
    });
  }

  /** True while a full screen is up: the mouse must be free and the game's keys off. */
  get blocking(): boolean { return !!this.top(); }
  /** True while a solo live coach tip is waiting to be acknowledged. */
  get tipPaused(): boolean { return this.solo && this.tipOpen; }

  dispose(): void {
    window.removeEventListener("keydown", this.onKey, true);
    window.removeEventListener("resize", this.onResize);
    document.body.classList.remove("is-football");
    this.root.remove();
  }

  private readonly onResize = (): void => { this.w = window.innerWidth; this.h = window.innerHeight; };

  private changed(part: string, now: string): boolean {
    if (this.drawn.get(part) === now) return false;
    this.drawn.set(part, now);
    return true;
  }

  private place(node: HTMLElement, part: string, at: ScreenPoint | null, more = ""): void {
    const now = at ? `translate(${at.x.toFixed(1)}px, ${at.y.toFixed(1)}px)${more}` : "";
    if (!this.changed(part, now)) return;
    node.hidden = !at;
    if (at) node.style.transform = now;
  }

  /** Builds a screen again only when what it is made of (key) is new. Null closes it. */
  private open(s: Screen, key: unknown, build: (s: Screen) => void): void {
    const now = key ? JSON.stringify(key) : "";
    if (now === s.key) return;
    if (!s.key) s.at = performance.now();
    s.key = now;
    s.root.hidden = !now;
    s.root.replaceChildren();
    s.start = null; s.first = () => null;
    this.root.classList.toggle("calm", this.calm());
    if (now) build(s);
    if (!typing()) this.top()?.first()?.focus({ preventScroll: true });
  }
  private top(): Screen | undefined { return Object.values(this.screens).find((s) => s.key); }

  /** The team cards, the hardest first. Moving onto one picks it. Returns who is picked. */
  private teamGrid(parent: HTMLElement, list: readonly Opponent[], s: Screen): () => TeamId {
    const teams = [...list].sort((a, b) => a.rank - b.rank);
    const grid = el("div", "u-fb-teams", "", parent);
    let at = 0;
    const cards = teams.map((team, i) => {
      const b = el("button", "u-fb-team", "", grid), { record: r } = team;
      b.type = "button";
      b.setAttribute("aria-label", `${team.name}, number ${team.rank} in the SEC, your record ${r.wins}-${r.losses}`);
      paintOn(b, teamPaint(team));
      crest(b, team);
      el("b", "u-fb-name", team.name, b);
      const foot = el("span", "u-fb-team-foot", "", b);
      el("span", "", `SEC #${team.rank}`, foot); el("span", "", `${r.wins}-${r.losses}`, foot);
      b.onfocus = b.onclick = () => { at = i; light(); };
      return b;
    });
    const light = (): void => cards.forEach((c, i) => c.setAttribute("aria-pressed", String(i === at)));
    light();
    s.first = () => cards[at];
    return () => teams[at]!.id;
  }

  private readonly onKey = (e: KeyboardEvent): void => {
    const s = this.top();
    if (typing() || document.querySelector(".u-screen:not([hidden], .u-fadeout)")) return; // the pause menu is over it
    if (!s) {
      if (!this.tipPaused) return;
      if (e.code === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) this.showCoach(null); }
      else if (e.code === "Enter" || e.code === "NumpadEnter") {
        e.preventDefault(); e.stopImmediatePropagation();
        if (!e.repeat && performance.now() - this.tipAt >= H.guardMs) this.showCoach(null);
      } else if (e.code === "Space" || e.code === "KeyE") {
        e.preventDefault(); e.stopImmediatePropagation();
      }
      return;
    }
    e.stopImmediatePropagation(); // nothing on campus hears it
    const list = [...s.root.querySelectorAll<HTMLButtonElement>('button:not(:disabled, [tabindex="-1"])')], at = list.indexOf(document.activeElement as HTMLButtonElement);
    const go = (i: number): void => { e.preventDefault(); (list[i] ?? list[0])?.focus({ preventScroll: true }); };
    const way = ({ ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] } as Partial<Record<string, readonly [number, number]>>)[e.code];
    if (s === this.screens.guide && way?.[0]) {
      e.preventDefault();
      const tabs = [...s.root.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
      tabs[(tabs.indexOf(s.first() as HTMLButtonElement) + way[0] + tabs.length) % tabs.length]!.click();
    } else if (way) {
      const to = at < 0 ? -1 : arrowTarget(list.map((b) => { const r = b.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; }), at, ...way), card = (i: number): boolean => !!list[i]?.classList.contains("u-fb-team");
      go(at < 0 || (card(to) && !card(at)) ? list.indexOf(s.first() as HTMLButtonElement) : to); // back up from the buttons: to the team already picked
    }
    else if (e.code === "Tab") go((at + (e.shiftKey ? -1 : 1) + list.length) % list.length);
    else if (e.code === "Escape") { e.preventDefault(); if (!e.repeat) s.esc(); }
    else if (e.code === "Enter" || e.code === "NumpadEnter" || e.code === "Space") {
      if (e.repeat || performance.now() - s.at < H.guardMs) { e.preventDefault(); return; }
      if (e.code !== "Space" && s.start && (at < 0 || list[at]!.classList.contains("u-fb-team"))) { e.preventDefault(); s.start(); }
      else if (at < 0) { e.preventDefault(); s.first()?.click(); } // on any other button the browser presses it
    }
  };
}

/** The chat box is open: the keys are its own. */
const typing = (): boolean => document.body.matches(".is-chatting");

function heading(panel: HTMLElement, title: string, sub: string): HTMLElement {
  const head = el("div", "u-fb-head", "", panel);
  el("h2", "", title, head);
  return sub ? el("p", "", sub, head) : head;
}
function keyLine(node: HTMLElement, words: string): void {
  node.replaceChildren(...splitKeys(words).map((p) => ("key" in p ? el("kbd", "", p.key) : "mark" in p ? el("b", "", p.mark) : p.text)));
}

function drawField(page: HTMLElement): void {
  const field = svg("svg", { viewBox: "0 0 640 78", "aria-hidden": "true" }, page);
  for (let x = 20; x < 456; x += 40) svg("path", { d: `M${x} 0v78`, stroke: "#ffffff24" }, field);
  svg("path", { d: "M456 0v78h184V0Z", fill: "#101917" }, field);
  svg("path", { d: "M456 0v78", stroke: "white", "stroke-width": 2 }, field);
  for (const [x, color, label] of [[80, "#63bcff", "Start"], [252, "var(--sport-gold)", "First down"], [548, "white", "End zone · 6 pts"]] as const) {
    if (x < 456) svg("path", { d: `M${x} 0v78`, stroke: color, "stroke-width": 5 }, field);
    svg("text", { x: x < 456 ? x + 12 : x, y: x < 456 ? 45 : 26, fill: color, "font-size": x < 456 ? 16 : 15, "text-anchor": x < 456 ? "start" : "middle" }, field).textContent = label;
  }
  svg("path", { d: "M150 39h80m-9-9 9 9-9 9M366 39h68m-9-9 9 9-9 9", stroke: "white", "stroke-width": 3, fill: "none" }, field);
  svg("path", { d: "M504 36v16h26V36m-13 16v15", stroke: "var(--sport-gold)", "stroke-width": 3, fill: "none" }, field);
  svg("text", { x: 542, y: 57, fill: "var(--sport-gold)", "font-size": 15 }, field).textContent = "3 pts";
}
