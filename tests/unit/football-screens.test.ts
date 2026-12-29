// The way through the screens of a football game: grid, friend, final. Exactly one is open at any time, or the one on top takes the mouse from the one below.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { EventBus } from "../../src/core/events";
import type { MatchHost, MatchState } from "../../src/net/matches";
import type { FootballHudCallbacks } from "../../src/ui/footballHud";
import { FOOTBALL_RING } from "../../src/ui/sportMarks";

type Name = "opponents" | "friend" | "final" | "leave";
const ui = vi.hoisted(() => ({ on: null as unknown, open: new Map<string, unknown>(), most: 0, play: null as unknown }));
vi.mock("../../src/ui/dom", () => ({ uiRoot: () => null, el: () => ({}) }));
vi.mock("../../src/ui/footballHud", () => ({ FootballHud: class {
  constructor(_root: unknown, on: unknown) { ui.on = on; ui.open.clear(); }
  private set(name: string, view: unknown): void { if (view) ui.open.set(name, view); else ui.open.delete(name); ui.most = Math.max(ui.most, ui.open.size); }
  showOpponents(v: unknown): void { this.set("opponents", v); } showFriend(v: unknown): void { this.set("friend", v); } showFinal(v: unknown): void { this.set("final", v); } showLeave(v: unknown): void { this.set("leave", v); }
  get blocking(): boolean { return ui.open.size > 0; }
  friendly(): void {} dispose(): void { ui.open.clear(); }
} }));
const quiet = vi.hoisted(() => class { update(): void {} show(): void {} hide(): void {} dispose(): void {} tick(): void {} });
vi.mock("../../src/systems/footballCrowd", () => ({ FootballCrowd: quiet }));
vi.mock("../../src/world/footballSideline", () => ({ FootballSideline: quiet }));
vi.mock("../../src/systems/footballAudio", () => ({ FootballAudio: quiet }));
vi.mock("../../src/systems/footballPlay", () => ({ FootballPlay: class {
  overFor = 0; keys = { clear(): void {} }; match; online = true;
  constructor(_w: unknown, readonly setup: { you: 0 | 1; teams: { id: string }[] }) { this.match = { phase: "call", picked: [false, false], state: { score: [7, 3] }, stats: [], setup: { teams: setup.teams.map((t) => t.id) } }; ui.play = this; }
  update(): void {} look(): void {} dispose(): void {}
} }));
const { FootballGame } = await import("../../src/systems/footballGame");

let loaded = true;
let game: InstanceType<typeof FootballGame>, tell: (seats: (number | null)[]) => void, full: () => void, net: { matchesReady: boolean }, taps: Set<string>;
const on = (): FootballHudCallbacks => ui.on as FootballHudCallbacks, screens = (): Name[] => [...ui.open.keys()] as Name[];
const run = (sec: number): void => { for (let i = 0; i < sec * 60; i++) { game.update(1 / 60); expect(screens().length, screens().join(" over ")).toBeLessThanOrEqual(1); } };
beforeEach(() => {
  vi.stubGlobal("window", { addEventListener: () => {} });
  vi.stubGlobal("document", { body: { classList: { add: () => {}, remove: () => {} } }, pointerLockElement: null, activeElement: null });
  ui.most = 0; taps = new Set(["KeyE"]);
  let handler: Parameters<MatchHost["setMatchHandler"]>[1] | null = null;
  net = { matchesReady: true };
  const host = Object.assign(net, { id: 1, setMatchHandler: (_g: string, h: typeof handler) => { handler = h; }, joinMatch: () => {}, leaveMatch: () => {}, sendMatchEvent: () => {} });
  tell = (seats) => handler!.onState({ game: "football", spot: 0, seats, host: seats.find((s) => s !== null) ?? 0, seed: 5 } satisfies MatchState);
  full = () => handler!.onFull!(0);
  const walker = { pose: { ...FOOTBALL_RING, y: 0 }, canSit: true, enabled: true, camera: {}, body: {}, placeAt: () => {}, resetChaseView: () => {}, hideAvatar: () => {} };
  const stadium = { make: (f: () => unknown) => f(), start: () => {}, stop: () => {}, tidy: () => {} }, input = { active: true, pressed: (c: string) => taps.delete(c), held: () => false, clearTaps: () => taps.clear() };
  game = new FootballGame({} as never, new EventBus(), input as never, walker as never, stadium as never, {} as never, {} as never, host as never, { allowed: () => true, ready: () => loaded, talking: () => false, night: () => 0, calm: () => false, floorAt: () => 0, capture: () => {} });
  run(0.05);
});
afterEach(() => { expect(ui.most).toBeLessThanOrEqual(1); vi.unstubAllGlobals(); });

it("waits for the stadium before the first screen opens", () => {
  on().back(); loaded = false;
  taps.add("KeyE"); run(0.05); expect(game.playing).toBe(false);
  loaded = true;
  taps.add("KeyE"); run(0.05); expect(game.playing).toBe(true); expect(screens()).toEqual(["opponents"]);
});
it("closes the teams when the friend screen opens, and brings them back on Back", () => {
  expect(screens()).toEqual(["opponents"]);
  on().friend(); expect(screens()).toEqual(["friend"]);
  run(0.1); tell([1, null]); run(0.1); tell([1, 2]); run(0.1); expect(screens()).toEqual(["friend"]);
  tell([1, null]); run(0.1); expect(screens()).toEqual(["friend"]); // they left the lobby
  on().friendBack(); expect(screens()).toEqual(["opponents"]);
  run(0.1); on().back(); expect(game.playing).toBe(false); expect(screens()).toEqual([]);
});
it("does the same with no relay and with a full match", () => {
  on().friend(); run(0.1); full(); run(0.1); expect(screens()).toEqual(["friend"]);
  on().friendBack(); run(0.1); expect(screens()).toEqual(["opponents"]);
  net.matchesReady = false; on().friend(); run(0.1); expect(screens()).toEqual(["friend"]);
  on().friendBack(); run(0.1); expect(screens()).toEqual(["opponents"]);
});
it("goes from the end of a friend game to the friend screen, and from there back to the teams", () => {
  const link = (game as unknown as { link: { setup: unknown; state: string; side: number; alone: boolean } }).link;
  on().friend(); run(0.1); tell([1, 2]); run(0.1);
  link.setup = { team: "georgia", seed: 5 }; link.state = "playing"; run(0.6);
  expect(game.current).not.toBeNull(); expect(screens()).toEqual([]);
  (ui.play as { overFor: number }).overFor = 9; run(0.05); expect(screens()).toEqual(["final"]);
  on().again(); expect(screens()).toEqual(["friend"]); run(0.1); tell([1, null]); run(0.1); expect(screens()).toEqual(["friend"]);
  on().friendBack(); run(0.1); expect(screens()).toEqual(["opponents"]);
});
