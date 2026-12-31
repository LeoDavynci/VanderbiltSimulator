import type { Scene } from "@babylonjs/core";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { CONFIG } from "../../src/core/config";
import { decodePose } from "../../src/net/protocol";
import { bodyMiddle } from "../../src/vehicles/carPhysics";
import { sample } from "../../src/net/interp";
import type { Walker } from "../../src/player/walker";
import { Net } from "../../src/systems/net";

const N = CONFIG.net;
class FakeSocket {
  static OPEN = 1;
  static all: FakeSocket[] = [];
  readyState = 0;
  sent: unknown[] = [];
  onopen = () => {}; onclose = () => {}; onmessage = (_e: { data: unknown }) => {};
  constructor(readonly url: string) { FakeSocket.all.push(this); }
  send(data: unknown): void { if (this.readyState !== 1) throw new Error("not open"); this.sent.push(data); }
  close(): void { this.readyState = 3; }
  open(): void { this.readyState = 1; this.onopen(); this.onmessage({ data: JSON.stringify({ t: "hello", id: 1, social: true, ping: true }) }); }
  drop(): void { this.readyState = 3; this.onclose(); }
}
const last = (): FakeSocket => FakeSocket.all.at(-1)!;
let net: Net, online: boolean[];
const play = (sec: number): void => { for (let t = 0; t < sec; t += 0.1) { vi.advanceTimersByTime(100); net.update(0.1); } };

beforeEach(() => {
  vi.useFakeTimers();
  vi.advanceTimersByTime(1000); // the fake clock starts at 0, which Net reads as "never"
  FakeSocket.all = [];
  online = [];
  vi.stubGlobal("WebSocket", FakeSocket);
  vi.stubGlobal("fetch", async () => { throw new Error("offline"); });
  const walker = { body: { position: { x: 0, y: 0, z: 0 } }, pose: { x: 0, y: 0, z: 0 }, netState: { yaw: 0, speed: 0, vy: 0, grounded: true, slide: false, glide: false, squirrel: false, ride: 0, down: false, punch: false }, leaveSeat() {} };
  net = new Net({} as Scene, walker as unknown as Walker, { url: "ws://x/ws", name: "Ann" });
  net.join("lobby");
  last().open();
  net.onChange = (_others, on) => online.push(on);
});
afterEach(() => { net.dispose(); vi.unstubAllGlobals(); vi.useRealTimers(); });

it("reconnects at once with the same key, and says nothing about a short drop", () => {
  play(N.steadySec + 1);
  const first = last();
  first.drop();
  expect(FakeSocket.all).toHaveLength(2);
  expect(last().url).toBe(first.url);
  expect(net.notice).toBe("");
  last().open();
  expect(net.online).toBe(true);
  expect(online).not.toContain(false); // the world never switched to solo play
});

it("warns during a longer drop, then plays on alone after holdSec and keeps trying", async () => {
  play(N.steadySec + 1);
  last().drop();
  last().drop(); // the instant retry fails too
  await vi.advanceTimersByTimeAsync(0);
  play(N.warnSec + 0.5);
  expect(net.notice).toBe("RECONNECTING…");
  expect(online).not.toContain(false);
  play(N.holdSec);
  expect(online).toContain(false);
  expect(FakeSocket.all.length).toBeGreaterThan(2);
  last().open();
  expect(net.notice).toBe("");
});

it("does not hammer a relay that hangs up right away", () => {
  last().drop();
  expect(FakeSocket.all).toHaveLength(1);
});

it("pings a silent relay, warns, and replaces a connection that died without closing", () => {
  const first = last();
  play(N.pingSec + 0.5);
  expect(first.sent).toContain("ping");
  first.onmessage({ data: "pong" });
  play(N.weakSec + 0.5);
  expect(net.notice).toBe("WEAK CONNECTION");
  play(N.deadSec - N.weakSec);
  expect(first.readyState).toBe(3);
  expect(FakeSocket.all).toHaveLength(2);
});

it("a player whose updates stop stands still instead of running on the spot", () => {
  const pose = { x: 0, y: 0, z: 0, yaw: 0, speed: 5, vy: 0, grounded: true, slide: false, glide: false, squirrel: false, ride: 0 as const, down: false, punch: false };
  expect(sample([{ t: 0, pose }], 500, 30, 1000)?.speed).toBe(5);
  expect(sample([{ t: 0, pose }], 1500, 30, 1000)?.speed).toBe(0);
});

it("parks the shared Grand Prix car before the driver gets out, only while we have the wheel", () => {
  let mine = false;
  net.fsae = { mine: () => mine, yield() {}, follow() {}, rest() {} };
  const socket = last(), n = socket.sent.length;
  net.parkGrandPrix(11, 2, 9, 0.6);
  expect(socket.sent).toHaveLength(n);
  mine = true;
  net.parkGrandPrix(11, 2, 9, 0.6);
  const pose = decodePose(socket.sent.at(-1) as ArrayBuffer)!;
  expect(pose).toMatchObject({ ride: 3, fsae: true, speed: 0, y: 2 });
  const center = bodyMiddle(pose.x, pose.z, pose.yaw);
  expect(center.x).toBeCloseTo(11);
  expect(center.z).toBeCloseTo(9);
  mine = false;
  net.update(0.01);
  expect(decodePose(socket.sent.at(-1) as ArrayBuffer)?.ride).toBe(0);
});

