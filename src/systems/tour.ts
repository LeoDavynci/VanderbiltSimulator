import type { Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { writeSave, type SaveData } from "../core/save";
import { smoothYaw } from "../player/avatarAnim";
import { normalizeLook } from "../player/character";
import { sceneActor, type SceneActor } from "../player/sceneActor";
import type { Walker } from "../player/walker";
import type { Circle } from "../props/colliders";
import { isDraft, TOURS } from "../tour";
import { isReal, tipOf } from "../tour/content/tips";
import { alongPath, beatsOf, faceTo, pathLength, pointAt, readTour, signature, startSpot, stepGuide, stepTour, stopsLeft, walkLine, type Beat, type Lead, type Spot, type Tour, type TourAction, type TourState } from "../tour/tourMath";
import type { TourButton, TourHud, TourView } from "../ui/tourHud";

const T = CONFIG.tour;
type Pt = readonly [number, number];

export interface TourHost {
  playing(): boolean; // in the world, not on the title screen or behind a menu
  floorAt(x: number, z: number): number;
  plan(from: Pt, to: Pt): readonly Pt[]; // along the walkways
  guide(goal: Spot | null): void; // the line on the map
  land(x: number, z: number, yaw: number): void; // the player, somewhere else
  setHour(hour: number): void;
  inside(): string | null; // the building the player is in
  enter(building: string): void;
  leave(): void;
}

/** Runs one tour: the guide who leads and waits, what is on the card, and how far the player got. The rules are in src/tour/tourMath.ts. */
export class TourSystem implements System {
  private state: TourState;
  private actor: SceneActor | null = null;
  private path: readonly Pt[] = [];
  private length = 0;
  private lead: Lead = { s: 0, waiting: false };
  private at: Spot;
  private yaw = 0;
  private ended: string | null = null; // the answer to the last question

  constructor(private scene: Scene, private input: Pick<Input, "pressed">, private walker: Walker, private tour: Tour, private host: TourHost, private hud: TourHud, private save: SaveData) {
    this.state = readTour(tour, save.tours?.[tour.id]);
    const { x, z, yaw } = startSpot(tour, this.state);
    this.at = { x, z };
    this.yaw = yaw;
    const hour = tour.stops[this.state.stop]!.hour;
    if (hour !== undefined) host.setHour(hour);
    if (this.state.phase === "walk") this.setOff();
  }

  private get stop() { return this.tour.stops[this.state.stop]!; }
  private get beat(): Beat | undefined { return this.state.phase === "stop" ? beatsOf(this.stop)[this.state.beat] : undefined; }

  /** Where to go now, for the maps. */
  get target(): (Spot & { name: string }) | null {
    return this.state.phase === "walk" ? { x: this.stop.at.x, z: this.stop.at.z, name: this.stop.place } : null;
  }
  get ring(): (Spot & { name: string }) | null { return this.target; }
  /** A waiting guide shines, so whoever wandered off finds them again. */
  get beam(): (Spot & { name: string }) | null {
    const me = this.walker.pose, to = this.lead.waiting ? { ...this.at, name: "Meet me here" } : null;
    return this.state.phase === "walk" && to && Math.hypot(to.x - me.x, to.z - me.z) > T.beamOffM ? to : null;
  }
  get progress(): TourState { return this.state; }

  /** The guide, for collisions. */
  readonly solids = (visit: (c: Circle) => void): void => {
    if (this.actor) visit({ ...this.at, r: T.solidR, y0: this.host.floorAt(this.at.x, this.at.z), h: CONFIG.colliders.personH });
  };

  update(dt: number): void {
    const on = this.host.playing();
    this.hud.show(on);
    if (!on) return;
    this.walker.onFootOnly = this.walker.mouseSwingBlocked = true; // walking only: no rides, powers, games or punches on a tour
    this.keys();
    if (this.state.phase === "walk" && !this.walker.indoors) this.walk(dt);
    else if (this.state.phase === "stop") this.watch();
    this.draw(dt);
    this.hud.render(this.view());
  }

  /** A button or its key. */
  act(id: string): void {
    const beat = this.beat;
    if (this.state.phase === "end") { if (id.startsWith("tip:")) this.ended = id.slice(4); return; }
    if (id === "next") {
      if (beat?.kind === "moment" && beat.moment.kind === "enter" && this.host.inside() !== beat.moment.building) { this.host.enter(beat.moment.building); return; }
      if (beat?.kind === "moment" && (beat.moment.kind === "sit" || (beat.moment.kind === "enter" && beat.moment.sit))) return; // sitting down moves it on
      this.go({ type: "next" });
    } else if (id === "skip") this.go({ type: "skip" });
    else if (id.startsWith("pick:")) this.go({ type: "pick", id: id.slice(5) });
  }

  private keys(): void {
    const buttons = this.buttons();
    for (const b of buttons) if (this.input.pressed(b.key)) { this.act(b.id); return; }
  }

  private go(a: TourAction): void {
    const was = this.state;
    this.state = stepTour(this.tour, was, a);
    if (this.state === was) return;
    if (was.phase === "walk" && a.type === "skip") this.jump();
    if (this.state.phase === "walk" && (was.phase !== "walk" || was.stop !== this.state.stop)) { this.host.leave(); this.setOff(); }
    if (this.state.phase === "end") { this.host.leave(); this.host.guide(null); }
    this.save.tours = { ...this.save.tours, [this.tour.id]: this.state };
    writeSave(this.save);
  }

  private setOff(): void {
    const to = this.stop.at;
    if (this.stop.hour !== undefined) this.host.setHour(this.stop.hour);
    this.path = this.host.plan([this.at.x, this.at.z], [to.x, to.z]);
    this.length = pathLength(this.path);
    this.lead = { s: 0, waiting: false };
    this.host.guide({ x: to.x, z: to.z });
  }

  /** Past the walk: the player next to the guide at the stop. */
  private jump(): void {
    const to = this.stop.at, by = pointAt(this.path, Math.max(0, this.length - T.landM));
    const from = this.length > T.landM ? by : faceTo(to, T.landM);
    this.host.leave();
    this.host.land(from.x, from.z, Math.atan2(to.x - from.x, to.z - from.z));
    this.arrive();
  }

  private arrive(): void {
    this.at = { x: this.stop.at.x, z: this.stop.at.z };
    this.lead = { s: this.length, waiting: false };
    this.host.guide(null);
  }

  private walk(dt: number): void {
    const me = this.walker.pose, to = this.stop.at;
    if (Math.hypot(me.x - to.x, me.z - to.z) < T.arriveM) { this.arrive(); this.go({ type: "arrive" }); return; }
    if (this.length < 0.5) return;
    this.lead = stepGuide(this.lead, this.length, alongPath(this.path, me), dt, T);
    this.at = pointAt(this.path, this.lead.s);
  }

  /** Sitting down is its own button. */
  private watch(): void {
    const beat = this.beat;
    if (beat?.kind !== "moment" || !this.walker.sitting) return;
    const m = beat.moment;
    if (m.kind === "sit" || (m.kind === "enter" && m.sit && this.host.inside() === m.building)) this.go({ type: "next" });
  }

  private draw(dt: number): void {
    const me = this.walker.pose, d = Math.hypot(this.at.x - me.x, this.at.z - me.z), out = !this.walker.indoors;
    if (!this.actor && out && d < T.showM) this.actor = sceneActor(this.scene, normalizeLook(T.look), { ...this.at, yaw: this.yaw }, this.host.floorAt);
    else if (this.actor && (!out || d > T.showM + T.hideM)) { this.actor.dispose(); this.actor = null; }
    if (!this.actor) return;
    const walking = this.state.phase === "walk" && !this.lead.waiting && this.lead.s < this.length;
    const face = walking ? pointAt(this.path, this.lead.s + 0.5).yaw : Math.atan2(me.x - this.at.x, me.z - this.at.z);
    this.yaw = smoothYaw(this.yaw, face, dt);
    this.actor.walk(this.at.x, this.at.z, this.yaw);
  }

  private buttons(): TourButton[] {
    const { phase } = this.state, beat = this.beat, NEXT = "Enter", SKIP = "KeyZ";
    if (phase === "intro") return [{ id: "next", key: NEXT, label: "Start" }];
    if (phase === "walk") return [{ id: "skip", key: SKIP, label: "Skip this walk" }];
    if (phase === "end") return this.ended === null ? this.state.seen.slice(0, 4).map((id, i) => ({ id: `tip:${id}`, key: `Digit${i + 1}`, label: this.signed(id) })) : [];
    if (beat?.kind === "ask") return beat.choices.map((c, i) => ({ id: `pick:${c.id}`, key: `Digit${i + 1}`, label: c.label }));
    const skip = { id: "skip", key: SKIP, label: "Skip this stop" };
    if (beat?.kind === "moment" && beat.moment.kind !== "look") {
      const m = beat.moment, there = m.kind === "enter" && this.host.inside() === m.building;
      if (m.kind === "enter" && !there) return [{ id: "next", key: NEXT, label: "Go in" }, skip];
      if (m.kind === "sit" || m.sit) return [skip];
    }
    return [{ id: "next", key: NEXT, label: "Next" }, skip];
  }

  private signed(id: string): string {
    const tip = tipOf(id);
    return tip.signed && isReal(tip) ? signature(tip.signed) : `Not collected yet: ${id}`;
  }

  private view(): TourView {
    const { phase } = this.state, t = this.tour, beat = this.beat, buttons = this.buttons(), left = stopsLeft(t, this.state);
    const base: TourView = { title: t.title, draft: isDraft(t), who: t.guide, text: "", foot: "", tip: null, buttons, links: [] };
    if (phase === "intro") return { ...base, who: "Unofficial student project, not part of Vanderbilt admissions", text: t.intro.join(" ") };
    if (phase === "end") {
      if (this.ended === null && buttons.length) return { ...base, text: t.ending.ask };
      const other = TOURS.find((o) => o.id !== t.id)!;
      return { ...base, text: t.ending.body, links: [{ href: "/", label: "Play the full game" }, { href: `/?tour=${other.id}`, label: `Try "${other.title}"` }] };
    }
    const more = left ? `${left} more ${left === 1 ? "stop" : "stops"}` : "Last stop";
    if (phase === "walk") {
      const m = Math.max(0, this.length - alongPath(this.path, this.walker.pose).s), min = Math.max(1, Math.round(m / T.paceMps / 60));
      const text = this.lead.waiting ? "I am right here whenever you are ready. No rush." : walkLine(this.stop.walk, this.length ? this.lead.s / this.length : 0) ?? "";
      return { ...base, text, foot: `Next: ${this.stop.place} · ${min} min walk · ${more}` };
    }
    const foot = `${this.stop.place} · ${more}`;
    if (beat?.kind === "tip") {
      const tip = tipOf(beat.tip), real = isReal(tip);
      return { ...base, who: "", foot, tip: { text: tip.text, by: this.signed(beat.tip), real } };
    }
    if (beat?.kind === "ask") return { ...base, text: beat.prompt, foot };
    if (beat?.kind === "moment") {
      const m = beat.moment;
      return { ...base, text: m.kind === "enter" && this.host.inside() === m.building ? m.sit ?? "Have a look around. Leave whenever you like." : m.prompt, foot };
    }
    return { ...base, text: beat?.text ?? "", foot };
  }
}
