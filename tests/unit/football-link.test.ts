import { describe, expect, it } from "vitest";
import { gameRoster } from "../../shared/secTeams";
import { CONFIG } from "../../src/core/config";
import { decodeEvent, decodePress, encodeEvent, encodePress, FootballLink } from "../../src/net/footballLink";
import { MATCH_EVENT_MAX_BYTES, MatchHub, type MatchGame, type MatchHost, type MatchState } from "../../src/net/matches";
import { FootballMatch } from "../../src/sim/footballMatch";
import { IDLE_PAD, toSevenRoster, type GameState, type MatchEvent, type MatchPhase, type MatchSetup, type MatchSim, type MatchSnap, type Pad, type Ruling, type Side } from "../../src/sim/footballTypes";

const N = CONFIG.football.net;
type Ev = Record<string, unknown>;
type Handler = Parameters<MatchHost["setMatchHandler"]>[1];

/** The relay with the match parts of net.ts on each computer. A message takes `delay` ms, and `via` may lose, double, change or hold any. */
class Relay {
  readonly hub = new MatchHub(() => 0.25);
  readonly players: Client[] = [];
  readonly sizes: number[] = [];
  time = 1000;
  delay = 40;
  old = false; // from before football
  via: (ev: Ev, from: number) => Ev[] = (ev) => [ev];
  private readonly mail: { at: number; run: () => void }[] = [];
  post(run: () => void, delay = this.delay): void { this.mail.push({ at: this.time + delay, run }); }
  tell(s: MatchState): void { for (const p of this.players) this.post(() => { if (p.matchesReady) p.handler?.onState(s); }); }
  pass(ms: number): void {
    this.time += ms;
    this.mail.sort((a, b) => a.at - b.at);
    while (this.mail[0] && this.mail[0].at <= this.time) this.mail.shift()!.run();
  }
}
class Client implements MatchHost {
  matchesReady = true;
  handler: Handler | null = null;
  sent = 0;
  constructor(readonly relay: Relay, readonly id: number) { relay.players.push(this); }
  nameOf(id: number): string { return `P${id}`; }
  poseOf(): null { return null; }
  matchOf(): null { return null; }
  setMatchHandler(_game: MatchGame, handler: Handler): void { this.handler = handler; }
  joinMatch(game: MatchGame, spot: number): void {
    if (this.relay.old) return;
    this.relay.post(() => {
      const r = this.relay.hub.join(this.id, game, spot);
      r.changes.forEach((s) => this.relay.tell(s));
      if (r.full) this.relay.post(() => this.handler?.onFull?.(spot));
    });
  }
  leaveMatch(game: MatchGame, spot: number): void { this.relay.post(() => { const s = this.relay.hub.leave(this.id, game, spot); if (s) this.relay.tell(s); }); }
  sendMatchEvent(game: MatchGame, spot: number, ev: Ev): void {
    this.sent++;
    const text = JSON.stringify(ev);
    this.relay.sizes.push(text.length);
    this.relay.post(() => {
      if (!this.relay.hub.has(this.id, game, spot)) return;
      for (const p of this.relay.players) if (p !== this && this.relay.hub.has(p.id, game, spot)) for (const e of this.relay.via(JSON.parse(text) as Ev, this.id)) this.relay.post(() => p.handler?.onEvent(spot, this.id, e));
    });
  }
  /** The connection drops: the relay frees the seat, and net.ts empties every match it knew. */
  drop(): void {
    this.matchesReady = false;
    const s = this.relay.hub.drop(this.id);
    if (s) this.relay.tell(s);
    this.handler?.onState({ game: "football", spot: 0, seats: [null, null], host: 0, seed: 0 });
  }
}

