// Pure: the fake players of one room, as the relay runs them. Who is online comes from the clock alone, so the title screen's count is right
// before anyone is in; where they are is worked out only while somebody real is there to see it.
import { CONFIG } from "../core/config";
import { encodeBots, type BotSwing, type BotTrack } from "../net/botWire";
import type { NetPose } from "../net/protocol";
import type { TagGame } from "../net/tag";
import { mulberry32 } from "../props/ambientMath";
import { randomLook, type Look } from "../player/character";
import { sidewalkPlan, type BotSense, type Plan } from "./botBrain";
import { BotBody, type BotPose } from "./botBody";
import { botId, botName } from "./botNames";
import { nodesWithin } from "../props/sidewalkGraph";
import type { FlatMap } from "./flatMap";

const B = CONFIG.bot, S = B.schedule, REACH = CONFIG.avatar.punch.reach, TICK = B.sampleMs, STEPS = Math.round((TICK / 1000) * B.hz), DT = TICK / 1000 / STEPS;
type Range = readonly [number, number];
const pick = ([a, b]: Range, rnd: () => number): number => a + rnd() * (b - a);
const clockFmt = new Intl.DateTimeFormat("en-US", {
  timeZone: S.timeZone,
  year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

/** Date seed (YYYYMMDD) and fractional hour (0..24) in the configured timezone. */
function localClock(now: number): { daySeed: number; hour: number } {
  const parts = clockFmt.formatToParts(now);
  const part = (k: string): number => Number(parts.find((p) => p.type === k)?.value ?? 0);
  return { daySeed: part("year") * 10000 + part("month") * 100 + part("day"), hour: part("hour") + part("minute") / 60 };
}

/** Smooth 0..1 baseline share of the daily peak for a fractional hour (same for weekdays and weekends). */
function curveAt(hour: number): number {
  const pts = S.curve;
  for (let i = 1; i < pts.length; i++) {
    const [h0, w0] = pts[i - 1]!, [h1, w1] = pts[i]!;
    if (hour <= h1) return w0 + (w1 - w0) * ((hour - h0) / (h1 - h0));
  }
  return 0;
}

/** Smooth cosine-interpolated noise in -1..1 across periodMs windows. */
function smoothWave(now: number, periodMs: number): number {
  const idx = Math.floor(now / periodMs), frac = (now - idx * periodMs) / periodMs, k = frac * frac * (3 - 2 * frac);
  const at = (i: number): number => mulberry32(Math.imul(i, 2654435761) + 17)() * 2 - 1;
  return at(idx) + (at(idx + 1) - at(idx)) * k;
}

/** How many fake players the lobby aims to have online at time now (ms). */
export function targetCount(now: number): number {
  const { daySeed, hour } = localClock(now), w = curveAt(hour);
  const peak = pick(S.dailyPeak, mulberry32(Math.imul(daySeed, 7919) + 101));
  const sRnd = mulberry32(Math.imul(Math.floor(now / (S.spikeSec * 1000)), 48271) + 911);
  if (w < S.nightBelow) {
    const bump = sRnd() < S.nightOdds ? (sRnd() < S.nightTwoOdds ? 2 : 1) : 0;
    return Math.min(B.count, Math.max(Math.round(w * peak), bump));
  }
  const wave = smoothWave(now, S.waveSec * 1000) * S.waveAmp * w;
  const spike = sRnd() < S.spikeOdds ? pick(S.spikeBoost, sRnd) : 0;
  return Math.max(0, Math.min(B.count, Math.round(w * peak + wave + spike)));
}

/** Daily shuffled rank of `slot` in 0..count-1, so low overnight counts vary who turns up. */
function slotRank(slot: number, daySeed: number): number {
  const order = Array.from({ length: B.count }, (_, i) => i), rnd = mulberry32(Math.imul(daySeed, 2246822519) + 37);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  return order.indexOf(slot);
}

/** Who holds place `slot` at time now (ms): the seed they are made from and when they go. Null while nobody does. */
export function session(slot: number, now: number): { seed: number; until: number } | null {
  const block = B.blockSec * 1000, shifted = now + (slot * block) / B.count, n = Math.floor(shifted / block), start = n * block - (slot * block) / B.count;
  const rnd = mulberry32(n * 64 + slot), cut = start + pick(B.cutSec, rnd) * 1000, gaps = [pick(B.awaySec, rnd) * 1000, pick(B.awaySec, rnd) * 1000] as const;
  const second = now >= cut, since = (second ? cut : start) + gaps[+second]!;
  if (now < since) return null;
  if (slotRank(slot, localClock(since).daySeed) >= targetCount(since)) return null;
  return { seed: (n * 64 + slot) * 2 + +second, until: second ? start + block : cut };
}

/** How many are online with nobody real around. */
export const idleCount = (now: number): number => Array.from({ length: B.count }, (_, slot) => session(slot, now)).filter(Boolean).length;

interface Member { id: number; name: string; look: Look; mobile: boolean; seeks: boolean; until: number; body: BotBody | null; plan: { t: number; pose: BotPose }[]; prey: number }
interface Seen { x: number; z: number; yaw: number; speed: number; down: boolean; onFoot: boolean; at: number; airSince: number | null }
export interface BotJoin { t: "join"; id: number; name: string; look: Look; bot: true; mobile?: true }

/** What the room knows and the fake players mind. */
export interface RoomSense {
  tag(): TagGame | null;
  /** Whether somebody sits on the back of `id`. */
  carries(id: number): boolean;
  /** Fake player `from` punched fake player `to`. */
  punched(from: number, to: number): void;
}
const NOTHING: RoomSense = { tag: () => null, carries: () => false, punched: () => {} };

export class BotLobby {
  private members: (Member | null)[] = Array.from({ length: B.count }, () => null);
  private was: number[] = Array.from({ length: B.count }, () => 0); // the id each place had last
  private players = new Map<number, Seen>();
  private plan: Plan;
  private t: number; // worked out up to here
  private spawns: number[]; // corners to turn up at

  constructor(private map: FlatMap, now: number, private rnd: () => number = Math.random, private room: RoomSense = NOTHING) {
    this.t = now;
    this.plan = sidewalkPlan(map.walks, rnd);
    this.spawns = nodesWithin(map.walks, 0, 0, B.campusM).filter((n) => !map.blocked(map.walks.xs[n]!, map.walks.zs[n]!));
    this.comeAndGo(now);
  }

  private get here(): Member[] { return this.members.filter((m) => m !== null); }
  get count(): number { return this.here.length; }
  get joins(): BotJoin[] { return this.here.map((m) => this.hello(m)); }
  has(id: number): boolean { return this.here.some((m) => m.id === id); }

  private hello(m: Member): BotJoin { return { t: "join", id: m.id, name: m.name, look: m.look, bot: true, ...(m.mobile ? { mobile: true as const } : {}) }; }

  /** What `id` rides, 0 for nothing. It has to be riding both as others see it now and at the end of what they were already told. */
  rideOf(id: number, now: number): 0 | 1 | 2 {
    const m = this.here.find((b) => b.id === id), shown = (m?.plan.find((p) => p.t >= now) ?? m?.plan[m.plan.length - 1])?.pose;
    return m?.body && shown?.ride ? m.body.pose.ride : 0;
  }
  /** Whether `id` is free for a game of tag. */
  mayPlay(id: number): boolean { return !!this.here.find((m) => m.id === id)?.body && !this.room.carries(id); }

  /** A real player's latest pose. seated: they sit on the back of somebody's ride. */
  seen(id: number, p: NetPose, now: number, seated = false): void {
    const airSince = p.grounded ? null : this.players.get(id)?.airSince ?? now;
    this.players.set(id, { x: p.x, z: p.z, yaw: p.yaw, speed: p.speed, down: p.down, onFoot: !p.ride && !p.web && !seated && !this.map.blocked(p.x, p.z), at: now, airSince });
  }
  gone(id: number): void { this.players.delete(id); }

  /** Once a second: who came and went, and what everybody does next. dropped: carried somebody who is off now, since it got off itself. */
  tick(now: number): { joins: BotJoin[]; leaves: number[]; dropped: number[]; news: ArrayBuffer | null } {
    const { joins, leaves } = this.comeAndGo(now);
    if (now - this.t > B.aheadMs) this.t = now; // the timer was held up: do not work through what nobody saw
    const dropped = this.here.filter((m) => this.room.carries(m.id) && !this.rideOf(m.id, now)).map((m) => m.id);
    for (const m of this.here) if (this.place(m) && this.room.carries(m.id)) dropped.push(m.id);
    const from = this.t, tracks = new Map<Member, BotTrack>(), swings: BotSwing[] = [];
    for (const m of this.here) { if (m.body) tracks.set(m, { id: m.id, poses: [] }); m.plan = m.plan.filter((p) => p.t >= now); }
    if (!tracks.size) return { joins, leaves, dropped, news: null };
    for (; this.t < now + B.aheadMs; this.t += TICK) for (const [m, track] of tracks) {
      track.poses.push(m.body!.pose);
      m.plan.push({ t: this.t, pose: m.body!.pose });
      this.run(m, this.t, this.t - from, swings);
    }
    return { joins, leaves, dropped, news: encodeBots({ t: from, tracks: [...tracks.values()], swings }) };
  }

  /** A real player floored bot `id` (bite: only made it jump). The rest of its second, played again from now on. Null when there was nothing to hit. */
  hit(id: number, yaw: number, move: number, bite: boolean, now: number): ArrayBuffer | null {
    const m = this.here.find((b) => b.id === id), k = m ? m.plan.findIndex((p) => p.t >= now) : -1;
    if (!m?.body || k < 0 || m.plan[k]!.pose.down) return null;
    const { t, pose } = m.plan[k]!, track: BotTrack = { id, poses: [] }, swings: BotSwing[] = [];
    m.body.rewind(pose);
    if (bite) m.body.startle(); else m.body.hit(yaw, move, false);
    m.plan.length = k;
    for (let at = t; at < this.t; at += TICK) {
      track.poses.push(m.body.pose);
      m.plan.push({ t: at, pose: m.body.pose });
      this.run(m, at, at - t, swings);
    }
    return encodeBots({ t, tracks: [track], swings });
  }

  private run(m: Member, t: number, at: number, swings: BotSwing[]): void {
    const carrying = this.room.carries(m.id);
    for (let i = 0; i < STEPS; i++) {
      const body = m.body!, room = this.room.tag(), game = room?.players.includes(m.id) ? room : null, foe = game ? this.foe(m, game) : 0;
      if (this.players.has(foe)) m.prey = foe;
      const prey = this.prey(m, t, !!game), rival = this.here.find((o) => o.id === foe), other = rival ?? this.mate(m), mate = other?.body;
      if (!prey) return;
      const taken = !!room && !game && room.players.includes(m.prey); // they are in the middle of a game
      const swing = body.step(DT, { player: prey, carrying, busy: taken || (!body.brain.visiting && this.here.filter((o) => o.prey === m.prey && o.body?.brain.visiting).length >= B.maxVisitors),
        ...(mate ? { mate: { x: mate.x, z: mate.z, down: mate.down } } : {}), ...(game ? { tag: { it: game.it === m.id, x: game.x, z: game.z, foeIsMate: !!rival } } : {}) });
      if (!swing) continue;
      if (!swing.atMate) swings.push({ from: m.id, to: m.prey, at, yaw: swing.yaw, move: swing.move });
      else if (other && mate && !mate.down && Math.hypot(mate.x - body.x, mate.z - body.z) < REACH) { mate.hit(swing.yaw, swing.move, true); this.room.punched(m.id, other.id); }
    }
  }

  /** Who matters to `m` in a game of tag: whoever is "it", or the nearest of the others if it is "it" itself. */
  private foe(m: Member, game: TagGame): number {
    if (game.it !== m.id) return game.it;
    const far = (id: number): number => { const p = this.players.get(id) ?? this.here.find((o) => o.id === id)?.body; return p ? Math.hypot(p.x - m.body!.x, p.z - m.body!.z) : Infinity; };
    return game.players.filter((id) => id !== m.id).reduce((a, b) => (far(b) < far(a) ? b : a), 0);
  }

  /** The real player it minds: the one it is after, or the nearest. Between their updates they are taken to carry on the way they were going. */
  private prey(m: Member, t: number, playing: boolean): BotSense["player"] | null {
    if (!(playing || m.body!.brain.visiting) || !this.players.has(m.prey)) {
      let near = Infinity;
      for (const [id, p] of this.players) { const d = Math.hypot(p.x - m.body!.x, p.z - m.body!.z); if (d < near) { near = d; m.prey = id; } }
    }
    const p = this.players.get(m.prey);
    if (!p) return null;
    const ahead = (p.speed * Math.min(B.aheadMs, Math.max(0, t - p.at))) / 1000;
    return { x: p.x + Math.sin(p.yaw) * ahead, z: p.z + Math.cos(p.yaw) * ahead, down: p.down, reachable: p.onFoot && (p.airSince === null || t - p.airSince < B.airMs) };
  }

  private mate(m: Member): Member | null {
    let best: Member | null = null, near: number = B.mateM;
    for (const o of this.here) {
      const d = o === m || !o.body ? Infinity : Math.hypot(o.body.x - m.body!.x, o.body.z - m.body!.z);
      if (d < near) { near = d; best = o; }
    }
    return best;
  }

  /** Puts a newcomer on a sidewalk anywhere on campus, well away from the other bots, and one that got itself wedged on one close by. True when it moved one. */
  private place(m: Member): boolean {
    if (!this.players.size || (m.body && m.body.trapped < B.trappedSec)) return false;
    const { xs, zs } = this.map.walks, near = m.body, others = this.here.flatMap((o) => (o !== m && o.body ? [o.body] : []));
    const from = near ? nodesWithin(this.map.walks, near.x, near.z, B.wedgedM).filter((n) => !this.map.blocked(xs[n]!, zs[n]!)) : this.spawns;
    const spots = from.length ? Array.from({ length: near ? 1 : B.spawnTries }, () => from[Math.floor(this.rnd() * from.length)]!) : [];
    const apart = (n: number): number => Math.min(Infinity, ...others.map((o) => Math.hypot(o.x - xs[n]!, o.z - zs[n]!)));
    if (!spots.length) return false;
    const node = spots.reduce((a, b) => (apart(b) > apart(a) ? b : a));
    m.body = new BotBody(this.map, xs[node]!, zs[node]!, this.rnd() * Math.PI * 2, this.rnd, B.personas[Math.floor(this.rnd() * B.personas.length)]!, this.plan, m.seeks);
    return true;
  }

  private comeAndGo(now: number): { joins: BotJoin[]; leaves: number[] } {
    const joins: BotJoin[] = [], leaves: number[] = [];
    this.members.forEach((m, slot) => {
      if (m) {
        const busy = m.body && (m.body.down || m.body.brain.visiting || this.room.carries(m.id) || this.room.tag()?.players.includes(m.id)); // nobody quits in the middle of a fight, a game or a lift, unless it drags on
        if (now < m.until || (busy && now < m.until + B.lingerSec * 1000)) return;
        this.members[slot] = null;
        leaves.push(m.id);
        return;
      }
      const next = session(slot, now);
      if (!next) return;
      const rnd = mulberry32(next.seed), here = this.here; // half the places are guests and half on phones, in every mix of the two
      const id = botId(new Set(here.map((o) => o.id)), here.map((o) => o.id), this.was[slot]!);
      const fresh: Member = { id, name: botName(rnd, new Set(here.map((o) => o.name)), slot % 2 === 0), look: randomLook(rnd), mobile: slot % 4 === 1 || slot % 4 === 2, seeks: rnd() < B.seekOdds, until: next.until, body: null, plan: [], prey: 0 };
      this.was[slot] = id;
      this.members[slot] = fresh;
      joins.push(this.hello(fresh));
    });
    return { joins, leaves };
  }
}
