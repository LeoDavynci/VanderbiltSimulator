// Pure: what an NPC says when you talk to them. Mostly something about the moment (what you are doing, the weather, the hour),
// and every few talks something from the day's digest.
import type { CampusEvent, Digest } from "../net/news";
import type { WeatherKind } from "../world/weatherKinds";
import { ACTIVITY_LINES, EVENT_REPLIES, HEADLINE_REPLIES, HOUR_LINES, TOPIC_LINES, WEATHER_LINES, type Activity, type Exchange } from "./dialogLines";

export interface Talk { hour: number; weather: WeatherKind; activity: Activity | null; now: number; turn: number; digest: Digest }
/** credit goes on the caption under a line that came from somewhere. more: your reply, their answer, and so on. */
export interface Line { text: string; more: Exchange; credit?: string; link?: string }

const ZONE = "America/Chicago";
const day = (t: number): string => new Date(t).toLocaleDateString("en-US", { timeZone: ZONE });
const clock = (iso: string): string => new Date(iso).toLocaleTimeString("en-US", { timeZone: ZONE, hour: "numeric", minute: "2-digit" });
const pick = <T>(list: readonly T[], rng: () => number): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))]!;

export const eventsToday = (events: readonly CampusEvent[], now: number): CampusEvent[] =>
  events.filter((e) => day(Date.parse(e.start)) === day(now) && Date.parse(e.end) > now);

function fromDigest({ digest, now }: Talk, rng: () => number): Line | null {
  const sources: (() => Line)[] = [];
  const today = eventsToday(digest.events, now);
  if (today.length) sources.push(() => {
    const e = pick(today, rng);
    return { text: `There's "${e.title}" today at ${clock(e.start)}${e.place ? `, ${e.place}` : ""}. You going?`, more: pick(EVENT_REPLIES, rng), credit: "Anchor Link", link: e.link };
  });
  for (const [list, lead, credit] of [[digest.hustler, "Did you see the Hustler?", "The Vanderbilt Hustler"], [digest.vunews, "Vanderbilt News says:", "Vanderbilt News"]] as const) {
    if (list.length) sources.push(() => { const h = pick(list, rng); return { text: `${lead} "${h.title}"`, more: pick(HEADLINE_REPLIES, rng), credit, link: h.link }; });
  }
  return sources.length ? pick(sources, rng)() : null;
}

/** turn counts your talks: every `every`th one is news (CONFIG.npc.dialog.newsEvery). said holds openers already heard, so they do not repeat until a pool runs out. */
export function lineFor(talk: Talk, every: number, rng: () => number, said: Set<string> = new Set()): Line {
  if (talk.turn % every === every - 1) {
    const news = fromDigest(talk, rng);
    if (news) return news;
  }
  const hour = HOUR_LINES.find((h) => talk.hour >= h.from && talk.hour < h.to);
  // What you are doing comes first. Otherwise the moment or anything at all.
  const pool = talk.activity ? ACTIVITY_LINES[talk.activity] : [...WEATHER_LINES[talk.weather], ...(hour?.lines ?? []), ...TOPIC_LINES];
  let fresh = pool.filter((e) => !said.has(e[0]!));
  if (!fresh.length) { for (const e of pool) said.delete(e[0]!); fresh = [...pool]; }
  const [text, ...more] = pick(fresh, rng);
  said.add(text!);
  return { text: text!, more };
}
