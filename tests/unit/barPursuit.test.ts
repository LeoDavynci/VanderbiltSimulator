import { expect, it } from "vitest";
import { BarPursuit, distance } from "../../src/systems/barPursuit";
import { BROADWAY_EMOTES, isDance, WHEEL_EMOTES } from "../../src/player/emotes";

const origin = { x: 0, y: 0, z: 0 };
const homes = [{ x: 3, y: 0, z: 0 }, { x: -3, y: 0, z: 0 }];
it("keeps the Broadway wheel compatible with all ten digit shortcuts", () => {
  expect(new Set(BROADWAY_EMOTES).size).toBe(WHEEL_EMOTES.length);
  expect(BROADWAY_EMOTES.filter(isDance)).toEqual(["breakdance", "floss", "fratFlick", "dance", "shuffle"]);
});

it("lets each dancer land one hit and return, even in a packed pit", () => {
  const club = new BarPursuit(true, Array.from({ length: 44 }, (_, i) =>
    ({ x: 4 * Math.sin(i), y: 0, z: 4 * Math.cos(i) })), origin);
  for (let i = 0; i < 60 * 45; i++) club.update(1/60, origin, true, () => true);
  expect(club.hits).toBe(44);
  expect(club.settled).toBe(true);
  expect(club.best).toBeGreaterThan(1);
});

it("does not count a blocked hit or a dodge during windup", () => {
  const c = new BarPursuit(true, homes, origin);
  for (let i = 0; i < 120; i++) c.update(1/60, origin, true, () => false);
  expect(c.hits).toBe(0);
  for (let i = 0; i < 20; i++) c.update(1/60, { ...origin, y: 4 }, false, () => true);
  expect(c.hits).toBe(0);
  expect(c.streak).toBeGreaterThan(2);
});

it("both guards follow upstairs, slap once each and preserve the best streak", () => {
  const c = new BarPursuit(false, homes, origin);
  const player = { ...origin };
  for (let i = 0; i < 1200; i++) {
    if (i < 90) player.x += 0.1;
    else if (i < 180) { player.z += 0.1; player.y += 0.04; }
    c.update(1/60, player, true, () => true);
  }
  expect(c.runners.every(r => distance(r, r.home) < 0.1)).toBe(true);
  expect(c.hits).toBe(2);
  expect(c.settled).toBe(true);
  expect(c.best).toBeGreaterThan(c.streak);
});

it.each([false, true])("knocks patrons off chairs and lets each retaliate once (club %s)", club => {
  const c = new BarPursuit(club, homes, origin);
  const seat = { ...origin, yaw: 0, z: 1 };
  const patron = c.knockOff(seat, 0);
  c.update(0.1, origin, true, () => false);
  expect(patron.y).toBeGreaterThan(0);
  expect(patron.z).toBeLessThan(seat.z);
  for (let i = 0; i < 120; i++) c.update(1/60, origin, true, () => false);
  expect(patron.fall).toBeUndefined();
  expect(c.hits).toBe(0);
  const later = c.knockOff({ ...seat, x: 1 }, 0);
  let hits = 0;
  for (let i = 0; i < 1200; i++) {
    c.update(1/60, origin, true, () => { hits++; return true; });
    expect(c.runners.filter(r => r.done)).toHaveLength(hits);
  }
  expect(hits).toBe(4);
  expect(c.settled).toBe(true);
  expect(distance(patron, seat)).toBeLessThan(0.1);
  expect(distance(later, later.home)).toBeLessThan(0.1);
});
