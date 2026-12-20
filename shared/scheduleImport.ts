// Pure: reads a class schedule printed or copied from Vanderbilt YES into class slots, and matches each place to a building name.
// Only the course code, days, times and place are kept. Names, ids and instructors in the text are never read into a result.

/** One saved class meeting. start and end are minutes after midnight; days use YES letters (M T W R F S U); building is an OSM name. */
export interface ClassSlot { course: string; days: string; start: number; end: number; building: string }
/** A meeting as read from the text, before the player confirms the building (null when none matched). place is what the text said. */
export interface ParsedClass { course: string; days: string; start: number; end: number; place: string; building: string | null }

export const WEEK = "MTWRFSU";
const TIME = "(\\d{1,2}):(\\d{2})\\s?([ap])m?";
const ANCHOR = new RegExp(`\\b([MTWRFSU]{1,7})\\s+${TIME}\\s*-\\s*${TIME}`, "g");
const TITLE = /\b([A-Z]{2,5}) (\d{3,4}[A-Z]?):/g;
// Where one meeting's place text ends: the next course title, the next row ("01 3.0 hrs") or the page footer.
const STOP = /\b[A-Z]{2,5} \d{3,4}[A-Z]?:|\b\d{2}\s+\d+(?:\.\d+)?\s*hrs\b|https?:/g;
const GENERIC = new Set(["hall", "center", "building", "complex", "the", "of", "and", "for", "at"]);

const minutes = (h: string, m: string, ap: string): number | null => {
  const hour = Number(h), min = Number(m);
  return hour < 1 || hour > 12 || min > 59 ? null : (hour % 12) * 60 + min + (ap === "p" ? 720 : 0);
};

const words = (s: string): string[] =>
  s.toLowerCase().replace(/[^a-z0-9]+/g, " ").split(" ").filter(Boolean).map((w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w));
const key = (s: string): string[] => words(s).filter((w) => !GENERIC.has(w));

/**
 * The building whose name words all appear in the text, preferring the one with the most words. "Engineering & Science Building 048" finds
 * "Science and Engineering Building". A slashed name ("Featheringill / Jacobs Hall") matches on either half. A tie returns null.
 */
export function matchBuilding(text: string, names: readonly string[]): string | null {
  const have = new Set(key(text));
  let best: string | null = null, size = 0, tie = false;
  for (const name of names) {
    for (const part of name.split("/")) {
      const k = key(part);
      if (!k.length || !k.every((w) => have.has(w))) continue;
      if (k.length > size) { best = name; size = k.length; tie = false; }
      else if (k.length === size && best !== name) tie = true;
    }
  }
  return tie ? null : best;
}

/** Every meeting found in the text (a PDF's text or a paste of the YES list view), in the order they appear. Online or untimed classes are skipped. */
export function parseSchedule(text: string, names: readonly string[]): ParsedClass[] {
  const flat = text.replace(/\s+/g, " ");
  const titles = [...flat.matchAll(TITLE)], stops = [...flat.matchAll(STOP)].map((m) => m.index);
  const out: ParsedClass[] = [];
  for (const m of flat.matchAll(ANCHOR)) {
    const start = minutes(m[2]!, m[3]!, m[4]!), end = minutes(m[5]!, m[6]!, m[7]!);
    if (start === null || end === null || end <= start) continue;
    const from = m.index + m[0].length, to = stops.find((i) => i >= from) ?? flat.length;
    const tail = flat.slice(from, to).trim(), comma = tail.indexOf(",");
    // The instructor ("Last, First") follows the place, and a last name can look like a building ("Wilson"), so cut it off.
    const place = (comma < 0 ? tail : tail.slice(0, comma).replace(/\s*\S+$/, "")).trim().slice(0, 80);
    const t = titles.filter((x) => x.index < m.index).pop();
    out.push({
      course: t ? `${t[1]} ${t[2]}` : "Class",
      days: [...WEEK].filter((d) => m[1]!.includes(d)).join(""),
      start, end, place, building: matchBuilding(place, names),
    });
  }
  return out;
}

/** Reads slots back from storage or a form: anything malformed is dropped, and no more than max are kept. */
export function scheduleSlots(raw: unknown, max: number): ClassSlot[] {
  if (!Array.isArray(raw)) return [];
  const out: ClassSlot[] = [];
  for (const r of raw as Record<string, unknown>[]) {
    if (out.length >= max) break;
    if (typeof r !== "object" || r === null) continue;
    const { course, days, start, end, building } = r;
    if (typeof course !== "string" || typeof days !== "string" || typeof building !== "string" || !building || building.length > 120) continue;
    if (!/^[MTWRFSU]{1,7}$/.test(days) || !Number.isInteger(start) || !Number.isInteger(end)) continue;
    const s = start as number, e = end as number;
    if (s < 0 || e > 1440 || e <= s) continue;
    out.push({ course: course.slice(0, 20), days, start: s, end: e, building });
  }
  return out;
}

/** "9:30 AM" style time for lists. */
export const clock12 = (min: number): string => `${Math.floor(min / 60) % 12 || 12}:${String(min % 60).padStart(2, "0")} ${min < 720 ? "AM" : "PM"}`;
