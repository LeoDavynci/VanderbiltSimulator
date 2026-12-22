// Gathers the student paper's headlines, the university's news and public Anchor Link events for NPCs to pass on. The page cannot
// read these feeds itself (no CORS). A cron trigger refreshes them once a day and Feeds (feeds.ts) keeps the last good copy.
// Only titles, links, times and places are kept: never article text, descriptions or organisers' addresses.
import { EMPTY_DIGEST, type CampusEvent, type Digest, type Headline } from "../../src/net/news";

const HUSTLER = "https://vanderbilthustler.com/feed/";
const VUNEWS = "https://news.vanderbilt.edu/feed/";
const EVENTS = "https://anchorlink.vanderbilt.edu/events.rss";
const MAX_HEADLINES = 10, MAX_EVENTS = 40, EVENT_DAYS = 14;

// Only light stories reach a comedy NPC: a hard tag or a grim word drops one, whatever else it is filed under.
const LIGHT = /^(Sports|Life|Arts\b.*)$/, HARD = /^(News|Politics|Opinion|Campus Safety)$/;
const GRIM = /\b(arrest|assault|death|dead|dies|died|kill|shooting|shot|lawsuit|suicide|abuse|injur|crash|weapon|misconduct|violence)/i;
/** The university's feed has no light sections to pick, so health and politics are dropped by tag and title. */
const SERIOUS = /(health|medic|politic|poll\b|election|policy|government|cancer|disease|patient)/i;
const EVENT_KINDS = /^(Arts|Social|Cultural|Academic|ThoughtfulLearning|CommunityService|Career Center)$/;

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: "\"", apos: "'", nbsp: " " };
const text = (raw: string): string => raw.replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1")
  .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, e: string) => {
    if (e[0] !== "#") return NAMED[e] ?? all;
    const code = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : Number(e.slice(1));
    return code <= 0x10ffff ? String.fromCodePoint(code) : all;
  }).trim();
const tags = (xml: string, name: string): string[] => [...xml.matchAll(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, "g"))].map((m) => text(m[1]!));
const tag = (xml: string, name: string): string => tags(xml, name)[0] ?? "";
const items = (xml: string): string[] => [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]!); // raw, so inner CDATA survives

const headlines = (xml: string, site: string): Headline[] => items(xml)
  .map((i) => ({ title: tag(i, "title"), link: tag(i, "link"), date: tag(i, "pubDate"), categories: tags(i, "category") }))
  .filter((h) => h.title && h.link.startsWith(site) && !GRIM.test(h.title));

/** Pure: the student paper's light stories, newest first as the feed gives them. */
export const parseHustler = (xml: string): Headline[] => headlines(xml, "https://vanderbilthustler.com/")
  .filter((h) => h.categories.some((c) => LIGHT.test(c)) && !h.categories.some((c) => HARD.test(c))).slice(0, MAX_HEADLINES);

/** Pure: the university's stories without health or politics. */
export const parseVuNews = (xml: string): Headline[] => headlines(xml, "https://news.vanderbilt.edu/")
  .filter((h) => !SERIOUS.test([h.title, ...h.categories].join(" "))).slice(0, MAX_HEADLINES);

/** Pure: public events of a light kind that have not ended, start within two weeks and did not start before yesterday, soonest first. */
export function parseEvents(xml: string, now: number): CampusEvent[] {
  return items(xml).flatMap((i) => {
    const title = tag(i, "title"), link = tag(i, "link"), place = tag(i, "location"), kinds = tags(i, "category");
    const start = Date.parse(tag(i, "start")), end = Date.parse(tag(i, "end"));
    if (!title || !link.startsWith("https://anchorlink.vanderbilt.edu/") || !(end > now) || !(start > now - 86_400_000) || !(start < now + EVENT_DAYS * 86_400_000)) return [];
    if (tag(i, "status") !== "confirmed" || !kinds.some((k) => EVENT_KINDS.test(k)) || GRIM.test([title, ...kinds].join(" "))) return [];
    return [{ title, link, start: new Date(start).toISOString(), end: new Date(end).toISOString(), place: /:\/\/|^online$/i.test(place) ? "" : place }];
  }).sort((a, b) => a.start.localeCompare(b.start)).slice(0, MAX_EVENTS);
}

/** Every source, each keeping its last good list when it fails or comes back unreadable. */
export async function gather(last: Digest = EMPTY_DIGEST, get: typeof fetch = fetch, now = Date.now()): Promise<Digest> {
  let fresh = false;
  const from = async <T>(url: string, parse: (xml: string) => T[], old: T[]): Promise<T[]> => {
    try {
      const r = await get(url, { headers: { "user-agent": "CampusGameNewsReader/1.0" } }); // a Worker sends none, which some sites refuse
      if (!r.ok) throw new Error(`${url} ${r.status}`);
      const xml = await r.text();
      if (!xml.includes("<item>")) throw new Error(`${url} has no items`);
      fresh = true;
      return parse(xml);
    } catch (error) {
      console.error(error);
      return old;
    }
  };
  const [hustler, vunews, events] = await Promise.all([
    from(HUSTLER, parseHustler, last.hustler), from(VUNEWS, parseVuNews, last.vunews), from(EVENTS, (x) => parseEvents(x, now), last.events),
  ]);
  return { updated: fresh ? new Date(now).toISOString() : last.updated, hustler, vunews, events };
}
