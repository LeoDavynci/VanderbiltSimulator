import { Quaternion, Vector3, type Mesh, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import type { V3 } from "../modes/snow";
import { BODY_REST, ballPose, dribbleHandTarget, ease, easeBody, holdHands, holdSpot, mixV, shotBody, shotHands, shotSpot, type BallBody, type HandTarget } from "../player/ballPose";
import { FixedStep } from "../player/fixedStep";
import { SolidTris } from "../player/freeSpot";
import { trianglesIn } from "../player/solidTris";
import type { Walker } from "../player/walker";
import { dribbleHand, newBall, stepBall, type Ball, type BallEvents, type BallWorld, type Dribble, type Hit } from "../sim/ballPhysics";
import { greenZone, judge, shotPoints, throwAt, type Release, type Zone } from "../sim/shotMeter";
import { BallFire } from "../world/ballFire";
import type { BasketballHoops } from "../world/basketballHoops";
import { ballShadow, basketballMesh } from "../world/basketballMesh";
import type { ShotView } from "../ui/shotMeter";
import { isTouchDevice } from "../ui/touch";
import type { HoopBoard } from "./hoopBoard";

const B = CONFIG.basketball, H = B.hoop, S = B.shot, M = B.meter, D = B.dribble, P = B.pose, R = B.ball.r;

/** What the ball is doing: in both hands, being bounced, going up for a shot, on its own, or on its way into the hands. */
type State = "hold" | "dribble" | "shoot" | "loose" | "catch";
/** A shot in the air, until it goes in or comes down. */
interface Attempt { hoop: number; points: number; under: boolean; touched: Set<string> } // under: thrown from right below the ring

const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);
const turn = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

/**
 * Shooting around at any hoop on the map. E near a hoop puts a ball in the player's hands. Holding the click fills a meter, letting go in its green part scores
 * (src/sim/shotMeter.ts). Looking roughly at a hoop is enough: the timing decides, not the aim. A right click dribbles.
 * The ball itself is src/sim/ballPhysics.ts; this decides what the player does with it. The arms are put on the ball after the walker has posed the body.
 */
export class Basketball implements System {
  playing = false;
  private state: State = "loose";
  private t = 0; // seconds in this state
  private ball: Ball = newBall({ x: 0, y: -1000, z: 0 });
  private dribble: Dribble = { top: null };
  private clock = new FixedStep(B.ball.hz, B.ball.maxSteps);
  private call: { text: string; age: number } | null = null; // the last basket, shown over the player
  private lock = -1; // the hoop a shot goes to, or -1
  private held = -1; // seconds the shot has been held, -1 when it is not
  private shot: { fill: number; release: Release; age: number } | null = null; // the last shot let go of, and how long ago
  private next: "shoot" | "dribble" | null = null; // what to do once the ball is in both hands
  private shotT = -1; // seconds since the shot began, running on through the follow through; -1 when there is none
  private from: V3 = holdSpot(false); // where the ball was when this state began: from the feet for a shot, in the world for a catch
  private fromV: V3 = { x: 0, y: 0, z: 0 };
  private fetched = false; // this catch brings a new ball out rather than picking one up
  private palm = 0; // height of the dribbling hand's side of the ball
  private body: BallBody = { ...BODY_REST };
  private planted = 1;
  private hands: [HandTarget | null, HandTarget | null] = [null, null];
  private letGo = 0; // seconds left of the arms coming down after the ball is put away
  private touchedAt = 0; // seconds since the ball last left our hands
  private bounced = false; // it has hit something since
  private last: { x: number; y: number; z: number } | null = null;
  private vel = { x: 0, z: 0 };
  private airT = 0; // seconds off the ground
  private feet = 0; // the floor under the player when last on it
  private tris: { at: V3; solids: SolidTris } | null = null;
  private deck = -Infinity; // the last built floor the ball bounced on
  private attempt: Attempt | null = null;
  private streak = 0; // baskets in a row
  private points = 0; // what they were worth
  private prompt = "";
  private busy = new Set<string>(); // other things E would do here, which come first
  private readonly mesh: Mesh;
  private readonly shadow: Mesh;
  private readonly spin = new Quaternion();
  private readonly fire: BallFire;

