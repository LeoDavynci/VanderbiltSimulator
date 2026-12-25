// Pure: what an NPC says when you talk to them. A professor mostly talks about their field. A student talks about what you are doing,
// the kind of student they are, the weather, the hour or campus life, and every few talks something from the day's digest.
import { CONFIG } from "../core/config";
import type { CampusEvent, Digest } from "../net/news";
import { mulberry32 } from "../props/ambientMath";
import type { WeatherKind } from "../world/weatherKinds";
import { ACTIVITY_LINES, DEPARTMENT_LINES, HOUR_LINES, LIFE_TOPICS, PERSONAS, SALTY_LINES, SCHOOL_TOPICS, WEATHER_LINES } from "./dialogue";
import { EVENT_REPLIES, HEADLINE_REPLIES } from "./dialogue/small";
import type { Activity, Reply, Turn } from "./dialogue/types";

const D = CONFIG.npc.dialog;

/** Who you are talking to: label goes on the caption. A student has a persona (index into PERSONAS), a professor a department. */
export type Speaker = { label: string } & ({ persona: number; swears: boolean } | { department: string });
export interface Talk { hour: number; weather: WeatherKind; activity: Activity | null; now: number; turn: number; digest: Digest }
/** A credited line comes from a campus feed. An empty replies list ends the topic. */
export interface Line { text: string; replies: readonly Reply[]; credit?: string }

const ZONE = "America/Chicago";
const day = (t: number): string => new Date(t).toLocaleDateString("en-US", { timeZone: ZONE });
const clock = (iso: string): string => new Date(iso).toLocaleTimeString("en-US", { timeZone: ZONE, hour: "numeric", minute: "2-digit" });
export const pick = <T>(list: readonly T[], rng: () => number): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))]!;

/** Student i is the same kind of person every time you meet them. */
export function studentSpeaker(i: number): Speaker {
  const r = mulberry32(i + 1), persona = Math.floor(r() * PERSONAS.length);
  return { label: PERSONAS[persona]!.label, persona, swears: r() < D.swearShare };
}

export const toLine = (t: string | Turn): Line => (typeof t === "string" ? { text: t, replies: [] } : { text: t[0], replies: [t[1], t[2]] });

function pickTwo(list: readonly Reply[], rng: () => number): readonly Reply[] {
  const one = pick(list, rng);
  return [one, pick(list.filter((r) => r !== one), rng)];
}

export const eventsToday = (events: readonly CampusEvent[], now: number): CampusEvent[] =>
  events.filter((e) => day(Date.parse(e.start)) === day(now) && Date.parse(e.end) > now);

function fromDigest({ digest, now }: Talk, rng: () => number): Line | null {
  const sources: (() => Line)[] = [];
  const today = eventsToday(digest.events, now);
  if (today.length) sources.push(() => {
    const e = pick(today, rng);
    return { text: `There's "${e.title}" today at ${clock(e.start)}${e.place ? `, ${e.place}` : ""}. You going?`, replies: pickTwo(EVENT_REPLIES, rng), credit: "Anchor Link" };
  });
  for (const [list, lead, credit] of [[digest.hustler, "Did you see the Hustler?", "The Vanderbilt Hustler"], [digest.vunews, "Vanderbilt News says:", "Vanderbilt News"]] as const) {
    if (list.length) sources.push(() => { const h = pick(list, rng); return { text: `${lead} "${h.title}"`, replies: pickTwo(HEADLINE_REPLIES, rng), credit }; });
  }
  return sources.length ? pick(sources, rng)() : null;
}

/** The conversations this person might start right now. */
const CAMPUS_TOPICS = [...SCHOOL_TOPICS, ...LIFE_TOPICS];

function poolFor(who: Speaker, talk: Talk, rng: () => number): readonly Turn[] {
  if ("department" in who) return DEPARTMENT_LINES[who.department] ?? CAMPUS_TOPICS;
  if (talk.activity) return ACTIVITY_LINES[talk.activity]; // what you are doing comes first
  if (who.swears && rng() < D.saltyShare) return SALTY_LINES;
  const roll = rng();
  if (roll < D.personaShare) return PERSONAS[who.persona]!.lines;
  if (roll < D.personaShare + D.momentShare) return [...WEATHER_LINES[talk.weather], ...(HOUR_LINES.find((h) => talk.hour >= h.from && talk.hour < h.to)?.lines ?? [])];
  return CAMPUS_TOPICS;
}

/** turn counts your talks: every `every`th one with a student is news (CONFIG.npc.dialog.newsEvery). said holds openers already heard, so they do not repeat until a pool runs out. */
export function lineFor(who: Speaker, talk: Talk, every: number, rng: () => number, said: Set<string> = new Set()): Line {
  if (!("department" in who) && talk.turn % every === every - 1) {
    const news = fromDigest(talk, rng);
    if (news) return news;
  }
  return freshTurn(poolFor(who, talk, rng), rng, said);
}

export function freshTurn(pool: readonly Turn[], rng: () => number, said: Set<string>): Line {
  let fresh = pool.filter((t) => !said.has(t[0]));
  if (!fresh.length) { for (const t of pool) said.delete(t[0]); fresh = [...pool]; }
  const turn = pick(fresh, rng);
  said.add(turn[0]);
  return toLine(turn);
}
