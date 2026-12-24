import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { defaultSave, loadSave } from "../../src/core/save";
import type { Turn } from "../../src/npc/dialogue/types";
import { MOVE_IN } from "../../src/quests/moveIn";
import { advance, DONE, finds, newThief, propSpot, readFacts, stepOf, stepThief, thiefCaught } from "../../src/quests/questMath";

const P = CONFIG.quest.thief;
const haul = MOVE_IN.steps.find((s) => s.kind === "carry")!, chase = MOVE_IN.steps.find((s) => s.kind === "chase")!;
if (haul.kind !== "carry" || chase.kind !== "chase") throw new Error("Move-In lost a step");
const stops = [haul.to, ...chase.stops], { den } = chase; // it steals wherever the player is
/** Every line a conversation can reach. */
const said = (t: Turn): string[] => [t[0], ...[t[1], t[2]].flatMap(([, they]) => (typeof they === "string" ? [they] : said(they)))];

describe("quest facts", () => {
  it("goes through the steps in order and stays done", () => {
    const seen: string[] = [];
    let f = readFacts(MOVE_IN, undefined);
    for (let i = 0; i < 5; i++) { seen.push(f.step); f = advance(MOVE_IN, f); }
    expect(seen).toEqual(["meet", "haul", "thief", DONE, DONE]);
    expect(stepOf(MOVE_IN, f)).toBeNull();
  });

  it("starts over on a save it cannot read and drops a broken fridge spot", () => {
    for (const raw of [undefined, null, 7, "haul", {}, { step: "gone" }, { step: 3 }]) expect(readFacts(MOVE_IN, raw)).toEqual({ step: "meet" });
    expect(readFacts(MOVE_IN, { step: "haul", prop: { x: 1, z: null } })).toEqual({ step: "haul" });
    expect(readFacts(MOVE_IN, { step: "haul", prop: null })).toEqual({ step: "haul" });
  });

  it("calls the player over once, near the giver, before they start", () => {
    const g = MOVE_IN.giver, at = (d: number) => ({ x: g.x + d, z: g.z }), R = CONFIG.quest.foundM;
    expect(finds(MOVE_IN, { step: "meet" }, at(R), R)).toBe(true);
    expect(finds(MOVE_IN, { step: "meet" }, at(R + 1), R)).toBe(false);
    expect(finds(MOVE_IN, { step: "haul" }, at(0), R)).toBe(false);
    expect(finds(MOVE_IN, readFacts(MOVE_IN, { step: "meet", found: true }), at(0), R)).toBe(false);
  });
  it("survives a reload, and a save from before quests still loads", () => {
    const facts = { step: "haul", prop: { x: 400, y: 5, z: -600, yaw: 1 } };
    const load = (s: unknown) => loadSave({ getItem: () => JSON.stringify(s) });
    expect(readFacts(MOVE_IN, load({ ...defaultSave(), quests: { [MOVE_IN.id]: facts } }).quests?.[MOVE_IN.id])).toEqual(facts);
    const old = load({ ...defaultSave(), bonks: 4 });
    expect(old.bonks).toBe(4);
    expect(readFacts(MOVE_IN, old.quests?.[MOVE_IN.id])).toEqual({ step: "meet" });
  });

  it("stands the fridge by the giver, then where it was left, then where it was delivered", () => {
    const left = { x: 400, y: 5, z: -600, yaw: 1 };
    expect(propSpot(MOVE_IN, { step: "meet" })).toEqual(MOVE_IN.prop);
    expect(propSpot(MOVE_IN, { step: "haul" })).toEqual(MOVE_IN.prop);
    expect(propSpot(MOVE_IN, { step: "haul", prop: left })).toEqual(left);
    expect(propSpot(MOVE_IN, advance(MOVE_IN, { step: "haul", prop: left }))).toEqual(haul.to);
    expect(propSpot(MOVE_IN, { step: "thief" })).toEqual(haul.to);
    expect(propSpot(MOVE_IN, { step: DONE })).toEqual(haul.to);
  });
});

describe("Move-In script", () => {
  it("has lines for every step, and the ones that move the quest on can be reached", () => {
    for (const step of [...MOVE_IN.steps.map((s) => s.id), DONE]) expect(MOVE_IN.lines[step]).toBeDefined();
    const meet = MOVE_IN.steps[0]!;
    expect(said(MOVE_IN.lines.meet!)).toContain(meet.kind === "talk" && meet.until);
    expect(said(MOVE_IN.lines.haul!)).toContain(haul.again);
  });
});

describe("the thief", () => {
  const run = (me: (t: ReturnType<typeof newThief>) => { x: number; z: number }, sec: number) => {
    let t = newThief(den);
    for (let s = 0; s < sec; s += 0.05) t = stepThief(t, stops, me(t), 0.05, P);
    return t;
  };

  it("is seen stealing before it can be caught, then waits for the player", () => {
    const t = { ...newThief(den), ...stops[0]!, running: false, rest: P.stealSec };
    expect(thiefCaught(t, t, P)).toBe(false);
    expect(thiefCaught({ ...t, leg: 1, running: true }, t, P)).toBe(false);
    expect(stepThief(t, stops, t, P.stealSec / 2, P).running).toBe(false);
    expect(run(() => ({ x: 0, z: 0 }), 60)).toMatchObject({ leg: 0, running: false });
  });

  it("runs from stop to stop and is cornered at the last one", () => {
    const end = stops[stops.length - 1]!, t = run((q) => ({ x: q.x + 3, z: q.z }), 60);
    expect(t).toMatchObject({ x: end.x, z: end.z, leg: stops.length - 1, running: false });
    expect(thiefCaught(t, { x: end.x + P.grabM - 0.1, z: end.z }, P)).toBe(true);
    expect(thiefCaught(t, { x: end.x + P.grabM + 0.1, z: end.z }, P)).toBe(false);
  });

  it("cannot be run down from behind, but chasing it always ends in a catch", () => {
    expect(P.speed).toBeGreaterThan(CONFIG.student.sprint);
    let t = newThief(den), me = { x: haul.to.x, z: haul.to.z }, sec = 0;
    for (; sec < 60 && !thiefCaught(t, me, P); sec += 0.05) {
      t = stepThief(t, stops, me, 0.05, P);
      const d = Math.hypot(t.x - me.x, t.z - me.z), k = Math.min(1, (CONFIG.student.sprint * 0.05) / (d || 1));
      me = { x: me.x + (t.x - me.x) * k, z: me.z + (t.z - me.z) * k };
    }
    expect(sec).toBeGreaterThan(P.stealSec + 4);
    expect(sec).toBeLessThan(30);
  });
});
