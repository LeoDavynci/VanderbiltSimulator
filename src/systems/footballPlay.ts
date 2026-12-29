// One football game on the field: steps the match, draws it, moves the camera and feeds the screen, the stands and the sounds. It draws whatever the match holds, so it does not matter who steps it.
import { Vector3, type Scene, type UniversalCamera } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import { attacks, kickYards } from "../modes/footballRules";
import { kickDistance, needleAt, sweepRate, zoneHalf } from "../modes/kick";
import { FixedStep } from "../player/fixedStep";
import { FootballBodies, bodyOf } from "../sim/footballBodies";
import { FootballMatch } from "../sim/footballMatch";
import { other, RECEIVERS, YARD, type Difficulty, type GameState, type MatchEvent, type Pad, type PlaySim, type Ruling, type Side } from "../sim/footballTypes";
import { eyeOf, FIELD_M, FIELD_YAW, groundWorld, lookRig, moveRig, newRig, onScreen, POSTS_M, shotOf, steer, toGround, toPlay, turned, type Eye, type Flat, type Ground, type Heading, type Point, type ViewNow } from "../sim/footballView";
import type { FootballHud, Teams } from "../ui/footballHud";
import { ANNOUNCER, overtimeLine, quarterText, resultLine, resultView, scoreLine, timeoutLine, type HintId, type ResultView } from "../ui/footballText";
import { gameRoster } from "../../shared/secTeams";
import type { FootballSideline } from "../world/footballSideline";
import { crowdTension, type FootballAudio } from "./footballAudio";
import { FootballBoard } from "./footballBoard";
import type { FootballCrowd } from "./footballCrowd";
import { FootballField, puntAt } from "./footballField";
import { FootballKeys, type KeySource, type KeysNow } from "./footballKeys";
import { FootballMarks, jobShape, playShape } from "./footballMarks";
import { FootballPlayers } from "./footballPlayers";

const F = CONFIG.football, G = F.game, V = F.view, TURF = CONFIG.fieldGoal.turfY, BALL_R = CONFIG.fieldGoal.ball.radius, KICK = F.match.kick;
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const FAR: Point = { x: 0, y: -1e4, z: 0 }; // no ball for anyone to reach for
type Announce = keyof typeof ANNOUNCER;
/** The calls the stadium announcer has something to say about. The rest would be too much talking. */
const SAID: ReadonlySet<Ruling["call"]> = new Set<Ruling["call"]>(["touchdown", "twoPoint", "tryFailed", "fieldGoal", "missed", "safety", "interception", "fumble", "downs", "punt"]);

export interface PlayWorld {
  readonly scene: Scene; readonly events: EventBus; readonly camera: UniversalCamera; readonly hud: FootballHud;
  readonly crowd: FootballCrowd; readonly sideline: FootballSideline; readonly audio: FootballAudio;
  readonly floorAt: (x: number, z: number) => number;
  readonly night: () => number; // how dark it is, 0 to 1
  readonly calm: () => boolean; // "Reduce camera motion"
}
export interface GameSetup { readonly teams: Teams; readonly you: Side; readonly difficulty: Difficulty; readonly seed: number }

/** The kick going on: where from, and who saw to it. t: seconds from the ball leaving the tee, below 0 in the run up, null before that. */
interface KickNow { readonly state: GameState; readonly heading: Heading; readonly spot: Flat; readonly tee: Flat; readonly look: number; sweeps: number; needle: number; t: number | null; y: number; good: boolean | null }
interface PuntNow { readonly from: Ground; readonly to: Ground; readonly side: Side; t: number }

