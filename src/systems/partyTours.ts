import type { Scene } from "@babylonjs/core";
import { downtown } from "../../shared/broadway/frame";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { Avatar } from "../player/avatar";
import { avatarPose } from "../player/avatarAnim";
import { broadwayLook } from "../player/broadwayLook";
import { randomLook } from "../player/character";
import type { Walker } from "../player/walker";
import { mulberry32 } from "../props/ambientMath";
import { tours, tourAt, tourExit, tourPoint, tourSeats, type Tour, type TourPose, type TourSeat } from "../props/broadwayTours";
import type { Circle } from "../props/colliders";
import type { FurnitureSeat } from "../props/furnitureSeats";
import { buildTour, TOUR_LAMPS } from "../world/broadwayTours";
import type { LightCar } from "../world/carLightMath";

const T = CONFIG.broadway.tours;
type Floor = (x: number, z: number) => number;
type Passenger = TourSeat & { avatar: Avatar; role: "guest" | "driver" | "dance" };

class TourVehicle {
  readonly model;
  readonly free: { local: TourSeat; seat: FurnitureSeat }[] = [];
  private guests: Passenger[] = [];
  readonly circles: Circle[] = [];
  stopped = false;
  private spots: TourSeat[];

  constructor(private scene: Scene, readonly kind: Tour) {
    this.model = buildTour(scene, kind);
    this.spots = tourSeats(kind);
    // Leave an open pair on either side for friends. Other seats are always occupied.
    for (const local of this.spots.filter((s) => Math.abs(s.z + 0.5) < 0.8)) {
      this.free.push({ local, seat: { ...local, y: 0, height: T[kind].seat, kind: "bench", tour: { id: tours.indexOf(kind) * 4 + this.free.length, exit: { x: 0, y: 0, z: 0 } } } });
    }
    for (let i = 0; i < (kind === "express" ? 8 : 5); i++) this.circles.push({ x: 0, z: 0, y0: 0, h: kind === "express" ? T.express.height : 2.8, r: 1.25 });
  }

  private fill(): void {
    const rng = mulberry32(this.kind === "bus" ? 735 : 98);
    const add = (spot: TourSeat, role: Passenger["role"]) => {
      const avatar = new Avatar(this.scene, broadwayLook(randomLook(rng), Math.floor(rng() * 1e6)));
      avatar.root.parent = this.model.root;
      avatar.place(spot.x, T[this.kind].floor, spot.z, spot.yaw);
      avatar.setVisible(true);
      this.guests.push({ ...spot, role, avatar });
    };
    for (const s of this.spots) if (!this.free.some((q) => q.local === s)) add(s, "guest");
    if (this.kind === "tavern") add({ x: 0, z: 2, yaw: 0 }, "driver");
    else {
      const positions = this.kind === "express" ? [-4.6, -3.15, -1.7, -0.25, 1.15] : [-1.9, 0.1];
      positions.forEach((z, i) => add({ x: 0, z, yaw: i % 2 ? -0.55 : 0.55 }, "dance"));
    }
  }

  move(p: TourPose, floor: Floor, seconds: number, distance: number): void {
    const { root, wheels, glow, pedals } = this.model, spec = T[this.kind];
    root.setEnabled(true);
    this.stopped = p.stopped;
    const axle = spec.length / 2 - 0.8;
    const front = floor(...tourPoint(p, 0, axle)), rear = floor(...tourPoint(p, 0, -axle));
    const y = (front + rear) / 2, pitch = Math.atan2(rear - front, axle * 2);
    const crank = p.distance * 2 * Math.PI * T.pedalTurns / T.spacing;
    root.position.set(p.x, y, p.z);
    root.rotation.set(pitch, p.yaw, 0);
    for (const wheel of wheels) wheel.rotation.x = Math.sign(wheel.position.x) * p.distance / spec.radius;
    for (const { mesh, side, leg } of pedals) {
      mesh.position.x = side * (0.56 - leg * T.crankRadius * Math.sin(crank));
      mesh.position.y = spec.floor + 0.14 + leg * T.crankRadius * Math.cos(crank);
    }
    const pulse = 0.82 + Math.sin(seconds * 5) * 0.17;
    glow.emissiveColor.set(pulse, pulse, pulse);
    this.circles.forEach((c, i) => { [c.x, c.z] = tourPoint(p, 0, (i / (this.circles.length - 1) - 0.5) * (spec.length - 2)); c.y0 = y; });
    const [x, z] = tourExit(p), exit = { x, y: floor(x, z), z };
    for (const { seat, local } of this.free) {
      [seat.x, seat.z] = tourPoint(p, local.x, local.z * Math.cos(pitch) + spec.floor * Math.sin(pitch));
      seat.y = y + spec.floor * Math.cos(pitch) - local.z * Math.sin(pitch);
      seat.yaw = p.yaw + local.yaw;
      seat.tour!.exit = exit;
      seat.tour!.crank = this.kind === "tavern" ? crank : undefined;
    }
    if (distance < T.actors && !this.guests.length) this.fill();
    this.guests.forEach(({ avatar, role }, i) => {
      avatar.setVisible(distance < T.actors);
      if (distance >= T.actors) return;
      const dance = role === "dance", time = seconds % 3600 + i * 0.77;
      avatar.apply(avatarPose({ mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time, climbT: 0,
        seat: dance ? undefined : "bench", seatHeight: role === "driver" ? 0.5 : spec.seat, scale: avatar.root.scaling.y,
        pedalAngle: this.kind === "tavern" && role === "guest" ? crank : undefined,
        emote: dance ? { kind: "dance", elapsed: time % CONFIG.emotes.duration.dance } : undefined }));
    });
  }

