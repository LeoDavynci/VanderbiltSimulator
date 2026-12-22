// Pure: comedic lines and hint text for the roaming Mr. C mascot NPC. Reuses spawn helpers from chancellorMath. No Babylon imports.
export const MR_C_LINES: readonly string[] = [
  "ANCHOR DOWN!",
  "*flexes menacingly*",
  "Ready for the Star Walk?",
  "Yes, the hat is aerodynamic.",
  "Do you even lift, Commodore?",
  "Tell the squirrels I'm watching.",
  "Gold looks good on everyone.",
  "Game day energy. On a Tuesday.",
  // Sports facts. Sources in docs/npc-facts.md.
  "Bowling won our first national title, in 2007!",
  "Three bowling titles: 2007, 2018 and 2023!",
  "Baseball won it all in 2014 and 2019!",
  "The 2019 team won 59 games. Fifty-nine!",
  "Women's tennis took the national title in 2015!",
  "Our first basketball game: 9 to 6, back in 1893.",
  "We've been playing football since 1890.",
  "A founding member of the SEC, since 1932!",
  "Memorial Gym has been rocking since 1952!",
  "Athletes were called Commodores as early as 1898.",
  "A student first suited up as me in 1954!",
  "2025: our first ever 10 win football season!",
];

export const MR_C_HINT_TITLE = "Spotted nearby";
export const MR_C_HINT_BODY = "Mr. C is flexing around campus nearby. Can you find him?";

/** Picks a greeting line index, avoiding the line shown last when there is another option. */
export function pickMrCLine(rnd: () => number, avoid = -1): number {
  const indices = MR_C_LINES.map((_, i) => i);
  const pool = indices.length > 1 ? indices.filter((i) => i !== avoid) : indices;
  return pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))]!;
}
