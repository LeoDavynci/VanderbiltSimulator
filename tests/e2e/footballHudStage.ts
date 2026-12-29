// Runs in the page (served by Vite). Every football screen with made-up data over a plain green field, for footballHudShots.ts.
import { EventBus } from "../../src/core/events";
import type { Card, DefenseJob, DefensePlay, FootballTeam, GameState, OffenseJob, OffensePlay, RGB, Ruling, TeamId, TeamStats } from "../../src/sim/footballTypes";
import { FootballHud, type FieldView, type FootballHudCallbacks, type Opponent } from "../../src/ui/footballHud";
import { overtimeLine, quarterText, resultView, scoreLine } from "../../src/ui/footballText";
import { buildGuide } from "../../src/ui/howToPlay";
import { newsSteps } from "../../src/ui/howToPlayData";
import { addKickHud } from "../../src/ui/kickHud";
import { sportGuideHeading, sportGuideSteps } from "../../src/ui/sportGuides";
import { el, uiRoot } from "../../src/ui/dom";

const hex = (h: string): RGB => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as unknown as RGB;
const team = (id: TeamId, name: string, short: string, main: string, trim: string, stars: number, logo = `/football/logos/${id}.${id === "texas-am" || id === "arkansas" ? "png" : "svg"}`): FootballTeam => {
  const wear = (jersey: string, digits: string) => ({ helmet: hex(trim), jersey: hex(jersey), pants: hex(trim), trim: hex(trim), digits: hex(digits) });
  return id === "lsu" ? { id, name, short, stars, logo, home: wear("ffffff", main), away: wear(main, "ffffff") } : { id, name, short, stars, logo, home: wear(main, "ffffff"), away: wear("ffffff", main) };
};
const VANDY = team("vanderbilt", "Vanderbilt", "VAN", "111111", "cfae70", 4);
const SEC = [
  team("alabama", "Alabama", "ALA", "9e1b32", "ffffff", 5), team("arkansas", "Arkansas", "ARK", "9d2235", "ffffff", 3), team("auburn", "Auburn", "AUB", "0c2340", "e87722", 3), team("florida", "Florida", "FLA", "0021a5", "fa4616", 3), team("georgia", "Georgia", "UGA", "ba0c2f", "000000", 5),
  team("kentucky", "Kentucky", "UK", "0033a0", "ffffff", 2), team("lsu", "LSU", "LSU", "461d7c", "fdd023", 4), team("mississippi-state", "Mississippi State", "MSST", "660000", "ffffff", 2), team("missouri", "Missouri", "MIZ", "000000", "f1b82d", 4), team("oklahoma", "Oklahoma", "OU", "841617", "fdf9d8", 4),
  team("ole-miss", "Ole Miss", "MISS", "14213d", "ce1126", 4), team("south-carolina", "South Carolina", "SC", "73000a", "000000", 3), team("tennessee", "Tennessee", "TENN", "ff8200", "ffffff", 4), team("texas", "Texas", "TEX", "bf5700", "ffffff", 5), team("texas-am", "Texas A&M", "TAMU", "500000", "ffffff", 4),
];
const by = (id: TeamId): FootballTeam => SEC.find((t) => t.id === id)!;
const list = (logos: boolean): Opponent[] => SEC.map((t, i) => ({ ...t, logo: logos ? t.logo : i % 2 ? "" : "/football/logos/nowhere.svg", record: { wins: (i * 7) % 5, losses: i === 7 ? 112 : (i * 3) % 4 } }));

