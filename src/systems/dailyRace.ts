import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { compass, formatTime, type Pt } from "../modes/run";
import { dailyRoute, raceDay, type RaceSpot, type RaceTime } from "../net/race";
import { distToFootprint } from "./landmarks";

const R = CONFIG.race;

export interface RaceBuilding extends RaceSpot { name: string; footprint: [number, number][] }
export interface RaceHost {
  buildings(): readonly RaceBuilding[]; // named buildings, empty until the map data arrives
  pos(): Pt;
  onFoot(): boolean;
  online(): boolean;
  tagging?(): boolean; // a round of tag is on: J would end it for everyone
  ask(route: string): void;
  post(route: string, sec: number): void;
}

// J starts today's race: go to the first building, the clock starts when you leave it and stops at the second.
// On foot only. The clock is wall time, so pausing does not stop it.
export class DailyRace implements System {
  private run: { from: RaceBuilding; to: RaceBuilding; route: string; atStart: boolean; startedAt: number | null } | null = null;
  private board: readonly RaceTime[] = [];
  private last: { x: number; z: number; t: number } | null = null;
  private announce = false;

  constructor(private events: EventBus, private input: Input, private host: RaceHost) {
    events.on("modeStarted", ({ kind }) => { if (kind !== "race" && this.run) this.stop(); });
  }

  /** The relay's fastest times for a route today. */
  receive(route: string, board: readonly RaceTime[]): void {
    if (route !== this.run?.route && !this.announce) return;
    this.board = board;
    this.announce = false;
    this.toast("Today's fastest", board.length ? board.map((e, i) => `${i + 1}. ${e.name}  ${formatTime(e.sec)}`).join("\n") : "No times yet. Set the first one.");
  }

  private toast(title: string, body: string): void {
    this.events.emit("toast", { title, body });
  }

  private stop(): void {
    this.run = null;
    this.events.emit("modeStatus", { text: "" });
  }

  private start(): void {
    const route = dailyRoute(raceDay(new Date()), this.host.buildings());
    if (!route) return this.toast("Daily race", "Campus data is still loading.");
    this.events.emit("modeStarted", { kind: "race" });
    const [from, to] = route;
    this.run = { from, to, route: `${from.id}>${to.id}`, atStart: false, startedAt: null };
    this.board = [];
    this.last = null;
    this.announce = false;
    this.toast("Daily race", `${from.name} to ${to.name}, on foot.`);
    if (this.host.online()) this.host.ask(this.run.route);
  }

  update(): void {
    if (this.input.pressed("KeyJ") && !this.host.tagging?.()) this.run ? this.stop() : this.start();
    const r = this.run;
    if (!r) return;
    const p = this.host.pos(), now = performance.now();
    // A jump in position (a teleport, a ride) or anything but walking and running voids the clock.
    const moved = this.last ? Math.hypot(p.x - this.last.x, p.z - this.last.z) / Math.max((now - this.last.t) / 1000, 0.05) : 0;
    this.last = { x: p.x, z: p.z, t: now };
    if (r.startedAt !== null && (!this.host.onFoot() || moved > R.maxSpeed)) {
      this.toast("Race void", "On foot only. Head back to the start.");
      r.startedAt = null;
      r.atStart = false;
    }
    if (r.startedAt === null) {
      const here = distToFootprint(p.x, p.z, r.from.footprint) <= CONFIG.modes.checkpointRadiusM;
      if (here && this.host.onFoot()) r.atStart = true;
      else if (r.atStart && !here && this.host.onFoot()) r.startedAt = now;
      else r.atStart = false;
    }
    const goal = r.startedAt === null ? r.from : r.to;
    if (r.startedAt !== null && distToFootprint(p.x, p.z, r.to.footprint) <= CONFIG.modes.checkpointRadiusM) return this.finish(r.route, (now - r.startedAt) / 1000);
    const toGo = `${Math.round(Math.hypot(goal.x - p.x, goal.z - p.z))} m ${compass(p, goal)}`;
    const lead = this.board[0] ? `  fastest ${this.board[0].name} ${formatTime(this.board[0].sec)}` : "";
    const text = r.startedAt !== null ? `${formatTime((now - r.startedAt) / 1000)}  finish: ${r.to.name} ${toGo}`
      : r.atStart ? `Leave ${r.from.name} to start the clock. Finish: ${r.to.name}` : `Go to the start: ${r.from.name} ${toGo}`;
    this.events.emit("modeStatus", { text: text + lead });
  }

  private finish(route: string, sec: number): void {
    this.stop();
    if (!this.host.online()) return this.toast("Race done", `${formatTime(sec)}. Join a room to post times.`);
    this.toast("Race done", formatTime(sec));
    this.announce = true;
    this.host.post(route, sec);
  }
}
