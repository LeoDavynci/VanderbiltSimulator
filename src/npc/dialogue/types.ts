// The shape of every written conversation. Generic and comedic: no real person is named as someone you could meet.
/** What you can say, and what they say to that. A plain string ends the topic. */
export type Reply = readonly [you: string, they: string | Turn];
/** What they say, then your two choices (keys 1 and 2). */
export type Turn = readonly [says: string, one: Reply, two: Reply];

export type Activity = "dancing" | "riding" | "flying" | "swimming" | "disguised" | "squirrel";
/** Hours are [from, to) on the game's 24 hour clock. */
export interface HourLines { readonly from: number; readonly to: number; readonly lines: readonly Turn[] }