  /** floorAt: the ground with paving and built floors. */
  constructor(scene: Scene, private events: EventBus, private input: Input, private walker: Walker, readonly court: BasketballHoops, private floorAt: (x: number, z: number) => number, private board: HoopBoard) {
    this.mesh = basketballMesh(scene);
    this.mesh.rotationQuaternion = Quaternion.Identity();
    this.shadow = ballShadow(scene);
    this.fire = new BallFire(scene, this.mesh);
    const other = (key: string) => ({ text }: { text: string }): void => { if (text) this.busy.add(key); else this.busy.delete(key); };
    events.on("doorPrompt", ({ text, info }) => other("door")({ text: info ? "" : text }));
    events.on("talkPrompt", ({ text, talking }) => { other("talk")({ text }); if (talking) this.end(); });
    events.on("furniturePrompt", other("seat"));
    events.on("ridePrompt", other("ride"));
    events.on("racePrompt", other("race"));
    events.on("feedPrompt", other("feed"));
    events.on("elevatorMenu", ({ floors }) => other("elevator")({ text: floors.join() }));
    events.on("modeStarted", ({ kind }) => { if (kind !== "basketball") this.end(); });
  }

  update(dt: number): void {
    const w = this.walker, p = w.pose, was = this.last;
    this.last = { x: p.x, y: p.y, z: p.z };
    if (dt <= 0) return;
    const step = was ? { x: p.x - was.x, z: p.z - was.z } : { x: 0, z: 0 }, moved = Math.hypot(step.x, step.z), k = 1 - Math.exp(-P.velRate * dt);
    if (moved < B.teleportM) { this.vel.x += (step.x / dt - this.vel.x) * k; this.vel.z += (step.z / dt - this.vel.z) * k; }
    if (w.motion.grounded) { this.feet = p.y; this.airT = 0; } else this.airT += dt;
    this.t += dt;
    if (this.playing) {
      const far = Math.min(...this.court.hoops.map((h) => flat(h, p))) > B.leaveM;
      if (!w.canPlayBall || w.swingMode || w.onFootOnly || w.meteorAiming() || moved > B.teleportM || far) {
        if (far && moved <= B.teleportM) this.events.emit("toast", { title: "The ball stays here", body: "House rules. Whose house, nobody knows." });
        this.end();
      }
    }
    if (this.call && (this.call.age += dt) > M.showSec * 2) this.call = null;
    if (this.shot && (this.shot.age += dt) > M.showSec) this.shot = null;
    if (this.held < 0 && this.state !== "shoot") this.lock = this.playing ? this.nearestHoop() : -1; // a shot stays with its hoop
    this.keys();
    if (this.held >= 0) this.hold(dt);
    if (this.playing || this.letGo > 0) this.act(dt);
    if (this.state === "loose") this.fly(dt);
    this.draw(dt);
  }

  private get view(): { pitch: number; yaw: number } { return { pitch: Math.asin(this.walker.aim.dir.y), yaw: this.walker.pose.yaw }; }
  private get first(): boolean { return this.walker.inFirstPerson; }

  // ---- what the player asks for ----

  private keys(): void {
    const w = this.walker, p = w.pose, i = this.input;
    let text = "";
    if (this.playing) {
      const away = this.state === "loose" && this.touchedAt > B.recallSec && flat(this.ball.p, p) > B.recallM;
      if (away) text = "Get the ball back";
      if ((away || this.state !== "loose") && !this.busy.size && i.pressed("KeyE")) { if (away) this.fetch(); else this.end(); text = ""; }
      if (this.playing && i.pressed("Mouse0")) {
        if (this.state === "hold") this.shoot();
        else if (this.state === "dribble") { this.next = "shoot"; this.gathering = true; }
        else if (this.state === "catch") this.next = "shoot";
      }
      if (this.playing && i.pressed("Mouse2")) {
        if (this.state === "hold") this.bounce();
        else if (this.state === "dribble") { this.next = null; this.gathering = true; }
        else if (this.state === "catch") this.next = "dribble";
      }
    } else if (!this.busy.size && w.canPlayBall && !w.onFootOnly && !w.emoteKind && w.motion.grounded
      && this.court.hoops.some((h) => flat(h, p) < B.promptM && Math.abs(h.y - H.height - p.y) < B.promptUp)) {
      text = "Play basketball";
      if (i.pressed("KeyE")) { this.start(); text = ""; }
    }
    if (text !== this.prompt) { this.prompt = text; this.events.emit("activityPrompt", { text }); }
  }

