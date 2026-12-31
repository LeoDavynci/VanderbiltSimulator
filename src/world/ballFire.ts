import { Color3, Color4, DynamicTexture, ParticleSystem, Vector3, type AbstractMesh, type Scene, type StandardMaterial } from "@babylonjs/core";
import { CONFIG } from "../core/config";

type RGB = readonly [number, number, number];
/** The flames: particles a second and at most, their life, size from start to end, speed up and to the sides, colors from start to end, and the ball's own glow. */
interface Fire { rate: number; max: number; lifeSec: number; size: readonly [number, number]; up: number; spread: number; hot: RGB; cool: RGB; glow: RGB }

/** Flames on the ball after a few baskets in a row. One particle system, so one draw call, and none until it is lit. */
export class BallFire {
  private ps: ParticleSystem | null = null;
  private lit = false;

  /** glow: the ball lights up too. Not for one that shares its material with others. */
  /** f, r: the flames and the ball's radius, a basketball's unless given. */
  constructor(private scene: Scene, private ball: AbstractMesh, private glow = true, private readonly f: Fire = CONFIG.basketball.fire, private readonly r: number = CONFIG.basketball.ball.r) {}

  burn(on: boolean): void {
    if (on === this.lit) return;
    this.lit = on;
    if (this.glow) (this.ball.material as StandardMaterial).emissiveColor = on ? new Color3(...this.f.glow) : Color3.Black();
    if (on) (this.ps ??= this.flames()).start(); else this.ps?.stop();
  }

  private flames(): ParticleSystem {
    const n = 32, tex = new DynamicTexture("ballFire", n, this.scene, false), g = tex.getContext() as CanvasRenderingContext2D, grad = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    grad.addColorStop(0, "rgba(255,255,255,1)");
    grad.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, n, n);
    tex.hasAlpha = true;
    tex.update();
    const F = this.f, ps = new ParticleSystem("ballFire", F.max, this.scene), r = this.r;
    ps.particleTexture = tex;
    ps.emitter = this.ball;
    ps.isLocal = false;
    ps.emitRate = F.rate;
    ps.minLifeTime = F.lifeSec * 0.5; ps.maxLifeTime = F.lifeSec;
    ps.addSizeGradient(0, F.size[0]); ps.addSizeGradient(1, F.size[1]);
    ps.addColorGradient(0, new Color4(...F.hot, 1)); ps.addColorGradient(1, new Color4(...F.cool, 0));
    ps.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    ps.layerMask = CONFIG.render.sharedLayerMask;
    ps.startPositionFunction = (world, at) => { const c = world.getTranslation(), d = Vector3.Random(-r, r); at.copyFrom(c).addInPlace(d); };
    ps.startDirectionFunction = (_, dir) => { dir.set((Math.random() - 0.5) * F.spread, F.up * (0.6 + Math.random() * 0.4), (Math.random() - 0.5) * F.spread); }; // up, however the ball spins
    ps.minEmitPower = ps.maxEmitPower = 1;
    return ps;
  }

  dispose(): void { this.ps?.dispose(); }
}
