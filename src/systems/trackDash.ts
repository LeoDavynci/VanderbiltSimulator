import { BREAK_S, laneLap, laneLine, laneOf, laneRun, lapStep, onTrack, trackFromWorld, trackWorld, LAP_M, TRACK } from "../../shared/track";
import { toGrid } from "../../shared/grid";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { writeSave, type SaveData } from "../core/save";
import { DASHES, noRecords, startS, startWorld, type Dash, type DashRecords } from "../net/dashBoard";
import type { Walker } from "../player/walker";

const D = CONFIG.dash;
export const dashTime = (sec: number): string => (sec < 60 ? `${sec.toFixed(2)} s` : `${Math.floor(sec / 60)}:${(sec % 60).toFixed(2).padStart(5, "0")}`);
/** The ring at each start, on the mark of the middle lane. */
export const dashSpot = (dist: Dash): { x: number; z: number } => startWorld(dist, D.ringLane);
/** Meters left at s (counted on past 400 on a second lap), measured the way the lane is. */
export const toGo = (dist: Dash, lane: number, s: number): number =>
  dist === 800 && s < BREAK_S ? laneRun(lane, BREAK_S) - laneRun(lane, s) + dist - BREAK_S : dist === 800 ? dist - s : laneLap(lane) - laneRun(lane, s);

export interface DashHost {
  allowed(): boolean; // on foot, on the ground outdoors
  talking(): boolean; // a conversation has E
  me(): string | null; // your name in the room, null when playing alone
  ask(): void;
  start(dist: Dash): void;
  post(dist: Dash, sec: number): void;
  record(text: string): void; // tell the player about someone's new record
  warp(to: { x: number; z: number }): void;
  show(records: DashRecords): void; // the jumbotron
}

// E in a ring by a start line walks you to the line, counts down and starts the clock. Stay on the track and go round
// counterclockwise. You keep the lane you stood in: its inside line holds you, so no lane runs short. The 800 is free to cut to
// the inside after the first bend. K goes back to the start, L or leaving the track ends it.
export class TrackDash implements System {
  private dist: Dash = 100;
  private phase: "off" | "set" | "run" = "off";
  private t = 0; // seconds into the countdown, or on the clock
  private startedAt = 0;
  private lane = 1;
  private s = 0; // meters round the lap from the finish line, counted on past 400
  private last: { x: number; z: number; at: number } | null = null;
  private room: DashRecords = noRecords();
  private prompted = false;

  constructor(private events: EventBus, private input: Input, private walker: Walker, private host: DashHost, private save: SaveData) {
    events.on("modeStarted", ({ kind }) => { if (kind !== "dash") this.stop(); });
    events.on("screenChanged", ({ screen }) => { if (screen === "title") this.stop(); });
    this.host.show(this.records);
  }

  get running(): boolean { return this.phase !== "off"; }
  /** The room's records, or your own bests when playing alone. */
  get records(): DashRecords {
    if (this.host.me()) return this.room;
    return DASHES.map((d) => { const sec = this.save.dashBest?.[d]; return sec ? { name: "You", sec } : null; });
  }

  receive(records: DashRecords, record?: Dash): void {
    this.room = records;
    this.host.show(this.records);
    const top = record && records[DASHES.indexOf(record)];
    if (top) this.host.record(`${top.name} set a new ${record} m record: ${dashTime(top.sec)}`);
  }

  private prompt(text: string): void {
    if (!text && !this.prompted) return;
    this.prompted = !!text;
    this.events.emit("activityPrompt", { text });
  }

  private stop(): void {
    if (this.phase === "off") return;
    this.phase = "off";
    this.walker.drive = null;
    this.events.emit("raceTimer", { time: "", text: "" });
  }

  private begin(dist: Dash): void {
    this.events.emit("modeStarted", { kind: "dash" });
    this.dist = dist;
    this.lane = laneOf(trackFromWorld(this.walker.pose.x, this.walker.pose.z).off);
    this.phase = "set";
    this.t = 0;
    this.last = null;
    this.prompt("");
    this.host.ask();
  }

