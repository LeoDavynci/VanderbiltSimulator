import { describe, expect, it } from "vitest";
import { EventBus } from "../../src/core/events";
import { campusTime } from "../../src/net/campusTime";
import { TimeOfDay } from "../../src/systems/timeOfDay";

const ZONE = "America/Chicago";
// Sat 2026-12-19 15:30:00 UTC is 9:30 AM in Nashville (CST, UTC-6).
const AT = Date.UTC(2026, 11, 19, 15, 30, 0);

describe("campusTime", () => {
  it("reads the Nashville hour, weekday and date, whatever the laptop's zone", () => {
    expect(campusTime(AT, ZONE)).toEqual({ hour: 9.5, weekday: 6, month: 11, day: 19 });
  });
  it("follows daylight saving: the same UTC time is an hour later in July", () => {
    expect(campusTime(Date.UTC(2026, 6, 4, 15, 30, 0), ZONE)).toMatchObject({ hour: 10.5, weekday: 6, month: 6, day: 4 });
  });
  it("rolls the date at Nashville midnight, not UTC midnight", () => {
    expect(campusTime(Date.UTC(2026, 11, 20, 5, 59, 0), ZONE)).toMatchObject({ weekday: 6, day: 19 });
    expect(campusTime(Date.UTC(2026, 11, 20, 6, 0, 0), ZONE)).toMatchObject({ hour: 0, weekday: 0, day: 20 });
  });
});

describe("TimeOfDay", () => {
  it("is the real Nashville time and keeps up with it", () => {
    let now = AT;
    const t = new TimeOfDay(new EventBus(), () => now);
    expect(t.hour).toBeCloseTo(9.5);
    now += 10 * 60 * 1000;
    t.update(0.016);
    expect(t.hour).toBeCloseTo(9.5 + 10 / 60);
  });
  it("lets an admin set the time, which keeps running in real time, and resets to real time when the offset is cleared", () => {
    let now = AT;
    const t = new TimeOfDay(new EventBus(), () => now);
    t.set(21);
    expect(t.hour).toBeCloseTo(21);
    now += 60 * 60 * 1000;
    t.update(0.016);
    expect(t.hour).toBeCloseTo(22);
    t.offset = 0;
    t.update(0.016);
    expect(t.hour).toBeCloseTo(10.5);
    expect(t.realHour).toBeCloseTo(10.5);
  });
  it("wraps a set past midnight, and treats an hour assigned from outside as the offset", () => {
    const t = new TimeOfDay(new EventBus(), () => AT);
    t.set(25.5);
    expect(t.hour).toBeCloseTo(1.5);
    t.hour = 6;
    t.update(0.016);
    expect(t.hour).toBeCloseTo(6);
    expect(t.offset).toBeCloseTo(20.5);
  });
  it("tells listeners when the minute changes", () => {
    const events = new EventBus(), seen: number[] = [];
    events.on("timeChanged", ({ hour }) => seen.push(Math.round(hour * 60)));
    let now = AT;
    const t = new TimeOfDay(events, () => now);
    t.update(0.016); t.update(0.016); // same minute: one event
    now += 60_000; t.update(0.016);
    expect(seen).toEqual([570, 571]);
  });
  it("exposes the real date, unaffected by the offset", () => {
    const t = new TimeOfDay(new EventBus(), () => AT);
    t.set(3);
    expect(t.date).toMatchObject({ weekday: 6, day: 19 });
  });
});