  private start(): void {
    this.events.emit("modeStarted", { kind: "basketball" }); // first: whatever stops now gives the mouse back
    this.playing = true;
    this.walker.mouseSwingBlocked = true;
    this.walker.swingMode = false;
    this.input.clearTaps();
    this.streak = this.points = 0;
    this.attempt = null;
    this.board.refresh();
    this.body = { ...BODY_REST };
    this.fetch();
    this.events.emit("toast", { title: "Basketball", body: isTouchDevice() ? "Face a hoop, hold SHOOT and let go in the green." : "Face a hoop, hold the click and let go in the green. Right click dribbles. E puts the ball down." });
    this.status();
  }

  /** Puts the ball down: it drops from the hands and stays on the court. */
  private end(): void {
    if (!this.playing) return;
    if (this.state !== "loose") this.release({ x: this.vel.x * 0.5, y: 0, z: this.vel.z * 0.5 }, { x: 0, y: 0, z: 0 });
    this.playing = false;
    this.held = -1;
    this.shot = this.call = null;
    this.attempt = null;
    this.over();
    this.next = null;
    this.shotT = -1;
    this.letGo = S.lowerSec;
    this.walker.mouseSwingBlocked = false;
    this.input.clearTaps(); // a click for the ball is not a punch
    this.events.emit("modeStatus", { text: "" });
  }

  /** A ball in the hands from nowhere in particular. */
  private fetch(): void {
    this.settle();
    this.ball = newBall(this.toWorld(this.scaled(holdSpot(this.first, -0.35, this.view.pitch))));
    this.take(B.catchSec, true);
  }

  private gathering = false; // picking the dribble up as soon as the ball is at the hand

  private go(state: State): void { this.state = state; this.t = 0; }

  private bounce(): void {
    this.go("dribble");
    this.ball.v = { x: 0, y: 0, z: 0 };
    this.dribble.top = this.ball.p.y;
    this.palm = this.ball.p.y;
    this.gathering = false;
    this.next = null;
  }

  private shoot(): void {
    this.from = this.toLocal(this.ball.p);
    this.shotT = 0;
    this.next = null;
    this.held = 0;
    this.shot = this.call = null;
    this.go("shoot");
  }

  /** One frame of holding a shot. Letting go decides it; holding on to the end is as late as it gets. */
  private hold(dt: number): void {
    if (!this.input.active || !document.hasFocus()) { this.held = this.shotT = -1; this.go("hold"); return; } // a menu or another window took the button: no shot
    this.held += dt;
    if (this.input.held("Mouse0") && this.held < M.sec) return;
    const fill = Math.min(1, this.held / M.sec);
    this.shot = { fill, release: judge(fill, this.green, Math.random), age: 0 };
    this.shotZone = this.green;
    this.held = -1;
  }
  private shotZone: Zone = { from: 0, to: 0 };

  private get onFire(): boolean { return this.streak >= B.fire.streak; }
  private get ringM(): number { const h = this.court.hoops[this.lock]; return h ? flat(h, this.walker.pose) : 0; }
  private get green(): Zone { return greenZone({ dist: this.ringM, speed: Math.hypot(this.vel.x, this.vel.z), air: this.airT > P.airSec, fire: this.onFire }); }

  /** Where the ball is while playing, for the key hints and the phone buttons. */
  get ballAt(): "held" | "loose" | undefined { return !this.playing ? undefined : this.state === "loose" ? "loose" : "held"; }

  /** What the meter on the screen shows (src/ui/shotMeter.ts), null when not playing. */
  get shotView(): ShotView | null {
    if (!this.playing) return null;
    const p = this.walker.pose, h = this.court.hoops[this.lock], up = B.meterUi.midUp, held = this.held >= 0;
    return { hoop: h && this.state !== "loose" ? h : null, points: shotPoints(this.ringM), fire: this.onFire, at: this.first ? null : { x: p.x, y: p.y + up, z: p.z },
      word: held ? "" : this.call?.text ?? this.shot?.release.verdict ?? "", good: !!this.call || this.shot?.release.verdict === "Perfect",
      meter: held ? { fill: this.held / M.sec, green: this.green, done: false } : this.shot && { fill: this.shot.fill, green: this.shotZone, done: true } };
  }

