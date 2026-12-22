import { CONFIG } from "../core/config";
import { mulberry32 } from "../props/ambientMath";
import { hash01 } from "../props/roomPeopleMath";

const V = CONFIG.audio.voice, shapes = CONFIG.avatar.face.shapes;
const vowels: Readonly<Record<string, readonly [number, number]>> = V.vowels;

export interface VoiceNote {
  at: number; sec: number;
  fromHz: number; hz: number; endHz: number; level: number;
  f1: number; f2: number; open: number; wide: number;
}

interface Word { at: number; end: number; from: number; to: number }
export interface Speech { beats: VoiceNote[]; words: Word[]; sec: number; body: number; elapsed?(): number }
/** Live dialogue follows the audio clock when available, even at a capped frame rate. */
export interface DialogueSpeech extends Speech { elapsed(): number; signal: AbortSignal }

function speaker(seed: number) {
  if (seed === 0) return V.player;
  if (seed === 1) return V.chancellor;
  if (seed === 2) return V.mascot;
  const r = mulberry32(seed), s = V.student;
  const pick = ([lo, hi]: readonly [number, number]) => lo + r() * (hi - lo);
  return { hz: pick(s.hz), stepSec: pick(s.stepSec), tract: pick(s.tract), bounce: s.bounce, body: s.body };
}

/** One clock for the voice, mouth and caption. Squeeze long headlines as a whole so no words go silent. */
export function speechBeats(text: string, seed = 0): Speech {
  const s = speaker(seed), r = mulberry32(seed + hash01(text) * 2 ** 32);
  const vary = (amount: number) => 1 + (2 * r() - 1) * amount;
  const tokens = [...text.matchAll(/\S+/gu)].filter(m => /[\p{L}\p{N}]/u.test(m[0]));
  const beats: VoiceNote[] = [], words: Word[] = [];
  let at = 0, phraseStart = true;
  for (const [w, token] of tokens.entries()) {
    const from = token.index, next = tokens[w + 1];
    const part = text.slice(from, next?.index).trimEnd();
    const to = next ? from + part.length : text.length;
    const letters = token[0].toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
    const sounds = letters.match(/[aeiou]+|y(?![aeiou])|\d/g) ?? [letters];
    const count = Math.min(sounds.length, V.maxSyllables), stress = Math.floor(r() * count);
    const ending = part.match(/[.!?…,:;]+(?=['"”’)\]]*$)/)?.[0] ?? "";
    const sentence = !next || /[.!?…]/.test(ending), question = ending.includes("?"), shout = !question && ending.includes("!");
    const length = Math.min(V.maxLength, V.baseLength + V.perLetter * letters.length / count);
    const wordHz = s.hz * vary(s.bounce) * (phraseStart ? 1 + V.phraseLift : 1);
    const start = at;
    for (let i = 0; i < count; i++) {
      const last = sentence && i === count - 1, strong = last || (i === stress && (phraseStart || letters.length >= V.stressLetters));
      const sound = sounds[Math.round(i * (sounds.length - 1) / Math.max(1, count - 1))]!;
      const vowel = sound[0]!;
      const [low, high] = vowels[vowel] ?? (vowel === "y" ? V.vowels.i : V.vowels.u);
      const [open, wide] = /[ou]/.test(vowel) ? shapes.round : /[eiy]/.test(vowel) ? shapes.wide : shapes.mid;
      const sec = s.stepSec * length * vary(V.rhythm) * (last ? V.lastStretch : strong ? V.stressLength : 1);
      const level = (strong ? 1 : V.unstressed) * vary(V.levelVariation);
      const hz = last ? s.hz * (shout ? V.jump : 1) : wordHz * (strong ? 1 + s.bounce : vary(s.bounce));
      const endHz = last ? s.hz * (question ? V.rise : shout ? V.punch : V.fall) : hz * vary(V.bend);
      const f1 = low * s.tract * vary(V.colorVariation), f2 = high * s.tract * vary(V.colorVariation);
      beats.push({ at, sec, fromHz: hz * vary(V.bend), hz, endHz, level, f1, f2, open, wide });
      at += sec;
    }
    words.push({ at: start, end: at, from, to });
    if (next) at += (sentence ? V.sentenceSec : ending ? V.commaSec : V.gapSec) * vary(V.gapVariation);
    phraseStart = sentence;
  }
  if (at > V.maxSec) {
    const scale = V.maxSec / at;
    for (const b of beats) { b.at *= scale; b.sec *= scale; }
    for (const w of words) { w.at *= scale; w.end *= scale; }
    at = V.maxSec;
  }
  return { beats, words, sec: at, body: s.body };
}

/** Spaces appear with the next word, leaving the caption still through each breath. */
export function revealedLetters(line: Speech, t: number): number {
  let shown = 0;
  for (const word of line.words) {
    if (t <= word.at) break;
    if (t < word.end) return word.from + Math.ceil((word.to - word.from) * (t - word.at) / (word.end - word.at));
    shown = word.to;
  }
  return shown;
}
