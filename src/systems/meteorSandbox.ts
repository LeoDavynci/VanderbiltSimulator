import { Color3, Matrix, MeshBuilder, Quaternion, Ray, StandardMaterial, Vector3, Mesh, VertexData, type Scene } from "@babylonjs/core";
import { PLAYER_SPAWN } from "../../shared/world";
import type { Colliders } from "../props/colliders";
import type { InstanceSet } from "../props/instanceSet";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { el, uiRoot } from "../ui/dom";
import { isTouchDevice } from "../ui/touch";
import { MeteorWizard } from "./meteorWizard";
import { debrisHeight, approachShake, scatter } from "./meteorEffects";
import type { Walker } from "../player/walker";
import type { DestructibleBuildings, RisingBuildings } from "../world/buildings";

/** A place where the fireball is a small one, thrown straight, and only breaks what it hits (src/systems/testLot.ts). */
export interface LocalBlast {
  /** Meters along the ray to what the lot has standing there, or Infinity. */ aim(o: Vector3, d: Vector3, range: number): number;
  inside(x: number, z: number): boolean;
  hit(at: Vector3, dir: Vector3): void;
  restore(): void;
  readonly broken: boolean;
}

export class MeteorSandbox implements System {
  readonly runWhenPaused = true;
  readonly active = true;
  selected = false;
  local: LocalBlast | null = null;
  private notice = el("div", "u-meteor-notice u-hud", "", uiRoot());
  private noticeText = el("span", "u-meteor-msg", "", this.notice);
  private restoreBtn = el("button", "u-meteor-restore", "RESTORE", this.notice);
  private readonly touch = isTouchDevice();
  private readyAt = 0;
  private missUntil = 0;
  private rebuildAt = 0;
  private scenery: Array<(progress: number) => void> = [];
  private rising: { buildings: RisingBuildings | null; scenery: Array<(progress: number) => void>; age: number } | null = null;
  private rumble = 0;
  private strength = 0;
  private wizard: MeteorWizard;
  private rock: StandardMaterial;
  private meteor: { mesh: Mesh; target: Vector3; start: Vector3; flames: Mesh[]; age: number; sec: number; scale: number; local: LocalBlast | null } | null = null;
  private material: StandardMaterial;
  private debrisMaterial: StandardMaterial;
  private fragments: { mesh: Mesh; origin: Vector3; velocity: Vector3; spin: Vector3; age: number; landing: { y: number; depth: number; age: number } | null }[] = [];
  private puffs: { mesh: Mesh; origin: Vector3; drift: Vector3; age: number; lifetime: number; size: number }[] = [];
  private scars: Mesh[] = [];
  private smokeMaterial: StandardMaterial;
  private scorchMaterial: StandardMaterial;
  private debris: { mesh: Mesh; buffer: Float32Array; origin: Vector3; age: number; speeds: ReturnType<typeof scatter>[] }[] = [];

  constructor(private scene: Scene, private events: EventBus, private walker: Walker, private buildings: DestructibleBuildings,
    private onChunksChanged: () => void, private heightAt: (x: number, z: number) => number, private paused: () => boolean,
    private colliders: Colliders, private scenerySets: readonly InstanceSet[], private hasGround: (x: number, z: number) => boolean, private input?: Input) {
    this.material = new StandardMaterial("meteor", scene);
    this.debrisMaterial = new StandardMaterial("meteorDebris", scene);
    this.debrisMaterial.diffuseColor = new Color3(0.45, 0.32, 0.25);
    this.smokeMaterial = new StandardMaterial("meteorSmoke", scene);
    this.smokeMaterial.diffuseColor = new Color3(0.16, 0.11, 0.08);
    this.scorchMaterial = new StandardMaterial("meteorScorch", scene);
    this.scorchMaterial.diffuseColor = new Color3(0.085, 0.045, 0.027);
    this.scorchMaterial.specularColor = Color3.Black();
    this.scorchMaterial.backFaceCulling = false;
    this.material.diffuseColor = new Color3(0.85, 0.22, 0.035);
    this.material.emissiveColor = new Color3(1, 0.25, 0.02);
    this.rock = new StandardMaterial("meteorRock", scene);
    this.rock.diffuseColor = new Color3(0.15, 0.057, 0.025);
    this.rock.emissiveColor = new Color3(0.28, 0.05, 0.01);
    this.wizard = new MeteorWizard(scene, walker, this.material);
    this.notice.hidden = true;
    this.noticeText.setAttribute("role", "status");
    this.restoreBtn.type = "button";
    this.restoreBtn.hidden = true;
    this.restoreBtn.onpointerdown = (e) => e.stopPropagation();
    this.restoreBtn.onclick = () => { this.restore(); this.restoreBtn.blur(); };
    window.addEventListener("keydown", this.onKey, true);
    window.addEventListener("mousedown", this.onMouse, true);
  }

