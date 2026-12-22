// Pure helpers for the UI so they can be unit tested without a DOM.
// hour is 0..24 (fractional). Wraps so 24.5 reads as 12:30 AM.
export function formatClock(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  let whole = Math.floor(h);
  let min = Math.floor((h - whole) * 60);
  if (min === 60) { min = 0; whole = (whole + 1) % 24; }
  const h12 = whole % 12 === 0 ? 12 : whole % 12;
  return `${h12}:${String(min).padStart(2, "0")} ${whole < 12 ? "AM" : "PM"}`;
}

/** "SAT DEC 19": the real date in Nashville, the same weekday My NPC follows. Fixed names so it reads the same in every browser language. */
export const formatDate = (d: { weekday: number; month: number; day: number }): string =>
  `${["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d.weekday]} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][d.month]} ${d.day}`.toUpperCase();

export function loadPercent(done: number, total: number): number {
  if (!(total > 0)) return 0;
  return Math.round(Math.min(1, Math.max(0, done / total)) * 100);
}

export const clamp = (v: number, [lo, hi]: readonly [number, number] | readonly number[]): number =>
  Math.min(hi as number, Math.max(lo as number, v));

/** Time played: "0m", "45m", "2h 5m". */
export function formatPlayed(sec: number): string {
  const min = Math.floor(sec / 60);
  return min < 60 ? `${min}m` : `${Math.floor(min / 60)}h ${min % 60}m`;
}
