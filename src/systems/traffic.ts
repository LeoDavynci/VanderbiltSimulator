import { type InstancedMesh, type Mesh, type Scene, type StandardMaterial, TransformNode } from "@babylonjs/core";
import { STOPS } from "../../shared/broadway/street";
import { garageCars, townhouseCars } from "../../shared/villageGarage";
import { CONFIG } from "../core/config";
import { vertexColorMaterial } from "../player/avatar";
import { hillPitch } from "../player/rideFit";
import { bodyMiddle } from "../vehicles/carPhysics";
import { movingPitch } from "../vehicles/airtime";
import type { System } from "../core/game";
import type { CarLamps, LightCar } from "../world/carLightMath";
import { buildCarBodyMesh, buildCarWheelMesh, CAR_LAMPS, type CarKind } from "../world/vehicleMeshes";
import { buildFsaeMeshes, FSAE_LAMPS } from "../world/fsaeMesh";
import { buildFsaeDecals } from "../world/fsaeDecals";
import type { Crossing } from "../props/junctions";
import type { Circle } from "../props/colliders";
import type { Road, Turns } from "../props/roadMath";
import { type CarSpot, type Pt, type SimCar, TrafficSim } from "../sim/trafficSim";

const T = CONFIG.traffic;
/** Where a model's wheels sit, as in CONFIG.traffic.models. */
interface Layout { axleF: number; axleR: number; wheelX: number; wheelR: number; colliderR: number; colliderH: number }
type HeightAt = (x: number, z: number, y?: number) => number;
type Visit = (source: (c: Circle) => void) => void;
export type Car = SimCar;
export interface CarDriveFx { steer?: number; pitch?: number; roll?: number; vLong?: number; dt?: number; slope?: number; squat?: number; braking?: boolean } // slope: the whole car's nose angle

interface CarVis {
  root: TransformNode;
  body: InstancedMesh;
  layout: Layout;
  lamps: CarLamps;
  wheels: Array<{ hub: TransformNode; spinMesh: InstancedMesh; front: boolean; side: -1 | 1 }>;
  spin: number;
  steer: number;
  pitch: number;
  roll: number;
  rolling: boolean; // its wheels are drawn: near enough to see them
  slope: number | null; // nose angle handed in by whoever drives it, else from the ground
  squat: number;
}

// Cars cruising the wider roads near the player: the cars are simulated by TrafficSim, this draws them. Rides hijacks them.
// Car i is body type T.kinds[i] in a paint from T.colors: one draw call per body and paint in use, plus one wheel mesh per body type.
// park() adds a pinned special (the FSAE car) that waits where it was left.
export class Traffic implements System {
  /** Local road closure for a time trial. Other players still see normal traffic. */
  closedRoad?: (x: number, z: number) => boolean;
  private sim: TrafficSim;
  private vis = new Map<SimCar, CarVis>();
  readonly cars: Car[];
  /** A stopped car leans on its horn. */
  /** Cruising speed multiplier, 1 on dry roads. */
  set speedMul(v: number) { this.sim.speedMul = v; }
  /** How many cars cruise at once, of all that were built. */
  fleet: () => number = () => Infinity;
  /** How long a stuck driver holds off the horn, as a share of the usual patience. */
  temper: () => number = () => 1;
  onHonk: (x: number, y: number, z: number) => void = () => {};
  private clock = 0;
  private nextHonk = new Map<Car, number>(); // clock time each car may honk again
  private readonly obstacles: Pt[] = [];

  constructor(
    scene: Scene, roads: readonly Road[], private heightAt: HeightAt, private player: () => Pt,
    private people: Visit, loaded: (x: number, z: number) => boolean = () => true,
    junctions: readonly Crossing[] = [], clock: () => number = () => 0,
    count: number = T.count, turns: readonly Turns[] = [], shuttle = false,
  ) {
    this.sim = new TrafficSim(roads, heightAt, loaded, junctions, clock, count, turns, shuttle);
    for (const { x, z, yaw } of [...garageCars, ...townhouseCars]) this.sim.park(x, z, yaw);
    for (const { bus } of STOPS) if (bus) this.sim.park(bus.x, bus.z, bus.yaw).fixed = true;
    this.cars = this.sim.cars;
    this.mat = vertexColorMaterial(scene, "car");
    this.cars.forEach((car, i) => this.addBody(car, car.bus || car.fixed ? "shuttle" : T.kinds[i % T.kinds.length]!, (i * 3 + Math.floor((i % T.count) / T.kinds.length)) % T.colors.length));
  }

  private mat: StandardMaterial;
  private fsae: Car | null = null;
  private bodies = new Map<string, Mesh>();
  private wheelSrc = new Map<CarKind, Mesh>();
  private spawned = new Map<CarKind, Car>(); // one spare of each body an admin has asked for