type At = readonly [number, number];
const LINE: At[] = [[-3.2, -0.6], [-1.6, -0.6], [0, -0.6], [1.6, -0.6], [3.2, -0.6]], GUN: At[] = [[0, -5], [-2, -5.2], [-16, -0.6], [16, -1.6], [-8.5, -1.6], [4.8, -0.6], ...LINE];
const QB: OffenseJob = { kind: "quarterback" }, PASS: OffenseJob = { kind: "passBlock" }, run = (dx = 0): OffenseJob => ({ kind: "runBlock", dx }), carry = (dx: number): OffenseJob => ({ kind: "carry", dx }), go = (...steps: At[]): OffenseJob => ({ kind: "route", steps });
const five = (j: OffenseJob): OffenseJob[] => [j, j, j, j, j];
const offense = (id: string, name: string, blurb: string, jobs: OffenseJob[], line = GUN): Card => ({ kind: "offense", play: { id, name, blurb, group: "short", line, jobs, reads: [] } satisfies OffensePlay });
const PLAYS: Card[] = [
  offense("inside", "Up the Middle", "Hand it off and run behind the big guys.", [QB, carry(0.8), run(), run(), run(1), run(), ...five(run())]),
  offense("sweep", "Outside Sweep", "Race to the right edge, then turn it upfield.", [QB, carry(6.5), run(), run(-1), run(), run(1), ...five(run(1.5))]),
  offense("curls", "Curls", "Run deep, stop, turn around, catch.", [QB, go([4, 3], [6, 4]), go([0, 12], [-1.5, 9.5]), go([0, 12], [-1.5, 9.5]), go([0, 8], [-1, 6]), go([0, 7], [-2, 5.5]), ...five(PASS)]),
  offense("cross", "Crossers", "Two receivers cross paths and lose their defenders.", [QB, go([4, 4], [7, 5]), go([0, 11], [-11, 13]), go([1, 12], [4, 20]), go([-1, 3], [-20, 5.5]), go([0, 5], [-18, 8]), ...five(PASS)]),
  offense("four", "Four Verticals", "Everybody go long.", [QB, go([1, 5], [1, 6]), go([1, 12], [2, 40]), go([1, 12], [2, 40]), go([0, 10], [1, 40]), go([1, 10], [2, 40]), ...five(PASS)]),
  offense("around", "End Around", "Everyone goes one way. The receiver sneaks the other.", [QB, run(5), run(), run(-1), carry(8), run(1), ...five(run(1))]),
];
const FRONT: At[] = [[-4.4, 0.9], [-1.2, 0.9], [1.6, 0.9], [5.4, 0.9]], RUSH: DefenseJob = { kind: "rush" }, BLITZ: DefenseJob = { kind: "blitz" }, WIDE: DefenseJob = { kind: "contain" }, man = (slot: number): DefenseJob => ({ kind: "man", slot }), zone = (x: number, z: number, r: number): DefenseJob => ({ kind: "zone", x, z, r });
const defense = (id: string, name: string, blurb: string, line: At[], jobs: DefenseJob[]): Card => ({ kind: "defense", play: { id, name, blurb, line: [...FRONT, ...line], jobs } satisfies DefensePlay });
const CALLS: Card[] = [
  defense("cover2", "Cover 2", "Two deep, five short. Safe against almost anything.", [[-5, 4.5], [0, 4.8], [5, 4.5], [-16, 5], [16, 5], [-9, 13], [9, 13]], [RUSH, RUSH, RUSH, RUSH, zone(-8, 9, 6), zone(0, 11, 6), zone(8, 9, 6), zone(-19, 6, 7), zone(19, 6, 7), zone(-12, 19, 13), zone(12, 19, 13)]),
  defense("cover3", "Cover 3", "Three deep. Good against the long ball.", [[-5, 4.5], [0, 4.8], [5, 4.5], [-16, 7.5], [16, 7.5], [0, 14], [8, 8]], [WIDE, RUSH, RUSH, WIDE, zone(-14, 7, 7), zone(-4, 9, 6), zone(5, 9, 6), zone(-18, 18, 10), zone(18, 18, 10), zone(0, 20, 11), zone(15, 7, 7)]),
  defense("man", "Man to Man", "Everyone picks a receiver and stays with him.", [[-4, 4.5], [0, 4.8], [5, 4.5], [-16, 5], [16, 5], [0, 14], [-8, 6]], [RUSH, RUSH, RUSH, RUSH, man(1), zone(0, 9, 7), man(5), man(2), man(3), zone(0, 20, 16), man(4)]),
  defense("blitz", "Blitz", "Send six. Get there first or get burned.", [[-3, 3], [0, 4.5], [3.4, 3], [-16, 4], [16, 4], [5, 7], [-8, 5]], [WIDE, RUSH, RUSH, WIDE, BLITZ, man(1), BLITZ, man(2), man(3), man(5), man(4)]),
  defense("goal", "Goal Line", "Pack the middle and stop the run.", [[-3.2, 2.6], [0, 2.8], [3.6, 2.6], [-16, 3.5], [16, 3.5], [5.6, 5], [-7, 4.5]], [WIDE, RUSH, RUSH, WIDE, zone(-5, 4, 5), zone(0, 5, 5), zone(5, 4, 5), man(2), man(3), man(5), man(4)]),
  defense("prevent", "Prevent", "Give up the short stuff. Nothing gets behind you.", [[-8, 9], [0, 10], [8, 9], [-16, 13], [16, 13], [-7, 19], [7, 19]], [WIDE, RUSH, RUSH, WIDE, zone(-12, 13, 8), zone(0, 13, 8), zone(12, 13, 8), zone(-19, 25, 9), zone(19, 25, 9), zone(-7, 28, 10), zone(7, 28, 10)]),
];

