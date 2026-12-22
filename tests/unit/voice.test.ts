import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { mouthAt } from "../../src/player/facePose";
import { revealedLetters, speechBeats } from "../../src/systems/voiceMath";

const V = CONFIG.audio.voice;
const last = (text: string, seed = 0) => speechBeats(text, seed).beats.at(-1)!;

describe("campus voices", () => {
  it("uses vowel resonances and gives even consonants and numbers a voice", () => {
    const a = last("a"), i = last("i");
    expect(a.f1).toBeGreaterThan(i.f1);
    expect(a.f2).toBeLessThan(i.f2);
    expect(speechBeats("... ").beats).toEqual([]);
    expect(speechBeats("Hmm, 8!").beats).toHaveLength(2);
  });

  it("inflects each sentence, including quoted questions", () => {
    const [q, shout, plain] = speechBeats('"Go?" Go! Go.').beats;
    expect(q!.endHz).toBeGreaterThan(q!.hz);
    expect(shout!.hz).toBeGreaterThan(q!.hz);
    expect(shout!.endHz).toBeLessThan(shout!.hz);
    expect(plain!.endHz).toBeLessThan(plain!.hz);
    expect(last("What?!").endHz).toBeGreaterThan(last("What?!").hz);
  });

  it("keeps the speaker across lines and varies student pitch, pace and timbre", () => {
    const player = last("Go"), calm = last("Go", 1), mascot = last("Go", 2);
    expect(calm.hz).toBeLessThan(player.hz);
    expect(mascot.hz).toBeLessThan(calm.hz);
    expect(speechBeats("Go", 2).body).toBeGreaterThan(speechBeats("Go", 1).body);
    const line = "I don't know how. I never have.";
    expect(speechBeats(line, 1).sec).toBeGreaterThan(speechBeats(line).sec);
    const students = [100, 101, 102].map(seed => last("Go", seed));
    for (const key of ["hz", "sec", "f1"] as const)
      expect(new Set(students.map(s => s[key])).size).toBe(students.length);
    expect(last("Hello", 100).hz).toBe(students[0]!.hz);
    expect(speechBeats(line, 103)).toEqual(speechBeats(line, 103));
  });

  it("varies the rhythm, contour, level and color even on repeated syllables", () => {
    const { beats } = speechBeats("Go go go go go go!", 103);
    for (const key of ["sec", "fromHz", "endHz", "level", "f1", "f2"] as const)
      expect(new Set(beats.map(b => b[key])).size).toBeGreaterThan(3);
  });

  it("types every word during its sound and keeps the mouth and caption still in every gap", () => {
    const text = "Hmm,  yes. Is that 8 PM?";
    const line = speechBeats(text, 108);
    expect(line.words.map(w => text.slice(w.from, w.to))).toEqual(text.match(/\S+/g));
    const gaps: number[] = [];
    for (const [i, w] of line.words.entries()) {
      const notes = line.beats.filter(b => b.at >= w.at && b.at < w.end);
      expect(notes[0]!.at).toBeCloseTo(w.at);
      expect(notes.at(-1)!.at + notes.at(-1)!.sec).toBeCloseTo(w.end);
      expect(revealedLetters(line, (w.at + w.end) / 2)).toBeGreaterThan(w.from);
      expect(revealedLetters(line, w.end)).toBe(w.to);
      const next = line.words[i + 1];
      if (!next) continue;
      gaps.push(next.at - w.end);
      expect(next.at).toBeGreaterThan(w.end);
      expect(revealedLetters(line, next.at)).toBe(w.to);
      expect(mouthAt(line.beats, (w.end + next.at) / 2).open).toBe(0);
    }
    expect(gaps[1]!).toBeGreaterThan(gaps[0]!);
    expect(gaps[0]!).toBeGreaterThan(gaps[2]!);
    expect(revealedLetters(line, line.sec)).toBe(text.length);
  });

  it("stays brisk and compresses long headlines without dropping the last words", () => {
    const text = "Everyone on this lawn is pretending to study. Are you?";
    const line = speechBeats(text, 108);
    expect(line.sec).toBeGreaterThan(1);
    expect(line.sec).toBeLessThan(2);
    const long = speechBeats(text.repeat(10), 103);
    expect(long.sec).toBeLessThanOrEqual(V.maxSec);
    expect(revealedLetters(long, long.sec)).toBe(text.length * 10);
    expect(long.words.at(-1)!.end).toBeCloseTo(long.sec);
    expect(long.beats.at(-1)!.at + long.beats.at(-1)!.sec).toBeCloseTo(long.sec);
  });
});