export class FootballPlay {
  readonly match: FootballMatch;
  readonly keys = new FootballKeys();
  private readonly you: Side;
  private readonly bodies = new FootballBodies();
  private readonly players: FootballPlayers;
  private readonly field: FootballField;
  private readonly marks: FootballMarks;
  private readonly board: FootballBoard;
  private readonly clock = new FixedStep(G.stepHz, G.maxSteps);
  private readonly rig = newRig();
  private readonly ballWas = { x: 0, y: 0, z: 0 };
  private readonly ball = { x: 0, y: 0, z: 0 }; // where it is drawn, in the world
  private cut = true; // the camera is there at once this frame
  private phaseT = 0;
  private free = false; // after a whistle: they are on their way to the next line up
  private fresh = false; // the next quarter has begun, so they change ends once this moment is over
  private kick: KickNow | null = null;
  private punt: PuntNow | null = null;
  private happy: Side | null = null; // who has something to celebrate
  private skipped: Ruling[] | null = null; // the plays of a drive played out at once
  private note: { view: ResultView; left: number } | null = null;
  private say: { line: Announce; left: number } | null = null;
  private moment: { title: string; sub: string; left: number } | null = null;
  private mood = 0.5; // of the stands, 0 to 1
  private buzz = 0; // what just happened, for or against them
  private overT = 0;
  private aspect = 16 / 9; private w = 1; private h = 1;
  private readonly at = new Vector3();

  constructor(private readonly world: PlayWorld, readonly setup: GameSetup, through: ConstructorParameters<typeof FootballField>[2]) {
    const { teams, you, difficulty, seed } = setup, rosters = [gameRoster(teams[0].id), gameRoster(teams[1].id)] as const;
    this.you = you;
    this.match = new FootballMatch({ teams: [teams[0].id, teams[1].id], rosters, difficulty, human: [you === 0, you === 1], seed });
    this.players = new FootballPlayers(world.scene, teams, rosters);
    this.field = new FootballField(world.scene, world.floorAt, through);
    this.marks = new FootballMarks(world.scene);
    this.board = new FootballBoard(world.scene, teams);
    world.crowd.show(teams[0].home, teams[1].away);
    world.sideline.show(teams[0].home, teams[1].away);
    this.bodies.place(this.match.state);
    this.announce("welcome");
    this.showMoment(quarterText(1), `${teams[this.match.state.offense].name} ball`);
  }

  /** Seconds the final score has been up for, 0 while the game is on. */
  get overFor(): number { return this.overT; }

  /** The mouse looks around a little, except while it is on its way to a card. */
  look(dx: number, dy: number): void { if (this.match.phase === "play") lookRig(this.rig, dx * V.look.sensitivity, dy * V.look.sensitivity); }

  /** One frame. */
  update(dt: number, keys: KeySource): void {
    this.readKeys(dt, keys);
    this.advance(dt);
    this.place(dt);
    this.film(dt);
    this.show(dt);
  }

  /** Which way the play goes: the one that just ended until they head for the next, then that one. */
  private get heading(): Heading { const m = this.match; return m.phase === "call" || (m.phase === "result" && this.free) ? attacks(m.state) : m.heading; }
  private get attack(): boolean { return this.match.state.offense === this.you; }

  // Keys and steps

  private readKeys(dt: number, keys: KeySource): void {
    const m = this.match, play = m.play, attack = play && m.phase === "play" ? play.setup.offense === this.you : this.attack;
    const on: KeysNow["on"] = m.phase === "call" ? "call" : m.phase === "kick" ? (this.kick?.t == null ? "kick" : "rest") : m.phase === "play" && play ? (play.phase === "set" ? "set" : "live") : "rest";
    const ready = !!play && (this.phaseT > G.snapWaitSec || this.bodies.settled(play));
    const passing = !!play && attack && play.phase === "live" && play.ball.held === 0 && play.players[0]!.z <= play.setup.on * YARD;
    this.keys.read(keys, { on, attack, passing, ready, cards: m.cards(this.you).length, needle: this.kick?.needle ?? 0 }, (r, f) => steer(r, f, this.rig.yaw, this.heading), dt);
  }

  private advance(dt: number): void {
    const m = this.match;
    this.phaseT += dt;
    if (m.skipping) { this.step(this.clock.h, null); return; } // a long one is worked through over a few frames
    this.runKick(dt);
    for (let n = this.clock.advance(dt); n > 0; n--) this.step(this.clock.h, this.keys.take());
  }

