// Pure: the twenty students you keep running into. Each has a fixed look (their place in the crowd pool never changes), haunts by the hour, and friends made by chance.
import { CONFIG } from "../core/config";

const R = CONFIG.crowd.regulars;
/** met: how often the player has crossed paths with each regular. bonds: how often two regulars were next to each other, by "low-high". */
export interface SocialSave { met: number[]; bonds: Record<string, number> }

export const REGULAR_NAMES: readonly string[] = ["Priya", "Marcus", "Hollis", "June", "Theo", "Nadia", "Beckett", "Imani", "Oscar", "Mei", "Dalton", "Rosa", "Felix", "Anika", "Wes", "Camille", "Tobias", "Lena", "Omar", "Greta"];

const ROUNDS: readonly (readonly [string, string, string, string])[] = [ // morning, midday, afternoon, evening
  ["Buttrick Hall", "Rand Hall", "Sarratt Student Center", "Jean & Alexander Heard Library"],
  ["Stevenson Center Complex", "Rand Hall", "Featheringill / Jacobs Hall", "Kissam Center"],
  ["Wilson Hall", "Commons Center", "Peabody Library", "Commons Center"],
  ["Alumni Hall", "Sarratt Student Center", "Kirkland Hall", "Rothschild College"],
  ["Furman Hall", "Rand Hall", "Jean & Alexander Heard Library", "Rand Hall"],
];

/** The building regular i hangs around at this hour. Every fifth regular shares a round, so they keep meeting. */
export function hauntAt(i: number, hour: number): string {
  const r = ROUNDS[i % ROUNDS.length]!;
  return r[hour < 11 ? 0 : hour < 14 ? 1 : hour < 17.5 ? 2 : 3];
}

export const bondKey = (a: number, b: number): string => `${Math.min(a, b)}-${Math.max(a, b)}`;
/** Friends from the start (each even regular and the next), or strangers who have shared enough benches since. */
export const areFriends = (a: number, b: number, bonds: Readonly<Record<string, number>>): boolean =>
  (Math.floor(a / 2) === Math.floor(b / 2) && Math.min(a, b) < R.firstPairs * 2) || (bonds[bondKey(a, b)] ?? 0) >= R.bondAt;

/** A saved record checked field by field; anything odd starts over. */
export function readSocial(raw: unknown): SocialSave {
  const q = (raw ?? {}) as Partial<SocialSave>, count = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.floor(v) : 0);
  const bonds: Record<string, number> = {};
  if (q.bonds && typeof q.bonds === "object") for (const [k, v] of Object.entries(q.bonds)) if (/^\d+-\d+$/.test(k) && count(v)) bonds[k] = count(v);
  return { met: Array.from({ length: R.count }, (_, i) => count(Array.isArray(q.met) ? q.met[i] : 0)), bonds };
}