  /** The hoop in front that the view is closest to, or -1. */
  private nearestHoop(): number {
    const p = this.walker.pose;
    let hoop = -1, best = Infinity;
    this.court.hoops.forEach((h, i) => {
      const far = flat(h, p), off = far < S.closeM ? 0 : Math.abs(turn(Math.atan2(h.x - p.x, h.z - p.z) - p.yaw)), front = (p.x - h.x) * Math.sin(h.yaw) + (p.z - h.z) * Math.cos(h.yaw);
      if (off < S.aimYaw && far < S.aimM && Math.abs(h.y - H.height - p.y) < B.aimUp && front > -H.ringR - H.boardGap && off + far * 0.01 < best) { best = off + far * 0.01; hoop = i; }
    });
    return hoop;
  }

  /** The ball starts coming into both hands from where it is. */
  private take(sec: number, fetched = false): void {
    this.settle();
    this.from = { ...this.ball.p };
    this.fromV = { ...this.ball.v };
    this.takeSec = sec;
    this.fetched = fetched;
    this.shotT = -1;
    this.go("catch");
  }
  private takeSec: number = B.catchSec;

  /** A shot that comes down or is picked up without going in is a miss. */
  private settle(): void {
    if (!this.attempt) return;
    this.attempt = null;
    this.over();
    this.status();
  }

  /** The end of a streak. */
  private over(): void {
    if (this.points) this.board.finish(this.points);
    this.streak = this.points = 0;
  }

  private release(v: V3, spin: V3): void {
    this.ball.v = v;
    this.ball.w = spin;
    this.ball.under = false;
    this.clock.reset();
    this.touchedAt = 0;
    this.bounced = false;
    this.deck = this.feet;
    this.go("loose");
  }

  // ---- the player's side of it, once a frame ----