  private step(h: number, pad: Pad | null): void {
    const m = this.match, play = m.play, offense = m.state.offense, timeouts = m.state.timeouts, late = m.playClock <= h;
    this.bodies.remember(play);
    if (play) Object.assign(this.ballWas, { x: play.ball.x, y: play.ball.y, z: play.ball.z });
    if (pad && this.kick && offense === this.you && m.phase === "kick" && this.kick.t !== null) pad = { ...pad, needle: this.kick.t >= 0 || late ? this.kick.needle : null };
    if (pad?.skip && offense !== this.you && m.phase !== "over") this.skipped = []; // it may all be done within this one step
    m.step(h, this.you ? [null, pad] : [pad, null]);
    for (const e of m.drain()) this.hear(e, offense, late);
    m.state.timeouts.forEach((left, side) => { if (left < timeouts[side]! && m.state.quarter < 5) { this.tell({ text: timeoutLine(this.setup.teams[side as Side]), size: "small", side: null, cheer: false }); this.announce("timeout"); } });
    if (this.skipped && !m.skipping) this.endSkip();
  }

  /** The needle, and the kicker's run up: the ball has to leave as he gets there, whoever kicks. */
  private runKick(dt: number): void {
    const m = this.match, k = this.kick;
    if (!k) return;
    if (k.t !== null) { k.t += dt; return; }
    if (m.phase !== "kick") return;
    if (k.state.offense === this.you) {
      k.sweeps += sweepRate(kickDistance(k.spot)) * dt;
      k.needle = needleAt(k.sweeps);
    } else if (this.phaseT >= KICK.aiSec - G.kick.runSec) k.t = this.phaseT - KICK.aiSec;
  }

  // What happened

  private hear(e: MatchEvent, offense: Side, late: boolean): void {
    const m = this.match, { audio, sideline, crowd } = this.world, cam = this.world.camera.position;
    if (this.skipped) {
      if (e.kind === "ruling") this.skipped.push(e.ruling);
      if (e.kind === "swapSides") this.fresh = true;
      return;
    }
    audio.event(e, offense, { meters: Math.hypot(this.ball.x - cam.x, this.ball.z - cam.z), air: e.kind === "throw" ? m.play?.ball.land?.t ?? 0 : 0 });
    if (e.kind === "phase") this.enter();
    else if (e.kind === "snap" && late && offense === this.you) this.announce("playClock");
    else if (e.kind === "tackle") {
      this.rig.shake = Math.max(this.rig.shake, V.shake.hit * e.hard);
      if (e.hard > G.bigHit) this.announce("hit");
    } else if (e.kind === "kick" && this.kick) {
      this.kick.t = 0; this.kick.needle = e.needle;
      this.field.kick(this.kick.heading, this.kick.spot, e.needle, e.seed);
    } else if (e.kind === "swapSides") {
      this.fresh = true;
      const q = m.state.quarter, { teams } = this.setup;
      if (m.state.stage === "over") return;
      this.showMoment(q === 3 ? "Halftime" : quarterText(q), m.state.overtime ? overtimeLine(teams[m.state.offense], m.state.on) : scoreLine(teams, m.state.score));
      this.announce(q === 3 ? "halftime" : q > 4 ? "overtime" : "quarter");
    } else if (e.kind === "ruling") {
      const r = e.ruling, view = resultView(r, this.setup.teams, offense, this.you), took = r.call === "interception" || r.call === "fumble" || r.call === "downs" || r.call === "missed" || r.call === "tryFailed" || r.call === "sack" || r.call === "loss";
      this.tell(view);
      if (SAID.has(r.call)) this.announce(r.call);
      this.happy = r.points?.side ?? (took ? other(offense) : r.call === "firstDown" ? offense : null);
      const big = r.points || took || r.call === "firstDown" || (r.call === "gain" && r.gained >= G.bigGain);
      if (big && r.call !== "loss") { // the same crowd answers for both sides: its friends are up while the others groan
        const side = this.happy ?? offense;
        crowd.react("cheer", side); sideline.react("cheer", side);
        this.buzz = (side === 0 ? 1 : -1) * (r.points ? 0.5 : 0.3);
      }
    }
  }

