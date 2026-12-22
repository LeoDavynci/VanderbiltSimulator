import { NullEngine, Scene, VertexBuffer, type TransformNode } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { CONFIG } from "../../src/core/config";
import { play } from "../../src/player/actorCue";
import { Avatar } from "../../src/player/avatar";
import { avatarPose } from "../../src/player/avatarAnim";
import { defaultLook } from "../../src/player/character";
import { DISGUISE_IDS } from "../../src/player/disguise";
import { isSpoken, talkScene } from "../../src/player/talkScene";
import { sceneActor } from "../../src/player/sceneActor";

const stand = { mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: 0, climbT: 0 } as const;
const there = () => ({ x: 0, y: 1.6, z: 3 });

describe("talkScene", () => {
  it("says a line with a gesture for each stretch of it, and performs a line in asterisks without words", () => {
    const said = talkScene("chancellor", "Have you tried walking instead of hijacking a scooter?", there);
    expect(said.filter((c) => c.op === "talk")).toHaveLength(1);
    expect(said.filter((c) => c.op === "pose").length).toBeGreaterThan(1);
    expect(said.find((c) => c.op === "express")).toMatchObject({ mood: "skeptical" });
    expect(isSpoken("*flexes menacingly*")).toBe(false);
    const done = talkScene("mrC", "*flexes menacingly*", there);
    expect(done.some((c) => c.op === "talk")).toBe(false);
    expect(done.find((c) => c.op === "pose")).toMatchObject({ joints: CONFIG.avatar.talk.styles.mrC.action });
  });
  it("moves the arms of whoever says it", () => {
    const actor = sceneActor(new Scene(new NullEngine()), defaultLook(), { x: 0, z: 0, yaw: 0 }, () => 0), a = actor.avatar()!;
    const rest = avatarPose({ mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: 0, climbT: 0 });
    play(actor, talkScene("mrC", "Game day energy. On a Tuesday.", there))!.seek(0.5);
    a.apply(rest);
    const arm = (a.root.getDescendants(false).filter((n) => n.name === "avatarArm")[1]) as TransformNode;
    expect(arm.rotation.x).toBeLessThan(-1); // raised
  });
  it("drops a big character's chin and rounds the mouth as they speak", () => {
    for (const disguise of DISGUISE_IDS) {
      const a = new Avatar(new Scene(new NullEngine()), defaultLook(), true, disguise), body = a.meshes[0]!;
      const snapshot = (mouthOpen: number) => {
        a.apply({ ...avatarPose(stand), mouthOpen });
        a.face.express("neutral");
        a.updateFace(0);
        a.root.computeWorldMatrix(true);
        for (const n of a.root.getDescendants(false) as TransformNode[]) n.computeWorldMatrix(true);
        body.skeleton!.prepare(true);
        return Float32Array.from(body.getPositionData(true)!);
      };
      const shut = snapshot(0), open = snapshot(1);
      // Lips and teeth move on their own, so count only what rides the jaw bone.
      const jaw = body.skeleton!.bones.findIndex((bone) => bone.name === "avatar_jaw");
      const bones = body.getVerticesData(VertexBuffer.MatricesIndicesKind)!, weights = body.getVerticesData(VertexBuffer.MatricesWeightsKind)!;
      let dropped = 0;
      for (let v = 0; v < shut.length / 3; v++) if (bones[4 * v] === jaw && weights[4 * v]! > 0.5 && shut[3 * v + 1]! - open[3 * v + 1]! > 0.008) dropped++;
      expect(dropped, disguise).toBeGreaterThan(20);
    }
  });
});
