import { NullEngine, Scene, type TransformNode } from "@babylonjs/core";
import { describe, expect, it } from "vitest";
import { play, sampleCues, type ActorCue, type ActorRef } from "../../src/player/actorCue";
import { Avatar } from "../../src/player/avatar";
import { avatarPose, type AvatarState } from "../../src/player/avatarAnim";
import { defaultLook } from "../../src/player/character";
import { sceneActor } from "../../src/player/sceneActor";

const stand: AvatarState = { mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: 0, climbT: 0 };
const scene = () => new Scene(new NullEngine());
const make = (s = scene(), at = { x: 0, z: 0, yaw: 0 }, clear?: (x: number, z: number) => boolean) => sceneActor(s, defaultLook(), at, () => 0, clear);
const node = (a: Avatar, name: string) => (a.root.getDescendants(false) as TransformNode[]).find((n) => n.name === name)!;
const draw = (a: Avatar) => a.apply(avatarPose(stand));
const tick = (s: Scene) => s.onBeforeRenderObservable.notifyObservers(s);
const beside = () => ({ x: 2, y: 1.6, z: 0 });
const line = "Is this the line for the other line?";

describe("sampleCues", () => {
  const cues: ActorCue[] = [{ at: 0, duration: 4, op: "express", mood: "happy" }, { at: 1, duration: 1, op: "express", mood: "sad" }, { at: 1, duration: 2, op: "move", path: [[0, 0], [1, 0]] }];
  it("gives each channel to the latest cue still running", () => {
    expect(sampleCues(cues, 0.5).express).toBe(cues[0]);
    expect(sampleCues(cues, 1.5).express).toBe(cues[1]);
    expect(sampleCues(cues, 2.5).express).toBe(cues[0]); // back to the one underneath
    expect(sampleCues(cues, 4).express).toBeUndefined();
    expect(sampleCues(cues, 9).move).toBe(cues[2]); // a walk that has ended still says where they got to
    expect(sampleCues(cues, 1.5)).toEqual(sampleCues(cues, 1.5));
  });
});

describe("playing cues", () => {
  it("turns the head and eyes to the listener, speaks once, and hands the character back", () => {
    const actor = make(), a = actor.avatar()!, said: string[] = [], ends: boolean[] = [];
    const p = play(actor, [{ at: 0, duration: 3, op: "lookAt", target: beside }, { at: 0.5, duration: 2, op: "talk", text: line }], { onTalk: (t) => said.push(t), onEnd: (d) => ends.push(d) })!;
    p.seek(1); p.seek(1.5); draw(a);
    expect(node(a, "avatarHead").rotation.y).toBeGreaterThan(0.5); // toward +x
    expect(node(a, "avatarNeck").rotation.y).toBeGreaterThan(0.2);
    expect(said).toEqual([line]);
    expect(play(actor, [])).toBeNull(); // already acting
    p.seek(3); draw(a);
    expect(ends).toEqual([true]);
    expect(a.acting).toBeNull();
    expect(node(a, "avatarHead").rotation.y).toBeCloseTo(0, 5);
  });
  it("cancels when interrupted, when the other leaves, and when the character goes or is rebuilt", () => {
    const actor = make(), a = actor.avatar()!, wave: ActorCue[] = [{ at: 0, duration: 2, op: "pose", clip: "wave" }];
    const p = play(actor, wave)!;
    p.seek(1); draw(a);
    const arm = a.root.getDescendants(false).filter((n) => n.name === "avatarArm")[1] as TransformNode;
    expect(Math.abs(arm.rotation.x) + Math.abs(arm.rotation.z)).toBeGreaterThan(1);
    p.cancel();
    expect(p.playing).toBe(false);
    expect(a.acting).toBeNull();

    let there: { x: number; y: number; z: number } | null = beside();
    const q = play(actor, [{ at: 0, duration: 3, op: "lookAt", target: () => there }])!;
    there = null; q.advance(0.1);
    expect(q.playing).toBe(false);

    let busy = false, body: Avatar | null = a;
    const ref: ActorRef = { avatar: () => body, busy: () => busy };
    for (const interrupt of [() => { busy = true; }, () => { body = new Avatar(a.root.getScene()); }, () => { body = null; }]) {
      busy = false; body = a;
      const r = play(ref, wave)!;
      interrupt(); r.advance(0.1);
      expect(r.playing).toBe(false);
      expect(a.acting).toBeNull();
    }
    expect(play(ref, wave)).toBeNull(); // nobody there
  });
  it("walks only owners that can, arrives on a skip, and stays put when blocked", () => {
    const walk: ActorCue[] = [{ at: 0, duration: 2, op: "move", path: [[0, 0], [0, 4]] }];
    const free = make(), p = play(free, walk)!;
    p.seek(1);
    tick(free.avatar()!.root.getScene());
    expect(free.avatar()!.root.position.z).toBeCloseTo(2, 5);
    p.seek(99);
    expect(p.playing).toBe(false);

    const s = scene(), walled = make(s, undefined, (_, z) => z < 2.5), q = play(walled, walk)!;
    for (const t of [0.5, 1, 1.5, 2]) q.seek(t);
    tick(s);
    expect(walled.avatar()!.root.position.z).toBeCloseTo(2, 5); // the last spot that was clear, and no jump past the wall
    expect(play({ avatar: () => new Avatar(scene()) }, walk)).toBeNull();
  });
});
