import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { BOTS, clockGap, decodeBots, encodeBots, type BotNews } from "../../src/net/botWire";
import { MAX_PLAYERS, parseServerMsg, type NetPose } from "../../src/net/protocol";
import { BotLobby, idleCount, session, targetCount } from "../../src/npc/botLobby";
import type { TagGame } from "../../src/net/tag";
import { FlatMap, packChunks, readFlatMap, writeFlatMap } from "../../src/npc/flatMap";
import { mulberry32 } from "../../src/props/ambientMath";
import { buildGraph } from "../../src/props/sidewalkGraph";

// Pick a busy evening timestamp (19:00 EDT) so behavior tests have several fake players online.
const B = CONFIG.bot, T0 = Date.parse("2026-09-21T23:00:00Z");
const file = readFileSync(new URL("../../server/src/campus.bin", import.meta.url));
const campus = readFlatMap(file.buffer.slice(file.byteOffset, file.byteOffset + file.length) as ArrayBuffer);
const pose = (x: number, z: number, more: Partial<NetPose> = {}): NetPose => ({ x, y: 0, z, yaw: 0, speed: 0, vy: 0, grounded: true, slide: false, glide: false, squirrel: false, ride: 0, down: false, punch: false, ...more });
/** A lobby with one player standing out on the lawn, run for `sec` seconds. */
function play(sec: number, each: (news: BotNews, now: number, lobby: BotLobby) => void, seed = 3, me = pose(40, 60)): BotLobby {
  const lobby = new BotLobby(campus, T0, mulberry32(seed));
  for (let s = 0; s < sec; s++) {
    lobby.seen(1, me, T0 + s * 1000);
    const { news } = lobby.tick(T0 + s * 1000);
    if (news) each(decodeBots(news)!, T0 + s * 1000, lobby);
  }
  return lobby;
}

describe("FlatMap", () => {
  // A wall 0.5 m thick along x = 5, from z = 0 to 10.
  const map = new FlatMap(buildGraph([], 0), packChunks(Array.from({ length: 20 }, (_, j) => [10, j] as const)));
  it("stops at a wall and slides along it, however fast", () => {
    const straight = map.move(0, 5, 40, 0), slant = map.move(4, 2, 3, 3);
    expect(straight.x).toBeLessThan(5);
    expect(slant.x).toBeLessThan(5);
    expect(slant.z).toBeGreaterThan(4);
  });
  it("sees the wall ahead and which way it faces", () => {
    const w = map.wall(2, 5, Math.PI / 2, 8)!;
    expect(w.x).toBeCloseTo(5, 0);
    expect(w.nx).toBeLessThan(-0.95);
    expect(map.wall(2, 5, -Math.PI / 2, 8)).toBeNull();
  });
  it("steps round a post in the way but not through a wall", () => {
    const post = new FlatMap(buildGraph([], 0), packChunks([[10, 10]]));
    expect(post.clear([2, 5.25], [9, 5.3])).toBe(true);
    expect(map.clear([2, 5], [9, 5])).toBe(false);
  });
  it("reads back what it wrote", () => {
    const walks = buildGraph([{ points: [[-3, 1], [8, 1], [8, -40]] }], 0), back = readFlatMap(writeFlatMap(walks, packChunks([[-1, -1], [70, 3]])));
    expect(back.walks.xs).toEqual(walks.xs);
    expect(back.walks.adj).toEqual(walks.adj);
    expect([back.blocked(-0.2, -0.2), back.blocked(35.1, 1.6), back.blocked(0.2, 0.2)]).toEqual([true, true, false]);
  });
});

describe("botWire", () => {
  it("carries poses and punches, and is not mistaken for a player's pose", () => {
    const p = { x: 12.5, z: -300.25, h: 1.25, yaw: -2, speed: 8, vy: -4, grounded: false, slide: true, ride: 2 as const, down: false, punch: true, emote: "wave" as const };
    const news = { t: T0, tracks: [{ id: 200, poses: [p, { ...p, down: true }] }], swings: [{ from: 200, to: 3, at: 400, yaw: 1.5, move: 2 }] }, wire = encodeBots(news);
    expect(new Uint8Array(wire)[0]).toBe(BOTS);
    expect(decodeBots(wire)).toEqual(news);
    expect(decodeBots(wire.slice(0, 20))).toBeNull();
  });
  it("judges the clocks by the fastest message", () => {
    expect([1080, 2050, 3400].reduce((gap, now, i) => clockGap(gap, i * 1000 + 1000, now), Infinity)).toBeLessThan(52);
  });
});

