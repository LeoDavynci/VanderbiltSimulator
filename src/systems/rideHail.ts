import { Color3, Mesh, MeshBuilder, StandardMaterial, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import type { Circle } from "../props/colliders";
import type { LightCar } from "../world/carLightMath";
import { buildCarMesh, CAR_LAMPS } from "../world/vehicleMeshes";
import { WaypointBeacon } from "./waypointBeacon";

const R = CONFIG.rideHail;
type Path = readonly (readonly [number, number])[];
type Point = { x: number; z: number };

const lengthOf = (path: Path, upTo = path.length - 1): number => {
  let s = 0;
  for (let i = 1; i <= upTo; i++) s += Math.hypot(path[i]![0] - path[i - 1]![0], path[i]![1] - path[i - 1]![1]);
  return s;
};

/** The point s meters along the path, held at its ends. */
function pointAt(path: Path, s: number): Point {
  let left = Math.max(0, s);
  for (let i = 1; i < path.length; i++) {
    const [ax, az] = path[i - 1]!, [bx, bz] = path[i]!, len = Math.hypot(bx - ax, bz - az);
    if (left <= len || i === path.length - 1) { const k = Math.min(1, left / len); return { x: ax + (bx - ax) * k, z: az + (bz - az) * k }; }
    left -= len;
  }
  return { x: path[0]![0], z: path[0]![1] };
}

/** Where a car s meters along is, facing the way the road goes just behind to just ahead of it, so corners turn smoothly. Yaw in radians. */
export function pathAt(path: Path, s: number): Point & { yaw: number } {
  const total = lengthOf(path), c = Math.min(total - 1.5, Math.max(1.5, s)), a = pointAt(path, c - 1.5), b = pointAt(path, c + 1.5);
  return { ...pointAt(path, s), yaw: Math.atan2(b.x - a.x, b.z - a.z) };
}

/** The speed there: fast, braking to a stop at `stop` if there is one. */
export const carSpeed = (s: number, stop: number | null): number =>
  stop === null ? R.speed : s >= stop ? 0 : Math.min(R.speed, Math.sqrt(2 * R.brake * (stop - s)) + R.creep);

const DRIVERS = ["Chet", "Dolores", "Tanner", "Priya", "Lorenzo", "Bev", "Kyle", "Marisol"] as const;
const CARS = [
  "a beige sedan with one hubcap", "a sedan that smells strongly of kettle corn", "a sedan with a bumper sticker about llamas",
  "a sedan with seventeen air fresheners", "a sedan held together by optimism",
] as const;
const RATINGS = ["4.9", "4.7", "4.2", "5.0 (two rides)", "3.8"] as const;
const GRIPES = [
  "I drove all the way here. Do you know what gas costs?", "Unbelievable. I had already queued your song.",
  "Fine. My mom says I am a great driver anyway.", "I vacuumed for this.",
] as const;

export interface RideHailHost {
  allowed: () => boolean; // on foot outdoors with nothing else going on
  talking: () => boolean;
  floorAt: (x: number, z: number) => number;
  travel: () => void; // the fade to where it goes
}

/** One ring and the way its car comes: up to point stopAt of the path, and on along it without us. */
export interface Trip { spot: Point; inM: number; radius: number; path: Path; stopAt: number; offer: string }
const TO_K1: Trip = { spot: R.spot, inM: R.inM, radius: R.ring.radius, path: R.path, stopAt: R.stopAt, offer: "Go karts: call a ride to K1 Speed" };
export const TO_CAMPUS: Trip = { ...R.home, offer: "Call a ride back to campus" };

/** A ring that calls a car only we can see, which pulls up and takes us along: from EBI Circle to K1 Speed, or home from Cook Out. */
export class RideHail implements System {
  private car: Mesh | null = null;
  private state: "idle" | "coming" | "waiting" | "leaving" = "idle";
  private s = 0;
  private driver = "";
  private prompt = "";
  private aboard = false; // got in, so being gone is no reason for one star
  private readonly ring: WaypointBeacon;
  private readonly stop: number;
  private readonly total: number;
  private me: Point = { x: 0, z: 0 };

  constructor(private readonly scene: Scene, private readonly events: EventBus, private readonly input: Input,
    private readonly pose: () => Point & { y: number }, private readonly host: RideHailHost, private readonly trip: Trip = TO_K1) {
    this.stop = lengthOf(trip.path, trip.stopAt);
    this.total = lengthOf(trip.path);
    this.ring = new WaypointBeacon(scene, { get current(): { x: number; z: number; name: null } { return { ...trip.spot, name: null }; } },
      (x, z) => host.floorAt(x, z), () => host.allowed() && this.state !== "leaving" && this.far(trip.spot) < R.showM, { ...R.ring, radius: trip.radius });
  }

  private far(p: Point): number { return Math.hypot(this.me.x - p.x, this.me.z - p.z); }

  update(dt: number): void {
    this.me = this.pose();
    this.ring.update();
    const free = this.host.allowed() && !this.host.talking(), from = this.far(this.trip.spot), inRing = free && from <= this.trip.inM;
    if (this.state === "coming" || this.state === "waiting") {
      if (from > R.cancelM) { if (this.aboard) this.park(); else this.cancel(); }
    }
    this.drive(dt);
    const board = this.state === "waiting" && free && (inRing || (!!this.car && this.far(this.car.position) <= R.boardM));
    this.say(this.state === "idle" && inRing ? this.trip.offer : board ? "Get in" : "");
    if (!this.prompt || !this.input.pressed("KeyE")) return;
    if (this.state === "idle") this.call();
    else { this.say(""); this.aboard = true; this.host.travel(); }
  }

  private call(): void {
    const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)]!;
    this.driver = pick(DRIVERS);
    this.state = "coming";
    this.s = 0;
    this.car = this.build();
    this.say("");
    this.events.emit("toast", { title: `${this.driver} is on the way`, body: `${pick(RATINGS)} stars, driving ${pick(CARS)}.` });
  }

  private cancel(): void {
    this.state = "leaving";
    const gripe = GRIPES[Math.floor(Math.random() * GRIPES.length)]!;
    this.events.emit("toast", { title: `${this.driver} rated you 1 star`, body: `"${gripe}"` });
  }

  private drive(dt: number): void {
    const car = this.car;
    if (!car) return;
    // Indoors (we got in, or were sent elsewhere) the street is out of sight: put the car away.
    if (this.pose().y > CONFIG.kartRace.indoorY) return this.park();
    const stop = this.state === "leaving" ? null : this.stop;
    const ahead = pathAt(this.trip.path, this.s + R.lookM);
    if (this.far(ahead) > R.clearM) this.s = Math.min(this.total, this.s + carSpeed(this.s, stop) * dt);
    if (stop !== null) {
      this.s = Math.min(this.s, stop);
      // Someone standing where it pulls up is close enough to get in.
      if (this.state === "coming" && (this.s >= stop || (this.s > stop - R.boardM && this.far(ahead) <= R.clearM))) this.state = "waiting";
    } else if (this.s >= this.total) return this.park();
    this.place(car);
  }

  private place(car: Mesh): void {
    const p = pathAt(this.trip.path, this.s);
    car.position.set(p.x, this.host.floorAt(p.x, p.z), p.z);
    car.rotation.y = p.yaw;
  }

  /** For walking into: only while it stands still, so it can never push anyone about. */
  readonly solid = (visit: (c: Circle) => void): void => {
    const car = this.car;
    if (!car || this.state !== "waiting") return;
    for (const k of [-1.3, 1.3]) visit({ x: car.position.x + Math.sin(car.rotation.y) * k, z: car.position.z + Math.cos(car.rotation.y) * k, r: R.solidR, y0: car.position.y, h: 1.5 });
  };

  readonly lights = (light: LightCar): void => { const c = this.car; if (c) light(CAR_LAMPS.sedan, c.position.x, c.position.y, c.position.z, c.rotation.y, 0, this.state === "waiting"); };

  private build(): Mesh {
    const car = buildCarMesh(this.scene, R.color);
    car.isVisible = true; // built hidden, for instances
    const sign = MeshBuilder.CreateBox("rideHailSign", { width: 0.7, height: 0.22, depth: 0.18 }, this.scene);
    const lit = new StandardMaterial("rideHailSign", this.scene);
    lit.emissiveColor = new Color3(1, 0.3, 0.75);
    lit.disableLighting = true;
    sign.material = lit;
    sign.position.set(0, 1.62, 0);
    sign.parent = car;
    sign.isPickable = false;
    car.isPickable = false;
    this.place(car);
    return car;
  }

  private park(): void {
    this.car?.getChildMeshes()[0]?.material?.dispose();
    this.car?.dispose();
    this.car = null;
    this.state = "idle";
    this.aboard = false;
  }

  private say(text: string): void {
    if (text === this.prompt) return;
    this.prompt = text;
    this.events.emit("activityPrompt", { text });
  }

  dispose(): void { this.park(); this.ring.dispose(); this.say(""); }
}
