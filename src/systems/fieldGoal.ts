import { Ray, Vector3, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus, GameEvents } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { writeSave, type SaveData } from "../core/save";
import { bounceOff, callOf, ENDS, goalYaw, kickDistance, kickPoints, kickVelocity, launch, needleAt, onField, ringOf, stackOf, stepFlight, sweepRate, teeProblem, toLocal, toWorld, yards, zoneHalf, type End, type Flight, type KickView, type Spot } from "../modes/kick";
import { formatPoints, scoreKick, type Kick, type KickScore } from "../net/kickBoard";
import { raceWeek } from "../net/race";
import type { Walker } from "../player/walker";
import { Football } from "../props/football";
import { hitNormal } from "../world/packedMesh";

const K = CONFIG.fieldGoal;
const MOVE = ["KeyW", "KeyA", "KeyS", "KeyD"];

export interface FieldGoalHost {
  allowed(): boolean; // on foot in the world, with nothing else going on
  talking(): boolean; // a conversation has E
  upright(): boolean; // on a phone held upright
  floorAt(x: number, z: number): number; // top of the ground or whatever is built on it
  me(): string | null; // your name in the room, null when playing alone
  post(kick: Kick): void; // for the room's board
  begin(): void; // a new visit, for the room's record
}

// walk: free to move, E or a click tees up here. back: stepping back from the ball. aim: the needle sweeps, E or a click kicks. run: the run up. flight: until the call.
type Phase = "off" | "walk" | "back" | "aim" | "run" | "flight";

/** Field goals at FirstBank Stadium. E in the halo in front of either posts starts it, L or leaving the field ends it. */
export class FieldGoal implements System {
  private phase: Phase = "off";
  private end: End = 1;
  private floor = 0; // height of the turf
  private tee: Spot | null = null; // where the ball stands, or was last kicked from
  private stoodAt: Spot | null = null; // where the last kick left the player: E near here tees up the same kick again
  private t = 0; // seconds into the phase
  private needle = -1;
  private sweeps = 0;
  private upright = false; // held still from the kick to the call
  private ball: Flight | null = null;
  private ballSec = 0;
  private greens = 0; // in a row
  private score = 0; // this visit
  private kicks = 0;
  private roomBoard: readonly KickScore[] = [];
  private roomTop: KickScore | null = null;
  private said = { title: "", tone: "" as KickView["tone"], left: 0, record: false }; // the last call, for a few seconds
  private prompted = false;
  private readonly football: Football;

  constructor(private scene: Scene, private events: EventBus, private input: Input, private walker: Walker, private host: FieldGoalHost, private save: SaveData) {
    this.football = new Football(scene);
    events.on("modeStarted", ({ kind }) => { if (kind !== "kick") this.stop(); });
    events.on("screenChanged", ({ screen }) => { if (screen === "title") this.stop(false); }); // the title screen covers the final score
  }

  /** The best visits of the week: the room's board, or just your own when playing alone. */
  get board(): readonly KickScore[] {
    if (this.host.me()) return this.roomBoard;
    return this.alone ? [{ name: "You", pts: this.alone }] : [];
  }
  /** The most points ever made in one visit: in this room, or your own when playing alone. */
  get top(): KickScore | null {
    if (this.host.me()) return this.roomTop;
    return this.save.bestKickScore ? { name: "You", pts: this.save.bestKickScore } : null;
  }
  receive(board: readonly KickScore[], top: KickScore | null): void { this.roomBoard = board; this.roomTop = top; }
  private get alone(): number { const w = this.save.kickWeek; return w?.week === raceWeek(new Date()) ? w.pts : 0; }

  /** E or a click. Both are always taken, so neither waits for the next phase. */
  private act(): boolean {
    const key = this.input.pressed("KeyE"), click = this.input.pressed("Mouse0");
    return key || click;
  }

  /** The halo in front of one end's posts, while nobody is kicking and the player is close enough to see it. */
  halo(end: End): Spot | null {
    const at = toWorld(end, { x: 0, z: -K.haloM }), p = this.walker.pose;
    return this.phase === "off" && Math.hypot(p.x - at.x, p.z - at.z) < K.showM ? at : null;
  }

  private stop(report = true): void {
    if (this.phase === "off") return;
    if (report && this.kicks) this.report();
    this.phase = "off";
    this.walker.drive = this.walker.gaze = null;
    this.walker.mouseSwingBlocked = false;
    this.tee = this.stoodAt = this.ball = null;
    this.said.left = 0;
    this.football.hide();
    this.prompt("");
    this.events.emit("kickView", { view: null });
  }

