// A kicked football from the foot until it lies still. The same tee, needle and seed fly the same way on every screen, whatever its frame rate.
import { Ray, Vector3, type AbstractMesh, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { bounceOff, kickDistance, kickVelocity, launch, onField, stepFlight, toLocal, toWorld, zoneHalf, type End, type Flight } from "../modes/kick";
import type { Kick } from "../net/kickBoard";
import { FixedStep } from "../player/fixedStep";
import { hitNormal } from "../world/packedMesh";
import { mulberry32, type Rng } from "./ambientMath";

const K = CONFIG.fieldGoal, MAX_STEPS = 60; // a quarter of a second

export class KickFlight {
  f: Flight;
  floor = 0; // under the ball, from the turf
  private sec = 0;
  private readonly clock = new FixedStep(1 / K.stepSec, MAX_STEPS);
  private readonly end: End;
  private readonly rnd: Rng;

  /** turf: its height in the world. through: a body the ball never meets. */
  constructor(private readonly scene: Scene, kick: Kick, seed: number, private readonly turf: number, private readonly floorAt: (x: number, z: number) => number, private readonly through: AbstractMesh) {
    this.end = kick.end;
    this.rnd = mulberry32(seed);
    this.f = launch(kick, kickVelocity(kick, kick.needle, zoneHalf(kickDistance(kick), kick.upright)));
  }

  /** False once it is over. */
  advance(dt: number): boolean {
    const f = this.f;
    if (f.rest || this.sec > K.liveSec) return false;
    this.sec += dt;
    const inside = onField(this.end, f.p), at = toWorld(this.end, f.p), ground = inside ? 0 : this.floorAt(at.x, at.z) - this.turf;
    this.floor = ground > f.p.y + K.ball.halfLength ? -Infinity : ground; // the ray below meets walls and stands
    let next = f;
    for (let n = this.clock.advance(dt); n > 0; n--) next = stepFlight(next, K.stepSec, this.floor, this.rnd);
    this.f = inside && onField(this.end, next.p) ? next : this.hitWall(f, next);
    return true;
  }

  /** The ball between two steps, so it moves evenly on any screen. */
  get drawn(): Flight {
    const { f } = this, k = f.rest ? 0 : this.clock.alpha * K.stepSec;
    return { ...f, p: { x: f.p.x + f.v.x * k, y: f.p.y + f.v.y * k, z: f.p.z + f.v.z * k } };
  }

  /** Where it is in the world. */
  get at(): { x: number; y: number; z: number } { const p = this.f.p, s = toWorld(this.end, p); return { x: s.x, y: this.turf + p.y, z: s.z }; }

  /** Bounce off the stands, the walls and the boards behind the posts. */
  private hitWall(f: Flight, next: Flight): Flight {
    const world = (p: Flight["p"]): Vector3 => { const s = toWorld(this.end, p); return new Vector3(s.x, this.turf + p.y, s.z); };
    const from = world(f.p), to = world(next.p);
    if (Vector3.DistanceSquared(from, to) < 1e-8) return next;
    const hit = this.scene.pickWithRay(Ray.CreateNewFromTo(from, to), (m) => m !== this.through && m.isEnabled() && m.checkCollisions && m.isPickable);
    const n = hit?.hit ? hitNormal(hit) : null;
    if (!n) return next;
    const o = toWorld(this.end, { x: 0, z: 0 }), l = toLocal(this.end, { x: o.x + n.x, z: o.z + n.z });
    const facing = l.x * next.v.x + n.y * next.v.y + l.z * next.v.z > 0 ? -1 : 1; // either side of a thin wall
    return { ...next, p: f.p, v: bounceOff(next.v, { x: l.x * facing, y: n.y * facing, z: l.z * facing }, K.bounce.turf), spinRate: next.spinRate * -K.bounce.turf };
  }
}
