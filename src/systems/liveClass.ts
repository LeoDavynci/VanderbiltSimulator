// A class with somebody teaching it (shared/lectures.ts): a made-up professor walks along the board, writes on it, turns round and talks. The room's
// students and chairs are its own; this adds the professor, the board and the voice. It runs on the wall clock, so walking in late means missing the start.
import type { Scene } from "@babylonjs/core";
import type { LiveLecture } from "../../shared/lectures";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { Avatar } from "../player/avatar";
import { advancePhase, avatarPose, smoothYaw, strideLen, type AvatarPose } from "../player/avatarAnim";
import { defaultLook, type Look } from "../player/character";
import { boardSpot, near } from "../props/lecture";
import { momentAt, timetable, type Facing, type Moment, type Timetable } from "../props/liveClass";
import { SpeakerLabel } from "../ui/speakerLabel";
import { ChalkBoard } from "../world/chalkBoard";
import { speechBeats } from "./voiceMath";

const C = CONFIG.liveClass, TURN: Readonly<Record<Facing, number>> = { board: 0, right: Math.PI / 2, class: Math.PI, left: -Math.PI / 2 };

export class LiveClass implements System {
  readonly plan: Timetable;
  now: Moment | null = null;
  /** Seconds. A test can hold the class at any moment of it. */
  clock = (): number => Date.now() / 1000;
  private professor: Avatar | null = null;
  private board: ChalkBoard | null = null;
  private label: SpeakerLabel | null = null;
  private inside = false;
  private yaw = 0;
  private phase = 0;
  private time = 0;
  private said = -1;

  constructor(private readonly scene: Scene, private readonly events: EventBus, private readonly player: () => { x: number; y: number; z: number }, private readonly lecture: LiveLecture) {
    this.plan = timetable(lecture);
    events.on("indoorsChanged", ({ indoors, room }) => { this.inside = indoors && room === lecture.plan.networkRoom; if (!this.inside) this.dismiss(); });
  }

  private assemble(): void {
    const look: Look = { ...defaultLook(), ...C.look };
    this.professor = new Avatar(this.scene, look);
    this.professor.setVisible(true);
    this.board = new ChalkBoard(this.scene, this.lecture, this.plan);
    this.label = new SpeakerLabel(this.lecture.professor, "gold");
    this.said = -1;
  }
  private dismiss(): void {
    this.professor?.dispose(); this.board?.dispose(); this.label?.dispose();
    this.professor = this.board = this.label = this.now = null;
  }

  update(dt: number): void {
    if (!this.inside) return;
    const at = this.player(), here = near(this.lecture, at, this.professor ? C.leaveM : C.nearM);
    if (!here) { if (this.professor) this.dismiss(); return; }
    if (!this.professor) this.assemble();
    const professor = this.professor!, now = this.now = momentAt(this.plan, this.clock(), this.lecture.board.h), spot = boardSpot(this.lecture, now.x, now.off), heading = (this.lecture.plan.grid * Math.PI) / 180 + TURN[now.face];
    this.time += dt;
    this.yaw = this.said < 0 ? heading : smoothYaw(this.yaw, heading, dt);
    this.phase = advancePhase(this.phase, now.speed, dt, strideLen(now.speed));
    this.board!.show(now);
    this.speak(now, spot);
    const pose = avatarPose({
      mode: "walk", speed: now.speed, grounded: true, vy: 0, slide: false, ride: null, phase: this.phase, time: this.time, climbT: 0, noStretch: true,
      stride: strideLen(now.speed), scale: professor.restScale, idleT: this.time, chat: now.line ? { talk: true, t: now.line.since } : null,
    });
    professor.apply(now.reach === null ? pose : this.writing(pose, now.reach, spot[1]), dt);
    professor.place(spot[0], spot[1], spot[2], this.yaw);
    if (!now.line) this.label!.hide(); // a name over the back of a head would only hide what is being written
    else this.label!.place(this.scene, spot[0], spot[1] + CONFIG.student.height * professor.restScale + C.labelLift, spot[2], dt);
  }

  /** The right arm out to the board at the height of the chalk, with the small quick strokes of writing. */
  private writing(p: AvatarPose, reach: number, floor: number): AvatarPose {
    const { y, h } = this.lecture.board, up = this.lecture.plan.elevation + y + reach * h - floor - C.shoulder, raise = Math.PI / 2 + Math.atan2(up, C.writeOff), w = C.stroke;
    return { ...p, armR: Math.min(C.armMost, raise - C.elbow / 2) + w.up * Math.sin(this.time * w.hz * 6.28), elbowR: C.elbow + w.elbow * Math.sin(this.time * w.hz * 9.1), outR: w.out * Math.sin(this.time * w.hz * 4.3), nod: p.nod - 0.12 * Math.max(0, up) };
  }

  private speak(now: Moment, [x, y, z]: readonly [number, number, number]): void {
    const line = now.line;
    if (!line) { if (this.said >= 0) this.label!.hush(); this.said = Math.max(this.said, 0); return; }
    this.label!.say(line.text, 1);
    if (this.said === line.index) return;
    const fresh = line.since < C.catchSec; // walked in on the middle of a sentence: read it, the voice starts with the next
    this.said = line.index;
    if (!fresh) return;
    this.professor!.face.talk(speechBeats(line.text, C.voice));
    this.events.emit("speech", { text: line.text, x, y: y + C.shoulder, z, seed: C.voice });
  }

  dispose(): void { this.dismiss(); }
}
