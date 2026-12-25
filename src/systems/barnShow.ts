// Everything that moves in the barn at Jason Aldean's: Tractula, the tractor on eight legs whose feet are the lamps; the field that grows out of the
// floor; the corn; walls of lit bales; the lid of the silo; and whoever is on the grain chute. The numbers come from src/world/barnClub/show.ts.
import { Color3, Matrix, Quaternion, Vector3, type Scene, type StandardMaterial, type TransformNode } from "@babylonjs/core";
import type { Light } from "@babylonjs/core/Lights/light";
import { BALE, BALES, BARN, BEAST, CORN, FLOOR, SILO, STAGE, toWorld, WIDTH } from "../../shared/barnClubPlan";
import { CONFIG } from "../core/config";
import { emptyMesh, type V } from "../world/buildingGeometry";
import { YAW } from "../world/casaRosa/kit";
import { chuteAt } from "../world/barnClubInterior";
import { baleMesh, cornMesh, domeMesh, footMesh, pipeLamps, pipeMesh, tractorMesh, windmillMesh } from "../world/barnClub/moving";
import { baleAt, beastAt, domeAt, farmColors, farmhands, legAt, paintField, paintGauge, RUST, STRAW, swayAt } from "../world/barnClub/show";
import { picture, pick, range } from "../world/luckyClub/kit";
import { beamMesh, cardMesh } from "../world/luckyClub/moving";
import { energyAt, pulse, type Hue } from "../world/luckyClub/show";
import { DIESEL } from "./clubMusic";
import { ClubRoom, type Dancer, type Host, type Swarm, type Venue } from "./clubRoom";

const C = CONFIG.barnClub, B = C.show, L = CONFIG.luckyClub.show, TAU = Math.PI * 2, Y = C.elevation, LEGS = 8, FRONT = YAW.front + Math.PI;
export const BARN_VENUE: Venue = { lots: [BARN], song: DIESEL, middle: toWorld(BEAST.x, BEAST.b), build: (scene, host) => new BarnRoom(scene, host) };

class BarnRoom extends ClubRoom {
  private readonly body: TransformNode; private readonly glow: StandardMaterial; private readonly lids: TransformNode[]; private readonly lamps: { light: Light; power: number }[];
  private readonly pipes: Swarm; private readonly pipeLights: Swarm; private readonly feet: Swarm; private readonly beams: Swarm; private readonly straw: Swarm; private readonly bales: Swarm; private readonly stalks: Swarm; private readonly ears: Swarm; private readonly fog: Swarm; private readonly paper: Swarm;
  private readonly mills: TransformNode[]; private turned = 0;
  private readonly corn: { x: number; b: number; yaw: number; tall: number }[] = []; private readonly spots = farmhands(B.crowd.count, [(FLOOR.x[1] - FLOOR.x[0]) / 2, (FLOOR.b[1] - FLOOR.b[0]) / 2]);
  private readonly jets = range(B.fogJets).map((j) => toWorld(j % 2 ? FLOOR.x[1] + 0.3 : FLOOR.x[0] - 0.3, FLOOR.b[0] + 1.2 + Math.floor(j / 2) * 3.7)); private sliding = -1;

