// The whole game of two friends on two computers without a browser: the real link, match, bodies, camera and drawing. Only the screens, the stands and the sounds are left out.
import { NullEngine, Scene, UniversalCamera, Vector3 } from "@babylonjs/core";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { teamOf } from "../../shared/secTeams";
import { EventBus } from "../../src/core/events";
import { FootballLink } from "../../src/net/footballLink";
import { MatchHub, type MatchHost, type MatchState } from "../../src/net/matches";
import { bodyOf } from "../../src/sim/footballBodies";
import { FIELD_PLAYERS, type FootballPlayer, type GameState, type Side } from "../../src/sim/footballTypes";
import { FootballPlay, type PlayWorld } from "../../src/systems/footballPlay";
import type { HintId, ResultView } from "../../src/ui/footballText";

vi.mock("../../src/systems/footballBoard", () => ({ FootballBoard: class { update(): void {} dispose(): void {} } })); // a screen too, tested in football-board.test.ts

type Handler = Parameters<MatchHost["setMatchHandler"]>[1];
const DT = 1 / 60, DELAY = 75; // ms to the relay, and again from it

class Computer {
  handler: Handler | null = null;
  play: FootballPlay | null = null;
  readonly link: FootballLink;
  readonly said = new Set<string>();
  readonly screen = { result: null as ResultView | null, hint: null as HintId | null, moments: new Set<string>(), hints: new Set<string>(), men: new Set<string>(), friendly: true };
  readonly taps = new Set<string>(); readonly down = new Set<string>();
  readonly kicks: number[] = []; // when a ball was heard leaving the tee
  readonly camera: UniversalCamera;
  slow = 1; // draws only every so many frames, and its clock falls behind as in a browser that cannot keep up
  private turn = 0;
  constructor(readonly room: Room, readonly id: number) {
    const to = (run: () => void): void => room.post(run);
    const tell = (s: MatchState): void => { for (const c of room.all) to(() => c.handler?.onState(s)); };
    this.camera = new UniversalCamera(`cam${id}`, new Vector3(0, 5, 0), room.scene);
    this.link = new FootballLink({
      id, matchesReady: true, nameOf: () => "", poseOf: () => null, matchOf: () => null,
      setMatchHandler: (_g, h) => { this.handler = h; },
      joinMatch: (g, spot) => to(() => room.hub.join(id, g, spot).changes.forEach(tell)),
      leaveMatch: (g, spot) => to(() => { const s = room.hub.leave(id, g, spot); if (s) tell(s); }),
      sendMatchEvent: (g, spot, ev) => { const text = JSON.stringify(ev); to(() => { if (room.hub.has(id, g, spot)) for (const c of room.all) if (c !== this && room.hub.has(c.id, g, spot)) to(() => c.handler?.onEvent(spot, id, JSON.parse(text) as Record<string, unknown>)); }); },
    }, () => room.time, () => 0.25); // always the same game
  }
  frame(): void {
    if (this.turn++ % this.slow) return;
    const { link, screen, room } = this;
    link.update(DT);
    if (link.setup && !this.play) {
      const quiet = new Proxy({}, { get: () => () => undefined });
      const hud = new Proxy({}, { get: (_t, name) => (v: unknown) => {
        if (name === "showResult") { screen.result = v as ResultView | null; if (screen.result) this.said.add(screen.result.text); }
        if (name === "showHint") { screen.hint = v as HintId | null; if (v) screen.hints.add(String(v)); }
        if (name === "showMoment" && v) screen.moments.add((v as { title: string }).title);
        if (name === "showField" && v) screen.men.add(((m) => `${m.side} ${m.number} ${m.name} ${m.pos}`)((v as import("../../src/ui/footballHud").FieldView).man));
        if (name === "friendly") screen.friendly = v as boolean;
      } });
      const audio = new Proxy({}, { get: (_t, name) => (e: { kind?: string }) => { if (name === "event" && e.kind === "kick") this.kicks.push(room.time); } });
      this.play = new FootballPlay({ scene: room.scene, events: new EventBus(), camera: this.camera, hud, crowd: quiet, sideline: quiet, audio, floorAt: () => 0, calm: () => false, night: () => 0 } as unknown as PlayWorld,
        { teams: [teamOf("vanderbilt"), teamOf(link.setup.team)], you: link.side, difficulty: "normal", seed: link.setup.seed, link }, undefined as unknown as ConstructorParameters<typeof FootballPlay>[2]);
    }
    this.play?.update(DT, { pressed: (c) => this.taps.delete(c), held: (c) => this.down.has(c) });
    this.taps.clear();
  }
  get kick(): { t: number | null; needle: number; set: boolean } | null { return (this.play as unknown as { kick: { t: number | null; needle: number; set: boolean } | null }).kick; }
}
class Room {
  readonly engine = new NullEngine(); readonly scene = new Scene(this.engine);
  readonly hub = new MatchHub(() => 0.25);
  time = 1000;
  readonly all: Computer[] = [];
  private readonly mail: { at: number; run: () => void }[] = [];
  post(run: () => void): void { this.mail.push({ at: this.time + DELAY, run }); }
  frame(): void {
    this.time += DT * 1000;
    while (this.mail[0] && this.mail[0].at <= this.time) this.mail.shift()!.run();
    for (const c of this.all) c.frame();
  }
  run(sec: number, each: () => void = () => {}): void { for (let i = 0; i < sec * 60; i++) { each(); this.frame(); } }
  until(ok: () => boolean, what: string, sec = 30, each: () => void = () => {}): void { for (let i = 0; i < sec * 60; i++) { if (ok()) return; each(); this.frame(); } throw new Error(`waited too long for ${what}`); }
}
let room: Room, host: Computer, guest: Computer;
/** Between two plays: a new situation on the computer that runs the match. */
function situation(s: Partial<GameState>): void {
  const m = host.play!.match;
  room.until(() => m.phase === "call" && !m.picked[0] && !m.picked[1], "a call");
  m.state = { ...m.state, ...s };
  (host.play as unknown as { changeEnds(): void }).changeEnds();
  room.run(0.5);
}
beforeEach(() => {
  vi.stubGlobal("window", { innerWidth: 1280, innerHeight: 720, addEventListener: () => {}, removeEventListener: () => {} });
  room = new Room();
  room.all.push(host = new Computer(room, 1), guest = new Computer(room, 2));
  host.link.join(); room.run(0.4); guest.link.join(); room.run(0.4); guest.link.choose("georgia", true); room.run(1);
});
afterEach(() => { for (const c of room.all) c.play?.dispose(); room.engine.dispose(); vi.unstubAllGlobals(); });
const same = (): void => { for (const f of ["score", "offense", "down", "quarter", "stage"] as const) expect(guest.play!.match.state[f], f).toEqual(host.play!.match.state[f]); };