const state = (more: Partial<GameState> = {}): GameState => ({ quarter: 2, clock: 74, running: true, offense: 0, on: 40, hashX: 0, down: 2, toGo: 7, score: [14, 10], timeouts: [3, 1], stage: "scrimmage", opening: 0, overtime: null, ...more });
const stats = (k: number): TeamStats => ({ plays: 41 + k, runYards: 96 - k * 3, passYards: 214 + k, completions: 14 + k, attempts: 23 + k, sacks: 2, turnovers: k % 3, firstDowns: 13 - k });
const ruling = (call: Ruling["call"], gained: number, more: Partial<Ruling> = {}): Ruling => ({ state: state(), points: null, call, gained, quarterEnded: false, ...more });

const log: string[] = [];
const heard = (name: string) => (...args: unknown[]): void => { log.push([name, ...args].join(" ")); };
const on: FootballHudCallbacks = { opponent: heard("opponent"), friend: heard("friend"), back: heard("back"), friendTeam: heard("friendTeam"), friendReady: heard("friendReady"), friendBack: heard("friendBack"), card: heard("card"), timeout: heard("timeout"), skip: heard("skip"), askLeave: heard("askLeave"), leave: heard("leave"), stay: heard("stay"), again: heard("again"), done: heard("done") };
const events = new EventBus();
const dock = el("div", "u-hotbar", "", el("div", "u-hud u-hotbar-root", "", uiRoot()));
el("div", "u-hotbar-bar", "", dock).style.cssText = "width:560px;height:52px"; // the bar itself is not drawn here, only its size
addKickHud(events, dock, () => true);
const hud = new FootballHud(uiRoot(), on);
let guide: HTMLElement | null = null;

const W = (): number => innerWidth, h = (): number => innerHeight;
const field = (more: Partial<FieldView> = {}): FieldView => ({
  badges: ([[0.17, 0.4], [0.83, 0.38], [0.36, 0.42], [0.6, 0.45], [0.45, 0.58]] as const).map(([x, y]) => ({ x: x * W(), y: y * h() })),
  held: null, you: { x: 0.5 * W(), y: 0.62 * h() }, ball: { x: 0.5 * W(), y: 0.6 * h(), behind: false }, stamina: 1, ...more,
});
const TENN = [VANDY, by("tennessee")] as const, MSST = [VANDY, by("mississippi-state")] as const, SC = [VANDY, by("south-carolina")] as const, MIZ = [VANDY, by("missouri")] as const;
const NONE = { ...VANDY, logo: "" }, bug = (teams: readonly [FootballTeam, FootballTeam], more: Partial<GameState> = {}, playClock: number | null = 18): void => hud.showBug({ teams, state: state(more), playClock });
const call = (cards: readonly Card[], more: Partial<Parameters<FootballHud["showCall"]>[0] & object> = {}): void => hud.showCall({ cards, defense: false, onTry: false, seconds: 18, timeouts: 3, waiting: false, ...more });

