import { expect, it, vi } from "vitest";
import { adminSpawn, SPAWN_ROWS, type SpawnTargets } from "../../src/systems/adminSpawn";
import { markedName, realAndBots } from "../../src/ui/mapMath";

it("sends every spawn button to one spawner, ahead of the player", () => {
  const spy = vi.fn(() => true);
  const t: SpawnTargets = { traffic: { spawn: spy, bringFsae: spy }, rides: { spawn: spy }, helicopter: { bring: spy } };
  const ids = SPAWN_ROWS.flatMap(([, items]) => items.map(([id]) => id));
  for (const id of ids) expect(adminSpawn(id, { x: 1, z: 2, yaw: 0 }, t)).toBe(true);
  expect(spy).toHaveBeenCalledTimes(ids.length);
  expect(spy).toHaveBeenCalledWith("van", 1, 8, 0);
});

it("splits real people from fake players, leaving the walking NPCs out", () => {
  const at = { x: 0, z: 0 };
  expect(realAndBots([{ id: 1, name: "a", bot: false, ...at }, { id: 2, name: "b", bot: true, ...at }, { id: -1, name: "Mr. C", ...at }])).toEqual({ real: ["a"], bots: ["b"] });
});

it("marks who is real and who is a fake player in a development build", () => {
  expect(markedName("Dana", false)).toBe("REAL · Dana"); expect(markedName("Sam", true)).toBe("BOT · Sam");
});
