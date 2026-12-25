// The lecture in Featheringill 134: when it runs, how loud it is, and that every chair in the hall looks at the screen.
import { describe, expect, it } from "vitest";
import { buildPlanInterior } from "../../src/world/planInterior";
import { PROFESSOR_ROSTER } from "../../shared/professorRoster";
import { LECTURES, type LiveLecture, type VideoLecture } from "../../shared/lectures";
import { CONFIG } from "../../src/core/config";
import { boardSpot, inRoom, lectureRuns, lectureStep, lectureVolume, near, NOT_WATCHING, stepVolume, wallCorners, wallMiddle, type LectureEvent, type Watching } from "../../src/props/lecture";
import { chalkAt, momentAt, timetable } from "../../src/props/liveClass";

const after = (...events: LectureEvent[]): Watching => events.reduce(lectureStep, NOT_WATCHING);

describe("the lecture", () => {
  it("asks for the video when somebody sits down, not before", () => {
    expect(NOT_WATCHING.clip).toBe("none"); expect(after("hold", "release", "stand", "toggle", "play").clip).toBe("none");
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
    expect((["stand", "sit", "toggle", "toggle", "play", "loaded"] as const).reduce<Watching>(lectureStep, missing).clip).toBe("missing");
    expect(lectureStep(missing, "leave")).toEqual(NOT_WATCHING); expect(after("sit", "failed", "leave", "sit").clip).toBe("loading");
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

const video = LECTURES.find((q): q is VideoLecture => q.format === "video")!, live = LECTURES.find((q): q is LiveLecture => q.format === "live")!;
const seatsOf = ({ plan }: Pick<VideoLecture, "plan">) => { const built = buildPlanInterior(plan); return [built, ...(built.storeys ?? [])].flatMap((part) => part.seats ?? []).map((s) => ({ ...s, y: s.y + plan.elevation })); };
const degreesOff = (s: { x: number; z: number; yaw: number }, [x, , z]: readonly [number, number, number]): number => { const dx = x - s.x, dz = z - s.z; return (Math.acos((dx * Math.sin(s.yaw) + dz * Math.cos(s.yaw)) / Math.hypot(dx, dz)) * 180) / Math.PI; };

describe("Featheringill 134", () => {
  const seats = seatsOf(video), hall = seats.filter((s) => inRoom(video, s)), middle = wallMiddle(video.plan, video.screen);
  it("has its 120 chairs, and no other room's", () => { expect(hall).toHaveLength(120); expect(seats.length).toBeGreaterThan(hall.length + 50); });
  it("turns every one of them to the screen", () => {
    for (const s of hall) { const d = Math.hypot(middle[0] - s.x, middle[2] - s.z); expect(d).toBeGreaterThan(5); expect(d).toBeLessThan(18); expect(degreesOff(s, middle)).toBeLessThan(35); }
  });
  it("hangs a 16:9 picture on the white, in front of it and inside its edges", () => {
    const pic = wallCorners(video.plan, video.screen, CONFIG.lecture.gap[1], video.aspect), all = wallCorners(video.plan, video.screen, CONFIG.lecture.gap[0]), wide = (c: typeof pic): number => Math.hypot(c[1][0] - c[0][0], c[1][2] - c[0][2]), tall = pic[2][1] - pic[1][1];
    expect(wide(pic) / tall).toBeCloseTo(16 / 9, 3); expect(tall).toBeCloseTo(video.screen.h, 3); expect(wide(pic)).toBeGreaterThan(4.5); expect(wide(pic)).toBeLessThan(wide(all));
    const s = hall[0]!, toward = (p: readonly number[]): number => Math.hypot(p[0]! - s.x, p[2]! - s.z), mid = (c: typeof pic): number[] => [(c[0][0] + c[1][0]) / 2, 0, (c[0][2] + c[1][2]) / 2];
    expect(toward(mid(pic))).toBeLessThan(toward(mid(all)));
    const rx = Math.cos(s.yaw), rz = -Math.sin(s.yaw); expect((pic[1][0] - pic[0][0]) * rx + (pic[1][2] - pic[0][2]) * rz).toBeGreaterThan(4); // lower left is on the left of somebody who looks at it
  });
});

describe("the class in Featheringill 136", () => {
  const plan = timetable(live), at = (t: number) => momentAt(plan, t, live.board.h), every = Array.from({ length: Math.ceil(plan.sec * 5) }, (_, i) => i / 5), C = CONFIG.liveClass;
  it("lasts a few minutes and starts over with a clean board", () => {
    expect(plan.sec).toBeGreaterThan(90); expect(plan.sec).toBeLessThan(600); expect(plan.chalk).toHaveLength(live.steps.flatMap((s) => s.chalk ?? []).length);
    expect(at(0)).toMatchObject({ done: 0, part: 0, wiped: 0 }); expect(at(plan.sec - 0.1).wiped).toBe(1); expect(at(plan.sec + 3)).toEqual(at(3)); expect(at(-1)).toEqual(at(plan.sec - 1));
  });
  it("fills the board line by line, never backwards", () => {
    let last = 0;
    for (const t of every) { const now = at(t), sum = now.done + now.part; expect(sum).toBeGreaterThanOrEqual(last - 1e-6); last = sum; if (now.wiped > 0) break; }
    expect(last).toBe(plan.chalk.length);
  });
  it("says every line, long enough to read, and turns to the room for it", () => {
    const heard = new Map<string, number>();
    for (const t of every) { const now = at(t); if (now.line) { heard.set(now.line.text, (heard.get(now.line.text) ?? 0) + 0.2); expect(now.face).toBe("class"); } if (now.reach !== null) { expect(now.face).toBe("board"); expect(now.line).toBeNull(); } }
    expect([...heard.keys()]).toEqual(live.steps.flatMap((s) => [...s.say])); for (const [text, sec] of heard) expect(sec, text).toBeGreaterThan(text.length / 25);
  });
  it("walks without jumps, on the clear floor between the board and the podium's front", () => {
    let was = at(0);
    for (const t of every.slice(1)) { const now = at(t); expect(Math.hypot((now.x - was.x) * plan.wide, now.off - was.off), `at ${t}`).toBeLessThan(0.35); expect(now.x).toBeGreaterThanOrEqual(0); expect(now.x).toBeLessThanOrEqual(1); expect(now.off).toBeGreaterThan(0.4); expect(now.off).toBeLessThan(1.3); was = now; }
  });
  it("writes inside the board, where an arm can reach", () => {
    for (const c of plan.chalk) for (const part of [0, 0.5, 1]) { const [x, y] = chalkAt(c, part, plan.wide, live.board.h); expect(x).toBeGreaterThan(0.02); expect(x).toBeLessThan(0.985); expect(y).toBeGreaterThan(0.2); expect(y).toBeLessThan(0.97); expect(live.board.y + (1 - y) * live.board.h).toBeLessThan(2.75); }
  });
  it("has chairs that look at the board, and stands in front of it", () => {
    const middle = wallMiddle(live.plan, live.board), seats = seatsOf(live).filter((s) => near(live, s, 10) && degreesOff(s, middle) < 60 && Math.abs(s.y - live.plan.elevation) < 0.2);
    expect(seats.length).toBeGreaterThan(20);
    const [x, , z] = boardSpot(live, 0.5, C.talkOff), s = seats[0]!; expect(Math.hypot(x - s.x, z - s.z)).toBeLessThan(Math.hypot(middle[0] - s.x, middle[2] - s.z));
  });
  it("is taught by nobody real", () => { expect(PROFESSOR_ROSTER.some((p) => live.professor.toLowerCase().includes(p.displayName.toLowerCase()) || p.displayName.toLowerCase().includes("chalkwell"))).toBe(false); });
});
