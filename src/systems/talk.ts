// Talking to someone: E starts it, they turn, peep and are captioned, 1 or 2 says one of your two replies (E is the first), walking
// away ends it. Looking at someone else nearby offers them instead.
import { downtown } from "../../shared/broadway/frame";
import { BROADWAY_SMALL, BROADWAY_TOPICS } from "../npc/dialogue/broadway";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import type { Digest } from "../net/news";
import { EMPTY_DIGEST } from "../net/news";
import { PROFESSOR_SMALL, STUDENT_SMALL } from "../npc/dialogue/small";
import type { Activity } from "../npc/dialogue/types";
import { freshTurn, lineFor, pick, toLine, type Line, type Speaker } from "../npc/dialogMath";
import { play, type ActorCue, type ActorRef, type ScenePlay } from "../player/actorCue";
import { revealedLetters, speechBeats, type DialogueSpeech } from "./voiceMath";
import type { Avatar } from "../player/avatar";
import type { WeatherKind } from "../world/weatherKinds";

const D = CONFIG.npc.dialog;
type Point = { x: number; y: number; z: number };
const KEYS = ["Digit1", "Digit2"] as const;
/** Something you can say or do, and the key for it. */
export interface Choice { key: string; text: string }

export interface TalkPeople {
  /** view: only someone within the cone around that heading (cos of its half angle). skip: not this one. */
  talkTarget(x: number, y: number, z: number, range: number, view?: { yaw: number; cos: number }, skip?: number): number;
  headAt(i: number, out: Point): boolean;
  faceTo(i: number, x: number, z: number, sec: number): void;
  actor(i: number): ActorRef | null;
  who(i: number): Speaker;
  /** The scripted line that opens a talk with them now, or null when they chat like anyone. */
  script?(i: number): Line | null;
  /** Gestures to go with a line that takes this long to say. */
  gestures?(i: number, text: string, sec: number): ActorCue[];
  /** They have just said this. */
  heard?(i: number, text: string): void;
}
/** What the player is up to. null when they cannot talk at all (a menu, the camera elsewhere). */
export interface TalkPlayer { x: number; y: number; z: number; yaw: number; dancing: boolean; flying: boolean; riding: boolean; swimming: boolean; disguised: boolean; squirrel: boolean; seated: boolean }

export interface TalkDeps {
  input: Pick<Input, "pressed">;
  events: EventBus;
  people: TalkPeople;
  player(): TalkPlayer | null;
  weather(): WeatherKind;
  hour(): number;
  digest(): Promise<Digest>;
  /** Touch screens get the whole line at once. */
  instant?: boolean;
  caption: { show(text: string, who: string, credit?: string): void; choices(list: readonly Choice[]): void; portrait(url: string): void; reveal(count: number): void; hide(): void };
  /** Turns the player toward (x, z), or lets go. */
  face(at: { x: number; z: number } | null): void;
  /** A picture of their head and shoulders. */
  portrait(body: Avatar): Promise<string>;
  now?(): number;
  rng?(): number;
}

