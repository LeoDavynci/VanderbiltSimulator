// Pure: what a fake player presses. It moves, rides, fights and fools around the way someone on a keyboard does, imperfectly. No engine imports.
import { CONFIG } from "../core/config";
import { TAG_IMMUNE_SEC } from "../net/tag";
import { EMOTES, type Emote } from "../player/emotes";
import { nearestNode, shortestPath, type Graph, type Pt } from "../props/sidewalkGraph";
import { pickChancellorSpawnNode } from "./chancellorMath";

const B = CONFIG.bot;
type Range = readonly [number, number];

/** What it can tell from where it stands. player: the real player nearest to it; reachable: they are on foot outdoors, so a punch could land.
 * wall: how far the one ahead is and which way it faces. mate: the nearest other bot. busy: enough bots are on that player already. */
export interface BotSense {
  x: number; z: number; speed: number; grounded: boolean;
  player: { x: number; z: number; down: boolean; reachable: boolean };
  wall?: { d: number; nx: number; nz: number };
  mate?: { x: number; z: number; down: boolean };
  busy?: boolean;
  /** Somebody sits on the back. */
  carrying?: boolean;
  /** It is in a game of tag, in the ring round (x, z). Whoever matters there is `mate` if foeIsMate and otherwise `player`: the one to catch if it is "it", else the one to run from. */
  tag?: { it: boolean; x: number; z: number; foeIsMate: boolean };
}
/** yaw: where the view points. forward and strafe: -1..1, as W/S and D/A. ride: 0 on foot, 1 scooter, 2 bike. atMate: the punch is meant for the other bot. */
export interface BotKeys { yaw: number; forward: number; strafe: number; sprint: boolean; jump: boolean; slide: boolean; punch: boolean; ride: 0 | 1 | 2; atMate: boolean; emote?: Emote }
export type BotMode = "travel" | "look" | "stand" | "approach" | "greet" | "fight" | "flee" | "tag";

type Tune = { [K in "walkOdds" | "standOdds" | "lookOdds" | "rideOdds" | "hopOdds" | "sideOdds" | "shuffleOdds" | "hostileOdds" | "emoteOdds"]: number } & { [K in "lookSec" | "standSec" | "jumpEvery" | "slideEvery" | "greetSec" | "pickFightSec"]: Range };
export type Persona = Partial<Tune>;
/** A walk along the sidewalks from (x, z) to somewhere around (cx, cz), or null when there is no way. yaw: the way it is heading, to carry on rather than turn round. bad: a corner that could not be reached, never to be used again. */
export type Plan = (x: number, z: number, cx: number, cz: number, yaw: number, bad?: Pt) => Pt[] | null;

export function sidewalkPlan(walks: Graph, rnd: () => number = Math.random): Plan {
  // Its own links, to cut: students walk through walls on this graph, so some corners cannot actually be reached.
  const graph: Graph = { ...walks, adj: walks.adj.map((a) => [...a]), cells: new Map(walks.cells) };
  return (x, z, cx, cz, yaw, bad) => {
    const cut = bad ? nearestNode(graph, bad[0], bad[1], 1) : -1;
    if (cut >= 0) {
      for (const { to } of graph.adj[cut]!) graph.adj[to] = graph.adj[to]!.filter((e) => e.to !== cut);
      graph.adj[cut] = [];
      for (const [k, ids] of graph.cells) graph.cells.set(k, ids.filter((n) => graph.adj[n]!.length)); // nor start or end where nothing leads
    }
    const from = nearestNode(graph, x, z, B.goalM[1]);
    if (from < 0) return null;
    const onward = (n: number): number => Math.cos(Math.atan2(graph.xs[n]! - x, graph.zs[n]! - z) - yaw);
    const goals = Array.from({ length: B.goalTries }, () => pickChancellorSpawnNode(graph, cx, cz, ...B.goalM, rnd)).filter((n): n is number => n !== null && n !== from).sort((a, b) => onward(b) - onward(a));
    for (const to of goals) {
      const path = shortestPath(graph, from, to, B.pathNodes);
      if (path) return path.map((n): Pt => [graph.xs[n]!, graph.zs[n]!]);
    }
    return null;
  };
}

