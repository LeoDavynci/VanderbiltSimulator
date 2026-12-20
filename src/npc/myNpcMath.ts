// Pure: where a player's own NPC is at a given time of a given weekday, from their class slots. No Babylon imports so Vitest can run it.
import type { ClassSlot } from "../../shared/scheduleImport";

export interface MyNpcTiming { leadMin: number; lingerMin: number; walkMin: number; homeLeadMin: number; homeStayMin: number }
export type Where =
  | { kind: "absent" }
  | { kind: "at"; building: string }
  | { kind: "walking"; from: string; to: string; t: number }; // t: 0..1 of the way

/** The YES day letter for Date.getDay() (0 is Sunday). */
export const dayLetter = (weekday: number): string => "UMTWRFS"[weekday] ?? "U";

/**
 * Where the NPC is `minute` minutes after midnight. It stands at a class's building from leadMin before the first class to lingerMin after the last,
 * and walks to the next building right after a class ends (over the walk time, or the gap if shorter). With a home it starts the day there, leaves in
 * time to reach the first class leadMin early, and walks home when the last class ends. Out of those hours it is not in the world.
 * walk(a, b) is how many minutes the walk takes (default walkMin), so a short walk is not a crawl.
 */
export function whereAt(slots: readonly ClassSlot[], weekday: number, minute: number, K: MyNpcTiming, home: string | null = null, walk: (a: string, b: string) => number = () => K.walkMin): Where {
  const day = slots.filter((s) => s.days.includes(dayLetter(weekday))).sort((a, b) => a.start - b.start);
  const first = day[0], last = day.reduce<ClassSlot | undefined>((m, s) => (!m || s.end > m.end ? s : m), undefined);
  if (!first || !last) return { kind: "absent" };
  const hop = (a: string, b: string): number => (a === b ? 0 : Math.max(1, walk(a, b)));
  if (home) {
    const out = hop(home, first.building), leave = first.start - K.leadMin - out, back = hop(last.building, home);
    if (minute < leave - K.homeLeadMin || minute >= last.end + back + K.homeStayMin) return { kind: "absent" };
    if (minute < leave) return { kind: "at", building: home };
    if (minute < first.start - K.leadMin) return out ? { kind: "walking", from: home, to: first.building, t: (minute - leave) / out } : { kind: "at", building: home };
    if (minute >= last.end) return back && minute < last.end + back ? { kind: "walking", from: last.building, to: home, t: (minute - last.end) / back } : { kind: "at", building: home };
  } else if (minute < first.start - K.leadMin || minute >= last.end + K.lingerMin) return { kind: "absent" };
  const now = day.find((s) => s.start <= minute && minute < s.end);
  if (now) return { kind: "at", building: now.building };
  const prev = day.filter((s) => s.end <= minute).pop(), next = day.find((s) => s.start > minute);
  if (!prev) return { kind: "at", building: next!.building };
  if (!next || prev.building === next.building) return { kind: "at", building: (next ?? prev).building };
  const t = (minute - prev.end) / Math.max(1, Math.min(hop(prev.building, next.building), next.start - prev.end));
  return t >= 1 ? { kind: "at", building: next.building } : { kind: "walking", from: prev.building, to: next.building, t };
}

/** The point a fraction t (0..1) of the way along a polyline, with the heading there (0 faces north, positive toward east). */
export function alongPath(points: readonly (readonly [number, number])[], t: number): { x: number; z: number; yaw: number } {
  if (points.length < 2) { const p = points[0] ?? [0, 0]; return { x: p[0], z: p[1], yaw: 0 }; }
  const lens = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i]![0], p[1] - points[i]![1]));
  let left = Math.min(1, Math.max(0, t)) * lens.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lens.length; i++) {
    const a = points[i]!, b = points[i + 1]!;
    if (left <= lens[i]! || i === lens.length - 1) {
      const f = lens[i]! > 0 ? Math.min(1, left / lens[i]!) : 0;
      return { x: a[0] + (b[0] - a[0]) * f, z: a[1] + (b[1] - a[1]) * f, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) };
    }
    left -= lens[i]!;
  }
  return { x: 0, z: 0, yaw: 0 };
}
