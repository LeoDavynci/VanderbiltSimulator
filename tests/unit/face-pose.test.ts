import { NullEngine, Scene, Vector3, VertexBuffer } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { Avatar } from "../../src/player/avatar";
import { defaultLook } from "../../src/player/character";
import { DISGUISE_IDS } from "../../src/player/disguise";
import { blinkAt, FACE_REST, FaceState, mouthAt, speechBeats } from "../../src/player/facePose";

const V = CONFIG.audio.voice;

describe("face state", () => {
  it("blinks once per period, at a different moment for each seed", () => {
    const shut = (seed: number) => Array.from({ length: 2000 }, (_, i) => i * 0.005).filter((t) => blinkAt(t, seed) > 0.9);
    const a = shut(1);
    expect(a.length).toBeGreaterThan(0);
    expect(a.length).toBeLessThan(100); // shut for well under a tenth of the time
    expect(shut(2)[0]).not.toBe(a[0]);
  });
  it("turns text into one beat per syllable, with the mouth closed between and after", () => {
    const { beats, sec } = speechBeats("Go see it. Now!");
    expect(beats).toHaveLength(4);
    expect(mouthAt(beats, beats[0]!.sec / 2).open).toBeGreaterThan(0.5);
    expect(mouthAt(beats, sec).open).toBe(0);
    expect(speechBeats("a ".repeat(500)).sec).toBeLessThanOrEqual(V.maxSec);
  });
  it("stays still when idle, acts while talking and returns to rest", () => {
    const f = new FaceState(3);
    for (let t = 0; t < 10; t += 0.05) expect(f.step(0.05, FACE_REST)).toEqual(FACE_REST);
    const sec = f.talk("hello there");
    f.express("annoyed", 1, sec);
    const mid = f.step(speechBeats("hello there").beats[0]!.sec / 2, FACE_REST);
    expect(mid.mouthOpen).toBeGreaterThan(0);
    expect(mid.browInner).toBeLessThan(0);
    expect(f.step(sec + 1, FACE_REST)).toEqual(FACE_REST);
  });
});

describe("face on the body", () => {
  /** Lowest point of the vertices that follow any joint with this name, after the face is posed. */
  const lowest = (a: Avatar, name: string): number => {
    const body = a.meshes[0]!, skeleton = body.skeleton!;
    for (const n of a.root.getChildTransformNodes()) n.computeWorldMatrix(true);
    skeleton.prepare(true);
    const at = body.getPositionData(true)!, joints = body.getVerticesData(VertexBuffer.MatricesIndicesKind)!, weights = body.getVerticesData(VertexBuffer.MatricesWeightsKind)!;
    let low = Infinity;
    for (let v = 0; v < at.length / 3; v++) {
      if ([0, 1, 2, 3].some((k) => weights[v * 4 + k]! > 0.4 && skeleton.bones[joints[v * 4 + k]!]!.name === name)) low = Math.min(low, Vector3.FromArray(at, v * 3).y);
    }
    return low;
  };
  it("drops the lower lip to talk, for students and both special characters", () => {
    for (const disguise of [null, ...DISGUISE_IDS]) {
      const a = new Avatar(new Scene(new NullEngine()), defaultLook(), true, disguise);
      const closed = lowest(a, "avatar_lip");
      expect(Number.isFinite(closed), String(disguise)).toBe(true);
      expect(a.root.getChildTransformNodes().find((n) => n.name === "avatar_mouth")!.scaling.y, String(disguise)).toBeLessThan(0.01);
      a.face.express("surprised");
      a.updateFace(0.016);
      expect(lowest(a, "avatar_lip"), String(disguise)).toBeLessThan(closed - 0.004);
      a.face.clear();
      a.updateFace(0.016);
      expect(lowest(a, "avatar_lip"), String(disguise)).toBeCloseTo(closed, 5);
    }
  });
  it("stops animating once disposed", () => {
    const scene = new Scene(new NullEngine());
    const ticking = () => scene.onBeforeRenderObservable.observers.filter((o) => !o._willBeUnregistered && String(o.callback).includes("updateFace")).length;
    const a = new Avatar(scene);
    expect(ticking()).toBe(1);
    a.dispose();
    expect(ticking()).toBe(0);
  });
});
