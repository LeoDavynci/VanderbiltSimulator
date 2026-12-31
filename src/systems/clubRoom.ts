// What the moving parts of every club have in common: meshes and swarms on the indoor layer, pictures redrawn a few times a second, the crowd, and
// a system that builds a room's show when the player walks in and throws it away when they leave. Each club adds what makes it that club.
import { Color3, Constants, DynamicTexture, Matrix, Mesh, Quaternion, StandardMaterial, TransformNode, Vector3, VertexData, type Scene } from "@babylonjs/core";
import type { Light } from "@babylonjs/core/Lights/light";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { Avatar } from "../player/avatar";
import { avatarPose, strideLen } from "../player/avatarAnim";
import { randomLook, type Look } from "../player/character";
import type { Walker } from "../player/walker";
import { mulberry32 } from "../props/ambientMath";
import type { MeshData } from "../world/buildingGeometry";
import { beatsAt, dancerAt, fogAt, partAt, type Hue } from "../world/luckyClub/show";
import { ClubMusic, type Song } from "./clubMusic";
import type { Pursuer } from "./barPursuit";
import { pursuitPose } from "./pursuitPose";
import { PeopleRenderer } from "./peopleRenderer";

const S = CONFIG.luckyClub.show, TAU = Math.PI * 2;
export type Paint = (g: CanvasRenderingContext2D, beat: number, calm: boolean) => void;
export interface Swarm { mesh: Mesh; matrices: Float32Array; colors: Float32Array; n: number }
export interface Dancer { x: number; y: number; z: number; yaw: number; /** Working, not cheering. */ dj?: boolean }
export interface Venue { lots: readonly string[]; song: Song; /** Plan middle of the floor in world coordinates, for how loud it is. */ middle: readonly [number, number]; build: (scene: Scene, place: Host) => ClubRoom }
export interface Host { events: EventBus; input: Input; walker: Walker }

const PAPER: readonly Hue[] = [[1, 0.8, 0.25], [1, 0.3, 0.6], [0.35, 0.85, 1], [1, 1, 1], [0.95, 0.25, 0.2]];
/** An emote only lasts a while, so its swing is gone round again and again in the middle of it. phase: radians of the swing. */
const loop = (kind: "cheer" | "dance", phase: number): number => 1 + (((phase % TAU) + TAU) % TAU) / CONFIG.emotes[kind].rate;

export class ClubShow implements System {
  private room: ClubRoom | null = null; private venue: Venue | null = null; private readonly music: ClubMusic;
  constructor(private scene: Scene, private host: Host, volume: number, private venues: readonly Venue[], private world: { building: () => string | null; calm: () => boolean }) { this.music = new ClubMusic(host.events, volume); }
  /** For screenshots and measurements: jump to a moment of the song. */
  skipTo(beat: number): void { if (this.room) this.room.skip = (beat * 60) / S.bpm; }
  get drawn(): { people: number; meshes: number } | null { return this.room ? { people: this.room.people.triangles, meshes: this.room.count } : null; }
  get current(): ClubRoom | null { return this.room; }
  update(dt: number): void {
    const id = this.world.building(), venue = id === null ? null : this.venues.find((v) => v.lots.includes(id)) ?? null;
    if (venue !== this.venue) { this.room?.dispose(); this.room = null; this.venue = venue; if (venue) { this.room = venue.build(this.scene, this.host); this.music.enter(venue.song); } else this.music.leave(); }
    if (!this.room || !venue) return;
    const p = this.host.walker.body.position, near = 1 - Math.min(1, Math.max(0, (Math.hypot(p.x - venue.middle[0], p.z - venue.middle[1]) - 10) / 14)); this.room.update(dt, this.music.update(dt, near), this.world.calm());
  }
  dispose(): void { this.room?.dispose(); this.music.dispose(); }
}

export abstract class ClubRoom {
  dancers: readonly Dancer[] = [];
  pursuit: readonly Pursuer[] = [];
  skip = 0;
  protected readonly q = new Quaternion(); protected readonly root: TransformNode; protected frame = 0; private fell = -1;
  private readonly meshes: Mesh[] = []; private readonly materials: StandardMaterial[] = []; private readonly textures: DynamicTexture[] = []; private readonly nodes: TransformNode[] = [];
  private readonly panels: { texture: DynamicTexture; paint: Paint; every: number; left: number }[] = [];
  private readonly m = new Matrix(); private readonly v = new Vector3(); private readonly size = new Vector3();
  people!: PeopleRenderer; private rig!: Avatar; private joints!: TransformNode[];

  constructor(protected readonly scene: Scene, protected readonly name: string) { this.root = this.node("Show"); }
  /** One frame. beat: where the song is. */
  protected abstract step(dt: number, beat: number, calm: boolean): void;
  protected abstract crowd(beat: number, calm: boolean): readonly Dancer[];
  update(dt: number, seconds: number, calm: boolean): void {
    const beat = beatsAt(seconds + this.skip); this.frame++; this.step(dt, beat, calm);
    for (const s of this.panels) if ((s.left -= dt) <= 0) { s.left = s.every; s.paint(s.texture.getContext() as unknown as CanvasRenderingContext2D, beat, calm); s.texture.update(); }
    if (this.frame % S.crowd.updateEvery === 0) this.pose(this.crowd(beat, calm), beat, calm);
  }
  /** Where its own crowd stands. */
  get standing(): readonly Dancer[] { return this.crowd(0, true); }
  get count(): number { return this.meshes.length + this.people.drawCalls; }

