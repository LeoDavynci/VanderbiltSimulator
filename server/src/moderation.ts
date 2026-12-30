// Auto moderation for chat and names, the way Roblox, Discord AutoMod and Twitch do it: a filter that sees through
// evasions (l33t, repeated letters, spacing, look-alike characters), masks matches with #, and mutes repeat offenders.
import { englishDataset, englishRecommendedTransformers, RegExpMatcher } from "obscenity";

const matcher = new RegExpMatcher({ ...englishDataset.build(), ...englishRecommendedTransformers });

export const STRIKE_WINDOW_MS = 60_000, STRIKE_LIMIT = 3, MUTE_MS = 5 * 60_000; // 3 filtered lines in a minute earns a 5 minute mute

/** The text with every match replaced by #, and whether anything was masked. */
export function censor(text: string): { text: string; flagged: boolean } {
  const out = text.split(""); let flagged = false;
  const mask = (from: number, to: number) => { flagged = true; for (let i = from; i < to; i++) out[i] = "#"; };
  for (const h of matcher.getAllMatches(text, true)) mask(h.startIndex, h.endIndex + 1);
  // "f.u.c.k" or "s l u r": a run of single characters is joined and checked again
  for (const m of text.matchAll(/(?:\b\w[\s.\-_*]+){2,}\w\b/g)) if (matcher.hasMatch(m[0].replace(/[\s.\-_*]/g, ""))) mask(m.index!, m.index! + m[0].length);
  return { text: out.join(""), flagged };
}

/** Check nicknames as words as well as compact handles with separators or number suffixes. */
export function blockedName(name: string): boolean {
  const compact = name.normalize("NFKC").replace(/[ _.-]/g, "");
  const base = compact.replace(/^\d+|\d+$/g, "");
  // The English dataset treats this common surname as a match.
  if (/^dickinson$/i.test(base)) return false;
  return [name, compact, base].some(s => s && matcher.hasMatch(s));
}

export interface Record { strikes: number[]; mutedUntil: number }

/** Note a filtered line at `now`. Returns true once the player is muted. */
export function strike(r: Record, now: number): boolean {
  r.strikes = r.strikes.filter((t) => now - t < STRIKE_WINDOW_MS).concat(now);
  if (r.strikes.length >= STRIKE_LIMIT) { r.mutedUntil = now + MUTE_MS; r.strikes = []; }
  return now < r.mutedUntil;
}