  constructor(scene: Scene, private readonly host: Host) {
    super(scene, "barn"); const lit = this.lit("Lit"), [bx, bz] = toWorld(BEAST.x, BEAST.b), { body, lamps } = tractorMesh(); lit.emissiveColor = new Color3(0.13, 0.1, 0.07);
    this.root.position.set(bx, Y, bz); this.body = this.node("Body", this.root); this.body.scaling.setAll(B.beast.scale); this.glow = this.unlit("Glow"); this.mesh("tractor", body, lit, this.body); this.mesh("tractorLamps", lamps, this.glow, this.body);
    this.pipes = this.swarm("pipes", pipeMesh(), lit, LEGS * 2 + 2, false); this.pipeLights = this.swarm("pipeLamps", pipeLamps(), this.unlit("Pipe"), LEGS * 2, false); this.feet = this.swarm("feet", footMesh(), lit, LEGS * 2, false);
    this.beams = this.swarm("beams", beamMesh(), this.unlit("Beam", true), LEGS + 2);
    const b = baleMesh(), n = BALES.length * BALE.cols * BALE.rows; this.straw = this.swarm("bales", b.straw, lit, n, false); this.bales = this.swarm("baleLamps", b.lamp, this.unlit("Bale"), n, false);
    const c = cornMesh(), half = CORN.path / 2; for (let x = CORN.x[0] + 0.25; x < CORN.x[1] - 0.1; x += B.corn.gap) for (let q = CORN.b[0] + 0.3; q < CORN.b[1] - 0.1; q += B.corn.gap) { const k = this.corn.length + B.corn.seed, px = x + (pick(k) - 0.5) * 0.24, pb = q + (pick(k + 500) - 0.5) * 0.24; if (Math.abs(px - 8.05) < half + 0.3 || Math.hypot(px - 11.6, pb - 9.1) < 0.75) continue; this.corn.push({ x: px, b: pb, yaw: pick(k + 90) * TAU, tall: 0.92 + 0.36 * pick(k + 41) }); }
    this.stalks = this.swarm("corn", c.stalk, lit, this.corn.length, false); this.ears = this.swarm("ears", c.ears, this.unlit("Ear"), this.corn.length, false);
    const puff = this.unlit("Puff"); puff.opacityTexture = this.soft(); puff.backFaceCulling = false; puff.disableDepthWrite = true; this.fog = this.swarm("fog", cardMesh(), puff, B.fogJets * L.fog.puffs); const paper = this.unlit("Paper"); paper.backFaceCulling = false; this.paper = this.swarm("paper", cardMesh(), paper, L.confetti.count, false); this.paper.mesh.isVisible = false;
    const [sx, sz] = toWorld(SILO.x, SILO.b); this.lids = ([-1, 1] as const).map((h) => { const hinge = this.node(`Lid${h}`); hinge.position.set(sx, Y + STAGE.h + SILO.h, sz); hinge.rotation.y = FRONT; const lid = this.node(`LidHalf${h}`, hinge); lid.position.x = h * SILO.r; const m = this.mesh(`lid${h}`, domeMesh(h), lit, lid); m.position.x = -h * SILO.r; return lid; });
    const mill = windmillMesh(); this.mills = ([[0.62, 25.2, 7.9, YAW.right], [WIDTH - 0.62, 31.6, 8.3, YAW.left]] as const).map(([x, q, y, face], i) => { const [mx, mz] = toWorld(x, q), stand = this.node(`Mill${i}`); stand.position.set(mx, Y + y, mz); stand.rotation.y = face + Math.PI; const n = this.node(`MillWheel${i}`, stand); this.mesh(`mill${i}`, mill.wheel, lit, n); this.mesh(`millLamps${i}`, mill.lamps, this.glow, n); return n; });
    this.fieldPanel(); this.gaugePanel(); this.setBales(); this.cast(this.spots.length, B.crowd.seed); this.lamps = this.roomLamps("barnClubInterior", [0, 1, 2, 3]);
  }
  private at(x: number, b: number, y: number): V { const [wx, wz] = toWorld(x, b); return [wx, y, wz]; }
  private fieldPanel(): void { const m = emptyMesh(), [x0, x1] = FLOOR.x, [b0, b1] = FLOOR.b, y = 0.022; picture(m, [this.at(x0, b0, y), this.at(x1, b0, y), this.at(x1, b1, y), this.at(x0, b1, y)], [0, 1, 0]); this.panel("Field", m, B.floor.size, B.floor.fps, Y, paintField, true); }
  /** The screen wraps the foot of the silo. */
  private gaugePanel(): void { const m = emptyMesh(), n = 36, r = SILO.r + 0.07, [y0, y1] = [STAGE.h + 0.2, STAGE.h + 1.15], P = (a: number, y: number): V => this.at(SILO.x + Math.sin(a) * r, SILO.b - Math.cos(a) * r, y), o = toWorld(0, 0); for (let i = 0; i < n; i++) { const a = -2 + (4 * i) / n, c = -2 + (4 * (i + 1)) / n, k = (a + c) / 2, t = toWorld(Math.sin(k), -Math.cos(k)); picture(m, [P(a, y0), P(c, y0), P(c, y1), P(a, y1)], [t[0] - o[0], 0, t[1] - o[1]], [i / n, (i + 1) / n]); } this.panel("Gauge", m, B.gauge.size, B.gauge.fps, Y, paintGauge, true); }
  private eachBale(run: (i: number, wall: number, c: number, r: number, x: number, b: number, y: number) => void): void { let i = 0; BALES.forEach((w, k) => { for (let r = 0; r < BALE.rows; r++) for (let c = 0; c < BALE.cols; c++) run(i++, k, c, r, w.x + (c - (BALE.cols - 1) / 2) * BALE.w, w.b, STAGE.h + r * BALE.h); }); }
  private setBales(): void { Quaternion.RotationYawPitchRollToRef(FRONT, 0, 0, this.q); this.eachBale((i, _w, _c, _r, x, b, y) => { const [wx, wz] = toWorld(x, b), k = 0.88 + 0.24 * pick(i); this.put(this.straw, i, wx, Y + y, wz, 1, 1, 1, this.q, [k, k, k]); }); this.send(this.straw); }

