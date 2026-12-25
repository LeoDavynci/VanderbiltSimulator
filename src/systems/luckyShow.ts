// Everything that moves in the club at the Lucky Bastard Saloon: rings, the ball in its hat, beams, lasers, fog, the lit floor, the big screen,
// the tunnel, the bull and whoever is on him. The numbers come from src/world/luckyClub/show.ts; "Reduce camera motion" slows all of it down.
import { Color3, Quaternion, Vector3, type Scene, type StandardMaterial, type TransformNode } from "@babylonjs/core";
import type { Light } from "@babylonjs/core/Lights/light";
import { BULL, PIT, SCREEN, STAGE, toWorld, TUNNEL } from "../../shared/luckyClubPlan";
import { CONFIG } from "../core/config";
import { emptyMesh, type V } from "../world/buildingGeometry";
import { YAW } from "../world/casaRosa/kit";
import { mount, rail, rideOn, verdict, type BullRide } from "../world/luckyClub/bull";
import { picture } from "../world/luckyClub/kit";
import { ballHat, ballMesh, beamMesh, bullMesh, cardMesh, hoopMesh, laserMesh, ringBody, ringLamps } from "../world/luckyClub/moving";
import { beamAt, colorsAt, dancers, energyAt, laserAt, paintFloor, paintTunnel, paintWall, pulse, ringAt, type Hue } from "../world/luckyClub/show";
import { LUCKY_LOTS } from "../world/luckyClubInterior";
import { BANJO } from "./clubMusic";
import { ClubRoom, type Dancer, type Host, type Swarm, type Venue } from "./clubRoom";

const C = CONFIG.luckyClub, S = C.show, TAU = Math.PI * 2, Y = C.elevation;
export const LUCKY_VENUE: Venue = { lots: LUCKY_LOTS, song: BANJO, middle: toWorld(PIT.x, PIT.b), build: (scene, host) => new LuckyRoom(scene, host) };
let best = 0, seed = 1; // of this visit to the game: the bull remembers

class LuckyRoom extends ClubRoom {
  private readonly rings: { node: TransformNode; lamps: StandardMaterial }[]; private readonly ball: TransformNode; private readonly ballLight: StandardMaterial; private readonly bull: TransformNode;
  private readonly beams: Swarm; private readonly lasers: Swarm; private readonly fog: Swarm; private readonly specks: Swarm; private readonly hoops: Swarm; private readonly paper: Swarm;
  private readonly spots = dancers(S.crowd.count); private spin = 0; private lean = 0; private readonly lamps: { light: Light; power: number }[];
  private readonly jets = Array.from({ length: S.fog.jets }, (_, j) => { const a = (j / S.fog.jets) * TAU + 0.5; return toWorld(PIT.x + Math.cos(a) * (PIT.rim + 0.1), PIT.b + Math.sin(a) * (PIT.rim + 0.1)); });
  riding: BullRide | null = null; private told = 0;