  get aiming(): boolean {
    return this.active && this.selected && (!this.input || this.input.active) && !this.paused() && this.walker.enabled && !this.walker.indoors
      && !this.walker.squirrel && !this.walker.riding && !this.walker.seated;
  }

  private onKey = (event: KeyboardEvent): void => {
    if ((!document.pointerLockElement && !this.touch) || this.paused() || event.repeat) return;
    if (event.code === "KeyN" && this.aiming) { event.stopImmediatePropagation(); this.restore(); }
    if (event.code === "KeyB" && this.aiming) { event.stopImmediatePropagation(); this.drop(); }
  };

  private onMouse = (event: MouseEvent): void => {
    if (event.button !== 0 || !document.pointerLockElement || !this.aiming) return;
    event.stopImmediatePropagation();
    this.drop();
  };

  private drop(): void {
    if (!this.aiming || this.meteor || performance.now() < this.readyAt) return;
    const camera = this.walker.camera;
    const ray = new Ray(camera.globalPosition, camera.getDirection(Vector3.Forward()), CONFIG.meteor.range);
    const hit = this.scene.pickWithRay(ray, (m) => m.checkCollisions && (m.name.endsWith("_pick_terrain") || (m.name.startsWith("buildings_") && m.name.endsWith("pick"))));
    const local = this.throwLocal(ray, hit?.pickedPoint ?? null);
    if (local) return;
    if (!hit?.pickedPoint) { this.missUntil = performance.now() + 1500; return; }
    const c = CONFIG.meteor;
    const mesh = MeshBuilder.CreateIcoSphere("meteor", { radius: c.size / 2, subdivisions: 2 }, this.scene);
    mesh.material = this.rock; mesh.isPickable = false;
    const target = hit.pickedPoint.clone();
    const approach = ray.direction.clone();
    approach.y = 0;
    if (approach.lengthSquared() === 0) approach.z = 1;
    const start = target.add(approach.normalize().scale(c.skyOffset));
    start.y = Math.max(target.y, ray.origin.y) + c.skyHeight;
    mesh.position.copyFrom(start);
    const flames = Array.from({ length: c.flameCount }, (_, i) => {
      const flame = MeshBuilder.CreateIcoSphere("meteorFlame", { radius: c.size * (0.6 - i * 0.06) }, this.scene);
      flame.material = this.material;
      flame.isPickable = false;
      flame.position.copyFrom(start);
      return flame;
    });
    this.readyAt = performance.now() + c.cooldownSec * 1000;
    this.meteor = { mesh, target, start, flames, age: 0, sec: c.descentSec, scale: 1, local: null };
  }

  /** At the demolition lot: a small fireball from the hand, straight at what is under the crosshair. */
  private throwLocal(ray: Ray, ground: Vector3 | null): boolean {
    const L = CONFIG.testLot, local = this.local; if (!local) return false;
    const far = local.aim(ray.origin, ray.direction, L.range), near = ground ? Vector3.Distance(ray.origin, ground) : Infinity;
    if (far > near ? !ground || !local.inside(ground.x, ground.z) || near > L.range : far === Infinity) return false;
    const target = far <= near ? ray.origin.add(ray.direction.scale(far)) : ground!.clone(), c = CONFIG.meteor, ahead = ray.direction, p = this.walker.pose;
    const start = new Vector3(p.x + ahead.x * L.throwFrom[0], p.y + L.throwFrom[1], p.z + ahead.z * L.throwFrom[0]);
    const mesh = MeshBuilder.CreateIcoSphere("meteor", { radius: (c.size / 2) * L.ball, subdivisions: 2 }, this.scene);
    mesh.material = this.rock; mesh.isPickable = false; mesh.position.copyFrom(start);
    const flames = Array.from({ length: c.flameCount }, (_, i) => {
      const flame = MeshBuilder.CreateIcoSphere("meteorFlame", { radius: c.size * L.ball * (0.6 - i * 0.06) }, this.scene);
      flame.material = this.material; flame.isPickable = false; flame.position.copyFrom(start);
      return flame;
    });
    this.readyAt = performance.now() + L.cooldownSec * 1000;
    this.meteor = { mesh, target, start, flames, age: 0, sec: Math.max(L.minSec, Vector3.Distance(start, target) / L.throwSpeed), scale: L.ball, local };
    return true;
  }

