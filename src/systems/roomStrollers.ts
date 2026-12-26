// People on their feet in the building the player walks into: they cross the floor to somewhere, stand about, look at their phones, talk to whoever is
// beside them, and come and go by the doors. One floor at a time, the player's. Local only: nothing here is networked.
import { VertexBuffer, type Mesh, type Scene, type TransformNode } from "@babylonjs/core";
import { downtown } from "../../shared/broadway/frame";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { Avatar } from "../player/avatar";
import { advancePhase, avatarPose, gaitStyle, smoothYaw, strideLen } from "../player/avatarAnim";
import { broadwayLook } from "../player/broadwayLook";
import { heightScale, randomLook, type Look } from "../player/character";
import { mulberry32 } from "../props/ambientMath";
import { RoomGrid, type Pt } from "../props/roomGrid";
import type { BuildingEntrance } from "../world/buildingEntrances";
import type { RoomDoor } from "../world/interiorParts";
import type { Doorway } from "./crowd";
import { levelAt, PeopleRenderer } from "./peopleRenderer";

const R = CONFIG.roomPeople.stroll, D = CONFIG.crowd.social.door, TURN = CONFIG.avatar.chat.turnSec;

/** A room as somebody walking about in it needs it. meshes leaves out the swinging doors, which are opened on the way through. */
export interface RoomLayout { meshes: readonly Mesh[]; hinged: readonly RoomDoor[]; exits: readonly BuildingEntrance[] }
export interface RoomHost {
  room: () => RoomLayout | null;
  player: () => { x: number; y: number; z: number };
  /** Kept clear of walkers: a court, a dance floor with its own crowd. */
  off: () => (x: number, z: number) => boolean;
  /** 0..1: how packed the place is, from an ordinary day to Broadway at midnight. */
  busy: () => number;
  swing: (door: string, open: boolean) => void;
  /** The door that is drawn at a way out, or null when there is none: nobody walks in out of thin air. */
  door: (exit: BuildingEntrance) => BuildingEntrance | null;
}
interface Stroller {
  live: boolean; x: number; z: number; yaw: number; phase: number; speed: number; pace: number; path: Pt[]; wait: number; still: number; held: number; phone: boolean;
  exit: BuildingEntrance | null; door: { exit: BuildingEntrance; out: boolean; wait: number } | null; friend: number;
}

export class RoomStrollers implements System {
  /** The room's ways out that somebody is using, for whoever draws them open. */
  readonly doorways = new Map<string, Doorway>();
  private people: PeopleRenderer | null = null;
  private strip = false;
  private readonly rig: Avatar;
  private readonly joints: TransformNode[];
  private readonly looks: Look[];
  private worn: Look[] = [];
  private readonly all: Stroller[];
  private readonly styles;
  private readonly rng = mulberry32(R.seed);
  private readonly swung = new Map<string, number>();
  private room: RoomLayout | null = null;
  private grid: RoomGrid | null = null;
  private middle: Pt = { x: 0, z: 0 };
  private exits: { exit: BuildingEntrance; at: Pt }[] = [];
  /** The ways out of this floor, as they are drawn. */
  ways: readonly BuildingEntrance[] = [];
  private want = 0;
  private time = 0;
  private frame = 0;
  private nextIn = 0;
  private lastY = NaN;
  private steady = 0;

  constructor(private readonly scene: Scene, private readonly host: RoomHost, private readonly share = 1) {
    const deck = new Map<string, number[]>();
    this.looks = Array.from({ length: Math.round(R.max[1] * share) }, () => randomLook(this.rng, deck));
    this.styles = this.looks.map((_, i) => gaitStyle(i + 1));
    this.all = this.looks.map(() => ({ live: false, x: 0, z: 0, yaw: 0, phase: 0, speed: 0, pace: 1, path: [], wait: 0, still: 0, held: 0, phone: false, exit: null, door: null, friend: -1 }));
    this.rig = new Avatar(scene, undefined, "crowd");
    this.joints = this.rig.root.getDescendants(false) as TransformNode[];
  }

  get count(): number { return this.all.filter((s) => s.live).length; }
  /** Everyone on their feet, for tests and screenshots. */
  get where(): readonly { x: number; z: number; walking: boolean }[] { return this.all.filter((s) => s.live).map((s) => ({ x: s.x, z: s.z, walking: s.speed > 0.1 })); }

