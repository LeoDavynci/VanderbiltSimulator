// Walks the levels of Neely Auditorium. The shared checks only cover its flat floor, and its decks, stair and stage are steps on top of that.
import { NullEngine, Scene } from "@babylonjs/core";
import { afterAll, describe, expect, it } from "vitest";
import { gridPoint } from "../../shared/grid";
import { NEELY_INTERIOR } from "../../shared/interiors/neely";
import { buildPlanInterior } from "../../src/world/planInterior";
import { addSolid, bodyWalker, type Spot } from "../support/walk";

const engine = new NullEngine(), scene = new Scene(engine);
const built = buildPlanInterior(NEELY_INTERIOR);
for (const data of [built.walk, built.guardExtensions, built.tintedWindows, built.solid, built.glass]) addSolid(scene, data);
const walk = bodyWalker(scene, (u, w) => gridPoint(NEELY_INTERIOR.grid, u, w), 600);
afterAll(() => engine.dispose());

describe("Neely Auditorium", () => {
  // Name, feet at the start, feet at the end, route on the grid.
  const routes: readonly (readonly [string, number, number, readonly Spot[]])[] = [
    ["front doors to the pit", 1.6, 0, [[-75.4, 73.15], [-74.6, 71.5], [-74.6, 61.3], [-71, 61.3], [-70.2, 62.5]]],
    ["north door to the pit", 1.6, 0, [[-75.4, 57.7], [-75, 61.3], [-71, 61.3], [-70.2, 62.5]]],
    ["pit to the disc by the west steps", 0, 0.78, [[-69.8, 65.65], [-67, 65.65], [-65.3, 65.65]]],
    ["pit to the disc by the north steps", 0, 0.78, [[-68, 61.8], [-66.5, 63.9], [-65.3, 65.65]]],
    ["disc to the stage door", 0.78, 0.76, [[-65.3, 65.65], [-62.8, 63.2], [-60.4, 62.8]]],
    ["disc round the south end of the flats", 0.78, 0.76, [[-65.3, 65.65], [-62.6, 70.2], [-61, 70.2], [-61, 63.2]]],
    ["west deck down the north bank", 1.6, 0.66, [[-75, 56.9], [-73.1, 56.95], [-73.1, 60], [-64, 60]]],
    ["north bank, fourth row", 1.5, 1.5, [[-73.1, 57], [-64, 57]]],
    ["west deck to the south deck", 1.6, 2.25, [[-75, 73.2], [-72, 72.9], [-64, 72.9]]],
    ["pit to the back row of the house", 0, 0.6, [[-70.2, 62.5], [-73.2, 62.5]]],
  ];
  it.each(routes)("walks %s and back", (_, from, to, route) => {
    const there = walk(from, route), back = walk(there.y, [...route].reverse());
    expect([there.stuck, back.stuck]).toEqual([undefined, undefined]);
    expect(Math.abs(there.y - to)).toBeLessThan(0.1);
    expect(Math.abs(back.y - from)).toBeLessThan(0.1);
  });

  const blocked: readonly (readonly [string, number, readonly Spot[]])[] = [
    ["west deck rail", 1.6, [[-74.4, 68.5], [-72, 68.5]]],
    ["west deck rail over the north bank", 1.6, [[-74.6, 60], [-72.6, 60]]],
    ["north bank rail", 0.66, [[-68, 60.2], [-68, 61.8]]],
    ["south deck rail", 2.25, [[-68, 72.9], [-68, 71]]],
    ["rail beside the south steps", 1.82, [[-73.5, 73], [-73.5, 71]]],
    ["pickets beside the stair", 1, [[-72.95, 61.25], [-72.95, 62.8]]],
    ["flat at the north corner", 0.66, [[-63.5, 60], [-61.5, 59]]],
    ["flat at the south corner", 2.25, [[-63.5, 73], [-61.5, 73.5]]],
    ["front doors", 1.6, [[-75.4, 73.15], [-78, 73.15]]],
  ];
  it.each(blocked)("stops at the %s", (_, from, route) => {
    const end = walk(from, route);
    expect(end.stuck).toBeDefined();
    expect(end.y).toBeGreaterThan(from - 0.1);
  });

  it("lets people in on the west deck, at the two west doors", () => {
    expect(built.exits.map((e) => [e.name, e.y])).toEqual([["Exit: North door", 2501.6], ["Exit: Front doors", 2501.6]]);
    const [x, z] = gridPoint(NEELY_INTERIOR.grid, -81.8, 65.85); // the outside portal
    expect(built.spawn({ ...built.exits[1]!, x, z }).y).toBeCloseTo(2501.6);
  });
});
