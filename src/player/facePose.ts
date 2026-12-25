// Pure face state: moods, irregular blinks and text-driven mouth shapes. No Babylon; avatarFace.ts draws the result.
import { CONFIG } from "../core/config";
import { mulberry32 } from "../props/ambientMath";
import { speechBeats, type Speech, type VoiceNote } from "../systems/voiceMath";

export { speechBeats };

const F = CONFIG.avatar.face;

/** Every channel is neutral at zero. brows: up positive, browInner: inner ends up (worried) or down (angry), eyeClose: 1 shut,
 * negative wide, smile: corners up or down, mouthWide: spread positive, rounded negative, tongueOut: 1 all the way, tongueSide: -1 left to 1 right. */
export const FACE_REST = { browL: 0, browR: 0, browInner: 0, eyeClose: 0, gazeX: 0, gazeY: 0, smile: 0, mouthOpen: 0, mouthWide: 0, tongueOut: 0, tongueSide: 0 };
export type FacePose = typeof FACE_REST;
export type Mood = keyof typeof F.moods;
const KEYS = Object.keys(FACE_REST) as (keyof FacePose)[];

/** The pose with a mood added at weight 0..1. */
export function addMood<T extends FacePose>(p: T, mood: Mood, weight = 1): T {
  const out = { ...p }, m: Partial<FacePose> = F.moods[mood];
  for (const k of KEYS) out[k] = p[k] + (m[k] ?? 0) * weight;
  return out;
}

/** How shut the eyes are at time t: one quick blink at a random moment in every blinkEvery seconds. */
export function blinkAt(t: number, seed: number): number {
  const n = Math.floor(t / F.blinkEvery);
  const at = mulberry32(seed * 7919 + n)() * (F.blinkEvery - F.blinkSec);
  const k = (t - n * F.blinkEvery - at) / F.blinkSec;
  return k <= 0 || k >= 1 ? 0 : Math.min(1, 3 * Math.min(k, 1 - k)); // close, hold, open
}

/** The mouth at time t: each beat opens and closes again. */
export function mouthAt(beats: readonly VoiceNote[], t: number): { open: number; wide: number } {
  const b = beats.find((x) => t >= x.at && t < x.at + x.sec);
  if (!b) return { open: 0, wide: 0 };
  const k = Math.sin((Math.PI * (t - b.at)) / b.sec);
  return { open: b.open * k, wide: b.wide * k };
}

/** What one face is doing on top of its body pose. Idle faces stay still; blinking starts once there is something to act. */
export class FaceState {
  private t = 0;
  private speech: { line: Speech; from: number } | null = null;
  private mood: { mood: Mood; weight: number; to: number } | null = null;

  constructor(private readonly seed = 0) {}

  /** Mouths the line, from `into` seconds in, and returns how long the whole line takes. */
  talk(line: string | Speech, into = 0): number {
    this.speech = { line: typeof line === "string" ? speechBeats(line) : line, from: this.t - into };
    return this.speech.line.sec;
  }

  express(mood: Mood, weight = 1, sec = Infinity): void { this.mood = { mood, weight, to: this.t + sec }; }

  clear(): void { this.speech = null; this.mood = null; }

  step(dt: number, base: FacePose): FacePose {
    this.t += dt;
    const elapsed = this.speech ? this.speech.line.elapsed?.() ?? this.t - this.speech.from : 0;
    if (this.speech && elapsed >= this.speech.line.sec) this.speech = null;
    if (this.mood && this.t >= this.mood.to) this.mood = null;
    let out: FacePose = { ...base };
    if (this.mood) out = addMood(out, this.mood.mood, this.mood.weight);
    if (this.speech) {
      const m = mouthAt(this.speech.line.beats, elapsed);
      out.mouthOpen = m.open; // speech owns the opening and rounding, the mood keeps brows and corners
      out.mouthWide = m.wide;
    }
    if (this.speech || this.mood || KEYS.some((k) => base[k] !== 0)) out.eyeClose = Math.max(out.eyeClose, blinkAt(this.t, this.seed));
    return out;
  }
}
