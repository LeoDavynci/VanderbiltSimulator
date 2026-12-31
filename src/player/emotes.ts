/** In wheel order, clockwise from the top. */
export const WHEEL_EMOTES = ["wave", "tongue", "cheer", "dance", "point", "laugh", "crawl", "sixSeven", "scuba", "aura"] as const;
/** The wheel's and those the game plays itself. The network codes them by this order, so only ever add to the end. */
export const EMOTES = ["wave", "clap", "cheer", "dance", "point", "laugh", "crawl", "sixSeven", "feedToss", "feedHand", "kick", "scuba", "tongue", "aura", "breakdance", "floss", "fratFlick", "shuffle"] as const;
export type Emote = typeof EMOTES[number];
export const BROADWAY_EMOTES = ["breakdance", "floss", "fratFlick", "dance", "shuffle", "cheer", "wave", "sixSeven", "laugh", "aura"] as const;
export const isDance = (kind?: Emote): boolean => kind === "dance" || kind === "breakdance" || kind === "floss" || kind === "fratFlick" || kind === "shuffle";
export const EMOTE_LABELS: Readonly<Record<typeof WHEEL_EMOTES[number] | typeof BROADWAY_EMOTES[number], string>> = {
  breakdance: "Break", floss: "Floss", fratFlick: "Frat flick", shuffle: "Shuffle",
  wave: "Wave", tongue: "Pat", cheer: "Cheer", dance: "Dance", point: "Point", laugh: "Laugh", crawl: "All fours", sixSeven: "6-7", scuba: "Scuba", aura: "Aura farm",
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
