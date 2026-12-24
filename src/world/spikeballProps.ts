// The spikeball set: the little round net, the ball with its shadow, and the ring on the grass where to meet the ball.
import { Color3, Mesh, MeshBuilder, StandardMaterial, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";

const S = CONFIG.spikeball, P = CONFIG.lawnGames.props;

export class SpikeballProps {
  readonly net: Mesh;
  readonly ball: Mesh;
  readonly shadow: Mesh;
  readonly ring: Mesh;
  private readonly mats: StandardMaterial[] = [];
  private readonly glow: StandardMaterial;

  constructor(private scene: Scene) {
    const paint = this.mat("spikePaint"), dark = this.mat("spikeShadow");
    this.glow = this.mat("spikeRing"); this.glow.disableLighting = true;
    dark.diffuseColor = Color3.Black(); dark.alpha = P.shadowAlpha;
    this.net = this.dress(this.buildNet(), "spikeNet", paint);
    this.ball = this.dress(this.color(MeshBuilder.CreateSphere("spikeBall", { diameter: S.ballR * 2, segments: 12 }, scene), S.ball), "spikeBall", paint);
    this.shadow = this.dress(MeshBuilder.CreateDisc("spikeShadow", { radius: S.ballR * 1.5, tessellation: 16 }, scene), "spikeShadow", dark);
    this.shadow.rotation.x = Math.PI / 2;
    this.ring = this.dress(MeshBuilder.CreateTorus("spikeRing", { diameter: S.ringR * 2, thickness: 0.06, tessellation: 32 }, scene), "spikeRing", this.glow);
    this.show(false);
  }

  private mat(name: string): StandardMaterial { const m = new StandardMaterial(name, this.scene); m.specularColor = Color3.Black(); this.mats.push(m); return m; }

  private dress(mesh: Mesh, name: string, mat: StandardMaterial): Mesh {
    mesh.name = name; mesh.material = mat; mesh.isPickable = false; mesh.layerMask = CONFIG.render.sharedLayerMask;
    return mesh;
  }

  private color(mesh: Mesh, [r, g, b]: readonly [number, number, number]): Mesh {
    mesh.setVerticesData("color", Array.from({ length: mesh.getTotalVertices() }, () => [r, g, b, 1]).flat());
    return mesh;
  }

  /** Rim, five legs and the strings across, one mesh. */
  private buildNet(): Mesh {
    const R = S.netR, rim = this.color(MeshBuilder.CreateTorus("rim", { diameter: R * 2, thickness: 0.035, tessellation: 32 }, this.scene), S.net), parts = [rim];
    rim.position.y = S.netH;
    const bar = (w: number, h: number, d: number, x: number, y: number, z: number, c: readonly [number, number, number]): Mesh => {
      const m = this.color(MeshBuilder.CreateBox("bar", { width: w, height: h, depth: d }, this.scene), c);
      m.position.set(x, y, z); parts.push(m);
      return m;
    };
    for (let i = 1; i < S.strings; i++) {
      const o = -R + (i * 2 * R) / S.strings, len = 2 * Math.sqrt(R * R - o * o);
      bar(0.009, 0.006, len, o, S.netH, 0, S.string); bar(len, 0.006, 0.009, 0, S.netH, o, S.string);
    }
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; bar(0.032, S.netH, 0.032, Math.sin(a) * R, S.netH / 2, Math.cos(a) * R, S.leg); }
    return Mesh.MergeMeshes(parts, true, true)!;
  }

  ringColor(kind: "yours" | "in"): void { const c = P.ring[kind]; this.glow.emissiveColor.set(c[0], c[1], c[2]); }

  show(on: boolean): void { for (const m of [this.net, this.ball, this.shadow]) m.setEnabled(on); this.ring.setEnabled(false); }

  dispose(): void { for (const m of [this.net, this.ball, this.shadow, this.ring]) m.dispose(); for (const m of this.mats) m.dispose(); }
}
