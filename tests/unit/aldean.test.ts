import { expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { aldeanPoint, buildAldean, flights, levels } from "../../src/world/aldeanInterior";
import { LOTS, lotPoint } from "../../shared/broadway/lots";
import { street } from "../../shared/broadway/frame";
import { walkInterior } from "./walkInterior";

const built = buildAldean(), walk = walkInterior(built, aldeanPoint);
it("opens over Aldean's storefront and reaches the exterior deck height", () => {
  const lot = LOTS.find(l => l.id === CONFIG.aldean.buildingId)!, door = lot.doors[0]!;
  const [x,z] = street(...lotPoint(lot,door.x)), exit = built.exits[0]!;
  expect(Math.hypot(exit.x-x,exit.z-z)).toBeCloseTo(0.3);
  expect(built.storeys!.map(s => s.y)).toEqual(levels.slice(1));
  expect(levels.at(-1)).toBe(lot.height);
  for (const part of [built,...built.storeys!]) expect(part.seats!.length).toBeGreaterThan(10);
});
for (const f of flights) it("walks both directions from elevation " + f.from, () => {
  const x = (f.x[0]+f.x[1])/2, d = Math.sign(f.head-f.foot);
  const route: [number,number][] = [[x,f.foot-d],[x,f.head+d]];
  expect(walk(f.from,route)).toBeCloseTo(f.to,0);
  expect(walk(f.to,route.reverse())).toBeCloseTo(f.from,0);
});
