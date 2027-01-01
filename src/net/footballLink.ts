// Football against a friend (docs/plans/football.md, step 7): seat 0 is Vanderbilt, seat 1 the visitors, and the computer of seat 0 runs the match.
// It sends snapshots and what happened, the other sends its pad. The game system drives this once a frame; nothing here draws or plays a sound.
import { CONFIG } from "../core/config";
import { SEC_TEAMS } from "../../shared/secTeams";
import { IDLE_PAD, OFFENSE_SLOTS, DEFENSE_SLOTS, RECEIVERS, other, type GameState, type MatchEvent, type MatchPhase, type MatchSim, type MatchSnap, type Pad, type Ruling, type Side, type TeamId } from "../sim/footballTypes";
import { MATCH_EVENT_MAX_BYTES, type MatchHost, type MatchState } from "./matches";

const N = CONFIG.football.net, GAME = "football", SPOT = 0, KIND = "fb";

// What goes over the wire. Lists in a fixed order: short as JSON, and each value is checked when it arrives.

type Check = (v: unknown) => boolean;
const num = (lo: number, hi: number): Check => (v) => typeof v === "number" && v >= lo && v <= hi;
const int = (lo: number, hi: number): Check => (v) => Number.isInteger(v) && (v as number) >= lo && (v as number) <= hi;
const oneOf = (...list: readonly unknown[]): Check => (v) => list.includes(v);
const fit = (v: readonly unknown[], checks: readonly Check[]): boolean => v.length === checks.length && checks.every((ok, i) => ok(v[i]));
const short = (v: unknown): unknown => (typeof v === "number" ? Math.round(v * 1e4) / 1e4 : v);

const WHO = int(0, OFFENSE_SLOTS.length + DEFENSE_SLOTS.length - 1), UNIT = num(0, 1), NEEDLE = num(-1, 1), SIDE = oneOf(0, 1), BOOL = oneOf(true, false);
const COUNT = int(0, Number.MAX_SAFE_INTEGER), SEED = int(0, 2 ** 32 - 1), YARDS = num(-200, 200);
const PHASES: readonly MatchPhase[] = ["call", "play", "kick", "result", "over"];
const CALLS: readonly Ruling["call"][] = ["gain", "loss", "firstDown", "incomplete", "sack", "touchdown", "fieldGoal", "missed", "extraPoint", "twoPoint", "tryFailed", "safety", "interception", "fumble", "downs", "punt", "touchback", "onsideRecovered", "onsideFailed"];
const EVENTS: Record<Exclude<MatchEvent["kind"], "ruling">, Record<string, Check>> = {
  snap: {}, throw: { who: WHO, power: UNIT }, handoff: { who: WHO }, catch: { who: WHO }, drop: { who: WHO }, swat: { who: WHO }, interception: { who: WHO }, fumble: { who: WHO }, recover: { who: WHO },
  tackle: { who: WHO, by: WHO, hard: UNIT }, broken: { who: WHO, by: WHO }, whistle: {},
  kick: { needle: NEEDLE, good: BOOL, yards: YARDS, seed: SEED }, phase: { phase: oneOf(...PHASES) }, swapSides: {}, timeout: { side: SIDE },
};
/** What the friend's screen needs. The rest are sounds and poses, and go first when there is too much to send. */
const NEEDED: readonly unknown[] = ["ruling", "kick", "phase", "swapSides", "setup", "team", "pad"] satisfies readonly (MatchEvent["kind"] | "setup" | "team" | "pad")[];

type FlatRuling = [
  call: Ruling["call"], gained: number, quarterEnded: boolean, side: Side, points: 0 | 1 | 2 | 3 | 6, quarter: number, clock: number, running: boolean, offense: Side, on: number, hashX: number,
  down: GameState["down"], toGo: number, home: number, away: number, homeTimeouts: number, awayTimeouts: number, stage: GameState["stage"], opening: Side, first: Side | -1, possession: 0 | 1,
];
const RULING: readonly Check[] = [
  oneOf(...CALLS), YARDS, BOOL, SIDE, oneOf(0, 1, 2, 3, 6), int(1, 1000), num(0, 3600), BOOL, SIDE, YARDS, num(-50, 50),
  int(1, 4), YARDS, int(0, 9999), int(0, 9999), int(0, 9), int(0, 9), oneOf("scrimmage", "try", "onside", "over"), SIDE, oneOf(-1, 0, 1), SIDE,
];

