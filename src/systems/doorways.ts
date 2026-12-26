// Doors of the buildings standing open while people walk through them. The real ones are baked into the walls, so an open doorway (a dark or lamplit
// panel) covers the leaves, and copies cut from the very same door swing out in front of it (src/world/doorLeaves.ts). Whoever goes in passes behind the
// panel, which is what hides them. However many doors are open it is two draw calls: the leaves, and what shows through.
import { Color3, Mesh, StandardMaterial, VertexBuffer, VertexData, type Material, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { BuildingEntrance } from "../world/buildingEntrances";
import type { DoorCut, Soup } from "../world/doorLeaves";
import type { Doorway } from "./crowd";

const D = CONFIG.crowd.social.door, L = D.look;

/** Triangles written afresh each frame into one mesh that only grows. */
export class LooseMesh {
  positions = new Float32Array(0);
  normals = new Float32Array(0);
  colors = new Float32Array(0);
  n = 0;
  private readonly mesh: Mesh;
  constructor(scene: Scene, name: string, material: Material, layer?: number) {
    this.mesh = new Mesh(name, scene);
    Object.assign(this.mesh, { material, isPickable: false, alwaysSelectAsActiveMesh: true, receiveShadows: true });
    if (layer !== undefined) this.mesh.layerMask = layer;
    this.mesh.setEnabled(false);
  }

  /** Adds loose triangles, each corner moved by put(), which turns one point or direction (along, up, out) into the world. */
  add(s: Soup, put: (into: Float32Array, at: number, a: number, y: number, d: number, direction: boolean) => void, color?: (k: number) => number): void {
    const count = s.positions.length / 3;
    if ((this.n + count) * 3 > this.positions.length) this.grow(this.n + count);
    for (let i = 0; i < count; i++) {
      const k = i * 3, to = (this.n + i) * 3, c = (this.n + i) * 4;
      put(this.positions, to, s.positions[k]!, s.positions[k + 1]!, s.positions[k + 2]!, false);
      put(this.normals, to, s.normals[k]!, s.normals[k + 1]!, s.normals[k + 2]!, true);
      for (let q = 0; q < 3; q++) this.colors[c + q] = color ? color(q) * s.colors[i * 4 + q]! : s.colors[i * 4 + q]!;
      this.colors[c + 3] = 1;
    }
    this.n += count;
  }

  private grow(need: number): void {
    const room = Math.max(need, this.positions.length / 1.5, 3000), bigger = (old: Float32Array, size: number): Float32Array<ArrayBuffer> => { const a = new Float32Array(Math.ceil(room) * size); a.set(old); return a; };
    this.positions = bigger(this.positions, 3); this.normals = bigger(this.normals, 3); this.colors = bigger(this.colors, 4);
    const data = new VertexData(), n = this.positions.length / 3;
    data.positions = this.positions; data.normals = this.normals; data.colors = this.colors; data.uvs = new Float32Array(n * 2); data.indices = Uint32Array.from({ length: n }, (_, i) => i);
    data.applyToMesh(this.mesh, true);
  }

  /** Once a frame, after the last add(). */
  flush(): void {
    this.mesh.setEnabled(this.n > 0);
    if (this.n) {
      for (const [kind, a, size] of [[VertexBuffer.PositionKind, this.positions, 3], [VertexBuffer.NormalKind, this.normals, 3], [VertexBuffer.ColorKind, this.colors, 4]] as const) this.mesh.getVertexBuffer(kind)!.updateDirectly(a.subarray(0, this.n * size), 0);
      this.mesh.subMeshes[0]!.indexCount = this.n;
    }
    this.n = 0;
  }

  dispose(): void { this.mesh.dispose(); }
}

/** How one side of the doors looks: the street, or the rooms inside. */
export interface DoorSide {
  cut: (door: BuildingEntrance) => DoorCut;
  /** What the walls round the doors are made of, by name, so a leaf is lit as the door it was cut from. */
  material: string;
  /** What shows through, by day and at night. */
  day: readonly number[];
  night: (x: number) => readonly number[];
  layer?: number;
}

const keyOf = (e: BuildingEntrance): string => `${e.building}:${e.x.toFixed(2)},${e.y.toFixed(1)},${e.z.toFixed(2)}`;

export class Doorways implements System {
  private readonly plain: StandardMaterial;
  private readonly glow: StandardMaterial;
  private leaves: LooseMesh | null = null;
  private readonly beyond: LooseMesh;
  private readonly cuts = new Map<string, { cut: DoorCut; way: Soup }>();
  private readonly swing = new Map<string, { door: BuildingEntrance; open: number }>();

  constructor(private readonly scene: Scene, private readonly used: () => ReadonlyMap<string, Doorway>, private readonly night: () => number, private readonly side: DoorSide) {
    this.plain = new StandardMaterial("doorLeaf", scene);
    this.plain.specularColor = Color3.Black();
    this.glow = new StandardMaterial("doorway", scene);
    this.glow.disableLighting = true; this.glow.emissiveColor = Color3.White(); this.glow.specularColor = Color3.Black();
    this.beyond = new LooseMesh(scene, "doorway", this.glow, side.layer);
  }

  update(dt: number): void {
    const want = new Set<string>();
    for (const { door } of this.used().values()) {
      const e = door.entrance, key = keyOf(e);
      want.add(key);
      if (!this.swing.has(key) && this.swing.size < L.max) this.swing.set(key, { door: e, open: 0 });
    }
    if (!this.swing.size) return;
    this.leaves ??= new LooseMesh(this.scene, "doorLeaves", this.scene.getMaterialByName(this.side.material) ?? this.plain, this.side.layer);
    const dark = this.night(), { day } = this.side;
    for (const [key, s] of this.swing) {
      s.open = Math.min(1, s.open + (want.has(key) ? dt : -dt) / D.swing);
      if (s.open <= 0) { this.swing.delete(key); continue; }
      const { cut, way } = this.made(s.door), { x, y, z, nx, nz } = s.door, inside = this.side.night(x), turn = L.turn * s.open * s.open * (3 - 2 * s.open), tone = (c: number): number => day[c]! + (inside[c]! - day[c]!) * dark;
      const still = (into: Float32Array, at: number, a: number, h: number, d: number, direction: boolean): void => {
        into[at] = (direction ? 0 : x) - nz * a + nx * d; into[at + 1] = (direction ? 0 : y) + h; into[at + 2] = (direction ? 0 : z) + nx * a + nz * d;
      };
      this.leaves.add(cut.frame, still);
      this.beyond.add(way, still, tone);
      for (const leaf of cut.leaves) {
        const c = Math.cos(turn), q = Math.sin(turn) * -leaf.hinge;
        const hung = (into: Float32Array, at: number, a: number, h: number, d: number, direction: boolean): void => {
          const a2 = a * c - d * q, d2 = a * q + d * c;
          still(into, at, direction ? a2 : leaf.x + a2, h, direction ? d2 : cut.front + d2, direction);
        };
        this.leaves.add(leaf, hung);
        if (leaf.panes.positions.length) this.beyond.add(leaf.panes, hung, tone);
      }
    }
    this.leaves.flush(); this.beyond.flush();
  }

  private made(door: BuildingEntrance): { cut: DoorCut; way: Soup } {
    const key = keyOf(door), old = this.cuts.get(key);
    if (old) return old;
    const cut = this.side.cut(door), way: Soup = { positions: [], normals: [], colors: [] }, high = Math.max(...cut.outline.map(([, h]) => h));
    const p = cut.outline;
    for (let i = 1; i < p.length - 1; i++) for (const [a, h] of [p[0]!, p[i]!, p[i + 1]!]) { // darker toward the top: the floor inside catches the light
      const k = 1 - 0.55 * (h / high);
      way.positions.push(a, h, cut.front); way.normals.push(0, 0, 1); way.colors.push(k, k, k, 1);
    }
    const made = { cut, way };
    this.cuts.set(key, made);
    return made;
  }

  dispose(): void { this.leaves?.dispose(); this.beyond.dispose(); this.plain.dispose(); this.glow.dispose(); }
}
