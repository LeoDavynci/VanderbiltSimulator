import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SEC_TEAMS, teamOf } from "../../shared/secTeams";
import type { DefensePlay, FootballTeam, GameState, OffensePlay, RGB, Ruling, Uniform } from "../../src/sim/footballTypes";
import { arrowTarget, defenseArt, FootballHud, offenseArt, type Mark } from "../../src/ui/footballHud";
import { ANNOUNCER, cardColors, clockText, COACH_TIPS, contrast, DEFENSE_TUTORIAL, downLine, downShort, finalLine, gamePaints, HINTS, HOW_TO_PLAY, inkOn, quarterShort, quarterText, passName, resultLine, resultView, spotText, statRows, teamPaint, TEXT } from "../../src/ui/footballText";

const VANDY = { name: "Vanderbilt" }, TENN = { name: "Tennessee" }, TEAMS = [VANDY, TENN] as const;
const state = (more: Partial<GameState> = {}): GameState => ({ quarter: 1, clock: 90, running: true, offense: 0, on: 40, hashX: 0, down: 2, toGo: 4, score: [0, 0], timeouts: [3, 3], stage: "scrimmage", opening: 0, overtime: null, ...more });
const ruling = (call: Ruling["call"], gained = 6, more: Partial<Ruling> = {}): Ruling => ({ state: state(), points: null, call, gained, quarterEnded: false, ...more });

