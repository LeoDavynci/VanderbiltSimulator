// Pure: the fake players of one room, as the relay runs them. Who is online comes from the clock alone, so the title screen's count is right
// before anyone is in; where they are is worked out only while somebody real is there to see it.
import { CONFIG } from "../core/config";
import { encodeBots, type BotSwing, type BotTrack } from "../net/botWire";
import type { NetPose } from "../net/protocol";
import { mulberry32 } from "../props/ambientMath";
import { randomLook, type Look } from "../player/character";
import { sidewalkPlan, type BotSense, type Plan } from "./botBrain";
import { BotBody, type BotPose } from "./botBody";
import { botId, botName } from "./botNames";
import { pickChancellorSpawnNode } from "./chancellorMath";
import type { FlatMap } from "./flatMap";

const B = CONFIG.bot, REACH = CONFIG.avatar.punch.reach, TICK = B.sampleMs, STEPS = Math.round((TICK / 1000) * B.hz), DT = TICK / 1000 / STEPS;
type Range = readonly [number, number];
const pick = ([a, b]: Range, rnd: () => number): number => a + rnd() * (b - a);

/** Who holds place `slot` at time now (ms): the seed they are made from and when they go. Null while nobody does. */
export function session(slot: number, now: number): { seed: number; until: number } | null {
  const block = B.blockSec * 1000, shifted = now + (slot * block) / B.count, n = Math.floor(shifted / block), start = n * block - (slot * block) / B.count;
  const rnd = mulberry32(n * 64 + slot), cut = start + pick(B.cutSec, rnd) * 1000, gaps = [pick(B.awaySec, rnd) * 1000, pick(B.awaySec, rnd) * 1000] as const;
  const second = now >= cut, since = (second ? cut : start) + gaps[+second]!;
  return now < since ? null : { seed: (n * 64 + slot) * 2 + +second, until: second ? start + block : cut };
}

/** How many are online with nobody real around. */
export const idleCount = (now: number): number => Array.from({ length: B.count }, (_, slot) => session(slot, now)).filter(Boolean).length;

interface Member { id: number; name: string; look: Look; until: number; body: BotBody | null; plan: { t: number; pose: BotPose }[]; prey: number }
interface Seen { x: number; z: number; yaw: number; speed: number; down: boolean; onFoot: boolean; at: number; airSince: number | null }
export interface BotJoin { t: "join"; id: number; name: string; look: Look; bot: true }

export class BotLobby {
  private members: (Member | null)[] = Array.from({ length: B.count }, () => null);
  private was: number[] = Array.from({ length: B.count }, () => 0); // the id each place had last
  private open: number = B.count; // places in use: it follows the number of real players, one at a time
  private shiftAt = 0;
  private players = new Map<number, Seen>();
  private plan: Plan;
  private t: number; // worked out up to here

  constructor(private map: FlatMap, now: number, private rnd: () => number = Math.random) {
    this.t = now;
    this.plan = sidewalkPlan(map.walks, rnd);
    this.comeAndGo(now, 0);
  }

  private get here(): Member[] { return this.members.filter((m) => m !== null); }
  get count(): number { return this.here.length; }
  get joins(): BotJoin[] { return this.here.map((m) => this.hello(m)); }
  has(id: number): boolean { return this.here.some((m) => m.id === id); }

  private hello(m: Member): BotJoin { return { t: "join", id: m.id, name: m.name, look: m.look, bot: true }; }

  /** A real player's latest pose. */
  seen(id: number, p: NetPose, now: number): void {
    const airSince = p.grounded ? null : this.players.get(id)?.airSince ?? now;
    this.players.set(id, { x: p.x, z: p.z, yaw: p.yaw, speed: p.speed, down: p.down, onFoot: !p.ride && !p.web && !this.map.blocked(p.x, p.z), at: now, airSince });
  }
  gone(id: number): void { this.players.delete(id); }

