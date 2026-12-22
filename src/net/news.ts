// What the relay gathers once a day for NPCs to talk about (server/src/news.ts), and how the page asks for it.
export interface Headline { title: string; link: string; date: string; categories: string[] }
/** start and end are ISO times. place is empty for online or unlisted. */
export interface CampusEvent { title: string; link: string; start: string; end: string; place: string }
export interface Digest { updated: string; hustler: Headline[]; vunews: Headline[]; events: CampusEvent[] }

export const EMPTY_DIGEST: Digest = { updated: "", hustler: [], vunews: [], events: [] };
export const newsUrl = (wsUrl: string): string => wsUrl.replace(/^ws/, "http").replace(/\/ws$/, "/news");

/** The day's digest, or an empty one when the relay cannot be reached: NPCs still have their own lines. */
export async function fetchDigest(wsUrl: string, get: typeof fetch = fetch, timeoutMs = 5000): Promise<Digest> {
  try {
    const r = await get(newsUrl(wsUrl), { signal: AbortSignal.timeout(timeoutMs) });
    const d = r.ok ? (await r.json()) as Partial<Digest> : null;
    const list = <T>(v: T[] | undefined): T[] => (Array.isArray(v) ? v : []);
    return d ? { updated: String(d.updated ?? ""), hustler: list(d.hustler), vunews: list(d.vunews), events: list(d.events) } : EMPTY_DIGEST;
  } catch { return EMPTY_DIGEST; }
}
