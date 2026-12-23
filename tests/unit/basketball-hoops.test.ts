import { expect, it } from "vitest";
import { HOOP_SITES, HOUSE_HOOPS, MAPPED_COURTS } from "../../shared/basketballHoops";
import { CONFIG } from "../../src/core/config";
import { HoopNet } from "../../src/sim/hoopNet";
import { newBall, stepBall } from "../../src/sim/ballPhysics";
import specs from "../../public/world/building-specs.json";

const N = CONFIG.basketball.net, H = CONFIG.basketball.hoop;

it("has every house hoop on its own house's grid", () => {
  const byId = new Map((specs as unknown as { id: string; massing?: { grid: number } }[]).map((s) => [s.id, s] as const));
  for (const h of HOUSE_HOOPS) expect(byId.get(h.building)?.massing?.grid, h.place).toBeCloseTo(h.grid, 5);
});

it("faces every mapped hoop into its court", () => {
  const park = HOOP_SITES.filter((s) => s.place === "Fannie Mae Dees Park"), mid = { x: -340.7, z: -1356.7 };
  expect(park).toHaveLength(6);
  for (const s of park) expect(Math.sin(s.yaw) * (mid.x - s.x) + Math.cos(s.yaw) * (mid.z - s.z)).toBeGreaterThan(5);
  const rec = HOOP_SITES.at(-1)!;
  expect(Math.sin(rec.yaw)).toBeGreaterThan(0.9); // from the west side into the court
  expect(HOOP_SITES).toHaveLength(HOUSE_HOOPS.length + MAPPED_COURTS.reduce((n, c) => n + c.at.length, 0));
});

it("swings the net when a ball drops through and lets it hang still again", () => {
  const net = new HoopNet(), rest = net.knots.slice(), b = newBall({ x: 0.03, y: 0.5, z: 0 }, { x: 0, y: -4, z: 0 });
  net.update(1 / 60, null);
  expect(net.still).toBe(true);
  let moved = 0;
  for (let i = 0; i < 60; i++) {
    stepBall(b, { floor: () => -H.height, hoops: [{ x: 0, y: 0, z: 0, yaw: 0 }] }, 1 / 60);
    net.update(1 / 60, b.p);
    for (let k = 0; k < rest.length; k++) moved = Math.max(moved, Math.abs(net.knots[k]! - rest[k]!));
  }
  expect(moved).toBeGreaterThan(0.03);
  expect(moved).toBeLessThan(0.4); // no knot flies off
  for (let k = 0; k < N.cols * 3; k++) expect(net.knots[k]).toBe(rest[k]); // tied to the ring
  for (let i = 0; i < 60 * 8; i++) net.update(1 / 60, null);
  expect(net.still).toBe(true);
});

it("shows the ball hints only while playing", async () => {
  const { hintsFor } = await import("../../src/ui/hintMath");
  const { defaultFun } = await import("../../src/core/save");
  const ctx = { squirrel: false, indoors: false, ride: 0 as const, seated: false, heli: "none" as const, drone: false, flying: false, swingMode: false, fun: defaultFun() };
  expect(hintsFor({ ...ctx, ball: "held" }, (k) => k)).toContainEqual(["E", "Put the ball down"]);
  expect(hintsFor(ctx, (k) => k)).not.toContainEqual(["E", "Put the ball down"]);
});
