import { describe, expect, it } from "vitest";
import { TABS, columns, fromInput, gridHours, moveBlock, newBlock, onDay, resizeBlock, shortTime, snap, stops, toggleDay, toInput, toSlots, type DraftClass } from "../../src/ui/planMath";

const c = (id: number, days: string, start: number, end: number, building: string | null = "Wilson Hall"): DraftClass => ({ id, course: "X 1", days, start, end, building, place: "" });

describe("week tabs", () => {
  it("start on Sunday, match getDay order, and Thursday is R", () => {
    expect(TABS.map(([, l]) => l)).toEqual(["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]);
    expect(TABS[4]![0]).toBe("R");
  });
});

describe("class list", () => {
  it("keeps only complete classes when saving", () => {
    expect(toSlots([c(1, "MW", 540, 590), c(2, "T", 600, 650, null)])).toEqual([{ course: "X 1", days: "MW", start: 540, end: 590, building: "Wilson Hall" }]);
  });
  it("lists a day's classes in time order", () => {
    expect(onDay([c(1, "MW", 600, 650), c(2, "M", 540, 590), c(3, "T", 500, 550)], "M").map((d) => d.id)).toEqual([2, 1]);
  });
  it("toggles days in week order and never empties a class", () => {
    expect(toggleDay("MW", "F")).toBe("MWF");
    expect(toggleDay("MWF", "T")).toBe("MTWF");
    expect(toggleDay("MWF", "W")).toBe("MF");
    expect(toggleDay("W", "W")).toBe("W");
  });
});

describe("dragging", () => {
  it("snaps to 5 minutes", () => { expect([snap(541), snap(543), snap(547)]).toEqual([540, 545, 545]); });
  it("moves a class keeping its length, inside the day", () => {
    expect(moveBlock({ start: 540, end: 590 }, 32)).toEqual({ start: 570, end: 620 });
    expect(moveBlock({ start: 540, end: 590 }, -9999)).toEqual({ start: 0, end: 50 });
    expect(moveBlock({ start: 540, end: 590 }, 9999)).toEqual({ start: 1390, end: 1440 });
  });
  it("resizes one edge but never below 15 minutes or past the day", () => {
    expect(resizeBlock({ start: 540, end: 590 }, "end", 650)).toEqual({ start: 540, end: 650 });
    expect(resizeBlock({ start: 540, end: 590 }, "end", 541)).toEqual({ start: 540, end: 555 });
    expect(resizeBlock({ start: 540, end: 590 }, "start", 585)).toEqual({ start: 575, end: 590 });
    expect(resizeBlock({ start: 540, end: 590 }, "start", -20)).toEqual({ start: 0, end: 590 });
    expect(resizeBlock({ start: 540, end: 590 }, "end", 5000)).toEqual({ start: 540, end: 1440 });
  });
  it("makes a new class from a drag in either direction, or a default length from a click", () => {
    expect(newBlock(600, 690)).toEqual({ start: 600, end: 690 });
    expect(newBlock(690, 600)).toEqual({ start: 600, end: 690 });
    expect(newBlock(600, 603)).toEqual({ start: 600, end: 650 });
    expect(newBlock(1430, 1435)).toEqual({ start: 1390, end: 1440 });
  });
  it("shows 7 am to 9 pm, wider when a class needs it", () => {
    expect(gridHours([])).toEqual([7, 21]);
    expect(gridHours([{ start: 6 * 60 + 30, end: 22 * 60 + 5 }])).toEqual([6, 23]);
  });
});

describe("columns", () => {
  it("puts overlapping classes side by side and gives lone classes the full width", () => {
    const m = columns([{ id: 1, start: 540, end: 600 }, { id: 2, start: 570, end: 630 }, { id: 3, start: 700, end: 760 }]);
    expect(m.get(1)).toEqual({ col: 0, cols: 2 });
    expect(m.get(2)).toEqual({ col: 1, cols: 2 });
    expect(m.get(3)).toEqual({ col: 0, cols: 1 });
  });
  it("reuses a freed column inside a cluster", () => {
    const m = columns([{ id: 1, start: 540, end: 560 }, { id: 2, start: 545, end: 700 }, { id: 3, start: 565, end: 600 }]);
    expect(m.get(3)).toEqual({ col: 0, cols: 2 });
  });
});

describe("stops", () => {
  it("makes one stop per building visit and skips classes with no building", () => {
    const day = [c(1, "M", 540, 590, "A"), c(2, "M", 600, 650, "A"), c(3, "M", 660, 700, null), c(4, "M", 720, 760, "B"), c(5, "M", 800, 850, "A")];
    expect(stops(day)).toEqual([
      { building: "A", start: 540, end: 650, ids: [1, 2] },
      { building: "B", start: 720, end: 760, ids: [4] },
      { building: "A", start: 800, end: 850, ids: [5] },
    ]);
  });
});

describe("time text", () => {
  it("formats and parses times", () => {
    expect([shortTime(545), shortTime(780), shortTime(0)]).toEqual(["9:05a", "1:00p", "12:00a"]);
    expect([toInput(545), toInput(1035)]).toEqual(["09:05", "17:15"]);
    expect([fromInput("09:05"), fromInput("17:15"), fromInput("25:00"), fromInput("")]).toEqual([545, 1035, null, null]);
  });
});
