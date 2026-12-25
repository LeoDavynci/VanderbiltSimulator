// Everything that moves in the club at the Lucky Bastard Saloon: rings, the ball in its hat, beams, lasers, fog, the lit floor, the big screen,
// the tunnel, the bull, the crowd and the song. It is built when the player walks in and thrown away when they leave. The numbers come from
// src/world/luckyClub/show.ts; the "Reduce camera motion" setting and the system's own switch slow all of it down.
import { Color3, Constants, DynamicTexture, Matrix, Mesh, Quaternion, StandardMaterial, TransformNode, Vector3, VertexData, type Scene } from "@babylonjs/core";
import type { Light } from "@babylonjs/core/Lights/light";
import { BULL, PIT, SCREEN, STAGE, toWorld, TUNNEL } from "../../shared/luckyClubPlan";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { Avatar } from "../player/avatar";
import { avatarPose, strideLen } from "../player/avatarAnim";
import { randomLook, type Look } from "../player/character";
import { mulberry32 } from "../props/ambientMath";
import type { Walker } from "../player/walker";
import type { Input } from "../core/input";
import { emptyMesh, type MeshData, type V } from "../world/buildingGeometry";
import { YAW } from "../world/casaRosa/kit";
import { picture } from "../world/luckyClub/kit";
import { ballHat, ballMesh, beamMesh, bullMesh, cardMesh, hoopMesh, laserMesh, ringBody, ringLamps } from "../world/luckyClub/moving";
import { mount, rail, rideOn, verdict, type BullRide } from "../world/luckyClub/bull";
import { beamAt, beatsAt, colorsAt, dancerAt, dancers, energyAt, fogAt, laserAt, paintFloor, paintTunnel, paintWall, partAt, pulse, ringAt, type Hue } from "../world/luckyClub/show";
import { LuckyMusic } from "./luckyMusic";
import { PeopleRenderer } from "./peopleRenderer";

const C = CONFIG.luckyClub, S = C.show, TAU = Math.PI * 2, Y = C.elevation;
/** An emote only lasts a while, so its swing is gone round again and again in the middle of it. phase: radians of the swing. */
const loop = (kind: "cheer" | "dance", phase: number): number => 1 + (((phase % TAU) + TAU) % TAU) / CONFIG.emotes[kind].rate;
const PAPER: readonly Hue[] = [[1, 0.8, 0.25], [1, 0.3, 0.6], [0.35, 0.85, 1], [1, 1, 1], [0.95, 0.25, 0.2]];
interface Panel { texture: DynamicTexture; paint: (g: CanvasRenderingContext2D, beat: number, calm: boolean) => void; every: number; left: number }
interface Swarm { mesh: Mesh; matrices: Float32Array; colors: Float32Array; n: number }

export class LuckyShow implements System {
  private room: Room | null = null;
  private readonly music: LuckyMusic;
  private riding: BullRide | null = null; private best = 0; private seed = 1; private told = 0;
  constructor(private scene: Scene, private events: EventBus, volume: number, private input: Input, private walker: Walker, private world: { inside: () => boolean; calm: () => boolean }) { this.music = new LuckyMusic(events, volume); }
  /** For screenshots and measurements: jump to a moment of the song. */
  skipTo(beat: number): void { if (this.room) this.room.skip = (beat * 60) / S.bpm; }
  get drawn(): { people: number; meshes: number } | null { return this.room ? { people: this.room.people.triangles, meshes: this.room.count } : null; }
  update(dt: number): void {
    const inside = this.world.inside();
    if (!inside) { if (this.room) { this.room.dispose(); this.room = null; this.music.leave(); if (this.riding) { this.riding = null; this.say(""); } } return; }
    if (!this.room) { this.room = new Room(this.scene); this.music.enter(); }
    const p = this.walker.body.position, [cx, cz] = toWorld(PIT.x, PIT.b), near = 1 - Math.min(1, Math.max(0, (Math.hypot(p.x - cx, p.z - cz) - 10) / 14)), seconds = this.music.update(dt, near);
    this.ride(dt); this.room.update(dt, seconds, this.world.calm(), this.riding);
    if (this.riding) { const at = this.room.saddle(); this.walker.body.position.set(at.x, at.y - S.ride.seat + CONFIG.student.height / 2, at.z); } // the seat goes where he goes
  }
  private say(text: string): void { this.events.emit("activityPrompt", { text }); }
  /** Eight seconds on Sir Loin. Getting on and off is the seat's business (furniture.ts); staying on is this. */
  private ride(dt: number): void {
    const on = !!this.walker.sitting?.ride;
    if (!on) { if (this.riding) { this.finish(this.riding.seconds); } return; }
    if (!this.riding) { this.riding = mount(); this.seed = this.seed * 1.7 + 2.3; this.told = 0; }
    this.riding = rideOn(this.riding, dt, Number(this.input.held("KeyD")) - Number(this.input.held("KeyA")), this.seed % 6.28, this.world.calm());
    if ((this.told -= dt) <= 0) { this.told = S.ride.tellEvery; this.say(`Bail out, or balance with A and D   ${rail(this.riding.lean)}   ${this.riding.seconds.toFixed(1)} s`); }
    if (this.riding.off || this.riding.seconds >= S.ride.win) { const s = this.riding.seconds; this.walker.stand(); this.finish(s); }
  }
  private finish(seconds: number): void { this.riding = null; this.say(""); this.events.emit("toast", verdict(seconds, this.best)); this.best = Math.max(this.best, seconds); }
  dispose(): void { this.room?.dispose(); this.music.dispose(); }
}

