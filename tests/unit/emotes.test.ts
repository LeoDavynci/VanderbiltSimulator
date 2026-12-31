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
  it("has ten on the wheel, no repeats, and every one has a duration", () => {
    expect(new Set(WHEEL_EMOTES).size).toBe(10);
    for (const emote of EMOTES) expect(CONFIG.emotes.duration[emote]).toBeGreaterThan(0);
  });

  it("sends every one over the network, keeping the codes older clients know", () => {
    const code = (emote: typeof EMOTES[number]) => new Uint8Array(encodePose({ ...pose, emote })).at(-1);
    for (const emote of EMOTES) expect(decodePose(encodePose({ ...pose, emote }))!.emote).toBe(emote);
    expect(EMOTES.map(code)).toEqual([1, 2, 3, 4, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87]); // wire bytes older clients know, never renumber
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
    for (const kind of ["wave", "clap", "tongue", "cheer", "point", "laugh", "sixSeven"] as const) {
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

  it("threads alternating hands behind the hips and passes both in front between sides", () => {
    const pass = (beat: number) => body("floss", CONFIG.emotes.floss.cycle * (1 + beat / 6));
    const right = pass(1);
    expect(right.palm(1).z).toBeLessThan(-0.14);
    expect(right.palm(0).z).toBeGreaterThan(0.14);
    const front = pass(2.5);
    for (const side of [0, 1] as const) expect(front.palm(side).z).toBeGreaterThan(0.2);
    const left = pass(4);
    expect(left.palm(0).z).toBeLessThan(-0.14);
    expect(left.palm(1).z).toBeGreaterThan(0.14);
  });

  it("pivots the windmill on the upper back with wide, alternating kicks", () => {
    const nodes = a.root.getChildTransformNodes();
    const feet = nodes.filter(n => n.name === "avatarFoot");
    const shoulders = nodes.filter(n => n.name === "avatarArm");
    const w = CONFIG.emotes.windmill;
    body("breakdance", w.entry * 0.55);
    const hands = nodes.filter(n => n.name === "avatarHand");
    expect(hands[1]!.getAbsolutePosition().y).toBeLessThan(0.065);
    expect(hands[0]!.getAbsolutePosition().y).toBeGreaterThan(0.9);
    let min = Infinity, max = -Infinity, turns = 0, previous = 0;
    for (let i = 0; i <= 120; i++) {
      body("breakdance", w.entry + (CONFIG.emotes.duration.breakdance - 2 * w.entry) * i / 120);
      const [l, r] = feet.map(n => n.getAbsolutePosition()) as [Vector3, Vector3];
      const yaw = Math.atan2(l.z - r.z, r.x - l.x);
      if (i) turns += Math.atan2(Math.sin(yaw - previous), Math.cos(yaw - previous));
      previous = yaw;
      min = Math.min(min, l.y - r.y);
      max = Math.max(max, l.y - r.y);
      expect(Vector3.Distance(l, r)).toBeGreaterThan(1.3);
      expect(Math.min(...shoulders.map(n => n.getAbsolutePosition().y))).toBeLessThan(0.16);
    }
    expect(turns / (Math.PI * 2)).toBeCloseTo(w.turns);
    expect(min).toBeLessThan(-0.85);
    expect(max).toBeGreaterThan(0.85);
  });

  it("alternates Griddy heel taps and brings both palms up to the face", () => {
    const step = CONFIG.emotes.griddy.step;
    const feet = a.root.getChildTransformNodes().filter(n => n.name === "avatarFoot");
    for (const beat of [2, 3]) {
      body("griddy", step * beat);
      expect(feet[beat % 2]!.getAbsolutePosition().z).toBeGreaterThan(0.25);
      expect(feet[1 - beat % 2]!.getAbsolutePosition().z).toBeLessThan(0.05);
    }
    const hands = body("griddy", step * 6.5);
    const head = a.root.getChildTransformNodes().find(n => n.name === "avatarHead")!.getAbsolutePosition();
    for (const side of [0, 1] as const) {
      const offset = hands.palm(side).subtract(head);
      expect(Math.abs(offset.x)).toBeLessThan(0.15);
      expect(offset.y).toBeGreaterThan(0.08);
      expect(offset.z).toBeGreaterThan(0.05);
    }
  });

  it("touches thumb to index and fans the other three fingers above each eye", () => {
    body("griddy", CONFIG.emotes.griddy.step * 6.5);
    const nodes = a.root.getChildTransformNodes();
    for (const side of [0, 1] as const) {
      const eye = nodes.filter(n => n.name === "avatar_eye")[side]!.getAbsolutePosition();
      const tip = (name: string, length: number) => Vector3.TransformCoordinates(new Vector3(0, -length, 0),
        nodes.filter(n => n.name === "avatar_" + name + "Tip")[side]!.getWorldMatrix());
      const index = tip("index", 0.032);
      expect(Vector3.Distance(index, tip("thumb", 0.028))).toBeLessThan(0.015);
      expect(Math.abs(index.y - eye.y)).toBeLessThan(0.04);
      expect(index.z).toBeGreaterThan(eye.z);
      const fingers = [tip("middle", 0.035), tip("ring", 0.031), tip("pinky", 0.024)];
      for (const finger of fingers) expect(finger.y).toBeGreaterThan(eye.y + 0.035);
      expect(Math.abs(fingers[0]!.x - fingers[2]!.x)).toBeGreaterThan(0.05);
    }
  });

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

  it("whips the tongue to both sides at full speed, eased or not, then puts it away", () => {
    const tongue = () => a.root.getChildMeshes().find((m) => m.name === "avatarTongue"), angles: number[] = [], turns: number[] = [];
    const neck = a.root.getChildTransformNodes().find((n) => n.name === "avatarNeck")!;
    for (let t = 0, dt = 1 / 60; t < CONFIG.emotes.duration.tongue; t += dt) {
      a.apply(avatarPose({ ...standing, player: a.player, emote: { kind: "tongue", elapsed: t } }), dt);
      a.updateFace(dt);
      if (t < CONFIG.emotes.tongue.outAt) expect(tongue()?.isEnabled() ?? false).toBe(false);
      else { angles.push(tongue()?.rotation.z ?? 0); turns.push(neck.rotation.y); }
    }
    const swing = CONFIG.avatar.face.tongueSwing;
    expect(Math.max(...angles)).toBeGreaterThan(swing * 0.9);
    expect(Math.min(...angles)).toBeLessThan(-swing * 0.9);
    expect(Math.max(...turns)).toBeGreaterThan(0.2); // the head shakes too
    expect(Math.min(...turns)).toBeLessThan(-0.2);
    a.apply(avatarPose(standing));
    a.updateFace(1 / 60);
    expect(tongue()!.isEnabled()).toBe(false);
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

describe.each([true, "player"] as const)("the scuba dance on the body (%s)", (model) => {
  const a = new Avatar(new Scene(new NullEngine()), undefined, model), S = CONFIG.emotes.scuba, D = CONFIG.emotes.duration.scuba;
  const nodes = a.root.getChildTransformNodes(), named = (name: string) => nodes.filter((n) => n.name === name);
  const [head] = named("avatarHead"), wrists = named("avatarWrist"), ankles = named("avatarFoot");
  const frames = Array.from({ length: Math.round(D * 60) + 1 }, (_, i) => {
    a.apply(avatarPose({ ...standing, player: a.player, emote: { kind: "scuba", elapsed: i / 60 } }));
    for (const n of nodes) n.computeWorldMatrix(true);
    return { t: i / 60, head: head!.getAbsolutePosition().clone(), feet: ankles.map((n) => n.getAbsolutePosition().clone()),
      mouth: Vector3.TransformCoordinates(new Vector3(0, 0.13, 0.1), head!.getWorldMatrix()),
      hand: Vector3.TransformCoordinates(new Vector3(0.014, -0.075, 0.004), wrists[0]!.getWorldMatrix()), // where the left palm meets the fingers
      fan: Vector3.TransformCoordinates(new Vector3(0, -0.09, 0), wrists[1]!.getWorldMatrix()) };
  });
  const dancing = frames.filter((f) => f.t > 0.6 && f.t < D - 0.6);

  it("keeps the left hand on the mouth and the head in place while the right hand waves beside it", () => {
    for (const f of dancing) {
      expect(Math.hypot(f.hand.x - f.mouth.x, f.hand.y - f.mouth.y), `beside the mouth at ${f.t}`).toBeLessThan(0.035);
      expect(f.hand.z - f.mouth.z, `in front at ${f.t}`).toBeGreaterThan(0.01);
      expect(f.hand.z - f.mouth.z, `in front at ${f.t}`).toBeLessThan(0.07);
      expect(Math.abs(f.head.x)).toBeLessThan(0.04);
      expect(f.fan.x - f.mouth.x).toBeGreaterThan(0.1);
    }
  });

  it("never slides or sinks a foot: one moves only while it is off the ground", () => {
    const ground = CONFIG.riderBody.ankle;
    frames.slice(1).forEach((f, i) => f.feet.forEach((now, side) => {
      const before = frames[i]!.feet[side]!, moved = Math.hypot(now.x - before.x, now.z - before.z), up = Math.max(now.y, before.y) - ground;
      expect(now.y, `foot ${side} at ${f.t}`).toBeGreaterThan(ground - 0.006);
      if (up < 0.004) expect(moved, `foot ${side} at ${f.t}`).toBeLessThan(0.006);
    }));
    for (const side of [0, 1] as const) {
      const steps = dancing.filter((f, i) => i > 0 && f.feet[side]!.y > ground + S.lift * 0.5 && dancing[i - 1]!.feet[side]!.y <= ground + S.lift * 0.5);
      expect(steps.length).toBeGreaterThanOrEqual(4); // in and out again, each loop
    }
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