/** The point `m` meters on along the path from (x, z): where someone who knows the way is looking, so turns begin before the corner. */
export function pathAhead(path: readonly Pt[], x: number, z: number, m: number): Pt {
  let from: Pt = [x, z], left = m;
  for (const p of path) {
    const d = Math.hypot(p[0] - from[0], p[1] - from[1]);
    if (d >= left) return [from[0] + ((p[0] - from[0]) * left) / d, from[1] + ((p[1] - from[1]) * left) / d];
    left -= d;
    from = p;
  }
  return from;
}

/** Turns yaw to run along a wall it is heading into, more the closer it is, toward the side it already leans to. */
export function veer(yaw: number, wall: { d: number; nx: number; nz: number } | undefined, range: number): number {
  if (!wall || wall.d > range || Math.sin(yaw) * wall.nx + Math.cos(yaw) * wall.nz >= 0) return yaw;
  const a = wrap(Math.atan2(wall.nz, -wall.nx) - yaw), b = wrap(Math.atan2(-wall.nz, wall.nx) - yaw);
  return yaw + (Math.abs(a) < Math.abs(b) ? a : b) * Math.min(1, 1.5 * (1 - Math.max(0, wall.d) / range)); // along it well before touching
}

const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));
const CHEERS: readonly Emote[] = ["wave", "cheer", "dance", "laugh", "sixSeven", "clap", "point", "scuba", "tongue"];

export class BotBrain {
  mode: BotMode = "look";
  goal = { x: 0, z: 0 };
  ride: 0 | 1 | 2 = 0;
  private turnV = 0;
  private aim: number;
  private left = 0.8; // seconds left in this mode, where the mode has a length
  private flick = 0;
  private walk = false;
  private hostile = false;
  private jumpWait = 3;
  private jumpHold = 0;
  private hops = 0;
  private seen = 0;
  private react = 0;
  private ignore = 0;
  private home: Pt | null = null; // where it turned up
  private met = false; // the first time it sees you it always comes over
  private visitLeft = 0; // seconds left in a friendly visit to the player (approach + greet)
  private stuck = 0;
  private best = Infinity; // closest it has been to the goal
  private slow = 0; // seconds since it last got a meter closer
  private side = 0; // A or D held, and for how long
  private sideT = 0;
  private swing = 0; // seconds until the next punch
  private slideWait = 2;
  private emote: Emote | undefined;
  private path: Pt[] = []; // the rest of the way to the goal, next point first
  private crumbs: Pt[] = []; // where it has just been, oldest first: the way back out
  private unstick = 0; // seconds left sidestepping round something
  private triedHop = false;
  private far = false; // on its way to where it wants to hang about
  private wasIt = false;
  private rest = 0; // in tag: above 0 the seconds until it slacks off, below 0 how long it has been
  private onMate = false; // the one it is visiting is another bot
  private t: Tune;

  constructor(public yaw: number, private rnd: () => number = Math.random, persona: Persona = {}, private plan: Plan = () => null, private seeks = true) { // seeks: goes looking for real players, rather than minding its own business
    this.t = { ...B, ...persona };
    this.aim = yaw; this.react = this.range(B.reactSec);
  }

  private range([a, b]: Range): number { return a + this.rnd() * (b - a); }

  /** Is it on the player's case right now: coming over, saying hello or swinging. */
  get visiting(): boolean { return !this.onMate && (this.mode === "approach" || this.mode === "greet" || this.mode === "fight"); }

