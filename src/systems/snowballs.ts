import { hitNormal } from "../world/packedMesh";
import { Color3, MeshBuilder, Ray, StandardMaterial, Vector3, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { aimingAtFeet, ballAt, type V3 } from "../modes/snow";
import type { SnowThrow, SnowThrown } from "../net/protocol";
import type { Walker } from "../player/walker";
import { PropSet, type Prop } from "./crowdProps";

const C = CONFIG.snow;

interface Ball {
  origin: V3;
  velocity: V3;
  pos: V3;
  age: number;
  thrower: number | null; // null for our own projectile
}

interface SnowballHost {
  connected(): boolean;
  canThrow(): boolean;
  snowAt(material: string, x: number, z: number, up: number): number;
  broadcast(shot: SnowThrow): void;
  contact(from: V3, to: V3, limit: number, thrower: number | null): number | null;
  hit(id: number, yaw: number): void;
}

export class Snowballs implements System {
  private readonly balls: Ball[] = [];
  private readonly display: PropSet;
  private readonly material: StandardMaterial;
  private cooldown = 0;
  private held = false;

  constructor(
    private readonly scene: Scene,
    private readonly input: Input,
    private readonly events: EventBus,
    private readonly walker: Walker,
    private readonly heightAt: (x: number, z: number) => number,
    private readonly host: SnowballHost,
  ) {
    const mesh = MeshBuilder.CreateSphere("snowballs", { diameter: C.ballRadius * 2, segments: C.projectileSegments }, scene);
    this.material = new StandardMaterial("snowballs", scene);
    this.material.diffuseColor = Color3.White();
    mesh.material = this.material;
    this.display = new PropSet(mesh, C.maxBalls);
    mesh.setEnabled(false);
  }

  get holdingSnowball(): boolean { return this.held; }

  receive(shot: SnowThrown): void {
    this.add(shot, shot.id);
  }

  clear(): void {
    this.balls.length = 0;
    this.display.set([]);
    this.display.mesh.setEnabled(false);
    this.cooldown = 0;
    this.held = false;
  }

  update(dt: number): void {
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (!this.walker.mouseSwingBlocked && !this.walker.squirrel && this.input.pressed(C.throwKey) // a squirrel's F is its bite && this.cooldown === 0
      && this.host.connected() && this.host.canThrow()) {
      if (this.held) this.throwBall();
      else this.held = this.pickUp();
    }
    if (this.walker.down || this.walker.squirrel) this.held = false;
    if (!this.balls.length || dt <= 0) return;

    const visible: Prop[] = [];
    for (let i = 0; i < this.balls.length;) {
      const ball = this.balls[i]!;
      if (this.step(ball, dt)) {
        visible.push({ ...ball.pos, yaw: 0 });
        i++;
      } else this.balls.splice(i, 1);
    }
    this.display.set(visible);
    this.display.mesh.setEnabled(visible.length > 0);
  }

  private pickUp(): boolean {
    const { origin, dir } = this.walker.aim;
    if (!this.walker.motion.grounded || this.walker.sitting || !aimingAtFeet(dir, C.pickupPitchDeg)) return false;
    const ray = new Ray(origin, dir, C.pickupReach);
    const hit = this.scene.pickWithRay(ray, (mesh) => mesh !== this.walker.body && mesh.isEnabled() && mesh.isVisible
      && (mesh.checkCollisions || mesh.name.startsWith("paths_")));
    const point = hit?.pickedPoint, material = hit?.pickedMesh?.material, normal = hit && hitNormal(hit);
    if (!point || !material || !normal || Math.abs(point.y - this.walker.pose.y) > C.pickupFloorTolerance) return false;
    return this.host.snowAt(material.name, point.x, point.z, normal.y) >= C.pickupSnowMin;
  }

  private throwBall(): void {
    this.held = false;
    const { origin, dir } = this.walker.aim;
    const shot: SnowThrow = {
      t: "snow",
      origin: { x: origin.x, y: origin.y, z: origin.z },
      direction: { x: dir.x, y: dir.y, z: dir.z },
    };
    this.add(shot, null);
    this.host.broadcast(shot);
    this.cooldown = C.cooldownSec;
  }

  private add({ origin, direction }: SnowThrow, thrower: number | null): void {
    if (this.balls.length >= C.maxBalls) this.balls.shift();
    const velocity = { x: direction.x * C.ballSpeed, y: direction.y * C.ballSpeed, z: direction.z * C.ballSpeed };
    this.balls.push({ origin, velocity, pos: origin, age: 0, thrower });
  }

  private step(ball: Ball, dt: number): boolean {
    const count = Math.ceil(dt / C.projectileStepSec);
    for (let i = 0; i < count; i++) {
      if (!this.sweep(ball, dt / count)) return false;
    }
    return true;
  }

  private sweep(ball: Ball, dt: number): boolean {
    ball.age += dt;
    if (ball.age >= C.ballLifeSec) return false;
    const from = ball.pos, to = ballAt(ball.origin, ball.velocity, ball.age, C.projectileGravity);
    // Start detection at eye height so walls catch throws even right next to the player.
    const start = new Vector3(from.x, from.y, from.z), end = new Vector3(to.x, to.y, to.z);
    const ray = Ray.CreateNewFromTo(start, end);
    const wall = this.scene.pickWithRay(ray, (mesh) => mesh !== this.walker.body && mesh.isEnabled() && mesh.checkCollisions && mesh.isPickable);
    const startHeight = from.y - this.heightAt(from.x, from.z) - C.ballRadius;
    const endHeight = to.y - this.heightAt(to.x, to.z) - C.ballRadius;
    const groundFraction = startHeight < 0 ? 0 : endHeight < 0 ? startHeight / (startHeight - endHeight) : Infinity;
    const limit = Math.min(wall?.hit ? wall.distance / ray.length : Infinity, groundFraction);
    const hit = this.host.contact(from, to, limit, ball.thrower);
    if (hit !== null && ball.thrower === null && this.host.connected()) {
      this.host.hit(hit, Math.atan2(ball.velocity.x, ball.velocity.z));
      this.events.emit("bop", { slap: false });
    }
    ball.pos = to;
    return hit === null && !Number.isFinite(limit);
  }

  dispose(): void {
    this.clear();
    this.display.dispose();
    this.material.dispose();
  }
}