const STATE: GameState = { quarter: 2, clock: 61.25, running: true, offense: 1, on: 42.5, hashX: -6.1, down: 3, toGo: 4.5, score: [14, 10], timeouts: [2, 3], stage: "scrimmage", opening: 0, overtime: null };
const RULING: Ruling = { state: STATE, points: { side: 1, n: 3 }, call: "fieldGoal", gained: 0, quarterEnded: false };
const setup = (seed: number): MatchSetup => ({ teams: ["vanderbilt", "georgia"], rosters: [] as unknown as MatchSetup["rosters"], difficulty: "normal", human: [true, true], seed });

/** Counts its steps and what the pads did in it. */
class FakeMatch implements MatchSim {
  state = STATE; phase: MatchPhase = "call"; play = null; ruling = null; playClock = 25; picked = [false, false] as const; kickSpot = null;
  stats = [] as unknown as MatchSim["stats"];
  steps = 0; pads: (readonly [Readonly<Pad> | null, Readonly<Pad> | null])[] = []; humans: [Side, boolean][] = []; news: MatchEvent[] = [];
  padding = 0;
  constructor(readonly setup: MatchSetup) {}
  cards(): readonly never[] { return []; }
  step(_dt: number, pads: readonly [Readonly<Pad> | null, Readonly<Pad> | null]): void { this.steps++; this.pads.push(pads); }
  setHuman(side: Side, human: boolean): void { this.humans.push([side, human]); }
  drain(): MatchEvent[] { const e = this.news; this.news = []; return e; }
  snapshot(): MatchSnap { return [this.steps, this.phase === "over" ? 1 : 0, Array.from({ length: this.padding }, () => 123)]; }
  applySnapshot(s: MatchSnap): void { if (s.length !== 3) throw new Error("not a snapshot"); this.steps = s[0] as number; this.phase = s[1] ? "over" : "play"; }
}

/** One computer: the loop the game system runs. */
class Game {
  readonly net: Client; readonly link: FootballLink;
  match: FakeMatch | null = null;
  readonly played: MatchEvent[] = [];
  keys: Partial<Pad>[] = []; // one for each step to come
  hold: Partial<Pad> = {};
  asleep = false;
  constructor(readonly relay: Relay, id: number) { this.net = new Client(relay, id); this.link = new FootballLink(this.net, () => relay.time); }
  frame(dt: number): void {
    if (this.asleep) return;
    const { link } = this;
    link.update(dt);
    if (link.setup && !this.match) this.match = new FakeMatch(setup(link.setup.seed));
    const m = this.match;
    if (!m) return;
    link.apply(m);
    const pad: Pad = { ...IDLE_PAD, ...this.hold, ...this.keys.shift() };
    if (link.hosting) {
      m.step(dt, link.pads(pad));
      const e = m.drain();
      this.played.push(...e);
      link.send(m, e);
    } else { link.input(pad); this.played.push(...link.drain()); }
  }
}
const world = (n = 2): { relay: Relay; games: Game[]; run: (sec: number) => void } => {
  const relay = new Relay(), games = Array.from({ length: n }, (_, i) => new Game(relay, i + 1));
  return { relay, games, run: (sec) => { for (let i = 0; i < Math.round(sec * 60); i++) { relay.pass(1000 / 60); for (const g of games) g.frame(1 / 60); } } };
};
/** Both in, Georgia picked, the match on. */
const playing = (n = 2): ReturnType<typeof world> & { host: Game; guest: Game } => {
  const w = world(n), [host, guest] = w.games as [Game, Game];
  host.link.join(); w.run(0.2); guest.link.join(); w.run(0.3);
  guest.link.choose("georgia", true); w.run(0.5);
  expect([host.link.state, guest.link.state]).toEqual(["playing", "playing"]);
  return { ...w, host, guest };
};
const presses = (m: FakeMatch, side: Side, is: (p: Readonly<Pad>) => boolean): number => m.pads.filter((p) => p[side] && is(p[side])).length;

