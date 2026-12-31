import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus, GameEvents } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { writeSave, type SaveData } from "../core/save";
import { bearing, dailyCourse, holePoints, meet, SAYS, venueAt, type CourseSpot, type TargetKind } from "../modes/discGolf";
import { formatTime } from "../modes/run";
import type { V3 } from "../modes/snow";
import { beats, type DiscScore } from "../net/discBoard";
import { formatPoints, kickStandings } from "../net/kickBoard";
import { raceDay } from "../net/race";
import { ease, mixV } from "../player/ballPose";
import { DiscControl, discWorld, type DiscGround } from "../player/discControl";
import { FixedStep } from "../player/fixedStep";
import { SolidProbe } from "../player/solidProbe";
import type { Walker } from "../player/walker";
import { DiscTargets } from "../props/discTargets";
import { GolfDisc } from "../props/golfDisc";
import { deflect, stepDisc, throwDisc, type Disc, type DiscWorld } from "../sim/discPhysics";

const K = CONFIG.discGolf;

export interface DiscGolfHost extends DiscGround {
  allowed(): boolean; // on foot in the world, with nothing else going on
  talking(): boolean; // a conversation has E
  me(): string | null; // your name on the room's board, null when playing alone
  begin(): void; // tell the room a round starts now
  post(throws: readonly number[]): void; // the throws each target of a finished round took
  record(text: string): void; // tell the player about someone's new best round
}

const flat = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

/** Disc golf. E in a course's halo starts it, L or wandering off ends it. The flight is src/sim/discPhysics.ts, the rules src/modes/discGolf.ts. */
export class DiscGolf implements System {
  playing = false;
  private venue = 0; // the course being played
  private lain = 0; // seconds since a miss came to rest
  private disc: Disc = throwDisc({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 1 }, 0, 0);
  private readonly clock = new FixedStep(K.disc.hz, K.disc.maxSteps);
  private readonly shown: GolfDisc;
  private readonly targets: DiscTargets;
  private readonly world: DiscWorld;
  private readonly control: DiscControl; // the player with the disc
  private spots: CourseSpot[] = []; // the day's targets
  private day = ""; // whose targets they are
  private begunAt = 0; // performance.now() when the first one went up
  private card: number[] = []; // throws each target took
  private roomBoard: readonly DiscScore[] = [];
  private roomTop: DiscScore | null = null;
  private bettered = false; // the round just finished is your best today
  private announce = ""; // how the round went, to show over the board when it arrives
  private wait = 0; // seconds until the next target goes up, when there is none
  private hitT = -1; // seconds since the target was hit
  private kept = false; // the target has the disc
  private keptFrom: V3 = this.disc.p;
  private live = false; // this throw can still hit
  private hole = 1;
  private throws = 0; // at this target
  private score = 0;
  private said = { title: "", tone: "" as "" | "good" | "bad", left: 0 };
  private prompted = false;

  constructor(scene: Scene, private events: EventBus, private input: Input, private walker: Walker, private host: DiscGolfHost, private save: SaveData, rng: () => number = Math.random) {
    this.shown = new GolfDisc(scene);
    this.targets = new DiscTargets(scene, host.floorAt, rng);
    this.world = discWorld(host, new SolidProbe(() => walker.solidMeshes, CONFIG.basketball.ball.solidPad));
    this.control = new DiscControl(input, walker, this.shown, {
      floorAt: host.floorAt, blocked: host.blocked,
      canThrow: () => this.inRing && !!this.targets.kind && this.hitT < 0,
      mark: () => this.targets.at,
      meets: (was, p) => { const kind = this.targets.kind, met = kind && meet(kind, this.targets.at, was, p); return !!met && (met.hit || !!met.solid); },
      thrown: (from, dir) => this.letFly(from, dir),
      told: (a) => events.emit("sport", { g: "disc", hole: this.hole, a }),
    });
    events.on("modeStarted", ({ kind }) => { if (kind !== "disc") this.stop(); });
    events.on("screenChanged", ({ screen }) => { if (screen === "title") this.stop(); });
  }

