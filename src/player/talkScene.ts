// A spoken line acted out with the whole body: eyes on the listener, a gesture for each phrase with a nod, and a face that fits.
// A line in *asterisks* is something done, not said.
import { CONFIG } from "../core/config";
import type { ActorCue, Point3 } from "./actorCue";
import { speechBeats } from "./facePose";

export type TalkStyle = keyof typeof CONFIG.avatar.talk.styles;
const T = CONFIG.avatar.talk;

/** Whether a line has words to mouth and sound out. */
export const isSpoken = (text: string): boolean => !/^\*.*\*$/.test(text.trim());

/** The cues for one line. seed picks which gesture it opens on, so two lines in a row do not move alike. */
export function talkScene(style: TalkStyle, text: string, listener: () => Point3 | null, seed = 0): ActorCue[] {
  const S = T.styles[style], speech = isSpoken(text) ? speechBeats(text, style === "chancellor" ? 1 : 2) : undefined;
  const sec = (speech?.sec ?? T.actionSec) + T.tailSec;
  const look: ActorCue = { at: 0, duration: sec, op: "lookAt", target: listener };
  if (!speech) return [look, { at: 0, duration: sec, op: "pose", joints: S.action }, { at: 0, duration: sec, op: "express", mood: "annoyed", weight: 0.6 }];
  const count = Math.max(1, Math.round(sec / T.gestureSec)), each = sec / count;
  const gestures = Array.from({ length: count }, (_, i): ActorCue => ({ at: i * each, duration: each, op: "pose", joints: S.gestures[(seed + i) % S.gestures.length]! }));
  const mood = text.trim().endsWith("?") ? "skeptical" : text.trim().endsWith("!") ? "surprised" : "happy";
  return [look, { at: 0, duration: sec, op: "talk", text, speech }, { at: 0, duration: sec, op: "express", mood, weight: mood === "happy" ? 1 : 0.5 }, ...gestures];
}
