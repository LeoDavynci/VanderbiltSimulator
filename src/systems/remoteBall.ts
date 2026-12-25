import { Quaternion, Vector3, type InstancedMesh, type Mesh } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { V3 } from "../modes/snow";
import type { BallEvent } from "../net/sports";
import { BODY_REST, ballPose, ease, easeBody, holdHands, holdSpot, mixV, shotBody, shotHands, shotSpot, type BallBody, type HandTarget } from "../player/ballPose";
import { FixedStep } from "../player/fixedStep";
import { feetAt, layHand, scaleV, toLocal, toWorld } from "../player/handFrame";
import { SolidProbe } from "../player/solidProbe";
import { flyBall, newBall, type Ball } from "../sim/ballPhysics";
import { backspin } from "../sim/shotMeter";
import { BallFire } from "../world/ballFire";
import type { RemotePlayer } from "./remotePlayer";
import type { Coming, SportWorld } from "./remoteSports";

const B = CONFIG.basketball, S = B.shot, P = B.pose;

/** Another player's basketball and what their body does with it: src/systems/basketball.ts played back from what they tell (src/net/sports.ts). */
export class RemoteBall {
  private state: "none" | "hold" | "catch" | "shoot" | "loose" = "none";
  private playing = true;
  private t = 0; // seconds in this state
  private ball: Ball = newBall({ x: 0, y: 0, z: 0 });
  private readonly clock = new FixedStep(B.ball.hz, B.ball.maxSteps);
  private from: V3 | null = null; // where the ball was when this state began: from the feet for a shot (null until the first frame of it), in the world for a catch
  private fromV: V3 = { x: 0, y: 0, z: 0 };
  private fetched = false; // it comes out of nowhere
  private takeSec: number = B.catchSec;
  private hoop = -1;
  private under = false; // thrown from right below the ring, and still on its way
  private shotT = -1; // seconds since the shot began, through the follow through; -1 when there is none
  private letGo = 0; // seconds left of the arms coming down
  private body: BallBody = { ...BODY_REST };
  private planted = 1;
  private grip: [number, number] = [0, 0];
  private feet = 0; // the floor under the player when last on it
  private deck = -Infinity; // the last built floor the ball bounced on
  private lit = false;
  private readonly spin = new Quaternion();
  private readonly solids: SolidProbe;
  private readonly fire: BallFire;

  constructor(private readonly w: SportWorld, private readonly mesh: InstancedMesh, private readonly shadow: Mesh) {
    this.solids = new SolidProbe(() => w.walker.solidMeshes, B.ball.solidPad);
    this.fire = new BallFire(w.scene, mesh, false);
    mesh.rotationQuaternion = Quaternion.Identity();
  }

  /** The next thing they did. late: seconds since then, when we came in after it. */
  receive(e: BallEvent, late: number): void {
    const none = this.state === "none";
    this.playing = true;
    this.lit = !!e.fire;
    this.t = 0;
    if (e.a === "fly") return this.letFly(e, late);
    this.shotT = -1;
    if (e.a === "take") {
      this.fetched = e.how === "new" || none;
      this.from = { ...this.ball.p };
      this.fromV = { ...this.ball.v };
      this.takeSec = e.how === "scoop" && !this.fetched ? B.scoopSec : B.catchSec;
      this.state = "catch";
    } else if (e.a === "shoot") {
      this.hoop = e.hoop;
      this.from = null;
      this.shotT = 0;
      this.state = "shoot";
    } else this.state = "hold";
  }

  private letFly(e: Extract<BallEvent, { a: "fly" }>, late: number): void {
    const h = this.w.court.hoops[e.hoop];
    this.hoop = e.hoop;
    this.ball = newBall(e.p, e.v, e.drop ? undefined : backspin(e.v));
    this.under = !!h && Math.hypot(h.x - e.p.x, h.z - e.p.z) < S.underM;
    this.shotT = e.drop ? -1 : S.releaseSec + late;
    this.deck = this.feet;
    this.clock.reset();
    this.state = "loose";
    for (let left = Math.min(late, CONFIG.remoteSports.catchUpSec); left > 0; left -= 0.1) this.fly(Math.min(0.1, left), true);
  }

  /** They stopped: the ball stays where it falls. */
  stop(): void {
    this.playing = false;
    if (this.state !== "loose") this.state = "none";
    this.shotT = -1;
    this.letGo = S.lowerSec;
  }

  /** Too far off to draw. A ball in the air is lost, one in the hands is there again when they are. */
  away(): void {
    if (this.state === "loose") this.state = "none";
    this.show(false);
  }