  private clearMeteor(): void {
    if (this.meteor) this.events.emit("meteorApproach", { strength: 0 });
    this.meteor?.mesh.dispose();
    this.meteor?.flames.forEach((mesh) => mesh.dispose());
    this.meteor = null;
  }

  private restore(cancelCast = true, animate = true): void {
    if (cancelCast) { this.clearMeteor(); this.local?.restore(); }
    this.rebuildAt = 0;
    for (const effect of [...this.fragments, ...this.puffs]) effect.mesh.dispose();
    this.fragments = []; this.puffs = [];
    for (const scar of this.scars) scar.dispose();
    this.scars = [];
    for (const debris of this.debris) debris.mesh.dispose();
    this.debris = [];
    this.finishRise();
    const buildings = this.buildings.beginRestore(animate);
    if (buildings || this.scenery.length) this.rising = { buildings, scenery: this.scenery, age: 0 };
    if (!animate) this.finishRise();
    this.scenery = [];
  }

  private finishRise(): void {
    const rising = this.rising;
    if (!rising) return;
    for (const move of rising.scenery) move(1);
    const buildings = rising.buildings;
    if (buildings && !this.walker.indoors) {
      const { x, y, z } = this.walker.body.position;
      const r = CONFIG.student.radius, c = CONFIG.meteor;
      const around = (x: number, z: number, test: (x: number, z: number) => boolean): boolean =>
        [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]].some(([dx, dz]) => test(x + dx!, z + dz!));
      if (around(x, z, (px, pz) => buildings.obstructs(px, pz, y) || buildings.obstructs(px, pz, y - CONFIG.student.height / 2 + c.escapeLift))) {
        let escape: { x: number; z: number } = PLAYER_SPAWN;
        search: for (let ring = 1; ring <= c.escapeRings; ring++) for (let i = 0; i < c.escapeAngles; i++) {
          const a = i * 2 * Math.PI / c.escapeAngles;
          const px = x + Math.cos(a) * ring * c.escapeStep, pz = z + Math.sin(a) * ring * c.escapeStep;
          if (around(px, pz, (sx, sz) => !this.hasGround(sx, sz) || !this.buildings.openGround(sx, sz))) continue;
          const resolved = this.colliders.resolve(px, pz, r, this.heightAt(px, pz), false);
          if (resolved.x !== px || resolved.z !== pz) continue;
          escape = { x: px, z: pz };
          break search;
        }
        this.walker.rescue(escape.x, this.heightAt(escape.x, escape.z) + c.escapeLift, escape.z);
      }
    }
    if (rising.buildings?.finish()) this.onChunksChanged();
    this.rising = null;
  }

  update(dt: number): void {
    const now = performance.now(), c = CONFIG.meteor;
    if (this.rebuildAt && now >= this.rebuildAt) this.restore(false);
    this.wizard.update(this.aiming);
    if (this.aiming && this.input?.pressed("Mouse0")) this.drop();
    this.notice.hidden = !this.aiming;
    this.restoreBtn.hidden = !this.touch || (!this.scars.length && !this.rebuildAt && !this.local?.broken);
    const cooldown = Math.ceil((this.readyAt - now) / 1000);
    const ready = cooldown > 0 ? `Meteor ready in ${cooldown}s` : "Meteor ready";
    let message = `${ready} · ${this.touch ? "Aim and tap ACT" : "Aim and click or press J"}`;
    if (this.meteor) message = "Meteor incoming";
    else if (cooldown > 0) message = ready;
    else if (now < this.missUntil) message = "Aim at the ground or a building to cast";
    else if (this.local?.broken && !this.touch && cooldown <= 0) message += " · N rebuilds";
    if (this.noticeText.textContent !== message) this.noticeText.textContent = message;
    if (this.paused()) { this.walker.meteorRumble = 0; return; }
    this.rumble = Math.max(0, this.rumble - dt);
    this.walker.meteorRumble = c.shakeRad * this.strength * (this.rumble / c.shakeSec) ** 2 * Math.sin(this.rumble * c.shakeHz * 2 * Math.PI);
    if (this.rising) {
      this.rising.age += dt;
      const t = Math.min(1, this.rising.age / c.rebuildRiseSec);
      if (t === 1) this.finishRise();
      else {
        const progress = t * t * (3 - 2 * t);
        this.rising.buildings?.move(progress);
        for (const move of this.rising.scenery) move(progress);
      }
    }
    this.animateEffects(dt);
    if (!this.meteor) return;
    const { mesh, target, start, flames, sec, scale, local } = this.meteor;
    this.meteor.age += dt;
    const t = Math.min(1, this.meteor.age / sec);
    const travel = local ? t : t * (0.35 + 0.65 * t);
    const proximity = Math.max(0, 1 - Vector3.Distance(target, this.walker.camera.globalPosition) / c.shakeRange);
    const approaching = local ? 0 : approachShake(travel, proximity, c.approachShakeMin, c.approachShakeMax);
    this.events.emit("meteorApproach", { strength: approaching });
    this.walker.meteorRumble += c.shakeRad * approaching * Math.sin(this.meteor.age * c.shakeHz * 2 * Math.PI);
    Vector3.LerpToRef(start, target, travel, mesh.position);
    mesh.rotation.z += dt * c.fragmentSpin;
    const trailStep = (c.flameSpacing * scale) / Vector3.Distance(start, target);
    flames.forEach((flame, i) => {
      const trail = travel - i * trailStep;
      flame.setEnabled(trail >= 0);
      if (trail < 0) return;
      Vector3.LerpToRef(start, target, trail, flame.position);
      flame.position.x += Math.sin(t * 37 + i) * c.size * scale * 0.17;
      flame.position.z += Math.cos(t * 29 + i) * c.size * scale * 0.17;
      flame.scaling.setAll(0.85 + 0.22 * Math.sin(t * 51 + i * 3));
      flame.visibility = 0.56 - i * 0.052;
    });
    if (t < 1) return;
    const { x, y, z } = target;
    this.clearMeteor();
    if (local) {
      const L = CONFIG.testLot, dir = target.subtract(start).normalize();
      this.rumble = c.shakeSec; this.strength = proximity * L.strength;
      local.hit(target, dir);
      this.events.emit("meteorImpact", { strength: proximity * L.strength, x, y, z, radius: L.scare });
      return;
    }
    this.rumble = c.shakeSec;
    this.strength = proximity;

    this.burst(target);
    this.spawnDebris(x, y, z);
    const hit = this.buildings.destroy(x, z, c.radius);
    const launch = (mesh: Mesh): void => {
      const origin = mesh.position.clone();
      const motion = scatter(Math.atan2(origin.z - z, origin.x - x), c.fragmentSpeed, c.fragmentLift);
      this.fragments.push({ mesh, origin, velocity: new Vector3(motion.x, motion.y, motion.z),
        spin: new Vector3(...motion.spin).scaleInPlace(c.fragmentSpin), age: 0, landing: null });
    };
    for (const set of this.scenerySets) {
      const move = set.blast(x, z, c.radius, this.colliders, launch);
      if (move) this.scenery.push(move);
    }
    this.events.emit("meteorImpact", { strength: proximity, x, y: this.heightAt(x, z), z, radius: c.radius });
    if (hit.length || this.scenery.length) this.rebuildAt = now + c.rebuildSec * 1000;
    if (hit.length) {
      for (const building of hit) {
        building.fragments.forEach(launch);
        this.scorch(building.footprint);
      }
      this.onChunksChanged();
    }
  }

  private spawnDebris(x: number, y: number, z: number): void {
    const c = CONFIG.meteor;
    const mesh = MeshBuilder.CreateBox("meteorDebris", { size: c.debrisSize }, this.scene);
    mesh.material = this.debrisMaterial; mesh.isPickable = false; mesh.alwaysSelectAsActiveMesh = true;
    const buffer = new Float32Array(c.debrisCount * 16);
    mesh.thinInstanceSetBuffer("matrix", buffer, 16, false);
    this.debris.push({ mesh, buffer, origin: new Vector3(x, y, z), age: 0,
      speeds: Array.from({ length: c.debrisCount }, (_, i) => scatter(i * Math.PI * (3 - Math.sqrt(5)), c.debrisSpeed, c.debrisLift)) });
  }

  private animateEffects(dt: number): void {
    const c = CONFIG.meteor;
    this.fragments = this.fragments.filter((effect) => {
      effect.age += dt;
      const { origin, velocity, age, mesh, landing } = effect;
      if (landing) {
        const t = (age - landing.age) / c.fragmentSinkSec;
        if (t >= 1) { mesh.dispose(); return false; }
        mesh.position.y = landing.y - landing.depth * t;
        return true;
      }

      const x = origin.x + velocity.x * age, z = origin.z + velocity.z * age;
      const y = origin.y + velocity.y * age - c.debrisGravity * age * age / 2;
      mesh.position.set(x, y, z);
      mesh.rotation.addInPlaceFromFloats(effect.spin.x * dt, effect.spin.y * dt, effect.spin.z * dt);
      if (velocity.y <= c.debrisGravity * age) {
        mesh.computeWorldMatrix(true);
        const bounds = mesh.getBoundingInfo().boundingBox;
        const ground = this.heightAt(x, z);
        if (bounds.minimumWorld.y <= ground) {
          const depth = bounds.maximumWorld.y - bounds.minimumWorld.y;
          mesh.position.y += ground - bounds.minimumWorld.y;
          effect.landing = { y: mesh.position.y, depth, age };
        }
      }
      return true;
    });
    this.puffs = this.puffs.filter((puff) => {
      puff.age += dt;
      const t = puff.age / puff.lifetime;
      if (t >= 1) { puff.mesh.dispose(); return false; }
      puff.mesh.position.copyFrom(puff.origin).addInPlace(puff.drift.scale(t));
      puff.mesh.scaling.setAll(puff.size * (0.2 + Math.sqrt(t)));
      puff.mesh.visibility = (1 - t) ** 2;
      return true;
    });
    const matrix = Matrix.Identity(), spin = Quaternion.Identity(), scale = new Vector3(1, 0.5, 1), position = Vector3.Zero();
    for (const effect of this.debris) {
      effect.age += dt;
      for (let i = 0; i < c.debrisCount; i++) {
        const speed = effect.speeds[i]!, t = effect.age;
        const x = effect.origin.x + speed.x * t, z = effect.origin.z + speed.z * t;
        const y = debrisHeight(effect.origin.y, this.heightAt(x, z), speed.y, c.debrisGravity, t);
        Quaternion.RotationYawPitchRollToRef(speed.spin[1] * t, speed.spin[0] * t, speed.spin[2] * t, spin);
        position.set(x, y, z);
        Matrix.ComposeToRef(scale, spin, position, matrix);
        matrix.copyToArray(effect.buffer, i * 16);
      }
      effect.mesh.thinInstanceBufferUpdated("matrix");
    }
    this.debris = this.debris.filter((effect) => {
      if (effect.age < c.debrisSec) return true;
      effect.mesh.dispose(); return false;
    });
  }

  private burst(origin: Vector3): void {
    const c = CONFIG.meteor;
    for (let i = 0; i < c.puffCount; i++) {
      const angle = i * Math.PI * 2 / c.puffCount;
      for (const fire of [true, false]) {
        const mesh = MeshBuilder.CreateIcoSphere("meteorPuff", { subdivisions: 1 }, this.scene);
        mesh.material = fire ? this.material : this.smokeMaterial;
        mesh.isPickable = false;
        mesh.position.copyFrom(origin);
        mesh.scaling.setAll(c.blastSize * 0.2);
        const drift = new Vector3(Math.cos(angle) * c.blastSize, fire ? c.blastSize * 0.35 : c.smokeRise, Math.sin(angle) * c.blastSize);
        this.puffs.push({ mesh, origin, drift, age: 0, lifetime: fire ? c.fireSec : c.smokeSec, size: fire ? c.blastSize : c.smokeSize });
      }
    }
  }

  private scorch(footprint: readonly [number, number][]): void {
    const c = CONFIG.meteor, n = c.scorchGrid;
    const xs = footprint.map(([x]) => x), zs = footprint.map(([, z]) => z);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs);
    const positions: number[] = [], indices: number[] = [], colors: number[] = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      const u = i / n, v = j / n;
      const x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * v;
      positions.push(x, this.heightAt(x, z) + c.scorchOffset, z);
      const edge = Math.max(0, 1 - Math.hypot(2 * u - 1, 2 * v - 1));
      colors.push(1, 1, 1, Math.min(1, edge * (2 + Math.sin(i * 13 + j * 7) * 0.45)));
      if (i < n && j < n) {
        const k = j * (n + 1) + i;
        indices.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1);
      }
    }
    const mesh = new Mesh("meteorScorch", this.scene);
    const normals: number[] = [];
    VertexData.ComputeNormals(positions, indices, normals);
    Object.assign(new VertexData(), { positions, indices, normals, colors }).applyToMesh(mesh);
    mesh.material = this.scorchMaterial; mesh.hasVertexAlpha = true; mesh.isPickable = false;
    this.scars.push(mesh);
  }

  dispose(): void {
    window.removeEventListener("keydown", this.onKey, true);
    window.removeEventListener("mousedown", this.onMouse, true);
    this.walker.meteorRumble = 0;
    this.restore(true, false);
    this.notice.remove();
    this.wizard.dispose();
    this.rock.dispose(); this.material.dispose(); this.debrisMaterial.dispose(); this.smokeMaterial.dispose(); this.scorchMaterial.dispose();
  }
}