it("announces a real player who joins, and stays silent for relay bots", () => {
  const joined: string[] = [], boards: boolean[] = [];
  net.onJoin = (name) => joined.push(name);
  net.onRaceBoard = (_route, _board, record) => boards.push(record);
  net.fsae = { mine: () => false, yield() {}, follow() {}, rest() {} };
  const say = (m: object): void => last().onmessage({ data: JSON.stringify(m) });
  say({ t: "fsae", at: null }); // the relay has listed who was already there
  const attempt = (m: object): void => { try { say(m); } catch { /* the fake scene cannot build a body */ } };
  attempt({ t: "join", id: 2, name: "Bob", look: null });
  attempt({ t: "join", id: 3, name: "Botty", look: null, bot: true });
  expect(joined).toEqual(["Bob"]);
  say({ t: "rboard", route: "a>b", board: [{ name: "Ann", sec: 41.3 }], record: true });
  say({ t: "rboard", route: "a>b", board: [{ name: "Ann", sec: 41.3 }] });
  expect(boards).toEqual([true, false]);
});

it("waits to reconnect while the tab is hidden and reconnects when visible", async () => {
  const listeners = new Set<() => void>();
  const doc = {
    hidden: false,
    addEventListener(type: string, fn: () => void) { if (type === "visibilitychange") listeners.add(fn); },
    removeEventListener(type: string, fn: () => void) { if (type === "visibilitychange") listeners.delete(fn); },
    emit() { for (const fn of listeners) fn(); },
  };
  const fetcher = vi.fn(async () => { throw new Error("offline"); });
  vi.stubGlobal("document", doc);
  vi.stubGlobal("fetch", fetcher);
  net.dispose();
  const walker = { body: { position: { x: 0, y: 0, z: 0 } }, pose: { x: 0, y: 0, z: 0 }, netState: { yaw: 0, speed: 0, vy: 0, grounded: true, slide: false, glide: false, squirrel: false, ride: 0, down: false, punch: false }, leaveSeat() {} };
  net = new Net({} as Scene, walker as unknown as Walker, { url: "ws://x/ws", name: "Ann" });
  net.join("lobby");
  last().open();

  play(N.steadySec + 1);
  doc.hidden = true;
  last().drop();
  await vi.advanceTimersByTimeAsync(10_000);
  expect(FakeSocket.all).toHaveLength(2); // initial + the one created for the new Net
  expect(fetcher).not.toHaveBeenCalled();

  doc.hidden = false;
  doc.emit();
  expect(FakeSocket.all).toHaveLength(3);
  last().open();
  expect(net.online).toBe(true);
});

it("does not fire a pending retry timer while the tab is hidden", async () => {
  const listeners = new Set<() => void>();
  const doc = {
    hidden: false,
    addEventListener(type: string, fn: () => void) { if (type === "visibilitychange") listeners.add(fn); },
    removeEventListener(type: string, fn: () => void) { if (type === "visibilitychange") listeners.delete(fn); },
    emit() { for (const fn of listeners) fn(); },
  };
  vi.stubGlobal("document", doc);
  net.dispose();
  const walker = { body: { position: { x: 0, y: 0, z: 0 } }, pose: { x: 0, y: 0, z: 0 }, netState: { yaw: 0, speed: 0, vy: 0, grounded: true, slide: false, glide: false, squirrel: false, ride: 0, down: false, punch: false }, leaveSeat() {} };
  net = new Net({} as Scene, walker as unknown as Walker, { url: "ws://x/ws", name: "Ann" });
  net.join("lobby");
  last().open();

  last().drop(); // quick drop schedules a retry timer
  await vi.advanceTimersByTimeAsync(0);
  doc.hidden = true;
  await vi.advanceTimersByTimeAsync(N.retrySec * 1000 * 2);
  expect(FakeSocket.all).toHaveLength(2);

  doc.hidden = false;
  doc.emit();
  expect(FakeSocket.all).toHaveLength(3);
});

it("does not re-announce a player who left before sending a pose until capSec passes", () => {
  const joined: string[] = [];
  net.onJoin = (name) => joined.push(name);
  net.fsae = { mine: () => false, yield() {}, follow() {}, rest() {} };
  const say = (m: object): void => last().onmessage({ data: JSON.stringify(m) });
  // Put a remote with shown === null directly via the same internal map shape to avoid Babylon scene construction.
  const remotes = (net as unknown as { remotes: Map<number, { name: string; bot: boolean; retire(): null; dispose(): void }> }).remotes;
  const fakeRemote = (name: string) => ({ name, bot: false, retire: () => null, dispose() {} });

  remotes.set(2, fakeRemote("Pat"));
  say({ t: "fsae", at: null });
  say({ t: "leave", id: 2 });
  try { say({ t: "join", id: 3, name: "Pat", look: null }); } catch { /* fake scene cannot build a body */ }
  expect(joined).toEqual([]);

  remotes.set(3, fakeRemote("Pat"));
  say({ t: "leave", id: 3 });
  vi.advanceTimersByTime(CONFIG.leftBehind.capSec * 1000 + 1);
  try { say({ t: "join", id: 4, name: "Pat", look: null }); } catch { /* fake scene cannot build a body */ }
  expect(joined).toEqual(["Pat"]);
});
