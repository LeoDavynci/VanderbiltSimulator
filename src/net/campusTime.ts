// The wall clock at Vanderbilt (Nashville), whatever time zone the laptop is set to, so the world's time, My NPC's class times and the date shown agree for everyone. No engine imports.
export interface CampusTime { hour: number; weekday: number; month: number; day: number } // hour 0..24 fractional; weekday 0 is Sunday; month 0 is January

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const formats = new Map<string, Intl.DateTimeFormat>();

export function campusTime(nowMs: number, zone: string): CampusTime {
  let f = formats.get(zone);
  if (!f) formats.set(zone, f = new Intl.DateTimeFormat("en-US", { timeZone: zone, hourCycle: "h23", weekday: "short", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }));
  const p: Record<string, string> = {};
  for (const part of f.formatToParts(nowMs)) p[part.type] = part.value;
  return { hour: (Number(p.hour) % 24) + Number(p.minute) / 60 + Number(p.second) / 3600, weekday: DAYS.indexOf(p.weekday!), month: Number(p.month) - 1, day: Number(p.day) };
}
