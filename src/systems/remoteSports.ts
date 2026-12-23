import type { Mesh, Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { V3 } from "../modes/snow";
import type { SportEvent } from "../net/sports";
import type { Walker } from "../player/walker";
import type { DiscTargets, Flying } from "../props/discTargets";
import { Football } from "../props/football";
import { GolfDisc } from "../props/golfDisc";
import type { Hit } from "../sim/ballPhysics";
import type { BasketballHoops } from "../world/basketballHoops";
import { ballShadow, basketballMesh } from "../world/basketballMesh";
import { RemoteBall } from "./remoteBall";
import { RemoteDisc, RemoteTargets } from "./remoteDisc";
import { RemoteKick } from "./remoteKick";
import type { RemotePlayer } from "./remotePlayer";
import type { SportAudio } from "./sportAudio";

/** What other players' balls and discs fly through and are heard in. */
export interface SportWorld {
  readonly scene: Scene;
  readonly court: BasketballHoops;
  readonly audio: SportAudio;
  readonly walker: Walker; // the listener, and the walls around
  floorAt(x: number, z: number): number;
  blocked(p: V3, r: number): Hit | null; // the way out of a trunk or pole
  ownTarget(): { id: number; targets: DiscTargets } | null; // of our own round of disc golf
}
/** The next thing a player will be seen doing, and in how many seconds. */
export type Coming = { event: SportEvent; sec: number } | null;

type Replay = { g: "ball"; of: RemoteBall } | { g: "kick"; of: RemoteKick } | { g: "disc"; of: RemoteDisc };
interface Entry { queue: { event: SportEvent; late: number; due: number }[]; replay: Replay | null }

/** Everyone else's basketball, field goals and disc golf. What they tell waits as long as their poses do, so the ball and the body stay together. */
export class RemoteSports implements System {
  runWhenPaused = true; // the others play on while our menu is open
  private readonly players = new Map<number, Entry>();
  private readonly targets: RemoteTargets;
  // One of each to draw all the others with, made when the first one is needed.
  private ball: { mesh: Mesh; shadow: Mesh } | null = null;
  private football: Football | null = null;
  private disc: GolfDisc | null = null;

  constructor(private readonly w: SportWorld, private readonly playerOf: (id: number) => RemotePlayer | undefined, private readonly delayMs: () => number) { this.targets = new RemoteTargets(w); }

  /** event null: they are gone. ago: ms since it happened, if we came in after it. */
  receive(id: number, event: SportEvent | null, ago: number): void {
    if (!event) { this.players.get(id)?.replay?.of.dispose(); this.players.delete(id); return; }
    let e = this.players.get(id);
    if (!e) this.players.set(id, (e = { queue: [], replay: null }));
    e.queue.push({ event, late: ago / 1000, due: performance.now() + (ago ? 0 : this.delayMs()) });
  }

  private tell(id: number, e: Entry, event: SportEvent, late: number): void {
    const who = this.playerOf(id);
    if (event.g === "off") {
      if (e.replay?.g === "ball") return e.replay.of.stop();
      e.replay?.of.dispose();
      e.replay = null;
      if (who) who.sport = null;
      return;
    }
    if (e.replay?.g !== event.g) {
      e.replay?.of.dispose();
      e.replay = this.start(event.g, id);
    }
    if (event.g === "ball" && e.replay?.g === "ball") e.replay.of.receive(event, late);
    else if (event.g === "kick" && e.replay?.g === "kick") e.replay.of.receive(event, late);
    else if (event.g === "disc" && e.replay?.g === "disc") e.replay.of.receive(event, late);
  }

  private start(g: Replay["g"], id: number): Replay {
    const { scene } = this.w;
    if (g === "kick") return { g, of: new RemoteKick(this.w, (this.football ??= new Football(scene))) };
    if (g === "disc") return { g, of: new RemoteDisc(this.w, this.targets, new GolfDisc(scene, (this.disc ??= new GolfDisc(scene)))) };
    const like = (this.ball ??= { mesh: basketballMesh(scene), shadow: ballShadow(scene) }), mesh = like.mesh.createInstance(`basketball${id}`);
    mesh.isPickable = false;
    mesh.layerMask = CONFIG.render.sharedLayerMask;
    return { g, of: new RemoteBall(this.w, mesh, like.shadow.clone(`basketballShadow${id}`, null)) };
  }

  update(dt: number): void {
    const now = performance.now(), me = this.w.walker.pose, wanted = new Map<number, Flying | null>();
    for (const [id, e] of this.players) {
      while (e.queue[0] && e.queue[0].due <= now) { const { event, late } = e.queue.shift()!; this.tell(id, e, event, late); }
      const r = e.replay, who = this.playerOf(id), at = who?.shown;
      if (!r || !who) continue;
      if (!at || !who.upright || Math.hypot(at.x - me.x, at.y - me.y, at.z - me.z) > CONFIG.remoteSports.drawM) { r.of.away(); who.sport = null; continue; }
      const next = e.queue[0];
      r.of.update(dt, who, next ? { event: next.event, sec: (next.due - now) / 1000 } : null);
      if (r.g === "disc" && r.of.aiming) wanted.set(r.of.id, wanted.get(r.of.id) ?? r.of.flying);
    }
    this.targets.update(dt, wanted);
  }

  dispose(): void {
    for (const e of this.players.values()) e.replay?.of.dispose();
    this.players.clear();
    this.targets.dispose();
    this.football?.dispose();
    this.disc?.dispose();
    this.ball?.mesh.dispose(false, true);
    this.ball?.shadow.dispose(false, true);
  }
}