  private report(): void {
    const { top, score } = this, mine = !!top && top.name === (this.host.me() ?? "You") && top.pts === score;
    const line = mine ? "\nNew top score ever!" : top ? `\nTop score ever: ${top.name}, ${formatPoints(top.pts)}` : "";
    this.events.emit("toast", { title: `Field goals, ${this.kicks} ${this.kicks === 1 ? "kick" : "kicks"}`, body: `Final score: ${formatPoints(score)}${line}` });
  }

  get playing(): boolean { return this.phase !== "off"; }

  /** Esc leaves the game before it pauses anything. */
  escape(): boolean {
    const on = this.phase !== "off";
    this.stop();
    return on;
  }

  private prompt(text: string): void {
    if (!text && !this.prompted) return;
    this.prompted = !!text;
    this.events.emit("activityPrompt", { text });
  }

  update(dt: number): void {
    const w = this.walker, free = this.host.allowed() && !this.host.talking();
    if (this.phase === "off") {
      const p = w.pose;
      const end = free && w.canSit ? ENDS.find((e) => { const at = this.halo(e); return at && Math.hypot(p.x - at.x, p.z - at.z) <= K.halo.radius; }) : undefined;
      this.prompt(end ? "Kick field goals" : "");
      if (!end || !this.input.pressed("KeyE")) return;
      this.events.emit("modeStarted", { kind: "kick" });
      this.walker.mouseSwingBlocked = true; // clicks kick the ball
      this.input.pressed("Mouse0");
      this.score = this.kicks = 0;
      this.host.begin();
      const post = toWorld(end, { x: 0, z: 0 });
      this.end = end;
      this.floor = p.y; // standing on it
      this.football.frame(post.x, this.floor, post.z, goalYaw(end));
      this.phase = "walk";
      this.teeUp(toLocal(end, p));
      return;
    }
    const me = toLocal(this.end, w.pose);
    if (!this.host.allowed() || this.input.pressed("KeyL") || !onField(me, K.leaveM)) return this.stop();
    this.t += dt;
    this.said.left -= dt;
    if (this.phase !== "run" && this.phase !== "flight") this.upright = this.host.upright();
    if (this.phase === "walk") this.walk(me);
    else {
      this.prompt("");
      const kick = this.act(); // nothing else gets E while the ball is teed
      if (this.phase === "back") this.stepBack(me);
      else if (this.phase === "aim") this.aim(kick, dt);
      else if (this.phase === "run") this.runUp(me, dt);
    }
    this.fly(dt);
    this.show(me);
  }

  /** Free to walk anywhere: E puts the ball down here, or back where it was when the player has not moved since the kick. */
  private walk(me: Spot): void {
    if (this.stoodAt && Math.hypot(me.x - this.stoodAt.x, me.z - this.stoodAt.z) > K.retryM) this.stoodAt = null;
    const spot = this.nextSpot(me), problem = teeProblem(spot);
    this.prompt(problem || (this.stoodAt ? "Same kick again" : `Tee up from ${yards(kickDistance(spot))} yards, up to ${formatPoints(kickPoints(kickDistance(spot), "perfect", this.greens))} points`));
    if (!this.host.talking() && this.act() && this.walker.canSit) this.teeUp(me);
  }

  private nextSpot(me: Spot): Spot {
    if (this.stoodAt && this.tee) return this.tee;
    const d = kickDistance(me) || 1;
    return { x: me.x - (me.x / d) * K.teeAhead, z: me.z - (me.z / d) * K.teeAhead };
  }

  private teeUp(me: Spot): void {
    const spot = this.nextSpot(me);
    if (teeProblem(spot)) return;
    this.tee = spot;
    this.stoodAt = this.ball = null;
    this.said.left = 0;
    this.football.place(spot);
    this.walker.finishEmote(0);
    this.sweeps = 0;
    this.needle = needleAt(0);
    this.to("back");
  }

  private to(phase: Phase): void { this.phase = phase; this.t = 0; }

  /** A place beside the ball, seen by someone facing the middle of the goal: back and left of it, meters. */
  private beside(back: number, left: number): Spot {
    const b = this.tee!, d = kickDistance(b), fx = -b.x / d, fz = -b.z / d;
    return { x: b.x - fx * back - fz * left, z: b.z - fz * back + fx * left };
  }
  /** World yaw of a local direction. */
  private yawOf(x: number, z: number): number { return goalYaw(this.end) + Math.atan2(x, z); }

