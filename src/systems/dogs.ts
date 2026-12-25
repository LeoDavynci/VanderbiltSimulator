import { downtown } from "../../shared/broadway/frame";
import type { Mesh, Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import { mulberry32 } from "../props/ambientMath";
import { writeMatrix } from "../props/instanceLod";
import { buildDogMeshes } from "../world/eventMeshes";
import type { Crowd } from "./crowd";

const D = CONFIG.dogs;
type Pt = { x: number; z: number };
interface Dog { owner: number; x: number; z: number; yaw: number; phase: number; speed: number; wag: number; bark: number; scale: number }
const COATS: readonly (readonly [number, number, number])[] = [[0.86, 0.66, 0.36], [0.3, 0.2, 0.14], [0.93, 0.9, 0.84], [0.22, 0.22, 0.25], [0.62, 0.36, 0.2]];

/** Pure: where a dog wants to be. Beside its owner, or straining after prey as far as the leash lets it. */
export function dogGoal(owner: { x: number; z: number; yaw: number }, prey: Pt | null, leash: number, heel: number): Pt & { lunging: boolean } {
  if (prey) { const dx = prey.x - owner.x, dz = prey.z - owner.z, d = Math.hypot(dx, dz) || 1, r = Math.min(leash, Math.max(0, d - 0.6)); return { x: owner.x + (dx / d) * r, z: owner.z + (dz / d) * r, lunging: true }; }
  const s = Math.sin(owner.yaw), c = Math.cos(owner.yaw);
  return { x: owner.x - c * heel + s * 0.5, z: owner.z + s * heel + c * 0.5, lunging: false };
}

/** A few dogs out with walkers near the player. Squirrels interest them, the player as a squirrel most of all, and people stop to say hello. Four draw calls for all of them. */
export class Dogs implements System {
  private rng = mulberry32(CONFIG.crowd.seed + 411);
  private dogs: Dog[] = [];
  private t = 0;
  private body = new Float32Array(16 * D.count);
  private leg = new Float32Array(16 * 4 * D.count);
  private tail = new Float32Array(16 * D.count);
  private leash = new Float32Array(16 * D.count);
  private meshes: ReturnType<typeof buildDogMeshes>;
  private owns: readonly (readonly [Mesh, Float32Array, number])[];

  constructor(scene: Scene, private crowd: Crowd, private heightAt: (x: number, z: number) => number, private player: () => Pt, private prey: (x: number, z: number, r: number) => Pt | null, private onBark: (x: number, y: number, z: number) => void) {
    this.meshes = buildDogMeshes(scene);
    this.owns = [[this.meshes.body, this.body, 1], [this.meshes.leg, this.leg, 4], [this.meshes.tail, this.tail, 1], [this.meshes.leash, this.leash, 1]];
    for (const [m, buf, per] of this.owns) {
      m.thinInstanceSetBuffer("matrix", buf, 16, false);
      if (m !== this.meshes.leash) m.thinInstanceSetBuffer("color", new Float32Array(Array.from({ length: D.count * per }, (_, k) => [...COATS[Math.floor(k / per) % COATS.length]!, 1]).flat()), 4, true);
      m.thinInstanceCount = 0; m.alwaysSelectAsActiveMesh = true; m.layerMask = CONFIG.render.sharedLayerMask;
    }
  }

  get count(): number { return this.dogs.length; }

  update(dt: number): void {
    if (downtown(this.player().x)) {
      if (this.dogs.length) {
        this.dogs.length = 0;
        this.t = 0;
        for (const [m] of this.owns) { m.thinInstanceCount = 0; m.isVisible = false; }
      }
      return;
    }
    if ((this.t -= dt) <= 0) { this.t = CONFIG.crowd.social.tickSec; this.tick(); }
    if (!this.dogs.length) return;
    this.dogs.forEach((d, i) => {
      const o = this.crowd.walkerAt(d.owner);
      if (!o) return; // dropped at the next tick
      const prey = o.busy ? null : this.prey(d.x, d.z, D.squirrelM), at = dogGoal(o, prey, D.leash, D.heel), g = this.crowd.footing?.blocked(at.x, at.z, this.heightAt(at.x, at.z)) ? o : at, dx = g.x - d.x, dz = g.z - d.z, far = Math.hypot(dx, dz);
      const want = Math.min(D.speed, far * D.ease), step = want * Math.min(dt, 0.1);
      if (far > 0.03) { d.x += (dx / far) * Math.min(far, step); d.z += (dz / far) * Math.min(far, step); }
      d.speed += (want - d.speed) * Math.min(1, dt * 8);
      const face = prey ? Math.atan2(prey.x - d.x, prey.z - d.z) : far > 0.25 ? Math.atan2(dx, dz) : o.yaw;
      d.yaw += Math.atan2(Math.sin(face - d.yaw), Math.cos(face - d.yaw)) * Math.min(1, dt * 7);
      d.phase += (d.speed * dt * 2 * Math.PI) / D.stride;
      d.wag += dt * (o.busy || prey ? 22 : 9);
      const y = this.heightAt(d.x, d.z);
      if (prey && (d.bark -= dt) <= 0) { d.bark = D.barkSec[0] + this.rng() * (D.barkSec[1] - D.barkSec[0]); this.onBark(d.x, y + 0.6, d.z); }
      this.draw(d, i, y, o);
    });
    for (const [m] of this.owns) m.thinInstanceBufferUpdated("matrix");
  }

  private draw(d: Dog, i: number, y: number, o: { x: number; z: number; yaw: number }): void {
    const k = d.scale, s = Math.sin(d.yaw), c = Math.cos(d.yaw), move = Math.min(1, d.speed / 1.2), hop = Math.abs(Math.sin(d.phase)) * 0.03 * move;
    const at = (x: number, z: number): Pt => ({ x: d.x + (c * x + s * z) * k, z: d.z + (-s * x + c * z) * k });
    writeMatrix(this.body, i, d.x, y + hop, d.z, d.yaw, k, k, k);
    ([[-0.09, 0.2], [0.09, 0.2], [-0.09, -0.24], [0.09, -0.24]] as const).forEach(([x, z], q) => { const p = at(x, z); writeMatrix(this.leg, i * 4 + q, p.x, y + 0.31 * k + hop, p.z, d.yaw, k, k, k, Math.sin(d.phase + (q === 0 || q === 3 ? 0 : Math.PI)) * 0.6 * move); });
    const t = at(0, -0.32); writeMatrix(this.tail, i, t.x, y + 0.47 * k + hop, t.z, d.yaw + Math.sin(d.wag) * 0.7, k, k, k);
    const n = at(0, 0.29), ny = y + 0.6 * k, hx = o.x - Math.cos(o.yaw) * 0.28, hz = o.z + Math.sin(o.yaw) * 0.28, hy = this.heightAt(o.x, o.z) + 0.85, flat = Math.hypot(hx - n.x, hz - n.z);
    writeMatrix(this.leash, i, n.x, ny, n.z, Math.atan2(hx - n.x, hz - n.z), 1, 1, Math.hypot(flat, hy - ny), -Math.atan2(hy - ny, flat));
  }

  /** Twice a second: drop dogs whose walk is over, start new walks and let people say hello. */
  private tick(): void {
    const p = this.player();
    this.dogs = this.dogs.filter((d) => { const o = this.crowd.walkerAt(d.owner); return o && Math.hypot(o.x - p.x, o.z - p.z) < D.far; });
    if (this.dogs.length < D.count) {
      const owner = this.crowd.dogWalker(), o = owner >= 0 ? this.crowd.walkerAt(owner) : null;
      if (o) { const g = dogGoal(o, null, D.leash, D.heel); this.dogs.push({ owner, x: g.x, z: g.z, yaw: o.yaw, phase: 0, speed: 0, wag: 0, bark: 0, scale: 0.7 + this.rng() * 0.5 }); }
    }
    for (const d of this.dogs) if (this.rng() < D.petOdds) this.crowd.pet(d.owner);
    for (const [m, , per] of this.owns) { m.thinInstanceCount = this.dogs.length * per; m.isVisible = this.dogs.length > 0; }
  }

  dispose(): void { for (const [m] of this.owns) m.dispose(); }
}