describe("sitting down and choosing", () => {
  it("goes from one alone to both ready with the same team and seed", () => {
    const { games: [a, b, c], run } = world(3) as unknown as { games: [Game, Game, Game]; run: (s: number) => void };
    a.link.join();
    expect(a.link.state).toBe("joining");
    run(0.2);
    expect([a.link.state, a.link.side, a.link.hosting]).toEqual(["waiting", 0, true]);
    b.link.join(); run(0.2);
    expect([a.link.state, b.link.state, b.link.side, b.link.hosting, a.link.friend, b.link.friend]).toEqual(["choosing", "choosing", 1, false, 2, 1]);
    c.link.join(); run(0.2);
    expect(c.link.state).toBe("full");

    a.link.choose("texas"); b.link.choose("vanderbilt"); run(0.2);
    expect([a.link.team, b.link.team]).toEqual([null, null]); // the host does not pick, and nobody plays Vanderbilt against itself
    b.link.choose("auburn"); run(0.2);
    expect([a.link.team, a.link.state]).toEqual(["auburn", "choosing"]);
    b.link.choose("lsu"); b.link.choose("georgia", true); run(0.5);
    expect(a.link.setup!.team).toBe("georgia");
    expect(b.link.setup).toEqual(a.link.setup);
    const { seed } = a.link.setup!;
    a.link.join(); run(0.3); b.link.join(); run(0.3); b.link.choose("georgia", true); a.link.choose("georgia", true); run(0.5);
    expect(b.link.setup).toEqual(a.link.setup);
    expect(a.link.setup!.seed).not.toBe(seed); // a rematch is a new game, with its own coin toss and cards
    expect(a.link.rtt).toBeGreaterThan(100); // 4 ways of 40 ms
    expect(a.link.rtt).toBeLessThan(230);
  });

  it("says offline when the relay does not know football, or there is none", () => {
    const { relay, games: [a], run } = world(1) as unknown as { relay: Relay; games: [Game]; run: (s: number) => void };
    relay.old = true;
    a.link.join(); run(N.joinSec - 0.5);
    expect(a.link.state).toBe("joining");
    run(1);
    expect(a.link.state).toBe("offline");
    relay.old = false;
    a.link.join(); run(0.2);
    expect(a.link.state).toBe("waiting");
    a.net.drop(); run(0.1);
    expect(a.link.state).toBe("offline");
    a.link.join();
    expect(a.link.state).toBe("offline");
  });

  it("goes back to waiting when the other one leaves before the match, and works with the next", () => {
    const { games: [a, b, c], run } = world(3) as unknown as { games: [Game, Game, Game]; run: (s: number) => void };
    a.link.join(); run(0.2); b.link.join(); run(0.2);
    a.link.leave(); run(0.2); // the visitor stays, in the visitors' seat
    expect([a.link.state, b.link.state, b.link.side]).toEqual(["idle", "waiting", 1]);
    c.link.join(); run(0.2);
    expect([c.link.side, c.link.hosting, b.link.hosting, b.link.state]).toEqual([0, true, false, "choosing"]);
    b.link.choose("texas", true); run(0.5);
    expect([b.link.state, c.link.state, c.link.setup?.team]).toEqual(["playing", "playing", "texas"]);
  });

  it("sits down again right after getting up", () => {
    const { games: [a, b], run } = world() as unknown as { games: [Game, Game]; run: (s: number) => void };
    a.link.join(); run(0.2);
    b.link.join(); b.link.leave(); b.link.join(); run(0.5);
    expect([a.link.state, b.link.state]).toEqual(["choosing", "choosing"]);
  });
});

