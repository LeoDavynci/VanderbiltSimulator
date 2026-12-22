import { NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { EventBus, type GameEvents } from "../../src/core/events";
import { ACTIVITY_LINES, EVENT_REPLIES, HEADLINE_REPLIES, HOUR_LINES, MOVE_ON, TOPIC_LINES, WEATHER_LINES } from "../../src/npc/dialogLines";
import { Avatar } from "../../src/player/avatar";
import { Talk, type TalkPlayer } from "../../src/systems/talk";
import { EMPTY_DIGEST } from "../../src/net/news";

const D = CONFIG.npc.dialog;

function setup(instant = false) {
  const body = new Avatar(new Scene(new NullEngine()));
  const events = new EventBus(), shown: string[] = [], heard: string[] = [], prompts: string[] = [];
  const me: TalkPlayer = { x: 0, y: 0, z: 0, yaw: 0, dancing: true, flying: false, riding: false, swimming: false, disguised: false, squirrel: false, seated: false };
  const pictures: string[] = [], revealed: number[] = [], lines: GameEvents["speech"][] = [];
  const replies: string[] = [], view = { other: -1 };
  let pressed = false, open = false, taken = 0, taken2 = 0, facing = false;
  events.on("speech", line => { heard.push(line.text); lines.push(line); });
  events.on("talkPrompt", ({ text }) => prompts.push(text));
  const talk = new Talk({
    input: { pressed: () => { const p = pressed; pressed = false; if (p) taken++; return p; } },
    events, instant, player: () => me, weather: () => "clear", hour: () => 12, digest: async () => EMPTY_DIGEST, rng: () => 0, now: () => 0,
    people: { talkTarget: (_x, _y, _z, _r, cone, skip) => (cone && skip !== undefined ? view.other : 0), headAt: (_i, out) => { Object.assign(out, { x: 0, y: 1.6, z: 1 }); return true; }, faceTo: () => {}, actor: () => ({ avatar: () => body }) },
    caption: { show: (t) => { shown.push(t); open = true; }, reply: (t) => replies.push(t), portrait: (u) => pictures.push(u), reveal: count => revealed.push(count), hide: () => { open = false; } },
    face: (at) => { facing = at !== null; }, portrait: async () => { taken2++; return "data:face"; },
  });
  const step = (press = false): void => { pressed = press; talk.update(0.1); };
  return { revealed, lines, replies, view, events, me, shown, heard, prompts, body, step, open: () => open, taken: () => taken, pictures, shots: () => taken2, facing: () => facing };
}

describe("talking", () => {
  it("offers a talk, says a line on E with a voice, and another on the next E", () => {
    const t = setup();
    t.step();
    expect(t.prompts).toEqual(["Talk"]);
    t.step(true);
    expect(t.shown[0]).toBe(ACTIVITY_LINES.dancing[0]![0]);
    expect(t.replies.at(-1)).toBe(ACTIVITY_LINES.dancing[0]![1]);
    expect(t.heard).toEqual(t.shown);
    expect(t.body.acting).not.toBeNull();
    t.step(true);
    expect(t.shown[1]).toBe(ACTIVITY_LINES.dancing[0]![2]); // they answer what you said
    t.step(true);
    expect(t.shown[2]).toBe(ACTIVITY_LINES.dancing[1]![0]); // topic over, a new one
    expect(t.open()).toBe(true);
  });
  it("follows the voice clock through a comma and stops the old voice on reply", () => {
    const t = setup();
    t.step(true);
    const line = t.lines[0]!.dialogue!, first = line.words[0]!, second = line.words[1]!;
    line.elapsed = () => (first.end + second.at) / 2;
    t.step();
    t.step();
    expect(t.revealed).toEqual([first.to, first.to]);
    line.elapsed = () => (second.at + second.end) / 2;
    t.step();
    expect(t.revealed.at(-1)).toBeGreaterThan(second.from);
    t.step(true);
    expect(line.signal.aborted).toBe(true);
    expect(t.lines[1]!.dialogue!.signal.aborted).toBe(false);
  });

  it("reveals once on touch but still voices separate words", () => {
    const t = setup(true);
    t.step(true);
    t.step();
    expect(t.revealed).toEqual([t.shown[0]!.length]);
    const words = t.lines[0]!.dialogue!.words;
    expect(words[1]!.at).toBeGreaterThan(words[0]!.end);
  });

  it("ends when you walk away or open a menu", () => {
    for (const leave of [(t: ReturnType<typeof setup>) => { t.me.x = D.breakM + 1; }, (t: ReturnType<typeof setup>) => t.events.emit("screenChanged", { screen: "settings" })]) {
      const t = setup();
      t.step(true);
      leave(t);
      t.step();
      expect(t.open()).toBe(false);
      expect(t.body.acting).toBeNull();
    }
  });
  it("offers someone else once you turn from this one to them", () => {
    const t = setup();
    t.step(true);
    t.view.other = 3;
    t.step(); // still looking at the first one
    expect(t.replies.at(-1)).not.toBe("Talk to them instead");
    t.me.yaw = Math.PI;
    t.step();
    expect(t.replies.at(-1)).toBe("Talk to them instead");
    t.step(true);
    expect(t.shown[1]).toBe(ACTIVITY_LINES.dancing[1]![0]);
  });
  it("turns the player to them and takes one picture of them", async () => {
    const t = setup();
    t.step(true);
    await Promise.resolve();
    t.step();
    expect(t.facing()).toBe(true);
    t.step(true);
    expect([t.shots(), t.pictures.at(-1)]).toEqual([1, "data:face"]);
    t.me.x = D.breakM + 1;
    t.step();
    expect(t.facing()).toBe(false);
  });
  it("takes E over a free seat, but not from someone sitting", () => {
    const t = setup();
    t.events.emit("furniturePrompt", { text: "Sit" });
    t.me.seated = true;
    t.step(true);
    expect([t.shown.length, t.taken()]).toEqual([0, 0]);
    t.me.seated = false;
    t.step(true);
    expect([t.shown.length, t.taken()]).toEqual([1, 1]);
  });
  it("leaves E to a door or a ride", () => {
    const t = setup();
    t.events.emit("ridePrompt", { text: "Ride" });
    t.step(true);
    expect([t.shown.length, t.taken()]).toEqual([0, 0]);
  });
});

describe("dialogue lines", () => {
  const all = [...Object.values(ACTIVITY_LINES).flat(), ...Object.values(WEATHER_LINES).flat(), ...HOUR_LINES.flatMap((h) => h.lines), ...TOPIC_LINES];
  it("ends every exchange on them, never repeats an opener, and keeps your replies short enough for the button", () => {
    for (const e of all) expect([e.length % 2, e.length >= 3], e[0]).toEqual([1, true]);
    for (const e of [...HEADLINE_REPLIES, ...EVENT_REPLIES]) expect(e).toHaveLength(2);
    expect(new Set(all.map((e) => e[0])).size).toBe(all.length);
    for (const reply of [...all.flatMap((e) => e.filter((_, i) => i % 2 === 1)), ...MOVE_ON]) expect(reply.length, reply).toBeLessThanOrEqual(40);
  });
});