  /** The ring every throw is made from: near enough to see, and not standing in it with a disc already. */
  get halo(): { x: number; z: number } | null { const tee = this.tee, d = flat(this.walker.pose, tee); return d < K.showM && !(this.playing && d <= K.ringR) ? tee : null; }
  /** The course being played, else the nearest one. */
  private get tee(): { x: number; z: number; lawn: string } { return K.venues[this.playing ? this.venue : venueAt(this.walker.pose)]!; }
  /** The lawn a round has to itself. */
  get lawn(): string | null { return this.playing ? this.tee.lawn : null; }
  /** Today's best rounds: the room's, or just your own when playing alone. */
  get board(): readonly DiscScore[] {
    if (this.host.me()) return this.roomBoard;
    const mine = this.best;
    return mine ? [{ name: "You", pts: mine.pts, sec: mine.sec }] : [];
  }
  /** The best round ever: the room's, or your own when playing alone. */
  get top(): DiscScore | null {
    if (this.host.me()) return this.roomTop;
    const d = this.save.discTop25;
    return d ? { name: "You", pts: d.pts, sec: d.sec } : null;
  }
  private get best(): SaveData["discDay"] { const d = this.save.discDay; return d?.day === raceDay(new Date()) ? d : undefined; }
  /** The room's board. record: the first of them was set just now. */
  receive(board: readonly DiscScore[], best: DiscScore | null, record: boolean): void {
    this.roomBoard = board;
    this.roomTop = best;
    const top = board[0];
    if (record && top) this.host.record(`${top.name} set today's best round of disc golf: ${formatPoints(top.pts)} points in ${formatTime(top.sec)}`);
    if (!this.announce) return;
    const went = this.announce;
    this.announce = "";
    this.events.emit("toast", { title: "Disc golf today", body: `${went}\n` + kickStandings(board, this.host.me()).map((e) => `${e.rank}. ${e.name}  ${formatPoints(e.pts)} in ${formatTime(e.sec)}`).join("\n") });
  }
  /** The target that is up and its number, for the discs of other players at the same one. */
  get showing(): { id: number; targets: DiscTargets } | null { return this.playing && this.targets.kind ? { id: this.venue * 100 + this.hole, targets: this.targets } : null; }
  /** The target to throw at, for the light over it. */
  get target(): { x: number; z: number } | null { return this.playing && this.targets.kind && this.hitT < 0 ? this.targets.at : null; }

  private stop(): void {
    if (!this.playing) return;
    this.playing = false;
    this.control.stop();
    this.shown.hide();
    this.targets.hide();
    this.prompt("");
    this.events.emit("discView", { view: null });
    this.events.emit("sport", { g: "off" });
  }

  private prompt(text: string): void {
    if (!text && !this.prompted) return;
    this.prompted = !!text;
    this.events.emit("activityPrompt", { text });
  }

  update(dt: number): void {
    const w = this.walker, p = w.pose, free = this.host.allowed() && w.canPlayBall && !w.meteorAiming();
    if (!this.playing) {
      const here = free && !w.inGame() && !w.emoteKind && w.motion.grounded && !this.host.talking() && flat(p, this.tee) <= K.halo.radius;
      this.prompt(here ? "Play disc golf" : "");
      if (here && this.input.pressed("KeyE")) this.start();
      return;
    }
    const off = flat(p, this.tee) > K.spawn.farM + K.leaveM;
    if (off) this.events.emit("toast", { title: "Out of bounds", body: "The disc has gone back to the tee. It knows the way." });
    if (off || !free || w.swingMode || this.input.pressed("KeyL")) return this.stop();
    if (dt <= 0) return;
    this.said.left -= dt;
    this.keys(dt);
    this.course(dt);
    if (!this.playing) return; // that was the last target
    if (this.away) this.fly(dt);
    this.control.act(dt);
    this.draw();
    this.show();
  }