  update(dt: number): void {
    dt = Math.min(dt, 0.1);
    const room = this.host.room();
    if (room !== this.room) { this.empty(); this.room = room; this.grid = null; this.steady = Infinity; }
    if (!room) return;
    this.time += dt; this.frame++;
    const p = this.host.player();
    this.steady = Math.abs(p.y - this.lastY) < 0.02 ? this.steady + dt : this.grid ? 0 : Infinity;
    this.lastY = p.y;
    const g = this.grid;
    if (!g || (this.steady > R.settleSec && Math.abs(p.y - g.y) > R.otherFloorM) || Math.hypot(p.x - this.middle.x, p.z - this.middle.z) > R.recentreM) this.survey(room, p);
    if (!this.grid) return;
    for (const [key, w] of this.doorways) if (w.until < this.time) this.doorways.delete(key);
    if ((this.nextIn -= dt) <= 0 && this.exits.length && this.count < this.want) { this.nextIn = R.arrive[0] + this.rng() * (R.arrive[1] - R.arrive[0]); this.comeIn(); }
    let planned = false;
    this.all.forEach((s, i) => {
      if (!s.live) return;
      if (s.door) this.cross(s, dt);
      else if (s.path.length) this.walk(s, i, dt, p);
      else {
        s.speed = 0;
        if ((s.wait -= dt) <= 0 && !planned) { planned = true; this.plan(s, i); } // one a frame looks for a way
      }
      s.still = s.speed > 0.05 ? 0 : s.still + dt;
    });
    this.tendDoors(room, p);
    this.draw();
  }

  /** Works out where there is room on the player's floor. Whoever still stands somewhere sensible stays, the rest are put about it out of sight, or anywhere when the player is only just coming in. */
  private survey(room: RoomLayout, p: { x: number; y: number; z: number }): void {
    const shapes = room.meshes.filter((m) => !m.isDisposed() && !/Backdrop|Labels|Print|Glow/.test(m.name)).map((m) => ({ positions: m.getVerticesData(VertexBuffer.PositionKind)!, indices: m.getIndices()!, y: m.position.y }));
    const grid = new RoomGrid(shapes, p.y, p, this.host.off()), cells = grid.spread(p), fresh = !this.grid;
    this.middle = { x: p.x, z: p.z };
    const area = cells.length * CONFIG.roomPeople.grid.cell ** 2;
    if (area < R.leastM2 && !fresh) return; // a landing: leave the floor it belongs to alone
    this.grid = grid;
    const busy = this.host.busy(), mix = (r: readonly [number, number]): number => r[0] + (r[1] - r[0]) * busy;
    this.want = area < R.leastM2 ? 0 : Math.round(Math.min(mix(R.max) * this.share, area / mix(R.m2)));
    this.exits = room.exits.filter((e) => Math.abs(e.y - p.y) < R.otherFloorM).flatMap((e) => { const exit = this.host.door(e); if (!exit) return []; const at = { x: exit.x + exit.nx * D.step, z: exit.z + exit.nz * D.step }; return grid.open(at.x, at.z) ? [{ exit, at }] : []; });
    this.ways = this.exits.map((e) => e.exit);
    let left = 0;
    this.all.forEach((s) => { if (s.live && !s.door && !grid.open(s.x, s.z)) s.live = false; if (s.live) { s.path = []; left++; } });
    for (let tries = 0; tries < this.want * 8 && left < this.want && cells.length; tries++) {
      const c = grid.at(cells[Math.floor(this.rng() * cells.length)]!), s = this.all.find((q) => !q.live);
      if (!s || c.far < R.clearM || this.near(c, R.apartM) >= 0 || (!fresh && grid.clear(p, c))) continue;
      this.start(s, c, this.rng() * Math.PI * 2);
      s.wait = this.rng() < R.moving ? 0 : this.rng() * R.wait[1];
      left++;
    }
  }

  private start(s: Stroller, at: Pt, yaw: number): void {
    Object.assign(s, { live: true, x: at.x, z: at.z, yaw, phase: this.rng() * 6, speed: 0, pace: R.pace[0] + this.rng() * (R.pace[1] - R.pace[0]), path: [], wait: 0, still: this.rng() * 5, held: 0, phone: false, exit: null, door: null, friend: -1 });
  }

  /** Somebody new walks in from outside. */
  private comeIn(): void {
    const s = this.all.find((q) => !q.live), e = this.exits[Math.floor(this.rng() * this.exits.length)]!.exit;
    if (!s) return;
    this.start(s, { x: e.x - e.nx * D.deep, z: e.z - e.nz * D.deep }, Math.atan2(e.nx, e.nz));
    this.useDoor(s, e, false);
  }

