import { expect, it } from "vitest";
import { accountOf } from "../../server/src/chatLog";
import { expired, HI_MS, IDLE_MS, MESSAGE_BURST, MESSAGE_MAX, newBudget, spend } from "../../server/src/limits";
import { INTERIOR_PLANS } from "../../shared/interiors";
import { CONFIG } from "../../src/core/config";
import { ROOMS } from "../../src/net/lobby";
import { atSpot, believable, raceSpots } from "../../src/net/race";

it("lets an ordinary player send forever and cuts off a flood", () => {
  const player = newBudget(0);
  for (let i = 1; i <= 6000; i++) expect(spend(player, i * 50, 33)).toBe(true); // 20 a second for five minutes
  const flood = newBudget(0);
  for (let i = 0; i < MESSAGE_BURST; i++) expect(spend(flood, 0, 1)).toBe(true);
  expect(spend(flood, 0, 1)).toBe(false);
  expect(spend(newBudget(0), 0, MESSAGE_MAX + 1)).toBe(false);
});

it("expires connections that never say hi, and silent ones", () => {
  const b = newBudget(0);
  expect(expired(b, false, HI_MS + 1)).toBe(true);
  expect(expired(b, true, HI_MS + 1)).toBe(false);
  expect(expired(b, true, IDLE_MS + 1)).toBe(true);
});

it("knows every room the game can ask for", () => {
  expect(ROOMS).toContain(CONFIG.net.lobby);
  for (const plan of Object.values(INTERIOR_PLANS)) if (plan.networkRoom) expect(ROOMS).toContain(plan.networkRoom);
});

it("reads the account from a login token, and nothing from a bad one", () => {
  const token = `h.${Buffer.from(JSON.stringify({ sub: "abc" })).toString("base64url")}.s`;
  expect(accountOf(token)).toBe("abc");
  for (const bad of ["", "a.b.c", "x"]) expect(accountOf(bad)).toBe("");
});

it("believes only race times the relay could have seen", () => {
  const [spot] = raceSpots([{ id: "a", name: "A", footprint: [[0, 0], [20, 0], [20, 20], [0, 20]] }, { id: "b", footprint: [[0, 0]] }]);
  expect(atSpot(spot!, 10, 45)).toBe(true);
  expect(atSpot(spot!, 10, 90)).toBe(false);
  expect(believable(60, 1000, 61_000)).toBe(true);
  expect(believable(25, 1000, 61_000)).toBe(false); // claims less time than passed since the start
  expect(believable(60, 0, 61_000)).toBe(false); // never at the start
});