  /** A new phase has begun. */
  private enter(): void {
    const m = this.match, s = m.state;
    this.phaseT = 0;
    if (this.world.calm()) this.cut = true;
    if (m.phase === "call" || m.phase === "over") {
      this.kick = null; this.field.endKick();
      if (this.fresh) this.changeEnds();
    }
    if (m.phase === "play") { this.free = false; this.punt = null; this.happy = null; if (s.offense === 1 && s.down >= 3 && s.stage === "scrimmage") { this.world.crowd.react("third", 0); this.world.sideline.react("third", 0); } }
    if (m.phase === "kick" && m.kickSpot) {
      const spot = { x: m.kickSpot.x, z: m.kickSpot.z }, tee = { x: spot.x, z: FIELD_M + POSTS_M + spot.z };
      this.free = false; this.punt = null; this.happy = null;
      this.kick = { state: s, heading: m.heading, spot, tee, look: Math.atan2(-spot.x, -spot.z), sweeps: 0, needle: -1, t: null, y: 0, good: null };
      this.field.endKick();
      if (s.offense !== this.you) this.cut = true; // their kick is seen from behind their kicker, the other way round
    }
    if (m.phase === "result") {
      this.free = false;
      const r = m.ruling;
      if (this.kick && r) this.kick.good = !!r.points;
      if (!m.play && !this.kick && r) { // a punt: off the passer's foot, and down where the other team starts
        const side = other(s.offense), foot = this.bodies.all[bodyOf(side, 0)]!, h = attacks(s);
        this.punt = { from: { e: foot.e, n: foot.n }, to: toGround(h, { x: s.hashX, z: s.on * YARD }), side, t: 0 };
        this.free = true;
      }
    }
  }

  private changeEnds(): void {
    this.fresh = false; this.free = true; this.punt = null;
    this.bodies.place(this.match.state);
    this.field.jump();
    this.cut = true;
  }

  private endSkip(): void {
    const list = this.skipped!, last = list[list.length - 1], m = this.match, { teams } = this.setup, them = other(this.you);
    this.skipped = null;
    this.phaseT = 0; this.kick = null; this.happy = null;
    this.field.endKick();
    this.changeEnds();
    if (!last) return;
    const plays = list.filter((r) => r.call !== "extraPoint" && r.call !== "twoPoint" && r.call !== "tryFailed"), yards = Math.round(plays.reduce((n, r) => n + (r.call === "punt" ? 0 : r.gained), 0)), view = resultView(last, teams, them, this.you);
    const best = list.find((r) => r.call === "touchdown") ?? last;
    this.tell({ ...view, text: `${plays.length} ${plays.length === 1 ? "play" : "plays"}, ${yards} yards. ${resultLine(best, teams, them)}`, size: "mid", cheer: false });
    this.showMoment(`${teams[this.you].name} ball`, scoreLine(teams, m.state.score));
  }

  private tell(view: ResultView): void { this.note = { view, left: G.lineSec }; }
  private announce(line: Announce): void { this.say = { line, left: G.lineSec }; }
  private showMoment(title: string, sub: string): void { this.moment = { title, sub, left: G.momentSec }; }

  // Drawing

