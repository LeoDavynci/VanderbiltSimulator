import type { Mesh, Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { Circle } from "../props/colliders";
import { newSquirrel } from "../props/ambientMath";
import { eventAt, partyHouses, partySpots, stageSpots, type CampusEvent, type EventKind, type StageSpot } from "../props/campusEvents";
import { GREEK_HOUSES } from "../props/campusPlaces";
import { writeMatrix } from "../props/instanceLod";
import { nearestNode, nodesWithin, shortestPath, type Graph } from "../props/sidewalkGraph";
import { animateSquirrel, newSquirrelAnim, SQUIRREL_PARTS, writeSquirrelParts } from "../props/squirrelAnim";
import { rand01 } from "../props/streetProps";
import { buildEventMeshes, type EventMeshes } from "../world/eventMeshes";
import { SQUIRREL_BUILDS, squirrelInstanceMesh, squirrelParts } from "../world/squirrelMesh";
import type { Crowd } from "./crowd";
import { PropSet, type Prop } from "./crowdProps";

const E = CONFIG.campusEvents;
export interface SoundSpot { kind: "singers" | "blower" | "music"; x: number; z: number }
const TITLES: Readonly<Record<EventKind, readonly [string, string]>> = {
  clubs: ["Club fair", "Eleven clubs. One mailing list. No escape."], singers: ["A cappella", "They have not been asked to stop yet."], truck: ["Food truck", "The line is the main attraction."],
  squirrels: ["Squirrel meeting", "Attendance is mandatory. For them."], clown: ["A clown, apparently", "Nobody on a phone has noticed."],
};

/** What is going on near the player: the event of the hour, parties on Greek Row and a groundskeeper with bad timing. People come from the crowd's own pool,
 * so an event moves the crowd around and never adds to it. Everything is decided twice a second; only the clown and the blower move in between. */
export class CampusEvents implements System {
  private t = 0;
  private time = 0;
  private meshes: EventMeshes | null = null;
  private tables: PropSet[] = [];
  private blowerSet: PropSet | null = null;
  private squirrels: { mesh: Mesh; m: Float32Array } | null = null;
  private event: CampusEvent | null = null;
  private site: (StageSpot & { spots: StageSpot[] }) | null = null;
  private tries = 0;
  private told = -1;
  private route: { x: number; z: number; at: number }[] = [];
  private stir = 0;
  private blower: { x: number; z: number; until: number; id: number } | null = null;
  private solids: Circle[] = [];
  /** What can be heard, for the audio. */
  readonly sounds: SoundSpot[] = [];
  /** An event close by has a name, told once. */
  onNear: (title: string, body: string) => void = () => {};

  constructor(
    private scene: Scene, private crowd: Crowd, private graph: Graph, private heightAt: (x: number, z: number) => number, private player: () => { x: number; z: number },
    private clock: () => { unix: number; hour: number; weekday: number }, private onRoad: (x: number, z: number, r: number) => boolean, private wet: () => boolean,
  ) {
    crowd.onTour = (x, z) => { if (!this.blower && Math.random() < E.blower.odds) { const a = Math.random() * 2 * Math.PI; this.blower = { x: x + Math.sin(a) * E.blower.distM, z: z + Math.cos(a) * E.blower.distM, until: this.time + E.blower.sec, id: Math.floor(this.time) }; } };
  }

  /** Tables and the truck cannot be walked through. */
  colliderSource = (visit: (c: Circle) => void): void => { for (const c of this.solids) visit(c); };
  get current(): { kind: EventKind; x: number; z: number } | null { return this.event && this.site ? { kind: this.event.kind, x: this.site.x, z: this.site.z } : null; }

  update(dt: number): void {
    this.time += dt;
    if ((this.t -= dt) <= 0) { this.t = CONFIG.crowd.social.tickSec; this.tick(); }
    if (this.route.length) this.ride(dt);
    if (this.blowerSet) {
      const who = this.blower ? this.crowd.castOf(`blower${this.blower.id}`)[0] : undefined, p = who === undefined ? null : this.crowd.poseAt(who);
      this.blowerSet.set(p ? [{ x: p.x + Math.cos(p.yaw) * 0.24, y: p.y + 0.8, z: p.z - Math.sin(p.yaw) * 0.24, yaw: p.yaw }] : []);
    }
  }

  private build(): EventMeshes {
    if (this.meshes) return this.meshes;
    const m = this.meshes = buildEventMeshes(this.scene);
    this.tables = m.tables.map((mesh) => new PropSet(mesh, 1));
    this.blowerSet = new PropSet(m.blower, 1);
    return m;
  }

  private clear(): void {
    this.site = null; this.route = []; this.tries = 0; this.solids = [];
    for (const t of this.tables) t.set([]);
    if (this.meshes) for (const m of [this.meshes.truck, this.meshes.clown, this.meshes.wheel]) m.isVisible = false;
    if (this.squirrels) this.squirrels.mesh.isVisible = false;
  }

  private tick(): void {
    const p = this.player(), now = this.clock(), ev = this.wet() ? null : eventAt(now.unix, now.hour);
    this.sounds.length = 0;
    if (ev?.id !== this.event?.id || ev?.kind !== this.event?.kind) { this.clear(); this.event = ev; }
    if (ev) this.run(ev, p);
    for (const name of partyHouses(GREEK_HOUSES, Math.floor((now.unix - 6 * 3600) / 86400), now.hour, now.weekday)) {
      const d = this.crowd.doorOf(name);
      if (!d) continue;
      this.crowd.stage(`party${name}`, partySpots(d.x, d.z, d.nx, d.nz), E.walkInM);
      this.sounds.push({ kind: "music", x: d.x, z: d.z });
    }
    const b = this.blower;
    if (b && this.time > b.until) this.blower = null;
    else if (b) {
      this.build();
      this.crowd.stage(`blower${b.id}`, [{ x: b.x, z: b.z, yaw: b.id, role: "work" }], E.walkInM);
      if (this.crowd.castOf(`blower${b.id}`).length) this.sounds.push({ kind: "blower", x: b.x, z: b.z });
    }
  }

  private run(ev: CampusEvent, p: { x: number; z: number }): void {
    const v = E.venues[ev.venue]!;
    if (Math.hypot(v.x - p.x, v.z - p.z) > E.range) { if (this.site) this.clear(); return; }
    if (!this.site) { if (this.tries++ % 6 === 0) this.setUp(ev, v); return; } // a full look around is not cheap: every third second until the ground is there
    const s = this.site;
    this.crowd.stage(`event${ev.id}`, s.spots, E.walkInM);
    if (ev.kind === "singers") this.sounds.push({ kind: "singers", x: s.x, z: s.z });
    if (this.told !== ev.id && Math.hypot(s.x - p.x, s.z - p.z) < E.noticeM) { this.told = ev.id; this.onNear(...TITLES[ev.kind]); }
  }

  /** Finds the open ground nearest the venue and puts the props out. */
  private setUp(ev: CampusEvent, v: { x: number; z: number }): void {
    const at = this.openSpot(v);
    if (!at) return;
    const yaw = rand01(E.seed + 4, ev.id) * 2 * Math.PI, m = this.build();
    const put = (lx: number, lz: number): Prop => { const x = at.x + Math.cos(yaw) * lx + Math.sin(yaw) * lz, z = at.z - Math.sin(yaw) * lx + Math.cos(yaw) * lz; return { x, y: this.heightAt(x, z), z, yaw }; };
    const solid = (q: Prop, r: number, h: number): void => { this.solids.push({ x: q.x, z: q.z, r, y0: q.y, h }); };
    this.site = { ...at, yaw, role: "perform", spots: stageSpots(ev.kind, at.x, at.z, yaw) };
    if (ev.kind === "clubs") this.tables.forEach((t, k) => { t.set([put((k - 1) * 3, 0)]); for (const o of [-0.5, 0.5]) solid(put((k - 1) * 3 + o, 0), 0.42, 0.8); });
    if (ev.kind === "truck") { this.show(m.truck, put(0, 0)); for (const o of [-1.7, 0, 1.7, 3]) solid(put(o, 0), 1.05, 2.8); }
    if (ev.kind === "squirrels") this.gather(at, yaw);
    if (ev.kind === "clown") this.plan(ev, at);
  }

  private openSpot(v: { x: number; z: number }): { x: number; z: number } | null {
    for (let r = 0; r <= E.searchM; r += 3.5) for (let k = 0; k < (r ? 8 : 1); k++) {
      const a = (k * Math.PI) / 4, x = v.x + Math.sin(a) * r, z = v.z + Math.cos(a) * r;
      if (!this.onRoad(x, z, E.clearM + 1) && this.crowd.openGround(x, z, E.clearM)) return { x, z };
    }
    return null;
  }

  private show(m: Mesh, q: { x: number; y: number; z: number; yaw: number }): void { m.isVisible = true; m.position.set(q.x, q.y, q.z); m.rotation.y = q.yaw; }

  /** A ring of squirrels around one who has the floor. Posed once: nothing to do for them after that. */
  private gather(at: { x: number; z: number }, yaw: number): void {
    const n = E.squirrels, build = CONFIG.ambient.squirrelBuilds[0]!, joints = squirrelParts(SQUIRREL_BUILDS[build]!), k = SQUIRREL_BUILDS[build]!.scale * CONFIG.ambient.squirrelScale;
    if (!this.squirrels) {
      const parts = new Float32Array(12 * SQUIRREL_PARTS * n), m = new Float32Array(16 * n);
      for (let i = 0; i < n; i++) {
        const anim = newSquirrelAnim(i), s = { ...newSquirrel(() => 0.5), state: "idle" as const, act: "sit" as const };
        for (let f = 0; f < 40; f++) animateSquirrel(anim, s, 0, false, 0.05);
        writeSquirrelParts(anim.pose, joints, parts, i * SQUIRREL_PARTS * 12);
      }
      const mesh = squirrelInstanceMesh(this.scene, build, "squirrelMeeting", parts);
      mesh.thinInstanceSetBuffer("matrix", m, 16, false);
      this.squirrels = { mesh, m };
    }
    for (let i = 0; i < n; i++) {
      const a = yaw + (i * 2 * Math.PI) / (n - 1), r = i === 0 ? 0 : 1.7 + 0.25 * Math.sin(i * 5.1), x = at.x + Math.sin(a) * r, z = at.z + Math.cos(a) * r;
      writeMatrix(this.squirrels.m, i, x, this.heightAt(x, z), z, i === 0 ? yaw : a + Math.PI, k, k, k);
    }
    this.squirrels.mesh.thinInstanceBufferUpdated("matrix");
    this.squirrels.mesh.isVisible = true;
  }

  /** The clown's way along the walks: there and back between two far corners of the venue, timed by the clock. */
  private plan(ev: CampusEvent, at: { x: number; z: number }): void {
    const g = this.graph, near = nodesWithin(g, at.x, at.z, E.clown.reach), from = near[Math.floor(rand01(E.seed + 5, ev.id) * near.length)];
    if (from === undefined) return;
    const to = near.reduce((a, b) => (Math.hypot(g.xs[b]! - g.xs[from]!, g.zs[b]! - g.zs[from]!) > Math.hypot(g.xs[a]! - g.xs[from]!, g.zs[a]! - g.zs[from]!) ? b : a), nearestNode(g, at.x, at.z, E.clown.reach));
    let len = 0;
    this.route = (shortestPath(g, from, to) ?? []).map((n, k, all) => { if (k) len += Math.hypot(g.xs[n]! - g.xs[all[k - 1]!]!, g.zs[n]! - g.zs[all[k - 1]!]!); return { x: g.xs[n]!, z: g.zs[n]!, at: len }; });
    if (len < 10) this.route = [];
  }

  private ride(dt: number): void {
    const R = this.route, len = R[R.length - 1]!.at, m = this.meshes!, trip = (this.clock().unix * E.clown.speed) % (2 * len), back = trip > len, s = back ? 2 * len - trip : trip;
    let k = 1;
    while (k < R.length - 1 && R[k]!.at < s) k++;
    const a = R[k - 1]!, b = R[k]!, u = Math.min(1, Math.max(0, (s - a.at) / Math.max(1e-3, b.at - a.at))), x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u, y = this.heightAt(x, z);
    const yaw = Math.atan2(b.x - a.x, b.z - a.z) + (back ? Math.PI : 0), was = m.clown.rotation.y;
    this.show(m.clown, { x, y, z, yaw: was + Math.atan2(Math.sin(yaw - was), Math.cos(yaw - was)) * Math.min(1, dt * 5) });
    m.clown.rotation.z = Math.sin(this.time * 2.3) * 0.09; m.clown.rotation.x = Math.sin(this.time * 3.1) * 0.06;
    this.show(m.wheel, { x, y: y + E.clown.wheelR, z, yaw: m.clown.rotation.y });
    m.wheel.rotation.x = (trip / E.clown.wheelR) % (2 * Math.PI);
    if ((this.stir -= dt) <= 0) { this.stir = E.clown.stirSec; this.crowd.stimulate({ kind: "clown", x, z, strength: 1 }); }
  }

  dispose(): void { this.tables.forEach((t) => t.dispose()); this.blowerSet?.dispose(); this.squirrels?.mesh.dispose(); if (this.meshes) for (const m of [this.meshes.truck, this.meshes.clown, this.meshes.wheel]) m.dispose(); }
}
