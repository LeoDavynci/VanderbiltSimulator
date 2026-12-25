// Pure: what people say, by what just happened. Generic campus voices, never real people. No Babylon imports so Vitest can run it.
import type { StimulusKind } from "./attentionMath";

export type BarkKind = StimulusKind | "grudge" | "bump" | "dodge" | "flee" | "chant"
  | "sky" | "gossip" | "mistake" | "bye" | "holdDoor" | "thanks" | "dog" | "regular" | "hail" | "missed" | "tour" | "party";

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
  clown: ["Was that a clown?", "On a unicycle?", "Do we have a circus school?", "He looked late.", "I need more sleep.", "Is that my professor?"],
  sky: ["What are we looking at?", "Do you see it?", "I think I see it.", "Is it a bird?", "I'm late but I'm invested.", "Everyone's looking up, so.", "It's just sky, right?"],
  gossip: ["Did you SEE that?", "I have to text everyone.", "Okay, so what happened was...", "Do we clap?", "We are witnesses now.", "I have so many questions.", "Same time tomorrow?"],
  mistake: ["Oh. Not me.", "Not me. Cool. Cool cool.", "I was stretching.", "I also know people."],
  bye: ["Anyway...", "Okay, I should go.", "Right. Bye. Also...", "Okay but one more thing.", "I'm leaving. For real.", "Wait, did I tell you?"],
  holdDoor: ["I got it!", "No rush!", "Take your time!", "I've committed to this now.", "Still holding it!"],
  thanks: ["Thank you!", "Thanks, sorry, thanks!", "You really didn't have to.", "I had to run for that.", "Thanks! You too! Wait."],
  dog: ["Can I pet your dog?", "WHO is this?", "Hello, tiny professor.", "I'm late, but: dog.", "This is the best class.", "Oh my gosh, hi. Not you."],
  regular: ["Hey, it's you!", "We have got to stop meeting.", "Do you live out here?", "My favorite stranger!", "You again! The good kind."],
  hail: ["Heyyy!", "No way!", "There you are!", "Look who it is!", "Oh my gosh, hi!"],
  missed: ["Wait! WAIT!", "I'm right here!", "He saw me. He SAW me.", "Every single time."],
  tour: ["CAN EVERYONE HEAR ME?", "I SAID IT'S A QUIET CAMPUS!", "IT'S NOT ALWAYS LIKE THIS!", "PLEASE HOLD YOUR QUESTIONS!"],
  party: ["This song!", "Whose house is this?", "I know you from lab!", "I'm leaving in five minutes.", "Is there food? I heard food."],
  grudge: ["You again?", "Oh, it's you.", "Keep your distance.", "I remember you.", "Don't even think about it.", "Nope. Nope nope nope."],
};

/** Every line once, in a fixed order, so a bark can name its line by index. */
export const LINES: readonly { kind: BarkKind; text: string }[] = (Object.keys(BARK_LINES) as BarkKind[]).flatMap((kind) => BARK_LINES[kind].map((text) => ({ kind, text })));

const BY_KIND = Object.fromEntries(Object.keys(BARK_LINES).map((k) => [k, [] as number[]])) as Record<BarkKind, number[]>;
LINES.forEach((l, i) => BY_KIND[l.kind].push(i));

/** Index into LINES for something that just happened. avoid is the line said last, kept out of the draw when there is any other choice. */
export function pickLine(kind: BarkKind, rnd: () => number, avoid = -1): number {
  const all = BY_KIND[kind], pool = all.length > 1 ? all.filter((i) => i !== avoid) : all;
  return pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))]!;
}
