import { describe, expect, it } from "vitest";
import { alongPath, dayLetter, whereAt } from "../../src/npc/myNpcMath";
import type { ClassSlot } from "../../shared/scheduleImport";

const K = { leadMin: 3, lingerMin: 3, walkMin: 15, homeLeadMin: 2, homeStayMin: 5 };
const slot = (days: string, start: number, end: number, building: string): ClassSlot => ({ course: "X 1", days, start, end, building });
const A = slot("MW", 540, 590, "Wilson Hall"), B = slot("MW", 600, 650, "Buttrick Hall"), C = slot("MW", 780, 830, "Buttrick Hall"), TUE = slot("T", 540, 590, "Kirkland Hall");
const MON = 1;

describe("dayLetter", () => { it("maps Date.getDay to YES letters", () => { expect([0, 1, 2, 3, 4, 5, 6].map(dayLetter).join("")).toBe("UMTWRFS"); }); });

describe("whereAt", () => {
  const slots = [A, B, C, TUE];
  it("is absent on a day with no class, long before the first class and after the last", () => {
    expect(whereAt(slots, 0, 600, K).kind).toBe("absent");
    expect(whereAt(slots, MON, 500, K).kind).toBe("absent");
    expect(whereAt(slots, MON, 830 + K.lingerMin, K).kind).toBe("absent");
  });
  it("turns up at the first building shortly before class, and stays through it", () => {
    expect(whereAt(slots, MON, 540 - K.leadMin, K)).toEqual({ kind: "at", building: "Wilson Hall" });
    expect(whereAt(slots, MON, 589, K)).toEqual({ kind: "at", building: "Wilson Hall" });
  });
  it("walks to the next building when class lets out, over the shorter of walkMin and the gap, then waits there", () => {
    expect(whereAt(slots, MON, 590, K)).toEqual({ kind: "walking", from: "Wilson Hall", to: "Buttrick Hall", t: 0 });
    const mid = whereAt(slots, MON, 595, K);
    expect(mid).toMatchObject({ kind: "walking", from: "Wilson Hall", to: "Buttrick Hall" });
    expect((mid as { t: number }).t).toBeCloseTo(0.5); // a 10 minute gap
    expect(whereAt(slots, MON, 599, K).kind).toBe("walking");
    expect(whereAt(slots, MON, 600, K)).toEqual({ kind: "at", building: "Buttrick Hall" });
  });
  it("stays put between two classes in the same building, and while waiting for a later class", () => {
    expect(whereAt(slots, MON, 700, K)).toEqual({ kind: "at", building: "Buttrick Hall" });
    expect(whereAt(slots, MON, 800, K)).toEqual({ kind: "at", building: "Buttrick Hall" });
  });
  it("needs no saved state: joining at any minute finds the NPC where the schedule says", () => {
    expect(whereAt(slots, MON, 565, K)).toEqual({ kind: "at", building: "Wilson Hall" }); // joined mid class
    expect(whereAt(slots, MON, 603, K)).toEqual({ kind: "at", building: "Buttrick Hall" }); // joined while the next class had started
    expect(whereAt(slots, MON, 810, K)).toEqual({ kind: "at", building: "Buttrick Hall" });
  });
  it("lingers briefly after the last class", () => { expect(whereAt(slots, MON, 832, K)).toEqual({ kind: "at", building: "Buttrick Hall" }); });
  it("uses the weekday's own classes", () => { expect(whereAt(slots, 2, 560, K)).toEqual({ kind: "at", building: "Kirkland Hall" }); });
  it("handles no classes at all", () => { expect(whereAt([], MON, 600, K).kind).toBe("absent"); });
});

describe("whereAt with a home", () => {
  const slots = [A, B, C], H = "Rothschild College", walk = (a: string, b: string): number => (a === H || b === H ? 10 : 4); // home is 10 minutes from class
  const at = (m: number) => whereAt(slots, MON, m, K, H, walk);
  it("is not in the world long before it needs to leave, and after it has been home a while", () => {
    expect(at(500).kind).toBe("absent");
    expect(at(830 + 10 + K.homeStayMin).kind).toBe("absent");
  });
  it("appears at home, then walks to the first class to arrive leadMin early", () => {
    // first class 540, leadMin 3, 10 minute walk: leaves 527, shows up at home from 525
    expect(at(525)).toEqual({ kind: "at", building: H });
    expect(at(526)).toEqual({ kind: "at", building: H });
    expect(at(527)).toEqual({ kind: "walking", from: H, to: "Wilson Hall", t: 0 });
    expect(at(532)).toMatchObject({ kind: "walking", from: H, to: "Wilson Hall", t: 0.5 });
    expect(at(537)).toEqual({ kind: "at", building: "Wilson Hall" });
    expect(at(560)).toEqual({ kind: "at", building: "Wilson Hall" });
  });
  it("walks between classes as before, then home when the last class ends, and waits at home before going", () => {
    expect(at(591)).toMatchObject({ kind: "walking", from: "Wilson Hall", to: "Buttrick Hall", t: 0.25 }); // a 4 minute walk
    expect(at(829)).toEqual({ kind: "at", building: "Buttrick Hall" });
    expect(at(830)).toEqual({ kind: "walking", from: "Buttrick Hall", to: H, t: 0 });
    expect(at(835)).toMatchObject({ kind: "walking", t: 0.5 });
    expect(at(840)).toEqual({ kind: "at", building: H });
    expect(at(844)).toEqual({ kind: "at", building: H });
  });
  it("has nothing to do on a day with no class", () => { expect(whereAt(slots, 0, 600, K, H, walk).kind).toBe("absent"); });
  it("copes with living in the class building", () => {
    const here = whereAt(slots, MON, 535, K, "Wilson Hall", walk);
    expect(here).toEqual({ kind: "at", building: "Wilson Hall" });
    expect(whereAt(slots, MON, 600 + 60, K, "Buttrick Hall", walk)).toEqual({ kind: "at", building: "Buttrick Hall" });
  });
  it("times a walk by the callback rather than a fixed window", () => {
    expect(whereAt(slots, MON, 591, K, null, () => 2)).toMatchObject({ kind: "walking", t: 0.5 });
    expect(whereAt(slots, MON, 592, K, null, () => 2)).toEqual({ kind: "at", building: "Buttrick Hall" });
  });
});

describe("alongPath", () => {
  const path = [[0, 0], [0, 10], [10, 10]] as const; // 20 m: north, then east
  it("finds the point and heading a fraction of the way along", () => {
    expect(alongPath(path, 0)).toMatchObject({ x: 0, z: 0, yaw: 0 });
    expect(alongPath(path, 0.25)).toMatchObject({ x: 0, z: 5, yaw: 0 });
    const east = alongPath(path, 0.75);
    expect(east).toMatchObject({ x: 5, z: 10 });
    expect(east.yaw).toBeCloseTo(Math.PI / 2);
    expect(alongPath(path, 2)).toMatchObject({ x: 10, z: 10 });
  });
  it("copes with one point or a repeated point", () => {
    expect(alongPath([[3, 4]], 0.5)).toMatchObject({ x: 3, z: 4 });
    expect(alongPath([[1, 1], [1, 1]], 0.5)).toMatchObject({ x: 1, z: 1 });
  });
});