it("gives each their own side of a play, with the keys of the friend and no jumps", () => {
  expect([host.play!.setup.you, guest.play!.setup.you, host.play!.online, guest.play!.online]).toEqual([0, 1, true, true]);
  situation({ offense: 1, on: 40, down: 1, toGo: 10, hashX: 3 });
  const g = guest.play!.match, eye = guest.camera.position.clone();
  guest.taps.add("Digit2"); host.taps.add("Digit1");
  room.until(() => g.phase === "play", "the lineup");
  expect(g.play!.setup.offensePlay).toBe(host.play!.match.play!.setup.offensePlay);
  room.run(1.5); guest.taps.add("Space");
  room.until(() => g.play?.phase === "live", "the snap");
  room.run(1); guest.down.add("Digit2"); room.run(0.3); guest.down.clear(); // no throw without a tap
  guest.taps.add("Digit2"); room.frame();
  let far = 0, was = guest.camera.position.clone();
  room.until(() => g.phase === "result", "the whistle", 20, () => { far = Math.max(far, Vector3.Distance(was, guest.camera.position)); was = guest.camera.position.clone(); });
  expect(far).toBeLessThan(1.5);
  expect([...guest.screen.hints]).toEqual(expect.arrayContaining(["set", "quarterback", "catch"])); // their own pass
  expect(guest.screen.hints.has("air")).toBe(false);
  const tag = (p: FootballPlayer, side: Side): string => `${side} ${p.number} ${p.name} ${p.pos}`, [ours, theirs] = host.play!.match.setup.rosters;
  expect([...guest.screen.men].slice(0, 2)).toEqual([tag(theirs.offense[0]!, 1), tag(theirs.offense[3]!, 1)]); // the quarterback, then whom he threw to
  for (const m of host.screen.men) expect(ours.defense.map((p) => tag(p, 0))).toContain(m);
  expect(host.screen.men.size).toBeGreaterThan(0);
  expect(host.screen.hints.has("defense")).toBe(true); expect(host.screen.hints.has("catch")).toBe(false);
  room.run(0.4);
  expect(guest.screen.result?.text).toBe(host.screen.result?.text);
  expect(Vector3.Distance(eye, guest.camera.position)).toBeLessThan(120);
  same();
});