  private start(): void {
    const w = this.walker;
    this.events.emit("modeStarted", { kind: "disc" }); // first: whatever stops now gives the mouse back
    this.venue = venueAt(w.pose);
    this.playing = true;
    this.prompt("");
    this.control.start();
    this.hole = 1;
    this.throws = this.score = this.wait = 0;
    this.day = raceDay(new Date());
    this.spots = dailyCourse(this.day, this.venue);
    this.card = [];
    this.announce = "";
    this.hitT = -1;
    this.live = this.kept = false;
    this.said.left = 0;
    this.fetch(true);
    this.events.emit("toast", { title: "Disc golf", body: "Hold to build power, let go to throw. Push left or right while you hold to curve it. The disc comes back by itself. Everyone gets the same nine targets today: fewer throws score more, and the quicker round wins a tie." });
  }

  private get away(): boolean { return this.control.arm.state === "away"; }

  // ---- the course ----

  /** Puts up targets, and takes them down after a hit. */
  private course(dt: number): void {
    if (this.hitT >= 0) {
      this.hitT += dt;
      if (this.hitT > K.hitSec - K.goSec) this.targets.leave();
      if (this.hitT > K.hitSec) this.next();
    } else if (!this.targets.kind && (this.wait -= dt) <= 0) this.place();
    this.targets.update(dt, this.away ? { p: this.disc.p, v: this.disc.v, flying: this.live && this.disc.state === "air" } : null);
  }

  private place(): void {
    const spot = this.spots[this.hole - 1]!;
    if (this.hole === 1) { this.begunAt = performance.now(); this.host.begin(); }
    this.targets.show(spot.kind, spot);
    this.tell("pop", 1, this.targets.at);
  }

  private next(): void {
    this.hitT = -1;
    this.targets.hide();
    this.throws = this.wait = 0;
    this.live = false;
    if (this.hole >= K.round) {
      this.tell(this.bettered ? "best" : "round", 1, this.walker.pose);
      return this.stop();
    }
    this.hole++;
    if (this.away) this.fetch();
    this.kept = false;
  }

  /** The last target is down: the clock stops here. */
  private finish(): void {
    const sec = (performance.now() - this.begunAt) / 1000, best = this.best, mine = { pts: this.score, sec }, throws = this.card.reduce((a, b) => a + b, 0);
    this.bettered = beats(mine, best);
    if (this.bettered && this.day === raceDay(new Date())) { this.save.discDay = { day: this.day, ...mine }; writeSave(this.save); }
    if (beats(mine, this.save.discTop25)) { this.save.discTop25 = mine; writeSave(this.save); this.events.emit("earn", { kind: "best" }); }
    this.events.emit("toast", { title: this.bettered ? "Your best round today" : "Round over", body: `${this.score} points, ${throws} throws, ${formatTime(sec)}.${this.bettered ? "" : ` Your best today is ${best!.pts} in ${formatTime(best!.sec)}.`}${this.host.me() ? "" : " Join a room to post scores."}` });
    if (this.host.me()) this.announce = `You: ${this.score} in ${formatTime(sec)}, ${throws} throws`;
    this.host.post(this.card);
  }

  private hit(kind: TargetKind): void {
    const got = holePoints(dailyCourse(this.day)[this.hole - 1]!, this.throws), ace = this.throws === 1;
    this.live = false;
    this.hitT = 0;
    this.events.emit("sport", { g: "disc", hole: this.hole, a: "hit", p: { ...this.disc.p }, v: { ...this.disc.v } });
    this.score += got;
    this.card.push(this.throws);
    if (this.hole >= K.round) this.finish();
    this.tell(kind, Math.hypot(this.disc.v.x, this.disc.v.y, this.disc.v.z), this.disc.p);
    this.targets.touch(this.disc.v, true);
    if (kind !== "donut") this.shown.endTrail(); // the donut is flown through
    if (kind === "basket" || kind === "catcher") { this.kept = true; this.keptFrom = { ...this.disc.p }; this.disc.state = "rest"; }
    this.said = { title: `${ace ? SAYS[kind].ace : SAYS[kind].hit} +${got}`, tone: "good", left: K.hitSec };
    this.walker.playEmote("cheer");
  }

  // ---- what the player asks for ----

  private keys(dt: number): void {
    const act = this.input.pressed("KeyE"), loose = this.away && this.control.arm.thrownT > K.regrabSec && this.hitT < 0; // nothing else gets E during a round
    if (loose && !this.live) this.lain += dt;
    if (loose && (act || this.lain > K.back.waitSec)) return this.fetch();
    this.control.keys(dt);
  }