  /** Send the player at a local velocity, facing a world yaw. */
  private drive(vx: number, vz: number, face: number): void {
    const o = toWorld(this.end, { x: 0, z: 0 }), v = toWorld(this.end, { x: vx, z: vz });
    this.walker.drive = { vx: v.x - o.x, vz: v.z - o.z, face };
  }

  private stepBack(me: Spot): void {
    const b = this.tee!, to = this.beside(K.stance.back, K.stance.side), dx = to.x - me.x, dz = to.z - me.z, d = Math.hypot(dx, dz);
    const face = this.yawOf(-b.x, -b.z), v = Math.min(K.stepSpeed, d * K.steerRate) / (d || 1);
    this.drive(dx * v, dz * v, face);
    if (!this.walker.reduceMotion) this.walker.gaze = { yaw: face, pitch: K.gazeRestPitch, rate: K.gazeRate };
    if (d > 0.08 && this.t < K.stepMaxSec) return; // blocked: kick from wherever we got to
    this.drive(0, 0, this.yawOf(b.x - me.x, b.z - me.z));
    this.walker.gaze = null;
    this.to("aim");
  }

  private aim(kick: boolean, dt: number): void {
    if (kick) return this.to("run"); // the needle stays where the player saw it
    if (MOVE.some((k) => this.input.held(k))) { // walked off: pick the ball up
      this.walker.drive = null;
      this.football.hide();
      return this.to("walk");
    }
    this.sweeps += sweepRate(kickDistance(this.tee!)) * dt;
    this.needle = needleAt(this.sweeps);
  }

  /** Accelerate to the plant beside the ball, swing through it, and skip on a little. */
  private runUp(me: Spot, dt: number): void {
    const b = this.tee!, from = this.beside(K.stance.back, K.stance.side), to = this.beside(K.plant.back, K.plant.side), swing = CONFIG.emotes.kick.contactSec;
    const k = Math.min(1, this.t / K.runSec), s = k ** K.runPower, v = (K.runPower * k ** (K.runPower - 1)) / K.runSec;
    const dx = to.x - from.x, dz = to.z - from.z, swinging = this.t > K.runSec - swing;
    this.drive(dx * v + (from.x + dx * s - me.x) * K.steerRate, dz * v + (from.z + dz * s - me.z) * K.steerRate, swinging ? this.yawOf(-b.x, -b.z) : this.yawOf(dx, dz));
    if (swinging && this.t - dt <= K.runSec - swing) this.walker.playEmote("kick");
    if (this.t < K.runSec) return;
    this.ball = launch(b, kickVelocity(b, this.needle, zoneHalf(kickDistance(b), this.upright)));
    this.ballSec = 0;
    this.tell("kick", Math.hypot(this.ball.v.x, this.ball.v.y, this.ball.v.z));
    this.to("flight");
  }

  private fly(dt: number): void {
    const f = this.ball;
    if (!f) return;
    if (this.phase === "flight") this.follow(f);
    if (f.rest || this.ballSec > K.liveSec) return;
    this.ballSec += dt;
    const inside = onField(f.p), at = toWorld(this.end, f.p), ground = inside ? 0 : this.host.floorAt(at.x, at.z) - this.floor;
    const floor = ground > f.p.y + K.ball.halfLength ? -Infinity : ground; // the ray below meets walls and stands
    let next = f;
    const steps = Math.ceil(dt / K.stepSec);
    for (let i = 0; i < steps; i++) next = stepFlight(next, dt / steps, floor, Math.random);
    if (!inside || !onField(next.p)) next = this.hitWall(f, next);
    this.ball = next;
    this.football.show(next, floor);
    if (next.hits > f.hits) this.tell(next.doink === "bar" ? "bar" : "post", next.hitSpeed);
    if (next.result && !f.result) this.call(next);
  }

  /** Bounce off the stands, the walls and the boards behind the posts. */
  private hitWall(f: Flight, next: Flight): Flight {
    const world = (p: Flight["p"]): Vector3 => { const s = toWorld(this.end, p); return new Vector3(s.x, this.floor + p.y, s.z); };
    const from = world(f.p), to = world(next.p);
    if (Vector3.DistanceSquared(from, to) < 1e-8) return next;
    const hit = this.scene.pickWithRay(Ray.CreateNewFromTo(from, to), (m) => m !== this.walker.body && m.isEnabled() && m.checkCollisions && m.isPickable);
    const n = hit?.hit ? hitNormal(hit) : null;
    if (!n) return next;
    const o = toWorld(this.end, { x: 0, z: 0 }), l = toLocal(this.end, { x: o.x + n.x, z: o.z + n.z });
    const facing = l.x * next.v.x + n.y * next.v.y + l.z * next.v.z > 0 ? -1 : 1; // either side of a thin wall
    return { ...next, p: f.p, v: bounceOff(next.v, { x: l.x * facing, y: n.y * facing, z: l.z * facing }, K.bounce.turf), spinRate: next.spinRate * -K.bounce.turf };
  }