  update(dt: number): void {
    const w = this.walker, p = w.pose;
    if (this.phase === "off") {
      const free = this.host.allowed() && !this.host.talking() && w.canSit && !w.inGame();
      const dist = free ? DASHES.find((d) => { const at = dashSpot(d); return Math.hypot(p.x - at.x, p.z - at.z) <= D.ring.radius; }) : undefined;
      const top = dist && this.records[DASHES.indexOf(dist)];
      this.prompt(dist ? `${dist} m dash, lane ${laneOf(trackFromWorld(p.x, p.z).off)}${top ? `, record ${top.name} ${dashTime(top.sec)}` : ""}` : "");
      if (dist && this.input.pressed("KeyE")) this.begin(dist);
      return;
    }
    if (this.input.pressed("KeyL")) return this.stop();
    if (this.input.pressed("KeyK")) { this.stop(); return this.host.warp(dashSpot(this.dist)); }
    if (!this.host.allowed()) return this.void("Feet only.");
    const at = trackFromWorld(p.x, p.z), now = performance.now();
    if (this.phase === "set") return this.set(dt, now);
    const prev = this.last!, moved = Math.hypot(p.x - prev.x, p.z - prev.z) / Math.max((now - prev.at) / 1000, 0.05);
    this.last = { x: p.x, z: p.z, at: now };
    if (moved > CONFIG.race.maxSpeed) return this.void("Too fast to be running.");
    if (!onTrack(at.off)) return this.void("You left the track.");
    const step = lapStep(this.s, at.s), before = this.s, end = this.dist === 800 ? 2 * LAP_M : LAP_M;
    this.s += step;
    if (this.s >= end) { // the moment the line was crossed, between the last frame and this one
      return this.finish((prev.at + ((now - prev.at) * (end - before)) / step - this.startedAt) / 1000);
    }
    const inside = laneLine(this.dist === 800 && this.s >= BREAK_S ? 1 : this.lane);
    if (this.dist !== 100 && at.off < inside) { const to = trackWorld(at.s, inside); w.body.position.x = to.x; w.body.position.z = to.z; }
    const left = this.dist === 100 ? TRACK.n - toGrid(TRACK.grid, p.x, p.z)[0] : toGo(this.dist, this.lane, this.s);
    this.events.emit("raceTimer", { time: dashTime((now - this.startedAt) / 1000), text: `${this.dist} m dash  ·  ${Math.ceil(left)} m to go` });
  }

  /** Walked to the mark of your lane and held there, facing down the track, until the count is over. */
  private set(dt: number, now: number): void {
    const to = startWorld(this.dist, this.lane, -D.backM), ahead = startWorld(this.dist, this.lane, 2), p = this.walker.pose;
    const dx = to.x - p.x, dz = to.z - p.z, d = Math.hypot(dx, dz), v = Math.min(D.stepSpeed, d * D.steerRate) / (d || 1);
    const face = Math.atan2(ahead.x - to.x, ahead.z - to.z);
    this.walker.drive = { vx: dx * v, vz: dz * v, face };
    this.walker.gaze = { yaw: face, pitch: 0, rate: D.gazeRate };
    this.t += dt;
    if (this.t < D.countSec) {
      this.events.emit("raceTimer", { time: String(Math.ceil(D.countSec - this.t)), text: `${this.dist} m dash  ·  get set` });
      return;
    }
    this.walker.drive = this.walker.gaze = null;
    this.phase = "run";
    this.startedAt = now;
    const s = startS(this.dist, this.lane);
    this.s = s + lapStep(s, trackFromWorld(p.x, p.z).s); // a little behind the line
    this.last = { x: p.x, z: p.z, at: now };
    this.host.start(this.dist);
  }

  private void(why: string): void {
    this.stop();
    this.events.emit("toast", { title: "Race void", body: `${why} Head back to the start.` });
  }

  private finish(sec: number): void {
    const dist = this.dist, best = this.save.dashBest?.[dist];
    this.stop();
    const mine = !best || sec < best;
    if (mine) { this.save.dashBest = { ...this.save.dashBest, [dist]: sec }; writeSave(this.save); this.events.emit("earn", { kind: "best" }); }
    this.events.emit("toast", { title: `${dist} m dash${dist >= LAP_M ? `, ${dist / LAP_M} ${dist === LAP_M ? "lap" : "laps"}` : ""}`, body: `${dashTime(sec)}${mine ? "\nYour best yet" : `\nYour best ${dashTime(best)}`}` });
    if (this.host.me()) this.host.post(dist, sec);
    else this.host.show(this.records);
  }
}
