// Pure: when the tower bell rings. No Web Audio so Vitest can run it.
import { CONFIG } from "../core/config";

const B = CONFIG.audio.bell, S = CONFIG.schedule;
/** Strikes due at a minute of the day (0..1439): a few as a class lets out on a weekday, and the hour on the hour. 0 for silence. */
export function strikesAt(minute: number, weekday: number): number {
  const h = Math.floor(minute / 60), m = minute % 60;
  if (m === S.endMinute && weekday !== 0 && weekday !== 6 && h >= S.firstEnd && h <= S.lastEnd) return B.strikes;
  return m === 0 && h >= B.hours[0] && h <= B.hours[1] ? h % 12 || 12 : 0;
}
