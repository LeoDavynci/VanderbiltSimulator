// A player's own NPC: dressed like their character, it stands outside the building of each class for the class time and walks over when class lets out.
// Where it is comes only from the game clock and today's real weekday (myNpcMath), so it is never networked: only its owner sees it.
import type { Scene } from "@babylonjs/core";
import type { ClassSlot } from "../../shared/scheduleImport";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { alongPath, whereAt } from "../npc/myNpcMath";
import { advancePhase, avatarPose, strideLen } from "../player/avatarAnim";
import type { ActorRef } from "../player/actorCue";
import { Avatar } from "../player/avatar";
import type { Look } from "../player/character";
import { shortestPath, type Graph, type Pt } from "../props/sidewalkGraph";
import { disposeTag, makeNameTag, placeTag } from "./nameTag";
import { distToFootprint } from "./landmarks";

const K = CONFIG.myNpc;
type Spot = { x: number; z: number; yaw: number; node: number };

export interface NpcSetup { slots: readonly ClassSlot[]; home: string | null; look: Look | undefined; name: string }

export class MyNpc implements System {
  private setup: NpcSetup | null = null;
  private avatar: Avatar | null = null;
  private tag: ReturnType<typeof makeNameTag> | null = null;
  private spots = new Map<string, Spot | null>();
  private routes = new Map<string, readonly Pt[]>();
  private minutes = new Map<string, number>();
  private last: { x: number; z: number; yaw: number } | null = null;
  private phase = 0; private time = 0; private speed = 0;

  /** buildings: every named building in the loaded map (called each time so it picks up data that arrives later). */
  /** Moves the spot it is drawn at out of a wall its walk clips. Set from main. */
  aside: (who: object, x: number, z: number, dt: number) => { x: number; z: number } = (_who, x, z) => ({ x, z });

  constructor(
    private scene: Scene, private heightAt: (x: number, z: number) => number, private player: () => { x: number; z: number }, private hour: () => number, private weekday: () => number,
    private graph: Graph, private buildings: () => readonly { name?: string; footprint: readonly Pt[] }[],
  ) {}

  /** The NPC to show, or null for none. Call again when the look or the classes change. */
  set(setup: NpcSetup | null): void {
    this.avatar?.dispose(); this.avatar = null;
    if (this.tag) disposeTag(this.tag);
    this.tag = null; this.last = null; this.spots.clear(); this.routes.clear(); this.minutes.clear();
    this.setup = setup && setup.slots.length ? setup : null;
    if (!this.setup) return;
    this.avatar = new Avatar(this.scene, this.setup.look);
    this.avatar.setVisible(false);
    this.tag = makeNameTag(this.scene, "myNpc", `${this.setup.name} (NPC)`);
  }

  /** The sidewalk spot beside a building and the way it faces (toward the building), or null when no walk is near it. shortcut: nearest node to the footprint, not the real door. */
  private spot(name: string): Spot | null {
    if (this.spots.has(name)) return this.spots.get(name)!;
    const b = this.buildings().find((x) => x.name === name), g = this.graph;
    let best = -1, bd: number = K.nodeMax;
    if (b) for (let i = 0; i < g.xs.length; i++) {
      const d = distToFootprint(g.xs[i]!, g.zs[i]!, b.footprint);
      if (d < bd) { bd = d; best = i; }
    }
    const spot = b && best >= 0 ? this.faceBuilding(best, b.footprint) : null;
    if (b) this.spots.set(name, spot); // a building not loaded yet is tried again
    return spot;
  }

  private faceBuilding(node: number, fp: readonly Pt[]): Spot {
    const x = this.graph.xs[node]!, z = this.graph.zs[node]!;
    const cx = fp.reduce((s, p) => s + p[0], 0) / fp.length, cz = fp.reduce((s, p) => s + p[1], 0) / fp.length;
    return { x, z, node, yaw: Math.atan2(cx - x, cz - z) };
  }

  private route(a: Spot, b: Spot): readonly Pt[] {
    const key = `${a.node}>${b.node}`;
    let r = this.routes.get(key);
    if (!r) {
      const path = shortestPath(this.graph, a.node, b.node);
      r = path ? path.map((n): Pt => [this.graph.xs[n]!, this.graph.zs[n]!]) : [[a.x, a.z], [b.x, b.z]];
      this.routes.set(key, r);
    }
    return r;
  }

  /** Minutes a walk between two buildings takes at a steady pace, from the route's length (the standard window when a building has no walk). */
  walkMinutes(a: string, b: string): number {
    const from = this.spot(a), to = this.spot(b);
    if (!from || !to) return K.walkMin;
    const key = `${a}>${b}`;
    let m = this.minutes.get(key);
    if (m === undefined) {
      const pts = this.route(from, to);
      let len = 0;
      for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]);
      this.minutes.set(key, m = len / K.walkMpm);
    }
    return m;
  }

  /** Where the NPC is now, or null when it is out of the world. */
  private place(): { x: number; z: number; yaw: number } | null {
    const w = whereAt(this.setup!.slots, this.weekday(), this.hour() * 60, K, this.setup!.home, (a, b) => this.walkMinutes(a, b));
    if (w.kind === "absent") return null;
    if (w.kind === "at") return this.spot(w.building);
    const from = this.spot(w.from), to = this.spot(w.to);
    return from && to ? alongPath(this.route(from, to), w.t) : (to ?? from);
  }

  /** Where the NPC stands for a building, for the planner's map (null when no walk is near it or the map has not loaded it). */
  standAt(name: string): { x: number; z: number } | null { return this.spot(name); }

  /** The walk between two buildings' stand points, as the NPC takes it. */
  routeBetween(a: string, b: string): readonly Pt[] | null { const from = this.spot(a), to = this.spot(b); return from && to ? this.route(from, to) : null; }

  /** For scene cues. It keeps its spot while performing, whatever the clock says. */
  get actor(): ActorRef { return { avatar: () => this.avatar, busy: () => !this.avatar?.root.isEnabled() }; }

  update(dt: number): void {
    const av = this.avatar;
    if (!av || !this.setup) return;
    const at = av.acting && this.last ? this.last : this.place(), p = this.player();
    if (!at || Math.hypot(at.x - p.x, at.z - p.z) > K.showRange) { av.setVisible(false); if (this.tag) this.tag.setEnabled(false); this.last = null; return; }
    const moved = this.last ? Math.hypot(at.x - this.last.x, at.z - this.last.z) : 0;
    this.speed = this.last && moved < K.snapM && dt > 0 ? Math.min(K.runCap, moved / dt) : 0; // a jump of the clock is not a sprint
    this.last = at;
    this.time += dt;
    this.phase = advancePhase(this.phase, this.speed, dt, strideLen(this.speed));
    const spot = this.aside(this, at.x, at.z, dt), y = this.heightAt(spot.x, spot.z);
    av.apply(avatarPose({ mode: "walk", speed: this.speed, grounded: true, vy: 0, slide: false, ride: null, phase: this.phase, time: this.time, climbT: 0, stride: strideLen(this.speed), scale: av.restScale }), this.speed > 0.1 ? 0 : dt);
    av.place(spot.x, y, spot.z, at.yaw);
    av.setVisible(true);
    if (this.tag) placeTag(this.scene, this.tag, spot.x, y + CONFIG.student.height * av.restScale + K.tagLift, spot.z);
  }
}