  private useDoor(s: Stroller, exit: BuildingEntrance, out: boolean): void {
    const key = `${exit.x.toFixed(1)},${exit.z.toFixed(1)}`, from = Math.max(this.time + D.swing, this.doorways.get(key)?.free ?? 0);
    this.doorways.set(key, { door: { x: exit.x, z: exit.z, nx: exit.nx, nz: exit.nz, building: exit.building, name: "", kinds: [], at: exit, width: exit.width, entrance: exit }, until: from + D.open, free: from + D.every });
    s.door = { exit, out, wait: from - this.time };
  }

  /** Over the sill, out of the light behind it or into it. */
  private cross(s: Stroller, dt: number): void {
    const { exit: e, out } = s.door!, to = out ? -D.deep : D.step, dx = e.x + e.nx * to - s.x, dz = e.z + e.nz * to - s.z, far = Math.hypot(dx, dz);
    if ((s.door!.wait -= dt) > 0) { s.speed = 0; return; }
    if (far < 0.05) { if (out) s.live = false; s.door = null; return; }
    this.step(s, dx, dz, Math.min(far, s.pace * dt), dt);
  }

  private step(s: Stroller, dx: number, dz: number, go: number, dt: number): void {
    const d = Math.hypot(dx, dz) || 1;
    s.x += (dx / d) * go; s.z += (dz / d) * go;
    s.yaw = smoothYaw(s.yaw, Math.atan2(dx, dz), dt);
    s.speed = go / dt;
    s.phase = advancePhase(s.phase, s.speed, dt, strideLen(s.speed));
  }

  private walk(s: Stroller, i: number, dt: number, p: Pt): void {
    const g = this.grid!, to = s.path[0]!, dx = to.x - s.x, dz = to.z - s.z, far = Math.hypot(dx, dz);
    if (far < 0.08) { s.path.shift(); if (!s.path.length) this.arrive(s, i); return; }
    const ahead = (x: number, z: number): boolean => { const qx = x - s.x, qz = z - s.z, d = Math.hypot(qx, qz); return d < R.roomM && (qx * dx + qz * dz) / (d * far + 1e-6) > 0.4; };
    let hx = dx, hz = dz;
    if (ahead(p.x, p.z) || this.all.some((q, k) => k !== i && q.live && !q.door && ahead(q.x, q.z))) { // somebody in the way: round them on the right, else on the left, else wait
      const round = [1, -1].map((side) => ({ x: dx * R.round[0] + dz * side * R.round[1], z: dz * R.round[0] - dx * side * R.round[1] })).find((h) => { const m = Math.hypot(h.x, h.z); return g.open(s.x + (h.x / m) * 0.4, s.z + (h.z / m) * 0.4); });
      s.held += dt;
      if (s.held > R.patience) { s.held = 0; s.path = []; s.exit = null; s.wait = this.rng() * 2; return; }
      if (!round) { s.speed = 0; return; }
      hx = round.x; hz = round.z;
    } else s.held = Math.max(0, s.held - dt);
    const go = Math.min(far, s.pace * dt), m = Math.hypot(hx, hz);
    if (!g.open(s.x + (hx / m) * go, s.z + (hz / m) * go) || (hx !== dx && !g.clear(s, to))) { s.path = []; s.exit = null; s.wait = 0.3; s.speed = 0; return; } // pushed off the way: look for another
    this.step(s, hx, hz, go, dt);
  }

  /** Where they were going: out of the door, or somewhere to stand. */
  private arrive(s: Stroller, i: number): void {
    if (s.exit) return this.useDoor(s, s.exit, true);
    s.wait = R.wait[0] + this.rng() * (R.wait[1] - R.wait[0]);
    const k = this.near(s, R.talkM, i), q = this.all[k];
    s.friend = q && !q.path.length && !q.door ? k : -1;
    s.phone = s.friend < 0 && this.rng() < R.phone;
    if (s.friend < 0) for (let n = 0; n < 6; n++) { // turn to the room, not to the wall
      const yaw = this.rng() * Math.PI * 2;
      if (this.grid!.clear(s, { x: s.x + Math.sin(yaw) * 1.5, z: s.z + Math.cos(yaw) * 1.5 })) { s.yaw += Math.atan2(Math.sin(yaw - s.yaw), Math.cos(yaw - s.yaw)) * 0.5; break; }
    } else if (q!.friend < 0) { q!.friend = i; q!.phone = false; q!.wait = Math.max(q!.wait, s.wait); }
  }

