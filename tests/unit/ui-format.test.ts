import { describe, expect, it } from "vitest";
import { clamp, formatClock, formatDate, loadPercent } from "../../src/ui/format";

describe("ui format", () => {
  it("formats the clock and wraps", () => {
    expect(formatClock(16)).toBe("4:00 PM");
    expect(formatClock(0)).toBe("12:00 AM");
    expect(formatClock(12.5)).toBe("12:30 PM");
    expect(formatClock(24.5)).toBe("12:30 AM");
    expect(formatClock(15.9999)).toBe("3:59 PM");
  });
  it("loadPercent clamps and survives zero total", () => {
    expect(loadPercent(1, 0)).toBe(0);
    expect(loadPercent(9, 14)).toBe(64);
    expect(loadPercent(20, 14)).toBe(100);
  });
  it("clamps", () => {
    expect(clamp(5, [0.2, 3])).toBe(3);
  });
});

describe("formatDate", () => {
  it("shows the weekday, month and day", () => {
    expect(formatDate({ weekday: 6, month: 11, day: 19 })).toBe("Sat Dec 19");
    expect(formatDate({ weekday: 1, month: 0, day: 4 })).toBe("Mon Jan 4");
  });
});