describe("playing", () => {
  it("brings the visitor's keys to the host, each press for one step, and the host's match to the visitor", () => {
    const { relay, host, guest, run } = playing();
    guest.hold = { mx: 0.6, mz: -0.8, sprint: true };
    guest.keys = [{ action: true }, {}, { throwTo: 0, power: 0.35 }, { call: 2 }, { needle: -0.123 }, { hit: true, dive: true }, { swap: true }, { timeout: true }, { skip: true }];
    host.keys = [{ action: true }];
    const sent = guest.net.sent;
    run(1);
    const m = host.match!;
    expect(presses(m, 0, (p) => p.action)).toBe(1);
    for (const is of [(p: Readonly<Pad>) => p.action, (p: Readonly<Pad>) => p.throwTo === 0 && p.power === 0.35, (p: Readonly<Pad>) => p.call === 2, (p: Readonly<Pad>) => p.needle === -0.123, (p: Readonly<Pad>) => p.hit && p.dive, (p: Readonly<Pad>) => p.swap, (p: Readonly<Pad>) => p.timeout, (p: Readonly<Pad>) => p.skip]) expect(presses(m, 1, is)).toBe(1);
    expect(m.pads.at(-1)![1]).toEqual({ ...IDLE_PAD, mx: 0.6, mz: -0.8, sprint: true });
    expect(guest.net.sent - sent).toBeLessThanOrEqual(N.maxHz);
    expect(m.steps - guest.match!.steps).toBeLessThan(20); // two trips and a tenth of a second behind
    expect(guest.match!.pads).toEqual([]); // the visitor never steps it
    const before = [host.net.sent, guest.net.sent];
    run(10);
    expect((host.net.sent - before[0]!) / 10).toBeLessThanOrEqual(N.snapHz + 1);
    expect((guest.net.sent - before[1]!) / 10).toBeLessThanOrEqual(N.idleHz + 1); // nothing changed
    expect(Math.max(...relay.sizes)).toBeLessThanOrEqual(MATCH_EVENT_MAX_BYTES);
  });

  it("keeps to its rate however fast the keys go", () => {
    const { host, guest, run } = playing(), sent = guest.net.sent;
    guest.keys = Array.from({ length: 120 }, () => ({ action: true }));
    run(2.5);
    expect(guest.net.sent - sent).toBeLessThanOrEqual(2.5 * N.maxHz + 1);
    expect(presses(host.match!, 1, (p) => p.action)).toBe(120);
  });

  it("plays everything once when messages are lost, doubled and late", () => {
    const { relay, host, guest, run } = playing();
    const count = [0, 0, 0], late: Ev[] = [];
    relay.via = (ev, from) => { // of each five from one side: lost, doubled, held back until after the next, that next one, and one that gets through
      switch (count[from]!++ % 5) { case 0: return []; case 1: return [ev, ev]; case 2: late[from] = ev; return []; case 3: return late[from] ? [ev, late[from]] : [ev]; default: return [ev]; }
    };
    for (let k = 0; k < 12; k++) {
      guest.keys = [{ call: k % 6 }];
      host.match!.news = [{ kind: "catch", who: k }, { kind: "kick", needle: 0.25, good: true, yards: 40, seed: k }, { kind: "ruling", ruling: { ...RULING, gained: k } }];
      run(0.5);
    }
    run(1);
    expect(presses(host.match!, 1, (p) => p.call >= 0)).toBe(12);
    expect(guest.played).toEqual(host.played);
    expect(guest.played).toHaveLength(36);
  });

  it("fits any amount of news under the relay's limit, and gives up sounds first", () => {
    const { relay, host, guest, run } = playing();
    host.match!.padding = 235; // a snapshot as long as they get
    expect(JSON.stringify(host.match!.snapshot()).length).toBeGreaterThan(940);
    const rulings: MatchEvent[] = Array.from({ length: 20 }, (_, k) => ({ kind: "ruling", ruling: { ...RULING, gained: k } }));
    host.match!.news = [...Array.from({ length: 40 }, (): MatchEvent => ({ kind: "tackle", who: 21, by: 20, hard: 0.55555 })), ...rulings];
    run(3);
    expect(Math.max(...relay.sizes)).toBeLessThanOrEqual(MATCH_EVENT_MAX_BYTES);
    expect(guest.played.filter((e) => e.kind === "ruling")).toEqual(rulings);
    expect(host.match!.steps - guest.match!.steps).toBeLessThan(20); // snapshots kept coming
    host.match!.padding = 400; // never happens: too long for any message
    host.match!.news = [rulings[0]!];
    run(1);
    expect(Math.max(...relay.sizes)).toBeLessThanOrEqual(MATCH_EVENT_MAX_BYTES);
    expect(guest.played.filter((e) => e.kind === "ruling")).toHaveLength(21);
  });

  it("ends for both", () => {
    const { host, guest, run } = playing();
    host.match!.phase = "over"; run(0.3);
    expect([host.link.state, guest.link.state, guest.match!.phase]).toEqual(["over", "over", "over"]);
    host.link.leave(); run(0.3);
    expect([host.link.state, guest.link.state]).toEqual(["idle", "over"]);
    guest.link.leave(); host.link.join(); run(0.3);
    expect(host.link.state).toBe("waiting");
  });
});

