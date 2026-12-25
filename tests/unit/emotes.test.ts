import { describe, expect, it } from "vitest";
import { decodePose, encodePose, type NetPose } from "../../src/net/protocol";
import { avatarPose, type AvatarState } from "../../src/player/avatarAnim";
import { CONFIG } from "../../src/core/config";
import { NullEngine, Scene, Vector3 } from "@babylonjs/core";
import { Avatar } from "../../src/player/avatar";
import { EmoteRelease, EMOTES, WHEEL_EMOTES } from "../../src/player/emotes";
import { slicePath, wheelSlice } from "../../src/ui/emoteWheelMath";

const pose: NetPose = { x: 1, y: 2, z: 3, yaw: 0, speed: 0, vy: 0, grounded: true, slide: false, glide: false, squirrel: false, ride: 0, down: false, punch: false };
const standing: AvatarState = { mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: 0, climbT: 0 };

describe("emotes", () => {
  it("has nine on the wheel, and every one has a duration", () => {
    expect(WHEEL_EMOTES).toHaveLength(9);
    for (const emote of EMOTES) expect(CONFIG.emotes.duration[emote]).toBeGreaterThan(0);
  });

  it("sends every one over the network, keeping the codes older clients know", () => {
    const code = (emote: typeof EMOTES[number]) => new Uint8Array(encodePose({ ...pose, emote })).at(-1);
    for (const emote of EMOTES) expect(decodePose(encodePose({ ...pose, emote }))!.emote).toBe(emote);
    expect(EMOTES.map(code)).toEqual([1, 2, 3, 4, 74, 75, 76, 77, 78, 79, 80, 81]); // wire bytes older clients know, never renumber
    expect(decodePose(encodePose({ ...pose, ride: 3, fsae: true }))!.emote).toBeUndefined();
  });

  const at = (kind: typeof EMOTES[number], elapsed: number, extra: Partial<AvatarState> = {}) => avatarPose({ ...standing, ...extra, emote: { kind, elapsed } });

  it("moves the arms in opposite directions for 6-7", () => {
    const p = at("sixSeven", Math.PI / 2 / CONFIG.emotes.sixSeven.rate + Math.PI * 2 / CONFIG.emotes.sixSeven.rate);
    expect(p.elbowL).toBeGreaterThan(CONFIG.emotes.sixSeven.elbow);
    expect(p.elbowR).toBeLessThan(CONFIG.emotes.sixSeven.elbow);
  });

  it("starts and ends each one in the standing pose, without jumps in between", () => {
    const rest = avatarPose(standing);
    for (const kind of EMOTES) {
      const endless = CONFIG.emotes.duration[kind] === Infinity, sec = endless ? 10 : CONFIG.emotes.duration[kind];
      let last = at(kind, 0);
      expect(last.armR, kind).toBeCloseTo(rest.armR, 5);
      if (!endless) expect(at(kind, sec).armR, kind).toBeCloseTo(rest.armR, 5);
      for (let t = 1 / 60; t <= sec; t += 1 / 60) {
        const now = at(kind, t);
        for (const key of ["armL", "armR", "elbowL", "elbowR", "drop", "pitch"] as const) expect(Math.abs(now[key] - last[key]), `${kind} ${key} at ${t}`).toBeLessThan(0.35);
        last = now;
      }
    }
  });

  it("leaves the legs alone when seated", () => {
    const sitting = avatarPose({ ...standing, seat: "chair" });
    for (const kind of ["wave", "clap", "cheer", "point", "laugh", "sixSeven"] as const) {
      const p = at(kind, 1, { seat: "chair" });
      for (const key of ["legL", "legR", "kneeL", "kneeR", "drop"] as const) expect(p[key], `${kind} ${key}`).toBe(sitting[key]);
    }
  });

  it("settles the arms over a moment when let go, with the legs free at once", () => {
    const release = new EmoteRelease(0.2), playing = { kind: "crawl" as const, elapsed: 2 };
    release.track(playing, 1 / 60);
    const fading = release.track(undefined, 0.1)!;
    expect(fading.upperOnly).toBe(true);
    expect(fading.weight).toBeCloseTo(0.5, 5);
    expect(avatarPose({ ...standing, emote: fading }).drop).toBe(avatarPose(standing).drop);
    expect(release.track(undefined, 0.2)).toBeUndefined();
  });
});

describe.each([true, "player"] as const)("emotes on the body (%s)", (model) => {
  const a = new Avatar(new Scene(new NullEngine()), undefined, model);
  const body = (kind: typeof EMOTES[number], elapsed: number) => {
    a.apply(avatarPose({ ...standing, player: a.player, emote: { kind, elapsed } }));
    const nodes = a.root.getChildTransformNodes();
    for (const n of nodes) n.computeWorldMatrix(true);
    const wrists = nodes.filter((n) => n.name === "avatarWrist");
    // the middle of each palm, and the way it faces (toward the body at rest)
    return { palm: (i: 0 | 1) => Vector3.TransformCoordinates(new Vector3(0, -0.045, 0.004), wrists[i]!.getWorldMatrix()),
      facing: (i: 0 | 1) => Vector3.TransformNormal(new Vector3(i ? -1 : 1, 0, 0), wrists[i]!.getWorldMatrix()).normalize() };
  };

  it("claps palm on palm in front of the chest", () => {
    let gap = Infinity, facing = 0;
    const thickness = a.player ? 0.029 * CONFIG.avatar.player.handScale[0] : 0.028;
    for (let t = 0.3; t < 2.1; t += 0.005) {
      const b = body("clap", t), d = Vector3.Distance(b.palm(0), b.palm(1)) - thickness;
      if (d < gap) { gap = d; facing = Vector3.Dot(b.facing(0), b.facing(1)); expect(b.palm(0).z).toBeGreaterThan(0.25); }
    }
    expect(gap).toBeGreaterThan(-0.005);
    expect(gap).toBeLessThan(0.01);
    expect(facing).toBeLessThan(-0.6);
  });

  it("waves a forward palm and shows palms up for 6-7", () => {
    expect(body("wave", 1).facing(1).z).toBeGreaterThan(0.7);
    expect(body("sixSeven", 1).facing(1).y).toBeGreaterThan(0.7);
  });

  it("plants a flat palm on the ground on all fours", () => {
    const b = body("crawl", 2.5);
    const lowest = Math.min(b.palm(0).y, b.palm(1).y);
    expect(lowest).toBeGreaterThan(-0.01);
    expect(lowest).toBeLessThan(0.06);
    expect(Math.min(b.facing(0).y, b.facing(1).y)).toBeLessThan(-0.7);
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
