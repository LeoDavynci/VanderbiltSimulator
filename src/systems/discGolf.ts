import { Vector3, type Scene, type TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus, GameEvents } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { writeSave, type SaveData } from "../core/save";
import { bearing, dealKinds, findSpot, meet, points, SAYS, type Lawn, type TargetKind } from "../modes/discGolf";
import type { V3 } from "../modes/snow";
import { ease, mixV, type HandTarget } from "../player/ballPose";
import { carry, DISC_REST, discPose, easeDisc, followHand, gripHand, pulled, throwBody, windBody, wound, type DiscBody, type Held } from "../player/discPose";
import { FixedStep } from "../player/fixedStep";
import { SolidProbe } from "../player/solidProbe";
import type { Walker } from "../player/walker";
import { DiscTargets } from "../props/discTargets";
import { GolfDisc } from "../props/golfDisc";
import { signedDistToFootprint } from "../props/treeClearance";
import type { Hit } from "../sim/ballPhysics";
import { deflect, stepDisc, throwDisc, type Disc } from "../sim/discPhysics";

const K = CONFIG.discGolf, P = K.pose, B = CONFIG.basketball.pose;

export interface DiscGolfHost {
  allowed(): boolean; // on foot in the world, with nothing else going on
  talking(): boolean; // a conversation has E
  floorAt(x: number, z: number): number; // the ground, paving included
  lawn: Lawn;
  /** The way out of a trunk or pole, or of whoever is walking by. */
  post(p: V3, r: number, people: boolean): Hit | null;
}

/** hold: in the hand, free to walk. wind: feet planted, the power builds. throw: the pull, until the release. away: on its own. take: on its way back into the hand. */
type State = "hold" | "wind" | "throw" | "away" | "take";