it("shows both the same real game, play by play, with 150 ms each way", () => {
  const relay = new Relay(), nets = [new Client(relay, 1), new Client(relay, 2)] as const, links = nets.map((n) => new FootballLink(n, () => relay.time, () => 0.25)) as [FootballLink, FootballLink];
  relay.delay = 75; // to the relay, and the same again from it
  const matches: (FootballMatch | null)[] = [null, null], heard: string[][] = [[], []], plays: string[][] = [[], []];
  let stopped = false;
  const frame = (keys: [Pad, Pad]): void => {
    relay.pass(1000 / 60);
    links.forEach((link, i) => {
      link.update(1 / 60);
      if (link.setup) matches[i] ??= new FootballMatch({ teams: ["vanderbilt", link.setup.team], rosters: [toSevenRoster(gameRoster("vanderbilt")), toSevenRoster(gameRoster(link.setup.team))], difficulty: "normal", human: [true, true], seed: link.setup.seed });
      const m = matches[i];
      if (!m) return;
      link.apply(m);
      let news: MatchEvent[];
      if (link.hosting) { if (!stopped) m.step(1 / 60, link.pads(keys[0])); news = m.drain(); link.send(m, news); } else { link.input(keys[1]); news = link.drain(); }
      for (const e of news) if (e.kind === "ruling") heard[i]!.push(`${e.ruling.call} ${e.ruling.gained.toFixed(2)}`);
      const p = m.phase === "play" && m.play!.phase === "live" ? m.play!.setup : null, // one called with the clock at 0 is gone before a snapshot leaves
         name = p && `${p.offensePlay.id} ${p.defensePlay.id} ${p.seed} ${p.seen} ${p.last}`;
      if (name && plays[i]!.at(-1) !== name) plays[i]!.push(name);
    });
  };
  const run = (sec: number, keys: (i: number) => [Pad, Pad] = () => [{ ...IDLE_PAD }, { ...IDLE_PAD }]): void => { for (let i = 0; i < sec * 60; i++) frame(keys(i)); };
  links[0].join(); run(0.5); links[1].join(); run(0.5); links[1].choose("lsu", true); run(1);
  // Each calls, snaps and runs, by the state their own screen shows.
  run(150, (i) => matches.map((m, side): Pad => ({ ...IDLE_PAD, call: m!.phase === "call" && !m!.picked[side] && i % 30 === 0 ? i / 30 % 4 : -1, action: m!.phase === "play" && m!.play!.phase === "set" && m!.state.offense === side && i % 60 === 0, mz: 1, needle: m!.phase === "kick" && i % 90 === 0 ? 0.1 : null })) as [Pad, Pad]);
  stopped = true; run(1); // what is on its way gets there
  expect(plays[0]!.length).toBeGreaterThan(6);
  expect(plays[1]).toEqual(plays[0]);
  expect(heard[1]).toEqual(heard[0]);
  expect(matches[1]!.state.score).toEqual(matches[0]!.state.score);
  expect(Math.max(...relay.sizes)).toBeLessThanOrEqual(MATCH_EVENT_MAX_BYTES);
});

