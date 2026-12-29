import { NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { gridPoint } from "../../shared/grid";
import { CONFIG } from "../../src/core/config";
import { buildAlumniInterior } from "../../src/world/alumniInterior";
import { addSolid, bodyWalker } from "../support/walk";

const A = CONFIG.alumniInterior;
const scene = new Scene(new NullEngine());
const built = buildAlumniInterior();
for (const data of [built.solid, built.walk, ...built.storeys!.map((s) => s.solid)]) addSolid(scene, data);
const walk = bodyWalker(scene, (u, w) => gridPoint(A.grid, u, w));

describe("Alumni Hall stairs", () => {
  for (const s of A.stairs) {
    for (let i = 0; i + 1 < s.floors.length; i++) {
      const lo = A.levels[s.floors[i]!], hi = A.levels[s.floors[i + 1]!];
      it(`${s.id} climbs from floor ${s.floors[i]} to ${s.floors[i + 1]} and back down`, () => {
        const p = (along: number, across: number): [number, number] => (s.axis === "u" ? [along, across] : [across, along]);
        const out = s.entry + Math.sign(s.entry - s.end) * 0.3;
        const mid = (s.across[0] + s.across[1]) / 2;
        let route = [p(out, mid), p(s.entry, mid), p(s.end, mid)];
        if ("flight" in s) {
          const first = s.across[1] - s.flight / 2, last = s.across[0] + s.flight / 2, landing = (s.turn + s.end) / 2;
          route = [p(out, first), p(s.entry, first), p(landing, first), p(landing, last), p(s.entry, last), p(out, last)];
        }
        const up = walk(lo, route);
        expect(up.stuck, `up, feet at ${up.y.toFixed(2)}`).toBeUndefined();
        expect(up.y).toBeCloseTo(hi, 0);
        const down = walk(hi, [...route].reverse());
        expect(down.stuck, `down, feet at ${down.y.toFixed(2)}`).toBeUndefined();
        expect(down.y).toBeCloseTo(lo, 0);
      });
    }
  }
});

it("walks from E1 through both gym doors and past the seating to the cross corridor", () => {
  const trip = walk(A.levels.B, [
    [-53.52, -13.33], [-54.3, -13.33], [-54.3, -18.77],
    [-60.1, -18.77], [-60.1, -11.56], [-64.7, -11.56], [-64.7, -8],
  ]);
  expect(trip.stuck).toBeUndefined();
  expect(trip.y).toBeCloseTo(A.levels.B, 1);
});

it("walks from the Kirkland entrance through 106 and behind the Local Java counter in both directions", () => {
  const route = [
    [-53.626, -0.733], [-53.626, 3.1], [-53.62, 4.6],
    [-55.55, 4.6], [-57.1, 4.17], [-58.84, 4.17],
  ] as const;
  const trip = walk(0, [...route, ...route.slice(0, -1).reverse()]);
  expect(trip.stuck).toBeUndefined();
  expect(trip.y).toBeCloseTo(0, 1);
});
