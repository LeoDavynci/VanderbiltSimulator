import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import type { Walker } from "../player/walker";
import { Hotbar } from "../ui/hotbar";
import { activeMode, SLOTS, targetMode, type ModeId } from "../ui/hotbarMath";
import type { Drone } from "./drone";
import type { MeteorSandbox } from "./meteorSandbox";
import { ModeTransition } from "./modeTransition";
import type { Rides } from "./rides";
import { TransitionFx } from "./transitionFx";
import { isVehicle } from "./transitionPlan";

const H = CONFIG.hotbar;

// Keys 1 to 7 switch how you get around: on foot, bike, squirrel, car (only beside a road), scooter, drone, web swing. Pressing the slot
// you are in goes back on foot. Swing is what turns fun mode on: web swing, double jump and the glider (Walker.swingMode). P flies the drone like slot 6, and Esc lands it.
// A switch plays as an animation (transitionPlan.ts, ModeTransition); a press while one plays is ignored. Refusals float above the hotbar.
export class ModeSwitch implements System {
  private readonly view: Hotbar;
  private poll = 0;
  private off: Array<() => void> = [];
  private readonly fx: TransitionFx;
  private readonly transition: ModeTransition;

  constructor(events: EventBus, private input: Input, private walker: Walker, private rides: Rides, private drone: () => Drone | null, scene: Scene, private meteor?: MeteorSandbox, private racing: () => boolean = () => false) {
    this.view = new Hotbar(
      meteor && (() => this.toggleMeteor()),
      (id) => { if (this.walker.enabled || this.droneUp) this.select(id); },
      () => events.emit("openScreen", { screen: "map" }),
    );
    this.off.push(events.on("screenChanged", ({ screen }) => this.view.setVisible(screen === "none")));
    this.fx = new TransitionFx(scene);
    this.transition = new ModeTransition({ walker, rides, drone, fx: this.fx, events, warn: (text) => this.view.warn(text), allowed: () => !this.blocked });
  }

  /** Where a panel that sits on the hotbar goes. */
  get dock(): HTMLElement { return this.view.dock; }

  private get droneUp(): boolean { return this.drone()?.active ?? false; }

  /** A switch is playing, or the drone is lifting off or setting down beside the player. Presses wait for it to finish. */
  get busy(): boolean { return this.transition.busy || (this.drone()?.busy ?? false); }

  /** Why this slot is off because of a game, or "". */
  private lock(id: ModeId | "meteor"): string {
    if (id === "walk") return "";
    if (this.walker.onFootOnly) return "Not during a game";
    return this.racing() && id !== "bike" && id !== "scooter" && id !== "onewheel" ? "Not during a speed run" : "";
  }

  private current(): ModeId {
    return activeMode({ squirrel: !!this.walker.squirrel, ride: this.rides.rideKind, drone: this.droneUp, swing: this.walker.swingMode });
  }

  /** Cannot switch right now: indoors, riding along on someone else's ride, or in dev flight. */
  private get blocked(): boolean { return this.walker.indoors || this.walker.seated || this.walker.flying; }

  update(dt: number): void {
    this.transition.update(dt);
    const now = this.current();
    if (this.walker.swingMode && now !== "swing" && now !== "walk" && !this.transition.busy) this.walker.swingMode = false; // got on a ride by hand: swing is off
    if (this.lock("swing")) this.walker.swingMode = false;
    if (this.lock(now) && !this.busy) this.select("walk"); // tag or a speed run: out of whatever it does not allow
    if (this.meteor?.selected && (this.lock("meteor") || now !== "walk")) this.meteor.selected = false;
    this.view.setMeteorVisible(this.meteor?.active ?? false);
    this.view.set(this.meteor?.selected ? "meteor" : this.transition.target ?? now);
    if ((this.poll -= dt) <= 0) {
      this.poll = H.pollSec;
      for (const slot of SLOTS) {
        const locked = !!this.lock(slot.id), dim = slot.id !== "walk" && (locked || slot.id !== now) && (locked || this.blocked || (slot.id === "car" && !this.rides.roadNear(H.carRoadM)));
        this.view.setDim(slot.id, dim);
      }
      this.view.setDim("meteor", !!this.lock("meteor") || this.blocked || !this.walker.enabled || !!this.walker.squirrel || this.walker.riding);
    }
    if (!this.walker.enabled && !this.droneUp) return; // a menu, the helicopter or a door scene has the keys
    for (const slot of SLOTS) if (this.input.pressed(slot.code)) { this.select(slot.id); break; }
    if (this.meteor && this.input.pressed("Digit8")) this.toggleMeteor();
    if (this.input.pressed("KeyP")) this.select("drone");
  }

  /** Esc while flying the drone lands it instead of opening the pause menu. True when it used the press. */
  escape(): boolean {
    if (!this.droneUp || this.busy) return false;
    this.select("drone");
    return true;
  }

  private toggleMeteor(): void {
    if (!this.meteor?.active || this.busy) return;
    const why = this.lock("meteor");
    if (why) { this.view.nope("meteor"); this.view.warn(why); return; }
    if (this.blocked) {
      this.view.nope("meteor");
      this.view.warn(this.walker.indoors ? "Step outside first" : "Not right now");
      return;
    }
    if (!this.walker.enabled || this.walker.squirrel || this.walker.riding) {
      this.view.nope("meteor");
      this.view.warn("Step on foot first");
      return;
    }
    this.walker.swingMode = false;
    this.meteor.selected = !this.meteor.selected;
  }

  select(pressed: ModeId): void {
    if (this.meteor) this.meteor.selected = false;
    if (this.busy) return; // one switch at a time: no stacked vehicles, no half finished states
    const cur = this.current(), target = targetMode(cur, pressed);
    if (target === cur) return;
    const why = this.lock(target);
    if (why) return this.refuse(pressed, why);
    if (target !== "walk" && this.blocked) return this.refuse(pressed, this.walker.indoors ? "Step outside first" : "Not right now");
    if (target === "car" && !this.rides.roadNear(H.carRoadM)) return this.refuse(pressed, "Stand near a road to get a car");
    if (isVehicle(cur) && this.walker.airborne) return this.refuse(pressed, "Land first");
    this.transition.start(cur, target);
  }

  private refuse(slot: ModeId, body: string): void {
    this.view.nope(slot);
    this.view.warn(body);
  }

  dispose(): void { this.off.forEach((f) => f()); this.transition.dispose(); this.fx.dispose(); this.view.dispose(); }
}