export function encodeEvent(e: MatchEvent): unknown[] {
  if (e.kind !== "ruling") return [e.kind, ...Object.keys(EVENTS[e.kind]).map((f) => short((e as unknown as Record<string, unknown>)[f]))];
  const r = e.ruling, s = r.state;
  const flat: FlatRuling = [r.call, r.gained, r.quarterEnded, r.points?.side ?? 0, r.points?.n ?? 0, s.quarter, s.clock, s.running, s.offense, s.on, s.hashX, s.down, s.toGo, ...s.score, ...s.timeouts, s.stage, s.opening, s.overtime?.first ?? -1, s.overtime?.possession ?? 0];
  return ["ruling", ...flat.map(short)];
}

/** Null for anything that is not an event a match can send. */
export function decodeEvent(raw: readonly unknown[]): MatchEvent | null {
  const [kind, ...v] = raw;
  if (kind === "ruling") {
    if (!fit(v, RULING)) return null;
    const [call, gained, quarterEnded, side, n, quarter, clock, running, offense, on, hashX, down, toGo, home, away, homeTimeouts, awayTimeouts, stage, opening, first, possession] = v as FlatRuling;
    const state: GameState = { quarter, clock, running, offense, on, hashX, down, toGo, score: [home, away], timeouts: [homeTimeouts, awayTimeouts], stage, opening, overtime: first < 0 ? null : { first: first as Side, possession } };
    return { kind, ruling: { state, points: n ? { side, n } : null, call, gained, quarterEnded } };
  }
  if (typeof kind !== "string" || !Object.hasOwn(EVENTS, kind)) return null;
  const shape = EVENTS[kind as keyof typeof EVENTS];
  if (!fit(v, Object.values(shape))) return null;
  return { kind, ...Object.fromEntries(Object.keys(shape).map((f, i) => [f, v[i]])) } as unknown as MatchEvent;
}

type Held = Pick<Pad, "mx" | "mz" | "sprint">;
const FLAGS = ["action", "hit", "dive", "swap", "timeout", "skip"] as const; // in the order of their bits
const HELD: readonly Check[] = [NEEDLE, NEEDLE, BOOL], NEEDLE_OR_NONE: Check = (v) => v === null || NEEDLE(v);
const PRESS: readonly Check[] = [...HELD, int(0, 2 ** FLAGS.length - 1), int(-1, RECEIVERS.length - 1), UNIT, int(-1, 9), NEEDLE_OR_NONE];

const encodeHeld = (p: Held): unknown[] => [Math.round(p.mx * 100) / 100, Math.round(p.mz * 100) / 100, p.sprint];
/** The way to go is never longer than 1, whatever was sent. */
function decodeHeld(raw: unknown): Held | null {
  if (!Array.isArray(raw) || !fit(raw, HELD)) return null;
  const [x, z, sprint] = raw as [number, number, boolean], k = 1 / Math.max(1, Math.hypot(x, z));
  return { mx: x * k, mz: z * k, sprint };
}
const pressed = (p: Readonly<Pad>): boolean => FLAGS.some((f) => p[f]) || p.throwTo >= 0 || p.call >= 0 || p.needle !== null;
export const encodePress = (p: Readonly<Pad>): unknown[] => [...encodeHeld(p), FLAGS.reduce((bits, f, i) => bits | (p[f] ? 1 << i : 0), 0), p.throwTo, short(p.power), p.call, short(p.needle)];
export function decodePress(raw: readonly unknown[]): Pad | null {
  const held = decodeHeld(raw.slice(0, HELD.length));
  if (!held || !fit(raw, PRESS)) return null;
  const [bits, throwTo, power, call, needle] = raw.slice(HELD.length) as [number, number, number, number, number | null];
  const on = (f: typeof FLAGS[number]): boolean => !!(bits & (1 << FLAGS.indexOf(f)));
  return { ...held, action: on("action"), hit: on("hit"), dive: on("dive"), swap: on("swap"), timeout: on("timeout"), skip: on("skip"), throwTo, power, call, needle };
}

const isVisitor = (v: unknown): v is TeamId => v !== "vanderbilt" && SEC_TEAMS.some((t) => t.id === v);
/** Only the shape: the match itself knows what each number may be. */
const isSnap = (v: unknown): v is MatchSnap => Array.isArray(v) && v.length > 0 && v.every((x) => Number.isFinite(x) || (Array.isArray(x) && x.every(Number.isFinite)));

// The link