  update(dt: number, who: RemotePlayer, coming: Coming): void {
    this.t += dt;
    const at = who.shown!, a = who.body, f = feetAt(a.root.position, a.root.rotation.y), k = a.restScale;
    if (at.grounded) this.feet = at.y;
    this.planted += ((at.grounded ? 1 - ease(P.moveFrom, P.moveTo, at.speed) : 0) - this.planted) * (1 - Math.exp(-B.ease * 1.5 * dt));
    let want: BallBody = { ...BODY_REST }, rate: number = B.ease, hands: [HandTarget | null, HandTarget | null] = [null, null];
    const spot = scaleV(holdSpot(false, Math.sin(this.t * P.bobHz * Math.PI * 2) * P.bob * Math.min(1, 0.3 + at.speed / 3)), k);
    if (this.state === "hold" || this.state === "catch") {
      let weight = 1, low = false;
      this.ball.p = toWorld(f, spot);
      if (this.state === "catch") {
        const c = this.t / this.takeSec, scoop = this.takeSec === B.scoopSec, grab = scoop ? P.scoopAt : P.catchAt;
        if (!this.fetched) {
          const slow = (1 - Math.exp(-6 * this.t)) / 6, o = this.from!, v = this.fromV;
          low = scoop && c < P.scoopUp;
          this.ball.p = mixV({ x: o.x + v.x * slow, y: o.y + (low ? 0 : v.y * slow * 0.5), z: o.z + v.z * slow }, this.ball.p, ease(grab, 1, c));
        }
        weight = this.fetched ? ease(0, 0.6, c) : ease(0, grab, c);
        if (c >= 1) { this.state = "hold"; this.t = 0; }
      }
      hands = holdHands(toLocal(f, this.ball.p), weight);
      want = low ? { drop: P.scoopDrop, rise: 0, lean: P.scoopLean, twist: 0, nod: 0.2, low: 1 } : { drop: P.stanceDrop, rise: 0, lean: P.holdLean, twist: 0, nod: 0, low: 0 };
    }
    if (this.shotT >= 0) {
      if (this.state === "shoot") {
        // It waits at the set point until the throw is near: we know of that a moment before it is due, so the rise ends right on it.
        this.shotT = Math.min(this.shotT + dt, Math.max(S.loadSec, S.releaseSec - (coming?.event.g === "ball" && coming.event.a === "fly" ? coming.sec : Infinity)));
        this.from ??= holdSpot(false);
        this.ball.p = toWorld(f, scaleV(shotSpot(this.shotT, false, this.from), k));
      } else this.shotT += dt;
      hands = shotHands(this.shotT, this.state === "shoot" ? toLocal(f, this.ball.p) : scaleV(shotSpot(S.releaseSec, false, holdSpot(false)), k), false);
      const h = this.w.court.hoops[this.hoop];
      want = shotBody(this.shotT, h ? Math.atan2(h.y - at.y - CONFIG.student.eyeHeight, Math.hypot(h.x - at.x, h.z - at.z)) : 0);
      rate = B.ease * 2.5;
      if (this.shotT > S.releaseSec + S.followSec + S.lowerSec) this.shotT = -1;
    }
    this.body = easeBody(this.body, want, dt, rate);
    if (!this.playing) {
      this.letGo = Math.max(0, this.letGo - dt);
      if (this.letGo > 0) hands = holdHands(spot, ease(0, S.lowerSec, this.letGo));
    }
    this.grip = [hands[0]?.weight ?? 0, hands[1]?.weight ?? 0];
    who.sport = this.playing || this.letGo > 0 ? (pose) => ballPose(pose, this.body, this.planted, this.grip) : null;
    if (who.sport) hands.forEach((h, side) => { if (h) layHand(a, side as 0 | 1, h, f); });
    if (this.state === "loose") this.fly(dt);
    this.draw(dt);
  }

  private fly(dt: number, silent = false): void {
    const b = this.ball, ear = this.w.walker.pose;
    const hit = (what: "floor" | "ring" | "board" | "pole" | "wall" | "net", speed: number): void => { if (!silent) this.w.audio.from(Math.hypot(b.p.x - ear.x, b.p.z - ear.z), () => this.w.audio.basketball({ what, speed })); };
    flyBall(b, this.clock.advance(dt), this.clock.h, { floor: (x, z) => this.w.court.floorUnder({ x, y: b.p.y, z }), hoops: this.w.court.hoops, solid: (p, r) => this.solids.at(p, r) }, () => this.under, {
      touch: (what, speed, hoop) => {
        if (what === "floor") { this.deck = b.p.y - B.ball.r; if (hoop < 0) this.under = false; }
        hit(what, speed);
      },
      made: (hoop) => { if (hoop === this.hoop) this.under = false; hit("net", -b.v.y); },
    });
  }

  private show(on: boolean): void {
    this.mesh.setEnabled(on);
    this.shadow.setEnabled(on);
    this.fire.burn(on && this.playing && this.lit);
  }

  private draw(dt: number): void {
    const b = this.ball, loose = this.state === "loose", m = this.mesh;
    this.show(this.state !== "none");
    if (this.state === "none") return;
    this.w.court.swing(dt, b.p);
    m.position.set(b.p.x, b.p.y, b.p.z);
    m.scaling.setAll(this.state === "catch" && this.fetched ? ease(0, 0.4, this.t / this.takeSec) : 1);
    const rate = loose ? Math.hypot(b.w.x, b.w.y, b.w.z) : 0;
    if (rate > 1e-3) {
      Quaternion.RotationAxisToRef(new Vector3(b.w.x / rate, b.w.y / rate, b.w.z / rate), rate * dt, this.spin);
      this.spin.multiplyToRef(m.rotationQuaternion!, m.rotationQuaternion!);
      m.rotationQuaternion!.normalize();
    }
    const low = b.p.y - B.ball.r, ground = this.w.court.floorUnder(b.p), deck = loose ? this.deck : this.feet, floor = deck > ground && deck < ground + 2 && low > deck - 0.1 ? deck : ground, up = Math.max(0, low - floor);
    this.shadow.position.set(b.p.x, floor + P.shadowUp, b.p.z);
    this.shadow.scaling.setAll(1 + up * 0.35);
    this.shadow.visibility = Math.max(0, 1 - up / P.shadowM);
  }

  dispose(): void { this.fire.dispose(); this.mesh.dispose(); this.shadow.dispose(); }
}
