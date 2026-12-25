// The lecture in Featheringill 134: when it runs, how loud it is, and that every chair in the hall looks at the screen.
import { describe, expect, it } from "vitest";
import { buildPlanInterior } from "../../src/world/planInterior";
import { FEATHERINGILL_INTERIOR as plan, LECTURE_HALL_134 } from "../../shared/interiors/featheringill";
import { CONFIG } from "../../src/core/config";
import { inHall, lectureRuns, lectureStep, lectureVolume, NO_LECTURE, SCREEN_MIDDLE, screenCorners, stepVolume, type Lecture, type LectureEvent } from "../../src/props/lecture";

const after = (...events: LectureEvent[]): Lecture => events.reduce(lectureStep, NO_LECTURE);

describe("the lecture", () => {
  it("asks for the video when somebody sits down, not before", () => {
    expect(NO_LECTURE.clip).toBe("none"); expect(after("hold", "release", "stand", "toggle", "play").clip).toBe("none");
    expect(after("sit")).toEqual({ seated: true, on: true, held: false, clip: "loading" });
  });
  it("runs while you sit, and stops when you get up", () => {
    expect(lectureRuns(after("sit", "loaded"))).toBe(true); expect(lectureRuns(after("sit", "loaded", "stand"))).toBe(false);
    expect(after("sit", "loaded", "stand", "sit")).toEqual(after("sit", "loaded")); // the same download goes on
  });
  it("pauses and plays on the control, only from a chair", () => {
    expect(lectureRuns(after("sit", "loaded", "toggle"))).toBe(false); expect(lectureRuns(after("sit", "loaded", "toggle", "toggle"))).toBe(true);
    expect(lectureRuns(after("sit", "loaded", "toggle", "play"))).toBe(true); expect(lectureRuns(after("sit", "stand", "toggle"))).toBe(false); expect(lectureRuns(after("play"))).toBe(false);
  });
  it("stops with the game and comes back as it was", () => {
    expect(lectureRuns(after("sit", "loaded", "hold"))).toBe(false); expect(lectureRuns(after("sit", "loaded", "hold", "release"))).toBe(true);
    expect(lectureRuns(after("sit", "loaded", "toggle", "hold", "release"))).toBe(false); expect(after("sit", "hold", "leave").held).toBe(true);
  });
  it("takes a missing file once and shows the waiting slide until you leave", () => {
    const missing = after("sit", "failed");
    expect(missing.clip).toBe("missing"); expect(lectureRuns(missing)).toBe(true); // the slide moves
    expect((["stand", "sit", "toggle", "toggle", "play", "loaded"] as const).reduce<Lecture>(lectureStep, missing).clip).toBe("missing");
    expect(lectureStep(missing, "leave")).toEqual(NO_LECTURE); expect(after("sit", "failed", "leave", "sit").clip).toBe("loading");
    expect(after("failed").clip).toBe("none"); // an answer that comes after we left
  });
  it("shows Play when the browser wants another click", () => { expect(after("sit", "stuck").on).toBe(false); expect(lectureRuns(after("sit", "stuck", "toggle"))).toBe(true); });
  it("obeys the game's volume, its music slider and its own, and fades toward the back", () => {
    const near = lectureVolume({ volume: 0.7 }, 1, 2);
    expect(near).toBeCloseTo(0.7 * CONFIG.lecture.level); expect(lectureVolume({ volume: 0 }, 1, 2)).toBe(0); expect(lectureVolume({ volume: 1, mix: { crowd: 0 } }, 1, 2)).toBe(0); expect(lectureVolume({ volume: 0.7 }, 0.5, 2)).toBeCloseTo(near / 2);
    expect(lectureVolume({ volume: 0.7 }, 1, 16)).toBeLessThan(near); expect(lectureVolume({ volume: 0.7 }, 1, 16)).toBeGreaterThan(near * 0.35);
    expect(stepVolume(1, 1)).toBe(1); expect(stepVolume(0, -1)).toBe(0); expect(stepVolume(0.5, 1)).toBe(0.6);
  });
});

describe("the hall", () => {
  const built = buildPlanInterior(plan), seats = [built, ...(built.storeys ?? [])].flatMap((part) => part.seats ?? []).map((s) => ({ ...s, y: s.y + plan.elevation })), hall = seats.filter(inHall);
  it("has its 120 chairs, and no other room's", () => { expect(hall).toHaveLength(120); expect(seats.length).toBeGreaterThan(hall.length + 50); });
  it("turns every one of them to the screen", () => {
    for (const s of hall) {
      const dx = SCREEN_MIDDLE[0] - s.x, dz = SCREEN_MIDDLE[2] - s.z, d = Math.hypot(dx, dz), off = Math.acos((dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw)) / d);
      expect(d).toBeGreaterThan(5); expect(d).toBeLessThan(18); expect((off * 180) / Math.PI).toBeLessThan(35);
    }
  });
  it("hangs a 16:9 picture on the white, in front of it and inside its edges", () => {
    const pic = screenCorners(CONFIG.lecture.gap[1], CONFIG.lecture.aspect), all = screenCorners(CONFIG.lecture.gap[0]), wide = (c: typeof pic): number => Math.hypot(c[1][0] - c[0][0], c[1][2] - c[0][2]), tall = pic[2][1] - pic[1][1];
    expect(wide(pic) / tall).toBeCloseTo(16 / 9, 3); expect(tall).toBeCloseTo(LECTURE_HALL_134.screen.h, 3); expect(wide(pic)).toBeGreaterThan(4.5); expect(wide(pic)).toBeLessThan(wide(all));
    const s = hall[0]!, toward = (p: readonly number[]): number => Math.hypot(p[0]! - s.x, p[2]! - s.z), mid = (c: typeof pic): number[] => [(c[0][0] + c[1][0]) / 2, 0, (c[0][2] + c[1][2]) / 2];
    expect(toward(mid(pic))).toBeLessThan(toward(mid(all)));
    // lower left is on the left of somebody who looks at it
    const rx = Math.cos(s.yaw), rz = -Math.sin(s.yaw); expect((pic[1][0] - pic[0][0]) * rx + (pic[1][2] - pic[0][2]) * rz).toBeGreaterThan(4);
  });
});
