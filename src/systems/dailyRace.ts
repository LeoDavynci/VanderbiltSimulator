import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { writeSave, type SaveData } from "../core/save";
import { compass, formatTime, type Pt } from "../modes/run";
import { dailyRoutes, raceDay, raceName, standings, type RaceSpot, type RaceTime } from "../net/race";
import { distToFootprint } from "./landmarks";

const R = CONFIG.race;

export interface RaceBuilding extends RaceSpot { name: string; footprint: [number, number][] }
export interface RacePlace { name: string; x: number; z: number }
export interface RaceRun { route: string; from: RacePlace; to: RacePlace; board: readonly RaceTime[]; done: boolean } // done: you finished it today
/** What the maps and the rings show. active: the run being raced, null when none is. */
export interface RaceView { races: readonly RaceRun[]; active: RaceRun | null }
export interface RaceHost {
  buildings(): readonly RaceBuilding[]; // named buildings, empty until the map data arrives
  spot(x: number, z: number): Pt | null; // the closest open ground, null until the map has loaded
  pos(): Pt;
  allowed(): boolean; // walking, running, or on a bike or scooter
  talking?(): boolean; // a conversation has E
  online(): boolean;
  me(): string | null; // your name on the board
  tagging?(): boolean; // a round of tag is on, or any other game while no race is
  guide(goal: RacePlace | null): void; // the ordinary way there, along the paths
  warp(to: Pt): void;
  ask(route: string): void;
  post(route: string, sec: number): void;
  record(text: string): void; // tell the player about someone's new fastest time
}

// Walk into the ring at one of the day's starts and press E: the clock runs until you reach the finish ring.
// K sends you back to the start, L cancels. Running, biking or scooting only. The clock is wall time, so pausing does not stop it.
export class DailyRace implements System {
  private today: { day: string; races: RaceRun[] } | null = null;
  private active: RaceRun | null = null;
  private startedAt = 0;
  private last: { x: number; z: number; t: number } | null = null;
  private announce = ""; // the route whose board to show once it arrives
  private prompted = false;

  constructor(private events: EventBus, private input: Input, private host: RaceHost, private save: SaveData) {
    events.on("modeStarted", ({ kind }) => { if (kind !== "race") this.cancel(); });
    events.on("screenChanged", ({ screen }) => { if (screen === "title") this.cancel(); }); // leaving the game ends the run
  }

  get running(): boolean { return this.active !== null; }

  get view(): RaceView | null {
    return this.today && { races: this.today.races, active: this.active };
  }

  /** Ask the relay for today's times again, for the map. */
  refresh(): void {
    if (this.host.online()) for (const r of this.today?.races ?? []) this.host.ask(r.route);
  }

  /** The relay's fastest times for one of today's routes. record: the first of them was set just now. */
  receive(route: string, board: readonly RaceTime[], record = false): void {
    const i = this.today?.races.findIndex((r) => r.route === route) ?? -1, best = board[0];
    if (i < 0) return;
    this.today!.races[i]!.board = board;
    if (record && best) this.host.record(`${best.name} set a new record for ${raceName(i)} with a time of ${formatTime(best.sec)}`);
    if (this.announce !== route) return;
    this.announce = "";
    this.toast(`${raceName(i)} today`, standings(board, this.host.me()).map((e) => `${e.rank}. ${e.name}  ${formatTime(e.sec)}${e.behind === undefined ? "" : `  (+${e.behind.toFixed(1)} s)`}`).join("\n"));
  }

  private toast(title: string, body: string): void {
    this.events.emit("toast", { title, body });
  }

  private cancel(): void {
    if (!this.active) return;
    this.active = null;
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
    const routes = dailyRoutes(day, this.host.buildings());
    const saved = this.save.racesDone, finished = saved?.day === day ? saved.routes : [];
    const races = routes.flatMap(([a, b]) => {
      const from = this.outside(a, b), to = this.outside(b, a), route = `${a.id}>${b.id}`;
      return from && to ? [{ route, from, to, board: [], done: finished.includes(route) }] : [];
    });
    if (races.length && races.length === routes.length) this.today = { day, races }; // all or none, so the numbers never shift
  }

  update(): void {
    this.plan();
    const today = this.today;
    if (!today) return;
    const p = this.host.pos(), now = performance.now();
    // A jump in position (a teleport, a ride) or anything but running, a bike or a scooter voids the run.
    const moved = this.last ? Math.hypot(p.x - this.last.x, p.z - this.last.z) / Math.max((now - this.last.t) / 1000, 0.05) : 0;
    this.last = { x: p.x, z: p.z, t: now };
    const run = this.active;
    if (!run) {
      const free = this.host.allowed() && !this.host.tagging?.() && !this.host.talking?.();
      const i = free ? today.races.findIndex((r) => Math.hypot(p.x - r.from.x, p.z - r.from.z) <= R.ringM) : -1, at = today.races[i];
      this.prompt(at ? `${raceName(i)}: race to ${at.to.name}` : "");
      if (!at || !this.input.pressed("KeyE")) return;
      this.events.emit("modeStarted", { kind: "race" });
      this.active = at;
      this.startedAt = now;
      this.announce = "";
      this.prompt("");
      this.host.guide(at.to);
      this.refresh();
      return;
    }
    if (this.input.pressed("KeyL")) return this.cancel();
    if (this.input.pressed("KeyK")) {
      this.cancel();
      this.last = null;
      return this.host.warp(run.from);
    }
    if (!this.host.allowed() || this.host.tagging?.() || moved > R.maxSpeed) {
      this.toast("Race void", "Feet, bikes and scooters only. Head back to the start.");
      return this.cancel();
    }
    const sec = (now - this.startedAt) / 1000, left = Math.hypot(run.to.x - p.x, run.to.z - p.z);
    if (left <= R.ringM) return this.finish(today, run, sec);
    const best = run.board[0], lead = best ? `  ·  fastest ${best.name} ${formatTime(best.sec)}` : "";
    this.events.emit("raceTimer", { time: formatTime(sec), text: `${run.to.name} ${Math.round(left)} m ${compass(p, run.to)}${lead}` });
  }

  private finish({ day, races }: { day: string; races: readonly RaceRun[] }, run: RaceRun, sec: number): void {
    this.cancel();
    if (!run.done) this.events.emit("earn", { kind: "speedRun" }); // once per route a day
    run.done = true;
    this.save.racesDone = { day, routes: races.filter((r) => r.done).map((r) => r.route) };
    writeSave(this.save);
    if (!this.host.online()) return this.toast("Race done", `${formatTime(sec)}. Join a room to post times.`);
    this.toast("Race done", formatTime(sec));
    this.announce = run.route;
    this.host.post(run.route, sec);
  }
}