  private addBody(car: Car, kind: CarKind, paint: number): void {
    const key = kind + paint, scene = this.mat.getScene();
    let body = this.bodies.get(key);
    if (!body) this.bodies.set(key, (body = buildCarBodyMesh(scene, kind === "shuttle" ? T.shuttle.color : T.colors[paint]!, this.mat, kind)));
    let wheel = this.wheelSrc.get(kind);
    if (!wheel) this.wheelSrc.set(kind, (wheel = buildCarWheelMesh(scene, this.mat, T.models[kind].wheelR)));
    this.addVis(car, body, wheel, null, { ...T.models[kind], colliderR: T.colliderR, colliderH: T.colliderH }, CAR_LAMPS[kind]);
  }

  /** Admin: put a parked car of this body at (x, z). Asking again moves the same one. False while someone is in it. */
  spawn(kind: CarKind, x: number, z: number, yaw: number): boolean {
    let car = this.spawned.get(kind);
    if (!car) {
      this.spawned.set(kind, (car = this.sim.park(x, z, yaw)));
      this.addBody(car, kind, this.spawned.size % T.colors.length);
    }
    return this.moveParked(car, x, z, yaw);
  }

  /** Admin: fetch the FSAE car. False before it is built, or while someone is in it. */
  bringFsae(x: number, z: number, yaw: number): boolean { return !!this.fsae && this.moveParked(this.fsae, x, z, yaw); }

  private moveParked(car: Car, x: number, z: number, yaw: number): boolean {
    if (car.driven) return false;
    Object.assign(car, { x, z, yaw, y: this.heightAt(x, z, this.player().y) });
    this.place(car);
    return true;
  }

  private addVis(car: Car, bodySrc: Mesh, wheelSrc: Mesh, decals: { body: Mesh; tire: Mesh } | null, layout: Layout, lamps: CarLamps): void {
    const scene = bodySrc.getScene(), root = new TransformNode("trafficCar", scene);
    const body = bodySrc.createInstance(bodySrc.name);
    body.parent = root;
    body.isPickable = false;
    if (decals) { const d = decals.body.createInstance(decals.body.name); d.parent = body; d.isPickable = false; }
    const wheels: CarVis["wheels"] = [];
    for (const side of [-1, 1] as const) for (const z of [layout.axleF, layout.axleR]) {
      const hub = new TransformNode("wheelHub", scene);
      hub.parent = root;
      hub.position.set(side * layout.wheelX, layout.wheelR, z);
      if (side < 0) hub.rotation.y = Math.PI;
      const spinMesh = wheelSrc.createInstance(wheelSrc.name);
      spinMesh.parent = hub;
      spinMesh.isPickable = false;
      if (decals) { const d = decals.tire.createInstance(decals.tire.name); d.parent = spinMesh; d.isPickable = false; }
      wheels.push({ hub, spinMesh, front: z > 0, side });
    }
    root.setEnabled(false);
    this.vis.set(car, { root, body, layout, lamps, wheels, spin: 0, steer: 0, pitch: 0, roll: 0, slope: null, squat: 0, rolling: true });
  }

  /** The Formula SAE car, parked at (x, z) facing yaw until someone takes it for a spin. */
  parkFsae(x: number, z: number, yaw: number): Car {
    const F = CONFIG.fsae, car = this.sim.park(x, z, yaw, F.label, "fsae"), scene = this.mat.getScene(), m = buildFsaeMeshes(scene, this.mat);
    this.addVis(car, m.body, m.wheel, buildFsaeDecals(scene), F, FSAE_LAMPS);
    this.place(car);
    return (this.fsae = car);
  }

  /** Another player is driving the FSAE car (p is their driving point), or has got out (null). */
  followFsae(p: { x: number; y: number; z: number; yaw: number; speed: number; vy: number; grounded: boolean } | null, dt: number): void {
    const car = this.fsae;
    if (!car) return;
    this.sim.follow(car, p && { ...p, ...bodyMiddle(p.x, p.z, p.yaw) });
    if (p && car.away) {
      const v = this.vis.get(car)!;
      car.braking = p.speed < CONFIG.carLights.stopped;
      v.spin += (p.speed * dt) / v.layout.wheelR;
      v.slope = movingPitch(p.vy, p.speed, !p.grounded);
      this.place(car);
    }
  }

  /** Put the FSAE car where the room left it (the driver's spot), or back where it started (null). */
  restFsae(at: CarSpot | null): void {
    if (this.fsae) this.sim.restAt(this.fsae, at && { ...bodyMiddle(at.x, at.z, at.yaw), yaw: at.yaw });
  }

  /** Two circles per car, so nobody walks through one. The driven car is the player. */
  colliderSource = (visit: (c: Circle) => void): void => {
    for (const c of this.cars) {
      if (c.driven || !c.active) continue;
      const L = this.vis.get(c)!.layout;
      for (const k of [L.axleR, L.axleF]) visit({ x: c.x + Math.sin(c.yaw) * k, z: c.z + Math.cos(c.yaw) * k, r: L.colliderR, y0: c.y, h: L.colliderH });
    }
  };

  /** The lamps of every car with somebody at the wheel. Parked ones are dark, but for the shuttle waiting at its stop. */
  lights = (light: LightCar): void => {
    for (const [c, v] of this.vis) {
      if (!c.active || !(c.spot || c.driven || c.fixed)) continue;
      const at = v.root.position, turn = v.root.rotation;
      light(v.lamps, at.x, at.y - v.squat, at.z, turn.y, turn.x + v.pitch, c.fixed || !!c.braking);
    }
  };

