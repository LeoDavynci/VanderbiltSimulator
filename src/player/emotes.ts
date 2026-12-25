const FIRST_WHEEL = ["wave", "clap", "cheer", "dance", "point", "laugh", "crawl", "sixSeven"] as const;
/** In wheel order, clockwise from the top. */
export const WHEEL_EMOTES = [...FIRST_WHEEL, "scuba"] as const;
/** The network codes them by this order, so only ever add to the end: a new wheel emote goes last here and on the wheel. */
export const EMOTES = [...FIRST_WHEEL, "feedToss", "feedHand", "kick", "scuba"] as const;
export type Emote = typeof EMOTES[number];
export const EMOTE_LABELS: Readonly<Record<typeof WHEEL_EMOTES[number], string>> = {
  wave: "Wave", clap: "Clap", cheer: "Cheer", dance: "Dance", point: "Point", laugh: "Laugh", crawl: "All fours", sixSeven: "6-7",
  scuba: "Scuba",
};

export interface PlayingEmote {
  kind: Emote;
  elapsed: number;
  weight?: number; // 1 while playing, falling to 0 once let go of
  upperOnly?: boolean; // seated, or let go of: the legs belong to what the body is doing
}

/** Lets go of an emote over releaseSec instead of dropping it: the arms settle while the legs move at once. */
export class EmoteRelease {
  private last: PlayingEmote | undefined;
  private weight = 0;

  constructor(private readonly releaseSec: number) {}

  /** The emote to draw this frame, given the one playing (or none). */
  track(playing: PlayingEmote | undefined, dt: number): PlayingEmote | undefined {
    if (playing) { this.last = playing; this.weight = 1; return playing; }
    this.weight -= dt / this.releaseSec;
    return this.last && this.weight > 0 ? { ...this.last, weight: this.weight, upperOnly: true } : undefined;
  }
}
