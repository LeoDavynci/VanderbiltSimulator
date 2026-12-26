// Doors of the buildings standing open while people walk through them. The real ones are baked into the walls, so an open doorway (a dark or lamplit
// panel, or a picture of
// what is there, src/systems/doorPictures.ts) covers the leaves, and copies cut from the very same door swing out in front of it (src/world/doorLeaves.ts). Whoever goes in passes behind the
// panel, which is what hides them. However many doors are open it is three draw calls: the leaves, what shows through (opaque, so it hides baked doors and glass behind it), and the glass film on the leaves.
import { type BaseTexture, Color3, Mesh, StandardMaterial, Vector3, VertexBuffer, VertexData, type Material, type Scene } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { System } from "../core/game";
import type { BuildingEntrance } from "../world/buildingEntrances";
import type { DoorCut, Soup } from "../world/doorLeaves";
import type { Doorway } from "./crowd";
import type { DoorPictures } from "./doorPictures";

const D = CONFIG.crowd.social.door, L = D.look;

/** Triangles written afresh each frame into one mesh that only grows. */
export class LooseMesh {
  positions = new Float32Array(0);
  normals = new Float32Array(0);
  colors = new Float32Array(0);
  uvs = new Float32Array(0);
  n = 0;
  private readonly mesh: Mesh;
  private readonly min = new Vector3();
  private readonly max = new Vector3();
  constructor(scene: Scene, name: string, material: Material, layer?: number, seeThrough = false) {
    this.mesh = new Mesh(name, scene);
    Object.assign(this.mesh, { material, isPickable: false, alwaysSelectAsActiveMesh: true, receiveShadows: true, hasVertexAlpha: seeThrough });
    if (layer !== undefined) this.mesh.layerMask = layer;
    this.mesh.setEnabled(false);
  }

  /** Adds loose triangles, each corner moved by put(), which turns one point or direction (along, up, out) into the world. uv: where a corner is on a picture. */
  add(s: Soup, put: (into: Float32Array, at: number, a: number, y: number, d: number, direction: boolean) => void, color?: (k: number, i: number) => number, uv?: (i: number, axis: 0 | 1) => number): void {
    const count = s.positions.length / 3;
    if ((this.n + count) * 3 > this.positions.length) this.grow(this.n + count);
    for (let i = 0; i < count; i++) {
      const k = i * 3, to = (this.n + i) * 3, c = (this.n + i) * 4;
      put(this.positions, to, s.positions[k]!, s.positions[k + 1]!, s.positions[k + 2]!, false);
      put(this.normals, to, s.normals[k]!, s.normals[k + 1]!, s.normals[k + 2]!, true);
      for (let q = 0; q < 3; q++) this.colors[c + q] = color ? color(q, i) * s.colors[i * 4 + q]! : s.colors[i * 4 + q]!;
      this.colors[c + 3] = s.colors[i * 4 + 3]!;
      this.uvs[(this.n + i) * 2] = uv ? uv(i, 0) : 0; this.uvs[(this.n + i) * 2 + 1] = uv ? uv(i, 1) : 0;
    }
    this.n += count;
  }

  private grow(need: number): void {
    const room = Math.max(need, this.positions.length / 1.5, 3000), bigger = (old: Float32Array, size: number): Float32Array<ArrayBuffer> => { const a = new Float32Array(Math.ceil(room) * size); a.set(old); return a; };
    this.positions = bigger(this.positions, 3); this.normals = bigger(this.normals, 3); this.colors = bigger(this.colors, 4); this.uvs = bigger(this.uvs, 2);
    const data = new VertexData(), n = this.positions.length / 3;
    data.positions = this.positions; data.normals = this.normals; data.colors = this.colors; data.uvs = this.uvs; data.indices = Uint32Array.from({ length: n }, (_, i) => i);
    data.applyToMesh(this.mesh, true);
  }

