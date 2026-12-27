import { type Mesh, MeshBuilder, type Scene, Vector3 } from "@babylonjs/core";
import type { System } from "../core/game";
import { merge, paint, vertexColorMaterial } from "../player/avatar";
import type { Colliders } from "../props/colliders";
import { writeMatrix } from "../props/instanceLod";
import { InstanceSet } from "../props/instanceSet";
import { type Crossing, type Light, lightFor, type Walk, walkFor } from "../props/junctions";
import { beside, layoutSignals } from "../props/signalLayout";
import { CONFIG } from "../core/config";

const J = CONFIG.junctions, P = J.pole;
type RGB = readonly [number, number, number];
const COLORS: Record<Light, RGB> = { red: [1, 0.12, 0.08], yellow: [1, 0.72, 0.05], green: [0.1, 0.95, 0.5] }, ROW: Record<Light, number> = { red: 1, yellow: 0, green: -1 };
const METAL: RGB = [0.13, 0.14, 0.15], DARK: RGB = [0.05, 0.05, 0.055], WHITE: RGB = [0.95, 0.95, 0.92], HAND: RGB = [1, 0.38, 0.05];
const BLINK_HZ = 1;

type Shape = "ball" | "arrow" | "man" | "hand";
interface Lamp { x: number; y: number; z: number; yaw: number; show: (t: number) => string; shown?: string }

// Mast arms with a light over each lane, walk signals at the crosswalks and stop signs. Only the lit lamp of each light is drawn.
export class Signals implements System {
  private sets: InstanceSet[] = [];
  private lamps: Lamp[] = [];
  private readonly seenFrom = new Vector3(Infinity, 0, 0);
  private lit = new Map<Shape, { mesh: Mesh; matrices: Float32Array; colors: Float32Array }>();

