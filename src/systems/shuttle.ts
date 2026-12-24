// The shuttle between campus and Lower Broadway: walk up to a stop, press E, the screen fades and you step off at the other one.
import { STOPS, type Stop } from "../../shared/broadway/street";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import type { Walker } from "../player/walker";
import { DoorTransition } from "./doorTransition";

/** Pure: the stop within reach of (x, z), if any. */
export const stopNear = (x: number, z: number, reach: number = CONFIG.broadway.street.shuttleReach): Stop | undefined => STOPS.find((s) => Math.hypot(s.at.x - x, s.at.z - z) < reach);

export class Shuttle implements System {
  private readonly through: DoorTransition;
  private prompt = "";

  constructor(private input: Input, private walker: Walker, private events: EventBus, private heightAt: (x: number, z: number) => number, ready: () => boolean) {
    this.through = new DoorTransition({ dolly: (s) => { walker.dolly = s; }, fade: (on) => events.emit("fade", { on }), ready });
  }

  update(dt: number): void {
    if (this.through.busy) return this.through.update(dt);
    const w = this.walker, p = w.pose, free = w.enabled && !w.riding && !w.sitting && !w.flying && !w.squirrel && !w.indoors && w.talkingTo === null;
    const stop = free ? stopNear(p.x, p.z) : undefined;
    this.say(stop?.prompt ?? "");
    if (stop && this.input.pressed(CONFIG.entrances.interaction.key)) { this.say(""); this.ride(stop); }
  }

  ride(from: Stop): void {
    const to = STOPS.find((s) => s.id === from.to)!.arrive;
    this.through.start(() => this.walker.placeAt(to.x, this.heightAt(to.x, to.z), to.z, to.yaw));
  }

  private say(text: string): void {
    if (text === this.prompt) return;
    this.prompt = text;
    this.events.emit("doorPrompt", { text });
  }
}