  protected step(dt: number, beat: number, calm: boolean): void {
    const e = energyAt(beat), hit = pulse(beat, calm), [p, q] = farmColors(beat), pose = beastAt(beat, calm); this.slide(dt);
    this.body.position.y = pose.y; this.body.rotation.set(pose.pitch, FRONT + pose.turn, pose.roll); this.glow.emissiveColor = new Color3(0.45 + 0.55 * p[0], 0.45 + 0.55 * p[1], 0.45 + 0.55 * p[2]);
    this.legs(beat, e, p, q, calm, this.body.computeWorldMatrix(true));
    Quaternion.RotationYawPitchRollToRef(FRONT, 0, 0, this.q); this.eachBale((i, w, c, r, x, b, y) => { const s = baleAt(w, c, r, BALE.rows, beat, calm), [wx, wz] = toWorld(x, b), t = s.warm > 0.75 ? RUST : i % 2 ? p : q, k = 0.12 + 0.88 * s.level; this.put(this.bales, i, wx, Y + y, wz, 1, 1, 1, this.q, [t[0] * k, t[1] * k, t[2] * k]); }); this.send(this.bales);
    if (this.frame % 2 === 0) { this.corn.forEach((s, i) => { const [x, z] = toWorld(s.x, s.b), a = swayAt(s.x, s.b, beat, calm), k = 0.3 + 0.7 * (0.5 + 0.5 * Math.sin((beat * TAU) / (calm ? 32 : 8) - (s.x + s.b) * 0.55)), t = i % 3 ? STRAW : p; Quaternion.RotationYawPitchRollToRef(s.yaw, a, a * 0.6, this.q); this.put(this.stalks, i, x, Y, z, s.tall, s.tall, s.tall, this.q, [1, 1, 1]); this.put(this.ears, i, x, Y, z, s.tall, s.tall, s.tall, this.q, [t[0] * k, t[1] * k, t[2] * k]); }); this.send(this.stalks); this.send(this.ears); }
    this.turned += dt * (calm ? 0.15 : 0.35 + 1.1 * e); this.mills.forEach((m, i) => { m.rotation.z = (i ? -1 : 1) * this.turned; });
    const open = domeAt(beat) * 1.15; this.lids.forEach((lid, i) => { lid.rotation.z = (i ? -1 : 1) * open; });
    this.puffs(this.fog, beat, STRAW, calm, this.jets, Y + 0.05); this.paperFall(this.paper, dt, beat, calm, (x, b) => toWorld(BEAST.x + x * 0.85, BEAST.b + b), Y + 11, () => Y + 0.04);
    this.lamps.forEach(({ light, power }, i) => { const c = i === 1 || i === 2 ? q : p; light.diffuse = new Color3(0.4 + 0.6 * c[0], 0.4 + 0.6 * c[1], 0.4 + 0.6 * c[2]); light.intensity = power * (0.55 + 0.45 * e) * (1 - L.lightSwell / 2 + L.lightSwell * hit); });
  }
  /** Two lengths of pipe a leg, a joint at the knee and a lamp at the foot that looks straight down, more or less. */
  private legs(beat: number, e: number, p: Hue, q: Hue, calm: boolean, world: Matrix): void {
    const ahead = new Vector3(0, 0, 1), down = new Vector3(0, -1, 0), dir = new Vector3(), Bm = B.beams, point = (v: readonly [number, number, number]): Vector3 => Vector3.TransformCoordinates(new Vector3(...v), world), aim = (from: Vector3, to: Vector3): number => { to.subtractToRef(from, dir); const l = dir.length(); dir.scaleInPlace(1 / l); Quaternion.FromUnitVectorsToRef(ahead, dir, this.q); return l; };
    for (let i = 0; i < LEGS; i++) {
      const leg = legAt(i, beat, calm), hip = point(leg.hip), knee = point(leg.knee), foot = point(leg.foot), t = i % 2 ? q : p, k = 0.35 + 0.65 * e;
      for (const [j, [a, c]] of ([[hip, knee], [knee, foot]] as const).entries()) { const l = aim(a, c), w = j ? 0.8 : 1; this.put(this.pipes, i * 2 + j, a.x, a.y, a.z, w, w, l, this.q, [1, 1, 1]); this.put(this.pipeLights, i * 2 + j, a.x, a.y, a.z, w, w, l, this.q, [t[0] * k, t[1] * k, t[2] * k]); }
      this.q.set(0, 0, 0, 1); this.put(this.feet, i * 2, knee.x, knee.y, knee.z, 0.8, 0.8, 0.8, this.q, [1, 1, 1]); this.put(this.feet, i * 2 + 1, foot.x, foot.y, foot.z, 1, 1, 1, this.q, [1, 1, 1]);
      dir.set(Math.sin(beat * 0.2 * (calm ? 0.3 : 1) + i) * 0.22, -1, Math.cos(beat * 0.17 * (calm ? 0.3 : 1) + i * 1.3) * 0.22).normalize(); Quaternion.FromUnitVectorsToRef(down, dir, this.q); const w = Bm.length * Bm.foot; this.put(this.beams, i, foot.x, foot.y - 0.25, foot.z, w, Bm.length, w, this.q, t, Bm.alpha * (0.35 + 0.65 * e));
    }
    // Two chains to the ridge, and the headlights
    for (const s of [-1, 1]) { const a = point([0, 0.95, s * 0.8]), top = new Vector3(a.x, Y + 15, a.z), l = aim(a, top); this.put(this.pipes, LEGS * 2 + (s + 1) / 2, a.x, a.y, a.z, 0.3, 0.3, l, this.q, [0.5, 0.5, 0.5]); const h = point([s * 0.27, 0.72, 1.86]), far = point([s * 0.5, -1.0 - 0.3 * Math.sin(beat / 6), 5]); far.subtractToRef(h, dir); dir.normalize(); Quaternion.FromUnitVectorsToRef(down, dir, this.q); this.put(this.beams, LEGS + (s + 1) / 2, h.x, h.y, h.z, 1.9, 11, 1.9, this.q, STRAW, 0.3 * (0.4 + 0.6 * e)); }
    this.send(this.pipes); this.send(this.pipeLights); this.send(this.feet); this.send(this.beams);
  }
  /** Down the grain chute and into the corn. Sitting down at the top is the seat's business (furniture.ts). */
  private slide(dt: number): void {
    const { walker, events } = this.host; if (!walker.sitting?.ride) { this.sliding = -1; return; } if (this.sliding < 0) this.sliding = 0;
    this.sliding = Math.min(1, this.sliding + Math.min(dt, 0.1) / B.chute.seconds); const t = this.sliding * this.sliding * (1.6 - 0.6 * this.sliding), at = chuteAt(t), [x, z] = toWorld(at.x, at.b);
    if (this.sliding < 1) { walker.body.position.set(x, Y + at.y - B.chute.lie + 0.12 + CONFIG.student.height / 2, z); return; }
    walker.stand(); walker.placeAt(x, Y + 0.45, z, FRONT); this.sliding = -1; events.emit("toast", { title: "Delivered", body: "One player, slightly corn fed. Do not eat your way out." });
  }
  protected crowd(): readonly Dancer[] { const [ox, oz] = toWorld(0, 0), [dx, dz] = toWorld(SILO.x, SILO.b - 0.35); return [...this.spots.map((s): Dancer => { const [x, z] = toWorld(BEAST.x + s.x, (FLOOR.b[0] + FLOOR.b[1]) / 2 + s.b), [fx, fz] = toWorld(Math.sin(s.face), Math.cos(s.face)); return { x, y: Y + 0.02, z, yaw: Math.atan2(fx - ox, fz - oz) }; }), { x: dx, y: Y + STAGE.h + SILO.deck, z: dz, yaw: FRONT, dj: true }]; }
}