  /** Once a frame, after the last add(). */
  flush(): void {
    this.mesh.setEnabled(this.n > 0);
    if (this.n) {
      for (const [kind, a, size] of [[VertexBuffer.PositionKind, this.positions, 3], [VertexBuffer.NormalKind, this.normals, 3], [VertexBuffer.ColorKind, this.colors, 4], [VertexBuffer.UVKind, this.uvs, 2]] as const) this.mesh.getVertexBuffer(kind)!.updateDirectly(a.subarray(0, this.n * size), 0);
      const part = this.mesh.subMeshes[0]!;
      part.indexCount = this.n;
      let minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
      for (let i = 0; i < this.n * 3; i += 3) {
        const px = this.positions[i]!, py = this.positions[i + 1]!, pz = this.positions[i + 2]!;
        if (px < minX) minX = px; if (px > maxX) maxX = px;
        if (py < minY) minY = py; if (py > maxY) maxY = py;
        if (pz < minZ) minZ = pz; if (pz > maxZ) maxZ = pz;
      }
      const bounds = this.mesh.getBoundingInfo();
      bounds.reConstruct(this.min.set(minX, minY, minZ), this.max.set(maxX, maxY, maxZ));
      part.setBoundingInfo(bounds); // a part of a mesh needs its own, or sorting what is see-through fails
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
  /** Every door on this side that could be near the player: those with glass are see-through while shut too. */
  doors: () => readonly BuildingEntrance[];
  pictures: DoorPictures;
}

const keyOf = (e: BuildingEntrance): string => `${e.building}:${e.x.toFixed(2)},${e.y.toFixed(1)},${e.z.toFixed(2)}`;

export class Doorways implements System {
  private readonly plain: StandardMaterial;
  private readonly glow: StandardMaterial;
  private readonly paneMat: StandardMaterial;
  private leaves: LooseMesh | null = null;
  private readonly beyond: LooseMesh;
  private readonly panes: LooseMesh;
  private readonly cuts = new Map<string, { cut: DoorCut; way: Soup; glass: boolean }>();
  private shut: BuildingEntrance[] = [];
  private lookIn = 0;
  private readonly swing = new Map<string, { door: BuildingEntrance; open: number }>();

  constructor(private readonly scene: Scene, private readonly used: () => ReadonlyMap<string, Doorway>, private readonly night: () => number, private readonly side: DoorSide, private readonly at: () => { x: number; y: number; z: number }) {
    this.plain = new StandardMaterial("doorLeaf", scene);
    this.plain.specularColor = Color3.Black();
    this.glow = new StandardMaterial("doorway", scene);
    this.glow.disableLighting = true; this.glow.emissiveColor = Color3.White(); this.glow.specularColor = Color3.Black();
    this.paneMat = new StandardMaterial("doorPane", scene);
    this.paneMat.disableLighting = true; this.paneMat.emissiveColor = Color3.White(); this.paneMat.specularColor = Color3.Black();
    // Opaque so it writes depth and covers baked doors and transparent room glass behind the doorway.
    this.beyond = new LooseMesh(scene, "doorway", this.glow, side.layer, false);
    this.panes = new LooseMesh(scene, "doorPanes", this.paneMat, side.layer, true);
  }

  update(dt: number): void {
    const want = new Set<string>(), { pictures } = this.side;
    for (const { door } of this.used().values()) {
      const e = door.entrance, key = keyOf(e);
      want.add(key);
      if (!this.swing.has(key) && this.swing.size < L.max) this.swing.set(key, { door: e, open: 0 });
    }
    if ((this.lookIn -= dt) <= 0) { this.lookIn = L.near.everySec; this.shut = this.nearby(); }
    const drawn = new Map([...this.swing]);
    let fresh = true; // cutting a door takes a few milliseconds: one new one a frame
    for (const door of this.shut) {
      const key = keyOf(door), known = this.cuts.get(key);
      if (drawn.has(key) || (!known && !fresh)) continue;
      if (!known) fresh = false;
      if ((known ?? this.made(door)).glass) drawn.set(key, { door, open: 0 });
    }
    if (!drawn.size) { this.leaves?.flush(); this.beyond.flush(); this.panes.flush(); return; }
    this.leaves ??= new LooseMesh(this.scene, "doorLeaves", this.scene.getMaterialByName(this.side.material) ?? this.plain, this.side.layer);
    this.show(pictures.texture);
    const dark = this.night(), { day } = this.side, film = L.film.day + (L.film.night - L.film.day) * dark, glass: (() => void)[] = [];
    for (const [key, s] of drawn) {
      if (this.swing.has(key)) {
        s.open = Math.min(1, s.open + (want.has(key) ? dt : -dt) / D.swing);
        if (s.open <= 0) { s.open = 0; this.swing.delete(key); if (!this.cuts.get(key)?.glass) continue; }
      }
      pictures.ask?.(s.door.building);
      const { cut, way } = this.made(s.door), { x, y, z, nx, nz } = s.door, inside = this.side.night(x), turn = L.turn * s.open * s.open * (3 - 2 * s.open);
      const still = (into: Float32Array, at: number, a: number, h: number, d: number, direction: boolean): void => {
        into[at] = (direction ? 0 : x) - nz * a + nx * d; into[at + 1] = (direction ? 0 : y) + h; into[at + 2] = (direction ? 0 : z) + nx * a + nz * d;
      };
      this.leaves.add(cut.frame, still);
      const [u0, v0, u1, v1] = (pictures.texture && pictures.placeOf(s.door)) || [0, 0, 0, 0], x0 = cut.outline[0]![0], wide = cut.outline[1]![0] - x0, high = Math.max(...cut.outline.map(([, h]) => h)), p = way.positions;
      if (u1) this.beyond.add(way, still, () => 1, (i, axis) => (axis ? v0 + ((v1 - v0) * p[i * 3 + 1]!) / high : u0 + ((u1 - u0) * (p[i * 3]! - x0)) / wide));
      else this.beyond.add(way, still, (c, i) => (day[c]! + (inside[c]! - day[c]!) * dark) * (1 - 0.55 * (p[i * 3 + 1]! / high))); // darker toward the top: the floor inside catches the light
      for (const leaf of cut.leaves) {
        const c = Math.cos(turn), q = Math.sin(turn) * -leaf.hinge;
        const hung = (into: Float32Array, at: number, a: number, h: number, d: number, direction: boolean): void => {
          const a2 = a * c - d * q, d2 = a * q + d * c;
          still(into, at, direction ? a2 : leaf.x + a2, h, direction ? d2 : cut.front + d2, direction);
        };
        this.leaves.add(leaf, hung);
        if (leaf.panes.positions.length) glass.push(() => this.panes.add(leaf.panes, hung, () => film));
      }
    }
    for (const draw of glass) draw();
    this.leaves.flush(); this.beyond.flush(); this.panes.flush();
  }

  /** The doors closest to the player. */
  private nearby(): BuildingEntrance[] {
    const p = this.at(), far = (e: BuildingEntrance): number => Math.hypot(e.x - p.x, e.y - p.y, e.z - p.z);
    return this.side.doors().filter((e) => e.visual !== false && Math.abs(e.x - p.x) < L.near.m && far(e) < L.near.m).sort((a, b) => far(a) - far(b)).slice(0, L.near.max);
  }

  private show(texture: BaseTexture | null): void {
    if (this.glow.emissiveTexture === texture) return;
    this.glow.emissiveTexture = texture;
    this.glow.emissiveColor = texture ? Color3.Black() : Color3.White();
  }

  private made(door: BuildingEntrance): { cut: DoorCut; way: Soup; glass: boolean } {
    const key = keyOf(door), old = this.cuts.get(key);
    if (old) return old;
    const cut = this.side.cut(door), way: Soup = { positions: [], normals: [], colors: [] };
    const p = cut.outline;
    for (let i = 1; i < p.length - 1; i++) for (const [a, h] of [p[0]!, p[i]!, p[i + 1]!]) { way.positions.push(a, h, cut.front); way.normals.push(0, 0, 1); way.colors.push(1, 1, 1, 1); }
    const made = { cut, way, glass: cut.leaves.some((l) => l.panes.positions.length > 0) };
    this.cuts.set(key, made);
    return made;
  }

  dispose(): void { this.leaves?.dispose(); this.beyond.dispose(); this.panes.dispose(); this.plain.dispose(); this.glow.dispose(); this.paneMat.dispose(); }
}
