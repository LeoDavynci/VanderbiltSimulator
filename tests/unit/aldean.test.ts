import { expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { aldeanPoint, atAldeanLanding, buildAldean, flights, levels } from "../../src/world/aldeanInterior";
import { LOTS, lotPoint } from "../../shared/broadway/lots";
import { site } from "../support/broadwayScene";
import { ALDEAN_STAIRS } from "../../shared/broadway/south";
import { street } from "../../shared/broadway/frame";
import { walkInterior } from "../support/walk";

const built = buildAldean(), walk = walkInterior(built, aldeanPoint);
it("opens over Aldean's storefront and reaches the exterior deck height", () => {
  const lot = LOTS.find(l => l.id === CONFIG.aldean.buildingId)!, door = lot.doors[0]!;
  const [x,z] = street(...lotPoint(lot,door.x)), exit = built.exits[0]!;
  expect(Math.hypot(exit.x-x,exit.z-z)).toBeCloseTo(0.3);
  expect(built.storeys!.map(s => s.y)).toEqual(levels.slice(1));
  expect(levels.at(-1)).toBe(lot.height);
  for (const part of [built,...built.storeys!.slice(0,-1)]) expect(part.seats!.length).toBeGreaterThan(10);
});
for (const f of flights) it("walks both directions from elevation " + f.from, () => {
  const x = (f.x[0]+f.x[1])/2, d = Math.sign(f.head-f.foot);
  const route: [number,number][] = [[x,f.foot-d],[x,f.head+d]];
  expect(walk(f.from,route)).toBeCloseTo(f.to,0);
  expect(walk(f.to,route.reverse())).toBeCloseTo(f.from,0);
});

it("crosses the last landing into Broadway and comes back facing down the stairs", () => {
  const doors = site(CONFIG.aldean.buildingId).doors, deck = doors.find(d => d.name === ALDEAN_STAIRS)!;
  expect(deck).toBeDefined();
  expect(built.outsideFor!(built.exits[1]!, doors)).toBe(deck);
  expect(built.outsideFor!(built.exits[0]!, doors)).toBe(doors[0]);
  const [x,z] = aldeanPoint(14.675,20.1);
  expect(atAldeanLanding({ x,z,y:CONFIG.aldean.elevation+13.8 })).toBe(true);
  expect(atAldeanLanding({ x,z,y:CONFIG.aldean.elevation+9.3 })).toBe(false);
  const back = built.spawn(deck);
  expect(atAldeanLanding(back)).toBe(false);
  expect(Math.sin(back.yaw)*deck.nx + Math.cos(back.yaw)*deck.nz).toBeCloseTo(1);
  expect(built.storeys!.at(-1)!.seats).toHaveLength(0);
});

it("walks the outdoor deck from the stair door to the front rail and back", () => {
  const { meshes, doors } = site(CONFIG.aldean.buildingId);
  const deck = doors.find(d => d.name === ALDEAN_STAIRS)!;
  const outside = walkInterior({ ...built, walk:meshes[0]!, solid:meshes[1]!, storeys:[] }, aldeanPoint);
  const route: [number,number][] = [[14.675,21.78],[14.675,8],[8,8],[8,1.5]];
  expect(outside(deck.y,route)).toBeCloseTo(deck.y,1);
  expect(outside(deck.y,route.reverse())).toBeCloseTo(deck.y,1);
  // Pass the high-tops along the full right aisle, including the last chair near Broadway.
  const aisle: [number,number][] = [[14.675,21.78],[14.675,1.5]];
  expect(outside(deck.y,aisle)).toBeCloseTo(deck.y,1);
  expect(outside(deck.y,aisle.reverse())).toBeCloseTo(deck.y,1);
});
