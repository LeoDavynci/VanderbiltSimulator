// Pure rules of the rare answer game: name something that fits, and the fewer people would think of it, the deeper you dive.
// After the daily web game Krillion (seven prompts, 25 seconds each, six values, ten meters a point), with our own prompts, answers and tier names.
import { PROMPTS } from "./rareAnswerBank";

export const DIVES = 7, SECONDS = 25, METERS_PER_POINT = 10;

export const TIERS = [
  { points: 10, name: "Kiddie pool" },
  { points: 15, name: "Everyone's clever pick" },
  { points: 30, name: "Open water" },
  { points: 60, name: "Twilight zone" },
  { points: 85, name: "The trench" },
  { points: 100, name: "Krill of a lifetime" },
] as const;

/** answers: one line per tier, in the order of TIERS. Commas part the answers, slashes part spellings of the same one. */
export interface Prompt { ask: string; answers: readonly [string, string, string, string, string, string]; /** A last word one may add or leave out. */ noun?: string; /** Full names count: the answer is how they end. */ surname?: boolean }
export interface Found { name: string; tier: number }

/** Lower case, without accents, punctuation or a leading "the". */
export function tidy(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'’.]/g, "").replace(/\+\+/g, "pp").replace(/#/g, "sharp").replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, " ").trim().replace(/^the /, "");
}

/** At most one letter added, dropped or changed. */
export function oneOff(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0;
  while (i < a.length && a[i] === b[i]) i++;
  while (j < Math.min(a.length, b.length) - i && a[a.length - 1 - j] === b[b.length - 1 - j]) j++;
  return Math.max(a.length, b.length) - i - j <= 1;
}

/** Every answer with its accepted spellings. */
export const answersOf = (p: Prompt): (Found & { spellings: string[] })[] => p.answers.flatMap((line, tier) => line.split(",").map((entry) => {
  const names = entry.split("/").map((s) => s.trim());
  return { name: names[0]!, tier, spellings: names.map(tidy) };
}));

const TYPO_FROM = 6; // letters: shorter words are too close to each other to guess at

export function findAnswer(p: Prompt, text: string): Found | null {
  const typed = tidy(text), tries = [typed];
  if (p.noun && typed.endsWith(` ${p.noun}`)) tries.push(typed.slice(0, -p.noun.length - 1));
  const all = answersOf(p);
  const hit = all.find((a) => a.spellings.some((s) => tries.includes(s)))
    ?? (p.surname ? all.find((a) => a.spellings.some((s) => typed.endsWith(` ${s}`))) : undefined);
  if (hit) return { name: hit.name, tier: hit.tier };
  if (typed.length < TYPO_FROM) return null;
  const close = all.filter((a) => a.spellings.some((s) => s.length >= TYPO_FROM && tries.some((t) => oneOff(s, t))));
  return close.length === 1 ? { name: close[0]!.name, tier: close[0]!.tier } : null;
}

/** Different prompts for one dive. */
export function pickPrompts(rng: () => number, bank: readonly Prompt[] = PROMPTS): Prompt[] {
  const left = [...bank];
  return Array.from({ length: DIVES }, () => left.splice(Math.floor(rng() * left.length), 1)[0]!);
}

export const depthOf = (found: readonly (Found | null)[]): number => found.reduce((m, f) => m + (f ? TIERS[f.tier]!.points * METERS_PER_POINT : 0), 0);
