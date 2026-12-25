import type { TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { dailyCourse, meet, venueAt } from "../modes/discGolf";
import type { V3 } from "../modes/snow";
import { raceDay } from "../net/race";
import type { DiscEvent } from "../net/sports";
import { ease, mixV, type HandTarget } from "../player/ballPose";
import { carry, DISC_REST, discPose, easeDisc, followHand, gripHand, pulled, throwBody, windBody, wound, type DiscBody, type Held } from "../player/discPose";
import { FixedStep } from "../player/fixedStep";
import { feetAt, layHand, scaleV, toLocal, toWorld, turnOut, type Feet } from "../player/handFrame";
import { SolidProbe } from "../player/solidProbe";
import { DiscTargets, type Flying } from "../props/discTargets";
import type { GolfDisc } from "../props/golfDisc";
import type { Hit } from "../sim/ballPhysics";
import { deflect, stepDisc, throwDisc, type Disc } from "../sim/discPhysics";
import type { RemotePlayer } from "./remotePlayer";
import type { Coming, SportWorld } from "./remoteSports";

const K = CONFIG.discGolf, P = K.pose, B = CONFIG.basketball.pose;

/** The targets other players throw at, by id (course * 100 + number): one for each that somebody near is on, however many of them. Where our own round has the same one up, that is the one they hit.
 *  shortcut: the course is today's, so around midnight someone still on yesterday's is seen throwing at other targets; send the day if that matters. */
export class RemoteTargets {
  private readonly up = new Map<number, { targets: DiscTargets; hitT: number }>();
  private readonly spare: DiscTargets[] = [];

  constructor(private readonly w: SportWorld) {}

  of(hole: number): DiscTargets | null {
    const own = this.w.ownTarget();
    return own?.id === hole ? own.targets : this.up.get(hole)?.targets ?? null;
  }

  /** Where a rolling target is by now, from how long the thrower has had it up. */
  age(hole: number, sec: number): void { const t = this.up.get(hole); if (t && t.hitT < 0) t.targets.age = sec; }

  hit(hole: number, v: V3): void {
    const t = this.up.get(hole);
    if (this.w.ownTarget()?.id === hole) this.of(hole)!.touch(v, false); // ours still stands: it is only shaken
    else if (t && t.hitT < 0) { t.hitT = 0; t.targets.touch(v, true); }
  }

  /** wanted: the numbers players near us are throwing at, with a disc that is on its way there if any. */
  update(dt: number, wanted: ReadonlyMap<number, Flying | null>): void {
    const own = this.w.ownTarget()?.id;
    for (const [hole, t] of this.up) {
      if (t.hitT >= 0 && (t.hitT += dt) > K.hitSec - K.goSec) t.targets.leave();
      t.targets.update(dt, wanted.get(hole) ?? null);
      if (hole !== own && t.targets.kind && (t.hitT >= 0 || wanted.has(hole))) continue;
      t.targets.hide();
      this.spare.push(t.targets);
      this.up.delete(hole);
    }
    for (const hole of wanted.keys()) {
      const spot = hole === own || this.up.has(hole) ? null : dailyCourse(raceDay(new Date()), Math.floor(hole / 100))[(hole % 100) - 1];
      if (!spot) continue;
      const targets = this.spare.pop() ?? new DiscTargets(this.w.scene, this.w.floorAt);
      targets.show(spot.kind, spot);
      this.up.set(hole, { targets, hitT: -1 });
    }
  }

  dispose(): void { for (const t of [...this.spare, ...[...this.up.values()].map((u) => u.targets)]) t.dispose(); }
}

/** Another player's disc and what their body does with it: src/systems/discGolf.ts played back from what they tell (src/net/sports.ts). */
export class RemoteDisc {
  private hole = 0;
  private venue = 0; // the course they are on, from where they are
  private state: "none" | "hold" | "wind" | "throw" | "away" | "take" = "none";
  private t = 0; // seconds in this state
  private thrownT = Infinity; // seconds since the pull began
  private wind = 0; // how far back the arm is
  private line = { yaw: 0, pitch: 0, lean: 0 }; // of the throw
  private back: Held = carry(false, 0, 0); // the disc when this state began: in the frame of the throw for a pull, else in the world
  private popped = true;
  private fresh = true; // there was no disc before this state: nothing to ease from
  private disc: Disc = throwDisc({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, 0, 0);
  private held: Held = this.back; // the disc in the hand, in the world
  private body: DiscBody = { ...DISC_REST };
  private planted = 1;
  private live = false; // it can still hit
  private hitT = -1; // seconds since it did
  private kept = false; // the target has the disc
  private keptFrom: V3 = { x: 0, y: 0, z: 0 };
  private streak = false; // the streak behind it is still to be started
  private readonly clock = new FixedStep(K.disc.hz, K.disc.maxSteps);
  private readonly solids: SolidProbe;

  constructor(private readonly w: SportWorld, private readonly targets: RemoteTargets, private readonly shown: GolfDisc) {
    this.solids = new SolidProbe(() => w.walker.solidMeshes, CONFIG.basketball.ball.solidPad);
  }

  /** The disc as their target sees it, and whether that target should be up. */
  get flying(): Flying | null { return this.state === "away" ? { p: this.disc.p, v: this.disc.v, flying: this.live && this.disc.state === "air" } : null; }
  get aiming(): boolean { return this.hitT < 0; }
  get id(): number { return this.venue * 100 + this.hole; }

  receive(e: DiscEvent, late: number): void {
    this.hole = e.hole;
    if ("p" in e) this.venue = venueAt(e.p);
    if (e.a === "fly") return this.letFly(e, late);
    if (e.a === "hit") return this.hit(e, late);
    const none = this.state === "none"; // no disc to go on from: it pops up in the hand
    this.back = this.held;
    this.t = e.a === "wind" ? late : 0;
    this.thrownT = Infinity;
    this.wind = 0;
    if (e.a !== "wind") this.popped = none || (e.a === "take" && !!e.pop);
    if (e.a === "take") {
      if (this.state === "away") this.back = { at: { ...this.disc.p }, hand: this.held.hand, up: { ...this.disc.n } };
      this.shown.endTrail();
      this.hitT = -1;
      this.live = this.kept = this.streak = false;
    }
    this.fresh = none;
    this.state = none && e.a === "hold" ? "take" : e.a;
  }

  private letFly(e: Extract<DiscEvent, { a: "fly" }>, late: number): void {
    this.aim(e);
    this.disc = { ...throwDisc(e.p, e.dir, e.power, this.line.lean), turn: this.held.hand };
    this.t = late;
    this.thrownT = P.releaseSec + late;
    this.hitT = -1;
    this.kept = false;
    this.live = true;
    this.state = "away";
    this.clock.reset();
    this.targets.age(this.id, e.age);
    this.streak = !late;
    if (!late) this.hear("throw", Math.hypot(this.disc.v.x, this.disc.v.y, this.disc.v.z));
    for (let left = Math.min(late, CONFIG.remoteSports.catchUpSec); left > 0; left -= 0.1) this.fly(Math.min(0.1, left), true);
  }

  private aim(e: Extract<DiscEvent, { a: "fly" }>): void { this.line = { yaw: Math.atan2(e.dir.x, e.dir.z), pitch: Math.asin(Math.max(-1, Math.min(1, e.dir.y))) - K.launch.loft, lean: e.tilt * K.launch.maxTilt }; }

  /** Their throw did it, whatever ours looked like: go on from the disc they saw. */
  private hit(e: Extract<DiscEvent, { a: "hit" }>, late: number): void {
    const kind = dailyCourse(raceDay(new Date()))[e.hole - 1]!.kind;
    if (kind !== "donut") { this.shown.endTrail(); this.streak = false; }
    this.state = "away";
    this.disc = { ...this.disc, p: { ...e.p }, v: { ...e.v } };
    this.live = false;
    this.hitT = late;
    this.kept = kind === "basket" || kind === "catcher";
    this.keptFrom = { ...e.p };
    if (late) return; // over before we came: no target to shake
    this.targets.hit(this.id, e.v);
    this.hear(kind, Math.hypot(e.v.x, e.v.y, e.v.z));
  }

  /** Too far off to draw. A disc in the air is lost, one in the hand is there again when they are. */
  away(): void {
    this.shown.hide();
    if (this.state === "away") this.state = "none";
  }

  update(dt: number, who: RemotePlayer, coming: Coming): void {
    this.venue = venueAt(who.shown!);
    const at = who.shown!, a = who.body, k = a.restScale;
    this.t += dt;
    this.thrownT += dt;
    if (this.hitT >= 0) this.hitT += dt;
    const next = coming?.event;
    if (this.state === "wind" && next?.g === "disc" && next.a === "fly" && coming!.sec < P.releaseSec) { // the pull ends on the throw, which we know of a moment before it is due
      this.aim(next);
      this.back = wound(this.wind, this.line.lean, this.line.pitch, false);
      this.thrownT = P.releaseSec - coming!.sec;
      this.state = "throw";
    }
    const plant = this.state === "wind" || this.thrownT < P.freeSec, swinging = this.state === "wind" || this.thrownT < P.releaseSec + P.followSec + P.lowerSec;
    this.planted += ((plant || (at.grounded && at.speed < B.moveFrom) ? 1 : 0) - this.planted) * (1 - Math.exp(-P.ease * 1.4 * dt));
    if (this.state === "wind") this.line = { yaw: at.yaw - this.body.face, pitch: 0, lean: 0 }; // their body is turned from the line of the throw by the same pose
    const { yaw, pitch, lean } = this.line, f = feetAt(a.root.position, swinging ? yaw : a.root.rotation.y), turn = swinging ? yaw : a.root.rotation.y;
    let want: DiscBody = { ...DISC_REST, grip: 1 }, rate: number = P.ease, hand: HandTarget | null = null;
    const inHand = (h: Held): void => { hand = gripHand(h); this.held = { at: toWorld(f, scaleV(h.at, k)), hand: h.hand + turn, up: turnOut(f, h.up) }; };
    const rest = carry(false, Math.sin(this.t * B.bobHz * Math.PI * 2) * P.bob * Math.min(1, 0.3 + at.speed / 3), 0);
    if (this.state === "hold") inHand(this.blend(rest, 0.22, f, turn, k));
    else if (this.state === "wind") {
      this.wind += (Math.min(1, (this.t + K.tapSec) / K.chargeSec) - this.wind) * (1 - Math.exp(-P.windRate * dt)); // they say so tapSec into it
      inHand(this.blend(wound(this.wind, 0, 0, false), 0.2, f, turn, k));
      want = windBody(this.wind, false);
    } else if (this.state === "throw") {
      inHand(pulled(Math.min(this.thrownT, P.releaseSec), this.back, lean, pitch, false));
      want = throwBody(this.thrownT, false);
      rate = P.ease * 2.6;
    } else if (this.state === "take") {
      inHand(rest);
      if (this.t >= this.takeSec) { this.back = this.held; this.fresh = false; this.state = "hold"; this.t = 0; }
    } else {
      want = swinging ? throwBody(this.thrownT, false) : { ...DISC_REST };
      rate = P.ease * 1.8;
      const h = followHand(this.thrownT - P.releaseSec, lean, pitch, false);
      if (h.weight > 0.01) hand = h;
    }
    this.body = easeDisc(this.body, want, dt, rate);
    who.sport = (pose) => discPose(pose, this.body, this.planted);
    if (hand) this.placeArm(who, hand, f, k);
    if (this.state === "away") this.fly(dt);
    this.draw();
  }

  /** Eases from where the disc was when this state began. */
  private blend(to: Held, sec: number, f: Feet, yaw: number, k: number): Held {
    const s = ease(0, sec, this.t), from = this.back;
    if (s >= 1 || this.fresh) return to;
    const hand = from.hand - yaw, turn = Math.atan2(Math.sin(to.hand - hand), Math.cos(to.hand - hand));
    return { at: mixV(scaleV(toLocal(f, from.at), 1 / k), to.at, s), hand: hand + turn * s, up: mixV(toLocal({ ...f, x: 0, y: 0, z: 0 }, from.up), to.up, s) };
  }

  /** An arm that cannot reach takes the disc with it. */
  private placeArm(who: RemotePlayer, h: HandTarget, f: Feet, k: number): void {
    const want = layHand(who.body, 1, { ...h, wrist: scaleV(h.wrist, k) }, f);
    if (this.state === "away" || this.state === "none" || h.weight < 1) return;
    const got = (who.body.rightHand.parent as TransformNode).getAbsolutePosition(), at = this.held.at;
    this.held.at = { x: at.x + got.x - want.x, y: at.y + got.y - want.y, z: at.z + got.z - want.z };
  }

  private fly(dt: number, silent = false): void {
    const d = this.disc, targets = this.targets.of(this.id), kind = targets?.kind;
    if (this.kept) { // it stays where it was caught
      const at = targets?.held();
      if (at) d.p = mixV(this.keptFrom, at, ease(0, kind === "basket" ? 0.4 : 0.12, this.hitT));
      d.n = mixV(d.n, { x: 0, y: 1, z: 0 }, 1 - Math.exp(-6 * dt));
      d.turn += d.spin * dt;
      d.spin *= Math.exp(-5 * dt);
      return;
    }
    const knock = (what: "ground" | "wall", speed: number): void => { this.shown.endTrail(); this.streak = false; if (!silent) this.hear(what, speed); };
    const world = { floor: this.w.floorAt, solid: (p: V3, r: number) => this.w.blocked(p, r) ?? this.wall(p, r) };
    for (let n = this.clock.advance(dt); n > 0; n--) {
      const was = { ...d.p };
      stepDisc(d, world, this.clock.h, { touch: knock });
      if (!targets || !kind || d.state === "rest") continue;
      const { hit, solid } = meet(kind, targets.at, was, d.p), v = { ...d.v }, bang = solid ? deflect(d, solid, K.disc.ground.wall) : 0;
      if (hit || bang <= 1 || this.hitT >= 0) continue; // whether it counts is theirs to say
      if (!silent) targets.touch(v, false);
      knock("wall", bang);
    }
  }

  /** Walls and fences. The ground is world.floor's. */
  private wall(p: V3, r: number): Hit | null { const h = this.solids.at(p, r); return h && h.y < 0.7 ? h : null; }

  private hear(what: Parameters<SportWorld["audio"]["discGolf"]>[0]["what"], speed: number): void {
    const p = this.disc.p, ear = this.w.walker.pose;
    this.w.audio.from(Math.hypot(p.x - ear.x, p.z - ear.z), () => this.w.audio.discGolf({ what, speed }));
  }

  private get takeSec(): number { return this.popped ? K.fetchSec : K.back.sec; }

  private draw(): void {
    if (this.state === "none") return this.shown.hide();
    const away = this.state === "away", take = this.state === "take", h = this.held, k = Math.min(1, this.t / this.takeSec);
    let at = away ? this.disc.p : h.at, turn = away ? this.disc.turn : h.hand;
    if (take && !this.popped) { // home in an arc, spinning, and into the hand
      at = mixV(this.back.at, h.at, ease(0, 1, k));
      at.y += K.back.arc * 4 * k * (1 - k);
      turn -= K.back.spin * K.back.sec * (1 - k);
    }
    this.shown.show(at, away ? this.disc.n : h.up, turn, this.w.floorAt(at.x, at.z), take && this.popped ? ease(0, 0.8, k) : 1);
    if (this.streak) { this.streak = false; this.shown.startTrail(); }
  }

  dispose(): void { this.shown.dispose(); }
}
