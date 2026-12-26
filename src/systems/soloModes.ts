import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { writeSave, type SaveData } from "../core/save";
import { compass, formatTime, nearestIndex, routeOrder, type Pt } from "../modes/run";
import { LANDMARKS } from "../ui/landmarks";
import { centroid } from "../world/buildingChunks";
import { distToFootprint, type LandmarkDiscovery } from "./landmarks";

const M = CONFIG.modes;
const name = (id: string): string => LANDMARKS.find((l) => l.id === id)?.name ?? id;

type Run = { kind: "speed"; route: string[]; next: number; t: number } | { kind: "hunt" } | null;

// T starts a speedrun: touch every landmark, nearest first, against the clock. G starts a scavenger hunt:
// find every landmark you have not discovered yet, with a compass hint to the closest. Press the key again to quit.
export class SoloModes implements System {
  private run: Run = null;

  constructor(
    private events: EventBus, private input: Input, private discovery: LandmarkDiscovery,
    private save: SaveData, private pos: () => Pt,
  ) {
    events.on("modeStarted", ({ kind }) => { if (kind !== "solo" && this.run) this.stop(); });
  }

  /** A speedrun is on. The hunt is just walking about, so it does not count as a game. */
  get racing(): boolean { return this.run?.kind === "speed"; }

  private center(id: string): Pt {
    return centroid(this.discovery.targets.get(id)! as [number, number][]);
  }

  private stop(): void {
    this.run = null;
    this.events.emit("modeStatus", { text: "" });
  }

  private startSpeed(): void {
    const ids = [...this.discovery.targets.keys()];
    if (ids.length === 0) return this.events.emit("toast", { title: "Speedrun", body: "Campus data is still loading." });
    const order = routeOrder(this.pos(), ids.map((id) => this.center(id)));
    this.run = { kind: "speed", route: order.map((i) => ids[i]!), next: 0, t: 0 };
    this.events.emit("toast", { title: "Speedrun", body: `${ids.length} places. Go!` });
  }

  private startHunt(): void {
    if (this.leftToFind().length === 0) return this.events.emit("toast", { title: "Hunt", body: "You have found every place." });
    this.run = { kind: "hunt" };
  }

  private leftToFind(): string[] {
    return [...this.discovery.targets.keys()].filter((id) => !this.discovery.isFound(id));
  }

  update(dt: number): void {
    const wantSpeed = this.input.pressed("KeyT"), wantHunt = this.input.pressed("KeyG");
    if (wantSpeed || wantHunt) {
      const same = (wantSpeed && this.run?.kind === "speed") || (wantHunt && this.run?.kind === "hunt");
      this.stop();
      if (!same) {
        this.events.emit("modeStarted", { kind: "solo" });
        wantSpeed ? this.startSpeed() : this.startHunt();
      }
    }
    const r = this.run;
    if (!r) return;
    const p = this.pos();
    if (r.kind === "speed") {
      r.t += dt;
      const id = r.route[r.next]!;
      if (distToFootprint(p.x, p.z, this.discovery.targets.get(id)!) <= M.checkpointRadiusM) {
        r.next++;
        if (r.next >= r.route.length) return this.finishSpeed(r.t);
        this.events.emit("toast", { title: `Checkpoint ${r.next}/${r.route.length}`, body: `${name(id)}  ${formatTime(r.t)}` });
      }
      const nid = r.route[r.next]!;
      const c = this.center(nid);
      this.events.emit("modeStatus", { text: `${formatTime(r.t)}  ${r.next}/${r.route.length}  next ${name(nid)} ${Math.round(Math.hypot(c.x - p.x, c.z - p.z))} m ${compass(p, c)}` });
    } else {
      const left = this.leftToFind();
      const total = this.discovery.targets.size;
      if (left.length === 0) {
        this.events.emit("toast", { title: "Hunt complete", body: `All ${total} places found.` });
        return this.stop();
      }
      const centers = left.map((id) => this.center(id));
      const i = nearestIndex(p, centers);
      const c = centers[i]!;
      this.events.emit("modeStatus", { text: `Hunt ${total - left.length}/${total}  closest: ${Math.round(Math.hypot(c.x - p.x, c.z - p.z))} m ${compass(p, c)}` });
    }
  }

  private finishSpeed(t: number): void {
    const best = this.save.bestRunSec;
    const isBest = best === undefined || t < best;
    if (isBest) { this.save.bestRunSec = t; writeSave(this.save); this.events.emit("earn", { kind: "best" }); }
    this.events.emit("toast", { title: isBest ? "New best!" : "Speedrun done", body: formatTime(t) });
    this.stop();
  }
}