export class Talk implements System {
  private current: { who: number; broadway: boolean; play: ScenePlay; speech: DialogueSpeech; line: Line; choices: readonly Choice[]; other: number; yaw: number } | null = null;
  private said = new Map<number, Set<string>>();
  private prompted = "";
  private turn = 0;
  private busy = { door: false, elevator: false, ride: false };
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
    deps.events.on("elevatorMenu", ({ floors }) => { this.busy.elevator = floors.length > 0; if (this.busy.elevator && this.current) this.close(); });
    deps.events.on("ridePrompt", ({ text }) => { this.busy.ride = !!text; });
    deps.events.on("screenChanged", ({ screen }) => { if (screen !== "none") this.close(); });
  }

  update(dt: number): void {
    this.time += dt;
    const me = this.deps.player(), c = this.current;
    if (me?.riding) this.rodeAt = this.time;
    if (me?.flying) this.flewAt = this.time;
    if (c && (!me || !this.deps.people.headAt(c.who, this.head) || c.broadway !== downtown(this.head.x) || Math.hypot(this.head.x - me.x, this.head.z - me.z) > D.breakM
      || Math.abs(this.head.y - me.y - D.eyeY) >= CONFIG.colliders.personH)) this.close();
    const now = this.current;
    if (now && !this.deps.instant && now.speech.words.length) this.deps.caption.reveal(revealedLetters(now.speech, now.speech.elapsed()));
    this.deps.face(this.current ? this.head : null);
    const free = me && !me.seated && !this.busy.door && !this.busy.elevator && !this.busy.ride;
    const other = now && free ? this.otherInView(me, now) : -1;
    if (now && other !== now.other) {
      now.other = other;
      this.deps.caption.choices(other >= 0 ? [...now.choices, { key: "KeyE", text: "Talk to them instead" }] : now.choices);
    }
    const who = other >= 0 ? other : now?.who ?? (free ? this.pickTarget(me) : -1);
    this.prompt(!now && who >= 0 ? "Talk" : "", !!now);
    // The number keys are ours for the whole conversation, or the hotbar would put you on a bike in the middle of it.
    if (now && me) {
      const one = this.deps.input.pressed(KEYS[0]), two = this.deps.input.pressed(KEYS[1]);
      if (one || two) return this.answer(one ? 0 : 1, now, me);
    }
    // Only take the E tap when it is ours: it may be meant for something registered after us.
    if (!free || who < 0 || !this.deps.input.pressed("KeyE")) return;
    if (now && other < 0) this.answer(0, now, me);
    else this.say(who, me);
  }

  /** You say choice i, so they answer it. Once a topic is over the choices are a new one or goodbye. */
  private answer(i: number, { who, line, choices }: NonNullable<Talk["current"]>, me: TalkPlayer): void {
    if (i >= choices.length) return;
    const reply = line.replies[i];
    if (reply) this.say(who, me, toLine(reply[1]));
    else if (i === 0) this.say(who, me);
    else this.say(who, me, toLine(pick(this.small(this.deps.people.who(who)).farewell, this.rng)), true);
  }

  private rng = (): number => (this.deps.rng ?? Math.random)();
  private small(speaker: Speaker) {
    if (downtown(this.head.x)) return BROADWAY_SMALL;
    return "department" in speaker ? PROFESSOR_SMALL : STUDENT_SMALL;
  }

  /** Whoever you are looking at in reach, else the nearest. */
  private pickTarget(me: TalkPlayer): number {
    const { people } = this.deps, seen = people.talkTarget(me.x, me.y, me.z, D.rangeM, { yaw: me.yaw, cos: Math.cos(D.lookRad) });
    return seen >= 0 ? seen : people.talkTarget(me.x, me.y, me.z, D.rangeM);
  }

  /** Someone else you have turned to, while the one you are talking with is out of view. */
  private otherInView(me: TalkPlayer, { who, yaw }: { who: number; yaw: number }): number {
    if (Math.cos(me.yaw - yaw) >= Math.cos(D.lookRad)) return -1; // you have not turned since they started
    const view = { yaw: me.yaw, cos: Math.cos(D.lookRad) };
    const dx = this.head.x - me.x, dz = this.head.z - me.z;
    if (dx * Math.sin(view.yaw) + dz * Math.cos(view.yaw) >= view.cos * Math.hypot(dx, dz)) return -1;
    return this.deps.people.talkTarget(me.x, me.y, me.z, D.rangeM, view, who);
  }

  private say(who: number, me: TalkPlayer, next?: Line, goodbye = false): void {
    const { people, events, caption } = this.deps, ref = people.actor(who);
    if (!ref || !people.headAt(who, this.head)) return;
    const broadway = downtown(this.head.x);
    if (!broadway && !this.asked) { this.asked = true; void this.deps.digest().then((d) => { this.digest = d; }); }
    const before = this.current;
    this.current = null;
    before?.play.cancel();
    const speaker = people.who(who), small = this.small(speaker);
    let said = this.said.get(who);
    if (!said) this.said.set(who, said = new Set());
    const script = people.script?.(who) ?? null;
    if (script && next && !next.replies.length) goodbye = true; // a scripted talk ends with its last line, no small talk after
    const line = next ?? script ?? (broadway ? freshTurn(BROADWAY_TOPICS, this.rng, said) : lineFor(speaker, { hour: this.deps.hour(), weather: this.deps.weather(), activity: this.activity(me), now: (this.deps.now ?? Date.now)(), turn: this.turn, digest: this.digest },
      D.newsEvery, this.rng, said));
    if (!broadway && !next && !("department" in speaker)) this.turn++;
    const seed = who + 100, start = this.time, audio = new AbortController();
    const speech = { ...speechBeats(line.text, seed), elapsed: () => this.time - start, signal: audio.signal };
    const duration = speech.sec + (goodbye ? D.goodbyeSec : D.lingerSec);
    const eyes = { x: me.x, y: me.y + D.eyeY, z: me.z };
    let started: ScenePlay | null = null;
    started = play(ref, [
      { at: 0, duration, op: "lookAt", target: () => eyes },
      { at: 0, duration, op: "express", mood: "happy", weight: D.mood },
      { at: 0, duration: speech.sec, op: "talk", text: line.text, speech },
      ...(people.gestures?.(who, line.text, speech.sec) ?? []),
    ], {
      onTalk: (text) => events.emit("speech", { text, x: this.head.x, y: this.head.y, z: this.head.z, seed, dialogue: speech }),
      onEnd: () => {
        audio.abort();
        if (this.current?.play === started) { this.current = null; caption.hide(); }
      },
    });
    if (!started) { caption.hide(); return; } // already in a scene, or gone
    const answers = goodbye ? [] : line.replies.length ? line.replies.map(([you]) => you) : [pick(small.moveOn, this.rng), pick(small.bye, this.rng)];
    const choices = answers.map((text, i) => ({ key: KEYS[i]!, text }));
    this.current = { who, broadway, play: started, speech, line, choices, other: -1, yaw: me.yaw };
    people.faceTo(who, me.x, me.z, duration);
    caption.show(line.text, broadway && !script ? "Broadway local" : speaker.label, "department" in speaker ? "Fictional dialogue" : line.credit);
    caption.choices(choices);
    if (this.deps.instant || !speech.words.length) caption.reveal(line.text.length);
    this.picture(ref.avatar()!);
    people.heard?.(who, line.text);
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