  private place(dt: number): void {
    const m = this.match, s = m.state, h = this.heading, play = m.play, b = this.bodies, k = this.kick, moodSec = m.ruling?.points ? G.scoreMoodSec : G.moodSec;
    if (m.phase === "call") b.lineUp(s, dt);
    else if (m.phase === "over") { const won: Side = s.score[0] >= s.score[1] ? 0 : 1; b.mood(won, true, dt); b.mood(other(won), false, dt); }
    else if (m.phase === "play" && play) b.follow(play, h, this.clock.alpha, dt);
    else if (m.phase === "kick" && k) b.kick(k.state, k.heading, k.tee, k.look, k.t, dt);
    else if (m.phase === "result" && !m.skipping) {
      if (this.free || (this.fresh && this.phaseT > moodSec)) { if (!this.fresh) b.lineUp(s, dt); if (this.punt) b.punter(this.punt.side, this.punt.t); }
      else if (play) { b.follow(play, h, this.clock.alpha, dt); this.free = !this.fresh && b.release(play, this.phaseT > moodSec); }
      else if (k) { b.mood(k.state.offense, !!k.good, dt); b.mood(other(k.state.offense), !k.good, dt); this.free = this.phaseT > moodSec; if (this.free) { this.field.endKick(); if (k.state.offense !== this.you) this.cut = true; } }
      else this.free = true;
    }
    const along: Point = { x: Math.sin(FIELD_YAW), y: 0, z: Math.cos(FIELD_YAW) }, eye = this.world.camera.position;
    this.players.light(this.world.night());
    let holder = -1;
    if (m.phase === "play" || (m.phase === "result" && play && !this.free)) {
      const q = play!.ball, snapping = play!.phase === "live" && play!.t < F.sim.snapSec;
      if (q.held >= 0 && play!.phase !== "set" && !snapping) holder = bodyOf(play!.setup.offense, q.held);
      const a = this.clock.alpha, w = this.ballWas, g = groundWorld(toGround(h, { x: w.x + (q.x - w.x) * a, z: w.z + (q.z - w.z) * a })), at = { x: g.x, y: TURF + w.y + (q.y - w.y) * a, z: g.z };
      if (holder < 0) {
        const fast = Math.hypot(q.vx, q.vz) > 1, yaw = FIELD_YAW + turned(h, Math.atan2(q.vx, q.vz)), flat = Math.hypot(q.vx, q.vz);
        const flying = play!.phase === "live" && q.land !== null, way = fast ? { x: Math.sin(yaw) * flat, y: flying ? q.vy : 0, z: Math.cos(yaw) * flat } : along;
        this.field.put(at, way, flying ? "pass" : play!.phase === "set" ? "ground" : "loose", 0, dt);
        Object.assign(this.ball, at);
      }
      this.players.draw(b.all, { holder, at }, eye, dt);
      if (holder >= 0) { this.field.put(this.players.held.at, this.players.held.along, "hand", holder, dt); Object.assign(this.ball, this.players.held.at); }
    } else {
      this.players.draw(b.all, { holder: -1, at: FAR }, eye, dt);
      if (this.punt && this.punt.t < G.punt.flySec) {
        const p = this.punt, u = p.t / G.punt.flySec, { at, y } = puntAt(p.from, p.to, u), g = groundWorld(at), n = groundWorld(puntAt(p.from, p.to, u + 0.01).at);
        p.t += dt;
        Object.assign(this.ball, { x: g.x, y: TURF + y, z: g.z });
        this.field.put(this.ball, { x: (n.x - g.x) * 100, y: 4 * G.punt.peak * (1 - 2 * u), z: (n.z - g.z) * 100 }, "punt", 0, dt);
      } else if (k && !this.free) {
        this.field.tee(k.heading, k.spot);
        const f = k.t !== null && k.t >= 0 ? this.field.fly(dt) : null, g = groundWorld(toGround(k.heading, k.tee));
        k.y = f ? f.y : 0;
        Object.assign(this.ball, f ? f.at : { x: g.x, y: TURF, z: g.z });
        if (f?.hit) this.world.events.emit("fieldGoal", { what: f.hit, speed: f.speed, ...f.at });
      } else {
        const g = groundWorld(toGround(attacks(s), { x: s.hashX, z: s.on * YARD }));
        Object.assign(this.ball, { x: g.x, y: TURF + BALL_R, z: g.z });
        this.field.put(this.ball, along, "ground", 1, dt);
      }
    }
    this.lines(s);
    const live = m.phase === "play" ? play : null, mine = live && this.mine(live), at = (i: number): Ground => b.all[bodyOf(live!.setup.offense, i)]!;
    const set = live?.phase === "set" ? live : null, plan = set && set.setup.offense === this.you ? playShape(set, h) : null;
    this.marks.show(mine === null ? null : at(mine), plan ? plan.carry : set && mine !== null ? jobShape(set, h, mine, at) : [], plan ? plan.routes : []);
  }
  /** Whom the keys move, as an index into the players. While your own pass is in the air: whom it is for. */
  private mine(p: PlaySim): number { return p.setup.offense === this.you && p.ball.held < 0 && p.ball.target >= 0 ? p.ball.target : p.controlled[this.you]; }

  /** The two lines on the turf and the chain crew, from the call to the whistle. */
  private lines(s: GameState): void {
    if (this.match.phase === "result" && !this.free) return;
    const h = this.heading, at = (yd: number): number => toGround(h, { x: 0, z: yd * YARD }).n, on = s.stage === "scrimmage", goal = s.on + s.toGo >= 99.5;
    this.field.mark(on ? at(s.on) : null, on && !goal ? at(s.on + s.toGo) : null);
    if (on) this.world.sideline.setMarkers(at(s.on), at(Math.min(100, s.on + s.toGo)));
  }