  /** Somewhere new to be: around itself, or once it is far off, back around the player it seeks, or around where it started. */
  private travel(s: BotSense, mayRide = true, bad?: Pt): void {
    const home = (this.home ??= [s.x, s.z]), hub = this.seeks ? s.player : { x: home[0], z: home[1] };
    const off = Math.hypot(hub.x - s.x, hub.z - s.z), leg = Math.min(1, B.legM / off); // a long way goes in legs: one route across campus would hold up the relay
    this.far = off > (this.seeks ? B.seekM : B.leashM);
    const c = this.far ? { x: s.x + (hub.x - s.x) * leg, z: s.z + (hub.z - s.z) * leg } : s;
    const a = this.rnd() * Math.PI * 2, d = this.range(B.goalM);
    // Stuck: go back the way it came, then pick a route from there.
    const back = bad ? this.crumbs[0] : undefined, from: Pt = back ?? [s.x, s.z];
    this.path = this.plan(from[0], from[1], c.x, c.z, back ? this.yaw + Math.PI : this.yaw, bad) ?? [[c.x + Math.sin(a) * d, c.z + Math.cos(a) * d]];
    if (back) { this.path.unshift(back); this.crumbs = []; }
    const end = this.path[this.path.length - 1]!;
    this.goal = { x: end[0], z: end[1] };
    this.onMate = false;
    this.hostile = false;
    this.mode = "travel";
    this.walk = !this.far && this.rnd() < this.t.walkOdds;
    const far = Math.hypot(this.goal.x - s.x, this.goal.z - s.z);
    if (!s.carrying) this.ride = mayRide && far > B.rideMinM && this.rnd() < this.t.rideOdds ? (this.rnd() < 0.5 ? 1 : 2) : 0;
    this.stuck = this.slow = this.side = 0;
    this.triedHop = false;
    this.best = Infinity;
    this.emote = undefined;
  }

  private approach(hostile: boolean, mate = false): void {
    this.mode = "approach";
    this.onMate = mate;
    this.best = Infinity;
    this.slow = 0;
    this.hostile = hostile;
    this.ride = 0;
    this.left = B.chaseSec;
    if (!mate && !hostile) this.visitLeft = B.visitSec;
    this.emote = undefined;
  }

  private stand(sec: Range): void { this.mode = "stand"; this.left = this.range(sec); this.aim = this.yaw; this.emote = undefined; }

  private greet(): void {
    this.mode = "greet";
    this.left = this.range(this.t.greetSec);
    this.hops = 2 + Math.floor(this.rnd() * 4);
    this.jumpWait = 0.3;
    this.emote = this.rnd() < this.t.emoteOdds ? CHEERS[Math.floor(this.rnd() * CHEERS.length)] ?? EMOTES[0] : undefined;
  }

  /** Somebody hit it (mate: another bot did): most people hit back, the rest get out of there. */
  hurt(mate = false): void {
    this.met = true;
    this.emote = undefined;
    this.ride = 0;
    if (this.mode === "tag") return; // all in the game
    if (this.rnd() < B.revengeOdds) this.approach(true, mate);
    else { this.onMate = mate; this.mode = "flee"; this.left = this.range(B.fleeSec); }
  }

