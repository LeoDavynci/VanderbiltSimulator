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
];

export const MR_C_HINT_TITLE = "Spotted nearby";
export const MR_C_HINT_BODY = "Mr. C is flexing around campus nearby. Can you find him?";

/** Picks a greeting line index, avoiding the line shown last when there is another option. */
export function pickMrCLine(rnd: () => number, avoid = -1): number {
  const indices = MR_C_LINES.map((_, i) => i);
  const pool = indices.length > 1 ? indices.filter((i) => i !== avoid) : indices;
  return pool[Math.min(pool.length - 1, Math.floor(rnd() * pool.length))]!;
}
