import { describe, expect, it } from "vitest";
import { chooseSpot, movedEnough, usableSpot } from "../../src/core/resume";
import { standingPose, leftBehindDone, npcName } from "../../src/net/leftBehind";
import { CONFIG } from "../../src/core/config";
import { defaultSave, loadSave } from "../../src/core/save";

describe("usableSpot", () => {
  it("accepts a real place", () => expect(usableSpot({ x: 10, y: 2, z: -30 })).toEqual({ x: 10, y: 2, z: -30 }));
  it("rejects none, junk, non-finite and far-off spots", () => {
    for (const bad of [null, undefined, "x", {}, { x: 1, y: 2 }, { x: NaN, y: 0, z: 1 }, { x: Infinity, y: 0, z: 1 }, { x: 1e9, y: 0, z: 0 }, { x: "1", y: 0, z: 1 }]) expect(usableSpot(bad)).toBeNull();
  });
  it("treats the 0,0,0 of an older save as none", () => expect(usableSpot({ x: 0, y: 0, z: 0 })).toBeNull());
  it("a fresh save has no position", () => expect(defaultSave().position).toBeUndefined());
  it("an older save that holds 0,0,0 loads as none", () => {
    const old = loadSave({ getItem: () => JSON.stringify({ ...defaultSave(), position: { x: 0, y: 0, z: 0 } }) });
    expect(usableSpot(old.position)).toBeNull();
  });
});

describe("chooseSpot", () => {
  const acct = { x: 1, y: 1, z: 1 }, local = { x: 2, y: 2, z: 2 };
  it("the account wins", () => expect(chooseSpot(acct, local)).toEqual(acct));
  it("falls back to this browser when the account has none", () => {
    expect(chooseSpot(null, local)).toEqual(local);
    expect(chooseSpot({ x: NaN, y: 0, z: 0 }, local)).toEqual(local);
  });
  it("is null when neither has one", () => expect(chooseSpot(null, undefined)).toBeNull());
});

describe("movedEnough", () => {
  it("writes the first time, then only after a real move", () => {
    const m = CONFIG.resume.minMoveM;
    expect(movedEnough(null, { x: 0, y: 0, z: 0 })).toBe(true);
    expect(movedEnough({ x: 0, y: 0, z: 0 }, { x: m - 1, y: 9, z: 0 })).toBe(false);
    expect(movedEnough({ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: m })).toBe(true);
  });
});

describe("a player who leaves", () => {
  const ground = () => 5;
  const foot = { x: 10, y: 7, z: 20, yaw: 0, ride: 0 as const, squirrel: false, grounded: true };
  it("stays put when on foot, standing still", () => {
    const p = standingPose({ ...foot, grounded: true }, ground);
    expect([p.x, p.y, p.z, p.speed, p.ride, p.down]).toEqual([10, 7, 20, 0, 0, false]);
  });
  it("keeps sitting in their chair", () => expect(standingPose({ ...foot, seatHeight: 0.45 }, ground).seatHeight).toBe(0.45));
  it("gets out of a car onto the ground, to its right", () => {
    const p = standingPose({ ...foot, ride: 3, y: 99 }, ground); // facing north: right is east
    expect(p.ride).toBe(0);
    expect(p.y).toBe(5);
    expect(p.x).toBeCloseTo(12);
    expect(p.z).toBeCloseTo(20);
  });
  it("comes down from the air and out of a squirrel suit", () => {
    expect(standingPose({ ...foot, grounded: false, y: 80 }, ground).y).toBe(5);
    const q = standingPose({ ...foot, squirrel: true }, ground);
    expect(q.squirrel).toBe(false);
    expect(q.seatHeight).toBeUndefined();
  });
  it("goes only when the linger is over and nobody is close, or at the cap", () => {
    const L = CONFIG.leftBehind;
    expect(leftBehindDone(L.lingerSec - 1, 1000)).toBe(false);
    expect(leftBehindDone(L.lingerSec, L.farM - 1)).toBe(false);
    expect(leftBehindDone(L.lingerSec, L.farM)).toBe(true);
    expect(leftBehindDone(L.capSec, 0)).toBe(true);
  });
  it("is marked as an NPC", () => expect(npcName("Ann")).toBe("Ann (NPC)"));
});