  private act(dt: number): void {
    const w = this.walker, speed = Math.hypot(this.vel.x, this.vel.z), air = this.airT > P.airSec, first = this.first, yaw = this.view.yaw;
    const planted = air ? 0 : 1 - ease(P.moveFrom, P.moveTo, speed);
    this.planted += (planted - this.planted) * (1 - Math.exp(-B.ease * 1.5 * dt));
    let want: BallBody = { ...BODY_REST }, rate: number = B.ease, face: number | null = first || speed < P.moveFrom ? yaw : null;
    this.hands = [null, null];

    if (this.state === "hold" || this.state === "catch") {
      const spot = this.scaled(holdSpot(first, Math.sin(this.t * P.bobHz * Math.PI * 2) * P.bob * Math.min(1, 0.3 + speed / 3), this.view.pitch));
      let weight = 1, low = false;
      if (this.state === "catch") {
        // The hands go to the ball first, then bring it in. It keeps coming until they have it.
        const k = this.t / this.takeSec, grab = this.fetched ? 0 : this.takeSec === B.scoopSec ? P.scoopAt : P.catchAt, slow = (1 - Math.exp(-6 * this.t)) / 6;
        low = this.takeSec === B.scoopSec && k < P.scoopUp;
        const lying = { x: this.from.x + this.fromV.x * slow, y: this.from.y + (low ? 0 : this.fromV.y * slow * 0.5), z: this.from.z + this.fromV.z * slow };
        if (this.fetched) { lying.x += this.vel.x * this.t; lying.z += this.vel.z * this.t; }
        this.ball.p = mixV(lying, this.toWorld(spot), ease(grab, 1, k));
        weight = this.fetched ? ease(0, 0.6, k) : ease(0, grab, k);
        if (k >= 1) { this.go("hold"); if (this.next === "shoot" && this.input.held("Mouse0")) this.shoot(); else if (this.next === "dribble") this.bounce(); }
      } else {
        this.ball.p = this.toWorld(spot);
        this.ball.v = { x: this.vel.x, y: 0, z: this.vel.z };
      }
      if (this.state === "hold" || this.state === "catch") {
        this.hands = holdHands(this.toLocal(this.ball.p), weight);
        want = low ? { drop: P.scoopDrop, rise: 0, lean: P.scoopLean, twist: 0, nod: 0.2, low: 1 } : { drop: P.stanceDrop, rise: 0, lean: P.holdLean, twist: 0, nod: -this.view.pitch * P.gaze, low: 0 };
      }
    }
    if (this.state === "dribble") { this.bounceOn(dt, speed, air); want = { drop: P.dribbleDrop, rise: 0, lean: P.dribbleLean, twist: P.dribbleTwist, nod: -this.view.pitch * P.gaze - P.dribbleLean * 0.5, low: 0 }; }
    if (this.shotT >= 0) {
      const before = this.shotT;
      this.shotT = this.held >= 0 ? Math.min(this.shotT + dt, S.loadSec) : this.shotT + dt; // the ball waits at the set point until it is let go
      if (this.state === "shoot") {
        const off = this.shotT >= S.releaseSec;
        this.ball.p = this.toWorld(this.scaled(shotSpot(Math.min(this.shotT, S.releaseSec), first, this.unscaled(this.from))));
        if (off && before < S.releaseSec) this.letFly();
      }
      this.hands = shotHands(this.shotT, this.state === "shoot" ? this.toLocal(this.ball.p) : this.scaled(shotSpot(S.releaseSec, first, this.from)), first);
      const h = this.court.hoops[this.lock], p = w.pose;
      want = shotBody(this.shotT, h ? Math.atan2(h.y - p.y - CONFIG.student.eyeHeight, flat(h, p)) : this.view.pitch);
      rate = B.ease * 2.5;
      face = h && !first && this.ringM > S.underM ? Math.atan2(h.x - p.x, h.z - p.z) : yaw;
      if (this.shotT > S.releaseSec + S.followSec + S.lowerSec) this.shotT = -1;
    }
    if (this.state === "loose") { this.touchedAt += dt; if (this.playing) this.rebound(); }

    this.body = easeBody(this.body, want, dt, rate);
    if (!this.playing) {
      this.letGo -= dt;
      if (this.letGo <= 0 || !w.canPlayBall) { this.letGo = 0; w.ballAct = null; return; }
      const c = this.scaled(holdSpot(first, 0, this.view.pitch)), k = ease(0, S.lowerSec, this.letGo);
      this.hands = holdHands(c, k);
    }
    const grip: [number, number] = [this.hands[0]?.weight ?? 0, this.hands[1]?.weight ?? 0];
    w.ballAct = { yaw: face, pose: (pose) => ballPose(pose, this.body, this.planted, grip) };
    this.placeArms();
  }

  /** One frame of dribbling: the hand waits, meets the ball, rides it up a little and pushes it down again. */
  private bounceOn(dt: number, speed: number, air: boolean): void {
    const b = this.ball, first = this.first, at = this.toWorld({ x: D.side, y: 0, z: (first ? D.aheadFirst : D.ahead) + speed * D.aheadPerSpeed }), p = this.walker.pose;
    // The floor under the ball is the player's own, plus however the ground slopes between the two: right on a deck as well.
    const here = this.floorAt(p.x, p.z), floor = (x: number, z: number): number => this.feet + Math.max(-D.slopeM, Math.min(D.slopeM, this.floorAt(x, z) - here));
    const world: BallWorld = { floor, hoops: [] }, hand = floor(at.x, at.z) + D.handH;
    const ev: BallEvents = { touch: (_, speedIn) => this.hit("dribble", speedIn) };
    for (let n = this.clock.advance(dt); n > 0; n--) {
      dribbleHand(b, this.dribble, hand, floor(b.p.x, b.p.z), at, this.vel, this.clock.h);
      stepBall(b, world, this.clock.h, ev);
    }
    const touching = this.dribble.top !== null;
    this.palm = touching ? b.p.y : this.palm + (hand + P.handWait - this.palm) * (1 - Math.exp(-P.handRate * dt));
    const c = this.toLocal({ x: b.p.x, y: Math.max(this.palm, b.p.y), z: b.p.z });
    this.hands = [{ ...holdHands(this.scaled({ x: -0.16, y: 1.02, z: 0.3 }))[0], palm: { x: 0.5, y: -0.7, z: 0.5 }, weight: P.guard * this.planted }, dribbleHandTarget(c, ease(0, 0.12, this.t))];
    b.w = { x: Math.cos(this.view.yaw) * 4, y: 0, z: -Math.sin(this.view.yaw) * 4 };
    if (air) { this.gathering = true; } // jumping picks the ball up, ready to shoot
    if (this.gathering && (touching || b.p.y > floor(b.p.x, b.p.z) + D.gatherH || air)) this.take(B.catchSec * 0.8);
    else if (flat(b.p, at) > D.loseM) this.release({ ...b.v }, { ...b.w });
  }

