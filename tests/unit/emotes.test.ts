import { describe, expect, it } from "vitest";
import { decodePose, encodePose, type NetPose } from "../../src/net/protocol";
import { avatarPose, type AvatarState } from "../../src/player/avatarAnim";
import { CONFIG } from "../../src/core/config";
import { EMOTES } from "../../src/player/emotes";
import { slicePath, wheelSlice } from "../../src/ui/emoteWheelMath";

const pose: NetPose = { x: 1, y: 2, z: 3, yaw: 0, speed: 0, vy: 0, grounded: true, slide: false, glide: false, squirrel: false, ride: 0, down: false, punch: false };
const standing: AvatarState = { mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: 0, climbT: 0 };

describe("emotes", () => {
  it("has eight, each with a duration", () => {
    expect(EMOTES).toHaveLength(8);
    for (const emote of EMOTES) expect(CONFIG.emotes.duration[emote]).toBeGreaterThan(0);
  });

  it("sends every one over the network, keeping the codes older clients know", () => {
    const code = (emote: typeof EMOTES[number]) => new Uint8Array(encodePose({ ...pose, emote })).at(-1);
    for (const emote of EMOTES) expect(decodePose(encodePose({ ...pose, emote }))!.emote).toBe(emote);
    expect(EMOTES.map(code)).toEqual([1, 2, 3, 4, 74, 75, 76, 77]); // wire bytes older clients know, never renumber
    expect(decodePose(encodePose({ ...pose, ride: 3, fsae: true }))!.emote).toBeUndefined();
  });

  it("moves the arms in opposite directions for 6-7", () => {
    const at = avatarPose({ ...standing, emote: { kind: "sixSeven", elapsed: Math.PI / 2 / CONFIG.emotes.sixSeven.rate + Math.PI * 2 / CONFIG.emotes.sixSeven.rate } });
    expect(at.elbowL).toBeGreaterThan(CONFIG.emotes.sixSeven.elbow);
    expect(at.elbowR).toBeLessThan(CONFIG.emotes.sixSeven.elbow);
  });

  it("gets down on all fours with the hands and knees under the body", () => {
    const p = avatarPose({ ...standing, emote: { kind: "crawl", elapsed: 2 } });
    expect(p.pitch).toBeGreaterThan(1.1);
    expect(p.drop).toBeLessThan(-0.3);
    expect(p.kneeL).toBeGreaterThan(1.4);
  });
});

describe("emote wheel", () => {
  it("picks the slice the pointer is over, clockwise from the top", () => {
    expect(wheelSlice(0, -50, 8, 18)).toBe(0);
    expect(wheelSlice(35, -35, 8, 18)).toBe(1);
    expect(wheelSlice(50, 0, 8, 18)).toBe(2);
    expect(wheelSlice(0, 50, 8, 18)).toBe(4);
    expect(wheelSlice(-50, 0, 8, 18)).toBe(6);
    expect(wheelSlice(-35, -35, 8, 18)).toBe(7);
    expect(wheelSlice(3, 3, 8, 18)).toBe(-1);
  });

  it("draws ring slices that leave the middle open", () => {
    expect(slicePath(0, 8, 78, 160, 0)).toMatch(/^M .* A 160 160 .* A 78 78 /);
  });
});
