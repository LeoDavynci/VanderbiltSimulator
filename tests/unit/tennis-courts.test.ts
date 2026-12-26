import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { COURT_PITCHES, courtsOn } from "../../shared/tennisCourts";
import { pointInPolygon } from "../../src/props/streetProps";

const paths = JSON.parse(readFileSync("public/world/paths.json", "utf8")) as { id: string; kind: string; points: [number, number][] }[];
it("keeps every court and its lines inside its pitch", () => {
  const pitches = paths.filter((p) => COURT_PITCHES.has(p.id));
  expect(pitches.length).toBe(COURT_PITCHES.size);
  for (const p of pitches) {
    const courts = courtsOn(p.points); expect(courts.length, p.id).toBeGreaterThan(0);
    for (const { blue, lines } of courts) { for (const [x, z] of blue) expect(pointInPolygon(x, z, p.points), `${p.id} court`).toBe(true); for (const l of lines) expect(pointInPolygon((l[0] + l[2]) / 2, (l[1] + l[3]) / 2, blue), `${p.id} line`).toBe(true); }
  }
});
