import { Mesh, MeshBuilder, Vector3, VertexBuffer, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { vertexColorMaterial } from "../player/avatar";
import type { Walker } from "../player/walker";
import type { AmbientLife } from "./ambientLife";

const F = CONFIG.ambient.feed;

/** An acorn, 1 long and standing on its tip. */
function acorn(scene: Scene): Mesh {
  const part = (d: number, h: number, y: number, rgb: readonly [number, number, number]): Mesh => {
    const m = MeshBuilder.CreateSphere("acorn", { diameterX: d, diameterY: h, diameterZ: d, segments: 3 }, scene);
    m.position.y = y;
    m.setVerticesData(VertexBuffer.ColorKind, Array.from({ length: m.getTotalVertices() }, () => [...rgb, 1]).flat());
    return m;
  };
  const m = Mesh.MergeMeshes([part(0.7, 0.9, -0.05, [0.72, 0.45, 0.18]), part(0.82, 0.45, 0.24, [0.33, 0.21, 0.12]), part(0.12, 0.25, 0.45, [0.33, 0.21, 0.12])], true)!;
  m.name = "acorn";
  m.material = vertexColorMaterial(scene, "acorn");
  m.isPickable = false;
  m.isVisible = false;
  return m;
}

/** E near a wild squirrel feeds it: a coin toss between throwing it an acorn and kneeling with one in the open hand (props/squirrelFeed.ts). It yields E to every other prompt. */
export class FeedSquirrel implements System {
  private nut: Mesh;
  private prompted = false;
  private busy = new Set<string>(); // other things E would do here, which come first
  private from = new Vector3(); // where the acorn left the hand
  private kneeling = 0; // seconds since the squirrel was done with our hand

  constructor(scene: Scene, private events: EventBus, private input: Input, private walker: Walker, private life: AmbientLife, private heightAt: (x: number, z: number) => number) {
    this.nut = acorn(scene);
    const other = (key: string) => ({ text }: { text: string }): void => { if (text) this.busy.add(key); else this.busy.delete(key); };
    events.on("doorPrompt", ({ text, info }) => other("door")({ text: info ? "" : text }));
    events.on("talkPrompt", ({ text, talking }) => other("talk")({ text: talking ? "talking" : text }));
    events.on("furniturePrompt", other("seat"));
    events.on("ridePrompt", other("ride"));
    events.on("racePrompt", other("race"));
    events.on("activityPrompt", other("activity"));
    events.on("questPrompt", other("quest"));
    events.on("questThief", ({ on }) => other("thief")({ text: on ? "thief" : "" })); // no snacks for the one you are chasing
  }

  update(dt: number): void {
    const w = this.walker, feed = this.life.feed;
    if (feed) {
      this.life.attending = w.emoteKind === (feed.kind === "hand" ? "feedHand" : "feedToss");
      this.kneeling = feed.phase === "leave" || feed.carry && feed.phase === "eat" ? this.kneeling + dt : 0;
      if (feed.kind === "hand" && this.kneeling > F.lingerSec) w.finishEmote(F.standSec);
    } else {
      if (w.emoteKind === "feedHand") w.finishEmote(F.standSec);
      w.feedingAt = null;
    }
    this.showNut();
    const p = w.pose;
    const who = !feed && !this.busy.size && !w.inGame() && w.canSit && !w.sitting && !w.indoors && !w.emoteKind && !w.disguised ? this.life.feedable(p) : -1;
    if (who >= 0 !== this.prompted) { this.prompted = who >= 0; this.events.emit("feedPrompt", { text: this.prompted ? "Feed the squirrel" : "" }); }
    if (who < 0 || !this.input.pressed("KeyE")) return;
    const started = this.life.startFeeding(who);
    w.feedingAt = started.kind === "toss" ? started.spot : this.life.squirrelAt(who);
    w.playEmote(started.kind === "toss" ? "feedToss" : "feedHand");
    this.life.attending = true;
  }

  private showNut(): void {
    const feed = this.life.feed, at = this.nut.position;
    this.nut.isVisible = !!feed && feed.nut !== "gone";
    if (!feed || feed.nut === "gone") return;
    this.nut.scaling.setAll(F.nutM);
    this.nut.rotation.set(0, 0, 0);
    if (feed.nut === "hand") {
      const hand = this.walker.avatarView.handPos(1);
      if (!hand) { // first person hides the body: hold it where the hand would be
        const p = this.walker.pose;
        at.set(p.x + Math.sin(p.yaw) * F.handAhead, p.y + F.handUp, p.z + Math.cos(p.yaw) * F.handAhead);
      } else at.copyFrom(hand);
      if (feed.kind === "hand") at.y += F.nutM * 0.6; // on the palm, not in it
      this.from.copyFrom(at);
    } else if (feed.nut === "air" || feed.nut === "ground") {
      const k = feed.nut === "air" ? Math.min(1, (feed.t - F.releaseSec) / F.flySec) : 1, y = this.heightAt(feed.spot.x, feed.spot.z) + F.nutM / 2;
      at.set(this.from.x + (feed.spot.x - this.from.x) * k, this.from.y + (y - this.from.y) * k + F.arcM * 4 * k * (1 - k), this.from.z + (feed.spot.z - this.from.z) * k);
      this.nut.rotation.x = 1.5 + k * 9;
    } else {
      this.life.heldAt(feed.nut, at);
      if (feed.phase === "eat") this.nut.scaling.scaleInPlace(1 - 0.75 * (feed.t / F.eatSec)); // nibbled away
    }
  }

  dispose(): void { this.nut.dispose(false, true); }
}
