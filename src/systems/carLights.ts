import { Color3, Constants, Mesh, MeshBuilder, RawTexture, type Scene, StandardMaterial, Texture } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { CarBeams } from "../world/carBeams";
import { type CarLamps, type CarPose, haloAt, lampLevel, type LightCar, poolAt, type PoolGround, poolMoved, poolShrink, readPool, writeLamp, writePool } from "../world/carLightMath";

const C = CONFIG.carLights;
const LAMPS = 4; // two in front, two behind

function shape(scene: Scene, name: string, alphaAt: (u: number, v: number) => number): RawTexture {
  const n = C.texture, data = new Uint8Array(n * n * 4).fill(255);
  for (let i = 0; i < n * n; i++) data[i * 4 + 3] = Math.round(255 * alphaAt(((i % n) + 0.5) / n, (Math.floor(i / n) + 0.5) / n));
  const tex = RawTexture.CreateRGBATexture(data, n, n, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  tex.name = name;
  tex.hasAlpha = true;
  tex.wrapU = tex.wrapV = Texture.CLAMP_ADDRESSMODE;
  return tex;
}

/** The lamps of every car on the road: one mesh for all the glows and one for the light on the asphalt, whatever the number of cars. Cars that have not moved are not written again. */
export class CarLights implements System {
  private readonly lamps: Mesh;
  private readonly pools: Mesh;
  private readonly glow: StandardMaterial;
  private readonly beam: StandardMaterial;
  private lampM = new Float32Array(0);
  private lampC = new Float32Array(0);
  private poolM = new Float32Array(0);
  private slots: (CarPose & { lamps: CarLamps | null; braking: boolean; ground: PoolGround })[] = []; // what each instance was last written for
  private n = 0;
  private moved = false;
  private recolored = false;
  private lit = false; // the pools are showing

  /** cars: everything that drives, each calling the function it is given once a car. night: 0 by day to 1. withPools: false leaves the road dark, for phones. beams: their light on walls and people. */
  constructor(private readonly scene: Scene, private readonly cars: readonly ((light: LightCar) => void)[], private readonly heightAt: (x: number, z: number, y: number) => number, private readonly night: () => number, private readonly withPools = true, private readonly beams: CarBeams | null = null) {
    this.glow = this.material(scene, "carLamps", shape(scene, "carLamps", haloAt));
    this.beam = this.material(scene, "carPools", shape(scene, "carPools", poolAt));
    this.lamps = this.host(MeshBuilder.CreatePlane("carLamps", { size: 1, sideOrientation: Mesh.BACKSIDE }, scene), this.glow); // looks along +z
    const pool = MeshBuilder.CreateGround("carPools", { width: 1, height: 1 }, scene);
    pool.position.z = 0.5;
    pool.bakeCurrentTransformIntoVertices(); // from the car outward
    this.pools = this.host(pool, this.beam);
  }

  private material(scene: Scene, name: string, tex: RawTexture): StandardMaterial {
    const mat = new StandardMaterial(name, scene);
    mat.disableLighting = true;
    mat.fogEnabled = false; // light carries through haze
    mat.diffuseColor = mat.specularColor = Color3.Black();
    mat.diffuseTexture = tex;
    mat.useAlphaFromDiffuseTexture = true;
    mat.alphaMode = Constants.ALPHA_ADD;
    mat.disableDepthWrite = true;
    return mat;
  }

  private host(mesh: Mesh, mat: StandardMaterial): Mesh {
    mesh.material = mat;
    mesh.isPickable = false;
    mesh.alwaysSelectAsActiveMesh = true; // the cars are all around
    mesh.layerMask = CONFIG.render.sharedLayerMask;
    mesh.setEnabled(false);
    return mesh;
  }

  private grow(): void {
    const room = Math.max(32, this.slots.length * 2), old = [this.lampM, this.lampC, this.poolM] as const;
    this.lampM = new Float32Array(room * LAMPS * 16); this.lampM.set(old[0]);
    this.lampC = new Float32Array(room * LAMPS * 4); this.lampC.set(old[1]);
    this.poolM = new Float32Array(room * 16); this.poolM.set(old[2]);
    while (this.slots.length < room) this.slots.push({ lamps: null, x: 0, y: 0, z: 0, yaw: 0, pitch: 0, braking: false, ground: { from: { x: NaN, y: 0, z: 0, yaw: 0, pitch: 0 }, flat: false, rise: 0, tilt: 0, hump: 0 } });
    this.lamps.thinInstanceSetBuffer("matrix", this.lampM, 16, false);
    this.lamps.thinInstanceSetBuffer("color", this.lampC, 4, false);
    this.pools.thinInstanceSetBuffer("matrix", this.poolM, 16, false);
  }

  private readonly light: LightCar = (lamps, x, y, z, yaw, pitch, braking) => {
    if (this.n === this.slots.length) this.grow();
    const i = this.n++, q = this.slots[i]!, fresh = q.lamps !== lamps;
    if (fresh || q.braking !== braking) {
      q.braking = braking;
      const tail = C.tail.map((v) => v * (braking ? C.brake : 1));
      for (let k = 0; k < LAMPS; k++) this.lampC.set([...(k < 2 ? C.head : tail), 1], (i * LAMPS + k) * 4);
      this.recolored = true;
    }
    if (!fresh && q.x === x && q.y === y && q.z === z && q.yaw === yaw && q.pitch === pitch) return;
    q.lamps = lamps; q.x = x; q.y = y; q.z = z; q.yaw = yaw; q.pitch = pitch;
    for (let k = 0; k < LAMPS; k++) writeLamp(this.lampM, i * LAMPS + k, k < 2 ? lamps.head : lamps.tail, k % 2 ? 1 : -1, q);
    if (this.lit) {
      if (fresh || poolMoved(q.ground, q)) readPool(q.ground, lamps.head, q, this.heightAt);
      writePool(this.poolM, i, lamps.head, q, q.ground);
    }
    this.moved = true;
  };

  update(): void {
    const night = this.night(), level = lampLevel(night), lit = this.withPools && night > 0;
    if (lit && !this.lit) for (const q of this.slots) q.lamps = null; // no pools were laid by day
    this.lit = lit;
    this.n = 0;
    for (const visit of this.cars) visit(this.light);
    this.glow.emissiveColor.set(level, level, level);
    const [r, g, b] = C.pool.color;
    this.beam.emissiveColor.set(r * night, g * night, b * night);
    this.lamps.setEnabled(this.n > 0);
    this.pools.setEnabled(this.n > 0 && lit);
    const eye = this.scene.activeCamera?.globalPosition;
    if (lit && eye) { const k = poolShrink(eye.y - this.heightAt(eye.x, eye.z, eye.y)); this.pools.scaling.setAll(1 - k); eye.scaleToRef(k, this.pools.position); }
    if (eye) this.beams?.show(this.pools, eye, night);
    if (this.n) { this.lamps.thinInstanceCount = this.n * LAMPS; this.pools.thinInstanceCount = this.n; }
    if (this.moved) { this.lamps.thinInstanceBufferUpdated("matrix"); if (lit) this.pools.thinInstanceBufferUpdated("matrix"); }
    if (this.recolored) this.lamps.thinInstanceBufferUpdated("color");
    this.moved = this.recolored = false;
  }

  dispose(): void { for (const m of [this.lamps, this.pools]) m.dispose(false, true); }
}