  /** Once a second: who came and went, and what everybody does next. real: how many real players are in. */
  tick(now: number, real: number): { joins: BotJoin[]; leaves: number[]; news: ArrayBuffer | null } {
    const { joins, leaves } = this.comeAndGo(now, real);
    if (now - this.t > B.aheadMs) this.t = now; // the timer was held up: do not work through what nobody saw
    for (const m of this.here) this.place(m);
    const from = this.t, tracks = new Map<Member, BotTrack>(), swings: BotSwing[] = [];
    for (const m of this.here) { if (m.body) tracks.set(m, { id: m.id, poses: [] }); m.plan = m.plan.filter((p) => p.t >= now); }
    if (!tracks.size) return { joins, leaves, news: null };
    for (; this.t < now + B.aheadMs; this.t += TICK) for (const [m, track] of tracks) {
      track.poses.push(m.body!.pose);
      m.plan.push({ t: this.t, pose: m.body!.pose });
      this.run(m, this.t, this.t - from, swings);
    }
    return { joins, leaves, news: encodeBots({ t: from, tracks: [...tracks.values()], swings }) };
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
    for (let i = 0; i < STEPS; i++) {
      const body = m.body!, prey = this.prey(m, t), mate = this.mate(m);
      if (!prey) return;
      const swing = body.step(DT, { player: prey, busy: !body.brain.visiting && this.here.filter((o) => o.prey === m.prey && o.body?.brain.visiting).length >= B.maxVisitors,
        ...(mate ? { mate: { x: mate.x, z: mate.z, down: mate.down } } : {}) });
      if (!swing) continue;
      if (!swing.atMate) swings.push({ from: m.id, to: m.prey, at, yaw: swing.yaw, move: swing.move });
      else if (mate && !mate.down && Math.hypot(mate.x - body.x, mate.z - body.z) < REACH) mate.hit(swing.yaw, swing.move, true);
    }
  }

  /** The real player it minds: the one it is after, or the nearest. Between their updates they are taken to carry on the way they were going. */
  private prey(m: Member, t: number): BotSense["player"] | null {
    if (!m.body!.brain.visiting || !this.players.has(m.prey)) {
      let near = Infinity;
      for (const [id, p] of this.players) { const d = Math.hypot(p.x - m.body!.x, p.z - m.body!.z); if (d < near) { near = d; m.prey = id; } }
    }
    const p = this.players.get(m.prey);
    if (!p) return null;
    const ahead = (p.speed * Math.min(B.aheadMs, Math.max(0, t - p.at))) / 1000;
    return { x: p.x + Math.sin(p.yaw) * ahead, z: p.z + Math.cos(p.yaw) * ahead, down: p.down, reachable: p.onFoot && (p.airSince === null || t - p.airSince < B.airMs) };
  }

  private mate(m: Member): BotBody | null {
    let best: BotBody | null = null, near: number = B.mateM;
    for (const o of this.here) {
      const d = o === m || !o.body ? Infinity : Math.hypot(o.body.x - m.body!.x, o.body.z - m.body!.z);
      if (d < near) { near = d; best = o.body; }
    }
    return best;
  }

  /** Puts a newcomer, or one that got itself wedged, on a sidewalk somewhere round a real player. */
  private place(m: Member): void {
    if (m.body && m.body.trapped < B.trappedSec) return;
    const all = [...this.players.values()], p = all[Math.floor(this.rnd() * all.length)];
    const node = p ? pickChancellorSpawnNode(this.map.walks, p.x, p.z, ...B.spawnRingM, this.rnd) ?? pickChancellorSpawnNode(this.map.walks, 0, 0, ...B.spawnRingM, this.rnd) : null;
    if (node === null) return;
    m.body = new BotBody(this.map, this.map.walks.xs[node]!, this.map.walks.zs[node]!, this.rnd() * Math.PI * 2, this.rnd, B.personas[Math.floor(this.rnd() * B.personas.length)]!, this.plan);
  }

  private comeAndGo(now: number, real: number): { joins: BotJoin[]; leaves: number[] } {
    const joins: BotJoin[] = [], leaves: number[] = [], want = Math.max(0, B.count - real);
    if (this.open === want || !this.shiftAt) this.shiftAt = now + pick(B.awaySec, this.rnd) * 1000;
    else if (now >= this.shiftAt) { this.open += Math.sign(want - this.open); this.shiftAt = 0; }
    this.members.forEach((m, slot) => {
      if (m) {
        if (slot >= this.open) m.until = Math.min(m.until, now);
        const busy = m.body && (m.body.down || m.body.brain.visiting); // nobody quits in the middle of a fight, unless it drags on
        if (now < m.until || (busy && now < m.until + B.lingerSec * 1000)) return;
        this.members[slot] = null;
        leaves.push(m.id);
        return;
      }
      const next = slot < this.open ? session(slot, now) : null;
      if (!next) return;
      const rnd = mulberry32(next.seed), here = this.here;
      const id = botId(new Set(here.map((o) => o.id)), here.map((o) => o.id), this.was[slot]!);
      const fresh: Member = { id, name: botName(rnd, new Set(here.map((o) => o.name))), look: randomLook(rnd), until: next.until, body: null, plan: [], prey: 0 };
      this.was[slot] = id;
      this.members[slot] = fresh;
      joins.push(this.hello(fresh));
    });
    return { joins, leaves };
  }
}
