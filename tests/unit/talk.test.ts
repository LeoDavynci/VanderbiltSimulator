import { NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { EventBus, type GameEvents } from "../../src/core/events";
import { DEPARTMENT_HOMES } from "../../shared/professorDepartments";
import { RATED_PROFILES } from "../../shared/professorProfiles";
import { ACTIVITY_LINES, DEPARTMENT_LINES, HOUR_LINES, LIFE_TOPICS, PERSONAS, SALTY_LINES, SCHOOL_TOPICS, WEATHER_LINES } from "../../src/npc/dialogue";
import type { Turn } from "../../src/npc/dialogue/types";
import { toLine, type Speaker } from "../../src/npc/dialogMath";
import { Avatar } from "../../src/player/avatar";
import { Talk, type TalkPeople, type TalkPlayer } from "../../src/systems/talk";
import { PROFESSOR_FROM, talkPeople } from "../../src/systems/talkPeople";
import { BROADWAY_SMALL, BROADWAY_TOPICS } from "../../src/npc/dialogue/broadway";
import { EMPTY_DIGEST } from "../../src/net/news";

const D = CONFIG.npc.dialog;

function setup(instant = false, speaker: Speaker = { label: "Student", persona: 0, swears: false }, scripted: Pick<TalkPeople, "script" | "heard"> = {}) {
  const body = new Avatar(new Scene(new NullEngine()));
  const events = new EventBus(), shown: string[] = [], heard: string[] = [], prompts: string[] = [];
  const me: TalkPlayer = { x: 0, y: 0, z: 0, yaw: 0, dancing: true, flying: false, riding: false, swimming: false, disguised: false, squirrel: false, seated: false };
  const pictures: string[] = [], revealed: number[] = [], lines: GameEvents["speech"][] = [];
  const replies: string[][] = [], names: string[] = [], credits: (string | undefined)[] = [], view = { other: -1, x: 0 };
  let pressed = "", open = false, taken = 0, taken2 = 0, facing = false;
  events.on("speech", line => { heard.push(line.text); lines.push(line); });
  events.on("talkPrompt", ({ text }) => prompts.push(text));
  const talk = new Talk({
    input: { pressed: (code) => { if (code !== pressed) return false; pressed = ""; taken++; return true; } },
    events, instant, player: () => me, weather: () => "clear", hour: () => 12, digest: async () => EMPTY_DIGEST, rng: () => 0, now: () => 0,
    people: { talkTarget: (_x, _y, _z, _r, cone, skip) => (cone && skip !== undefined ? view.other : 0), headAt: (_i, out) => { Object.assign(out, { x: view.x, y: 1.6, z: 1 }); return true; }, faceTo: () => {}, actor: () => ({ avatar: () => body }), who: () => speaker, ...scripted },
    caption: { show: (t, name, credit) => { shown.push(t); names.push(name); credits.push(credit); open = true; }, choices: (options) => replies.push(options.map(({ text }) => text)), portrait: (u) => pictures.push(u), reveal: count => revealed.push(count), hide: () => { open = false; } },
    face: (at) => { facing = at !== null; }, portrait: async () => { taken2++; return "data:face"; },
  });
  const step = (press: string | boolean = false): void => { pressed = press === true ? "KeyE" : press || ""; talk.update(0.1); };
  return { revealed, lines, replies, names, credits, view, events, me, shown, heard, prompts, body, step, open: () => open, taken: () => taken, pictures, shots: () => taken2, facing: () => facing };
}

describe("talking", () => {
  it("uses Broadway topics, choices and exits, even when a crowd slot is reused after travel", () => {
    const t = setup();
    t.step(true);
    t.me.x = t.view.x = 2300;
    t.step();
    expect(t.open()).toBe(false);
    t.step(true);
    expect(t.names.at(-1)).toBe("Broadway local");
    expect(t.shown.at(-1)).toBe(BROADWAY_TOPICS[0]![0]);
    t.step("Digit1");
    expect(t.replies.at(-1)).toEqual([BROADWAY_SMALL.moveOn[0], BROADWAY_SMALL.bye[0]]);
    t.step("Digit1");
    expect(t.shown.at(-1)).toBe(BROADWAY_TOPICS[1]![0]);
    t.step("Digit2");
    t.step("Digit2");
    expect(t.shown.at(-1)).toBe(BROADWAY_SMALL.farewell[0]);
  });

  it("offers a talk on E and follows either numbered branch to its own outcome", () => {
    const first = ACTIVITY_LINES.dancing[0]!;
    const t = setup();
    t.step("Digit1");
    expect(t.prompts).toEqual(["Talk"]);
    expect(t.taken()).toBe(0);
    t.step(true);
    expect(t.shown[0]).toBe(first[0]);
    expect(t.replies.at(-1)).toEqual([first[1][0], first[2][0]]);
    expect(t.heard).toEqual(t.shown);
    expect(t.body.acting).not.toBeNull();
    t.step("Digit1");
    const next = toLine(first[1][1]);
    expect(t.shown[1]).toBe(next.text);
    expect(t.replies.at(-1)).toEqual(next.replies.map(([you]) => you));
    t.step("Digit2");
    expect(t.shown[2]).toBe(toLine(next.replies[1]![1]).text);

    const other = setup();
    other.step(true);
    other.step("Digit2");
    expect(other.shown[1]).toBe(first[2][1]);
    other.step("Digit1");
    expect(other.shown[2]).toBe(ACTIVITY_LINES.dancing[1]![0]);
    other.step("Digit1");
    other.step("Digit2");
    expect(other.replies.at(-1)).toEqual([]);
    expect(other.open()).toBe(true);
  });
  it("follows a script, says which lines were heard, and ends with its last line", () => {
    const script: Turn = ["Take this.", ["Fine.", "Thanks."], ["Why?", ["Because.", ["Fine.", "Thanks."], ["No.", "Oh."]]]], told: string[] = [];
    const t = setup(false, undefined, { script: () => toLine(script), heard: (_i, text) => told.push(text) });
    t.step(true);
    expect(t.shown).toEqual(["Take this."]);
    expect(t.replies.at(-1)).toEqual(["Fine.", "Why?"]);
    t.step("Digit2");
    t.step("Digit1");
    expect(told).toEqual(["Take this.", "Because.", "Thanks."]);
    expect(t.replies.at(-1)).toEqual([]);
  });
  it("uses the imported subject's dialogue while showing the profile name and subject", () => {
    const actors = { talkTarget: () => -1, headAt: () => false, faceTo: () => {}, actor: () => ({ avatar: () => null }) };
    const people = talkPeople(actors, actors, () => false);
    const [spanishId, spanishName] = RATED_PROFILES.Spanish![0]!;
    const [engineeringId, engineeringName] = RATED_PROFILES["Electrical Engineering & Computer Science"]![0]!;
    const [unspecifiedId, unspecifiedName] = RATED_PROFILES["Not Specified"]![0]!;
    for (const [id, label, topic] of [
      [spanishId, `Prof. ${spanishName}, Spanish`, "Spanish"],
      [engineeringId, `Prof. ${engineeringName}, Electrical Engineering & Computer Science`, "Electrical and Computer Engineering"],
      [unspecifiedId, `${unspecifiedName}, Vanderbilt University`, "Faculty"],
    ] as const) {
      const t = setup(false, people.who(PROFESSOR_FROM + id));
      t.step(true);
      expect(t.shown).toEqual([DEPARTMENT_LINES[topic]![0]![0]]);
      expect(t.names).toEqual([label]);
      expect(t.credits).toEqual(["Fictional dialogue"]);
    }
  });
  it("leaves number keys to the elevator while its floor menu is open", () => {
    const t = setup();
    t.step(true);
    t.events.emit("elevatorMenu", { floors: ["1", "2"] });
    t.step("Digit2");
    expect(t.open()).toBe(false);
    expect(t.taken()).toBe(1);
    t.events.emit("elevatorMenu", { floors: [] });
    t.step(true);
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
    expect(t.replies.at(-1)).not.toContain("Talk to them instead");
    t.me.yaw = Math.PI;
    t.step();
    expect(t.replies.at(-1)).toContain("Talk to them instead");
    t.step(true);
    expect(t.shown[1]).toBe(ACTIVITY_LINES.dancing[0]![0]);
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
  const students = [...Object.values(ACTIVITY_LINES).flat(), ...Object.values(WEATHER_LINES).flat(),
    ...HOUR_LINES.flatMap((h) => h.lines), ...PERSONAS.flatMap((p) => p.lines), ...SCHOOL_TOPICS, ...LIFE_TOPICS];
  const professors = Object.values(DEPARTMENT_LINES).flat();
  const all = [...students, ...SALTY_LINES, ...professors];
  const swear = /\b(?:fuck\w*|shit\w*|bullshit|damn\w*|asshole|bitch\w*|goddamn)\b/i;

  it("covers every professor department and keeps openers distinct", () => {
    expect(Object.keys(DEPARTMENT_LINES).sort()).toEqual(DEPARTMENT_HOMES.map(({ department }) => department).sort());
    for (const field of Object.values(DEPARTMENT_LINES)) expect(field.length).toBeGreaterThanOrEqual(6);
    expect(new Set(all.map(([opener]) => opener)).size).toBe(all.length);
  });

  it("gives every branch two different, short replies and ends on the NPC", () => {
    function check(turn: Turn | string, salty: boolean): void {
      const text = typeof turn === "string" ? turn : turn[0];
      expect(text.trim()).not.toBe("");
      expect(text.length).toBeLessThanOrEqual(190);
      if (!salty) expect(text).not.toMatch(swear);
      if (typeof turn === "string") return;
      expect(turn).toHaveLength(3);
      const [, one, two] = turn;
      expect(one[0]).not.toBe(two[0]);
      for (const [reply, next] of [one, two]) {
        expect(reply.trim()).not.toBe("");
        expect(reply.length).toBeLessThanOrEqual(60);
        if (!salty) expect(reply).not.toMatch(swear);
        check(next, salty);
      }
    }
    for (const turn of [...students, ...professors]) check(turn, false);
    for (const turn of SALTY_LINES) check(turn, true);
  });
});