  private letFly(): void {
    const b = this.ball, d = this.walker.aim.dir, h = this.court.hoops[this.lock];
    const v = h ? throwAt(b.p, h, this.shot?.release ?? { long: 0, side: 0 }) : throwAt(b.p, { x: b.p.x + d.x * S.freeM, y: b.p.y + d.y * S.freeM, z: b.p.z + d.z * S.freeM }, { long: 0, side: 0 }), yaw = Math.atan2(v.x, v.z);
    this.release(v, { x: -Math.cos(yaw) * S.spin, y: 0, z: Math.sin(yaw) * S.spin });
    if (h) this.attempt = { hoop: this.lock, points: shotPoints(this.ringM), under: flat(b.p, h) < S.underM, touched: new Set() };
  }

  /** Takes the loose ball when it comes within reach. */
  private rebound(): void {
    const b = this.ball.p, p = this.walker.pose, up = b.y - p.y;
    if (this.touchedAt < B.regrabSec || (this.shotT >= 0 && this.shotT < S.releaseSec + P.toesSec) || (!this.bounced && this.ball.v.y > 0)) return;
    if (flat(b, p) > B.grabM || up < -0.4 || up > B.grabUp) return;
    this.next = null;
    this.take(up < B.lowBall && Math.abs(this.ball.v.y) < B.scoopBelow ? B.scoopSec : B.catchSec);
  }

  // ---- the ball on its own ----

  private fly(dt: number): void {
    const b = this.ball, near = this.walker.pose;
    if (b.p.y < -500) return;
    if (!this.playing && flat(b.p, near) > B.leaveM) { b.p.y = -1000; return; }
    const world: BallWorld = { floor: this.floorAt, hoops: this.attempt?.under && b.v.y > 0 ? [] : this.court.hoops, solid: (p, r) => this.solidAt(p, r) };
    const ev: BallEvents = {
      touch: (what, speed, hoop) => {
        this.bounced = true;
        if (what === "floor") this.deck = b.p.y - R;
        if (hoop >= 0) this.attempt?.touched.add(what);
        else if (what === "floor") this.settle();
        this.hit(what, speed);
      },
      made: (hoop) => { this.hit("net", -b.v.y); if (this.attempt?.hoop === hoop) this.score(this.attempt); },
    };
    for (let n = this.clock.advance(dt); n > 0; n--) stepBall(b, world, this.clock.h, ev);
  }

  /** The way out of the walls, fences and built floors around the ball. */
  private solidAt(p: V3, r: number): Hit | null {
    const pad = B.ball.solidPad;
    if (!this.tris || Math.max(Math.abs(p.x - this.tris.at.x), Math.abs(p.y - this.tris.at.y), Math.abs(p.z - this.tris.at.z)) > pad - r * 3)
      this.tris = { at: { ...p }, solids: new SolidTris(trianglesIn(this.walker.solidMeshes, new Vector3(p.x - pad, p.y - pad, p.z - pad), new Vector3(p.x + pad, p.y + pad, p.z + pad))) };
    const out = { x: 0, y: 0, z: 0 };
    if (this.tris.solids.depth(p, { r, h: r, mid: 0 }, out) <= 0) return null;
    const depth = Math.hypot(out.x, out.y, out.z);
    return depth > 1e-5 ? { x: out.x / depth, y: out.y / depth, z: out.z / depth, depth } : null;
  }

  private hit(what: "floor" | "dribble" | "ring" | "board" | "pole" | "wall" | "net", speed: number): void {
    this.events.emit("basketballHit", { what, speed, ...this.ball.p });
  }