  step(dt: number, s: BotSense): BotKeys {
    this.ignore -= dt;
    this.swing -= dt;
    this.slideWait -= dt;
    const pdx = s.player.x - s.x, pdz = s.player.z - s.z, pd = Math.hypot(pdx, pdz), toPlayer = Math.atan2(pdx, pdz);
    if (s.tag && this.mode !== "tag") { this.mode = "tag"; this.ride = 0; this.onMate = this.wasIt = false; this.emote = undefined; this.path = []; this.rest = this.range(B.tagRestEvery); }
    else if (!s.tag && this.mode === "tag") this.travel(s);
    if (s.carrying && this.ride && this.mode !== "travel") this.travel(s); // hop on, off we go
    const idle = !s.carrying && (this.mode === "travel" || this.mode === "look"), seeking = this.seeks && idle;
    // Out on a ride, it may pull over for somebody close by, long enough for them to hop on.
    if (this.ride && idle && this.mode === "travel" && this.ignore <= 0 && pd < B.offerM && s.player.reachable) {
      this.ignore = this.range(B.ignoreSec);
      if (this.rnd() < B.offerOdds) this.stand(B.offerSec);
    }
    // Noticing the player takes a moment, and not every time is worth a visit. Visits are friendly unless the player hits first.
    if (pd < B.noticeM && !s.busy && this.ignore <= 0 && seeking) {
      if ((this.seen += dt) >= this.react) {
        this.seen = 0;
        this.react = this.range(B.reactSec);
        if (!this.met || this.rnd() < B.visitOdds) { this.approach(false); this.met = true; }
        else this.ignore = this.range(B.ignoreSec);
      }
    } else this.seen = 0;
    // Another player is just as much something to run over to.
    const mate = s.mate, md = mate ? Math.hypot(mate.x - s.x, mate.z - s.z) : Infinity;
    if (mate && md < B.mateM && this.ignore <= 0 && idle && this.mode !== "approach") {
      this.ignore = this.range(B.ignoreSec); // one decision per meeting
      if (this.rnd() < B.mateOdds) this.approach(this.rnd() < this.t.hostileOdds, true);
    }
    if (this.onMate && !mate) this.travel(s);
    const them = this.onMate && s.mate ? { ...s.mate, reachable: true } : s.player;
    const td = Math.hypot(them.x - s.x, them.z - s.z), toThem = Math.atan2(them.x - s.x, them.z - s.z);

    let forward = 0, strafe = 0, sprint = false, punch = false, slide = false;
    switch (this.mode) {
      case "travel":
      case "approach": {
        const chasing = this.mode === "approach";
        const visitingPlayer = chasing && !this.onMate && !this.hostile;
        if (visitingPlayer && (this.visitLeft -= dt) <= 0) { this.ignore = this.range(B.ignoreSec); this.travel(s); break; }
        const lead = Math.max(B.leadM, s.speed * B.leadSec);
        for (let [a, b] = this.path; a && b; [a, b] = this.path) { // done with a corner once at it, or past it having cut it
          const dx = a[0] - s.x, dz = a[1] - s.z, near = Math.hypot(dx, dz);
          if (near >= B.waypointM && (near > lead || dx * (b[0] - a[0]) + dz * (b[1] - a[1]) >= 0)) break;
          this.path.shift();
          this.best = Infinity;
        }
        const next = chasing ? undefined : this.path[0], to = chasing ? them : next ? { x: next[0], z: next[1] } : this.goal, d = Math.hypot(to.x - s.x, to.z - s.z);
        const eye = chasing ? null : pathAhead(this.path, s.x, s.z, lead);
        this.aim = eye ? Math.atan2(eye[0] - s.x, eye[1] - s.z) : toThem;
        // Bursts of A or D to get at somebody. On the way somewhere people run straight: weaving is what gives a bot away.
        if ((this.sideT -= dt) <= 0) { this.sideT = this.range(B.sideSec); this.side = chasing && this.rnd() < this.t.sideOdds ? (this.rnd() < 0.5 ? -1 : 1) : 0; }
        if (chasing && d < (this.hostile ? B.strikeM : B.greetM)) {
          if (this.hostile) { this.mode = "fight"; this.left = this.range(B.fightSec); this.swing = this.range(B.reactSec); }
          else this.greet();
        }
        else if (chasing && ((this.left -= dt) <= 0 || d > B.huntM * 1.5)) this.travel(s);
        else if (!chasing && this.path.length <= 1 && d < (this.ride ? B.dismountM : B.arriveM)) {
          if (s.carrying || (this.far && this.rnd() < B.pressOnOdds)) this.travel(s);
          else if (this.rnd() < this.t.standOdds) { if (this.rnd() < B.parkOdds) this.ride = 0; this.stand(this.t.standSec); }
          else if (this.rnd() < this.t.lookOdds) { this.mode = "look"; this.ride = 0; this.left = this.range(this.t.lookSec); this.flick = 0; }
          else this.travel(s);
        } else {
          forward = Math.abs(wrap(this.aim - this.yaw)) < (B.aimDeg * Math.PI) / 180 ? 1 : 0; // swing round first, then go
          strafe = this.ride ? 0 : this.side;
          sprint = chasing || !this.walk;
          if (sprint && !this.ride && s.speed > CONFIG.moves.slideMinSpeed && this.slideWait <= 0) { slide = true; this.slideWait = this.range(this.t.slideEvery); }
        }
        break;
      }
      case "stand": // hands off the keyboard: nobody gets a reaction, short of hitting it
        if ((this.left -= dt) <= 0) this.travel(s);
        break;
      case "look":
        if ((this.flick -= dt) <= 0) {
          // Mostly it looks at whoever is around, otherwise about.
          this.aim = Math.min(pd, md) < B.noticeM * 1.5 && this.rnd() < B.stareOdds ? (pd < md ? toPlayer : Math.atan2(mate!.x - s.x, mate!.z - s.z)) : this.yaw + (this.rnd() - 0.5) * 4;
          this.flick = this.range(B.flickSec);
          this.side = this.rnd() < this.t.shuffleOdds ? (this.rnd() < 0.5 ? -1 : 1) : 0; // a little shuffle on the spot
          this.sideT = this.range(B.sideSec);
        }
        if ((this.sideT -= dt) > 0) strafe = this.side;
        if ((this.left -= dt) <= 0) this.travel(s);
        break;
      case "greet":
        this.aim = toThem;
        if (!this.onMate && !this.hostile) this.visitLeft -= dt;
        if ((this.left -= dt) <= 0 || (!this.onMate && !this.hostile && this.visitLeft <= 0)) { this.ignore = this.range(B.ignoreSec); this.travel(s); }
        break;
      case "fight":
        this.aim = toThem;
        if ((this.sideT -= dt) <= 0) { this.sideT = this.range(B.sideSec) * 0.5; this.side = Math.floor(this.rnd() * 3) - 1; }
        strafe = this.side;
        forward = td > B.strikeM * 0.8 ? 1 : td < 0.9 ? -1 : 0;
        sprint = td > B.strikeM * 2;
        if (this.swing <= 0 && td < CONFIG.avatar.punch.reach && them.reachable) { punch = true; this.swing = this.range(B.swingSec); }
        if (them.down) { this.greet(); this.ignore = this.range(B.ignoreSec); } // knocked you over: stands there being pleased about it
        else if ((this.left -= dt) <= 0 || !them.reachable || td > B.noticeM) { this.ignore = this.range(B.ignoreSec); this.travel(s); }
        break;
      case "tag": {
        const { it, x, z, foeIsMate } = s.tag!, foe = foeIsMate && mate ? mate : s.player, dx = foe.x - s.x, dz = foe.z - s.z, d = Math.hypot(dx, dz) || 1;
        if (it && !this.wasIt) this.swing = Math.max(this.swing, TAG_IMMUNE_SEC); // no tag backs
        this.wasIt = it;
        // Nobody holds W without a break, which is what lets either side get away or get caught.
        if ((this.rest -= dt) < -B.tagRestSec) this.rest = this.range(B.tagRestEvery);
        const out = Math.hypot(x - s.x, z - s.z) || 1, edge = Math.max(0, out - (CONFIG.tag.radiusM - B.tagEdgeM)) / B.tagEdgeM; // 0 well inside the ring, 1 on the line
        if (it) {
          this.aim = Math.atan2(dx, dz);
          forward = foe.down ? 0 : d > 0.9 ? 1 : 0;
          if (this.swing <= 0 && d < CONFIG.avatar.punch.reach && !foe.down) { punch = true; this.swing = this.range(B.swingSec); }
        } else if (d < B.tagFearM || edge > 0) {
          const fear = Math.max(0, 1 - d / B.tagFearM);
          this.aim = Math.atan2((-dx / d) * fear + ((x - s.x) / out) * edge * 1.5, (-dz / d) * fear + ((z - s.z) / out) * edge * 1.5);
          forward = 1;
        } else this.aim = Math.atan2(dx, dz); // far enough: watches them come
        if (this.rest < 0) forward = 0;
        sprint = forward > 0;
        break;
      }
      case "flee":
        this.aim = toThem + Math.PI;
        forward = 1;
        sprint = true;
        if ((this.left -= dt) <= 0) { this.ignore = this.range(B.ignoreSec); this.travel(s); }
        break;
    }

    const last = this.crumbs[this.crumbs.length - 1];
    if (s.grounded && s.speed > 2 && (!last || Math.hypot(last[0] - s.x, last[1] - s.z) > B.crumbM)) {
      this.crumbs.push([s.x, s.z]);
      if (this.crumbs.length > 3) this.crumbs.shift();
    }

    // Jumps: now and then while running, in a row to say hello, mid fight, and to get over whatever it has run into.
    const pushing = forward > 0;
    // Counted on the ground only: a hop from standstill crawls through the air, and must not set off the next one.
    if (s.speed > B.hopSpeed) this.triedHop = false;
    if (!pushing || s.speed >= B.stuckSpeed) this.stuck = 0; // well under walking pace
    else if (s.grounded) this.stuck += dt;
    if (this.stuck > B.stuckSec && this.unstick <= 0) {
      if (!s.carrying) this.ride = 0; // jammed: get off and go round on foot
      this.unstick = B.unstickSec; this.side = this.rnd() < 0.5 ? -1 : 1; }
    if ((this.unstick -= dt) > 0 && pushing) { strafe = this.side; this.sideT = Math.max(this.sideT, this.unstick); }
    this.jumpHold -= dt;
    this.jumpWait -= dt;
    if (s.grounded && this.jumpHold <= -0.1) { // the key has to come up before it can be pressed again
      const hello = this.mode === "greet" && !this.emote && this.hops > 0 && this.jumpWait <= 0.3;
      const bored = ((sprint && s.speed > B.hopSpeed) || this.mode === "fight") && this.jumpWait <= 0;
      const blocked = this.stuck > B.stuckSec && !this.triedHop;
      if (hello || bored || blocked) {
        this.jumpHold = blocked ? B.jumpHoldSec[1] : this.range(B.jumpHoldSec);
        if (hello) this.hops--;
        if (blocked) this.triedHop = true; // one go at hopping it, then round it or another way
        this.jumpWait = this.mode === "greet" || this.rnd() < this.t.hopOdds ? 0.3 : this.range(this.t.jumpEvery);
      }
    }
    // Scraping along a wall still moves, so give up on progress, not on speed. Whatever stopped it, it does not ride straight back into it.
    if (pushing && (this.mode === "travel" || this.mode === "approach")) {
      // Progress is toward the next corner of the route, not the far end: a path may lead away first.
      const next = this.path[0], to = this.mode === "approach" ? them : next ? { x: next[0], z: next[1] } : this.goal, d = Math.hypot(to.x - s.x, to.z - s.z);
      if (d < this.best - 1 || d > this.best + 8) { this.best = d; this.slow = 0; }
      else if ((this.slow += dt) > B.giveUpSec) this.travel(s, false, this.mode === "travel" ? next : undefined);
    }

    // Steer round what is ahead before touching it.
    if (forward > 0) this.aim = veer(this.aim, s.wall, this.mode === "approach" ? Math.min(B.feelM, td) : B.feelM);
    // The view is a damped spring, not a rail: it eases into a turn and out of it, and only a fight is worth a flick.
    const max = this.mode === "travel" ? B.cruiseTurn : B.turnMax;
    this.turnV += (wrap(this.aim - this.yaw) * B.turnStiff - this.turnV * B.turnDamp) * dt;
    this.turnV = Math.max(-max, Math.min(max, this.turnV));
    this.yaw = wrap(this.yaw + this.turnV * dt);
    return { yaw: this.yaw, forward, strafe, sprint, jump: this.jumpHold > 0, slide, punch, ride: this.ride, atMate: s.tag ? s.tag.foeIsMate : this.onMate, ...(this.emote ? { emote: this.emote } : {}) };
  }
}