  /** clock: seconds, the same for everyone in the room. taken: where nothing can stand (roads, buildings). */
  constructor(private scene: Scene, junctions: readonly Crossing[], private clock: () => number, heightAt: (x: number, z: number) => number, taken: (x: number, z: number) => boolean, colliders?: Colliders) {
    const mat = vertexColorMaterial(scene, "signals");
    const glow = vertexColorMaterial(scene, "signalLamp");
    glow.disableLighting = true;
    glow.emissiveColor.set(1, 1, 1);
    const box = (w: number, h: number, d: number, c: RGB, x = 0, y = 0, z = 0): Mesh => paint(MeshBuilder.CreateBox("b", { width: w, height: h, depth: d }, scene), c, x, y, z);
    const rod = (r: number, h: number, c: RGB, y: number): Mesh => paint(MeshBuilder.CreateCylinder("p", { diameterTop: r * 1.6, diameterBottom: r * 2, height: h, tessellation: 8 }, scene), c, 0, y, 0);
    const disc = (r: number, sides: number, c: RGB, y: number, z: number): Mesh => paint(MeshBuilder.CreateDisc("d", { radius: r, tessellation: sides, sideOrientation: 2 }, scene), c, 0, y, z);
    // Built facing -z, the side a driver heading +z sees.
    const mast = merge([rod(P.radius, P.height, METAL, P.height / 2), rod(P.radius * 1.7, 0.35, METAL, 0.17)], "signalPole", mat);
    const arm = merge([box(1, P.armRadius * 2, P.armRadius * 2, METAL, -0.5)], "signalArm", mat); // one meter toward the road, stretched to length
    const head = merge([box(0.62, 1.4, 0.03, DARK, 0, 0, 0.06), box(0.36, 1.12, 0.2, METAL), ...[-1, 0, 1].flatMap((k) => [disc(0.14, 12, DARK, k * J.lampGap, -0.102), box(0.3, 0.03, 0.16, METAL, 0, k * J.lampGap + 0.15, -0.18)])], "signalHead", mat);
    const walk = merge([rod(0.05, J.walkPost, METAL, J.walkPost / 2), box(0.42, 0.46, 0.2, METAL, 0, J.walkPost - 0.25, -0.08), box(0.36, 0.4, 0.01, DARK, 0, J.walkPost - 0.25, -0.183), box(0.1, 0.16, 0.08, [0.75, 0.68, 0.1], 0, 1.1, -0.06)], "walkSignal", mat);
    const S = J.sign, r = S.size / 2 / Math.cos(Math.PI / 8), y = S.post + S.size / 2;
    const plate = (size: number, c: RGB, z: number): Mesh => { const m = disc(size, 8, c, y, z); m.rotation.z = Math.PI / 8; return m; };
    const stop = merge([rod(0.035, S.post + S.size, [0.55, 0.56, 0.57], (S.post + S.size) / 2), plate(r, WHITE, -0.05), plate(r * 0.93, [0.72, 0.05, 0.06], -0.055)], "stopSign", mat);

    const at = layoutSignals(junctions, taken), spots = new Map<Mesh, number[][]>([mast, arm, head, walk, stop].map((m) => [m, []]));
    const put = (m: Mesh, ...row: number[]): void => { spots.get(m)!.push(row); };
    const solid = (x: number, z: number, h: number): void => colliders?.add({ x, z, r: CONFIG.colliders.lampR, y0: heightAt(x, z), h });
    for (const m of at.masts) {
      const y = heightAt(m.x, m.z);
      put(mast, m.x, y, m.z, m.yaw);
      put(arm, m.x, y + P.armY, m.z, m.yaw, m.reach);
      solid(m.x, m.z, P.height);
      for (const h of m.heads) {
        const p = beside(m, m.yaw, -0.2, -h.side), hy = y + (h.side ? J.headY : J.headY - 1.8);
        put(head, p.x, hy, p.z, m.yaw);
        const face = beside(p, m.yaw, -0.11, 0);
        this.lamps.push({ x: face.x, y: hy, z: face.z, yaw: m.yaw, show: (t) => {
          const light = lightFor(m.j, m.arm, t, h.left);
          // A left lane without the arrow shows a plain green: go when the way is clear.
          return `${h.left && (light !== "green" || lightFor(m.j, m.arm, t) !== "green") ? "arrow" : "ball"} ${light}`;
        } });
      }
    }
    for (const w of at.walks) {
      const y = heightAt(w.x, w.z), face = beside(w, w.yaw, -0.19, 0), WORDS: Record<Walk, string> = { walk: "man", hurry: "hand", stop: "hand" };
      put(walk, w.x, y, w.z, w.yaw);
      solid(w.x, w.z, J.walkPost);
      this.lamps.push({ x: face.x, y: y + J.walkPost - 0.25, z: face.z, yaw: w.yaw, show: (t) => { const k = walkFor(w.j, w.yaw, t); return k === "hurry" && t * BLINK_HZ % 1 < 0.5 ? "" : WORDS[k]; } });
    }
    for (const s of at.stops) { put(stop, s.x, heightAt(s.x, s.z), s.z, s.yaw); solid(s.x, s.z, S.post + S.size); }
    for (const [mesh, rows] of spots) {
      const matrices = new Float32Array(rows.length * 16);
      rows.forEach(([x, y, z, yaw, stretch = 1], i) => writeMatrix(matrices, i, x!, y!, z!, yaw!, stretch, 1, 1));
      const { nearRadius, cosHalf, refillSec } = CONFIG.props;
      this.sets.push(new InstanceSet(scene, [mesh], matrices, new Float32Array(rows.length * 4).fill(1), { farDist: [CONFIG.fog.end], nearRadius, cosHalf, refillSec }));
    }
    const bar = (w: number, h: number, x: number, y: number, turn = 0): Mesh => { const m = box(w, h, 0.01, [1, 1, 1], x, y); m.rotation.z = turn; return m; };
    const shapes: Record<Shape, Mesh[]> = {
      ball: [disc(0.14, 14, [1, 1, 1], 0, 0)],
      arrow: [bar(0.2, 0.05, 0.02, 0), bar(0.13, 0.05, -0.05, 0.04, Math.PI / 4), bar(0.13, 0.05, -0.05, -0.04, -Math.PI / 4)],
      man: [disc(0.035, 8, [1, 1, 1], 0.13, 0), bar(0.06, 0.13, 0, 0.02), bar(0.03, 0.14, -0.04, -0.1, -0.4), bar(0.03, 0.14, 0.04, -0.1, 0.4), bar(0.025, 0.12, -0.055, 0.03, -0.5), bar(0.025, 0.12, 0.055, 0.03, 0.5)],
      hand: [bar(0.15, 0.14, 0, -0.07), bar(0.03, 0.13, -0.06, 0.05), bar(0.03, 0.16, -0.02, 0.07), bar(0.03, 0.15, 0.02, 0.065), bar(0.03, 0.12, 0.06, 0.045), bar(0.03, 0.1, 0.1, -0.05, -0.6)],
    };
    for (const [shape, parts] of Object.entries(shapes) as [Shape, Mesh[]][]) {
      const mesh = merge(parts, `signal_${shape}`, glow), matrices = new Float32Array(this.lamps.length * 16), colors = new Float32Array(this.lamps.length * 4).fill(1);
      mesh.alwaysSelectAsActiveMesh = true; // tiny lamps in every direction, update leaves out the far ones
      mesh.freezeWorldMatrix();
      mesh.thinInstanceSetBuffer("matrix", matrices, 16, false);
      mesh.thinInstanceSetBuffer("color", colors, 4, false);
      this.lit.set(shape, { mesh, matrices, colors });
    }
  }

  update(dt: number): void {
    for (const set of this.sets) set.update(dt);
    const t = this.clock();
    let changed = false;
    for (const l of this.lamps) {
      const now = l.show(t);
      if (now !== l.shown) { l.shown = now; changed = true; }
    }
    const eye = this.scene.activeCamera?.globalPosition;
    if (eye && Vector3.DistanceSquared(eye, this.seenFrom) > J.lightMoveM ** 2) { this.seenFrom.copyFrom(eye); changed = true; }
    if (!changed) return;
    for (const [shape, { mesh, matrices, colors }] of this.lit) {
      let n = 0;
      for (const l of this.lamps) {
        const [kind, light] = l.shown!.split(" ") as [Shape, Light | undefined];
        if (kind !== shape || Math.hypot(l.x - this.seenFrom.x, l.z - this.seenFrom.z) > J.lightM) continue;
        colors.set(light ? COLORS[light] : shape === "hand" ? HAND : WHITE, n * 4);
        writeMatrix(matrices, n++, l.x, l.y + (light ? ROW[light] * J.lampGap : 0), l.z, l.yaw, 1, 1, 1);
      }
      mesh.thinInstanceCount = n;
      mesh.isVisible = n > 0; // Babylon renders an empty thin-instance host as an ordinary mesh
      mesh.thinInstanceBufferUpdated("matrix");
      mesh.thinInstanceBufferUpdated("color");
    }
  }
}