it("answers the guest's own keys at once", () => {
  situation({ offense: 1, on: 40, down: 1, toGo: 10, hashX: 0 });
  const g = guest.play!, bodies = (g as unknown as { bodies: { all: { e: number; n: number }[] } }).bodies.all;
  guest.taps.add("Digit2"); host.taps.add("Digit1");
  room.until(() => g.match.phase === "play", "the lineup"); room.run(1.5); guest.taps.add("Space");
  room.until(() => g.match.play?.phase === "live" && g.match.play.ball.held === 0, "the ball"); room.run(0.4);
  const me = bodies[bodyOf(1, 0)]!, at = { e: me.e, n: me.n };
  guest.down.add("KeyD"); room.run(0.15); // less than there and back
  expect(Math.hypot(me.e - at.e, me.n - at.n)).toBeGreaterThan(0.5);
});

it("has the kicker run up before the ball goes, on both screens, whoever kicks", () => {
  for (const [side, kicker, other] of [[1, guest, host], [0, host, guest]] as const) {
    situation({ offense: side, on: 80, down: 4, toGo: 6, hashX: 0, stage: "scrimmage" });
    kicker.taps.add(`Digit${kicker.play!.match.cards(side).findIndex((c) => c.kind === "fieldGoal") + 1}`);
    room.until(() => kicker.kick !== null && other.kick !== null, "the kick"); room.run(2.5);
    room.until(() => Math.abs(kicker.kick!.needle) < 0.05, "the needle", 6);
    const pressed = room.time, before = [kicker.kicks.length, other.kicks.length];
    kicker.taps.add("KeyE"); room.frame(); room.frame();
    expect(kicker.kick!.t).toBeLessThan(-0.7);
    let ran = false;
    room.until(() => kicker.kicks.length > before[0]! && other.kicks.length > before[1]!, "the ball in the air", 4, () => { ran ||= (other.kick?.t ?? 0) < -0.3; });
    expect(ran).toBe(true);
    expect(room.time - pressed).toBeLessThan(2000);
    room.until(() => other.play!.match.phase === "result" && kicker.play!.match.phase === "result", "the end of it");
    expect(host.play!.match.ruling!.call).toBe("fieldGoal"); expect(guest.play!.match.ruling!.call).toBe("fieldGoal");
    expect([kicker.kicks.length, other.kicks.length]).toEqual([before[0]! + 1, before[1]! + 1]);
    same();
  }
});

/** How far each man in a kick is from his place, on the ground. */
const outOfPlace = (c: Computer): number[] => (c.play as unknown as { bodies: { movers: { shown: boolean; leaves: boolean; goal: { e: number; n: number } | null; e: number; n: number }[] } }).bodies.movers.filter((m) => m.shown && !m.leaves && m.goal).map((m) => Math.hypot(m.goal!.e - m.e, m.goal!.n - m.n));
it("lines everyone up before the run up on a fourth down after a real play, and shows a slow friend the ball in the air before the result", () => {
  for (const [side, kicker, other] of [[0, host, guest], [1, guest, host]] as const) {
    situation({ offense: side, on: 78, down: 3, toGo: 9, hashX: 5, stage: "scrimmage", running: false });
    kicker.taps.add("Digit1"); other.taps.add("Digit1");
    room.until(() => kicker.play!.match.phase === "play", "third down"); room.run(1.5); kicker.taps.add("Space");
    room.until(() => kicker.play!.match.phase === "result", "the whistle", 25);
    const m = host.play!.match;
    m.state = { ...m.state, offense: side, on: 80, down: 4, toGo: 7, stage: "scrimmage" }; // short of it, wherever they really are
    room.until(() => kicker.play!.match.phase === "call" && kicker.play!.match.cards(side).length > 0, "the call");
    kicker.taps.add(`Digit${kicker.play!.match.cards(side).findIndex((c) => c.kind === "fieldGoal") + 1}`);
    room.until(() => kicker.kick !== null && other.kick !== null, "the kick");
    if (other === guest) guest.slow = 2;
    let pressed = false, flown = 0;
    const checked = new Set<Computer>();
    room.until(() => other.play!.match.phase !== "kick", "the end of it", 18, () => { // a friend this slow may find the next call already on
      if (!pressed) { kicker.taps.add("KeyE"); pressed = kicker.kick!.t !== null; }
      for (const c of [kicker, other]) if (c.kick?.t != null && !checked.has(c)) { checked.add(c); const off = outOfPlace(c); expect(off.length).toBeGreaterThanOrEqual(FIELD_PLAYERS - 1); /* all but the back, who makes room for the kicker */ expect(Math.max(...off), `side ${side}, computer ${c.id}`).toBeLessThan(0.5); }
      if (kicker.kick?.set && kicker.play!.match.phase === "kick") expect(Math.max(...outOfPlace(kicker)), "nobody walks off again").toBeLessThan(0.6);
      if ((other.kick?.t ?? -1) > 0) flown += DT;
    });
    guest.slow = 1;
    expect(checked.size).toBe(2);
    expect(flown).toBeGreaterThan(2);
    room.until(() => kicker.play!.match.phase === "call" && other.play!.match.phase === "call", "the next call");
  }
});

