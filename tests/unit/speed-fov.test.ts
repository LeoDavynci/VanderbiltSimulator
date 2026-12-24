import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { dollyScale, smoothDamp, SpeedFov, speedFovExtra, stateFovExtra, swingCamRollRad, swingPullBack, widenedFov } from "../../src/player/speedFov";

const T = CONFIG.camera.speedFov;
const DEG = Math.PI / 180;

describe("speed field of view", () => {
  it("leaves walking alone and widens monotonically with speed up to the cap", () => {
    expect(speedFovExtra(0, T)).toBe(0);
    expect(speedFovExtra(CONFIG.student.walk, T)).toBe(0);
    let prev = 0;
    for (let v = 0; v <= 120; v += 0.25) {
      const e = speedFovExtra(v, T);
      expect(e).toBeGreaterThanOrEqual(prev - 1e-12);
      expect(e).toBeLessThan(T.maxDeg);
      prev = e;
    }
    const sprint = speedFovExtra(CONFIG.student.sprint, T), car = speedFovExtra(CONFIG.car.maxSpeed, T);
    expect(sprint).toBeGreaterThan(4);
    expect(sprint).toBeLessThan(10);
    expect(car).toBeGreaterThan(sprint * 2);
  });

  it("has no kink where it leaves walking pace", () => {
    const d = (v: number) => (speedFovExtra(v + 1e-4, T) - speedFovExtra(v, T)) / 1e-4;
    expect(d(T.startSpeed + 1e-6)).toBeLessThan(1e-2); // starts flat
    expect(Math.abs(d(T.startSpeed + 1 - 1e-5) - d(T.startSpeed + 1 + 1e-5))).toBeLessThan(1e-2); // the two pieces meet smoothly
  });

  it("never pushes past the ceiling, and never narrows below the setting", () => {
    expect(widenedFov(70, 100, T)).toBe(T.maxTotalDeg);
    expect(widenedFov(110, 20, T)).toBe(110); // a setting above the ceiling stays as chosen
    expect(widenedFov(70, 0, T)).toBe(70);
  });

  it("eases the camera in part way, so the player shrinks while the scene widens more (a gentle dolly zoom)", () => {
    expect(dollyScale(70, 70, T.dolly)).toBe(1);
    const fov = widenedFov(70, speedFovExtra(CONFIG.car.maxSpeed, T), T);
    const k = dollyScale(70, fov, T.dolly);
    expect(k).toBeLessThan(1);
    expect(k).toBeGreaterThan(0.7);
    const sceneScale = Math.tan(35 * DEG) / Math.tan((fov * DEG) / 2); // how big a far building looks now
    const playerScale = sceneScale / k; // the player at the eased camera distance
    expect(playerScale).toBeLessThan(1); // the player gets smaller in frame
    expect(playerScale).toBeGreaterThan(sceneScale); // but less than the scene does, so the background stretches away from them
    expect(dollyScale(70, 90, 1) * Math.tan(45 * DEG)).toBeCloseTo(Math.tan(35 * DEG)); // full dolly holds the size exactly
  });

  it("smoothDamp settles without overshoot", () => {
    let s = { value: 0, vel: 0 };
    let peak = 0;
    for (let i = 0; i < 300; i++) { s = smoothDamp(s.value, 10, s.vel, 0.4, 1 / 60); peak = Math.max(peak, s.value); }
    expect(peak).toBeLessThanOrEqual(10);
    expect(s.value).toBeCloseTo(10, 2);
  });

  it("ramps up smoothly while sprinting, with no frame to frame jump, and eases back on a stop", () => {
    const f = new SpeedFov(T);
    let x = 0, last = 0, maxStep = 0;
    for (let i = 0; i < 240; i++) { x += CONFIG.student.sprint / 60; const e = f.step(x, 0, 0, 1 / 60); maxStep = Math.max(maxStep, Math.abs(e - last)); last = e; }
    expect(last).toBeCloseTo(speedFovExtra(CONFIG.student.sprint, T), 1);
    expect(maxStep).toBeLessThan(0.5); // under half a degree per frame at 60 fps
    for (let i = 0; i < 240; i++) { const e = f.step(x, 0, 0, 1 / 60); maxStep = Math.max(maxStep, Math.abs(e - last)); last = e; }
    expect(last).toBeLessThan(0.05);
    expect(maxStep).toBeLessThan(0.5);
  });

  it("ignores teleports and one frame snaps after a reset", () => {
    const f = new SpeedFov(T);
    f.step(0, 0, 0, 1 / 60);
    f.step(500, 0, 0, 1 / 60); // a map teleport
    expect(f.measured).toBe(0);
    f.reset();
    f.step(2, 0, 0, 1 / 60); // a door threshold snap right after
    expect(f.measured).toBe(0);
  });

  it("stays steady when frame times jitter", () => {
    const f = new SpeedFov(T);
    let x = 0, t = 0, last = 0, maxStep = 0;
    for (let i = 0; i < 600; i++) {
      const dt = i % 7 === 0 ? 1 / 20 : i % 3 === 0 ? 1 / 144 : 1 / 60; // hitches and fast frames mixed
      x += 20 * dt; t += dt;
      const e = f.step(x, 0, 0, dt);
      if (t > 1.5) maxStep = Math.max(maxStep, Math.abs(e - last));
      last = e;
    }
    expect(maxStep).toBeLessThan(0.2); // once at speed it holds still despite uneven frames
  });

  it("fades out smoothly when the gain drops (binocular zoom, setting off)", () => {
    const f = new SpeedFov(T);
    let x = 0, last = 0;
    for (let i = 0; i < 180; i++) { x += 30 / 60; last = f.step(x, 0, 0, 1 / 60); }
    const start = last;
    let maxStep = 0;
    for (let i = 0; i < 180; i++) { x += 30 / 60; const e = f.step(x, 0, 0, 1 / 60, 0); maxStep = Math.max(maxStep, Math.abs(e - last)); last = e; }
    expect(start).toBeGreaterThan(10);
    expect(last).toBeLessThan(0.1);
    expect(maxStep).toBeLessThan(0.5);
  });

  it("widens FOV for swing speed, dive speed, and release kick, respecting reduceMotion", () => {
    const low = stateFovExtra({ swinging: true, diving: false, speed: 5, fallSpeed: 0, releaseAge: Infinity, reduceMotion: false });
    const fast = stateFovExtra({ swinging: true, diving: false, speed: 35, fallSpeed: 0, releaseAge: Infinity, reduceMotion: false });
    const dive = stateFovExtra({ swinging: false, diving: true, speed: 40, fallSpeed: 40, releaseAge: Infinity, reduceMotion: false });
    const kick = stateFovExtra({ swinging: false, diving: false, speed: 20, fallSpeed: 0, releaseAge: 0.05, reduceMotion: false });
    const calm = stateFovExtra({ swinging: false, diving: false, speed: 20, fallSpeed: 0, releaseAge: 0.05, reduceMotion: true });
    expect(low).toBe(0);
    expect(fast).toBeGreaterThan(10);
    expect(dive).toBeGreaterThan(15);
    expect(kick).toBeGreaterThan(4);
    expect(calm).toBe(0);
  });

  it("tilts camera roll toward the anchor, pulls back on fast swings, and triggers speed lines only above threshold", () => {
    expect(swingCamRollRad(true, -1, 35, false)).toBeGreaterThan(0.02);
    expect(swingCamRollRad(true, 1, 35, false)).toBeLessThan(-0.02);
    expect(swingCamRollRad(true, -1, 35, true)).toBe(0);
    expect(swingPullBack(true, 35)).toBeGreaterThan(0.5);
    expect(swingPullBack(false, 35)).toBe(0);
  });
});
