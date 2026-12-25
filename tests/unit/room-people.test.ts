import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import type { FurnitureSeat } from "../../src/props/furnitureSeats";
import { hash01, seatsToShow, taken } from "../../src/props/roomPeopleMath";
import { BARK_LINES } from "../../src/npc/barkLines";
import { dayPhase } from "../../src/props/campusSchedule";

const seat = (x: number, kind: FurnitureSeat["kind"] = "chair", y = 0): FurnitureSeat => ({ x, y, z: 0, yaw: 0, height: 0.45, kind });
const many = Array.from({ length: 4000 }, (_, i) => seat(i * 0.37 + 3));
const me = { x: 0, y: 0, z: 0 };

describe("room people", () => {
  it("a seat is taken about half the time, and always the same way", () => {
    const share = many.filter(taken).length / many.length;
    expect(share).toBeGreaterThan(CONFIG.roomPeople.fill - 0.05);
    expect(share).toBeLessThan(CONFIG.roomPeople.fill + 0.05);
    expect(many.map(taken)).toEqual(many.map(taken));
    expect(hash01("a")).toBe(hash01("a"));
  });
  it("never takes a toilet", () => expect(taken(seat(3, "toilet"))).toBe(false));
  it("shows only taken seats in range, on this floor, nearest first, within the cap", () => {
    const close = Array.from({ length: 200 }, (_, i) => seat(2 + i * 0.12)), got = seatsToShow([...close, seat(500), ...close.map((s) => ({ ...s, y: 10 }))], me);
    expect(got.length).toBe(CONFIG.roomPeople.max);
    expect(got.every((s) => s.y === 0 && Math.hypot(s.x, s.z) <= CONFIG.roomPeople.rangeM && taken(s))).toBe(true);
    expect(got.map((s) => s.x)).toEqual([...got.map((s) => s.x)].sort((a, b) => a - b));
  });
  it("keeps an occupied chair occupied as you approach", () => {
    const chair = many.find(taken)!;
    for (const offset of [3, 1.8, 1, 0.5, 0]) {
      expect(seatsToShow([chair], { ...me, x: chair.x + offset })).toEqual([chair]);
    }
  });
});

describe("the stands", () => {
  const stand = many.map((s) => ({ ...s, crowd: true }));
  it("fill to their own share, and are never drawn one by one", () => {
    const share = stand.filter(taken).length / stand.length;
    expect(Math.abs(share - CONFIG.arena.crowd.fill)).toBeLessThan(0.05);
    expect(seatsToShow(stand, me)).toEqual([]);
  });
});

describe("a busy campus", () => {
  it("is at least half full between bells and fuller at lunch", () => {
    expect(dayPhase(10.2).target).toBeGreaterThanOrEqual(0.5);
    expect(dayPhase(14.5).target).toBeGreaterThanOrEqual(0.5);
    expect(dayPhase(12).target).toBeGreaterThan(dayPhase(10.2).target);
  });
  it("protesters have chants", () => expect(BARK_LINES.chant.length).toBeGreaterThan(5));
});