describe("football help", () => {
  beforeEach(() => {
    const items = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => items.get(k) ?? null,
      setItem: (k: string, v: string) => items.set(k, v),
      removeItem: (k: string) => items.delete(k),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  // Vitest runs in Node. Keep the actual HUD, button handlers and keycap nodes.
  function mount() {
    let focus: NodeStub | null = null;
    class NodeStub {
      constructor(readonly tag: string) {}
      className = ""; textContent = ""; hidden = false; disabled = false; tabIndex = 0;
      attrs: Record<string, string> = {};
      children: (NodeStub | string)[] = [];
      classList = { toggle() {}, add() {} };
      style = { setProperty() {} };
      onclick?: (e: { target: NodeStub }) => void;
      setAttribute(k: string, v: string) { this.attrs[k] = v; }
      appendChild(n: NodeStub) { this.children.push(n); return n; }
      parentElement?: NodeStub;
      append(...nodes: (NodeStub | string)[]) {
        for (const n of nodes) if (typeof n !== "string") n.parentElement = this;
        this.children.push(...nodes);
      }
      replaceChildren(...nodes: (NodeStub | string)[]) { this.children = nodes; }
      get words(): string { return this.textContent + this.children.map(n => typeof n === "string" ? n : n.words).join(""); }
      get all(): NodeStub[] { return this.children.flatMap(n => typeof n === "string" ? [] : [n, ...n.all]); }
      querySelector(sel: string) { return this.all.find(n => n.className.split(" ").includes(sel.slice(1))); }
      querySelectorAll(sel: string) {
        return this.all.filter(n => sel.includes('role="tab"') ? n.attrs.role === "tab" : n.tag === "button" && !n.disabled && n.tabIndex === 0);
      }
      closest() { return null; }
      matches() { return false; }
      focus() { focus = this; }
      blur() { focus = null; }
      click() { this.onclick?.({ target: this }); }
    }
    const win = new EventTarget(), root = new NodeStub("div"), back = vi.fn(), card = vi.fn();
    let now = 1000;
    vi.stubGlobal("window", win);
    vi.stubGlobal("performance", { now: () => now });
    vi.stubGlobal("document", { body: root, createElement: (tag: string) => new NodeStub(tag), createElementNS: (_: string, tag: string) => new NodeStub(tag),
      get activeElement() { return focus; }, querySelector: () => null });
    const noop = () => {};
    const hud = new FootballHud(root as unknown as HTMLElement, {
      back, opponent: noop, friend: noop, friendTeam: noop, friendBack: noop, card, timeout: noop,
      skip: noop, askLeave: noop, leave: noop, stay: noop, again: noop, done: noop,
    });
    const key = (code: string) => win.dispatchEvent(Object.assign(new Event("keydown"), { code }));
    const button = (words: string) => root.all.find(n => n.tag === "button" && n.words === words)!;
    const guide = root.all.find(n => n.attrs["aria-label"] === "How to Play" && n.attrs.role === "dialog")!;
    const page = () => guide.all.find(n => n.attrs["aria-hidden"] === "false")!;
    const caps = (n: NodeStub) => n.all.filter(c => c.tag === "kbd").map(c => c.words);
    const tip = root.querySelector(".u-fb-coach")!;
    return { hud, root, key, button, guide, page, caps, back, card, tip, advance: (ms: number) => { now += ms; }, focused: () => focus };
  }

  it("returns from help to the picker and leaves the next Escape to Back", () => {
    const { hud, button, guide, page, caps, key, focused, back } = mount();
    hud.showOpponents({ teams: [], friend: true, difficulty: "normal" });
    const learn = button("How to Play");
    learn.click();
    expect(guide.hidden).toBe(false);
    expect(guide.querySelectorAll('[role="tab"]').map(t => t.words)).toEqual(["The Goal", "Plays & Terms", "Offense", "Defense & Kicks"]);
    expect(guide.words).toContain("Play tutorial");
    for (const label of ["Start", "First down", "End zone", "6 pts", "3 pts", "yellow line"]) expect(page().words).toContain(label);
    expect(caps(page())).toEqual(["T"]);
    key("ArrowRight");
    for (const term of ["Down", "2nd & 7", "First Down", "Snap", "Run vs. Pass", "Sack", "Interception / Fumble", "Punt", "Onside Kick"]) expect(page().words).toContain(term);
    button("Next").click();
    expect(page().words).toContain("while the ball is in the air");
    expect(caps(page())).toEqual(expect.arrayContaining(["1", "2", "3", "W", "A", "S", "D", "Shift", "Space", "E", "X"]));
    button("Next").click();
    expect(page().words).toContain("Skip to our ball");
    expect(caps(page())).toContain("Q");
    button("Prev").click();
    key("ArrowLeft");
    expect(focused()).toBe(button("Plays & Terms"));
    button("Defense & Kicks").click();
    expect(page().words).toContain("Blocked?");
    key("Escape");
    expect(guide.hidden).toBe(true);
    expect(hud.blocking).toBe(true);
    expect(focused()).toBe(learn);
    expect(back).not.toHaveBeenCalled();
    key("Escape");
    expect(back).toHaveBeenCalledOnce();
  });

  it("blocks game input only until Done or a backdrop click, even after the defense tip", () => {
    const { hud, root, button, guide, key, tip } = mount();
    hud.startTutorial(true);
    button("Start playing").click();
    hud.showBug({ teams: [teamOf("vanderbilt"), teamOf("georgia")], state: state(), playClock: 15 });
    expect(root.querySelector(".u-fb-bug")!.all).toContain(button("?"));
    hud.showCoach("defense");
    key("Space"); key("KeyE");
    expect(tip.words).toContain("Defense Controls");
    expect(tip.hidden).toBe(false);
    button("Got it").click();
    expect(tip.hidden).toBe(true);
    button("?").click();
    expect(hud.blocking).toBe(true);
    button("Done").click();
    expect(hud.blocking).toBe(false);
    button("?").click();
    guide.click();
    expect(hud.blocking).toBe(false);
  });

  it.each(["Skip tutorial", "Escape"])("opens once for solo and remembers opting out via %s", (exit) => {
    const { hud, guide, button, key, tip } = mount();
    hud.startTutorial(true);
    expect(guide.hidden).toBe(false);
    expect(hud.blocking).toBe(true);
    if (exit === "Escape") key(exit);
    else button(exit).click();
    expect(hud.blocking).toBe(false);
    hud.showCoach("call");
    expect(tip.hidden).toBe(true);
    const next = mount();
    next.hud.startTutorial(true);
    expect(next.guide.hidden).toBe(true);
    next.hud.showCoach("defense");
    expect(next.tip.hidden).toBe(true);
  });

  it("leaves friends in control and saves the first run for solo", () => {
    const { hud, guide, tip, focused } = mount();
    hud.startTutorial(false);
    hud.showCoach("call");
    expect(guide.hidden && tip.hidden).toBe(true);
    expect(focused()).toBeNull();
    expect(hud.blocking).toBe(false);
    expect(hud.tipPaused).toBe(false);
    hud.startTutorial(true);
    expect(guide.hidden).toBe(false);
    expect(hud.blocking).toBe(true);
    expect(hud.tipPaused).toBe(false);
  });

  it("pauses solo live coach tips until Got it or Enter, without letting Space or E dismiss", () => {
    const { hud, button, key, tip, advance, focused } = mount();
    hud.startTutorial(true);
    button("Start playing").click();
    expect(hud.blocking).toBe(false);
    expect(hud.tipPaused).toBe(false);
    for (const [id, words] of [["call", "Pick a play"], ["set", "snap"], ["qb", "Gold badge"], ["air", "after catching"], ["fourth", "4th down"], ["kick", "green zone"], ["defense", "Defense Controls"]] as const) {
      hud.showCoach(id);
      hud.showCoach(id);
      expect(tip.hidden).toBe(false);
      expect(hud.tipPaused).toBe(true);
      expect(hud.blocking).toBe(false);
      expect(tip.words).toContain(words);
      expect(tip.words).toContain("Paused");
      expect(tip.words).toContain("Got it");
      expect(tip.words).toContain("Skip tips");
      key("Space");
      key("KeyE");
      expect(tip.hidden).toBe(false);
      expect(hud.tipPaused).toBe(true);
      if (id === "air") {
        key("Enter");
        expect(hud.tipPaused).toBe(true); // guard prevents accidental Enter right as tip opens
        advance(600);
        key("Enter");
      } else if (id === "qb") {
        key("Escape");
        expect(focused()).toBeNull();
      } else {
        button("Got it").click();
      }
      expect(tip.hidden).toBe(true);
      expect(hud.tipPaused).toBe(false);
    }
    hud.showCoach("defense");
    expect(tip.hidden).toBe(true);
    expect(hud.tipPaused).toBe(false);
    const next = mount();
    next.hud.startTutorial(true);
    next.hud.showCoach("call");
    expect(next.guide.hidden && next.tip.hidden).toBe(true);
    expect(next.hud.tipPaused).toBe(false);
  });

  it("skips future tips and unpauses immediately until Play tutorial resets", () => {
    const { hud, guide, button, tip } = mount();
    hud.startTutorial(true);
    button("Start playing").click();
    hud.showCoach("call");
    expect(hud.tipPaused).toBe(true);
    button("Skip tips").click();
    expect(hud.tipPaused).toBe(false);
    hud.showCoach("set");
    expect(tip.hidden).toBe(true);
    expect(hud.tipPaused).toBe(false);
    button("?").click();
    button("Play tutorial").click();
    expect(guide.hidden).toBe(false);
    expect(hud.blocking).toBe(true);
    expect(hud.tipPaused).toBe(false);
    expect(localStorage.getItem("vs_fb_intro_v1")).toBeNull();
    expect(localStorage.getItem("vs_fb_tips_v1")).toBeNull();
    button("Start playing").click();
    hud.showCoach("call");
    expect(tip.hidden).toBe(false);
    expect(hud.tipPaused).toBe(true);
  });

  it("dismisses a paused play-call tip when a play card is clicked directly", () => {
    const { hud, button, tip, card } = mount();
    hud.startTutorial(true);
    button("Start playing").click();
    hud.showCall({ cards: [{ kind: "punt" }], defense: false, onTry: false, seconds: 20, timeouts: 3, waiting: false });
    hud.showCoach("call");
    expect(hud.tipPaused).toBe(true);
    button("1PuntGive it up, but far away.").click();
    expect(hud.tipPaused).toBe(false);
    expect(tip.hidden).toBe(true);
    expect(card).toHaveBeenCalledWith(0);
  });

  it("replays on the next solo kickoff from the picker, even without storage", () => {
    vi.stubGlobal("localStorage", undefined);
    const { hud, guide, button } = mount();
    hud.showOpponents({ teams: [], friend: false, difficulty: "normal" });
    button("How to Play").click();
    button("Play tutorial").click();
    expect(guide.hidden).toBe(true);
    hud.showOpponents(null);
    hud.startTutorial(true);
    button("Skip tutorial").click();
    hud.startTutorial(true);
    expect(guide.hidden).toBe(true);
  });

  it("replaces the first objective when waiting, lined up and on later calls", () => {
    const { hud, root, caps } = mount();
    const view = { cards: [{ kind: "punt" }], defense: false, onTry: false, seconds: 20, timeouts: 3, waiting: false, firstPlay: true } as const;
    const head = root.querySelector(".u-fb-callhead")!, hint = root.querySelector(".u-fb-hint")!;
    hud.showCall(view);
    expect(head.words).toContain("4 tries to reach the yellow line. Pick a play to start.");
    hud.showCall({ ...view, waiting: true });
    expect(head.words).toContain(TEXT.waitingCall);
    hud.showHint("set", true);
    expect(hint.words).toContain("Press Space to snap, then 1, 2, or 3 to throw.");
    expect(caps(hint)).toEqual(["Space", "1", "2", "3"]);
    hud.showCall({ ...view, firstPlay: false });
    expect(head.words).not.toContain("4 tries");
    hud.showHint("set");
    expect(hint.words).not.toContain("to throw");
  });
});

describe("downs, clock and quarters", () => {
  it("names the down, and the goal line when that is what is left", () => {
    expect(downLine(state())).toBe("2nd and 4");
    expect(downLine(state({ on: 94, toGo: 6, down: 1 }))).toBe("1st and goal");
    expect(downLine(state({ on: 90, toGo: 9.2 }))).toBe("2nd and 9");
    expect(downLine(state({ toGo: 0.2, down: 4 }))).toBe("4th and 1"); // never "and 0"
    expect(downShort(state({ on: 94, toGo: 6, down: 1 }))).toBe("1st & Goal");
    expect(downShort(state({ stage: "try" }))).toBe("Try");
    expect(downShort(state({ stage: "over" }))).toBe("Final");
    expect([0, 0.5, 1].map(passName)).toEqual(["Lob", "Touch", "Bullet"]);
    const teams = [{ short: "VAN" }, { short: "UGA" }];
    expect([25, 50, 64.6, 99.8].map((on) => spotText(state({ on, offense: 0 }), teams))).toEqual(["VAN 25", "50", "UGA 35", "UGA 1"]);
    expect(spotText(state({ on: 25, offense: 1 }), teams)).toBe("UGA 25");
    expect(spotText(state({ on: 97, stage: "try" }), teams)).toBe("");
  });
  it("counts the clock down to 0:00 only when it is out", () => {
    expect([120, 60, 59.2, 9, 0.3, 0, -1].map(clockText)).toEqual(["2:00", "1:00", "1:00", "0:09", "0:01", "0:00", "0:00"]);
  });
  it("names quarters and every overtime", () => {
    expect([1, 4, 5, 6].map(quarterText)).toEqual(["1st Quarter", "4th Quarter", "Overtime", "Overtime 2"]);
    expect([2, 5, 7].map(quarterShort)).toEqual(["2nd", "OT", "OT3"]);
  });
});

describe("result lines", () => {
  it("follow the text file", () => {
    expect(resultLine(ruling("gain"), TEAMS, 0)).toBe("Gain of 6. 2nd and 4.");
    expect(resultLine(ruling("loss", -3), TEAMS, 0)).toBe("Loss of 3. 2nd and 4.");
    expect(resultLine(ruling("gain", 0.2), TEAMS, 0)).toBe("No gain. 2nd and 4.");
    expect(resultLine(ruling("firstDown", 12), TEAMS, 1)).toBe("First down, Tennessee! Gain of 12.");
    expect(resultLine(ruling("punt", 41), TEAMS, 0)).toBe("Punt of 41 yards. Tennessee ball.");
    expect(resultLine(ruling("touchback"), TEAMS, 1)).toBe("Touchback. Vanderbilt ball on the 20.");
  });
  it("credit whoever scored, not whoever snapped it", () => {
    expect(resultLine(ruling("touchdown", 0, { points: { side: 1, n: 6 } }), TEAMS, 0)).toBe("Touchdown, Tennessee!"); // an interception run back
    expect(resultLine(ruling("safety", -4, { points: { side: 1, n: 2 } }), TEAMS, 0)).toBe("Safety! Two points for Tennessee.");
  });
  it("do not name the next down when there is none, and get the ball right across the half", () => {
    const half = { quarterEnded: true, state: state({ quarter: 3, offense: 1, down: 1, toGo: 10 }) };
    expect(resultLine(ruling("gain", 4, half), TEAMS, 0)).toBe("Gain of 4.");
    expect(resultLine(ruling("firstDown", 14, half), TEAMS, 0)).toBe("First down, Vanderbilt! Gain of 14.");
    const again = { state: state({ quarter: 6, offense: 1, overtime: { first: 1, possession: 0 } }), quarterEnded: true }; // a new overtime, and the same side starts it
    expect(resultLine(ruling("downs", 0, again), TEAMS, 1)).toBe("Turnover on downs.");
    expect(resultLine(ruling("downs"), TEAMS, 1)).toBe("Turnover on downs. Vanderbilt ball.");
    expect(resultLine(ruling("gain", 4, { state: state({ stage: "over" }) }), TEAMS, 0)).toBe("Gain of 4.");
    expect(resultLine(ruling("gain", 4, { quarterEnded: true, state: state({ quarter: 2 }) }), TEAMS, 0)).toBe("Gain of 4. 2nd and 4.");
  });
  it("are big for a touchdown and small for a gain, in the colors of the side they help", () => {
    expect(resultView(ruling("touchdown", 5, { points: { side: 0, n: 6 } }), TEAMS, 0, 0)).toMatchObject({ size: "big", side: 0, cheer: true });
    expect(resultView(ruling("touchdown", 5, { points: { side: 1, n: 6 } }), TEAMS, 1, 0).cheer).toBe(false); // not for theirs
    expect(resultView(ruling("interception"), TEAMS, 0, 0)).toMatchObject({ size: "mid", side: 1, text: "Intercepted by Tennessee!" });
    expect(resultView(ruling("gain"), TEAMS, 0, 0)).toMatchObject({ size: "small", side: null, cheer: false });
  });
  it("tell a friend nothing about losing", () => {
    expect([finalLine(TEAMS, [21, 14]), finalLine(TEAMS, [3, 14]), finalLine(TEAMS, [3, 14], true)]).toEqual(["Final: Vanderbilt wins!", "Final: Tennessee wins.", "Final"]);
  });
  it("list both teams' numbers", () => {
    const s = { plays: 40, runYards: 90.4, passYards: 151.2, completions: 12, attempts: 20, sacks: 2, turnovers: 1, firstDowns: 11 };
    expect(statRows([s, { ...s, runYards: -4, passYards: 0 }]).slice(0, 4)).toEqual([["242", "Total yards", "-4"], ["90", "Rushing", "-4"], ["151", "Passing", "0"], ["12/20", "Completions", "12/20"]]);
  });
  it("have no em dashes", () => {
    for (const words of [...Object.values(TEXT), ...Object.values(HINTS), ...Object.values(ANNOUNCER), ...Object.values(COACH_TIPS), HOW_TO_PLAY.paused, DEFENSE_TUTORIAL.dismiss]) expect(words).not.toContain("\u2014");
  });
  it("spell out movement keys as separate keycaps matching the rest of the game", () => {
    for (const words of Object.values(HINTS)) expect(words).not.toContain("[WASD]");
    expect(HINTS.quarterback).toContain("[W] [A] [S] [D]");
    expect(HINTS.runner).toContain("[W] [A] [S] [D]");
    expect(HINTS.defense).toContain("[W] [A] [S] [D]");
  });
});

describe("team colors", () => {
  const uniform = (jersey: RGB, trim: RGB): Uniform => ({ helmet: trim, jersey, pants: trim, trim, digits: [1, 1, 1] });
  const kit = (jersey: RGB, trim: RGB, away: RGB = [1, 1, 1]): Pick<FootballTeam, "home" | "away"> => ({ home: uniform(jersey, trim), away: uniform(away, trim) });
  it("put readable ink on every color there is", () => {
    for (let r = 0; r <= 1; r += 0.05) for (let g = 0; g <= 1; g += 0.05) for (let b = 0; b <= 1; b += 0.05) if (contrast([r, g, b], inkOn([r, g, b])) < 4.5) throw new Error(`${r} ${g} ${b}`);
  });
  it("gives every team a card with a darker edge that shows, black teams too", () => {
    for (const team of SEC_TEAMS) {
      const { main, edge, ink } = cardColors(teamPaint(team));
      expect(Math.max(...main) - Math.max(...edge), team.name).toBeGreaterThan(0.08);
      expect(contrast(main, ink), team.name).toBeGreaterThanOrEqual(4.5);
    }
    expect(cardColors(teamPaint(teamOf("vanderbilt"))).edge.map((c) => Math.round(c * 20))).toEqual([0, 0, 0]); // black
  });
  it("show the away color of a team that wears white at home", () => {
    expect(teamPaint(kit([1, 1, 1], [0.99, 0.82, 0.14], [0.27, 0.11, 0.49])).main).toEqual([0.27, 0.11, 0.49]);
  });
  it("tell two black and gold teams apart", () => {
    const [us, them] = gamePaints([kit([0.06, 0.06, 0.06], [0.81, 0.68, 0.44]), kit([0, 0, 0], [0.95, 0.72, 0.18])]);
    expect(us.main).toEqual([0.06, 0.06, 0.06]);
    expect(them.main).toEqual([0.95, 0.72, 0.18]);
    expect(contrast(them.main, them.ink)).toBeGreaterThan(4.5);
  });
});

describe("play drawings", () => {
  const line: OffensePlay["line"] = [[0, -5], [-2, -5.2], [-16, -0.6], [16, -1.6], [-8.5, -1.6], [4.8, -0.6], [-3.2, -0.6], [-1.6, -0.6], [0, -0.6], [1.6, -0.6], [3.2, -0.6]];
  const block = { kind: "passBlock" } as const, go = { kind: "route", steps: [[2, 12], [2, 40]] } as const;
  const pass: OffensePlay = { id: "p", name: "P", blurb: "", group: "deep", line, reads: [2], jobs: [{ kind: "quarterback" }, block, go, go, { kind: "route", steps: [[-3, 5]] }, { kind: "carry", dx: 4 }, block, block, block, block, block] };
  const at = <K extends Mark["kind"]>(marks: readonly Mark[], kind: K): Extract<Mark, { kind: K }>[] => marks.filter((m): m is Extract<Mark, { kind: K }> => m.kind === kind);

  it("give each of the eleven a dot and each route its line, on the card", () => {
    const { box, marks } = offenseArt(pass), routes = at(marks, "line").filter((l) => l.role === "route");
    expect(at(marks, "dot")).toHaveLength(11);
    expect(at(marks, "bar")).toHaveLength(6);
    expect(routes).toHaveLength(3);
    for (const [x, y] of at(marks, "line").flatMap((l) => l.points)) {
      expect(Math.abs(x)).toBeLessThan(-box[0]);
      expect(y).toBeGreaterThan(box[1]);
    }
    const [left, right, slot] = routes.map((r) => r.points);
    expect(left!.at(-1)![0]).toBeLessThan(left![0]![0]); // out is toward the nearer sideline on both sides
    expect(right!.at(-1)![0]).toBeGreaterThan(right![0]![0]);
    expect(slot!.at(-1)![0]).toBeGreaterThan(slot![0]![0]); // and in is the other way
    expect(left!.at(-1)![1]).toBeLessThan(left![1]![1]); // further is still further up
  });
  it("show the defense from behind it: zones, a line to the man covered, rushers going up", () => {
    const rush = { kind: "rush" } as const;
    const play: DefensePlay = { id: "d", name: "D", blurb: "", group: "zone", line: [[-4, 1], [-1, 1], [1, 1], [4, 1], [-5, 4], [0, 5], [5, 4], [-16, 5], [16, 5], [-9, 13], [9, 13]], jobs: [{ kind: "contain" }, rush, rush, rush, { kind: "blitz" }, { kind: "zone", x: 0, z: 9, r: 6 }, { kind: "man", slot: 5 }, { kind: "man", slot: 2 }, { kind: "man", slot: 3 }, { kind: "zone", x: -12, z: 25, r: 10 }, { kind: "zone", x: 12, z: 25, r: 10 }] };
    const { box, marks } = defenseArt(play), lines = at(marks, "line"), man = lines.filter((l) => l.role === "man");
    expect(at(marks, "dot").filter((d) => d.role === "us")).toHaveLength(11);
    expect(at(marks, "zone")).toHaveLength(3);
    for (const z of at(marks, "zone")) expect(z.y + z.ry).toBeLessThan(box[1] + box[3]);
    expect(man).toHaveLength(3);
    const receivers = at(marks, "dot").filter((d) => d.role === "them");
    for (const m of man) expect(receivers.some((d) => d.x === m.points[1]![0] && d.y === m.points[1]![1])).toBe(true);
    for (const l of lines.filter((l) => l.role === "rush" || l.role === "blitz")) expect(l.points.at(-1)![1]).toBeLessThan(l.points[0]![1]);
  });
});

describe("arrow keys", () => {
  const grid = Array.from({ length: 15 }, (_, i) => ({ x: (i % 5) * 100, y: Math.floor(i / 5) * 80 })), all = [...grid, { x: 0, y: 240 }, { x: 210, y: 240 }, { x: 400, y: 240 }];
  it("go to the neighbor, stop at the edge and reach the buttons under the grid", () => {
    expect(arrowTarget(all, 0, 1, 0)).toBe(1);
    expect(arrowTarget(all, 4, 1, 0)).toBe(4);
    expect(arrowTarget(all, 7, 0, 1)).toBe(12);
    expect(arrowTarget(all, 12, 0, 1)).toBe(16);
    expect(arrowTarget(all, 17, 0, -1)).toBe(14);
    expect(arrowTarget(all, 3, 0, -1)).toBe(3);
  });
});
