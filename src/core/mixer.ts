// Per-category volume sliders. Each multiplies the master volume, 1 = unchanged.
export const MIX_KEYS = ["ambience", "steps", "web", "impacts", "horns", "helicopters", "voices", "crowd"] as const;
export type MixKey = (typeof MIX_KEYS)[number];
export type Mix = Partial<Record<MixKey, number>>;

export const MIX_LABELS: Record<MixKey, string> = {
  ambience: "Nature and Broadway music", steps: "Footsteps and leaves", web: "Web and air rush",
  impacts: "Punches and crashes", horns: "Rides, engines and horns", helicopters: "Helicopters", voices: "Voice peeps",
  crowd: "Crowds, bell, dogs and music",
};

/** A category's level, clamped to 0..1. Missing or bad values mean full. */
export const mixLevel = (mix: Mix | undefined, key: MixKey): number => {
  const v = mix?.[key];
  return typeof v === "number" && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 1;
};
