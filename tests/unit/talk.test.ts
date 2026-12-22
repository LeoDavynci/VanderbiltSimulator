import { NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { EventBus } from "../../src/core/events";
import { ACTIVITY_LINES } from "../../src/npc/dialogLines";
import { Avatar } from "../../src/player/avatar";
import { Talk, type TalkPlayer } from "../../src/systems/talk";
import { EMPTY_DIGEST } from "../../src/net/news";

const D = CONFIG.npc.dialog;

function setup() {
  const body = new Avatar(new Scene(new NullEngine()));
  const events = new EventBus(), shown: string[] = [], heard: string[] = [], prompts: string[] = [];
  const me: TalkPlayer = { x: 0, y: 0, z: 0, dancing: true, flying: false, riding: false, swimming: false, disguised: false, squirrel: false, seated: false };
  const pictures: string[] = [];
  let pressed = false, open = false, taken = 0, taken2 = 0, facing = false;
  events.on("speech", ({ text }) => heard.push(text));
  events.on("talkPrompt", ({ text }) => prompts.push(text));
  const talk = new Talk({
    input: { pressed: () => { const p = pressed; pressed = false; if (p) taken++; return p; } },
    events, player: () => me, weather: () => "clear", hour: () => 12, digest: async () => EMPTY_DIGEST, rng: () => 0, now: () => 0,
    people: { talkTarget: () => 0, headAt: (_i, out) => { Object.assign(out, { x: 0, y: 1.6, z: 1 }); return true; }, faceTo: () => {}, actor: () => ({ avatar: () => body }) },
    caption: { show: (t) => { shown.push(t); open = true; }, portrait: (u) => pictures.push(u), reveal: () => {}, hide: () => { open = false; } },
    face: (at) => { facing = at !== null; }, portrait: async () => { taken2++; return "data:face"; },
  });
  const step = (press = false): void => { pressed = press; talk.update(0.1); };
  return { events, me, shown, heard, prompts, body, step, open: () => open, taken: () => taken, pictures, shots: () => taken2, facing: () => facing };
}

describe("talking", () => {
  it("offers a talk, says a line on E with a voice, and another on the next E", () => {
    const t = setup();
    t.step();
    expect(t.prompts).toEqual(["Talk"]);
    t.step(true);
    expect(ACTIVITY_LINES.dancing).toContain(t.shown[0]);
    expect(t.heard).toEqual(t.shown);
    expect(t.body.acting).not.toBeNull();
    t.step(true);
    expect(t.shown).toHaveLength(2);
    expect(t.open()).toBe(true);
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