  /** Picks somewhere to go next: out, over to somebody, or just across the room. */
  private plan(s: Stroller, i: number): void {
    const g = this.grid!, cells = g.spread(s, R.farM[1]), out = this.exits.length && this.rng() < R.leave ? this.exits[Math.floor(this.rng() * this.exits.length)]! : null;
    Object.assign(s, { wait: 1 + this.rng() * 3, friend: -1, phone: false, exit: null });
    if (!cells.length) { s.live = false; return; } // walled in
    const to = this.rng() < R.join ? this.all.find((q, k) => k !== i && q.live && !q.path.length && !q.door && q.friend < 0 && Math.hypot(q.x - s.x, q.z - s.z) < R.farM[1]) : undefined;
    let best = -1;
    if (out || to) {
      const at = out?.at ?? to!, gap = out ? 0 : R.gapM;
      let off = 0.35;
      for (const c of cells) { const q = g.at(c), d = Math.abs(Math.hypot(q.x - at.x, q.z - at.z) - gap); if (d < off) { off = d; best = c; if (d < 0.1) break; } }
      if (out && best >= 0) s.exit = out.exit;
    }
    for (let tries = 0; best < 0 && tries < 12; tries++) { const c = cells[Math.floor(this.rng() * cells.length)]!, q = g.at(c); if (q.far >= R.farM[0] && this.near(q, R.apartM, i) < 0) best = c; }
    if (best >= 0) s.path = g.to(best);
  }

  /** The nearest person to a point within r meters, or -1. */
  private near(at: Pt, r: number, skip = -1): number {
    let best = -1, d = r;
    this.all.forEach((q, k) => { if (!q.live || k === skip) return; const m = Math.hypot(q.x - at.x, q.z - at.z); if (m < d) { d = m; best = k; } });
    return best;
  }

  /** Room doors open for whoever walks up to them and close behind, unless the player is in the way or opened it. */
  private tendDoors(room: RoomLayout, p: Pt): void {
    for (const d of room.hinged) {
      if (Math.abs(d.y - this.grid!.y) > R.otherFloorM) continue;
      const used = this.all.some((s) => s.live && s.path.length > 0 && Math.hypot(s.x - d.x, s.z - d.z) < R.doorM), until = this.swung.get(d.name);
      if (used) { if (until === undefined) this.host.swing(d.name, true); this.swung.set(d.name, this.time + R.doorSec); }
      else if (until !== undefined && until < this.time && Math.hypot(p.x - d.x, p.z - d.z) > R.doorM) { this.host.swing(d.name, false); this.swung.delete(d.name); }
    }
  }

  private draw(): void {
    const strip = downtown(this.host.player().x), rig = this.rig;
    if (!this.people || strip !== this.strip) {
      this.people?.dispose(); this.strip = strip;
      this.worn = strip ? this.looks.map((l, i) => broadwayLook(l, R.seed + i)) : this.looks;
      this.people = new PeopleRenderer(this.scene, this.worn, () => false);
    }
    const eye = this.scene.activeCamera?.globalPosition, y = this.grid!.floorY;
    this.all.forEach((s, i) => {
      if (!s.live) { this.people!.hide(i); return; }
      if (s.speed < 0.05 && (this.frame + i) % 3) return; // standing people hardly move
      const friend = this.all[s.friend], talk = friend?.live && !friend.path.length ? friend : null, scale = heightScale(this.worn[i]!), style = this.styles[i]!;
      if (talk && s.speed < 0.05) s.yaw = smoothYaw(s.yaw, Math.atan2(talk.x - s.x, talk.z - s.z), 0.05);
      const turn = Math.floor(this.time / TURN) + (i < s.friend ? 0 : 1), chat = talk && s.speed < 0.05 ? { talk: turn % 2 === 0, t: this.time % TURN } : null, phone = s.phone && s.speed < 0.05;
      rig.root.scaling.setAll(scale);
      rig.place(s.x, y, s.z, s.yaw);
      rig.apply(avatarPose({ mode: "walk", speed: s.speed, grounded: true, vy: 0, slide: false, ride: null, phase: s.phase, time: this.time + i * 3.1, climbT: 0, stride: strideLen(s.speed), scale, style, idleT: s.still, seed: i, chat, hands: phone ? "look" : null }));
      rig.root.markAsDirty().computeWorldMatrix();
      for (const n of this.joints) n.markAsDirty().computeWorldMatrix();
      this.people!.write(i, eye ? levelAt(Math.hypot(eye.x - s.x, eye.z - s.z), this.people!.level(i), R.nearM) : 2, rig, { phone, umbrella: false });
    });
    this.people.flush();
  }

  private empty(): void {
    for (const s of this.all) s.live = false;
    this.doorways.clear(); this.swung.clear(); this.exits = []; this.ways = []; this.nextIn = R.arrive[1];
    if (this.people) { this.all.forEach((_, i) => this.people!.hide(i)); this.people.flush(); }
  }

  dispose(): void { this.people?.dispose(); this.rig.dispose(); }
}