class Room {
  skip = 0;
  private readonly root: TransformNode; private readonly meshes: Mesh[] = []; private readonly materials: StandardMaterial[] = []; private readonly textures: DynamicTexture[] = [];
  private readonly rings: { node: TransformNode; lamps: StandardMaterial }[]; private readonly ball: TransformNode; private readonly ballLight: StandardMaterial; private readonly bull: TransformNode;
  private readonly beams: Swarm; private readonly lasers: Swarm; private readonly fog: Swarm; private readonly specks: Swarm; private readonly hoops: Swarm; private readonly panels: Panel[];
  private readonly spots = dancers(S.crowd.count); private readonly looks: Look[]; readonly people: PeopleRenderer; private readonly rig: Avatar; private readonly nodes: TransformNode[]; private spin = 0; private lean = 0; private frame = 0; private readonly paper: Swarm; private fell = -1;
  private readonly lamps: { light: Light; power: number }[];
  private readonly m = new Matrix(); private readonly q = new Quaternion(); private readonly v = new Vector3(); private readonly one = new Vector3(1, 1, 1);

  constructor(private scene: Scene) {
    const [cx, cz] = toWorld(PIT.x, PIT.b), floor = this.lit("luckyLit"), glow = (name: string): StandardMaterial => this.unlit(name);
    this.root = new TransformNode("luckyShow", scene); this.root.position.set(cx, Y, cz); this.root.rotation.y = YAW.back;
    const dark = this.lit("luckyDark");
    this.rings = S.rings.map((r, i) => { const node = new TransformNode(`luckyRing${i}`, scene), lamps = glow(`luckyRing${i}`); node.parent = this.root; this.mesh("ringBody", ringBody(r), dark, node); this.mesh("ringLamps", ringLamps(r), lamps, node); return { node, lamps }; });
    this.ball = new TransformNode("luckyBall", scene); this.ball.parent = this.root; this.ball.position.y = S.ball.y; this.ballLight = glow("luckyBall"); this.mesh("ball", ballMesh(), this.ballLight, this.ball); this.mesh("ballHat", ballHat(), floor, this.ball);
    const wire = emptyMesh(); for (const x of [-0.02, 0.02]) picture(wire, [[x, S.ball.y + 2, 0], [-x, S.ball.y + 2, 0], [-x, 11.2, 0], [x, 11.2, 0]], [0, 0, Math.sign(x)] as V); this.mesh("ballWire", wire, dark, this.root);
    const [bx, bz] = toWorld(BULL.x, BULL.b); this.bull = new TransformNode("luckyBull", scene); this.bull.position.set(bx, Y + 1.28, bz); this.mesh("bull", bullMesh(), floor, this.bull);
    const add = this.unlit("luckyBeam", true); this.beams = this.swarm("beams", beamMesh(), add, S.beams.count); this.lasers = this.swarm("lasers", laserMesh(), add, S.lasers.count * 2);
    const puff = this.unlit("luckyPuff"); puff.opacityTexture = this.soft(); puff.backFaceCulling = false; puff.disableDepthWrite = true; this.fog = this.swarm("fog", cardMesh(), puff, S.fog.jets * S.fog.puffs);
    const speck = this.unlit("luckySpeck", true); speck.opacityTexture = this.soft(0.55); this.specks = this.swarm("specks", cardMesh(), speck, S.spots.count);
    const paper = this.unlit("luckyPaper"); paper.backFaceCulling = false; this.paper = this.swarm("paper", cardMesh(), paper, S.confetti.count); this.paper.mesh.isVisible = false;
    this.hoops = this.swarm("hoops", hoopMesh(TUNNEL.x[1] - TUNNEL.x[0] + 0.02, TUNNEL.top), this.unlit("luckyHoop"), TUNNEL.hoops);
    this.panels = [this.floorPanel(), this.wallPanel(), ...this.tunnelPanels()];
    const rng = mulberry32(S.crowd.seed), deck = new Map<string, number[]>(); this.looks = [...this.spots, null].map((_, i): Look => { const look = randomLook(rng, deck); return { ...look, bag: 0, cup: 0, ...(i === this.spots.length ? { headphones: 1 } : {}) }; });
    this.people = new PeopleRenderer(scene, this.looks, () => false); this.rig = new Avatar(scene, undefined, "crowd"); this.nodes = this.rig.root.getDescendants(false) as TransformNode[];
    this.lamps = [0, 1, 2, 3].flatMap((i) => { const light = scene.getLightByName(`luckyClubInteriorLight_${i}`); return light ? [{ light, power: light.intensity }] : []; });
  }
  /** Where whoever is on the bull sits. */
  saddle(): Vector3 { return Vector3.TransformCoordinates(new Vector3(0, 0.4, -0.02), this.bull.computeWorldMatrix(true)); }
  get count(): number { return this.meshes.length + this.people.drawCalls; }