  private score({ points, touched }: Attempt): void {
    this.attempt = null;
    this.streak++;
    this.points += points;
    this.board.streak(this.points);
    const title = touched.size === 0 ? "Swish" : touched.has("board") ? "Off the glass" : "It dropped";
    this.call = { text: `${this.streak === B.fire.streak ? "On fire" : title} +${points}`, age: 0 };
    this.status();
  }

  private status(): void {
    const top = this.board.board[0];
    if (this.playing) this.events.emit("modeStatus", { text: `${this.points} points without a miss · Best ${this.board.best}${top ? ` · Record ${top.points} by ${top.name}` : ""}` });
  }

  // ---- drawing ----

  private frame(): { x: number; y: number; z: number; sin: number; cos: number } {
    const p = this.walker.pose, root = this.walker.avatarView.root, yaw = root.rotation.y;
    return { x: p.x, y: root.position.y, z: p.z, sin: Math.sin(yaw), cos: Math.cos(yaw) };
  }
  private toWorld(l: V3): V3 { const f = this.frame(); return { x: f.x + l.x * f.cos + l.z * f.sin, y: f.y + l.y, z: f.z - l.x * f.sin + l.z * f.cos }; }
  private toLocal(p: V3): V3 { const f = this.frame(), x = p.x - f.x, z = p.z - f.z; return { x: x * f.cos - z * f.sin, y: p.y - f.y, z: x * f.sin + z * f.cos }; }
  /** Spots are for a body of standard height; taller and shorter players hold the ball higher and lower. First person has one eye height for all. */
  private get size(): number { return this.first ? 1 : this.walker.avatarView.restScale; }
  private scaled(l: V3): V3 { const k = this.size; return { x: l.x * k, y: l.y * k, z: l.z * k }; }
  private unscaled(l: V3): V3 { const k = 1 / this.size; return { x: l.x * k, y: l.y * k, z: l.z * k }; }

  /** Lays the arms on the ball: after the walker has posed the body, every frame. */
  private placeArms(): void {
    const f = this.frame(), dir = (d: V3): Vector3 => new Vector3(d.x * f.cos + d.z * f.sin, d.y, d.z * f.cos - d.x * f.sin);
    this.hands.forEach((h, side) => {
      if (!h) return;
      const at = this.toWorld(h.wrist);
      this.walker.avatarView.reach(side as 0 | 1, new Vector3(at.x, at.y, at.z), dir(h.palm), dir(h.fingers), dir(h.pole), h.weight);
    });
  }

  private draw(dt: number): void {
    const b = this.ball, shown = b.p.y > -500, h = this.court.hoops;
    this.mesh.setEnabled(shown);
    this.shadow.setEnabled(shown);
    let near = -1;
    if (shown) h.forEach((q, i) => { if (flat(q, b.p) < H.overhang && Math.abs(q.y - b.p.y) < 2) near = i; });
    this.court.swing(dt, near, near >= 0 ? b.p : null);
    this.fire.burn(shown && this.playing && this.onFire);
    if (!shown) return;
    this.mesh.position.set(b.p.x, b.p.y, b.p.z);
    this.mesh.scaling.setAll(this.state === "catch" && this.fetched ? ease(0, 0.4, this.t / this.takeSec) : 1);
    const rate = this.state === "loose" || this.state === "dribble" ? Math.hypot(b.w.x, b.w.y, b.w.z) : 0;
    if (rate > 1e-3) {
      Quaternion.RotationAxisToRef(new Vector3(b.w.x / rate, b.w.y / rate, b.w.z / rate), rate * dt, this.spin);
      this.spin.multiplyToRef(this.mesh.rotationQuaternion!, this.mesh.rotationQuaternion!);
      this.mesh.rotationQuaternion!.normalize();
    }
    const ground = this.floorAt(b.p.x, b.p.z), deck = this.state === "loose" ? this.deck : this.feet, floor = deck > ground && deck < ground + 2 && b.p.y - R > deck - 0.1 ? deck : ground, up = Math.max(0, b.p.y - R - floor);
    this.shadow.position.set(b.p.x, floor + P.shadowUp, b.p.z);
    this.shadow.scaling.setAll(1 + up * 0.35);
    this.shadow.visibility = Math.max(0, 1 - up / P.shadowM);
  }

  dispose(): void { this.fire.dispose(); this.mesh.dispose(false, true); this.shadow.dispose(false, true); }
}