  constructor(scene: Scene, private readonly host: Host) {
    super(scene, "lucky");
    const [cx, cz] = toWorld(PIT.x, PIT.b), floor = this.lit("Lit"), glow = (name: string): StandardMaterial => this.unlit(name);
    this.root.position.set(cx, Y, cz); this.root.rotation.y = YAW.back;
    const dark = this.lit("Dark");
    this.rings = S.rings.map((r, i) => { const node = this.node(`Ring${i}`, this.root), lamps = glow(`Ring${i}`); this.mesh("ringBody", ringBody(r), dark, node); this.mesh("ringLamps", ringLamps(r), lamps, node); return { node, lamps }; });
    this.ball = this.node("Ball", this.root); this.ball.position.y = S.ball.y; this.ballLight = glow("Ball"); this.mesh("ball", ballMesh(), this.ballLight, this.ball); this.mesh("ballHat", ballHat(), floor, this.ball);
    const wire = emptyMesh(); for (const x of [-0.02, 0.02]) picture(wire, [[x, S.ball.y + 2, 0], [-x, S.ball.y + 2, 0], [-x, 11.2, 0], [x, 11.2, 0]], [0, 0, Math.sign(x)] as V); this.mesh("ballWire", wire, dark, this.root);
    const [bx, bz] = toWorld(BULL.x, BULL.b); this.bull = this.node("Bull"); this.bull.position.set(bx, Y + 1.28, bz); this.mesh("bull", bullMesh(), floor, this.bull);
    const add = this.unlit("Beam", true); this.beams = this.swarm("beams", beamMesh(), add, S.beams.count); this.lasers = this.swarm("lasers", laserMesh(), add, S.lasers.count * 2);
    const puff = this.unlit("Puff"); puff.opacityTexture = this.soft(); puff.backFaceCulling = false; puff.disableDepthWrite = true; this.fog = this.swarm("fog", cardMesh(), puff, S.fog.jets * S.fog.puffs);
    const speck = this.unlit("Speck", true); speck.opacityTexture = this.soft(0.55); this.specks = this.swarm("specks", cardMesh(), speck, S.spots.count);
    const paper = this.unlit("Paper"); paper.backFaceCulling = false; this.paper = this.swarm("paper", cardMesh(), paper, S.confetti.count, false); this.paper.mesh.isVisible = false;
    this.hoops = this.swarm("hoops", hoopMesh(TUNNEL.x[1] - TUNNEL.x[0] + 0.02, TUNNEL.top), this.unlit("Hoop"), TUNNEL.hoops, false);
    this.floorPanel(); this.wallPanel(); this.tunnelPanel(); this.cast(this.spots.length, S.crowd.seed); this.lamps = this.roomLamps("luckyClubInterior", [0, 1, 2, 3]);
  }
  private floorPanel(): void {
    const m = emptyMesh(), n = 48, y = -PIT.depth + 0.012, r = PIT.r - 0.02, at = (i: number): { p: V; uv: [number, number] } => { const a = (i / n) * TAU, [x, z] = toWorld(PIT.x + Math.cos(a) * r, PIT.b + Math.sin(a) * r); return { p: [x, y, z], uv: [0.5 + Math.cos(a) / 2, 0.5 + Math.sin(a) / 2] }; }, [mx, mz] = toWorld(PIT.x, PIT.b);
    m.positions.push(mx, y, mz); m.normals.push(0, 1, 0); m.uvs.push(0.5, 0.5); m.colors.push(1, 1, 1, 1); for (let i = 0; i <= n; i++) { const { p, uv } = at(i); m.positions.push(...p); m.normals.push(0, 1, 0); m.uvs.push(...uv); m.colors.push(1, 1, 1, 1); } for (let i = 1; i <= n; i++) m.indices.push(0, i, i + 1);
    this.panel("Floor", m, [S.floor.px, S.floor.px], S.floor.fps, Y, paintFloor, true);
  }
  private wallPanel(): void { const m = emptyMesh(), [x0, x1] = SCREEN.x, [y0, y1] = SCREEN.y, P = (x: number, y: number): V => { const [wx, wz] = toWorld(x, SCREEN.b); return [wx, y, wz]; }, [ax, az] = toWorld(0, 0), [bx, bz] = toWorld(0, -1); picture(m, [P(x0, y0), P(x1, y0), P(x1, y1), P(x0, y1)], [bx - ax, 0, bz - az]); this.panel("Wall", m, S.wall.size, S.wall.fps, Y, paintWall); }
  private tunnelPanel(): void {
    const m = emptyMesh(), [x0, x1] = TUNNEL.x, [b0, b1] = TUNNEL.b, n = 4, [ox, oz] = toWorld(0, 0), [rx, rz] = toWorld(1, 0), P = (x: number, b: number, y: number): V => { const [wx, wz] = toWorld(x, b); return [wx, y, wz]; }, right: V = [rx - ox, 0, rz - oz], left: V = [ox - rx, 0, oz - rz];
    for (let i = 0; i < n; i++) { const a = b0 + ((b1 - b0) * i) / n, c = b0 + ((b1 - b0) * (i + 1)) / n, u: readonly [number, number] = i % 2 ? [1, 0] : [0, 1]; picture(m, [P(x0 + 0.012, a, 0.05), P(x0 + 0.012, c, 0.05), P(x0 + 0.012, c, TUNNEL.top), P(x0 + 0.012, a, TUNNEL.top)], right, u); picture(m, [P(x1 - 0.012, a, 0.05), P(x1 - 0.012, c, 0.05), P(x1 - 0.012, c, TUNNEL.top), P(x1 - 0.012, a, TUNNEL.top)], left, u); }
    this.panel("Tunnel", m, S.tunnel.size, S.tunnel.fps, Y, paintTunnel, true);
  }