/** Each builds on an empty screen. */
export const SCENES: Record<string, () => void> = {
  opponents: () => hud.showOpponents({ teams: list(true), difficulty: "normal", friend: true }),
  "opponents-no-logos": () => hud.showOpponents({ teams: list(false), difficulty: "hard", friend: false }),
  "friend-waiting": () => hud.showFriend({ phase: "waiting", you: 0, teams: [VANDY, null], choices: [], ready: [false, false], note: "" }),
  "friend-picking": () => hud.showFriend({ phase: "picking", you: 1, teams: [VANDY, null], choices: list(true), ready: [false, false], note: "" }),
  "friend-ready": () => hud.showFriend({ phase: "ready", you: 0, teams: MSST, choices: [], ready: [false, true], note: "" }),
  "call-offense": () => { bug(TENN); call(PLAYS); },
  "call-fourth": () => { bug(MSST, { down: 4, toGo: 2, score: [102, 98], quarter: 4, clock: 9 }, 4); call([...PLAYS.slice(0, 4), { kind: "punt" }, { kind: "fieldGoal" }], { seconds: 4, timeouts: 0 }); },
  "call-defense": () => { bug(SC, { offense: 1, down: 1, toGo: 6, on: 94 }); call(CALLS, { defense: true }); },
  "call-try": () => { bug(TENN, { stage: "try" }); call([...PLAYS.slice(0, 3), { kind: "fieldGoal" }], { onTry: true }); hud.showAnnouncer("touchdown"); },
  "call-waiting": () => { bug(TENN, { quarter: 6, overtime: { first: 0, possession: 0 } }); call(PLAYS, { waiting: true }); },
  snap: () => { bug(TENN); hud.showField(field({ stamina: null })); hud.showHint("set"); },
  throw: () => { bug(TENN, {}, null); hud.showField(field({ held: { key: 2, power: 0.65 } })); hud.showHint("quarterback"); },
  runner: () => { bug(TENN, { score: [35, 102] }, null); hud.showField(field({ badges: [], stamina: 0.18 })); hud.showHint("runner"); },
  defense: () => { bug(MIZ, { offense: 1 }, null); hud.showField(field({ badges: [], ball: { x: W() * 1.3, y: h() * 0.3, behind: false }, stamina: 0.7 })); hud.showHint("defense"); },
  gain: () => { bug(TENN); hud.showResult(resultView(ruling("gain", 6), TENN, 0, 0)); hud.showAnnouncer("gain"); },
  interception: () => { bug(MSST, { offense: 1 }); hud.showResult(resultView(ruling("interception", 0), MSST, 0, 0)); hud.showAnnouncer("interception"); },
  touchdown: () => { bug(MSST, { score: [14, 16], offense: 1, stage: "try" }); hud.showResult(resultView(ruling("touchdown", 8, { points: { side: 1, n: 6 } }), MSST, 1, 0)); hud.showAnnouncer("touchdown"); },
  "touchdown-us": () => { bug(SC, { score: [20, 10], stage: "try" }); hud.showResult(resultView(ruling("touchdown", 8, { points: { side: 0, n: 6 } }), SC, 0, 0)); hud.showAnnouncer("touchdown"); },
  halftime: () => { bug(MSST, { quarter: 3, clock: 120 }, null); hud.showMoment({ title: "Halftime", sub: scoreLine(MSST, [14, 10]) }); hud.showAnnouncer("halftime"); },
  overtime: () => { bug([NONE, { ...by("south-carolina"), logo: "" }], { quarter: 5, overtime: { first: 0, possession: 0 } }, null); hud.showMoment({ title: quarterText(5), sub: overtimeLine(by("south-carolina")) }); },
  kick: () => { bug(TENN, { down: 4 }, null); hud.showResult({ text: "Timeout, South Carolina.", size: "small", side: null, cheer: false }); events.emit("kickView", { view: { needle: 0.2, zone: 0.3, meter: true, live: true, pick: false, title: "42 yards", hint: "Stop the needle in the zone", score: 0, best: 0, text: "", tone: "" } }); },
  final: () => { bug(SC, { stage: "over", quarter: 5 }, null); hud.showFinal({ teams: SC, score: [24, 17], stats: [stats(0), stats(4)], friend: false }); },
  "final-long": () => { bug(MSST, { stage: "over", score: [102, 118] }, null); hud.showFinal({ teams: MSST, score: [102, 118], stats: [stats(0), stats(4)], friend: true }); },
  leave: () => { bug(TENN); call(PLAYS); hud.showLeave(true); },
  guide: () => { guide = el("div", "u-screen s-sport", "", uiRoot()); guide.append(buildGuide(sportGuideSteps("football"), { onClose() {} }, sportGuideHeading("football")).root); },
  "guide-2": () => { guide = el("div", "u-screen s-sport", "", uiRoot()); guide.append(buildGuide(sportGuideSteps("football").slice(1), { onClose() {} }, sportGuideHeading("football")).root); },
  news: () => { guide = el("div", "u-screen s-news", "", uiRoot()); guide.append(buildGuide(newsSteps({ swing: "R", glider: "Z", dive: "Q", map: "M" }).slice(0, 1), { onClose() {}, onPlay() {} }, "NEW THIS WEEK").root); },
};