  // ------------------------------------------------------------ building
  protected node(name: string, parent?: TransformNode): TransformNode { const n = new TransformNode(`${this.name}${name}`, this.scene); if (parent) n.parent = parent; this.nodes.push(n); return n; }
  protected mesh(name: string, data: MeshData, material: StandardMaterial, parent?: TransformNode): Mesh {
    const mesh = new Mesh(`${this.name}_${name}`, this.scene), d = new VertexData(); d.positions = data.positions; d.normals = data.normals; d.indices = data.indices; d.colors = data.colors; d.uvs = data.uvs; d.applyToMesh(mesh);
    mesh.material = material; mesh.isPickable = false; mesh.layerMask = CONFIG.render.interiorLayerMask; mesh.alwaysSelectAsActiveMesh = true; if (parent) mesh.parent = parent; this.meshes.push(mesh); return mesh;
  }
  protected lit(name: string): StandardMaterial { const m = new StandardMaterial(this.name + name, this.scene); m.maxSimultaneousLights = 10; m.specularColor = new Color3(0.25, 0.25, 0.28); m.emissiveColor = new Color3(0.1, 0.07, 0.1); this.materials.push(m); return m; }
  protected unlit(name: string, additive = false): StandardMaterial { const m = new StandardMaterial(this.name + name, this.scene); m.disableLighting = true; m.emissiveColor = Color3.White(); m.fogEnabled = false; if (additive) { m.alphaMode = Constants.ALPHA_ADD; m.backFaceCulling = false; m.disableDepthWrite = true; m.alpha = 0.999; } this.materials.push(m); return m; }
  /** Many of one shape in a single draw. fades: its vertex colors carry how see-through it is. */
  protected swarm(name: string, data: MeshData, material: StandardMaterial, n: number, fades = true): Swarm {
    const mesh = this.mesh(name, data, material), matrices = new Float32Array(n * 16), colors = new Float32Array(n * 4).fill(1); mesh.hasVertexAlpha = fades;
    mesh.thinInstanceSetBuffer("matrix", matrices, 16, false); mesh.thinInstanceSetBuffer("color", colors, 4, false); return { mesh, matrices, colors, n };
  }
  /** A round smudge, for fog and light. */
  protected soft(core = 0): DynamicTexture { const t = new DynamicTexture(`${this.name}Soft`, 128, this.scene, true), g = t.getContext() as unknown as CanvasRenderingContext2D, r = g.createRadialGradient(64, 64, 64 * core, 64, 64, 63); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.5, "rgba(255,255,255,.45)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.clearRect(0, 0, 128, 128); g.fillStyle = r; g.fillRect(0, 0, 128, 128); t.hasAlpha = true; t.update(); this.textures.push(t); return t; }
  /** A surface with a picture that moves. y: height the data is measured from. */
  protected panel(name: string, data: MeshData, [w, h]: readonly [number, number], fps: number, y: number, paint: Paint, twoSided = false): Mesh {
    const texture = new DynamicTexture(this.name + name, { width: w, height: h }, this.scene, true), material = this.unlit(name); material.diffuseTexture = texture; material.backFaceCulling = !twoSided; texture.anisotropicFilteringLevel = 8; this.textures.push(texture); const mesh = this.mesh(name, data, material); mesh.position.y = y; this.panels.push({ texture, paint, every: 1 / fps, left: 0 }); return mesh;
  }
  /** The lamps of the room itself, by number, with how strong they were built. */
  protected roomLamps(room: string, which: readonly number[]): { light: Light; power: number }[] { return which.flatMap((i) => { const light = this.scene.getLightByName(`${room}Light_${i}`); return light ? [{ light, power: light.intensity }] : []; }); }
  protected cast(count: number, seed: number): void { const rng = mulberry32(seed), deck = new Map<string, number[]>(), looks = Array.from({ length: count + 1 }, (_, i): Look => ({ ...randomLook(rng, deck), bag: 0, cup: 0, ...(i === count ? { headphones: 1 } : {}) })); this.people = new PeopleRenderer(this.scene, looks, () => false); this.rig = new Avatar(this.scene, undefined, "crowd"); this.joints = this.rig.root.getDescendants(false) as TransformNode[]; }

  // ------------------------------------------------------------ every frame
  protected put(s: Swarm, i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, q: Quaternion, c: Hue, a = 1): void { this.v.set(x, y, z); this.size.set(sx, sy, sz); Matrix.ComposeToRef(this.size, q, this.v, this.m); this.m.copyToArray(s.matrices, i * 16); s.colors[i * 4] = c[0]; s.colors[i * 4 + 1] = c[1]; s.colors[i * 4 + 2] = c[2]; s.colors[i * 4 + 3] = a; }
  protected send(s: Swarm): void { s.mesh.thinInstanceBufferUpdated("matrix"); s.mesh.thinInstanceBufferUpdated("color"); }
  /** Fog jets: tall puffs that turn to the camera, at the drop only. */
  protected puffs(s: Swarm, beat: number, tone: Hue, calm: boolean, jets: readonly (readonly [number, number])[], floor: number): void {
    const F = S.fog, full = fogAt(beat), eye = this.scene.activeCamera?.globalPosition; s.mesh.isVisible = full > 0.01; if (full <= 0.01 || !eye) return;
    jets.forEach(([x, z], j) => { for (let i = 0; i < F.puffs; i++) { const k = (i / F.puffs + beat * (calm ? 0.05 : 0.22)) % 1, w = F.size * (0.3 + 0.9 * k), sx = x + Math.sin(i * 7.1 + j) * 0.35 * k, sz = z + Math.cos(i * 5.3 + j) * 0.35 * k; Quaternion.RotationYawPitchRollToRef(Math.atan2(sx - eye.x, sz - eye.z) + Math.PI, 0, i + k, this.q); this.put(s, j * F.puffs + i, sx, floor + F.height * k ** 0.8, sz, w, w, 1, this.q, [0.8 + 0.2 * tone[0], 0.8 + 0.2 * tone[1], 0.8 + 0.2 * tone[2]], F.alpha * full * (1 - k) * 1.6); } }); this.send(s);
  }
  /** Bits of paper let go at the drop. They flutter down for a while and are gone before the song comes round. floor: its height, r meters out. */
  protected paperFall(s: Swarm, dt: number, beat: number, calm: boolean, at: (x: number, b: number) => readonly [number, number], top: number, floor: (r: number) => number): void {
    const F = S.confetti, { part, t } = partAt(beat); if (part === "drop" && t < 0.1 && this.fell < 0) this.fell = 0; if (this.fell < 0) return;
    this.fell += dt; const long = 12 / F.fall; if (this.fell > long) { this.fell = -1; s.mesh.isVisible = false; return; } s.mesh.isVisible = true;
    for (let i = 0; i < F.count; i++) { const a = i * 2.39996, r = F.spread * Math.sqrt((i + 0.5) / F.count), late = ((i * 0.618) % 1) * 3.2, sec = Math.max(0, this.fell - late), low = floor(r), y = Math.max(low, top - sec * F.fall * (0.8 + 0.4 * ((i * 0.317) % 1)) * 1.4), down = y <= low, w = (calm ? 0.4 : 1) * sec, [x, z] = at(Math.cos(a) * r + (down ? 0 : 0.25 * Math.sin(w * 2 + i)), Math.sin(a) * r + (down ? 0 : 0.25 * Math.cos(w * 1.7 + i))); if (down) Quaternion.RotationYawPitchRollToRef(i, Math.PI / 2, 0, this.q); else Quaternion.RotationYawPitchRollToRef(w * 1.3 + i, w * 2.6 + i * 2, w * 1.1, this.q); const size = sec > 0 && this.fell < long - 1 ? F.size : 0.0001; this.put(s, i, x, y, z, size * 1.6, size, 1, this.q, PAPER[i % PAPER.length]!); }
    this.send(s);
  }
  /** Everyone is posed at once, but only on every other frame. */
  private pose(all: readonly Dancer[], beat: number, calm: boolean): void {
    const eye = this.scene.activeCamera?.globalPosition, k = calm ? 0.5 : 1, rig = this.rig;
    this.dancers = all;
    all.forEach((s, i) => {
      const runner = s.dj ? undefined : this.pursuit[i], at = runner && runner.next >= -1 ? runner : s;
      const d = dancerAt(i, beat, calm), level = eye && Math.hypot(eye.x - at.x, eye.y - at.y, eye.z - at.z) < S.crowd.near ? 1 : 2, scale = 0.94 + 0.12 * ((i * 0.618) % 1); rig.root.scaling.setAll(scale);
      if (runner && runner.next >= -1) {
        rig.place(runner.x, runner.y, runner.z, runner.yaw);
        rig.apply(pursuitPose(runner, beat, scale));
      } else {
        rig.place(s.x, s.y + (s.dj ? 0 : d.hop), s.z, s.yaw + (s.dj ? 0 : d.turn));
        rig.apply(avatarPose({ mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: beat, climbT: 0, stride: strideLen(0), scale, seed: i, emote: d.armsUp && !s.dj ? { kind: "cheer", elapsed: loop("cheer", beat * k * Math.PI + i * 0.4) } : { kind: "dance", elapsed: loop("dance", beat * k * Math.PI + (i % 5) * 0.14) } }));
      }
      rig.root.computeWorldMatrix(true); for (const n of this.joints) n.computeWorldMatrix(true); this.people.write(i, level, rig, { phone: false, umbrella: false });
    }); this.people.flush();
  }
  dispose(): void { this.people.dispose(); this.rig.dispose(); for (const m of this.meshes) m.dispose(); for (const m of this.materials) m.dispose(); for (const t of this.textures) t.dispose(); for (const n of this.nodes) n.dispose(); }
}