describe("who is online", () => {
  it("nobody stays past ten minutes, and each is gone a moment before somebody else comes", () => {
    let totalSeen = 0;
    for (let slot = 0; slot < B.count; slot++) {
      let since = T0, last = session(slot, T0), seen = 0;
      for (let t = T0; t < T0 + 4 * 3600e3; t += 1000) {
        const now = session(slot, t);
        if (now?.seed === last?.seed) continue;
        const sec = (t - since) / 1000;
        if (seen++ && last) expect(sec).toBeLessThanOrEqual(B.blockSec - B.lingerSec);
        if (last && now) throw new Error("two in a row without a gap");
        since = t; last = now;
      }
      totalSeen += seen;
    }
    expect(totalSeen).toBeGreaterThan(20);
  });
  it("counts the same people the title screen does, following an Eastern Time curve", () => {
    expect(new BotLobby(campus, T0).count).toBe(idleCount(T0));
    const quiet = Date.parse("2026-12-01T08:00:00Z"); // 03:00 EST
    expect(new BotLobby(campus, quiet).count).toBe(idleCount(quiet));
    // Sample 30 days in Eastern Time: overnight averages low and hits 0 often, dinner peaks higher, daily peaks vary.
    const start = Date.parse("2026-12-01T05:00:00Z"), hourCounts: number[][] = Array.from({ length: 24 }, () => []), peaks: number[] = [];
    for (let d = 0; d < 30; d++) {
      let dayMax = 0;
      for (let h = 0; h < 24; h++) for (const m of [0, 20, 40]) {
        const c = targetCount(start + ((d * 24 + h) * 60 + m) * 60e3);
        hourCounts[h]!.push(c);
        if (c > dayMax) dayMax = c;
      }
      peaks.push(dayMax);
    }
    const avg = (h: number): number => hourCounts[h]!.reduce((a, b) => a + b, 0) / hourCounts[h]!.length;
    expect(avg(3)).toBeLessThan(0.5);
    expect(Math.max(...hourCounts[3]!)).toBeLessThanOrEqual(2);
    expect(hourCounts[3]!.some((c) => c === 0)).toBe(true);
    expect(avg(15)).toBeGreaterThan(avg(10));
    expect(avg(18)).toBeGreaterThan(avg(15));
    expect(avg(23)).toBeLessThan(avg(19));
    expect(new Set(peaks).size).toBeGreaterThan(2);
    expect(peaks.filter((p) => p === B.count).length).toBeLessThan(peaks.length / 2);
  });
  it("is half guests and half on phones", () => {
    let all = 0, guests = 0, phones = 0;
    // Step by a day plus 73 s so we do not phase-lock to the 600 s slot gap on slot 0.
    for (let i = 0; i < 100; i++) for (const j of new BotLobby(campus, T0 + i * (86400e3 + 73e3), mulberry32(i)).joins) { all++; guests += +j.name.startsWith("Commodore"); phones += +!!j.mobile; }
    expect(Math.abs(guests / all - 0.5)).toBeLessThan(0.05);
    expect(Math.abs(phones / all - 0.5)).toBeLessThan(0.05);
  });
  it("tells the game who joined, by different names and ids clear of the real players'", () => {
    const joins = new BotLobby(campus, T0, mulberry32(1)).joins;
    expect(new Set(joins.map((j) => j.name)).size).toBe(joins.length);
    for (const j of joins) { expect(j.id).toBeGreaterThan(MAX_PLAYERS); expect(parseServerMsg(JSON.stringify(j))).toMatchObject({ t: "join", id: j.id, name: j.name, bot: true }); }
  });
});

