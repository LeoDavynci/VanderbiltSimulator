// A character placed for a scene, such as a quest giver: stands where put, breathes, and walks only when a cue says so.
import type { Scene } from "@babylonjs/core";
import type { ActorRef } from "./actorCue";
import { Avatar } from "./avatar";
import { avatarPose, strideLen, advancePhase } from "./avatarAnim";
import type { Look } from "./character";

export interface SceneActor extends ActorRef {
  walk(x: number, z: number, yaw: number): boolean;
  dispose(): void;
}

/** clear says whether someone may stand at a spot; give it the world's collision test when the actor is going to walk. */
export function sceneActor(scene: Scene, look: Look, at: { x: number; z: number; yaw: number }, heightAt: (x: number, z: number) => number,
  clear: (x: number, z: number) => boolean = () => true): SceneActor {
  let avatar: Avatar | null = new Avatar(scene, look);
  const spot = { ...at };
  let time = 0, phase = 0, moved = 0;
  const draw = (dt: number): void => {
    if (!avatar) return;
    time += dt;
    const speed = dt > 0 ? moved / dt : 0, stride = strideLen(speed);
    moved = 0;
    phase = advancePhase(phase, speed, dt, stride);
    avatar.place(spot.x, heightAt(spot.x, spot.z), spot.z, spot.yaw);
    avatar.apply(avatarPose({ mode: "walk", speed, grounded: true, vy: 0, slide: false, ride: null, phase, time, climbT: 0, stride, scale: avatar.restScale }), speed > 0.1 ? 0 : dt);
  };
  const observer = scene.onBeforeRenderObservable.add(() => draw(scene.getEngine().getDeltaTime() / 1000));
  draw(0);
  return {
    avatar: () => avatar,
    walk(x, z, yaw) {
      if (!clear(x, z)) return false;
      moved += Math.hypot(x - spot.x, z - spot.z);
      Object.assign(spot, { x, z, yaw });
      return true;
    },
    dispose() {
      scene.onBeforeRenderObservable.remove(observer);
      avatar?.dispose();
      avatar = null;
    },
  };
}
