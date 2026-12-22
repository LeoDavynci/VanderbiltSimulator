// Pure: the class list the My NPC planner edits, and the calendar maths for dragging classes about. No DOM, so Vitest can run it.
import { WEEK, type ClassSlot, type ParsedClass } from "../../shared/scheduleImport";

/** A class being edited. building is null until one is picked; only complete classes are saved. */
export interface DraftClass { id: number; course: string; days: string; start: number; end: number; building: string | null; place: string }
export interface Stop { building: string; start: number; end: number; ids: number[] }

export const TABS: readonly (readonly [string, string])[] = [["U", "SUN"], ["M", "MON"], ["T", "TUE"], ["W", "WED"], ["R", "THU"], ["F", "FRI"], ["S", "SAT"]];
export const SNAP_MIN = 5;
export const MIN_LEN = 15;
export const DEFAULT_LEN = 50;

export const fromSlots = (slots: readonly ClassSlot[], id0: number): DraftClass[] => slots.map((s, i) => ({ ...s, id: id0 + i, place: "" }));
export const fromParsed = (rows: readonly ParsedClass[], id0: number): DraftClass[] => rows.map((r, i) => ({ id: id0 + i, course: r.course, days: r.days, start: r.start, end: r.end, building: r.building, place: r.place }));
export const toSlots = (drafts: readonly DraftClass[]): ClassSlot[] =>
  drafts.flatMap((d) => (d.building ? [{ course: d.course.trim().slice(0, 20) || "Class", days: d.days, start: d.start, end: d.end, building: d.building }] : []));

export const onDay = (drafts: readonly DraftClass[], letter: string): DraftClass[] => drafts.filter((d) => d.days.includes(letter)).sort((a, b) => a.start - b.start || a.id - b.id);

/** Adds or removes a day, keeping week order. A class always keeps at least one day. */
export function toggleDay(days: string, letter: string): string {
  const next = days.includes(letter) ? days.replace(letter, "") : days + letter;
  return next ? [...WEEK].filter((d) => next.includes(d)).join("") : days;
}

export const snap = (min: number, step = SNAP_MIN): number => Math.round(min / step) * step;

/** Slide a class by delta minutes, keeping its length and staying inside lo..hi. */
export function moveBlock(c: Pick<DraftClass, "start" | "end">, delta: number, lo = 0, hi = 1440): { start: number; end: number } {
  const len = c.end - c.start, start = Math.min(hi - len, Math.max(lo, snap(c.start + delta)));
  return { start, end: start + len };
}

/** Drag one edge to `to`, keeping at least MIN_LEN between the edges and staying inside lo..hi. */
export function resizeBlock(c: Pick<DraftClass, "start" | "end">, edge: "start" | "end", to: number, lo = 0, hi = 1440): { start: number; end: number } {
  const t = snap(to);
  return edge === "start" ? { start: Math.min(c.end - MIN_LEN, Math.max(lo, t)), end: c.end } : { start: c.start, end: Math.max(c.start + MIN_LEN, Math.min(hi, t)) };
}

/** The range a drag across empty calendar makes. A click, or a drag too short to mean anything, gives a DEFAULT_LEN class. */
export function newBlock(a: number, b: number, lo = 0, hi = 1440): { start: number; end: number } {
  let start = snap(Math.min(a, b)), end = snap(Math.max(a, b));
  const tooShort = end - start < MIN_LEN;
  if (tooShort) end = start + DEFAULT_LEN;
  if (end > hi) { end = hi; if (tooShort) start = Math.max(lo, hi - DEFAULT_LEN); }
  return { start: Math.max(lo, start), end };
}

/** The hours the calendar shows: 7 am to 9 pm, wider if a class falls outside. */
export function gridHours(classes: readonly Pick<DraftClass, "start" | "end">[], from = 7, to = 21): [number, number] {
  let lo = from, hi = to;
  for (const c of classes) { lo = Math.min(lo, Math.floor(c.start / 60)); hi = Math.max(hi, Math.ceil(c.end / 60)); }
  return [lo, Math.min(24, hi)];
}

/** For classes that overlap in time, which column each takes and how many columns its cluster has, so they sit side by side. */
export function columns(blocks: readonly Pick<DraftClass, "id" | "start" | "end">[]): Map<number, { col: number; cols: number }> {
  const out = new Map<number, { col: number; cols: number }>(), sorted = [...blocks].sort((a, b) => a.start - b.start || a.id - b.id);
  let cluster: { id: number; col: number }[] = [], clusterEnd = -1;
  const close = (): void => { const n = Math.max(0, ...cluster.map((c) => c.col)) + 1; for (const c of cluster) out.set(c.id, { col: c.col, cols: n }); cluster = []; };
  const ends: number[] = []; // end of the last block in each column of the open cluster
  for (const b of sorted) {
    if (b.start >= clusterEnd) { close(); ends.length = 0; clusterEnd = -1; }
    let col = ends.findIndex((e) => e <= b.start);
    if (col < 0) col = ends.length;
    ends[col] = b.end; clusterEnd = Math.max(clusterEnd, b.end);
    cluster.push({ id: b.id, col });
  }
  close();
  return out;
}

/** Where the NPC goes on a day, in order: one stop per building visit (back to back classes in one building are one stop). Classes with no building are left out. */
export function stops(dayClasses: readonly DraftClass[]): Stop[] {
  const out: Stop[] = [];
  for (const c of [...dayClasses].sort((a, b) => a.start - b.start)) {
    if (!c.building) continue;
    const last = out[out.length - 1];
    if (last && last.building === c.building) { last.end = Math.max(last.end, c.end); last.ids.push(c.id); }
    else out.push({ building: c.building, start: c.start, end: c.end, ids: [c.id] });
  }
  return out;
}

/** "9:05a" for the map's stop labels. */
export const shortTime = (min: number): string => `${Math.floor(min / 60) % 12 || 12}:${String(min % 60).padStart(2, "0")}${min < 720 ? "a" : "p"}`;
/** "09:05" for a time input, and back. */
export const toInput = (min: number): string => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
export const fromInput = (v: string): number | null => { const m = /^(\d{1,2}):(\d{2})$/.exec(v); return m && Number(m[1]) < 24 && Number(m[2]) < 60 ? Number(m[1]) * 60 + Number(m[2]) : null; };
