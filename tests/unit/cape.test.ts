import { NullEngine, Scene } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Avatar } from "../../src/player/avatar";
import { avatarPose, type AvatarState } from "../../src/player/avatarAnim";
import { capePoint } from "../../src/player/cape";

const A = CONFIG.emotes.aura;
const pose = (elapsed: number, weight = 1) => avatarPose({ mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: 0, climbT: 0,
  emote: { kind: "aura", elapsed, weight } } satisfies AvatarState);

describe("cape", () => {
  it("streams out past the left shoulder and hangs to the calves on the right", () => {
    for (let t = 0; t < 20; t += 0.1) {
      const [x, y, z] = capePoint(1, 1, t, 1), hem = capePoint(0, 1, t, 1);
      expect(x).toBeLessThan(-1.2);
      expect(y).toBeGreaterThan(-0.4); // the corner is lifted, near the height of the chest or above
      expect(z).toBeLessThan(0.1);
      expect(1.1 + hem[1]).toBeGreaterThan(0.2); // the chest joint is 1.1 m up
      expect(1.1 + hem[1]).toBeLessThan(0.65);
    }
  });

  it("moves without jumps, however long it is held", () => {
    for (const from of [0, 3600]) for (let t = from; t < from + 5; t += 1 / 60) {
      const a = capePoint(1, 1, t, 1), b = capePoint(1, 1, t + 1 / 60, 1);
      expect(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])).toBeLessThan(0.05);
    }
  });

  it("bursts out at capeAt, stays out, and goes back in as the emote lets go", () => {
    expect(pose(A.capeAt).cape).toBe(0);
    expect(pose(A.capeAt + A.burstSec).cape).toBeCloseTo(1, 5);
    expect(pose(3600).cape).toBeCloseTo(1, 5);
    expect(pose(3600, 0.5).cape).toBeCloseTo(0.5, 5);
  });

  it("is made the first time it is needed, hidden when not, and goes with the avatar", () => {
    const scene = new Scene(new NullEngine()), a = new Avatar(scene, undefined, "player"), before = a.meshes, cape = () => scene.getMeshByName("avatarCape");
    a.apply(pose(0));
    expect(cape()).toBeNull();
    a.apply(pose(3));
    expect(cape()!.isEnabled()).toBe(true);
    expect(a.meshes).not.toBe(before); // a new list, so the shadow casters are read again
    expect(a.meshes).toContain(cape());
    a.setHeadless(true);
    a.apply(pose(3));
    expect(cape()!.isEnabled()).toBe(false);
    a.setHeadless(false);
    a.apply(pose(0));
    expect(cape()!.isEnabled()).toBe(false);
    a.dispose();
    expect(cape()).toBeNull();
  });
});