  dispose(): void {
    for (const g of this.guests) g.avatar.dispose();
    this.model.root.dispose(false, true);
  }
}

export class PartyTours implements System {
  private fleet = new Map<Tour, TourVehicle>();
  private prompt = "";
  private aboard = false;

  constructor(private scene: Scene, private walker: Walker, private input: Input, private events: EventBus,
    private floor: Floor, private occupied: (id: number) => boolean, private clock = () => Date.now() / 1000) {}

  seat = (id: number): FurnitureSeat | undefined => {
    const v = this.fleet.get(tours[Math.floor(id / 4)]!);
    return v?.model.root.isEnabled() ? v.free[id % 4]?.seat : undefined;
  };

  colliders = (visit: (circle: Circle) => void): void => {
    for (const v of this.fleet.values()) if (v.model.root.isEnabled()) for (const c of v.circles) visit(c);
  };

  lights = (light: LightCar): void => {
    for (const { kind, stopped, model: { root } } of this.fleet.values()) if (root.isEnabled()) light(TOUR_LAMPS[kind], root.position.x, root.position.y, root.position.z, root.rotation.y, root.rotation.x, stopped);
  };

  update(): void {
    const w = this.walker, at = w.pose, seconds = this.clock(), key = CONFIG.entrances.interaction.key;
    if (!downtown(at.x) && !this.fleet.size) return;
    let nearest: FurnitureSeat | undefined, best: number = T.reach, name = "";
    for (const kind of tours) {
      let v = this.fleet.get(kind);
      const p = tourAt(kind, seconds), d = Math.hypot(at.x - p.x, at.z - p.z);
      const riding = !!w.sitting && v?.free.some((q) => q.seat === w.sitting);
      if (!riding && (!downtown(at.x) || w.indoors || d > T.draw)) { v?.model.root.setEnabled(false); continue; }
      if (!v) this.fleet.set(kind, v = new TourVehicle(this.scene, kind));
      v.move(p, this.floor, seconds, d);
      if (!w.canSit || !w.canPlayBall || w.inGame() || w.talkingTo !== null || w.indoors) continue;
      for (const { seat } of v.free) {
        const dist = Math.hypot(at.x - seat.x, at.z - seat.z);
        if (dist >= best || Math.abs(at.y - seat.y) > T.heightTolerance || this.occupied(seat.tour!.id)) continue;
        nearest = seat; best = dist; name = T[kind].name;
      }
    }
    if (w.sitting?.tour && w.enabled && (this.input.pressed(key) || this.input.pressed("Space"))) w.stand();
    else if (nearest && this.input.pressed(key)) w.sit(nearest);
    const aboard = !!w.sitting?.tour, prompt = !aboard && nearest ? "Board " + name : "";
    if (prompt !== this.prompt) { this.prompt = prompt; this.events.emit("doorPrompt", { text: prompt }); }
    if (aboard !== this.aboard) { this.aboard = aboard; this.events.emit("aboardTip", { text: aboard ? "Hop off at the sidewalk" : "" }); }
  }

  dispose(): void { for (const v of this.fleet.values()) v.dispose(); }
}