  // The camera

  private viewNow(): ViewNow {
    const m = this.match, s = m.state, h = this.heading, play = m.play, k = this.kick, inPlay = m.phase === "play" && play, side = this.free || m.phase === "call" ? s.offense : play?.setup.offense ?? k?.state.offense ?? s.offense; // a result's state is already the next one
    const world = this.ballGround(), ball: Point = { ...toPlay(h, world), y: this.ball.y - TURF }, attack = side === this.you, spot = { x: s.hashX, z: s.on * YARD };
    const none = { attack, land: null, wide: [spot.x, spot.x] as const };
    if (k && !this.free) return { ...none, scene: "kick", spot: k.tee, me: k.tee, ball: { ...k.tee, y: k.y } };
    if (inPlay) {
      const at = (i: number): Flat => { const b = this.bodies.all[bodyOf(side, i)]!; return toPlay(h, b); }, q = play.ball, land = q.held < 0 && q.land ? { x: q.land.x, z: q.land.z } : null;
      const back = play.phase === "set" || (attack && q.held === 0 && play.players[0]!.z <= spot.z), mine = attack && land !== null;
      const xs = RECEIVERS.map((i) => play.players[i]!.x);
      return { scene: back ? "set" : "play", attack, spot, me: mine ? ball : at(play.controlled[this.you]), ball, land, wide: [Math.min(...xs), Math.max(...xs)] };
    }
    if (m.phase === "over" || (m.phase === "result" && !this.free) || (this.punt && this.punt.t < G.punt.flySec)) return { ...none, scene: "rest", spot, me: ball, ball };
    const me = { x: spot.x, z: spot.z + (attack ? -5 : G.waitBack) };
    return { ...none, scene: "set", spot, me, ball: { ...spot, y: 0 }, wide: [spot.x - G.waitWide, spot.x + G.waitWide] };
  }
  private ballGround(): Ground {
    const o = groundWorld({ e: 0, n: 0 }), dx = this.ball.x - o.x, dz = this.ball.z - o.z, s = Math.sin(FIELD_YAW), c = Math.cos(FIELD_YAW);
    return { e: dx * c - dz * s, n: dx * s + dz * c };
  }

  private eye: Eye = { pos: { x: 0, y: 1, z: 0 }, at: { x: 0, y: 1, z: 1 }, fov: V.fovDeg };
  private film(dt: number): void {
    const engine = this.world.scene.getEngine(), cam = this.world.camera;
    this.aspect = engine.getAspectRatio(cam);
    this.w = window.innerWidth; this.h = window.innerHeight;
    const shot = shotOf(this.viewNow(), this.aspect), low = this.match.phase === "call" ? V.callDrop : 0; // the cards cover the lower half, so the men stand higher in the picture
    moveRig(this.rig, { ...shot, y: shot.y - low }, this.heading, dt, this.cut, this.world.calm());
    this.cut = false;
    const { pos, at } = (this.eye = eyeOf(this.rig)), p = groundWorld({ e: pos.x, n: pos.z }), t = groundWorld({ e: at.x, n: at.z });
    cam.position.set(p.x, TURF + pos.y, p.z);
    cam.setTarget(this.at.set(t.x, TURF + at.y, t.z));
    cam.fov = this.eye.fov * Math.PI / 180;
    cam.minZ = V.nearM;
  }

  // The screen and the sounds

