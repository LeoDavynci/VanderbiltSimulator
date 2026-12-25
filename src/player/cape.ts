// The cape of the aura emote: one cloth that streams to the wearer's left. Its shape is a pure function of time, so nothing is simulated or sent.
import { Mesh, VertexBuffer, VertexData, type TransformNode } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import { isHyper } from "../world/hyperMaterial";
import { personMaterial } from "./avatar";

const C = CONFIG.emotes.aura.cape;
const mix = ([a, b]: readonly [number, number], k: number): number => a + (b - a) * k;

/** Pure: a point of the cloth in the chest's space. u runs from the right shoulder (0) to the left (1), v from the collar (0) to the hem (1), amount is how far it is out. */
export function capePoint(u: number, v: number, time: number, amount: number): [number, number, number] {
  const side = 1 - 2 * u, wind = u ** 1.2, along = v * mix(C.length, wind) * amount;
  // The cloth hangs from the right shoulder and flies out from the left, its corner curling up; it is flung higher while it bursts out.
  const flap = Math.sin(time * C.flapRate) * C.flap * wind, angle = mix(C.angle, wind) + (C.lift * (v - 0.45) + flap + (1 - amount) * 0.8) * wind;
  const fold = Math.sin(u * C.folds * 2 * Math.PI) * C.foldDepth * v ** 0.7, ripple = Math.sin(v * 6 + u * 4 - time * C.rippleRate) * C.ripple * v * (0.25 + wind);
  const over = side ** 4 * Math.max(0, 1 - v * 4); // the ends lie over the shoulders, then fall behind the arms
  const back = (C.back + C.bag * Math.sin(Math.min(1, v * 2.2) * Math.PI / 2)) * (1 - over) + C.front * over - 0.12 * v;
  return [
    side * C.shoulder - Math.sin(angle) * along,
    C.collarY - C.dropY * side * side - Math.cos(angle) * along + ripple * 0.5 * wind * amount,
    back + (fold + ripple) * amount,
  ];
}

export class Cape {
  readonly mesh: Mesh;
  private readonly positions = new Float32Array((C.cols + 1) * (C.rows + 1) * 3);
  private readonly normals = new Float32Array(this.positions.length);
  private readonly colors = new Float32Array((this.positions.length / 3) * 4).fill(1);
  private readonly indices: number[] = [];

  constructor(chest: TransformNode) {
    const scene = chest.getScene(), m = (this.mesh = new Mesh("avatarCape", scene)), W = C.cols + 1;
    for (let r = 0; r <= C.rows; r++) for (let c = 0; c <= C.cols; c++) {
      if (r < C.rows && c < C.cols) { const i = r * W + c; this.indices.push(i, i + 1, i + W, i + 1, i + W + 1, i + W); }
    }
    const data = new VertexData();
    data.positions = this.positions; data.normals = this.normals; data.colors = this.colors; data.indices = this.indices;
    data.applyToMesh(m, true);
    const mat = personMaterial(scene, "avatarCape");
    mat.backFaceCulling = false;
    mat.twoSidedLighting = isHyper(scene); // the painted look lights every face from above
    m.material = mat;
    m.parent = chest;
    m.isPickable = false;
    m.alwaysSelectAsActiveMesh = true; // the cloth moves without its bounds
    m.layerMask = CONFIG.render.sharedLayerMask;
  }

  show(amount: number, time: number): void {
    this.mesh.setEnabled(amount > 0);
    if (amount <= 0) return;
    let i = 0;
    for (let r = 0; r <= C.rows; r++) for (let c = 0; c <= C.cols; c++) for (const x of capePoint(c / C.cols, r / C.rows, time, amount)) this.positions[i++] = x;
    VertexData.ComputeNormals(this.positions, this.indices, this.normals);
    const lit = isHyper(this.mesh.getScene()); // it shades the folds itself; the painted people do it in their colors
    for (let n = 0; n < this.positions.length / 3; n++) {
      const k = lit ? 1 : C.shade + (1 - C.shade) * Math.abs(this.normals[n * 3]! * C.light[0] + this.normals[n * 3 + 1]! * C.light[1] + this.normals[n * 3 + 2]! * C.light[2]);
      for (let j = 0; j < 3; j++) this.colors[n * 4 + j] = C.color[j]! * k;
    }
    this.mesh.updateVerticesData(VertexBuffer.ColorKind, this.colors);
    this.mesh.updateVerticesData(VertexBuffer.PositionKind, this.positions);
    this.mesh.updateVerticesData(VertexBuffer.NormalKind, this.normals);
  }
}
