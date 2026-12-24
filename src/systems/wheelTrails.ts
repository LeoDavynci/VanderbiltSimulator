import type { Scene } from "@babylonjs/core";
import type { System } from "../core/game";
import { fordAt } from "../world/lake";
import type { Walker } from "../player/walker";
import { SnowTracks } from "../vehicles/snowTracks";
import { WheelSplash } from "../vehicles/wheelSplash";
import { MAX_WHEELS, snowStrength, speedFromMove, splashRate, wheelContacts, type TrailKind } from "../vehicles/wheelTrailMath";
import { CONFIG } from "../core/config";

const SN = CONFIG.wheelTrails.snow;

/** What the trails need of the weather, the rides and the ground. */
export interface WheelTrailHost {
  snowCover: () => number; // snow on the ground, 0..1
  rain: () => number; // how hard it rains, 0..1
  rideKind: () => TrailKind | null; // what the player rides or drives right now
  fsae: () => boolean; // driving the Formula SAE car (narrower than a sedan)
  heightAt: (x: number, z: number) => number; // terrain, with ramps
}

/**
 * Marks and spray behind the player's wheels: in snow every wheel leaves a thin track that fades in about lifeSec seconds,
 * in rain or in the lake the wheels flick spray up and back, more of it the faster you go. Only the local player; bike, scooter, onewheel and car.
 */
export class WheelTrails implements System {
  private readonly tracks: SnowTracks;
  private readonly splash: WheelSplash;
  private readonly contact: number[] = new Array<number>(MAX_WHEELS * 2).fill(0);
  private readonly owed = new Float64Array(MAX_WHEELS); // fractional drops owed per wheel
  private lastX = 0;
  private lastZ = 0;
  private fresh = false; // lastX and lastZ hold last frame's position
  private speed = 0;

  constructor(scene: Scene, private readonly walker: Walker, private readonly host: WheelTrailHost) {
    this.tracks = new SnowTracks(scene);
    this.splash = new WheelSplash(scene);
  }

  update(dt: number): void {
    const w = this.walker, kind = w.enabled && !w.indoors && !w.airborne ? this.host.rideKind() : null;
    if (!kind) {
      this.fresh = false;
      this.speed = 0;
      for (let i = 0; i < MAX_WHEELS; i++) { this.tracks.lift(i); this.owed[i] = 0; }
    } else this.ride(kind, dt);
    this.tracks.update(dt);
    this.splash.update(dt);
  }

  private ride(kind: TrailKind, dt: number): void {
    const p = this.walker.pose;
    this.speed = this.fresh ? speedFromMove(Math.hypot(p.x - this.lastX, p.z - this.lastZ), dt) : 0;
    this.lastX = p.x; this.lastZ = p.z; this.fresh = true;
    const n = wheelContacts(kind, p.x, p.z, p.yaw, this.contact, kind === "car" && this.host.fsae());
    const cover = this.host.snowCover(), marking = snowStrength(cover) > 0 && this.speed >= SN.minSpeed;
    const rain = this.host.rain();
    for (let i = 0; i < n; i++) {
      const x = this.contact[i * 2]!, z = this.contact[i * 2 + 1]!, ground = this.host.heightAt(x, z);
      if (marking) this.tracks.lay(i, x, z, ground, p.y, kind, cover); else this.tracks.lift(i);
      const wet = fordAt(x, ground, z), rate = splashRate(kind, this.speed, Math.max(rain, wet)); // the lake throws spray like a downpour
      if (rate <= 0) { this.owed[i] = 0; continue; }
      let owed = this.owed[i]! + rate * dt;
      const y = wet > 0 || Math.abs(ground - p.y) < SN.maxStep ? ground : p.y;
      while (owed >= 1) { this.splash.emit(x, y, z, p.yaw, this.speed); owed -= 1; }
      this.owed[i] = owed;
    }
  }
}