  private show(dt: number): void {
    const { hud, audio, events } = this.world, m = this.match, { teams } = this.setup, s = m.state, play = m.play, live = m.phase === "play" && play ? play : null, k = this.kick;
    for (const x of [this.note, this.say, this.moment]) if (x) x.left -= dt;
    if (this.note && (this.note.left <= 0 || m.phase === "play")) this.note = null;
    if (this.say && this.say.left <= 0) this.say = null;
    if (this.moment && (this.moment.left <= 0 || m.phase === "play")) this.moment = null;
    const waiting = m.phase === "call" || live?.phase === "set" || (m.phase === "kick" && k?.t == null);
    hud.showBug({ teams, state: live?.phase === "live" && s.stage === "scrimmage" && !s.overtime ? { ...s, clock: Math.max(0, s.clock - live.t) } : s, playClock: waiting ? m.playClock : null });
    const hand = m.cards(this.you);
    hud.showCall(m.phase === "call" && !this.moment && !m.skipping ? { cards: hand, defense: !this.attack, onTry: s.stage === "try", seconds: m.playClock, timeouts: s.timeouts[this.you], waiting: m.picked[this.you] } : null);
    hud.showHint(live ? this.hint() : null);
    hud.showField(live ? this.labels() : null);
    hud.showResult(this.note?.view ?? null);
    hud.showAnnouncer(this.say?.line ?? null);
    hud.showMoment(this.moment);
    this.board.update(m, dt);
    const meter = m.phase === "kick" && k && this.attack && (k.t ?? -1) < 0.15; // gone with the ball
    if (meter) {
      const live = k.t === null;
      events.emit("kickView", { view: { needle: k.needle, zone: zoneHalf(kickDistance(k.spot)), meter: true, live, pick: false, title: `${Math.round(kickYards(k.state))} yards`, tone: "", hint: s.stage === "try" ? "For one point" : "For three points", score: 0, best: 0, text: "" } });
    } else if (this.metered) events.emit("kickView", { view: null });
    this.metered = !!meter;
    this.buzz *= Math.exp(-dt * G.buzzRate);
    const lead = clamp((s.score[0] - s.score[1]) / 28, -0.25, 0.25), near = (s.offense === 0 ? 1 : -1) * (s.on / 100) * 0.12;
    this.mood += (clamp(0.5 + lead + near + this.buzz, 0, 1) - this.mood) * (1 - Math.exp(-dt / G.moodEase));
    audio.crowd({ mood: this.mood, tension: m.phase === "play" ? crowdTension(s) : 0 });
    if (m.phase === "over") { if (!this.overT) { this.announce("over"); this.world.crowd.react("cheer", s.score[0] >= s.score[1] ? 0 : 1); } this.overT += dt; }
  }
  private metered = false;

  private hint(): HintId | null {
    const p = this.match.play!, attack = p.setup.offense === this.you;
    if (p.phase === "set") return attack ? "set" : "defense";
    const { held } = p.ball, mine = held >= 0 && (held < 11) === attack;
    if (held < 0) return p.ball.land ? (attack ? "catch" : "air") : attack ? null : "defense";
    return !mine ? "defense" : held === 0 && p.players[0]!.z <= p.setup.on * YARD ? "quarterback" : "runner";
  }

  private labels(): Parameters<FootballHud["showField"]>[0] {
    const p = this.match.play!, attack = p.setup.offense === this.you, throwing = attack && (p.phase === "set" || (p.ball.held === 0 && p.players[0]!.z <= p.setup.on * YARD));
    const over = (i: number, y: number): { x: number; y: number } | null => { const b = this.bodies.all[bodyOf(p.setup.offense, i)]!, q = onScreen(this.eye, { x: b.e, y: b.h + y, z: b.n }, this.w, this.h); return q.behind ? null : q; };
    const g = this.ballGround(), mine = this.mine(p);
    return {
      badges: RECEIVERS.map((i) => (throwing ? over(i, G.badgeY) : null)), held: this.keys.held, you: throwing && p.phase === "set" ? null : over(mine, G.youY),
      ball: p.ball.held === mine || p.phase === "set" ? null : onScreen(this.eye, { x: g.e, y: this.ball.y - TURF, z: g.n }, this.w, this.h),
      stamina: p.phase === "live" ? p.stamina[this.you] : null,
    };
  }

  /** For reports. */
  get stats(): { drawCalls: number; triangles: number } { return { drawCalls: this.players.drawCalls, triangles: this.players.triangles }; }

  dispose(): void {
    if (this.metered) this.world.events.emit("kickView", { view: null });
    this.players.dispose(); this.field.dispose(); this.marks.dispose(); this.board.dispose();
    this.world.crowd.hide(); this.world.sideline.hide(); this.world.audio.stop();
  }
}