/** waiting: alone in a seat. choosing: the visitor picks a team. ready: `setup` is known. offline: no relay, or one that does not know football. */
export type LinkState = "idle" | "joining" | "waiting" | "choosing" | "ready" | "playing" | "over" | "offline" | "full";
export interface LinkSetup { readonly team: TeamId; readonly seed: number } // team: the visitors

/** Everything that must arrive once is a numbered item, sent again in each message until the other side says it has it. */
interface Item { readonly no: number; readonly body: readonly unknown[] }

export class FootballLink {
  state: LinkState = "idle";
  /** My seat. */
  side: Side = 0;
  /** The other player's id, 0 without one. */
  friend = 0;
  /** The friend left a running match: it goes on here against the AI, off the network. */
  alone = false;
  /** It was our own connection that went, not the friend. */
  dropped = false;
  /** What the visitor is looking at while choosing, then their team. */
  team: TeamId | null = null;
  /** Build the match as soon as this is there. Do not wait to see `ready`: the first snapshot can come in the same moment. */
  setup: LinkSetup | null = null;
  /** Milliseconds there and back, null until known. */
  rtt: number | null = null;

  private boss = false; // this seat's computer runs the match
  private wait = 0; // seconds since asking for a seat
  private quiet = 0; // seconds since the friend was last heard
  private gap = Infinity; // seconds since the last message sent
  private snapWait = 0;
  private handover = false; // the match has not been told yet that the friend is gone
  // These two go on counting for as long as the page is open, so that what is left over from one friend is never news to the next.
  private sent = 0;
  private items = 0;
  private out: Item[] = [];
  private urgent = false; // something new is waiting to go
  private fresh = false; // the held keys changed, or there is something to confirm
  private held: unknown[] = encodeHeld(IDLE_PAD);
  private readonly sentAt = new Map<number, number>();
  private heard = 0; // number of the last message, and when it came
  private heardAt = 0;
  private got = 0; // number of the last item
  private theirs: Held = IDLE_PAD;
  private presses: { pad: Pad; at: number }[] = [];
  private events: { event: MatchEvent; at: number }[] = [];
  private snap: MatchSnap | null = null;

  constructor(private readonly host: MatchHost, private readonly now: () => number = () => performance.now(), private readonly rnd: () => number = Math.random) {
    host.setMatchHandler(GAME, {
      onState: (s) => this.onState(s),
      onEvent: (spot, id, ev) => this.onEvent(spot, id, ev),
      onFull: (spot) => { if (spot === SPOT && this.state === "joining") this.state = "full"; },
    });
  }

  /** True when this computer steps the match: `pads` and `send`. Otherwise `input` and `drain`. */
  get hosting(): boolean { return this.alone || this.boss; }
  /** Nothing from the friend for a while: say that we are waiting for them. The match goes on. */
  get lagging(): boolean { return this.friend > 0 && !this.alone && this.quiet > N.quietSec; }
  private get running(): boolean { return this.state === "playing" || this.state === "over"; }
  /** Not in a seat, or not any more: nothing from the relay concerns us. */
  private get off(): boolean { return this.state === "idle" || this.state === "offline" || this.state === "full" || this.alone; }

  /** Ask for a seat. A match that is on is left first. */
  join(): void {
    this.leave();
    this.wait = 0;
    this.state = this.host.matchesReady ? "joining" : "offline";
    if (this.state === "joining") this.host.joinMatch(GAME, SPOT);
  }

  leave(): void {
    if (!this.off) this.host.leaveMatch(GAME, SPOT);
    this.reset();
    this.state = "idle";
  }

  /** The visitor looks at a team, or with `done` takes it. */
  choose(team: TeamId, done = false): void {
    if (this.state !== "choosing" || this.hosting || !isVisitor(team)) return;
    this.team = team;
    this.out = this.out.filter((i) => i.body[0] !== "team"); // only the last one matters
    this.queue(["team", team, done]);
    this.flush();
  }

  /** Every frame, before anything else here. */
  update(frame: number): void {
    const dt = Math.min(frame, N.frameSec); // a computer that slept hears nothing for a frame, which is not the friend's fault
    this.wait += dt; this.gap += dt; this.snapWait -= dt;
    if (this.off) return;
    if (!this.host.matchesReady) {
      if (this.running) this.goOn(true); else { this.reset(); this.state = "offline"; }
      return;
    }
    if (this.state === "joining" && this.wait > N.joinSec) { this.host.leaveMatch(GAME, SPOT); this.state = "offline"; }
    if (!this.friend) return;
    this.quiet += dt;
    if (this.state === "playing" && this.quiet > N.handSec) { this.host.leaveMatch(GAME, SPOT); this.goOn(); return; }
    if (this.urgent || this.gap >= 1 / (this.fresh || this.out.length ? N.padHz : N.idleHz)) this.flush();
  }