const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Disc golf on Alumni Lawn. E in the halo starts it, L, Esc or leaving the lawn ends it. The flight is src/sim/discPhysics.ts, the rules src/modes/discGolf.ts. */
export class DiscGolf implements System {
  playing = false;
  private state: State = "hold";
  private t = 0; // seconds in this state
  private thrownT = Infinity; // seconds since the pull began, running on through the follow through
  private power = 0;
  private wind = 0; // how far back the arm is, chasing the power
  private tilt = 0; // -1 to 1
  private line = { yaw: 0, pitch: 0 }; // where the throw is going
  private goal: V3 = { x: 0, y: 0, z: 0 };
  private back: Held = carry(false, 0, 0); // the disc when this state began, in the frame of the throw; for take, in the world
  private fetched = false; // this one came back by itself
  private disc: Disc = throwDisc({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, 0, 0);
  private held: Held = this.back; // the disc in the hand, in the world
  private body: DiscBody = { ...DISC_REST };
  private planted = 1;
  private hand: HandTarget | null = null;
  private frameYaw = 0; // of the frame the hand is in
  private vel = { x: 0, z: 0 };
  private last: { x: number; z: number } | null = null;
  private readonly clock = new FixedStep(K.disc.hz, K.disc.maxSteps);
  private readonly shown: GolfDisc;
  private readonly targets: DiscTargets;
  private readonly solids: SolidProbe;
  private kinds: TargetKind[] = [];
  private lastKind: TargetKind | null = null;
  private wait = 0; // seconds until the next target goes up, when there is none
  private hitT = -1; // seconds since the target was hit
  private kept = false; // the target has the disc
  private keptFrom: V3 = this.goal;
  private live = false; // this throw can still hit
  private from = { x: 0, z: 0 }; // where it was thrown from
  private hole = 1;
  private throws = 0; // at this target
  private taken = 0; // this round
  private score = 0;
  private said = { title: "", tone: "" as "" | "good" | "bad", left: 0 };
  private prompted = false;

  constructor(scene: Scene, private events: EventBus, private input: Input, private walker: Walker, private host: DiscGolfHost, private save: SaveData, private rng: () => number = Math.random) {
    this.shown = new GolfDisc(scene);
    this.targets = new DiscTargets(scene, host.floorAt, rng);
    this.solids = new SolidProbe(() => walker.solidMeshes, CONFIG.basketball.ball.solidPad);
    events.on("modeStarted", ({ kind }) => { if (kind !== "disc") this.stop(); });
    events.on("screenChanged", ({ screen }) => { if (screen === "title") this.stop(); });
  }

  /** The halo where a round starts, while nobody is playing and the player is near enough to see it. */
  get halo(): { x: number; z: number } | null { return !this.playing && flat(this.walker.pose, K.tee) < K.showM ? K.tee : null; }
  /** The target to throw at, for the light over it. */
  get target(): { x: number; z: number } | null { return this.playing && this.targets.kind && this.hitT < 0 ? this.targets.at : null; }

  /** Esc leaves the game before it pauses anything. */
  escape(): boolean {
    const on = this.playing;
    this.stop();
    return on;
  }

  private stop(): void {
    if (!this.playing) return;
    const w = this.walker;
    this.playing = false;
    w.drive = w.ballAct = null;
    w.mouseSwingBlocked = false;
    this.input.clearTaps(); // a click for the disc is not a punch
    this.shown.hide();
    this.shown.preview(null);
    this.targets.hide();
    this.prompt("");
    this.events.emit("discView", { view: null });
  }

  private prompt(text: string): void {
    if (!text && !this.prompted) return;
    this.prompted = !!text;
    this.events.emit("activityPrompt", { text });
  }

  update(dt: number): void {
    const w = this.walker, p = w.pose, free = this.host.allowed() && w.canPlayBall && !w.meteorAiming();
    if (!this.playing) {
      const here = free && !w.emoteKind && w.motion.grounded && !this.host.talking() && flat(p, K.tee) <= K.halo.radius;
      this.prompt(here ? "Play disc golf" : "");
      if (here && this.input.pressed("KeyE")) this.start();
      return;
    }
    const off = signedDistToFootprint(p.x, p.z, this.host.lawn.poly) > K.leaveM;
    if (off) this.events.emit("toast", { title: "Out of bounds", body: "The disc has gone back to the lawn. It knows the way." });
    if (off || !free || w.swingMode || this.input.pressed("KeyL")) return this.stop();
    if (dt <= 0) return;
    const k = 1 - Math.exp(-B.velRate * dt), was = this.last ?? p;
    this.vel.x += ((p.x - was.x) / dt - this.vel.x) * k; this.vel.z += ((p.z - was.z) / dt - this.vel.z) * k;
    this.last = { x: p.x, z: p.z };
    this.t += dt;
    this.thrownT += dt;
    this.said.left -= dt;
    this.keys(dt);
    this.course(dt);
    if (this.state === "away") this.fly(dt);
    this.act(dt);
    this.draw();
    this.show();
  }

  private start(): void {
    const w = this.walker;
    this.events.emit("modeStarted", { kind: "disc" }); // first: whatever stops now gives the mouse back
    this.playing = true;
    w.mouseSwingBlocked = true;
    w.swingMode = false;
    this.input.clearTaps();
    this.hole = 1;
    this.throws = this.taken = this.score = this.wait = 0;
    this.kinds = [];
    this.lastKind = this.last = null;
    this.hitT = -1;
    this.live = this.kept = false;
    this.thrownT = Infinity;
    this.said.left = 0;
    this.body = { ...DISC_REST };
    this.fetch();
    this.events.emit("toast", { title: "Disc golf", body: "Hold click for power, let go to throw. A and D while you hold curve it. Points are the meters you hit from, split over your throws." });
  }

  private go(state: State): void { this.state = state; this.t = 0; }

  // ---- the course ----

  /** Puts up targets, and takes them down after a hit. */
  private course(dt: number): void {
    if (this.hitT >= 0) {
      this.hitT += dt;
      if (this.hitT > K.hitSec - K.goSec) this.targets.leave();
      if (this.hitT > K.hitSec) this.next();
    } else if (!this.targets.kind && (this.wait -= dt) <= 0) this.place();
    this.targets.update(dt, this.state === "away" ? { p: this.disc.p, v: this.disc.v, flying: this.live && this.disc.state === "air" } : null);
  }

  private place(): void {
    if (!this.kinds.length) this.kinds = dealKinds(this.rng, this.lastKind);
    const kind = this.kinds[0]!, spot = findSpot(this.host.lawn, this.walker.pose, kind, this.rng);
    if (!spot) { this.wait = 0.5; return; } // people everywhere: look again in a moment
    this.kinds.shift();
    this.lastKind = kind;
    this.targets.show(kind, spot);
    this.tell("pop", 1, this.targets.at);
  }

  private next(): void {
    this.hitT = -1;
    this.targets.hide();
    this.throws = this.wait = 0;
    this.live = false;
    if (this.hole >= K.round) {
      const best = this.save.bestDiscRound ?? 0, record = this.score > best;
      if (record) { this.save.bestDiscRound = this.score; writeSave(this.save); }
      this.events.emit("toast", { title: record ? "New best round" : "Round over", body: `${this.score} points in ${this.taken} throws. ${record && best ? `The old best was ${best}.` : record ? "Somebody had to set one." : `Your best is ${best}.`}` });
      this.tell(record ? "best" : "round", 1, this.walker.pose);
      this.hole = 1;
      this.score = this.taken = 0;
    } else this.hole++;
    if (this.state === "away") this.fetch();
    this.kept = false;
  }

  private hit(kind: TargetKind): void {
    const meters = flat(this.from, this.disc.p), got = points(meters, this.throws), ace = this.throws === 1;
    this.live = false;
    this.hitT = 0;
    this.score += got;
    this.tell(kind, Math.hypot(this.disc.v.x, this.disc.v.y, this.disc.v.z), this.disc.p);
    this.targets.touch(this.disc.v, true);
    if (kind !== "donut") this.shown.endTrail(); // the donut is flown through
    if (kind === "basket" || kind === "catcher") { this.kept = true; this.keptFrom = { ...this.disc.p }; this.disc.state = "rest"; }
    this.said = { title: `${ace ? SAYS[kind].ace : SAYS[kind].hit} +${got}`, tone: "good", left: K.hitSec };
    this.walker.playEmote("cheer");
  }

  // ---- what the player asks for ----

  private keys(dt: number): void {
    const i = this.input, w = this.walker, act = i.pressed("KeyE"); // nothing else gets E during a round
    const loose = this.state === "away" && this.thrownT > K.regrabSec && this.hitT < 0;
    this.prompt(loose ? "Get the disc back" : "");
    if (loose && act) return this.fetch();
    if (loose && this.disc.state !== "air" && flat(this.disc.p, w.pose) < K.grabM && Math.abs(this.disc.p.y - w.pose.y) < K.grabUp) return this.take(false);
    const click = i.pressed("Mouse0");
    if (this.state === "hold" && this.t > 0.05 && click && w.motion.grounded && this.targets.kind && this.hitT < 0) {
      this.power = this.wind = this.tilt = 0;
      this.back = this.held;
      w.finishEmote(0);
      this.go("wind");
    }
    if (this.state !== "wind") return;
    if (!i.active || i.held("Mouse2")) return this.putDown();
    const lean = (i.held("KeyD") ? 1 : 0) - (i.held("KeyA") ? 1 : 0);
    this.tilt = Math.max(-1, Math.min(1, this.tilt + lean * K.tiltRate * dt));
    if (i.held("Mouse0")) { this.power = Math.min(1, this.t / K.chargeSec); return; }
    if (this.t < K.tapSec) return this.putDown(); // a tap is not a throw
    this.goal = this.aimedAt();
    this.back = wound(this.wind, this.lean, this.line.pitch, this.first);
    this.thrownT = 0;
    this.go("throw");
  }

  /** Changed their mind: back to carrying it. */
  private putDown(): void {
    this.walker.drive = null;
    this.back = this.held;
    this.fetched = false;
    this.power = 0;
    this.go("hold");
  }

  /** A disc in the hand out of nowhere. */
  private fetch(): void {
    this.shown.endTrail();
    this.disc.touched = true;
    this.take(true);
  }

  private take(fetched: boolean): void {
    this.fetched = fetched;
    this.live = false;
    this.thrownT = Infinity;
    this.walker.drive = null;
    this.back = { at: { ...this.disc.p }, hand: this.walker.pose.yaw + P.hold.hand, up: { ...this.disc.n } };
    this.go("take");
  }

  private get first(): boolean { return this.walker.inFirstPerson; }
  private get lean(): number { return this.tilt * K.launch.maxTilt; }

  /** What the middle of the view is on: as far off as the target when it is in view, else a fixed way ahead. */
  private aimedAt(): V3 {
    const w = this.walker, eye = w.camera.position, d = w.aim.dir, at = this.targets.at, level = Math.max(0.2, Math.hypot(d.x, d.z));
    const off = Math.atan2(at.x - eye.x, at.z - eye.z) - w.pose.yaw, far = Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < K.aimYaw ? flat(eye, at) : flat(eye, w.pose) + K.freeM;
    return { x: eye.x + d.x * far / level, y: eye.y + d.y * far / level, z: eye.z + d.z * far / level };
  }

  /** The way a disc leaves a point to go for another: at it, and a little up. */
  private static toward(from: V3, to: V3): V3 {
    const x = to.x - from.x, z = to.z - from.z, d = Math.hypot(x, z) || 1, up = Math.min(1.2, Math.atan2(to.y - from.y, d) + K.launch.loft);
    return { x: x / d * Math.cos(up), y: Math.sin(up), z: z / d * Math.cos(up) };
  }

  private letFly(): void {
    this.disc = { ...throwDisc(this.held.at, DiscGolf.toward(this.held.at, this.goal), this.power, this.lean), turn: this.held.hand };
    this.from = { x: this.walker.pose.x, z: this.walker.pose.z };
    this.throws++;
    this.taken++;
    this.live = true;
    this.clock.reset();
    this.go("away");
    this.draw();
    this.shown.startTrail();
    this.tell("throw", Math.hypot(this.disc.v.x, this.disc.v.y, this.disc.v.z), this.disc.p);
  }

  // ---- the disc on its own ----

  private fly(dt: number): void {
    const d = this.disc, kind = this.targets.kind;
    if (this.kept) { // it stays where it was caught
      const at = this.targets.held();
      if (at) d.p = mixV(this.keptFrom, at, ease(0, kind === "basket" ? 0.4 : 0.12, this.hitT));
      d.n = mixV(d.n, { x: 0, y: 1, z: 0 }, 1 - Math.exp(-6 * dt));
      d.turn += d.spin * dt;
      d.spin *= Math.exp(-5 * dt);
      return;
    }
    const world = { floor: this.host.floorAt, solid: (p: V3, r: number) => this.host.post(p, r, false) ?? this.wall(p, r) };
    const ev = { touch: (what: "ground" | "wall", speed: number) => { this.shown.endTrail(); this.tell(what, speed, d.p); } };
    for (let n = this.clock.advance(dt); n > 0 && !this.kept; n--) {
      const was = { ...d.p };
      stepDisc(d, world, this.clock.h, ev);
      if (!kind || d.state === "rest") continue;
      const { hit, solid } = meet(kind, this.targets.at, was, d.p);
      const v = { ...d.v }, bang = solid ? deflect(d, solid, K.disc.ground.wall) : 0;
      if (hit && this.live) this.hit(kind);
      else if (bang > 1 && this.hitT < 0) { this.shown.endTrail(); this.targets.touch(v, false); this.tell("wall", bang, d.p); }
    }
    const who = d.state === "rest" ? null : this.host.post(d.p, K.disc.r, true); // off whoever is walking by, softly
    if (who) deflect(d, who, 0.1);
    if (this.live && (d.state === "rest" || this.t > K.liveSec || d.p.y < this.host.floorAt(d.p.x, d.p.z) - 5)) this.missed();
  }

  /** Walls and fences. The ground is world.floor's. */
  private wall(p: V3, r: number): Hit | null { const h = this.solids.at(p, r); return h && h.y < 0.7 ? h : null; }

  private missed(): void {
    this.live = false;
    this.disc.state = "rest";
    const m = Math.round(flat(this.disc.p, this.targets.at));
    this.said = { title: m <= 2 ? "So close" : `${m} m off`, tone: "bad", left: K.saySec };
  }

  private tell(what: GameEvents["discGolf"]["what"], speed: number, at: V3): void { this.events.emit("discGolf", { what, speed, x: at.x, y: at.y, z: at.z }); }

  // ---- the player's side of it ----

  private act(dt: number): void {
    const w = this.walker, p = w.pose, first = this.first, speed = Math.hypot(this.vel.x, this.vel.z), pitch = Math.asin(w.aim.dir.y), plant = this.state === "wind" || this.thrownT < P.freeSec;
    this.planted += ((plant || (w.motion.grounded && speed < B.moveFrom) ? 1 : 0) - this.planted) * (1 - Math.exp(-P.ease * 1.4 * dt));
    if (this.state === "wind") this.line = { yaw: p.yaw, pitch };
    const swinging = this.state === "wind" || this.thrownT < P.releaseSec + P.followSec + P.lowerSec, yaw = swinging ? this.line.yaw : first ? p.yaw : w.avatarView.root.rotation.y, aim = this.line.pitch;
    this.frameYaw = yaw;
    let want: DiscBody = { ...DISC_REST, nod: 0, grip: 1 }, rate: number = P.ease;
    this.hand = null;
    const rest = carry(first, Math.sin(this.t * B.bobHz * Math.PI * 2) * P.bob * Math.min(1, 0.3 + speed / 3), pitch);
    if (this.state === "hold") this.inHand(this.blend(rest, 0.22));
    else if (this.state === "wind") {
      this.wind += (this.power - this.wind) * (1 - Math.exp(-P.windRate * dt));
      this.inHand(this.blend(wound(this.wind, this.lean, aim, first), 0.2));
      want = windBody(this.wind, first);
    } else if (this.state === "throw") {
      this.inHand(pulled(Math.min(this.thrownT, P.releaseSec), this.back, this.lean, aim, first));
      want = throwBody(this.thrownT, first);
      rate = P.ease * 2.6;
    } else if (this.state === "take") {
      const low = !this.fetched && this.t < K.scoopSec * 0.55, k = this.t / (this.fetched ? K.fetchSec : K.scoopSec);
      if (this.fetched) this.inHand(rest);
      else { // reach down to it first, then up with it
        const at = this.local(this.back);
        this.inHand({ at: mixV(at.at, rest.at, ease(0.45, 1, k)), hand: rest.hand, up: mixV(at.up, rest.up, ease(0.45, 1, k)) }, ease(0, 0.42, k));
      }
      if (low) want = { ...want, drop: B.scoopDrop, lean: B.scoopLean, nod: 0.2, low: 1 };
      if (k >= 1) { this.back = this.held; this.go("hold"); }
    } else {
      want = this.thrownT < P.releaseSec + P.followSec + P.lowerSec ? throwBody(this.thrownT, first) : { ...DISC_REST };
      rate = P.ease * 1.8;
      const f = followHand(this.thrownT - P.releaseSec, this.lean, aim, first);
      if (f.weight > 0.01) this.hand = this.sized(f);
    }
    this.body = easeDisc(this.body, want, dt, rate);
    const face = this.line.yaw + this.body.face;
    w.drive = plant ? { vx: 0, vz: 0, face } : null;
    w.ballAct = { yaw: first && !swinging ? p.yaw : swinging && speed < B.moveTo ? face : first ? p.yaw : null, pose: (pose) => discPose(pose, this.body, this.planted) };
    this.placeArm();
    if (this.state === "throw" && this.thrownT >= P.releaseSec) this.letFly();
    this.shown.preview(this.state === "wind" && this.t > K.tapSec ? this.path() : null);
  }

  /** Eases from where the disc was when this state began. */
  private blend(to: Held, sec: number): Held {
    const k = ease(0, sec, this.t);
    if (k >= 1) return to;
    const from = this.local(this.back), turn = Math.atan2(Math.sin(to.hand - from.hand), Math.cos(to.hand - from.hand));
    return { at: mixV(from.at, to.at, k), hand: from.hand + turn * k, up: mixV(from.up, to.up, k) };
  }

  /** The flight this throw would make now, to the target, a trunk or the first touch of the grass. lands: it ends on the grass. shortcut: walls are left out, check them too if a lawn gets some. */
  private path(): { points: V3[]; lands: boolean } {
    const o = this.first ? P.outFirst.at : P.out.at, from = this.world({ x: o[0], y: o[1], z: o[2] }), d = throwDisc(from, DiscGolf.toward(from, this.aimedAt()), this.power, this.lean), points = [from], kind = this.targets.kind;
    for (let i = 0; i < K.liveSec * K.preview.hz && d.state === "air" && !d.touched; i++) {
      const was = d.p;
      stepDisc(d, { floor: this.host.floorAt, solid: (p, r) => this.host.post(p, r, false) }, 1 / K.preview.hz);
      points.push(d.p);
      const met = kind && meet(kind, this.targets.at, was, d.p);
      if (met && (met.hit || met.solid)) return { points, lands: false };
    }
    return { points, lands: d.p.y - this.host.floorAt(d.p.x, d.p.z) < K.disc.r };
  }

  private inHand(h: Held, weight = 1): void {
    this.hand = this.sized(gripHand(h, weight));
    const up = this.turnOut(h.up);
    this.held = { at: this.world(h.at), hand: h.hand + this.frameYaw, up };
  }

  // ---- frames: x right of the line, y up from the feet, z along it. Spots are for a body of standard height. ----

  private get size(): number { return this.first ? 1 : this.walker.avatarView.restScale; }
  private sized(h: HandTarget): HandTarget { return { ...h, wrist: { x: h.wrist.x * this.size, y: h.wrist.y * this.size, z: h.wrist.z * this.size } }; }
  private turnOut(d: V3): V3 { const s = Math.sin(this.frameYaw), c = Math.cos(this.frameYaw); return { x: d.x * c + d.z * s, y: d.y, z: d.z * c - d.x * s }; }
  private get feet(): V3 { const p = this.walker.pose; return { x: p.x, y: this.walker.avatarView.root.position.y, z: p.z }; }
  private world(l: V3): V3 { const f = this.feet, k = this.size, d = this.turnOut(l); return { x: f.x + d.x * k, y: f.y + d.y * k, z: f.z + d.z * k }; }
  /** A disc in the world, seen from the frame. */
  private local(h: Held): Held {
    const f = this.feet, k = this.size, s = Math.sin(this.frameYaw), c = Math.cos(this.frameYaw), x = (h.at.x - f.x) / k, z = (h.at.z - f.z) / k;
    return { at: { x: x * c - z * s, y: (h.at.y - f.y) / k, z: x * s + z * c }, hand: h.hand - this.frameYaw, up: { x: h.up.x * c - h.up.z * s, y: h.up.y, z: h.up.x * s + h.up.z * c } };
  }

  /** Puts the hand on the disc, after the walker has posed the body. An arm that cannot reach takes the disc with it. */
  private placeArm(): void {
    const h = this.hand, a = this.walker.avatarView;
    if (!h) return;
    const f = this.feet, w = this.turnOut(h.wrist), want = new Vector3(f.x + w.x, f.y + w.y, f.z + w.z), dir = (d: V3): Vector3 => { const o = this.turnOut(d); return new Vector3(o.x, o.y, o.z); };
    a.reach(1, want, dir(h.palm), dir(h.fingers), dir(h.pole), h.weight);
    if (this.state === "away" || h.weight < 1) return;
    const wrist = a.rightHand.parent as TransformNode, got = wrist.getAbsolutePosition(), at = this.held.at;
    this.held.at = { x: at.x + got.x - want.x, y: at.y + got.y - want.y, z: at.z + got.z - want.z };
  }

  // ---- drawing ----

  private draw(): void {
    const away = this.state === "away", h = this.held, at = away ? this.disc.p : h.at;
    this.shown.show(at, away ? this.disc.n : h.up, away ? this.disc.turn : h.hand, this.host.floorAt(at.x, at.z), this.state === "take" && this.fetched ? ease(0, 0.8, this.t / K.fetchSec) : 1);
  }

  private show(): void {
    const kind = this.targets.kind, said = this.said.left > 0 && this.state !== "wind", at = this.targets.at, p = this.walker.pose, way = kind ? bearing(p.yaw, p, at) : "", best = this.save.bestDiscRound;
    const where = !kind ? "Next target coming up" : this.hitT >= 0 ? SAYS[kind].name : `${SAYS[kind].name}, ${Math.round(flat(p, at))} m${way ? ` ${way}` : ""}`;
    this.events.emit("discView", { view: {
      title: said ? this.said.title : where, tone: said ? this.said.tone : "", power: this.state === "wind" ? this.power : null, tilt: this.state === "wind" ? this.tilt : 0,
      text: `Target ${this.hole} of ${K.round}  ·  ${this.hitT >= 0 ? `Hit on throw ${this.throws}` : `Throw ${this.throws + (this.state === "away" && this.live ? 0 : 1)}`}\nScore ${this.score}${best ? `  ·  Best round ${best}` : ""}`,
    } });
  }

  dispose(): void { this.stop(); this.shown.dispose(); this.targets.dispose(); }
}