describe("one of them goes", () => {
  it.each(["leaves", "drops"])("carries on here from the last snapshot when the host %s", (how) => {
    const { relay, host, guest, run } = playing(3), third = new Game(relay, 9);
    run(1);
    const at = guest.match!.steps;
    if (how === "leaves") host.link.leave(); else host.net.drop();
    host.match = null; host.asleep = true;
    run(1);
    expect([guest.link.state, guest.link.alone, guest.link.hosting, guest.link.side]).toEqual(["playing", true, true, 1]);
    expect(guest.match!.humans).toEqual([[0, false]]);
    expect(guest.match!.steps).toBeGreaterThan(at + 30);
    expect(guest.match!.pads.every((p) => p[0] === null && p[1] !== null)).toBe(true);
    third.link.join(); run(0.3); // nobody gets into the match that is on, and its seats are free for a new one
    third.link.update(0.01);
    expect(third.link.state).toBe("waiting");
    expect(guest.link.alone).toBe(true);
    guest.match!.phase = "over"; run(0.1);
    expect(guest.link.state).toBe("over");
  });

  it("gives the visitors to the AI when the visitor goes, and lets the visitor whose own line dropped play on", () => {
    const { host, guest, run } = playing();
    guest.net.drop(); run(0.5);
    expect(host.match!.humans).toEqual([[1, false]]);
    expect([host.link.dropped, guest.link.dropped]).toEqual([false, true]); // whose fault it was
    expect(host.match!.pads.at(-1)![1]).toBeNull();
    expect(guest.match!.humans).toEqual([[0, false]]);
    expect([host.link.state, guest.link.state]).toEqual(["playing", "playing"]);
  });

  it("waits for a host that went quiet, then takes over, and the host plays on alone when it wakes", () => {
    const { host, guest, run } = playing();
    host.asleep = true;
    run(N.quietSec - 0.5);
    expect(guest.link.lagging).toBe(false);
    run(1);
    expect([guest.link.lagging, guest.link.state, guest.link.alone]).toEqual([true, "playing", false]);
    guest.keys = [{ action: true }]; run(0.1);
    host.asleep = false; run(0.5);
    expect([guest.link.lagging, presses(host.match!, 1, (p) => p.action)]).toEqual([false, 0]); // back in time, and no old press
    host.asleep = true; run(N.handSec + 1);
    expect([guest.link.alone, guest.link.lagging]).toEqual([true, false]);
    host.asleep = false; run(0.5);
    expect(host.link.alone).toBe(true);
    expect(host.match!.humans).toEqual([[1, false]]);
  });

  it("lets go of a quiet visitor's keys, and does not blame the friend for our own sleep", () => {
    const { host, guest, run } = playing();
    guest.hold = { mz: 1 }; run(0.5);
    expect(host.match!.pads.at(-1)![1]!.mz).toBe(1);
    guest.asleep = true; run(N.quietSec + 0.5);
    expect(host.match!.pads.at(-1)![1]).toEqual(IDLE_PAD);
    guest.asleep = false; run(0.5);
    host.link.update(3600);
    expect([host.link.lagging, host.link.alone]).toEqual([false, false]);
  });
});

