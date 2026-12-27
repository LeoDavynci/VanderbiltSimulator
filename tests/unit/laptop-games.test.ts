import { describe, expect, it } from "vitest";
import { PROMPTS } from "../../src/modes/rareAnswerBank";
import { answersOf, depthOf, DIVES, findAnswer, oneOff, pickPrompts, TIERS, tidy } from "../../src/modes/rareAnswers";
import { cleared, dig, nearby, neighbors, plantLawn, SIDE, SQUIRRELS } from "../../src/modes/squirrelSweeper";
import { letterMarks, scoreGuess, WORDS } from "../../src/modes/wordGuess";
import { mulberry32 } from "../../src/props/ambientMath";

const marks = (guess: string, answer: string): string => scoreGuess(guess, answer).map((m) => m[0]).join("");

describe("word game", () => {
  it("marks repeated letters only as often as the answer has them", () => {
    expect(marks("apple", "apple")).toBe("hhhhh");
    expect(marks("eerie", "eagle")).toBe("hmmmh"); // both Es are placed, the middle one has nothing left
    expect(marks("geese", "eagle")).toBe("nnmmh"); // one E placed, one misplaced, one spare
    expect(marks("allay", "label")).toBe("nnnmm"); // two Ls in the answer, one A
    expect(marks("sassy", "glass")).toBe("nnmhm");
    expect(marks("llama", "level")).toBe("hnmmm");
  });
  it("keeps the best mark of a letter for the keyboard", () => {
    const keys = letterMarks(["geese", "eagle"], "eagle");
    expect(keys.get("e")).toBe("hit");
    expect(keys.get("g")).toBe("hit");
    expect(keys.get("s")).toBe("miss");
  });
  it("has plenty of different five letter words", () => {
    expect(WORDS.length).toBeGreaterThan(200);
    expect(new Set(WORDS).size).toBe(WORDS.length);
    expect(WORDS.filter((w) => !/^[a-z]{5}$/.test(w))).toEqual([]);
  });
});

describe("rare answers", () => {
  const ask = (text: string) => PROMPTS.find((p) => p.ask.includes(text))!;
  it("finds every answer of the bank under its own name, with no spelling in two places", () => {
    for (const p of PROMPTS) {
      const all = answersOf(p), spellings = all.flatMap((a) => a.spellings);
      expect(spellings.filter((s, i) => !s || spellings.indexOf(s) !== i), p.ask).toEqual([]);
      for (const a of all) for (const s of a.spellings) expect(findAnswer(p, s), `${p.ask}: ${s}`).toEqual({ name: a.name, tier: a.tier });
      expect(all.some((a) => a.tier === TIERS.length - 1), p.ask).toBe(true);
    }
  });
  it("has every member of the closed categories", () => {
    for (const [text, n] of [["US state", 50], ["SEC", 16], ["element", 118], ["president", 40], ["Greek", 24], ["Africa", 54], ["radio", 26]] as const) {
      expect(answersOf(ask(text)), text).toHaveLength(n);
    }
  });
  it("forgives case, accents, punctuation, one typo, a first name and the noun", () => {
    expect(tidy("The  Côte d'Ivoire!")).toBe("cote divoire");
    expect(findAnswer(ask("Africa"), "Côte d’Ivoire")?.name).toBe("Ivory Coast");
    expect(findAnswer(ask("state"), "tenessee")?.name).toBe("Tennessee");
    expect(findAnswer(ask("president"), "James K. Polk")).toEqual({ name: "Polk", tier: 5 });
    expect(findAnswer(ask("cheese"), "goat cheese")?.name).toBe("Goat");
    expect(findAnswer(ask("programming"), "C++")?.name).toBe("C++");
    expect(findAnswer(ask("programming"), "c")?.name).toBe("C");
    expect(findAnswer(ask("programming"), "f#")?.name).toBe("F#");
    expect(findAnswer(ask("Africa"), "Iraq")).toBeNull();
    expect(findAnswer(ask("Africa"), "  ")).toBeNull();
  });
  it("tells a typo from another word", () => {
    expect(oneOff("camembert", "camenbert")).toBe(true);
    expect(oneOff("camembert", "camembrt")).toBe(true);
    expect(oneOff("camembert", "camenbrt")).toBe(false);
    expect(oneOff("aa", "a")).toBe(true);
  });
  it("asks seven different things and measures the dive", () => {
    const dive = pickPrompts(mulberry32(1));
    expect(new Set(dive).size).toBe(DIVES);
    expect(depthOf([{ name: "x", tier: 5 }, null, { name: "y", tier: 1 }])).toBe(1150);
    expect(depthOf(Array.from({ length: DIVES }, () => ({ name: "x", tier: 5 })))).toBe(7000);
  });
});

describe("squirrel sweeper", () => {
  it("counts neighbors at corners and edges", () => {
    expect(neighbors(0)).toHaveLength(3);
    expect(neighbors(4)).toHaveLength(5);
    expect(neighbors(40)).toHaveLength(8);
  });
  it("never wakes one on the first dig, and is won by opening every safe tile", () => {
    for (let first = 0; first < SIDE * SIDE; first++) {
      const lawn = plantLawn(first, mulberry32(first));
      expect(lawn.squirrels.size).toBe(SQUIRRELS);
      expect(dig(lawn, first)).toBe(false);
      expect(nearby(lawn, first)).toBe(0);
      expect(lawn.open.size).toBeGreaterThan(3);
      for (let i = 0; i < SIDE * SIDE; i++) if (!lawn.squirrels.has(i)) expect(dig(lawn, i)).toBe(false);
      expect(cleared(lawn)).toBe(true);
    }
  });
  it("wakes a squirrel that is dug up, unless it is flagged", () => {
    const lawn = plantLawn(0, mulberry32(1)), at = [...lawn.squirrels][0]!;
    lawn.flags.add(at);
    expect(dig(lawn, at)).toBe(false);
    lawn.flags.clear();
    expect(dig(lawn, at)).toBe(true);
    expect(cleared(lawn)).toBe(false);
  });
});