  /** Every frame there is a match, right after `update`. Takes over the newest snapshot, true when there was one. When the friend has left it hands their side to the AI. */
  apply(match: MatchSim): boolean {
    const s = this.snap;
    this.snap = null;
    if (s) {
      try { match.applySnapshot(s); } catch { /* not one of ours: the next one puts it right */ }
      if (match.phase === "over") this.state = "over";
    }
    if (this.handover) { this.handover = false; match.setHuman(other(this.side), false); }
    return s !== null;
  }

  /** Host, once for each step of the match: who does what in it, by side. A press of the friend's is in exactly one. */
  pads(local: Pad): [Pad | null, Pad | null] {
    while (this.presses[0] && this.now() - this.presses[0].at > N.staleSec * 1000) this.presses.shift(); // from while this tab was hidden
    const theirs = this.alone ? null : this.presses.shift()?.pad ?? { ...IDLE_PAD, ...(this.lagging ? {} : this.theirs) };
    return this.side ? [theirs, local] : [local, theirs];
  }

  /** Host, each frame after stepping: the match and what it drained. The first call starts the match for both. */
  send(match: MatchSim, events: readonly MatchEvent[]): void {
    if (!this.hosting || !(this.running || this.state === "ready")) return;
    const state = match.phase === "over" ? "over" : "playing";
    if (state !== this.state) { this.state = state; this.snapWait = 0; }
    if (this.alone) return;
    for (const e of events) this.queue(encodeEvent(e));
    if (this.snapWait > 0) return;
    this.snapWait = 1 / (state === "over" ? N.idleHz : N.snapHz);
    this.transmit(match.snapshot());
  }

  /** Visitor, once a step: what the keys do. Presses leave at once. */
  input(local: Readonly<Pad>): void {
    if (this.hosting || !this.running) return;
    const held = encodeHeld(local);
    if (held.some((v, i) => v !== this.held[i])) { this.held = held; this.fresh = true; }
    if (!pressed(local) || this.lagging) return; // nobody is there to answer: a press now would come out of nowhere later
    this.queue(["pad", ...encodePress(local)]);
    this.flush();
  }

  /** Visitor, each frame: what happened since the last call, each thing once. */
  drain(): MatchEvent[] {
    const late = this.now() - N.staleSec * 1000, e = this.events;
    this.events = [];
    return e.filter((x) => x.at >= late || NEEDED.includes(x.event.kind)).map((x) => x.event);
  }

  private reset(): void {
    this.friend = 0; this.alone = this.dropped = this.handover = false; this.boss = false; this.team = this.setup = this.rtt = this.snap = null;
    this.quiet = this.snapWait = this.heard = this.got = 0;
    this.out = []; this.presses = []; this.events = []; this.sentAt.clear();
    this.urgent = this.fresh = false;
    this.held = encodeHeld(IDLE_PAD); this.theirs = IDLE_PAD;
  }

  /** The friend is gone from a running match. The seats are given up, so two others can start while this one is played out here. */
  private goOn(dropped = false): void {
    this.dropped = dropped;
    this.alone = this.handover = true;
    this.out = []; this.presses = [];
  }

  private onState(s: MatchState): void {
    if (s.spot !== SPOT || this.off) return;
    const seat = s.seats.indexOf(this.host.id);
    if (seat < 0) {
      if (this.running) this.goOn(true); // our own connection dropped
      else if (this.state !== "joining") { this.reset(); this.wait = 0; this.state = "joining"; } // a late answer to an earlier leave. The one to our join follows, or time runs out
      return;
    }
    const friend = s.seats[seat ? 0 : 1] ?? 0;
    if (this.state !== "joining" && friend === this.friend) return;
    if (this.running) { this.host.leaveMatch(GAME, SPOT); this.goOn(); return; }
    this.reset();
    this.side = seat ? 1 : 0; this.boss = s.host === this.host.id;
    this.friend = friend;
    this.state = friend ? "choosing" : "waiting";
  }

