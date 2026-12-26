// Doors of the buildings standing open while people walk through them. The real ones are baked into the walls, so an open doorway (a dark or lamplit
// panel) covers the leaves and new ones swing out in front of it. Whoever goes in passes behind the panel, which is what hides them.
import { Color3, Mesh, MeshBuilder, StandardMaterial, VertexBuffer, type Scene } from "@babylonjs/core";
import { downtown } from "../../shared/broadway/frame";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { Door, Doorway } from "./crowd";

const D = CONFIG.crowd.social.door, L = D.look;

/** Pure: thin instance matrices for one door, open 0..1: the doorway and its one or two leaves. */
export function doorMatrices(d: Pick<Door, "at" | "nx" | "nz" | "width" | "height">, open: number): { way: number[]; leaves: number[][] } {
  const w = Math.min(d.width - L.frame * 2, L.width), h = Math.min(d.height - L.frame, L.height), rx = d.nz, rz = -d.nx; // r: right, seen from outside looking the way the door faces
  const x = d.at.x + d.nx * L.proud, z = d.at.z + d.nz * L.proud, two = w > L.pair, long = two ? w / 2 : w, a = L.turn * open;
  const box = (ox: number, oz: number, dx: number, dz: number, len: number, thick: number): number[] => [dx * len, 0, dz * len, 0, 0, h, 0, 0, -dz * thick, 0, dx * thick, 0, ox, d.at.y, oz, 1];
  return {
    way: box(x - rx * (w / 2), z - rz * (w / 2), rx, rz, w, 1),
    leaves: (two ? [1, -1] : [1]).map((side) => {
      const hx = x + rx * side * (w / 2), hz = z + rz * side * (w / 2);
      return box(hx, hz, -rx * side * Math.cos(a) + d.nx * Math.sin(a), -rz * side * Math.cos(a) + d.nz * Math.sin(a), long, L.thick);
    }),
  };
}

export class Doorways implements System {
  private readonly way: Mesh;
  private readonly leaf: Mesh;
  private readonly wayM = new Float32Array(L.max * 16);
  private readonly wayC = new Float32Array(L.max * 4).fill(1);
  private readonly leafM = new Float32Array(L.max * 32);
  private readonly swing = new Map<string, { door: Door; open: number }>();

  constructor(scene: Scene, private readonly used: () => ReadonlyMap<string, Doorway>, private readonly night: () => number,
    /** What shows through, by day and at night, and which cameras see it: by default the inside of a building seen from the street. */
    private readonly beyond: { day: readonly number[]; night: (x: number) => readonly number[]; layer?: number } = { day: L.day, night: (x) => (downtown(x) ? L.bar : L.night) }) {
    const lit = new StandardMaterial("doorwayDark", scene);
    lit.disableLighting = true; lit.emissiveColor = Color3.White(); lit.specularColor = Color3.Black(); lit.backFaceCulling = false;
    this.way = MeshBuilder.CreatePlane("doorway", { size: 1 }, scene);
    this.way.position.set(0.5, 0.5, 0); this.way.bakeCurrentTransformIntoVertices();
    const at = this.way.getVerticesData(VertexBuffer.PositionKind)!;
    this.way.setVerticesData(VertexBuffer.ColorKind, Array.from({ length: at.length / 3 }, (_, i) => { const k = at[i * 3 + 1]! > 0.5 ? 0.45 : 1; return [k, k, k, 1]; }).flat()); // the floor inside catches the light
    // One leaf: a pane in a dark frame, a meter by a meter by a meter, hinged along x = 0.
    const part = (x0: number, x1: number, y0: number, y1: number, thick: number, c: readonly number[]): Mesh => {
      const m = MeshBuilder.CreateBox("doorLeaf", { width: x1 - x0, height: y1 - y0, depth: thick }, scene);
      m.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); m.bakeCurrentTransformIntoVertices();
      m.setVerticesData(VertexBuffer.ColorKind, Array.from({ length: m.getTotalVertices() }, () => [c[0]!, c[1]!, c[2]!, 1]).flat());
      return m;
    }, s = L.stile, t = s / 2, metal = CONFIG.entrances.storefront.metal;
    this.leaf = Mesh.MergeMeshes([part(0, s, 0, 1, 1, metal), part(1 - s, 1, 0, 1, 1, metal), part(s, 1 - s, 0, t * 2, 1, metal), part(s, 1 - s, 1 - t, 1, 1, metal), part(s, 1 - s, 0.42, 0.42 + t, 1.3, metal), part(s, 1 - s, t * 2, 1 - t, 0.3, L.glass)], true)!;
    this.leaf.name = "doorLeaf";
    const solid = new StandardMaterial("doorLeaf", scene);
    solid.specularColor = Color3.Black(); solid.backFaceCulling = false;
    for (const [mesh, mat, m] of [[this.way, lit, this.wayM], [this.leaf, solid, this.leafM]] as const) {
      mesh.material = mat; mesh.isPickable = false; mesh.alwaysSelectAsActiveMesh = true;
      if (beyond.layer !== undefined) mesh.layerMask = beyond.layer;
      mesh.thinInstanceSetBuffer("matrix", m, 16, false);
      mesh.setEnabled(false);
    }
    this.way.thinInstanceSetBuffer("color", this.wayC, 4, false);
  }

  update(dt: number): void {
    const want = new Set<string>();
    for (const { door } of this.used().values()) {
      const key = `${door.at.x.toFixed(1)},${door.at.z.toFixed(1)}`;
      want.add(key);
      if (!this.swing.has(key) && this.swing.size < L.max) this.swing.set(key, { door, open: 0 });
    }
    let n = 0, leaves = 0;
    const dark = this.night();
    for (const [key, s] of this.swing) {
      s.open = Math.min(1, s.open + (want.has(key) ? dt : -dt) / D.swing);
      if (s.open <= 0) { this.swing.delete(key); continue; }
      const m = doorMatrices(s.door, s.open * s.open * (3 - 2 * s.open)), inside = this.beyond.night(s.door.at.x), day = this.beyond.day;
      this.wayM.set(m.way, n * 16);
      this.wayC.set([0, 1, 2].map((c) => day[c]! + (inside[c]! - day[c]!) * dark), n * 4);
      for (const q of m.leaves) this.leafM.set(q, leaves++ * 16);
      n++;
    }
    for (const [mesh, count] of [[this.way, n], [this.leaf, leaves]] as const) {
      mesh.setEnabled(count > 0);
      if (!count) continue;
      mesh.thinInstanceCount = count;
      mesh.thinInstanceBufferUpdated("matrix");
    }
    if (n) this.way.thinInstanceBufferUpdated("color");
  }

  dispose(): void { this.way.dispose(false, true); this.leaf.dispose(false, true); }
}