  nearest(x: number, z: number, range: number, y?: number): Car | null { return this.sim.nearest(x, z, range, y); }

  /** The shuttle pulled up at a stop or is leaving it: (x, z) is the ground outside its door. */
  set onShuttle(f: (x: number, z: number, leaving: boolean) => void) {
    this.sim.onStop = (c, leaving) => { const S = T.shuttle, s = Math.sin(c.yaw), k = Math.cos(c.yaw); f(c.x + k * S.doorSide + s * S.doorZ, c.z - s * S.doorSide + k * S.doorZ, leaving); };
  }
  /** A driver was dragged out onto the road at (x, z). */
  get onEject(): TrafficSim["onEject"] { return this.sim.onEject; }
  set onEject(f: TrafficSim["onEject"]) { this.sim.onEject = f; }

  door(c: Car): Pt | null { return this.sim.door(c); }
  set hidden(f: TrafficSim["hidden"]) { this.sim.hidden = f; }
  set streetNear(f: TrafficSim["streetNear"]) { this.sim.streetNear = f; }
  resume(car: Car): void { this.sim.resume(car); }
  roadNear(x: number, z: number, range: number, y?: number): boolean { return this.sim.laneNear(x, z, range, y) !== null; }
  /** A car on the closest lane within range, for the hotbar car slot. Null when no road is that near. */
  summon(x: number, z: number, range: number, y?: number): Car | null { return this.sim.summon(x, z, range, y); }
  /** The node a car is drawn on, for animations that scale it or lift it. */
  rootOf(car: Car): TransformNode | null { return this.vis.get(car)?.root ?? null; }
  take(car: Car): void { this.sim.take(car); }
  leave(car: Car): void { this.sim.leave(car); }

  /** The player's car follows them, with front wheel steer, wheel spin, and chassis pitch/roll. */
  drive(car: Car, p: { x: number; y: number; z: number; yaw: number }, fx?: CarDriveFx): void {
    this.sim.drive(car, p);
    const v = this.vis.get(car);
    if (v && fx) {
      v.steer = fx.steer ?? 0;
      v.pitch = fx.pitch ?? 0;
      v.roll = fx.roll ?? 0;
      v.slope = fx.slope ?? null;
      v.squat = fx.squat ?? 0;
      car.braking = fx.braking;
      if (fx.dt) v.spin += ((fx.vLong ?? 0) * fx.dt) / v.layout.wheelR;
    }
    this.place(car);
  }

  update(dt: number): void {
    const obstacles = this.obstacles;
    obstacles.length = 0;
    this.people((c) => obstacles.push({ x: c.x, z: c.z, y: c.y0 }));
    this.sim.fleet = this.fleet();
    this.sim.update(dt, [this.player()], obstacles);
    for (const car of this.cars) {
      if (!car.driven && car.active) {
        const v = this.vis.get(car)!;
        v.spin += (car.speed * dt) / v.layout.wheelR;
        v.steer = v.pitch = v.roll = v.squat = 0;
        v.slope = null;
      }
      this.place(car);
    }
    this.clock += dt;
    const me = this.player(), H = T.honk, temper = this.temper();
    for (const car of this.cars) {
      if (!car.active || car.driven || this.closedRoad?.(car.x, car.z) || car.stopped < H.afterSec * temper || this.clock < (this.nextHonk.get(car) ?? 0) || Math.hypot(car.x - me.x, car.z - me.z) > H.range) continue;
      this.nextHonk.set(car, this.clock + H.gapSec * temper * (1 + Math.random()));
      this.onHonk(car.x, car.y, car.z);
    }
  }

  private place(c: Car): void {
    const v = this.vis.get(c)!;
    const visible = c.active && (c.driven || !this.closedRoad?.(c.x, c.z));
    if (v.root.isEnabled() !== visible) v.root.setEnabled(visible);
    if (!visible) return;
    const me = this.player(), rolling = Math.hypot(c.x - me.x, c.z - me.z) < T.wheelsFar, at = v.root.position;
    if (rolling !== v.rolling) { v.rolling = rolling; for (const w of v.wheels) w.hub.setEnabled(rolling); }
    else if (c.spot && at.x === c.x && at.y === c.y && at.z === c.z && Math.abs(v.root.rotation.y - c.yaw) < 1e-4) return; // stuck in traffic: nothing to redo
    v.root.position.set(c.x, c.y, c.z);
    v.root.rotation.set(v.slope ?? hillPitch(c.x, c.z, c.yaw, v.layout.axleF, v.layout.axleR, (x, z) => this.heightAt(x, z, c.y)), c.yaw, 0);
    v.body.rotation.set(v.pitch, 0, v.roll);
    v.body.position.y = -v.squat;
    if (rolling) for (const w of v.wheels) {
      w.hub.rotation.y = (w.side < 0 ? Math.PI : 0) + (w.front ? v.steer : 0);
      w.spinMesh.rotation.x = w.side * v.spin;
    }
  }
}