it("says a timeout only when one is called", () => {
  situation({ quarter: 2, clock: 30, running: true, timeouts: [3, 3], offense: 1, stage: "scrimmage" });
  for (const c of room.all) c.said.clear();
  guest.taps.add("KeyT"); room.run(1);
  for (const c of room.all) expect([...c.said]).toContain("Timeout, Georgia.");
  expect(guest.play!.match.state.timeouts).toEqual([3, 2]);
  room.run(4); for (const c of room.all) c.said.clear();
  situation({ quarter: 2, clock: 0.3, running: true, timeouts: [0, 0], stage: "scrimmage" }); // counts that change by themselves
  room.run(2);
  expect(guest.play!.match.state.quarter).toBe(3);
  for (const c of room.all) expect([...c.said].filter((t) => t.startsWith("Timeout"))).toEqual([]);
});

it("brings the guest's lead back slowly after a block", () => {
  situation({ offense: 1, on: 40, down: 1, toGo: 10, hashX: 0 });
  guest.taps.add("Digit2"); host.taps.add("Digit1");
  const p = guest.play as unknown as { bodies: { lead: { e: number; n: number } }; match: FootballPlay["match"]; held: boolean };
  room.until(() => p.match.phase === "play", "the lineup"); room.run(1.5); guest.taps.add("Space");
  room.until(() => p.match.play?.phase === "live" && p.match.play.ball.held === 0, "the ball"); room.run(0.4);
  const lead = (): number => Math.hypot(p.bodies.lead.e, p.bodies.lead.n), grown = (): number => { guest.down.add("KeyD"); room.run(0.1); guest.down.clear(); return lead(); };
  const normal = grown(); room.run(0.5);
  p.held = true; p.bodies.lead.e = p.bodies.lead.n = 0;
  expect(normal).toBeGreaterThan(0.5); expect(grown()).toBeLessThan(0.3);
});

it("changes ends at halftime on both", () => {
  situation({ quarter: 2, clock: 0.3, running: true, timeouts: [0, 0], stage: "scrimmage" });
  room.run(1.5);
  for (const c of room.all) { expect(c.screen.moments.has("Halftime")).toBe(true); expect(c.play!.match.state.quarter).toBe(3); }
  same();
});

it.each([["guest", "Your friend left. Playing on vs the AI."], ["host", "Host left. Taking over vs the AI."]])("plays on against the AI when the %s leaves in a play", (who, words) => {
  situation({ offense: 1, on: 30, down: 1, toGo: 10 });
  guest.taps.add("Digit1"); host.taps.add("Digit1");
  room.until(() => guest.play!.match.phase === "play", "the lineup"); room.run(1.5); guest.taps.add("Space");
  room.until(() => guest.play!.match.play?.phase === "live", "the snap");
  const [gone, stays] = who === "guest" ? [guest, host] : [host, guest];
  gone.link.leave(); gone.play!.dispose(); gone.play = null; room.all.splice(room.all.indexOf(gone), 1);
  room.run(0.5);
  expect(stays.screen.result?.text).toBe(words);
  expect([stays.play!.online, stays.screen.friendly]).toEqual([false, false]);
  const m = stays.play!.match;
  room.until(() => m.phase === "result", "the end of the play");
  const plays = m.stats[0].plays + m.stats[1].plays;
  room.until(() => m.stats[0].plays + m.stats[1].plays > plays || m.state.offense === stays.link.side, "the AI to play on", 60, () => { if (m.phase === "call") stays.taps.add("Digit1"); });
});
