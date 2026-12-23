// Games on the lawns in good weather: 3 on 3 grass volleyball the player can join, and people with a roundnet, a football and a frisbee around it.
// J starts them on the closest lawn or clears them away. They also turn up by themselves now and then. Local only: nothing here is networked.
import type { Scene, TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { venueAt } from "../modes/discGolf";
import { compass } from "../modes/run";
import { Avatar } from "../player/avatar";
import { advancePhase, avatarPose, gaitStyle, strideLen, type HandsKind, type PlayKind } from "../player/avatarAnim";
import { heightScale, randomLook, type Look } from "../player/character";
import type { Walker } from "../player/walker";
import { mulberry32 } from "../props/ambientMath";
import type { Circle } from "../props/colliders";
import { frameAt, goodWeather, nearestVenue, pickSides, randomVenue, SIDE_KINDS, toLocal, toWorld, type Frame, type Sky, type Venue } from "../props/lawnVenues";
import { makeSideGame, type Lawnie, type SideGame, type SideKind } from "../sim/lawnPlay";
import { sideSign, VolleySim, type Aim, type Side, type Touch } from "../sim/volleySim";
import { autoAim, ballGaze, camShare, netGaze, volleyView, type VolleyNow } from "../sim/volleyView";
import { isTouchDevice } from "../ui/touch";
import { LawnGameProps } from "../world/lawnGameProps";
import { levelAt, PeopleRenderer } from "./peopleRenderer";

const G = CONFIG.lawnGames, V = G.volley, EDGE = V.width / 2, HALF = V.length / 2;
const POSE: Record<Touch, PlayKind> = { bump: "bump", set: "volley", spike: "spike", serve: "spike" };
const SIDE_SIZE: Record<SideKind, number> = { spikeball: 4, football: G.football.people, frisbee: G.frisbee.people };
const PEOPLE = 6 + SIDE_KINDS.reduce((n, k) => n + SIDE_SIZE[k], 0);
const START = ["Six people have decided class is optional.", "Somebody brought a net and nobody has a job.", "Shoes are off. This is serious.", "They need one more. They always need one more."];
const CLEAR = ["Everyone remembered a deadline.", "The net owner has gone home.", "They have all gone to get smoothies."];

/** What the games need to know about the world. */
export interface LawnWorld { heightAt: (x: number, z: number) => number; sky: () => Sky; hour: () => number; playing: () => boolean; busyLawn: () => string | null } // busyLawn: taken by disc golf
interface SideRun { game: SideGame; venue: string; frame: Frame; first: number; spin: number; last: { x: number; z: number }; yaw: number }
interface Session { venue: Venue; frame: Frame; sim: VolleySim; sides: SideRun[]; left: number; grow: number; closing: boolean }

export class LawnGames implements System {
  private now: Session | null = null;
  private wait: number;
  private time = 0;
  private me = -1; // which of the six the player is, -1 when watching
  private charge = -1; // 0..1 while a serve is held
  private pose = { t: Infinity, kind: "bump" as PlayKind }; // the player's own arm swing
  private cheer: [number, number] = [0, 0];
  private prompt = "";
  private said: VolleyNow["said"] = null; // how the last point went, for the bar
  private serveT = 0; // seconds into the player's serve
  private near = false;
  private readonly phase = new Float32Array(PEOPLE);
  private readonly speed = new Float32Array(PEOPLE);
  private readonly styles = Array.from({ length: PEOPLE }, (_, i) => gaitStyle(i + G.looksSeed));
  private people: PeopleRenderer | null = null; // built with the first game
  private looks: Look[] = [];
  private rig!: Avatar;
  private nodes: TransformNode[] = [];
  private props!: LawnGameProps;
  private readonly bodies: Circle[] = Array.from({ length: PEOPLE }, () => ({ x: 0, z: 0, r: G.bodyR, y0: 0, h: 1.8 }));
  private readonly net: Circle[] = Array.from({ length: Math.ceil((V.width + 2 * G.props.postOut) / (G.netR * 2)) + 1 }, () => ({ x: 0, z: 0, r: G.netR, y0: 0, h: V.netH }));

  constructor(private scene: Scene, private events: EventBus, private input: Input, private walker: Walker, private world: LawnWorld, private rnd: () => number = Math.random) {
    this.wait = this.between(G.firstSec);
    events.on("modeStarted", ({ kind }) => {
      if (kind !== "volley") this.leave(kind !== "tag"); // tag has already set its own on foot rule
      if (kind === "disc") this.makeWay(CONFIG.discGolf.venues[venueAt(walker.pose)]!.lawn);
    });
  }

  /** Middle of the court, for a dot on the maps. */
  get position(): { x: number; z: number } | null { return this.now && !this.now.closing ? this.now.frame : null; }
  /** For the key hints: could start, going on, or the player is in it. Nothing in bad weather or indoors. */
  get state(): "off" | "on" | "playing" | undefined {
    if (this.me >= 0) return "playing";
    if (this.position) return "on";
    return goodWeather(this.world.sky()) ? "off" : undefined;
  }
  /** Draw calls and people drawn right now, for reports. */
  get stats(): { people: number; drawCalls: number; venue: string | null; sides: string[]; score: readonly number[]; phase: string } {
    const s = this.now;
    return { people: this.near ? this.count(s) : 0, drawCalls: this.near ? this.people?.drawCalls ?? 0 : 0, venue: s?.venue.name ?? null, sides: s?.sides.map((q) => q.game.kind) ?? [], score: s ? [...s.sim.score] : [], phase: s?.sim.phase ?? "" };
  }

  private count(s: Session | null): number { return s ? 6 + s.sides.reduce((n, q) => n + q.game.people.length, 0) : 0; }
  private between([a, b]: readonly [number, number]): number { return a + this.rnd() * (b - a); }
  private pick(list: readonly string[]): string { return list[Math.floor(this.rnd() * list.length)]!; }
  private toast(title: string, body: string): void { this.events.emit("toast", { title, body }); }

  private put(c: Circle | undefined, f: Frame, u: number, v: number, visit: (c: Circle) => void): void {
    if (!c) return;
    const at = toWorld(f, u, v);
    c.x = at.x; c.z = at.z; c.y0 = this.world.heightAt(at.x, at.z);
    visit(c);
  }

  /** The people are solid to walk into. Someone playing passes through them, as in the other sports. */
  peopleSource = (visit: (c: Circle) => void): void => {
    const s = this.now;
    if (!s || !this.near || s.closing) return;
    let n = 0;
    if (this.me < 0) for (const p of s.sim.players) this.put(this.bodies[n++], s.frame, p.u, p.v, visit);
    for (const q of s.sides) for (const p of q.game.people) this.put(this.bodies[n++], q.frame, p.x, p.z, visit);
  };

  /** The net is solid for everyone, so the player stays on their own side. */
  netSource = (visit: (c: Circle) => void): void => {
    const s = this.now;
    if (!s || !this.near || s.closing) return;
    this.net.forEach((c, i) => this.put(c, s.frame, i * G.netR * 2 - EDGE - G.props.postOut, 0, visit));
  };

  update(dt: number): void {
    this.time += dt;
    const playing = this.world.playing();
    if (playing && this.input.pressed(G.key)) this.toggle();
    if (!this.now) {
      if (playing && (this.wait -= dt) <= 0) this.startByItself();
      return;
    }
    const s = this.now;
    if (!s.closing && !goodWeather(this.world.sky())) this.clear("Rain delay", "The lawn cleared faster than a fire drill.");
    else if (!s.closing && playing && this.me < 0 && (s.left -= dt) <= 0) this.clear("Game over", this.pick(CLEAR));
    s.grow = Math.min(1, Math.max(0, s.grow + (s.closing ? -dt : dt) / G.popSec));
    if (s.closing && s.grow === 0) return this.drop();
    this.step(s, dt);
  }

  /** Disc golf throws across its whole lawn, so whatever is there packs up. */
  private makeWay(lawn: string): void {
    const s = this.now;
    if (!s || s.closing) return;
    if (s.venue.name === lawn) return this.clear("Lawn cleared", "The disc golfers have the lawn now.");
    s.sides = s.sides.filter((q) => q.venue !== lawn);
  }

  private toggle(): void {
    if (this.now && !this.now.closing) return this.clear("Lawn cleared", this.pick(CLEAR));
    if (!goodWeather(this.world.sky())) return this.toast("No games today", "Nobody plays on a wet lawn. Try again when it clears up.");
    const p = this.walker.pose;
    this.start(nearestVenue(p.x, p.z, this.world.busyLawn()));
  }

  private startByItself(): void {
    const [open, close] = G.hours, hour = this.world.hour(), p = this.walker.pose;
    const venue = hour >= open && hour < close && goodWeather(this.world.sky()) ? randomVenue(p.x, p.z, this.rnd, this.world.busyLawn()) : null;
    if (venue) this.start(venue); else this.wait = G.retrySec;
  }

  private start(venue: Venue): void {
    if (this.now) this.drop();
    this.build();
    const slots = new Map<SideKind, number>();
    let n = 6;
    for (const k of SIDE_KINDS) { slots.set(k, n); n += SIDE_SIZE[k]; }
    const sides = pickSides(venue, this.rnd, this.world.busyLawn()).map(({ kind, spot, venue: lawn }): SideRun => ({ venue: lawn, game: makeSideGame(kind, this.rnd), frame: frameAt(spot), first: slots.get(kind)!, spin: 0, last: { x: 0, z: 0 }, yaw: 0 }));
    this.now = { venue, frame: frameAt(venue.court), sim: new VolleySim(this.rnd), sides, left: this.between(G.playSec), grow: 0, closing: false };
    this.cheer = [0, 0];
    const p = this.walker.pose, d = Math.hypot(this.now.frame.x - p.x, this.now.frame.z - p.z);
    this.toast(`Volleyball on ${venue.name}`, `${this.pick(START)} ${d < V.length ? "Right here." : `${Math.round(d / 10) * 10} m ${compass(p, this.now.frame)}, marked on the map.`}`);
  }

  /** People, balls and the court are built the first time there is a game. */
  private build(): void {
    if (this.people) return;
    const rng = mulberry32(G.looksSeed), deck = new Map<string, number[]>();
    this.looks = Array.from({ length: PEOPLE }, (_, i) => {
      const look: Look = { ...randomLook(rng, deck), bag: 0, cup: 0, scarf: 0, headphones: 0, bottom: 1 }; // dressed to run around
      return i < 6 ? { ...look, top: 0, cloth: i < 3 ? 6 : 2 } : look; // gold against black
    });
    this.rig = new Avatar(this.scene, undefined, false);
    this.nodes = this.rig.root.getDescendants(false) as TransformNode[];
    this.people = new PeopleRenderer(this.scene, this.looks, () => false);
    this.props = new LawnGameProps(this.scene);
  }

  private clear(title: string, body: string): void {
    const s = this.now, p = this.walker.pose;
    if (!s) return;
    this.leave();
    s.closing = true;
    if (Math.hypot(s.frame.x - p.x, s.frame.z - p.z) < G.spawnM[1]) this.toast(title, body);
  }

  /** The games are gone, and the next ones are a while off. */
  private drop(): void {
    this.leave();
    this.now = null;
    this.near = false;
    this.hideAll();
    this.props.clearCourt();
    this.setPrompt("");
    this.wait = this.between(G.gapSec);
  }

  private hideAll(): void {
    for (let i = 0; i < PEOPLE; i++) this.people!.hide(i);
    this.people!.flush();
    this.props.hide();
    this.props.showCourt(false);
  }

  private setPrompt(text: string): void { if (text !== this.prompt) { this.prompt = text; this.events.emit("activityPrompt", { text }); } }

  private step(s: Session, dt: number): void {
    const w = this.walker, p = w.pose, eye = this.scene.activeCamera?.globalPosition ?? p;
    const near = Math.min(Math.hypot(s.frame.x - p.x, s.frame.z - p.z), Math.hypot(s.frame.x - eye.x, s.frame.z - eye.z), ...s.sides.map((q) => Math.hypot(q.frame.x - p.x, q.frame.z - p.z))) < G.drawM;
    if (!near) { // nobody is there to see it
      if (this.near) { this.near = false; this.hideAll(); this.setPrompt(""); }
      return;
    }
    if (!this.near) {
      this.near = true;
      if (!this.props.hasCourt) this.props.layCourt((u, v, h) => { const at = toWorld(s.frame, u, v); return [at.x, this.world.heightAt(at.x, at.z) + h, at.z]; });
      this.props.showCourt(true);
    }
    const at = toLocal(s.frame, p.x, p.z);
    if (this.me >= 0) this.play(s, at, dt); else this.offer(s, at);
    s.sim.step(dt);
    this.hear(s);
    for (const q of s.sides) q.game.step(dt);
    this.cheer = [Math.max(0, this.cheer[0] - dt), Math.max(0, this.cheer[1] - dt)];
    this.draw(s, eye, dt);
  }

  /** Free to walk on and play: on foot, outdoors, and not busy with something else. */
  private get free(): boolean {
    const w = this.walker;
    return w.enabled && !w.onFootOnly && !w.riding && !w.seated && !w.squirrel && !w.flying && !w.indoors && !w.down && !w.sitting && !w.talkingTo && !w.swimming;
  }

  private offer(s: Session, at: { u: number; v: number }): void {
    const p = this.walker.pose, tee = CONFIG.discGolf.venues[venueAt(p)]!, teeing = Math.hypot(p.x - tee.x, p.z - tee.z) <= CONFIG.discGolf.halo.radius; // E is for the disc in its ring
    const here = !s.closing && !teeing && this.free && Math.abs(at.u) < EDGE + G.promptM && Math.abs(at.v) < HALF + G.promptM;
    this.setPrompt(here ? "Play volleyball" : "");
    if (!here || !this.input.pressed(G.joinKey)) return;
    this.setPrompt("");
    this.events.emit("modeStarted", { kind: "volley" });
    this.me = s.sim.join(at.u, at.v);
    this.charge = -1; this.pose.t = Infinity; this.said = null; this.serveT = 0;
    this.input.clearTaps();
    this.walker.onFootOnly = this.walker.mouseSwingBlocked = true;
    this.walker.swingMode = false;
    this.toast("Volleyball", `${this.walker.reduceMotion ? "" : "The camera follows the ball. "}Run to the gold ring and ${isTouchDevice() ? "tap HIT" : "click"} when the ball comes down.`);
  }

  /** Off the court. The player whose place it was comes back on. mine: put back the walking rules this system set. */
  private leave(mine = true): void {
    const s = this.now, i = this.me;
    if (i < 0) return;
    this.me = -1;
    s?.sim.leave();
    if (s) Object.assign(s.sim.players[i]!, this.bench(s, i), { jump: 0, vj: 0 });
    if (mine) this.walker.onFootOnly = false;
    this.walker.mouseSwingBlocked = false;
    this.walker.sport = this.walker.gaze = null;
    this.events.emit("volleyView", { view: null });
  }

  /** Beside the court, where whoever the player replaced waits. */
  private bench(s: Session, i: number): { u: number; v: number } { return { u: EDGE + G.benchOut, v: sideSign(s.sim.players[i]!.side) * HALF * 0.5 }; }

  /** The player's turn at everything: where they are, hitting, serving, the camera, and what the bar says. */
  private play(s: Session, at: { u: number; v: number }, dt: number): void {
    const w = this.walker, I = this.input, sim = s.sim, p = w.pose, side = sim.players[this.me]!.side;
    if (I.pressed(G.leaveKey) || Math.abs(at.u) > EDGE + G.leaveM || Math.abs(at.v) > HALF + G.leaveM || w.indoors || w.riding || w.seated || w.flying || w.squirrel) {
      this.leave();
      return this.toast("You left the match", "Your sub was already stretching.");
    }
    sim.setHuman(at.u, at.v, p.y - this.world.heightAt(p.x, p.z));
    const { dir } = w.aim, f = s.frame, led = !w.reduceMotion && camShare(w.lookIdleSec) > 0; // led: the camera is steering, not the mouse
    const look: Aim = { du: f.cos * dir.x - f.sin * dir.z, dv: f.sin * dir.x + f.cos * dir.z, down: -Math.asin(Math.max(-1, Math.min(1, dir.y))) };
    const flat = I.pressed("Mouse0"), key = I.pressed("KeyF"), click = flat || key, held = I.held("Mouse0") || I.held("KeyF"), over = I.pressed(G.overKey);
    const swing = (kind: PlayKind): void => { this.pose = { t: 0, kind }; };
    const jumping = p.y - this.world.heightAt(p.x, p.z) > V.spikeJump, behind = Math.abs(at.v) > HALF - G.serveFrom && Math.sign(at.v || 1) === sideSign(side), zone = sim.humanServes && behind ? sim.serveZone(look) : null;
    this.serveT = sim.humanServes ? this.serveT + dt : 0;
    if (sim.humanServes) {
      if (!behind) this.charge = -1;
      else if (this.charge < 0) { if (click) this.charge = 0; }
      else if (held) this.charge = Math.min(1, this.charge + dt / V.serve.chargeSec);
      else { sim.serve(this.charge, look); this.charge = -1; swing("spike"); }
    } else {
      this.charge = -1;
      const n = sim.touchNo;
      if ((click || over) && sim.phase === "rally") {
        sim.hit(led ? autoAim(sim.ball, side, +I.held("KeyD") - +I.held("KeyA")) : look, over);
        swing(jumping ? "spike" : n === 1 ? "bump" : "volley");
      }
    }
    this.watch(s, at, side);
    this.pose.t += dt;
    const k = this.charge >= 0 ? 0.6 * this.charge : this.pose.t < G.poseSec ? Math.sin((Math.PI * this.pose.t) / G.poseSec) : 0;
    w.sport = { kind: this.charge >= 0 ? "spike" : this.pose.kind, k, yaw: p.yaw };
    if (sim.phase !== "dead") this.said = null;
    const land = sim.landing(), ours = !!land && Math.sign(land.v || 1) === sideSign(side);
    this.events.emit("volleyView", { view: volleyView({
      phase: sim.phase, touch: isTouchDevice(), mineToServe: sim.humanServes, ourServe: sim.serving === side, behind, charge: this.charge, zone,
      yours: sim.yours, ours, now: sim.inReach, touchNo: sim.touchNo, spike: sim.contact(this.me)?.touch === "spike", jumping, out: ours && !land.in && sim.touchNo === 1,
      you: sim.score[side], them: sim.score[side ? 0 : 1], said: this.said,
    }) });
  }

  /** The camera turns to the ball by itself, or to the net for a serve, and lets go for a moment whenever the player moves the view. */
  private watch(s: Session, at: { u: number; v: number }, side: Side): void {
    const w = this.walker, C = V.cam, share = w.reduceMotion || this.serveT > C.serveSec ? 0 : camShare(w.lookIdleSec);
    if (!share) { w.gaze = null; return; }
    const to = s.sim.humanServes ? netGaze(side) : ballGaze(s.sim.ball, { ...at, eye: s.sim.players[this.me]!.jump + CONFIG.student.eyeHeight }, side);
    w.gaze = { yaw: s.frame.yaw + to.yaw, pitch: to.pitch, rate: C.rate * share };
  }

  /** What just happened in the match: thumps, calls, points and the final score. */
  private hear(s: Session): void {
    const side = this.me < 0 ? null : s.sim.players[this.me]!.side;
    for (const e of s.sim.drain()) {
      if (e.kind === "touch") {
        const at = toWorld(s.frame, s.sim.ball.u, s.sim.ball.v);
        this.events.emit("ballHit", { ...at, hard: e.touch === "spike" ? 1 : e.touch === "serve" ? 0.7 : 0.3 });
      } else if (e.kind === "point") {
        this.cheer[e.side] = G.cheerSec;
        if (side === null) continue;
        const won = e.side === side;
        this.said = { title: won ? "Your point!" : "Their point", tone: won ? "good" : "bad", hint: e.why === "out" ? "Out" : e.why === "net" ? (won ? "They never got it over" : "It never got over the net") : won ? "Nobody even moved" : "It found the grass" };
      } else if (e.kind === "win" && side !== null) {
        const won = e.side === side, [a, b] = side ? [e.score[1], e.score[0]] : e.score;
        this.said = { title: won ? "You win!" : "You lose", tone: won ? "good" : "bad", hint: "Next match in a moment" };
        this.toast(won ? `You win ${a} to ${b}` : `You lose ${a} to ${b}`, won ? "Scouts from the intramural league saw everything." : "Blame the wind. There was no wind, but blame it.");
      }
    }
  }

  private draw(s: Session, eye: { x: number; z: number }, dt: number): void {
    const P = this.props, sim = s.sim, b = sim.ball, H = this.world.heightAt, pop = s.grow;
    sim.players.forEach((p, i) => {
      const c = sim.contact(i), mine = i === this.me, side: Side = p.side;
      const before = c && c.left < G.poseSec ? 1 - Math.max(0, c.left) / G.poseSec : 0, after = Math.max(0, 1 - p.touchT / G.poseSec);
      const spot = mine ? this.bench(s, i) : p, yaw = mine ? Math.atan2(b.u - spot.u, b.v - spot.v) : p.yaw;
      this.person(i, s.frame, spot.u, spot.v, yaw, mine ? 0 : p.speed, mine ? 0 : p.jump, mine ? null : before > after ? { kind: POSE[c!.touch], k: before } : { kind: POSE[p.touch], k: after },
        this.cheer[side] > 0 && sim.phase === "dead" ? "wave" : null, pop, eye, dt);
    });
    const used = new Set<number>(sim.players.keys());
    P.hide();
    for (const q of s.sides) {
      q.game.people.forEach((p: Lawnie, i) => {
        used.add(q.first + i);
        this.person(q.first + i, q.frame, p.x, p.z, p.yaw, p.speed, p.jump, { kind: p.act, k: p.k }, null, pop, eye, dt);
      });
      const ball = q.game.ball, at = toWorld(q.frame, ball.x, ball.z), mesh = P.ball(q.game.kind), dx = at.x - q.last.x, dz = at.z - q.last.z;
      if (Math.hypot(dx, dz) > 0.02) q.yaw = Math.atan2(dx, dz);
      q.last = at; q.spin += dt * G.props.spin;
      mesh.setEnabled(true);
      mesh.scaling.setAll(Math.max(0.01, pop));
      mesh.position.set(at.x, H(at.x, at.z) + ball.y, at.z);
      if (q.game.kind === "football") mesh.rotation.set(ball.pitch, q.yaw, ball.y > 1.2 ? q.spin : 0); else mesh.rotation.y = q.spin;
      if (q.game.kind === "spikeball") {
        P.roundnet.setEnabled(true);
        P.roundnet.position.set(q.frame.x, H(q.frame.x, q.frame.z), q.frame.z);
        P.roundnet.scaling.setAll(Math.max(0.01, pop));
      }
    }
    for (let i = 0; i < PEOPLE; i++) if (!used.has(i)) this.people!.hide(i);
    this.people!.flush();
    const at = toWorld(s.frame, b.u, b.v), ground = H(at.x, at.z);
    P.volleyball.setEnabled(true); P.volleyball.scaling.setAll(Math.max(0.01, pop));
    P.volleyball.position.set(at.x, ground + b.h, at.z);
    P.volleyball.rotation.x += Math.hypot(b.vu, b.vv) * dt; P.volleyball.rotation.y = s.frame.yaw;
    P.shadow.setEnabled(true); P.shadow.position.set(at.x, ground + G.props.lift + 0.01, at.z);
    const land = this.me >= 0 ? sim.landing() : null;
    if (!land) return;
    const to = toWorld(s.frame, land.u, land.v);
    P.ring.setEnabled(true);
    P.ring.position.set(to.x, H(to.x, to.z) + G.props.lift + 0.03, to.z);
    const size = 1 + Math.min(1, land.t) * 0.8; // closes in as the ball comes down
    P.ring.scaling.set(size, 0.3, size);
    P.ringColor(sim.yours ? "yours" : land.in ? "in" : "out");
  }

  private person(i: number, f: Frame, u: number, v: number, yaw: number, speed: number, jump: number, play: { kind: PlayKind; k: number } | null, hands: HandsKind | null, pop: number, eye: { x: number; z: number }, dt: number): void {
    const { x, z } = toWorld(f, u, v), rig = this.rig, people = this.people!, style = this.styles[i]!, scale = heightScale(this.looks[i]!);
    this.speed[i]! += (speed - this.speed[i]!) * (1 - Math.exp(-10 * dt));
    const moving = this.speed[i]! < 0.05 ? 0 : this.speed[i]!, stride = strideLen(moving, style.stride);
    this.phase[i] = advancePhase(this.phase[i]!, moving, dt, stride);
    rig.root.scaling.setAll(Math.max(0.001, scale * pop));
    rig.place(x, this.world.heightAt(x, z) + jump, z, f.yaw + yaw);
    rig.apply(avatarPose({ mode: "walk", speed: moving, grounded: jump < 0.02, vy: 0, slide: false, ride: null, phase: this.phase[i]!, time: this.time + i, climbT: 0, stride, scale, style, seed: i, hands, play: play && play.k > 0 ? play : null }));
    rig.root.computeWorldMatrix(true);
    for (const node of this.nodes) node.computeWorldMatrix(true);
    people.write(i, levelAt(Math.hypot(x - eye.x, z - eye.z), people.level(i)), rig, { phone: false, umbrella: false });
  }

  dispose(): void { this.leave(); if (this.people) { this.people.dispose(); this.rig.dispose(); this.props.dispose(); } }
}