  // ------------------------------------------------------------ building
  private mesh(name: string, data: MeshData, material: StandardMaterial, parent?: TransformNode): Mesh {
    const mesh = new Mesh(`lucky_${name}`, this.scene), d = new VertexData(); d.positions = data.positions; d.normals = data.normals; d.indices = data.indices; d.colors = data.colors; d.uvs = data.uvs; d.applyToMesh(mesh);
    mesh.material = material; mesh.isPickable = false; mesh.layerMask = CONFIG.render.interiorLayerMask; mesh.alwaysSelectAsActiveMesh = true; if (parent) mesh.parent = parent; this.meshes.push(mesh); return mesh;
  }
  private lit(name: string): StandardMaterial { const m = new StandardMaterial(name, this.scene); m.maxSimultaneousLights = 10; m.specularColor = new Color3(0.25, 0.25, 0.28); m.emissiveColor = new Color3(0.1, 0.07, 0.1); this.materials.push(m); return m; }
  private unlit(name: string, additive = false): StandardMaterial { const m = new StandardMaterial(name, this.scene); m.disableLighting = true; m.emissiveColor = Color3.White(); m.fogEnabled = false; if (additive) { m.alphaMode = Constants.ALPHA_ADD; m.backFaceCulling = false; m.disableDepthWrite = true; m.alpha = 0.999; } this.materials.push(m); return m; }
  private swarm(name: string, data: MeshData, material: StandardMaterial, n: number): Swarm {
    const mesh = this.mesh(name, data, material), matrices = new Float32Array(n * 16), colors = new Float32Array(n * 4).fill(1); mesh.hasVertexAlpha = name !== "hoops" && name !== "paper";
    mesh.thinInstanceSetBuffer("matrix", matrices, 16, false); mesh.thinInstanceSetBuffer("color", colors, 4, false); return { mesh, matrices, colors, n };
  }
  /** A round smudge, for fog and light. */
  private soft(core = 0): DynamicTexture { const t = new DynamicTexture("luckySoft", 128, this.scene, true), g = t.getContext() as unknown as CanvasRenderingContext2D, r = g.createRadialGradient(64, 64, 64 * core, 64, 64, 63); r.addColorStop(0, "rgba(255,255,255,1)"); r.addColorStop(0.5, "rgba(255,255,255,.45)"); r.addColorStop(1, "rgba(255,255,255,0)"); g.clearRect(0, 0, 128, 128); g.fillStyle = r; g.fillRect(0, 0, 128, 128); t.hasAlpha = true; t.update(); this.textures.push(t); return t; }
  private panel(name: string, data: MeshData, w: number, h: number, fps: number, paint: Panel["paint"]): Panel {
    const texture = new DynamicTexture(name, { width: w, height: h }, this.scene, true), material = this.unlit(name); material.diffuseTexture = texture; texture.anisotropicFilteringLevel = 8; this.textures.push(texture); const mesh = this.mesh(name, data, material); mesh.position.y = Y; return { texture, paint, every: 1 / fps, left: 0 };
  }
  private floorPanel(): Panel {
    const m = emptyMesh(), n = 48, y = -PIT.depth + 0.012, r = PIT.r - 0.02, at = (i: number): { p: V; uv: [number, number] } => { const a = (i / n) * TAU, [x, z] = toWorld(PIT.x + Math.cos(a) * r, PIT.b + Math.sin(a) * r); return { p: [x, y, z], uv: [0.5 + Math.cos(a) / 2, 0.5 + Math.sin(a) / 2] }; }, [mx, mz] = toWorld(PIT.x, PIT.b);
    m.positions.push(mx, y, mz); m.normals.push(0, 1, 0); m.uvs.push(0.5, 0.5); m.colors.push(1, 1, 1, 1); for (let i = 0; i <= n; i++) { const { p, uv } = at(i); m.positions.push(...p); m.normals.push(0, 1, 0); m.uvs.push(...uv); m.colors.push(1, 1, 1, 1); } for (let i = 1; i <= n; i++) m.indices.push(0, i, i + 1);
    const p = this.panel("luckyFloor", m, S.floor.px, S.floor.px, S.floor.fps, paintFloor); this.materials[this.materials.length - 1]!.backFaceCulling = false; return p;
  }
  private wallPanel(): Panel { const m = emptyMesh(), [x0, x1] = SCREEN.x, [y0, y1] = SCREEN.y, P = (x: number, y: number): V => { const [wx, wz] = toWorld(x, SCREEN.b); return [wx, y, wz]; }, [ax, az] = toWorld(0, 0), [bx, bz] = toWorld(0, -1); picture(m, [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], [bx - ax, 0, bz - az]); return this.panel("luckyWall", m, S.wall.size[0], S.wall.size[1], S.wall.fps, paintWall); }
  private tunnelPanels(): Panel[] {
    const m = emptyMesh(), [x0, x1] = TUNNEL.x, [b0, b1] = TUNNEL.b, n = 4, [ox, oz] = toWorld(0, 0), [rx, rz] = toWorld(1, 0), P = (x: number, b: number, y: number): V => { const [wx, wz] = toWorld(x, b); return [wx, y, wz]; }, right: V = [rx - ox, 0, rz - oz], left: V = [ox - rx, 0, oz - rz];
    for (let i = 0; i < n; i++) { const a = b0 + ((b1 - b0) * i) / n, c = b0 + ((b1 - b0) * (i + 1)) / n, u: readonly [number, number] = i % 2 ? [1, 0] : [0, 1]; picture(m, [P(x0 + 0.012, a, 0.05), P(x0 + 0.012, c, 0.05), P(x0 + 0.012, c, TUNNEL.top), P(x0 + 0.012, a, TUNNEL.top)], right, u); picture(m, [P(x1 - 0.012, a, 0.05), P(x1 - 0.012, c, 0.05), P(x1 - 0.012, c, TUNNEL.top), P(x1 - 0.012, a, TUNNEL.top)], left, u); }
    const p = this.panel("luckyTunnel", m, S.tunnel.size[0], S.tunnel.size[1], S.tunnel.fps, paintTunnel); this.materials[this.materials.length - 1]!.backFaceCulling = false; return [p];
  }

