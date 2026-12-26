import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { kindOf, type RideModel } from "../player/rideFit";
import type { Walker } from "../player/walker";
import { Hotbar } from "../ui/hotbar";
import { isTouchDevice } from "../ui/touch";
import { activeMode, isTyped, SLOTS, slotOf, stepType, targetMode, typeOf, wheelStep, type ModeId, type TypedSlot, type WheelSteps } from "../ui/hotbarMath";
import type { Drone } from "./drone";
import type { MeteorSandbox } from "./meteorSandbox";
import { ModeTransition } from "./modeTransition";
import type { Rides } from "./rides";
import { TransitionFx } from "./transitionFx";
import { isVehicle } from "./transitionPlan";

const H = CONFIG.hotbar;

// Keys 1 to 7 switch how you get around: on foot, bike, squirrel, car (only beside a road), scooter, drone, web swing. Pressing the slot
// you are in goes back on foot. Bike and scooter come in types: hold the key and scroll, or on a phone tap the slot once more, and the one picked is what the key gives from then on.
// Swing is what turns fun mode on: web swing, double jump and the glider (Walker.swingMode). P flies the drone like slot 6, and Esc lands it.
// A switch plays as an animation (transitionPlan.ts, ModeTransition); a press while one plays is ignored. Refusals float above the hotbar.
export class ModeSwitch implements System {
  private readonly view: Hotbar;
  private poll = 0;
  private off: Array<() => void> = [];
  private readonly types: Record<TypedSlot, RideModel> = { bike: "bike", scooter: "scooter" }; // what each slot gives
  private hold: { slot: TypedSlot; code: string; t: number } | null = null; // 2 or 5 is down
  private readonly fx: TransitionFx;
  private readonly transition: ModeTransition;

  constructor(events: EventBus, private input: Input, private walker: Walker, private rides: Rides, private drone: () => Drone | null, scene: Scene, private meteor?: MeteorSandbox, private racing: () => boolean = () => false) {
    this.view = new Hotbar(
      meteor && (() => this.toggleMeteor()),
      (id) => { if (this.walker.enabled || this.droneUp) this.tap(id); },
      () => events.emit("openScreen", { screen: "map" }),
      (model) => { if (this.walker.enabled || this.droneUp) this.pick(model); },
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
    if (this.racing()) return id !== "bike" && id !== "scooter" && id !== "onewheel" ? "Not during a speed run" : "";
    return this.walker.inGame() && !this.walker.indoors ? "Not during a game" : ""; // indoors every slot is off anyway, and web swing stays picked through a bull or kart ride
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
    const mode = this.transition.target ?? now, slot = slotOf(mode), on = this.transition.target ? null : this.rides.model; // one found on campus shows as itself
    this.view.set(this.meteor?.selected ? "meteor" : mode, isTyped(slot) ? on ?? this.types[slot] : null);
    for (const s of ["bike", "scooter"] as const) this.view.setType(s, on && typeOf(on).slot === s ? on : this.types[s]);
    if ((this.poll -= dt) <= 0) {
      this.poll = H.pollSec;
      for (const slot of SLOTS) {
        const locked = !!this.lock(slot.id), dim = slot.id !== "walk" && (locked || slot.id !== slotOf(now)) && (locked || this.blocked || (slot.id === "car" && !this.rides.roadNear(H.carRoadM)));
        this.view.setDim(slot.id, dim);
      }
      this.view.setDim("meteor", !!this.lock("meteor") || this.blocked || !this.walker.enabled || !!this.walker.squirrel || this.walker.riding);
    }
    if (!this.walker.enabled && !this.droneUp) return this.letGo(); // a menu, the helicopter or a door scene has the keys
    for (const slot of SLOTS) if (this.input.pressed(slot.code)) {
      this.letGo();
      if (this.walker.circuitDrive) break;
      if (isTyped(slot.id)) this.hold = { slot: slot.id, code: slot.code, t: 0 }; else this.select(slot.id);
      break;
    }
    this.holding(dt);
    if (this.meteor && this.input.pressed("Digit8")) this.toggleMeteor();
    if (this.input.pressed("KeyP")) this.select("drone");
  }

  /** 2 or 5 is down: a tap is the usual switch, held it opens the types, the wheel goes through them and letting go takes the lit one. */
  private holding(dt: number): void {
    const h = this.hold;
    if (!h) return;
    const open = this.view.picking;
    if (!this.input.held(h.code)) {
      this.letGo();
      if (open) this.pick(open.model); else if (h.t < H.holdSec) this.select(h.slot);
      return;
    }
    const before = h.t;
    h.t += dt;
    if (before >= H.holdSec || h.t < H.holdSec) return;
    const steps: WheelSteps = { sum: 0, at: 0 }, at = this.rides.model;
    this.view.openPicker(h.slot, at && typeOf(at).slot === h.slot ? at : this.types[h.slot]);
    this.input.wheelTaker = (dy) => {
      const step = wheelStep(steps, dy, performance.now() / 1000, H.wheelPx, H.wheelRestSec), p = this.view.picking;
      if (step && p) this.view.light(stepType(p.slot, p.model, step));
    };
  }

  /** A click or tap on a slot is its key. On a phone, with no key to hold, tapping the slot of the bike or scooter you are on shows the other types. */
  private tap(id: ModeId): void {
    const at = this.rides.model;
    if (isTouchDevice() && !this.busy && isTyped(id) && at && typeOf(at).slot === id) this.view.openPicker(id, at); else this.select(id);
  }

  private letGo(): void {
    if (!this.hold) return;
    this.hold = null;
    this.input.wheelTaker = null;
    this.view.closePicker();
  }

  /** Take this type of bike or scooter: at once if already on one from the same slot, else like pressing the slot. */
  private pick(model: RideModel): void {
    const { slot } = typeOf(model);
    this.types[slot] = model;
    if (this.rides.model === model || this.busy) return;
    if (slotOf(this.current()) !== slot) return this.select(slot);
    if (this.walker.airborne) return this.refuse(slot, "Land first");
    if (!this.rides.swap(model)) return this.refuse(slot, "Not right now");
    const p = this.walker.pose;
    this.fx.puff(p.x, p.y + 0.3, p.z, 0.8);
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
    if (this.walker.circuitDrive || this.busy) return; // one switch at a time: no stacked vehicles, no half finished states
    const cur = this.current(), slot = slotOf(pressed), model = isTyped(slot) ? this.types[slot] : null;
    const target = targetMode(slotOf(cur), slot) === "walk" ? "walk" : model ? kindOf(model) : pressed; // the onewheel is a mode of its own behind the scooter slot
    if (target === cur) return;
    const why = this.lock(target);
    if (why) return this.refuse(pressed, why);
    if (target !== "walk" && this.blocked) return this.refuse(pressed, this.walker.indoors ? "Step outside first" : "Not right now");
    if (target === "car" && !this.rides.roadNear(H.carRoadM)) return this.refuse(pressed, "Stand near a road to get a car");
    if (isVehicle(cur) && this.walker.airborne) return this.refuse(pressed, "Land first");
    this.transition.start(cur, target, model);
  }

  private refuse(slot: ModeId, body: string): void {
    this.view.nope(slot);
    this.view.warn(body);
  }

  dispose(): void { this.letGo(); this.off.forEach((f) => f()); this.transition.dispose(); this.fx.dispose(); this.view.dispose(); }
}