  private onEvent(spot: number, id: number, ev: Record<string, unknown>): void {
    if (spot !== SPOT || this.off || !this.friend || id !== this.friend || ev.k !== KIND) return;
    if (!COUNT(ev.n) || (ev.n as number) <= this.heard) return; // doubled or late: a newer one had all of it
    const now = this.now();
    this.heard = ev.n as number; this.heardAt = now; this.quiet = 0;
    if (Array.isArray(ev.a) && fit(ev.a, [COUNT, COUNT, COUNT])) {
      const [got, echo, kept] = ev.a as [number, number, number], at = this.sentAt.get(echo);
      this.out = this.out.filter((i) => i.no > got);
      if (at !== undefined) {
        const ms = Math.max(0, now - at - kept);
        this.rtt = this.rtt === null ? ms : this.rtt + (ms - this.rtt) * N.rttBlend;
        this.sentAt.delete(echo);
      }
    }
    if (Array.isArray(ev.i)) for (const raw of ev.i as unknown[]) if (Array.isArray(raw)) this.take(raw as unknown[], now);
    if (this.hosting) this.theirs = decodeHeld(ev.h) ?? this.theirs;
    else if (isSnap(ev.s) && (this.running || this.state === "ready")) {
      this.snap = ev.s;
      if (this.state === "ready") this.state = "playing";
    }
  }

  private take([no, kind, ...v]: unknown[], at: number): void {
    if (!COUNT(no) || (no as number) <= this.got) return;
    this.got = no as number; this.fresh = true;
    if (this.hosting) {
      if (kind === "team" && this.state === "choosing" && isVisitor(v[0])) {
        this.team = v[0];
        if (v[1] !== true) return;
        const seed = Math.floor(this.rnd() * 0xffffffff); // the seats keep one seed for as long as somebody sits there, and a rematch is a new game
        this.setup = { team: v[0], seed }; this.state = "ready";
        this.queue(["setup", v[0], seed]);
      } else if (kind === "pad" && this.state === "playing" && this.presses.length < N.queue) {
        const pad = decodePress(v);
        if (pad) this.presses.push({ pad, at });
      }
    } else if (kind === "setup") {
      if (this.state !== "choosing" || !isVisitor(v[0]) || !SEED(v[1])) return;
      this.team = v[0]; this.setup = { team: v[0], seed: v[1] as number }; this.state = "ready";
    } else {
      const event = this.running || this.state === "ready" ? decodeEvent([kind, ...v]) : null;
      if (event) this.events.push({ event, at });
      if (this.events.length > N.queue) this.events.shift();
    }
  }

  private queue(body: readonly unknown[]): void {
    this.out.push({ no: ++this.items, body });
    this.urgent = true;
    if (this.out.length > N.queue) this.out.splice(spare(this.out, 0), 1);
  }

  /** Send now, unless the last one just left. While the match is on the host's news goes with its snapshots. */
  private flush(): void {
    if (this.gap >= 1 / N.maxHz && !(this.hosting && this.running)) this.transmit();
  }

  private transmit(snap?: MatchSnap): void {
    const head = (): Record<string, unknown> => ({ k: KIND, n: this.stamp(), a: [this.got, this.heard, this.heard ? Math.round(this.now() - this.heardAt) : 0], ...(this.hosting ? {} : { h: this.held }) });
    const items = [...this.out], list = (): unknown[] => items.map((i) => [i.no, ...i.body]);
    this.gap = 0; this.urgent = this.fresh = false;
    let msg = head();
    if (snap) {
      const whole = { ...msg, i: list(), s: snap }, alone = { k: KIND, n: msg.n, s: snap };
      if (fits(whole)) return this.put(whole);
      if (fits(alone)) { this.put(alone); msg = head(); } // a match keeps its snapshots short enough. One that is not is left out
    }
    // Sounds go first. What is needed waits for the next message, from the end so that nothing is overtaken.
    while (items.length && !fits({ ...msg, i: list() })) items.splice(spare(items, items.length - 1), 1);
    this.put({ ...msg, i: list() });
  }
  private stamp(): number {
    this.sentAt.set(++this.sent, this.now());
    this.sentAt.delete(this.sent - N.queue);
    return this.sent;
  }
  private put(ev: Record<string, unknown>): void { this.host.sendMatchEvent(GAME, SPOT, ev); }
}

const fits = (ev: Record<string, unknown>): boolean => JSON.stringify(ev).length <= MATCH_EVENT_MAX_BYTES;
/** Which item to do without: the oldest sound, or `last` when there are none. */
const spare = (items: readonly Item[], last: number): number => { const i = items.findIndex((x) => !NEEDED.includes(x.body[0])); return i < 0 ? last : i; };