  // ------------------------------------------------------------ every frame
  private put(s: Swarm, i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, q: Quaternion, c: Hue, a: number): void { this.v.set(x, y, z); this.one.set(sx, sy, sz); Matrix.ComposeToRef(this.one, q, this.v, this.m); this.m.copyToArray(s.matrices, i * 16); s.colors.set([c[0], c[1], c[2], a], i * 4); }
  private send(s: Swarm): void { s.mesh.thinInstanceBufferUpdated("matrix"); s.mesh.thinInstanceBufferUpdated("color"); }

  update(dt: number, seconds: number, calm: boolean, rider: BullRide | null): void {
    const beat = beatsAt(seconds + this.skip), e = energyAt(beat), hit = pulse(beat, calm), [p, q] = colorsAt(beat), tint = (c: Hue, k: number): Color3 => new Color3(c[0] * k, c[1] * k, c[2] * k); this.frame++;
    this.rings.forEach(({ node, lamps }, i) => { const r = ringAt(i, S.rings.length, beat, calm); node.position.y = r.y; node.rotation.set(r.tiltX, beat * (i % 2 ? 0.02 : -0.02), r.tiltZ); lamps.emissiveColor = tint(i % 2 ? q : p, 0.72 + 0.28 * hit).scale(0.7).add(new Color3(0.3, 0.3, 0.3).scale(0.6 + 0.4 * e)); });
    this.spin += dt * S.ball.turn * (calm ? 0.4 : 1); this.ball.rotation.y = this.spin; this.ballLight.emissiveColor = new Color3(0.72 + 0.28 * p[0], 0.72 + 0.28 * p[1], 0.72 + 0.28 * p[2]);
    // Sir Loin bucks in bursts and sulks in between
    const wild = rider ? Math.min(1, 0.4 + rider.seconds / S.ride.win) : 0.25 + 0.75 * Math.max(0, Math.sin((beat * TAU) / 24)), mood = wild * (calm ? 0.3 : 1), B = S.bull; this.lean += ((rider ? -rider.lean * S.ride.tilt : 0) - this.lean) * Math.min(1, dt * 8);
    this.bull.position.y = Y + 1.28 + B.lift * mood * Math.abs(Math.sin((beat * Math.PI) / 2)); this.bull.rotation.set(B.pitch * mood * Math.sin(beat * Math.PI), YAW.front + (rider ? 0.12 : 1.8 * B.yaw) * Math.sin((beat * TAU) / 32), this.lean + B.roll * mood * Math.sin(beat * 2.1));
    this.light(beat, e, p, q, calm); this.haze(beat, p, calm); this.confetti(beat, dt, calm);
    for (const s of this.panels) if ((s.left -= dt) <= 0) { s.left = s.every; s.paint(s.texture.getContext() as unknown as CanvasRenderingContext2D, beat, calm); s.texture.update(); }
    this.lamps.forEach(({ light, power }, i) => { const c = i % 3 === 1 ? q : p; light.diffuse = new Color3(0.35 + 0.65 * c[0], 0.35 + 0.65 * c[1], 0.35 + 0.65 * c[2]); light.intensity = power * (0.55 + 0.45 * e) * (1 - S.lightSwell / 2 + S.lightSwell * hit); });
    if (this.frame % S.crowd.updateEvery === 0) this.crowd(beat, calm);
  }
  private light(beat: number, e: number, p: Hue, q: Hue, calm: boolean): void {
    const [cx, cz] = toWorld(PIT.x, PIT.b), down = new Vector3(0, -1, 0), dir = new Vector3(), Bm = S.beams;
    for (let i = 0; i < Bm.count; i++) { const a = (i / Bm.count) * TAU, b = beamAt(i, Bm.count, beat, calm), [x, z] = toWorld(PIT.x + Math.cos(a) * Bm.r, PIT.b + Math.sin(a) * Bm.r), [dx, dz] = toWorld(PIT.x + Math.cos(b.turn), PIT.b + Math.sin(b.turn)); dir.set((dx - cx) * Math.sin(b.lean), -Math.cos(b.lean), (dz - cz) * Math.sin(b.lean)); Quaternion.FromUnitVectorsToRef(down, dir, this.q); this.put(this.beams, i, x, Y + Bm.y, z, Bm.length * Bm.foot * 0.42, Bm.length, Bm.length * Bm.foot * 0.42, this.q, i % 2 ? q : p, Bm.alpha * 6 * b.level); }
    this.send(this.beams);
    const L = S.lasers; for (const [k, x] of [STAGE.x[0] + 0.9, STAGE.x[1] - 0.9].entries()) for (let j = 0; j < L.count; j++) { const l = laserAt(j, L.count, beat + k * 4, calm); Quaternion.RotationYawPitchRollToRef(YAW.front + l.side + (k ? 0.16 : -0.16), -l.lift, 0, this.q); const [wx, wz] = toWorld(x, STAGE.b[1] - 0.9); this.put(this.lasers, k * L.count + j, wx, Y + STAGE.h + 3.15, wz, L.width, L.width, L.length, this.q, k ? [0.35, 1, 0.55] : q, L.alpha * l.level); } this.send(this.lasers); this.lasers.mesh.isVisible = laserAt(0, 2, beat).level > 0.01;
    // Specks off the ball: they slide over the floor and up the walls
    const P = S.spots; for (let i = 0; i < P.count; i++) { const a = i * 2.39996 + this.spin * 1.6, up = -0.95 + 1.5 * ((i * 0.618) % 1), hx = Math.cos(a) * Math.sqrt(1 - up * up), hb = Math.sin(a) * Math.sqrt(1 - up * up), y0 = S.ball.y, tx = hx > 0 ? (19.5 - PIT.x) / hx : hx < 0 ? (0.4 - PIT.x) / hx : 99, tb = hb > 0 ? (19.5 - PIT.b) / hb : hb < 0 ? (0.4 - PIT.b) / hb : 99, ty = up < 0 ? (0.02 - y0) / up : (11.3 - y0) / up, t = Math.min(tx, tb, ty), x = PIT.x + hx * t, b = PIT.b + hb * t, y = y0 + up * t, flat = t === ty, pit = flat && up < 0 && Math.hypot(x - PIT.x, b - PIT.b) < PIT.r; const [wx, wz] = toWorld(x, b); Quaternion.RotationYawPitchRollToRef(flat ? 0 : t === tx ? YAW.right : YAW.front, flat ? Math.PI / 2 : 0, 0, this.q); this.put(this.specks, i, wx, Y + y - (pit ? PIT.depth - 0.03 : 0), wz, P.size * (0.7 + t * 0.06), P.size * (0.7 + t * 0.06), 1, this.q, i % 3 ? [1, 1, 1] : p, P.alpha * (0.45 + 0.55 * e)); } this.send(this.specks);
    const n = TUNNEL.hoops; for (let i = 0; i < n; i++) { const k = 0.25 + 0.75 * Math.max(0, Math.cos(((i / n) * 2 - beat / (calm ? 32 : 4)) * TAU)) ** 2, [x, z] = toWorld((TUNNEL.x[0] + TUNNEL.x[1]) / 2, TUNNEL.b[0] + 0.25 + (i * (TUNNEL.b[1] - TUNNEL.b[0] - 0.5)) / (n - 1)), c = i % 2 ? q : p; Quaternion.RotationYawPitchRollToRef(YAW.back, 0, 0, this.q); this.put(this.hoops, i, x, Y, z, 1, 1, 1, this.q, [0.25 * k + c[0] * k * 0.75, 0.25 * k + c[1] * k * 0.75, 0.25 * k + c[2] * k * 0.75], 1); } this.send(this.hoops);
  }
  private haze(beat: number, p: Hue, calm: boolean): void {
    const F = S.fog, full = fogAt(beat), cam = this.scene.activeCamera; this.fog.mesh.isVisible = full > 0.01; if (full <= 0.01 || !cam) return;
    const eye = cam.globalPosition; for (let j = 0; j < F.jets; j++) { const a = (j / F.jets) * TAU + 0.5, [x, z] = toWorld(PIT.x + Math.cos(a) * (PIT.rim + 0.1), PIT.b + Math.sin(a) * (PIT.rim + 0.1)); for (let i = 0; i < F.puffs; i++) { const k = (i / F.puffs + beat * (calm ? 0.05 : 0.22)) % 1, y = Y + 0.1 + F.height * k ** 0.8, w = F.size * (0.3 + 0.9 * k), sx = x + Math.sin(i * 7.1 + j) * 0.35 * k, sz = z + Math.cos(i * 5.3 + j) * 0.35 * k; Quaternion.RotationYawPitchRollToRef(Math.atan2(sx - eye.x, sz - eye.z) + Math.PI, 0, i + k, this.q); this.put(this.fog, j * F.puffs + i, sx, y, sz, w, w, 1, this.q, [0.8 + 0.2 * p[0], 0.8 + 0.2 * p[1], 0.8 + 0.2 * p[2]], F.alpha * full * (1 - k) * 1.6); } } this.send(this.fog);
  }
  /** Bits of paper let go at the drop. They flutter down for a while and are gone before the song comes round. */
  private confetti(beat: number, dt: number, calm: boolean): void {
    const F = S.confetti, { part, t } = partAt(beat); if (part === "drop" && t < 0.1 && this.fell < 0) this.fell = 0; if (this.fell < 0) return;
    this.fell += dt; const long = 12 / F.fall; if (this.fell > long) { this.fell = -1; this.paper.mesh.isVisible = false; return; } this.paper.mesh.isVisible = true;
    for (let i = 0; i < F.count; i++) { const a = i * 2.39996, r = F.spread * Math.sqrt((i + 0.5) / F.count), late = ((i * 0.618) % 1) * 3.2, s = Math.max(0, this.fell - late), low = r < PIT.r ? 0.02 - PIT.depth : 0.02, y = Math.max(low, 11 - s * F.fall * (0.8 + 0.4 * ((i * 0.317) % 1)) * 1.4), down = y <= low, w = (calm ? 0.4 : 1) * s, [x, z] = toWorld(PIT.x + Math.cos(a) * r + (down ? 0 : 0.25 * Math.sin(w * 2 + i)), PIT.b + Math.sin(a) * r + (down ? 0 : 0.25 * Math.cos(w * 1.7 + i))); if (down) Quaternion.RotationYawPitchRollToRef(i, Math.PI / 2, 0, this.q); else Quaternion.RotationYawPitchRollToRef(w * 1.3 + i, w * 2.6 + i * 2, w * 1.1, this.q); const size = s > 0 && this.fell < long - 1 ? F.size : 0.0001; this.put(this.paper, i, x, Y + y, z, size * 1.6, size, 1, this.q, PAPER[i % PAPER.length]!, 1); }
    this.send(this.paper);
  }
  /** One of the crowd a turn at a time would lag, so all are posed, but only on every other frame. */
  private crowd(beat: number, calm: boolean): void {
    const eye = this.scene.activeCamera?.globalPosition;
    [...this.spots, { x: 0, b: 0, face: 0 }].forEach((s, i) => {
      const dj = i === this.spots.length, d = dancerAt(i, beat, calm), [x, z] = dj ? toWorld(13.3, 18.42) : toWorld(PIT.x + s.x, PIT.b + s.b), y = dj ? Y + STAGE.h + 1.5 : Y - PIT.depth + d.hop, [fx, fz] = toWorld(Math.sin(s.face), Math.cos(s.face)), [ox, oz] = toWorld(0, 0), yaw = dj ? YAW.front : Math.atan2(fx - ox, fz - oz) + d.turn;
      const level = eye && Math.hypot(eye.x - x, eye.y - y, eye.z - z) < S.crowd.near ? 1 : 2, rig = this.rig, scale = 0.94 + 0.12 * ((i * 0.618) % 1), k = calm ? 0.5 : 1; rig.root.scaling.setAll(scale); rig.place(x, y, z, yaw);
      rig.apply(avatarPose({ mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0, time: beat, climbT: 0, stride: strideLen(0), scale, seed: i, emote: d.armsUp && !dj ? { kind: "cheer", elapsed: loop("cheer", beat * k * Math.PI + i * 0.4) } : { kind: "dance", elapsed: loop("dance", beat * k * Math.PI + (i % 5) * 0.14) } }));
      rig.root.computeWorldMatrix(true); for (const n of this.nodes) n.computeWorldMatrix(true); this.people.write(i, level, rig, { phone: false, umbrella: false });
    }); this.people.flush();
  }
  dispose(): void { this.people.dispose(); this.rig.dispose(); for (const m of this.meshes) m.dispose(); for (const m of this.materials) m.dispose(); for (const t of this.textures) t.dispose(); for (const r of this.rings) r.node.dispose(); this.ball.dispose(); this.bull.dispose(); this.root.dispose(); }
}
