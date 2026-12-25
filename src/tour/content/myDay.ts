// THE LAST STEP. The invented day (day.ts) is built from the answers below, and nothing else in the tour needs editing to finish it.
// Each entry is one interview question. Write the answer as a line the host would say out loud, one to three short sentences. Leave it
// empty and the day shows a placeholder in its place. The host is made up, so change any detail: no names, nothing private.
// How to run the interview: docs/plans/tour-mode.md.
export interface Answer { ask: string; line: string }

export const MY_DAY = {
  want: { ask: "What did you want most in your first October?", line: "" },
  worry: { ask: "What were you quietly worried about?", line: "" },
  morning: { ask: "What did a normal weekday morning look like? What did you always forget or run late for?", line: "" },
  walk: { ask: "What did you do or think about on the long walk to class?", line: "" },
  class: { ask: "Where did you sit in class, and what was going on around you that a brochure would not show?", line: "" },
  lunch: { ask: "Who did you eat lunch with, where, and was it ever awkward?", line: "" },
  wrong: { ask: "What went wrong on an ordinary day?", line: "" },
  boring: { ask: "What was the boring part you ended up liking?", line: "" },
  alone: { ask: "Two free hours by yourself: where did you go?", line: "" },
  people: { ask: "Two free hours with other people: what did you really do?", line: "" },
  new: { ask: "Two free hours trying something new: what was it, and how did it go?", line: "" },
  night: { ask: "Where did you end up around 10 at night?", line: "" },
  belong: { ask: "When did you first feel like you belonged? Or what made you worry you did not?", line: "" },
} as const satisfies Record<string, Answer>;

export type DayKey = keyof typeof MY_DAY;
export const PLACEHOLDER = "[Placeholder]";

/** The answer, or a placeholder that says what goes here. */
export const fromMyDay = (key: DayKey): string => (MY_DAY[key] as Answer).line.trim() || `${PLACEHOLDER} ${MY_DAY[key].ask}`;
export const missingAnswers = (): DayKey[] => (Object.keys(MY_DAY) as DayKey[]).filter((key) => !(MY_DAY[key] as Answer).line.trim());
