import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { kickPoints, ringOf, stackOf, toWorld, zoneHalf } from "../../src/modes/kick";
import { addVisit, kickCounts, kickStandings, scoreKick, type Kick } from "../../src/net/kickBoard";
import { parseKickOut, parseServerMsg } from "../../src/net/protocol";

const K = CONFIG.fieldGoal, yd = (n: number): number => n * 0.9144;

describe("kick points", () => {
  it("reads the colors from the middle out, all of them open at every distance", () => {
    for (const d of [K.minM, 30, 45, K.hardestM, 100]) {
      const z = zoneHalf(d), at = (share: number) => ringOf(-share * z, z);
      expect([ringOf(0, z), at(0.33), at(0.45), at(0.7), at(0.9), at(1.01)]).toEqual(["perfect", "green", "yellow", "orange", "red", null]);
    }
  });

  it("pays more for distance, for the middle, and for greens in a row, up to a limit", () => {
    expect(kickPoints(yd(20), "red", 0)).toBe(40);
    expect(kickPoints(yd(40), "red", 0)).toBe(160);
    expect(kickPoints(yd(40), "green", 0)).toBe(800);
    expect(kickPoints(yd(40), "perfect", 2)).toBe(2400);
    expect(kickPoints(yd(40), null, 8)).toBe(0);
    expect(stackOf(100)).toBe(K.stack.max);
    expect(kickPoints(yd(110), "red", 0)).toBe(kickPoints(yd(70), "red", 0)); // the meter stops getting harder there
  });

  it("makes short kicks a poor way to the top: the best stack of close greens loses to one plain long green", () => {
    expect(kickPoints(K.minM, "green", 100)).toBeLessThan(kickPoints(yd(50), "green", 0));
  });

  it("stacks on greens, twice as fast on perfects, and starts over on anything else", () => {
    const k: Kick = { end: 1, x: 0, z: -yd(30), needle: 0 }, z = zoneHalf(yd(30));
    const edge = { ...k, needle: z * 1.1 }; // just outside, unless the phone is upright
    expect(scoreKick(edge, 0).pts).toBe(0);
    expect(scoreKick({ ...edge, upright: true }, 0).pts).toBeGreaterThan(0);
    expect(parseKickOut(JSON.stringify({ t: "kick", ...edge, upright: true }))).toEqual({ t: "kick", ...edge, upright: true });
    expect(parseKickOut(JSON.stringify({ t: "kick", ...edge, upright: 5 }))).toEqual({ t: "kick", ...edge });
    expect(scoreKick(k, 1).greens).toBe(3);
    expect(scoreKick({ ...k, needle: z * 0.24 }, 1).greens).toBe(2);
    expect(scoreKick({ ...k, needle: z * 0.45 }, 5).greens).toBe(0);
    expect(scoreKick({ ...k, needle: 1 }, 5)).toEqual({ pts: 0, greens: 0 });
  });
});

describe("the room's board", () => {
  it("counts only kicks from a legal tee with the kicker beside it", () => {
    const k: Kick = { end: -1, x: 2, z: -30, needle: 0 };
    expect(kickCounts(k, toWorld(-1, { x: 1, z: -28 }))).toBe(true);
    expect(kickCounts(k, toWorld(1, { x: 1, z: -28 }))).toBe(false);
    expect(kickCounts({ ...k, z: -60 }, toWorld(-1, { x: 1, z: -28 }))).toBe(false);
    expect(kickCounts({ ...k, z: -3 }, toWorld(-1, { x: 1, z: -3 }))).toBe(false);
    expect(kickCounts(k, null)).toBe(false);
  });

  it("keeps the best visit of each name and shows the podium and you", () => {
    let b = addVisit([], "Ann", 50);
    for (const [n, p] of [["Bo", 90], ["Ann", 110], ["Ann", 60], ["Cy", 20], ["Di", 10]] as const) b = addVisit(b, n, p);
    expect(b[0]).toEqual({ name: "Ann", pts: 110 });
    expect(kickStandings(b, "Di").map((e) => [e.rank, e.name])).toEqual([[1, "Ann"], [2, "Bo"], [3, "Cy"], [4, "Di"]]);
    expect(kickStandings(b, "Ann")).toHaveLength(3);
  });

  it("drops malformed messages", () => {
    const k = { t: "kick", end: 1, x: 0, z: -30, needle: 0.1 };
    expect(parseKickOut(JSON.stringify(k))).toEqual(k);
    for (const bad of [{ ...k, end: 3 }, { ...k, needle: 3 }, { ...k, x: null }, { t: "rask" }]) expect(parseKickOut(JSON.stringify(bad))).toBeNull();
    expect(parseServerMsg(JSON.stringify({ t: "kboard", board: [{ name: "Ann", pts: 5 }], top: { name: "Bo", pts: 9 } }))).toEqual({ t: "kboard", board: [{ name: "Ann", pts: 5 }], top: { name: "Bo", pts: 9 } });
    expect(parseServerMsg(JSON.stringify({ t: "kboard", board: [{ name: "Ann" }] }))).toBeNull();
  });
});
