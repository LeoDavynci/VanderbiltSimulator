// Talking to a student: E starts it, they turn, peep and are captioned, E again says something else, walking away ends it.
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import type { Digest } from "../net/news";
import { EMPTY_DIGEST } from "../net/news";
import type { Activity } from "../npc/dialogLines";
import { lineFor } from "../npc/dialogMath";
import { play, type ActorRef, type ScenePlay } from "../player/actorCue";
import { speechBeats } from "../player/facePose";
import type { Avatar } from "../player/avatar";
import type { WeatherKind } from "../world/weatherKinds";

const D = CONFIG.npc.dialog;
type Point = { x: number; y: number; z: number };

export interface TalkPeople {
  talkTarget(x: number, y: number, z: number, range: number): number;
  headAt(i: number, out: Point): boolean;
  faceTo(i: number, x: number, z: number, sec: number): void;
  actor(i: number): ActorRef | null;
}
/** What the player is up to. null when they cannot talk at all (indoors, a menu, the camera elsewhere). */
export interface TalkPlayer { x: number; y: number; z: number; dancing: boolean; flying: boolean; riding: boolean; swimming: boolean; disguised: boolean; squirrel: boolean; seated: boolean }

export interface TalkDeps {
  input: Pick<Input, "pressed">;
  events: EventBus;
  people: TalkPeople;
  player(): TalkPlayer | null;
  weather(): WeatherKind;
  hour(): number;
  digest(): Promise<Digest>;
  caption: { show(text: string, credit?: string): void; portrait(url: string): void; reveal(share: number): void; hide(): void };
  /** Turns the player toward (x, z), or lets go. */
  face(at: { x: number; z: number } | null): void;
  /** A picture of their head and shoulders. */
  portrait(body: Avatar): Promise<string>;
  now?(): number;
  rng?(): number;
}

export class Talk implements System {
  private current: { who: number; play: ScenePlay; sec: number } | null = null;
  private prompted = "";
  private turn = 0;
  private busy = { door: false, ride: false };
  private digest = EMPTY_DIGEST;
  private asked = false;
  private time = 0;
  private rodeAt = -Infinity;
  private flewAt = -Infinity;
  private head: Point = { x: 0, y: 0, z: 0 };
  private pictured: { body: Avatar; url: string } | null = null;

  constructor(private deps: TalkDeps) {
    // E belongs to a door or a ride first. It comes to us before a free seat, but someone sitting uses it to stand up.
    deps.events.on("doorPrompt", ({ text, info }) => { this.busy.door = !!text && !info; });
    deps.events.on("ridePrompt", ({ text }) => { this.busy.ride = !!text; });
    deps.events.on("screenChanged", ({ screen }) => { if (screen !== "none") this.close(); });
  }

  update(dt: number): void {
    this.time += dt;
    const me = this.deps.player(), c = this.current;
    if (me?.riding) this.rodeAt = this.time;
    if (me?.flying) this.flewAt = this.time;
    if (c && (!me || !this.deps.people.headAt(c.who, this.head) || Math.hypot(this.head.x - me.x, this.head.z - me.z) > D.breakM)) this.close();
    if (this.current) this.deps.caption.reveal(this.current.play.elapsed / this.current.sec);
    this.deps.face(this.current ? this.head : null);
    const free = me && !me.seated && !this.busy.door && !this.busy.ride;
    const who = this.current ? this.current.who : free ? this.deps.people.talkTarget(me.x, me.y, me.z, D.rangeM) : -1;
    this.prompt(!this.current && who >= 0 ? "Talk" : "", !!this.current);
    // Only take the E tap when it is ours: it may be meant for something registered after us.
    if (free && who >= 0 && this.deps.input.pressed("KeyE")) this.say(who, me);
  }

  private say(who: number, me: TalkPlayer): void {
    const { people, events, caption } = this.deps, ref = people.actor(who);
    if (!ref || !people.headAt(who, this.head)) return;
    if (!this.asked) { this.asked = true; void this.deps.digest().then((d) => { this.digest = d; }); }
    const before = this.current;
    this.current = null;
    before?.play.cancel();
    const line = lineFor({ hour: this.deps.hour(), weather: this.deps.weather(), activity: this.activity(me), now: (this.deps.now ?? Date.now)(), turn: this.turn, digest: this.digest },
      D.newsEvery, this.deps.rng ?? Math.random);
    const sec = Math.max(0.5, speechBeats(line.text).sec), duration = sec + D.lingerSec;
    const eyes = { x: me.x, y: me.y + D.eyeY, z: me.z };
    let started: ScenePlay | null = null;
    started = play(ref, [
      { at: 0, duration, op: "lookAt", target: () => eyes },
      { at: 0, duration, op: "express", mood: "happy", weight: D.mood },
      { at: 0, duration: sec, op: "talk", text: line.text },
    ], {
      onTalk: (text) => events.emit("speech", { text, x: this.head.x, z: this.head.z, seed: who + 100 }),
      onEnd: () => { if (this.current?.play === started) { this.current = null; caption.hide(); } },
    });
    if (!started) { caption.hide(); return; } // already in a scene, or gone
    this.turn++;
    this.current = { who, play: started, sec };
    people.faceTo(who, me.x, me.z, duration);
    caption.show(line.text, line.credit);
    this.picture(ref.avatar()!);
  }

  /** One picture per body, taken once: more lines from them reuse it. */
  private picture(body: Avatar): void {
    if (this.pictured?.body === body) return this.deps.caption.portrait(this.pictured.url);
    const shot = this.pictured = { body, url: "" };
    this.deps.caption.portrait("");
    void this.deps.portrait(body).then((url) => {
      shot.url = url;
      if (this.pictured === shot) this.deps.caption.portrait(url);
    });
  }

  private activity(me: TalkPlayer): Activity | null {
    const recent = (at: number): boolean => this.time - at < D.recentSec;
    if (me.squirrel) return "squirrel";
    if (me.dancing) return "dancing";
    if (recent(this.flewAt)) return "flying";
    if (me.swimming) return "swimming";
    if (recent(this.rodeAt)) return "riding";
    return me.disguised ? "disguised" : null;
  }

  private close(): void {
    const c = this.current;
    this.current = null;
    c?.play.cancel();
    this.deps.caption.hide();
  }

  private prompt(text: string, talking: boolean): void {
    const key = `${text}|${talking}`;
    if (key !== this.prompted) { this.prompted = key; this.deps.events.emit("talkPrompt", { text, talking }); }
  }
}