  /** The kicker skips on, and the camera watches the ball. */
  private follow(f: Flight): void {
    const w = this.walker, me = toLocal(this.end, w.pose), b = this.tee!;
    if (this.t < K.followSec) {
      const d = kickDistance(b), v = (Math.hypot(K.stance.back, K.stance.side) * K.runPower / K.runSec) * Math.exp(-K.followDrag * this.t);
      this.drive((-b.x / d) * v, (-b.z / d) * v, this.yawOf(-b.x, -b.z));
    } else w.drive = null;
    if (w.reduceMotion) return;
    const dx = f.p.x - me.x, dz = f.p.z - me.z, up = Math.atan2(f.p.y - CONFIG.student.eyeHeight, Math.hypot(dx, dz));
    if (dz > 1) w.gaze = { yaw: this.yawOf(dx, dz), pitch: Math.min(K.gazeMaxPitch, Math.max(K.gazeRestPitch, up)), rate: K.gazeRate };
  }

  /** For the sounds. */
  private tell(what: GameEvents["fieldGoal"]["what"], speed: number): void {
    const p = this.ball!.p, at = toWorld(this.end, p);
    this.events.emit("fieldGoal", { what, speed, x: at.x, y: this.floor + p.y, z: at.z });
  }

  private call(f: Flight): void {
    const w = this.walker, dist = kickDistance(this.tee!), yd = yards(dist), good = f.result === "good";
    const kick: Kick = { end: this.end, ...this.tee!, needle: this.needle, ...(this.upright ? { upright: true } : {}) }, { pts, greens } = scoreKick(kick, this.greens), ring = good ? ringOf(this.needle, zoneHalf(dist, this.upright)) : null;
    this.greens = greens;
    this.said = { title: ring ? `${ring === "perfect" ? "PERFECT" : "GOOD"}! +${formatPoints(pts)}` : callOf(f, yd), tone: ring ?? "bad", left: K.resultSec, record: false };
    if (good && yd > (this.save.longestKickYd ?? 0)) { this.save.longestKickYd = yd; this.said.record = true; }
    this.kicks++;
    this.score += pts;
    if (pts) this.save.kickWeek = { week: raceWeek(new Date()), pts: Math.max(this.score, this.alone) };
    this.save.bestKickScore = Math.max(this.score, this.save.bestKickScore ?? 0);
    if (good) writeSave(this.save);
    this.host.post(kick); // misses too: they end the room's count of greens
    w.drive = w.gaze = null;
    w.finishEmote(0);
    if (good) w.playEmote(ring === "perfect" ? "dance" : "cheer");
    this.tell(ring === "perfect" ? "perfect" : good ? "good" : "noGood", Math.hypot(f.v.x, f.v.y, f.v.z));
    this.stoodAt = toLocal(this.end, w.pose);
    this.to("walk");
  }

  private show(me: Spot): void {
    const teed = this.phase !== "walk", spot = teed ? this.tee! : this.nextSpot(me), dist = kickDistance(spot), zone = zoneHalf(dist, this.upright);
    const said = !teed && this.said.left > 0, kicked = teed && this.phase !== "back" && this.phase !== "aim";
    this.events.emit("kickView", { view: {
      needle: this.phase === "walk" ? 0 : this.needle, zone, meter: teed, live: this.phase === "aim",
      pick: !teed && !teeProblem(spot) && this.walker.canSit && !this.host.talking(),
      title: said ? this.said.title : `${yards(dist)} yards`, tone: said ? this.said.tone : kicked ? ringOf(this.needle, zone) ?? "bad" : "",
      hint: teed ? "" : said && this.said.record ? `Longest yet, ${this.save.longestKickYd} yards` : "Walk back for more points",
      score: this.score, best: this.save.bestKickScore ?? 0,
      text: this.greens ? `${this.greens === 1 ? "1 green" : `${this.greens} greens`} in a row, x${stackOf(this.greens)}` : `${this.kicks} ${this.kicks === 1 ? "kick" : "kicks"}`,
    } });
  }

  dispose(): void { this.stop(); this.football.dispose(); }
}