  protected step(dt: number, beat: number, calm: boolean): void {
    this.ride(dt, calm); const e = energyAt(beat), hit = pulse(beat, calm), [p, q] = colorsAt(beat), tint = (c: Hue, k: number): Color3 => new Color3(c[0] * k, c[1] * k, c[2] * k);
    this.rings.forEach(({ node, lamps }, i) => { const r = ringAt(i, S.rings.length, beat, calm); node.position.y = r.y; node.rotation.set(r.tiltX, beat * (i % 2 ? 0.02 : -0.02), r.tiltZ); lamps.emissiveColor = tint(i % 2 ? q : p, 0.72 + 0.28 * hit).scale(0.7).add(new Color3(0.3, 0.3, 0.3).scale(0.6 + 0.4 * e)); });
    this.spin += dt * S.ball.turn * (calm ? 0.4 : 1); this.ball.rotation.y = this.spin; this.ballLight.emissiveColor = new Color3(0.72 + 0.28 * p[0], 0.72 + 0.28 * p[1], 0.72 + 0.28 * p[2]);
    // Sir Loin bucks in bursts and sulks in between
    const wild = this.riding ? Math.min(1, 0.4 + this.riding.seconds / S.ride.win) : 0.25 + 0.75 * Math.max(0, Math.sin((beat * TAU) / 24)), mood = wild * (calm ? 0.3 : 1), B = S.bull; this.lean += ((this.riding ? -this.riding.lean * S.ride.tilt : 0) - this.lean) * Math.min(1, dt * 8);
    this.bull.position.y = Y + 1.28 + B.lift * mood * Math.abs(Math.sin((beat * Math.PI) / 2)); this.bull.rotation.set(B.pitch * mood * Math.sin(beat * Math.PI), YAW.front + (this.riding ? 0.12 : 1.8 * B.yaw) * Math.sin((beat * TAU) / 32), this.lean + B.roll * mood * Math.sin(beat * 2.1));
    this.light(beat, e, p, q, calm); this.puffs(this.fog, beat, p, calm, this.jets, Y + 0.1); this.paperFall(this.paper, dt, beat, calm, (x, b) => toWorld(PIT.x + x, PIT.b + b), Y + 11, (r) => Y + (r < PIT.r ? 0.02 - PIT.depth : 0.02));
    this.lamps.forEach(({ light, power }, i) => { const c = i % 3 === 1 ? q : p; light.diffuse = new Color3(0.35 + 0.65 * c[0], 0.35 + 0.65 * c[1], 0.35 + 0.65 * c[2]); light.intensity = power * (0.55 + 0.45 * e) * (1 - S.lightSwell / 2 + S.lightSwell * hit); });
    if (this.riding) { const at = Vector3.TransformCoordinates(new Vector3(0, 0.4, -0.02), this.bull.computeWorldMatrix(true)); this.host.walker.body.position.set(at.x, at.y - S.ride.seat + CONFIG.student.height / 2, at.z); } // the seat goes where he goes
  }
  private say(text: string): void { this.host.events.emit("activityPrompt", { text }); }
  /** Eight seconds on Sir Loin. Getting on and off is the seat's business (furniture.ts); staying on is this. */
  private ride(dt: number, calm: boolean): void {
    const { walker, input } = this.host; if (!walker.sitting?.ride) { if (this.riding) this.finish(this.riding.seconds); return; }
    if (!this.riding) { this.riding = mount(); seed = seed * 1.7 + 2.3; this.told = 0; }
    this.riding = rideOn(this.riding, dt, Number(input.held("KeyD")) - Number(input.held("KeyA")), seed % 6.28, calm);
    if ((this.told -= dt) <= 0) { this.told = S.ride.tellEvery; this.say(`Bail out, or balance with A and D   ${rail(this.riding.lean)}   ${this.riding.seconds.toFixed(1)} s`); }
    if (this.riding.off || this.riding.seconds >= S.ride.win) { const s = this.riding.seconds; walker.stand(); this.finish(s); }
  }
  private finish(seconds: number): void { this.riding = null; this.say(""); this.host.events.emit("toast", verdict(seconds, best)); best = Math.max(best, seconds); }
  private light(beat: number, e: number, p: Hue, q: Hue, calm: boolean): void {
    const [cx, cz] = toWorld(PIT.x, PIT.b), down = new Vector3(0, -1, 0), dir = new Vector3(), Bm = S.beams;
    for (let i = 0; i < Bm.count; i++) { const a = (i / Bm.count) * TAU, b = beamAt(i, Bm.count, beat, calm), [x, z] = toWorld(PIT.x + Math.cos(a) * Bm.r, PIT.b + Math.sin(a) * Bm.r), [dx, dz] = toWorld(PIT.x + Math.cos(b.turn), PIT.b + Math.sin(b.turn)); dir.set((dx - cx) * Math.sin(b.lean), -Math.cos(b.lean), (dz - cz) * Math.sin(b.lean)); Quaternion.FromUnitVectorsToRef(down, dir, this.q); this.put(this.beams, i, x, Y + Bm.y, z, Bm.length * Bm.foot * 0.42, Bm.length, Bm.length * Bm.foot * 0.42, this.q, i % 2 ? q : p, Bm.alpha * 6 * b.level); }
    this.send(this.beams);
    const L = S.lasers; for (const [k, x] of [STAGE.x[0] + 0.9, STAGE.x[1] - 0.9].entries()) for (let j = 0; j < L.count; j++) { const l = laserAt(j, L.count, beat + k * 4, calm); Quaternion.RotationYawPitchRollToRef(YAW.front + l.side + (k ? 0.16 : -0.16), -l.lift, 0, this.q); const [wx, wz] = toWorld(x, STAGE.b[1] - 0.9); this.put(this.lasers, k * L.count + j, wx, Y + STAGE.h + 3.15, wz, L.width, L.width, L.length, this.q, k ? [0.35, 1, 0.55] : q, L.alpha * l.level); } this.send(this.lasers); this.lasers.mesh.isVisible = laserAt(0, 2, beat).level > 0.01;
    // Specks off the ball: they slide over the floor and up the walls
    const P = S.spots; for (let i = 0; i < P.count; i++) { const a = i * 2.39996 + this.spin * 1.6, up = -0.95 + 1.5 * ((i * 0.618) % 1), hx = Math.cos(a) * Math.sqrt(1 - up * up), hb = Math.sin(a) * Math.sqrt(1 - up * up), y0 = S.ball.y, tx = hx > 0 ? (19.5 - PIT.x) / hx : hx < 0 ? (0.4 - PIT.x) / hx : 99, tb = hb > 0 ? (19.5 - PIT.b) / hb : hb < 0 ? (0.4 - PIT.b) / hb : 99, ty = up < 0 ? (0.02 - y0) / up : (11.3 - y0) / up, t = Math.min(tx, tb, ty), x = PIT.x + hx * t, b = PIT.b + hb * t, y = y0 + up * t, flat = t === ty, pit = flat && up < 0 && Math.hypot(x - PIT.x, b - PIT.b) < PIT.r; const [wx, wz] = toWorld(x, b); Quaternion.RotationYawPitchRollToRef(flat ? 0 : t === tx ? YAW.right : YAW.front, flat ? Math.PI / 2 : 0, 0, this.q); this.put(this.specks, i, wx, Y + y - (pit ? PIT.depth - 0.03 : 0), wz, P.size * (0.7 + t * 0.06), P.size * (0.7 + t * 0.06), 1, this.q, i % 3 ? [1, 1, 1] : p, P.alpha * (0.45 + 0.55 * e)); } this.send(this.specks);
    const n = TUNNEL.hoops; for (let i = 0; i < n; i++) { const k = 0.25 + 0.75 * Math.max(0, Math.cos(((i / n) * 2 - beat / (calm ? 32 : 4)) * TAU)) ** 2, [x, z] = toWorld((TUNNEL.x[0] + TUNNEL.x[1]) / 2, TUNNEL.b[0] + 0.25 + (i * (TUNNEL.b[1] - TUNNEL.b[0] - 0.5)) / (n - 1)), c = i % 2 ? q : p; Quaternion.RotationYawPitchRollToRef(YAW.back, 0, 0, this.q); this.put(this.hoops, i, x, Y, z, 1, 1, 1, this.q, [0.25 * k + c[0] * k * 0.75, 0.25 * k + c[1] * k * 0.75, 0.25 * k + c[2] * k * 0.75], 1); } this.send(this.hoops);
  }
  protected crowd(): readonly Dancer[] {
    const [ox, oz] = toWorld(0, 0), [dx, dz] = toWorld(13.3, 18.42); return [...this.spots.map((s): Dancer => { const [x, z] = toWorld(PIT.x + s.x, PIT.b + s.b), [fx, fz] = toWorld(Math.sin(s.face), Math.cos(s.face)); return { x, y: Y - PIT.depth, z, yaw: Math.atan2(fx - ox, fz - oz) }; }), { x: dx, y: Y + STAGE.h + 1.5, z: dz, yaw: YAW.front, dj: true }];
  }
  override dispose(): void { if (this.riding) this.say(""); super.dispose(); }
}