  /** The disc flies back to the hand from wherever it is, or pops up in it. */
  private fetch(pop = false): void {
    this.shown.endTrail();
    this.live = false;
    this.walker.drive = null;
    this.control.arm.take({ at: { ...this.disc.p }, hand: this.walker.pose.yaw + K.pose.hold.hand, up: { ...this.disc.n } }, pop);
    this.events.emit("sport", { g: "disc", hole: this.hole, a: "take", ...(pop ? { pop } : {}) });
  }

  private get inRing(): boolean { return flat(this.walker.pose, this.tee) <= K.ringR; }

  private letFly(p: V3, dir: V3): void {
    const { arm, tilt } = this.control;
    this.disc = { ...throwDisc(p, dir, arm.power, arm.lean), turn: arm.held.hand };
    this.events.emit("sport", { g: "disc", hole: this.hole, a: "fly", p: { ...p }, dir, power: arm.power, tilt, age: this.targets.age });
    this.throws++;
    this.lain = 0;
    this.live = true;
    this.clock.reset();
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
    const ev = { touch: (what: "ground" | "wall", speed: number) => { this.shown.endTrail(); this.tell(what, speed, d.p); } };
    for (let n = this.clock.advance(dt); n > 0 && !this.kept; n--) {
      const was = { ...d.p };
      stepDisc(d, this.world, this.clock.h, ev);
      if (!kind || d.state === "rest") continue;
      const { hit, solid } = meet(kind, this.targets.at, was, d.p);
      const v = { ...d.v }, bang = solid ? deflect(d, solid, K.disc.ground.wall) : 0;
      if (hit && this.live) this.hit(kind);
      else if (bang > 1 && this.hitT < 0) { this.shown.endTrail(); this.targets.touch(v, false); this.tell("wall", bang, d.p); }
    }
    const who = d.state === "rest" ? null : this.host.blocked(d.p, K.disc.r, true); // off whoever is walking by, softly
    if (who) deflect(d, who, 0.1);
    if (this.live && (d.state === "rest" || this.control.arm.t > K.liveSec || d.p.y < this.host.floorAt(d.p.x, d.p.z) - 5)) this.missed();
  }

  private missed(): void {
    this.live = false;
    this.disc.state = "rest";
    const m = Math.round(flat(this.disc.p, this.targets.at));
    this.said = { title: m <= 2 ? "So close" : `${m} m off`, tone: "bad", left: K.saySec };
  }

  private tell(what: GameEvents["discGolf"]["what"], speed: number, at: V3): void { this.events.emit("discGolf", { what, speed, x: at.x, y: at.y, z: at.z }); }

  // ---- drawing ----

  private draw(): void {
    const d = this.disc;
    if (this.away) this.shown.show(d.p, d.n, d.turn, this.host.floorAt(d.p.x, d.p.z)); else this.control.arm.draw(this.shown, this.host.floorAt);
  }

  private show(): void {
    const kind = this.targets.kind, said = this.said.left > 0 && this.control.power === null, at = this.targets.at, p = this.walker.pose, way = kind ? bearing(p.yaw, p, at) : "";
    const where = !this.inRing && this.control.arm.state === "hold" ? "Throw from the gold ring" : !kind ? "Next target coming up" : this.hitT >= 0 ? SAYS[kind].name : `${SAYS[kind].name}, ${Math.round(flat(p, at))}\u00a0m${way && `\u00a0${way}`}`;
    this.events.emit("discView", { view: {
      title: said ? this.said.title : where, tone: said ? this.said.tone : "", power: this.control.power, tilt: this.control.power === null ? 0 : this.control.tilt,
      score: this.score, best: this.best?.pts ?? 0,
      text: `Target ${this.hole}/${K.round} · Throw ${this.throws + (this.hitT >= 0 || (this.away && this.live) ? 0 : 1)}`,
    } });
  }

  dispose(): void { this.stop(); this.shown.dispose(); this.targets.dispose(); }
}
