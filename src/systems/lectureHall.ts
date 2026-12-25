// A lecture on video (shared/lectures.ts), such as the one in Featheringill 134: it plays while you sit in one of the room's chairs, for you alone, with
// a few controls at the foot of the screen.
import { type Scene } from "@babylonjs/core";
import type { VideoLecture } from "../../shared/lectures";
import { isTabAudioActive } from "../core/audioFocus";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { keyLabel, type Input } from "../core/input";
import type { Mix } from "../core/mixer";
import type { Walker } from "../player/walker";
import { inRoom, lectureRuns, lectureStep, lectureVolume, NOT_WATCHING, stepVolume, wallMiddle, type LectureEvent, type Watching } from "../props/lecture";
import { el, uiRoot } from "../ui/dom";
import { LectureScreen } from "../world/lectureScreen";

const L = CONFIG.lecture, LABEL: Readonly<Record<string, string>> = { Comma: ",", Period: "." };
type Action = keyof typeof L.keys;

export class LectureHall implements System {
  readonly runWhenPaused = true; // a pause or a menu has to reach the video
  state: Watching = NOT_WATCHING;
  screen: LectureScreen | null = null;
  own: number = L.volume;
  private at = 0; // where the lecture was when we last left the building
  private waited = 0;
  private hint = 0;
  private menu = false;
  private lent = false; // sitting down put you in first person: your own head is not in front of the screen
  private settings: { volume: number; mix?: Mix };
  private readonly bar = el("div", "u-abs u-prompt u-tag-prompt u-lecture out", "", uiRoot());
  private readonly text = {} as Record<Action, HTMLElement>;

  constructor(private readonly scene: Scene, private readonly input: Input, events: EventBus, private readonly walker: Walker, settings: { volume: number; mix?: Mix }, private readonly paused: () => boolean, private readonly lecture: VideoLecture) {
    this.settings = settings;
    events.on("settingsChanged", (s) => { this.settings = s; });
    events.on("indoorsChanged", ({ indoors, room }) => { if (indoors && room === lecture.plan.networkRoom) this.enter(); else this.leave(); });
    events.on("screenChanged", ({ screen }) => { this.menu = screen !== "none"; });
    for (const action of ["play", "restart", "quieter", "louder"] as const) {
      const button = el("button", "u-tag-btn", "", this.bar), key = L.keys[action];
      el("kbd", "", LABEL[key] ?? keyLabel(key), button);
      this.text[action] = el("span", "", { play: "Pause", restart: "Restart", quieter: "Quieter", louder: "Louder" }[action], button);
      button.onclick = () => this.act(action);
    }
  }

  private enter(): void {
    this.leave();
    this.screen = new LectureScreen(this.scene, this.lecture, { ready: () => this.step("loaded"), failed: () => this.step("failed"), stuck: () => this.step("stuck") });
  }

  private leave(): void {
    if (!this.screen) return;
    this.at = this.screen.ended ? 0 : this.screen.at;
    this.screen.close();
    this.screen = null;
    this.waited = 0;
    this.step("leave");
    this.giveBack();
    this.bar.classList.add("out");
  }

  /** Third person again if it was before, unless V was pressed in the meantime. */
  private giveBack(): void {
    if (this.lent && this.walker.inFirstPerson) this.walker.setFirstPerson(false);
    this.lent = false;
  }

  private step(event: LectureEvent): void {
    const next = lectureStep(this.state, event);
    if (next.on !== this.state.on || next.clip !== this.state.clip) this.hint = L.hintSec;
    this.state = next;
  }

  private act(action: Action): void {
    if (!this.state.seated) return;
    this.hint = L.hintSec;
    if (action === "play") { if (!this.state.on && this.screen?.ended) this.screen.rewind(); this.step("toggle"); }
    else if (action === "restart") { this.at = this.waited = 0; this.screen?.rewind(); this.step("play"); }
    else { this.own = stepVolume(this.own, action === "louder" ? 1 : -1); this.text.louder.textContent = `Louder (${Math.round(this.own * 100)}%)`; }
  }

  update(dt: number): void {
    const screen = this.screen;
    if (!screen) return;
    this.step(this.paused() || this.menu || !isTabAudioActive() ? "hold" : "release");
    const seat = this.walker.sitting, here = !!seat && inRoom(this.lecture, seat);
    if (here !== this.state.seated) {
      this.step(here ? "sit" : "stand");
      if (here && !this.walker.inFirstPerson) { this.walker.setFirstPerson(true); this.lent = true; }
      else if (!here) this.giveBack();
    }
    if (here && this.input.active) for (const action of Object.keys(L.keys) as Action[]) if (this.input.pressed(L.keys[action])) this.act(action);
    const runs = lectureRuns(this.state), { x, y, z } = this.walker.pose, [sx, sy, sz] = wallMiddle(this.lecture.plan, this.lecture.screen);
    if (this.state.clip !== "missing") screen.play(runs && !screen.ended, lectureVolume(this.settings, this.own, Math.hypot(x - sx, y - sy, z - sz)), this.at);
    if (this.state.clip !== "ready") { if (runs) this.waited += dt; screen.wait(this.waited ? this.waited : null); }
    if (screen.ended && this.state.on) this.step("stuck"); // over: Play starts it again
    if (runs) this.hint = Math.max(0, this.hint - dt);
    this.text.play.textContent = this.state.on ? "Pause" : "Play";
    this.bar.classList.toggle("out", !this.state.seated || !this.input.active || (this.state.on && this.hint === 0));
  }
}
