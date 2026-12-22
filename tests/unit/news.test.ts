import { describe, expect, it } from "vitest";
import { gather, parseEvents, parseHustler, parseVuNews } from "../../server/src/news";
import { eventsToday, lineFor, type Speaker, type Talk } from "../../src/npc/dialogMath";
import { ACTIVITY_LINES, HOUR_LINES, WEATHER_LINES } from "../../src/npc/dialogue";
import { EMPTY_DIGEST, fetchDigest, newsUrl } from "../../src/net/news";

const HUSTLER = "https://vanderbilthustler.com/a/";
const item = (title: string, link = HUSTLER, cats = ["Sports"], extra = "") =>
  `<item><title>${title}</title><link>${link}</link><pubDate>Mon, 21 Dec 2026 20:24:59 +0000</pubDate>${cats.map((c) => `<category><![CDATA[${c}]]></category>`).join("")}${extra}</item>`;
const NOW = Date.parse("2026-12-22T15:00:00Z");
const event = (title: string, start: string, kind = "Arts", place = "Sarratt", status = "confirmed") =>
  item(title, "https://anchorlink.vanderbilt.edu/event/1", [kind],
    `<start xmlns="events">${start}</start><end xmlns="events">${new Date(Date.parse(start) + 3600_000).toUTCString()}</end><location xmlns="events">${place}</location><status xmlns="events">${status}</status>`);
const SOON = "Tue, 22 Dec 2026 18:00:00 GMT";

describe("feeds", () => {
  it("reads headlines, decoding entities and CDATA", () => {
    const [a, b] = parseHustler(item("Women&#8217;s &amp; men&#x2019;s") + item("<![CDATA[Plain]]>"));
    expect(a).toMatchObject({ title: "Women’s & men’s", categories: ["Sports"] });
    expect(b!.title).toBe("Plain");
  });
  it("drops bad links and grim or hard stories, and keeps ten", () => {
    const at = (cats: string[], title = "x") => parseHustler(item(title, HUSTLER, cats)).length;
    for (const c of ["Sports", "Life", "Arts & Culture"]) expect(at([c])).toBe(1);
    expect(at(["Recent stories"])).toBe(0);
    for (const c of ["News", "Politics", "Opinion", "Campus Safety"]) expect(at(["Sports", c])).toBe(0);
    expect(at(["Sports"], "Guard arrested downtown")).toBe(0);
    expect(parseHustler(item("x", "javascript:alert(1)"))).toEqual([]);
    expect(parseHustler(item("x").repeat(15))).toHaveLength(10);
    const vu = "https://news.vanderbilt.edu/a/";
    expect(parseVuNews(item("Ten scientists cited", vu, ["Research"]) + item("A flu trial", vu, ["Health and Medicine"]) + item("Vanderbilt Poll: mood", vu, ["Research"])).map((h) => h.title)).toEqual(["Ten scientists cited"]);
  });
  it("keeps upcoming public events of a light kind", () => {
    const xml = event("Concert", SOON) + event("Over", "Mon, 21 Dec 2026 18:00:00 GMT") + event("Long running", "Tue, 01 Sep 2026 18:00:00 GMT") + event("Far", "Fri, 22 Jan 2027 18:00:00 GMT")
      + event("Training", SOON, "Sexual Misconduct Prevention, Intervention, and Support") + event("Off", SOON, "Arts", "Sarratt", "cancelled") + event("Call", SOON, "Social", "https://zoom.us/x");
    expect(parseEvents(xml, NOW).map((e) => [e.title, e.place])).toEqual([["Concert", "Sarratt"], ["Call", ""]]);
  });
  it("keeps the last good list when a source fails", async () => {
    const old = { ...EMPTY_DIGEST, updated: "2026-12-21T11:00:00.000Z", vunews: [{ title: "old", link: "", date: "", categories: [] }] };
    const get = (async (url: string) => (url.includes("hustler") ? new Response(item("new")) : new Response("no", { status: 500 }))) as unknown as typeof fetch;
    const d = await gather(old, get, NOW);
    expect([d.hustler[0]!.title, d.vunews[0]!.title]).toEqual(["new", "old"]);
    expect(d.updated).toBe(new Date(NOW).toISOString());
    const down = (async () => { throw new Error("down"); }) as unknown as typeof fetch;
    expect((await gather(old, down, NOW)).updated).toBe(old.updated);
    expect(await fetchDigest("wss://relay.example/ws", down)).toEqual(EMPTY_DIGEST);
    expect(newsUrl("wss://relay.example/ws")).toBe("https://relay.example/news");
  });
});

describe("dialog", () => {
  const who: Speaker = { label: "Student", persona: 0, swears: false };
  const talk: Talk = { hour: 12, weather: "rain", activity: null, now: NOW, turn: 0, digest: { ...EMPTY_DIGEST, events: parseEvents(event("Concert", SOON), NOW) } };
  it("speaks to what you are doing, else the weather or hour", () => {
    expect(ACTIVITY_LINES.dancing.map((e) => e[0])).toContain(lineFor(who, { ...talk, activity: "dancing" }, 3, () => 0).text);
    const rolls = [0.6, 0];
    expect(WEATHER_LINES.rain.map((e) => e[0])).toContain(lineFor(who, talk, 3, () => rolls.shift() ?? 0).text);
    for (let h = 0; h < 24; h++) expect(HOUR_LINES.some((l) => h >= l.from && h < l.to)).toBe(true);
  });
  it("gives news every third talk, with its credit, and only today's events", () => {
    const line = lineFor(who, { ...talk, turn: 2 }, 3, () => 0);
    expect(line).toMatchObject({ credit: "Anchor Link", text: "There's \"Concert\" today at 12:00 PM, Sarratt. You going?" });
    expect(new Set(line.replies.map(([reply]) => reply)).size).toBe(2);
    expect(eventsToday(talk.digest.events, NOW + 86_400_000)).toEqual([]);
    expect(lineFor(who, { ...talk, turn: 2, digest: EMPTY_DIGEST }, 3, () => 0).credit).toBeUndefined();
  });
});