describe("BotLobby", () => {
  it("spreads them over campus, not round the player", () => {
    const at = new Map<number, { x: number; z: number }>();
    play(1, (n) => { for (const { id, poses } of n.tracks) at.set(id, poses[0]!); });
    const spots = [...at.values()], nearest = spots.map((p) => Math.min(...spots.filter((q) => q !== p).map((q) => Math.hypot(p.x - q.x, p.z - q.z))));
    expect(Math.min(...nearest)).toBeGreaterThan(60);
    expect(Math.max(...spots.map((p) => Math.hypot(p.x, p.z)))).toBeLessThanOrEqual(B.campusM);
  });
  it("sends nothing until it knows where somebody real is", () => {
    expect(new BotLobby(campus, T0).tick(T0).news).toBeNull();
  });
  it("carries on from second to second, never through a wall", () => {
    const last = new Map<number, { x: number; z: number }>();
    let next = T0, moved = 0;
    play(180, (news) => {
      expect(news.t).toBe(next);
      next += B.aheadMs;
      for (const { id, poses } of news.tracks) for (const p of poses) {
        const q = last.get(id), d = q ? Math.hypot(p.x - q.x, p.z - q.z) : 0;
        if (d < 5) moved += d;
        expect(campus.blocked(p.x, p.z) && campus.blocked(p.x + 0.001, p.z + 0.001) && campus.blocked(p.x - 0.001, p.z - 0.001)).toBe(false);
        last.set(id, p);
      }
    });
    expect(moved).toBeGreaterThan(1000);
  });
  it("never swings at a player unprovoked, and can swing back once hit", () => {
    let open = 0, indoors = 0;
    play(300, (n) => { open += n.swings.filter((s) => s.to === 1).length; });
    expect([campus.blocked(40, 60), campus.blocked(0, 20)]).toEqual([false, true]); // the lawn, and Kirkland Hall
    play(300, (n) => { indoors += n.swings.length; }, 3, pose(0, 20));
    expect(open).toBe(0);
    expect(indoors).toBe(0);

    let retaliated = 0;
    const lobby = new BotLobby(campus, T0, mulberry32(2));
    lobby.seen(1, pose(40, 60), T0);
    const firstId = decodeBots(lobby.tick(T0).news!)!.tracks[0]!.id;
    const members = (lobby as unknown as { members: ({ id: number; body: { x: number; z: number } | null } | null)[] }).members;
    const target = members.find((m) => m?.id === firstId)!;
    target.body!.x = 41.2;
    target.body!.z = 60;
    // Try hitting until a bot rolls revenge instead of flee.
    let hit = false;
    for (let s = 1; s < 10; s++) {
      const now = T0 + s * 1000;
      lobby.seen(1, pose(40, 60), now);
      const { news } = lobby.tick(now);
      if (!hit && news) {
        const res = lobby.hit(firstId, Math.PI, 0, false, now + 400);
        if (res) { hit = true; retaliated += decodeBots(res)!.swings.filter((w) => w.to === 1).length; }
      }
      if (news) retaliated += decodeBots(news)!.swings.filter((w) => w.to === 1).length;
    }
    expect(hit).toBe(true);
    expect(retaliated).toBeGreaterThan(0);
  });
  it("gives lifts until it gets off, and says so", () => {
    let on = 0, sec = 0, off = false;
    const lobby = new BotLobby(campus, T0, mulberry32(1), { tag: () => null, carries: (id) => id === on, punched: () => {} });
    for (let s = 0; s < 1500 && !off; s++) {
      const now = T0 + s * 1000;
      lobby.seen(1, pose(40, 60), now, on > 0);
      const { news, dropped, leaves } = lobby.tick(now), tracks = decodeBots(news!)!.tracks;
      if (!on) { on = tracks.find((t) => lobby.rideOf(t.id, now))?.id ?? 0; continue; }
      off = dropped.includes(on) || leaves.includes(on);
      if (!off) { sec++; expect(tracks.find((t) => t.id === on)!.poses[0]!.ride).toBeGreaterThan(0); }
    }
    expect(off).toBe(true); // nobody stays online for ever
    expect(sec).toBeGreaterThan(30);
  });
  it("goes for whoever it is playing tag with, a player or another bot", () => {
    let game: TagGame | null = null;
    const caught: number[] = [], lobby = new BotLobby(campus, T0, mulberry32(2), { tag: () => game, carries: () => false, punched: (_, to) => { caught.push(to); } });
    lobby.seen(1, pose(40, 60), T0);
    const [a, b] = decodeBots(lobby.tick(T0).news!)!.tracks.map((t) => t.id), at = (lobby as unknown as { members: ({ id: number; body: { x: number; z: number } } | null)[] }).members;
    const mA = at.find((m) => m?.id === a)!, mB = at.find((m) => m?.id === b)!;
    const near = (body: { x: number; z: number }, x: number): void => { body.x = x; body.z = 60; };
    let swings = 0;
    near(mA.body, 43);
    game = { players: [1, a!], it: a!, x: 40, z: 60 };
    for (let s = 1; s < 20; s++) { lobby.seen(1, pose(40, 60), T0 + s * 1000); swings += decodeBots(lobby.tick(T0 + s * 1000).news!)!.swings.filter((w) => w.from === a && w.to === 1).length; }
    expect(swings).toBeGreaterThan(0);
    expect(caught).toEqual([]);
    near(mA.body, 43); near(mB.body, 46);
    game = { players: [a!, b!], it: a!, x: 40, z: 60 };
    for (let s = 20; s < 60; s++) { lobby.seen(1, pose(40, 60), T0 + s * 1000); lobby.tick(T0 + s * 1000); }
    expect(caught).toContain(b);
  });
  it("goes down where it is when hit, and gets up again", () => {
    let id = 0, down = 0, up = false;
    play(12, (news, now, lobby) => {
      if (!id) {
        id = news.tracks[0]!.id;
        const at = news.tracks[0]!.poses[4]!, hit = decodeBots(lobby.hit(id, 0, 0, false, now + 400)!)!;
        expect(hit.t).toBe(now + 400);
        expect(hit.tracks[0]!.poses).toHaveLength(6);
        expect(hit.tracks[0]!.poses[0]).toMatchObject({ x: at.x, z: at.z, down: true });
        expect(lobby.hit(id, 0, 0, false, now + 500)).toBeNull(); // already down
        return;
      }
      for (const p of news.tracks.find((t) => t.id === id)?.poses ?? []) if (p.down) down++; else up = true;
    });
    expect(down).toBeGreaterThan(0);
    expect(up).toBe(true);
  });
});
