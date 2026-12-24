// Pure rules of the word game: six guesses at a five letter word. The words are our own pick, see CREDITS.md.
export const WORD_LENGTH = 5, GUESSES = 6;

export const WORDS: readonly string[] = (
  "acorn album alley amber angle apple arena badge bagel baker banjo basil beach bench berry bikes birds blaze bloom board brick bread bring broom brunch "
  + "brush cabin cable camel candy canoe chalk chair charm chess chime chord class clean climb clock cloud coach cobra coral couch court crane cream creek "
  + "crown curve daisy dance diner dough draft drama dream drill drive drums eagle early earth easel elbow essay extra fable fairy feast fence fever fiddle "
  + "flame float flour flute focus forge frame fresh frost fruit games ghost glass globe glove grade grape grass green grill guide habit happy honey horse "
  + "hotel house human ideas igloo index jazzy jelly jolly judge juice kayak knock label laugh lawns learn lemon level light lodge lunch magic major mango "
  + "maple march medal melon metal minor model money month mouse music nerdy night noise north novel nurse oasis ocean olive onion opera orbit otter paint "
  + "panda paper party pasta patio peach pearl phone photo piano pizza plant plate poems porch pride prize proof punch quest quick quiet quilt quote radio "
  + "ramen ranch reach relay rhyme river roast robot rocks salad salsa sauce scale scoop score shade sharp sheep shelf shirt shoes siren skate sleep smile "
  + "snack solar songs sound south space spoon sport squad stage stairs stamp start steam stone storm story study sugar sunny swing table tacos teach "
  + "tempo thank theme tiger toast topic torch tower track trail train tulip tutor tweed uncle union unity urban video vinyl visit vocal waltz water whale "
  + "wheel world write yacht yearn young zebra zesty"
).split(" ").filter((w) => w.length === WORD_LENGTH);

export type Mark = "hit" | "near" | "miss";

/** Hits are marked first, and each remaining letter of the answer can back only one "near". So a second E in a guess is a miss when the answer has one. */
export function scoreGuess(guess: string, answer: string): Mark[] {
  const spare = new Map<string, number>();
  for (let i = 0; i < answer.length; i++) if (guess[i] !== answer[i]) spare.set(answer[i]!, (spare.get(answer[i]!) ?? 0) + 1);
  return Array.from(guess, (c, i): Mark => {
    if (c === answer[i]) return "hit";
    const left = spare.get(c) ?? 0;
    if (!left) return "miss";
    spare.set(c, left - 1);
    return "near";
  });
}

const RANK: Record<Mark, number> = { miss: 0, near: 1, hit: 2 };

/** The best mark each letter has earned so far, for the keyboard. */
export function letterMarks(guesses: readonly string[], answer: string): Map<string, Mark> {
  const best = new Map<string, Mark>();
  for (const g of guesses) scoreGuess(g, answer).forEach((m, i) => {
    const had = best.get(g[i]!);
    if (!had || RANK[m] > RANK[had]) best.set(g[i]!, m);
  });
  return best;
}
