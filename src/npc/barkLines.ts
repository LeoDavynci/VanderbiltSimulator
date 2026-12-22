// Pure: what people say, by what just happened. Generic campus voices, never real people. No Babylon imports so Vitest can run it.
import type { StimulusKind } from "./attentionMath";

export type BarkKind = StimulusKind | "grudge" | "bump" | "dodge" | "flee" | "chant";

export const BARK_LINES: Record<BarkKind, readonly string[]> = {
  bop: ["Oh no.", "Did that just happen?", "Violence! On a Tuesday!", "I'm telling someone.", "Bro.", "Rude.", "That was unnecessary.", "I came here for a quiet walk."],
  crash: ["Nice driving.", "Was that on purpose?", "Whoa!", "My ears!", "Parking is hard.", "Somebody is having a day.", "Is that allowed?"],
  scrape: ["That sounded expensive.", "Ooh, paint.", "Somebody call a body shop.", "Yikes, the finish.", "Well, that's a story."],
  honk: ["Calm down!", "Beep beep yourself.", "We heard you.", "Okay, okay, okay.", "Rude horn.", "I have a class!"],
  bite: ["Is that a squirrel?", "It has teeth!", "Did the squirrel just...", "Squirrels are unionizing.", "I'm not afraid. You're afraid.", "Campus wildlife, everybody."],
  bump: ["Hey, watch it!", "Excuse you!", "Walk much?", "Personal space!", "Oof. Rude.", "Eyes up, buddy!", "I was walking there."],
  dodge: ["Whoaaa!", "Bike!", "Look out!", "Not today!", "Coming through, apparently.", "Yikes!", "Is that a scooter?!"],
  flee: ["Help!", "Nope nope nope!", "Run!", "I'm too young for this!", "Not the face!", "Why me?!", "Leave me alone!"],
  chant: ["No more 8 AMs!", "More dining dollars!", "Free the squirrels!", "Hey hey, ho ho, pop quizzes gotta go!", "What do we want? Naps! When? Now!", "Fix the Wi-Fi!", "Bring back the good fries!", "Longer lunch! Longer lunch!", "Fewer stairs, more elevators!", "Who needs a syllabus? Not us!"],
  grudge: ["You again?", "Oh, it's you.", "Keep your distance.", "I remember you.", "Don't even think about it.", "Nope. Nope nope nope."],
};

/** Every line once, in a fixed order: the atlas draws them in this order and a bark names its line by index. */
export const LINES: readonly { kind: BarkKind; text: string }[] = (Object.keys(BARK_LINES) as BarkKind[]).flatMap((kind) => BARK_LINES[kind].map((text) => ({ kind, text })));

const BY_KIND: Record<BarkKind, number[]> = { bop: [], crash: [], scrape: [], honk: [], bite: [], grudge: [], bump: [], dodge: [], flee: [], chant: [] };
LINES.forEach((l, i) => BY_KIND[l.kind].push(i));

/** Index into LINES for something that just happened. avoid is the line said last, kept out of the draw when there is any other choice. */
export function pickLine(kind: BarkKind, rnd: () => number, avoid = -1): number {
  const all = BY_KIND[kind], pool = all.length > 1 ? all.filter((i) => i !== avoid) : all;
  return pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))]!;
}
