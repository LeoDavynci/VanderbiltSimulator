import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { MOVE_IN } from "../../src/quests/moveIn";
import { ENDS, toLocal } from "../../src/modes/kick";
import { FOOTBALL_RING, SPORT_MARKS } from "../../src/ui/sportMarks";

const SPREAD = ["Volleyball", "Frisbee catch", "Spikeball"];

describe("the sport rings on the map", () => {
  it("keep volleyball, frisbee catch and spikeball well apart from every sport, their own too", () => {
    const close: string[] = [], sports = SPORT_MARKS.filter((m) => m.name !== "Go karts"); // that one is where the rides really stop
    sports.forEach((a, i) => sports.slice(i + 1).forEach((b) => {
      const d = Math.hypot(a.x - b.x, a.z - b.z);
      if ((SPREAD.includes(a.name) || SPREAD.includes(b.name)) && d < CONFIG.sportSpots.apartM) close.push(`${a.name} ${a.x} ${a.z}, ${b.name} ${b.x} ${b.z}: ${d.toFixed(1)}`);
    }));
    expect(close).toEqual([]);
  });
  it("puts football at midfield, the same way from both goals and clear of the field goal rings", () => {
    const [a, b] = ENDS.slice(0, 2).map((end) => toLocal(end, FOOTBALL_RING));
    expect(a!.z).toBeCloseTo(b!.z, 0);
    expect(Math.abs(a!.x)).toBeLessThan(1);
    const mark = SPORT_MARKS.find((m) => m.name === "Football")!;
    expect(mark).toMatchObject({ ...FOOTBALL_RING, color: CONFIG.ui.sportColors.football });
    expect(SPORT_MARKS.indexOf(mark)).toBeLessThan(SPORT_MARKS.findIndex((m) => m.name === "Field goals")); // where names would pile up on the map, the first is written
    for (const m of SPORT_MARKS) if (m.name === "Field goals") expect(Math.hypot(m.x - mark.x, m.z - mark.z)).toBeGreaterThan(20);
    expect(new Set(Object.values(CONFIG.ui.sportColors)).size).toBe(Object.keys(CONFIG.ui.sportColors).length);
  });
  it("keep them off the Move-In quest giver", () => {
    for (const m of SPORT_MARKS) if (SPREAD.includes(m.name)) expect(Math.hypot(m.x - MOVE_IN.giver.x, m.z - MOVE_IN.giver.z), m.name).toBeGreaterThan(40);
  });
});
