import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { compass, formatTime, type Pt } from "../modes/run";
import { dailyRoute, raceDay, type RaceSpot, type RaceTime } from "../net/race";
import { distToFootprint } from "./landmarks";

const R = CONFIG.race;

export interface RaceBuilding extends RaceSpot { name: string; footprint: [number, number][] }
export interface RacePlace { name: string; x: number; z: number }
/** What the maps and the start ring show. */
export interface RaceView { from: RacePlace; to: RacePlace; running: boolean; board: readonly RaceTime[] }
export interface RaceHost {
  buildings(): readonly RaceBuilding[]; // named buildings, empty until the map data arrives
  spot(x: number, z: number): Pt | null; // the closest open ground, null until the map has loaded
  pos(): Pt;
  onFoot(): boolean;
  talking?(): boolean; // a conversation has E
  online(): boolean;
  tagging?(): boolean; // a round of tag is on
  guide(goal: RacePlace | null): void; // the ordinary way there, along the paths
  warp(to: Pt): void;
  ask(route: string): void;
  post(route: string, sec: number): void;
}

// Walk into the ring at the day's start and press E: the clock runs until you reach the finish ring.
// K sends you back to the start, L cancels. On foot only. The clock is wall time, so pausing does not stop it.
export class DailyRace implements System {
  private today: { day: string; route: string; from: RacePlace; to: RacePlace } | null = null;
  private startedAt: number | null = null;
  private board: readonly RaceTime[] = [];
  private last: { x: number; z: number; t: number } | null = null;
  private announce = false;
  private prompted = false;

  constructor(private events: EventBus, private input: Input, private host: RaceHost) {
    events.on("modeStarted", ({ kind }) => { if (kind !== "race") this.cancel(); });
    events.on("screenChanged", ({ screen }) => { if (screen === "title") this.cancel(); }); // leaving the game ends the run
  }

  get running(): boolean { return this.startedAt !== null; }

  get view(): RaceView | null {
    const t = this.today;
    return t && { from: t.from, to: t.to, running: this.running, board: this.board };
  }

  /** Ask the relay for today's times again, for the map. */
  refresh(): void {
    if (this.today && this.host.online()) this.host.ask(this.today.route);
  }

  /** The relay's fastest times for a route today. */
  receive(route: string, board: readonly RaceTime[]): void {
    if (route !== this.today?.route) return;
    this.board = board;
    if (!this.announce) return;
    this.announce = false;
    this.toast("Today's fastest", board.map((e, i) => `${i + 1}. ${e.name}  ${formatTime(e.sec)}`).join("\n"));
  }

  private toast(title: string, body: string): void {
    this.events.emit("toast", { title, body });
  }

  private cancel(): void {
    if (this.startedAt === null) return;
    this.startedAt = null;
    this.host.guide(null);
    this.events.emit("raceTimer", { time: "", text: "" });
  }

  private prompt(text: string): void {
    if (!text && !this.prompted) return;
    this.prompted = !!text;
    this.events.emit("racePrompt", { text });
  }

  /** A spot in the open beside `a`, on the side facing `b`. */
  private outside(a: RaceBuilding, b: RaceBuilding): RacePlace | null {
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    let m = 0, x = a.x, z = a.z;
    while (m < d && distToFootprint(x, z, a.footprint) <= R.ringM + 1) {
      m += 2;
      x = a.x + ((b.x - a.x) * m) / d;
      z = a.z + ((b.z - a.z) * m) / d;
    }
    const s = this.host.spot(x, z);
    return s && { name: a.name, x: s.x, z: s.z };
  }

  private plan(): void {
    const day = raceDay(new Date());
    if (this.today?.day === day || this.running) return; // a run started before midnight finishes on its own route
    const route = dailyRoute(day, this.host.buildings());
    if (!route) return;
    const [a, b] = route, from = this.outside(a, b), to = this.outside(b, a);
    if (!from || !to) return;
    this.today = { day, route: `${a.id}>${b.id}`, from, to };
    this.board = [];
  }

  update(): void {
    this.plan();
    const t = this.today;
    if (!t) return;
    const p = this.host.pos(), now = performance.now();
    // A jump in position (a teleport, a ride) or anything but walking and running voids the run.
    const moved = this.last ? Math.hypot(p.x - this.last.x, p.z - this.last.z) / Math.max((now - this.last.t) / 1000, 0.05) : 0;
    this.last = { x: p.x, z: p.z, t: now };
    if (this.startedAt === null) {
      const here = Math.hypot(p.x - t.from.x, p.z - t.from.z) <= R.ringM && this.host.onFoot() && !this.host.tagging?.() && !this.host.talking?.();
      this.prompt(here ? `Race to ${t.to.name}` : "");
      if (!here || !this.input.pressed("KeyE")) return;
      this.events.emit("modeStarted", { kind: "race" });
      this.startedAt = now;
      this.announce = false;
      this.prompt("");
      this.host.guide(t.to);
      this.refresh();
      return;
    }
    if (this.input.pressed("KeyL")) return this.cancel();
    if (this.input.pressed("KeyK")) {
      this.cancel();
      this.last = null;
      return this.host.warp(t.from);
    }
    if (!this.host.onFoot() || this.host.tagging?.() || moved > R.maxSpeed) {
      this.toast("Race void", "On foot only. Head back to the start.");
      return this.cancel();
    }
    const sec = (now - this.startedAt) / 1000, left = Math.hypot(t.to.x - p.x, t.to.z - p.z);
    if (left <= R.ringM) return this.finish(t.route, sec);
    const lead = this.board[0] ? `  ·  fastest ${this.board[0].name} ${formatTime(this.board[0].sec)}` : "";
    this.events.emit("raceTimer", { time: formatTime(sec), text: `${t.to.name} ${Math.round(left)} m ${compass(p, t.to)}${lead}` });
  }

  private finish(route: string, sec: number): void {
    this.cancel();
    if (!this.host.online()) return this.toast("Race done", `${formatTime(sec)}. Join a room to post times.`);
    this.toast("Race done", formatTime(sec));
    this.announce = true;
    this.host.post(route, sec);
  }
}