export function clear(): void {
  guide?.remove(); guide = null;
  hud.showOpponents(null); hud.showFriend(null); hud.showCall(null); hud.showHint(null); hud.showField(null); hud.showResult(null); hud.showAnnouncer(null); hud.showMoment(null); hud.showFinal(null); hud.showLeave(false); hud.showBug(null);
  events.emit("kickView", { view: null });
  document.querySelectorAll(".u-kick-party").forEach((p) => p.remove());
}
/** What the callbacks were given since last asked. */
export const heardSince = (): string[] => log.splice(0);

/** Words cut off, spilling out of their box or outside the window, and big parts lying on each other. */
export function problems(): string[] {
  const out: string[] = [], seen = [...document.querySelectorAll<HTMLElement>(".u-fb *")].filter((n) => n.checkVisibility() && n.getClientRects().length);
  for (const n of seen) {
    if (n.closest("svg, .u-fb-field")) continue;
    const r = n.getBoundingClientRect(), words = (n.textContent ?? "").slice(0, 40);
    if (n.scrollWidth > n.clientWidth + 1 && n.clientWidth && getComputedStyle(n).display !== "inline") out.push(`cut off: ${n.className || n.tagName} "${words}"`);
    if (n.scrollHeight > n.clientHeight + 2 && n.clientHeight && getComputedStyle(n).overflowY !== "visible") out.push(`too tall: ${n.className || n.tagName} "${words}"`);
    if (r.left < -1 || r.top < -1 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1) out.push(`off screen: ${n.className || n.tagName} "${words}"`);
  }
  const parts = seen.filter((n) => n.matches(".u-fb-bug, .u-fb-result, .u-fb-announcer, .u-fb-moment, .u-fb-hint, .u-fb-callhead, .u-fb-cards, .u-fb-stamina")), kick = [...document.querySelectorAll<HTMLElement>(".u-kick svg, .u-kick-bar")].filter((n) => n.checkVisibility());
  const all = [...parts, ...kick];
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => {
    if (kick.includes(a) && kick.includes(b)) return;
    const p = a.getBoundingClientRect(), q = b.getBoundingClientRect();
    if (p.left < q.right && q.left < p.right && p.top < q.bottom && q.top < p.bottom) out.push(`overlap: ${a.getAttribute("class")} and ${b.getAttribute("class")}`);
  }));
  return out;
}
