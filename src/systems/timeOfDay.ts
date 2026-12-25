import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { campusTime, type CampusTime } from "../net/campusTime";

const wrap24 = (h: number): number => ((h % 24) + 24) % 24;

// Owns the game clock and tells the UI about it. The world's time is the real time in Nashville, plus an offset only an admin can set (solo or for a room).
// The offset is never saved: it clears when the admin goes back to the title or leaves the room, and the clock is real time again.
export class TimeOfDay implements System {
  private lastMinute = -1;
  /** Hours an admin added to the real time, 0..24. */
  offset = 0;
  /** The time shown, 0..24. Assigning it from outside (a screenshot script) sets the offset to match. */
  hour: number;
  /** The hour only the sky and its light show, while something plays with them (systems/auraFarm.ts). */
  skyOverride: number | null = null;
  private shown: number;
  private real: CampusTime;
  private sec = -1;

  constructor(private events: EventBus, private now: () => number = Date.now) {
    this.real = campusTime(now(), CONFIG.time.zone);
    this.hour = this.shown = this.real.hour;
  }

  get skyHour(): number { return this.skyOverride ?? this.hour; }
  /** The real Nashville hour, without the offset. */
  get realHour(): number { return this.real.hour; }
  /** The real date in Nashville (today's weekday is the one My NPC follows). */
  get date(): CampusTime { return this.real; }

  /** Jump the clock to an hour (0..24), as an admin does. */
  set(hour: number): void {
    this.offset = wrap24(hour - this.real.hour);
    this.refresh();
  }

  update(_dt: number): void {
    const sec = Math.floor(this.now() / 1000);
    if (sec !== this.sec) { this.sec = sec; this.real = campusTime(this.now(), CONFIG.time.zone); }
    if (this.hour !== this.shown) this.offset = wrap24(this.hour - this.real.hour);
    this.refresh();
  }

  private refresh(): void {
    this.hour = this.shown = wrap24(this.real.hour + this.offset);
    const minute = Math.floor(this.hour * 60);
    if (minute !== this.lastMinute) { this.lastMinute = minute; this.events.emit("timeChanged", { hour: this.hour }); }
  }
}
