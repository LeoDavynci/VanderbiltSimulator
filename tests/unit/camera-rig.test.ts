import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { CameraFollow, followAxis, nearPlane, recenterYaw, shoulderAt } from "../../src/player/cameraRig";

const R = CONFIG.camera.rig;

describe("camera rig", () => {
  it("pushes the near plane out only for a view high in the air", () => {
    const { nearM, airNearM, airAboveM } = CONFIG.camera;
    expect(nearPlane(true, airAboveM + 1)).toBe(airNearM);
    expect(nearPlane(true, airAboveM - 1)).toBe(nearM);
    expect(nearPlane(false, 100)).toBe(nearM);
  });

  it("trails a steady mover by speed / rate, the same at any frame rate", () => {
    for (const fps of [30, 60, 144]) {
      const dt = 1 / fps;
      let cur = 0, prev = 0;
      for (let t = 0; t < 2; t += dt) { const next = prev + 10 * dt; cur = followAxis(cur, prev, next, 6, dt); prev = next; }
      expect(prev - cur).toBeCloseTo(10 / 6, 2);
    }
  });

  it("settles back on the target when it stops", () => {
    let cur = 0;
    for (let i = 0; i < 120; i++) cur = followAxis(cur, 5, 5, R.rateUp, 1 / 60);
    expect(cur).toBeCloseTo(5, 3);
  });

  it("lets the player drop low on screen falling and rise high climbing, more than it trails sideways", () => {
    const f = new CameraFollow();
    let y = 50, x = 0, p = f.follow({ x, y, z: 0 }, 1 / 60, 1);
    for (let i = 0; i < 30; i++) { y -= 15 / 60; x += 15 / 60; p = f.follow({ x, y, z: 0 }, 1 / 60, 1); }
    const below = p.y - y, behind = x - p.x; // the player is below and ahead of the point the camera looks at
    expect(below).toBeGreaterThan(1.5);
    expect(behind).toBeGreaterThan(0.5);
    expect(below).toBeGreaterThan(behind);
    for (let i = 0; i < 60; i++) { y += 15 / 60; p = f.follow({ x, y, z: 0 }, 1 / 60, 1); }
    expect(p.y).toBeLessThan(y - 1.5); // swinging up: the player is above it
  });

  it("never trails more than maxLag, and snaps on a teleport", () => {
    const f = new CameraFollow();
    f.follow({ x: 0, y: 0, z: 0 }, 1 / 60, 1);
    let y = 0, p = { x: 0, y: 0, z: 0 };
    for (let i = 0; i < 60; i++) { y -= 60 / 60; p = f.follow({ x: 0, y, z: 0 }, 1 / 60, 1); } // a 60 m/s dive
    expect(p.y - y).toBeLessThanOrEqual(R.maxLag + 1e-6);
    expect(f.follow({ x: 500, y: 0, z: 0 }, 1 / 60, 1)).toEqual({ x: 500, y: 0, z: 0 });
  });

  it("works with vectors that keep x, y and z behind getters, like the engine's", () => {
    class Vec { constructor(private _x: number, private _y: number, private _z: number) {} get x() { return this._x; } get y() { return this._y; } get z() { return this._z; } }
    const f = new CameraFollow();
    f.follow(new Vec(1, 2, 3), 0, 1);
    const p = f.follow(new Vec(1.1, 2, 3), 1 / 60, 1);
    expect([p.x, p.y, p.z].every(Number.isFinite)).toBe(true);
  });

  it("does not trail at all in first person or zoomed in (weight 0)", () => {
    const f = new CameraFollow();
    f.follow({ x: 0, y: 0, z: 0 }, 1 / 60, 0);
    expect(f.follow({ x: 0, y: -0.5, z: 0 }, 1 / 60, 0)).toEqual({ x: 0, y: -0.5, z: 0 });
  });

  it("sits off the shoulder in third person, none with the camera in the head, more while aiming", () => {
    expect(shoulderAt(0, false)).toBe(0);
    expect(shoulderAt(R.shoulderFullDist * 2, false)).toBe(R.shoulder);
    expect(shoulderAt(R.shoulderFullDist, true)).toBe(R.shoulderAim);
    expect(shoulderAt(R.shoulderFullDist, false, R.shoulderAspect / 4)).toBeCloseTo(R.shoulder / 4); // a phone held upright
    const f = new CameraFollow();
    let s = 0;
    for (let i = 0; i < 60; i++) s = f.shoulder(R.shoulder, 1 / 60);
    expect(s).toBeCloseTo(R.shoulder, 2);
  });

  it("comes in front of a wall at once and eases back out after", () => {
    const f = new CameraFollow();
    expect(f.distance(3, 1 / 60)).toBe(3);
    expect(f.distance(1, 1 / 60)).toBe(1); // straight in
    const out = f.distance(3, 1 / 60);
    expect(out).toBeGreaterThan(1);
    expect(out).toBeLessThan(1.2); // gently out
  });

  it("auto-recenters yaw behind a moving ride after mouse idle", () => {
    expect(recenterYaw(0, 1, 5, 0.1, 1 / 60)).toBe(0); // mouse moved recently
    expect(recenterYaw(0, 1, 0.5, 2, 1 / 60)).toBe(0); // ride nearly stopped
    let y = -Math.PI * 0.9;
    for (let i = 0; i < 120; i++) y = recenterYaw(y, Math.PI * 0.9, 8, 1, 1 / 60); // shortest wrap across +/-pi
    expect(Math.cos(y - Math.PI * 0.9)).toBeCloseTo(1, 2);
  });
});