describe("what comes from the network", () => {
  it("ignores garbage from either side", () => {
    const { relay, host, guest, run } = playing(), junk: unknown[] = [null, 5, "x", [], {}, [1], [null], [1e999], -1, { length: 3 }, ["pad"], [[1, "pad", 9, 9, 9]]];
    const send = (to: Game, from: number, ev: Ev, spot = 0): void => to.net.handler!.onEvent(spot, from, ev);
    let n = 1e6;
    for (const j of junk) for (const key of ["n", "a", "i", "h", "s"]) {
      send(guest, 1, { k: "fb", n: n++, [key]: j }); send(host, 2, { k: "fb", n: n++, [key]: j });
      send(guest, 1, { k: "fb", n: n++, i: [[n, "ruling", j], [n + 1, "setup", j, j], [n + 2, j], [n + 3, "constructor"]] });
      send(host, 2, { k: "fb", n: n++, i: [[n, "pad", j], [n + 1, "team", j], [n + 2, "pad", 0, 0, false, 1, 9, 0, -1, null]] });
      host.frame(1 / 60); guest.frame(1 / 60);
    }
    relay.pass(0); run(0.1);
    expect([host.link.state, guest.link.state]).toEqual(["playing", "playing"]);
    expect(guest.played).toEqual([]);
    expect(presses(host.match!, 1, (p) => p.action)).toBe(0);
    expect(Number.isFinite(guest.match!.steps)).toBe(true);
  });

  it("listens only to the friend in the other seat, and not to a visitor playing host", () => {
    const { host, guest } = playing(), steps = guest.match!.steps;
    guest.net.handler!.onEvent(0, 7, { k: "fb", n: 1e6, s: [999999, 1, []] });
    guest.net.handler!.onEvent(1, 1, { k: "fb", n: 1e6, s: [999999, 1, []] });
    host.net.handler!.onEvent(0, 2, { k: "fb", n: 1e6, i: [[1e6, "whistle"]], s: [999999, 1, []] });
    host.frame(1 / 60); guest.frame(1 / 60);
    expect(guest.match!.steps).toBeLessThan(steps + 30);
    expect([host.link.state, guest.link.state]).toEqual(["playing", "playing"]);
    expect(host.played).toEqual([]);
  });

  it("packs every event and press and gets it back", () => {
    const all: MatchEvent[] = [
      { kind: "snap" }, { kind: "throw", who: 0, power: 0.5 }, { kind: "handoff", who: 1 }, { kind: "catch", who: 2 }, { kind: "drop", who: 3 }, { kind: "swat", who: 11 }, { kind: "interception", who: 12 },
      { kind: "fumble", who: 1 }, { kind: "recover", who: 13 }, { kind: "tackle", who: 1, by: 9, hard: 1 }, { kind: "broken", who: 1, by: 10 }, { kind: "whistle" },
      { kind: "kick", needle: -0.5, good: false, yards: 47, seed: 4294967295 }, { kind: "phase", phase: "result" }, { kind: "swapSides" },
      { kind: "ruling", ruling: RULING }, { kind: "ruling", ruling: { ...RULING, points: null, call: "incomplete", quarterEnded: true, state: { ...STATE, quarter: 6, overtime: { first: 1, possession: 0 } } } },
      ...(["onsideRecovered", "onsideFailed"] as const).map((call): MatchEvent => ({ kind: "ruling", ruling: { ...RULING, points: null, call } })),
      { kind: "ruling", ruling: { ...RULING, state: { ...STATE, quarter: 4, stage: "onside", on: 35 } } },
    ];
    for (const e of all) expect(decodeEvent(JSON.parse(JSON.stringify(encodeEvent(e))) as unknown[])).toEqual(e);
    const pad: Pad = { mx: 0.6, mz: 0.8, sprint: true, action: true, hit: false, dive: true, swap: false, throwTo: 2, power: 0.25, call: 5, needle: 0.5, timeout: true, skip: false };
    expect(decodePress(encodePress(pad))).toEqual(pad);
    for (const throwTo of [-1, 0, 1, 2]) expect(decodePress(encodePress({ ...pad, throwTo }))!.throwTo).toBe(throwTo);
    expect(decodePress(encodePress({ ...pad, throwTo: 3 }))).toBeNull(); // there are only three to throw to
    const long = decodePress(encodePress({ ...pad, mx: 1, mz: 1 }))!;
    expect(Math.hypot(long.mx, long.mz)).toBeCloseTo(1);
    expect(decodeEvent(["tackle", 1, 14, 0.5])).toBeNull(); // 14 men, 0 to 13
    expect(decodeEvent(["phase", "lunch"])).toBeNull();
  });
});
