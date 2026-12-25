import { readFileSync } from "node:fs";
import { expect, it, vi } from "vitest";
import { STOPS } from "../../shared/broadway/street";
import { EventBus } from "../../src/core/events";
import type { Input } from "../../src/core/input";
import type { Walker } from "../../src/player/walker";
import { campusStops, roadExit, Shuttle } from "../../src/systems/shuttle";
import type { SiteProps } from "../../src/world/sitePropsData";

it("boards at each mapped bus pole, the shelter and both faces of a relocated bus sign", () => {
  const { props } = JSON.parse(readFileSync("public/world/props.json", "utf8")) as SiteProps;
  const poles = props.filter(p => p.kind === "stop");
  const stops = campusStops(poles, [{ art: "bus", x: 100, z: 10 }, { art: "bus", x: 100.08, z: 10 }, { art: "stop", x: 50, z: 20 }]);
  expect(poles.length).toBeGreaterThan(0);
  for (const p of poles) expect(stops).toContainEqual({ x: p.x, z: p.z });
  expect(stops.filter(p => p.z === 10)).toHaveLength(1);
  expect(stops).not.toContainEqual({ x: 50, z: 20 });
  expect(stops.some(p => Math.hypot(p.x - 319, p.z + 103) < 2)).toBe(true);
});

it("covers West End lanes, sidewalks and the other clipped road ends without grabbing nearby blocks", () => {
  expect(roadExit(358, 382)).toBe(true);
  expect(roadExit(366, 371)).toBe(true);
  expect(roadExit(349, 383)).toBe(true);
  expect(roadExit(-1022, -499)).toBe(true);
  expect(roadExit(627, 381)).toBe(true);
  expect(roadExit(310, 353)).toBe(false);
  expect(roadExit(387, 376)).toBe(false);
});

it.each([false, true])("requires an explicit trip and lands on the Broadway sidewalk (driver %s)", driving => {
  const placeAt = vi.fn(), release = vi.fn(() => true);
  const walker = { enabled: true, talkingTo: null, riding: driving, placeAt, pose: driving ? { x: 355, z: 380, y: 0 } : { x: 1, z: 1, y: 0 } };
  let tap = false;
  const input = { pressed: (key: string) => tap && key === "KeyE" };
  const shuttle = new Shuttle(input as Input, walker as unknown as Walker, new EventBus(), () => 0, () => true);
  shuttle.stops = [{ x: 1, z: 2 }];
  shuttle.releaseRide = release;
  const tick = () => { for (let i = 0; i < 120; i++) shuttle.update(1 / 60); };
  tick();
  expect(placeAt).not.toHaveBeenCalled();
  tap = true; shuttle.update(1 / 60); tap = false;
  tick();
  expect(release).toHaveBeenCalledTimes(driving ? 1 : 0);
  const to = STOPS.find(s => s.id === "broadway")!.arrive;
  expect(placeAt).toHaveBeenCalledWith(to.x, 0, to.z, to.yaw);
});
