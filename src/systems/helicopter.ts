import { stripCorrection } from "../../shared/broadway/playArea";
import { isTabAudioActive, watchTabAudio } from "../core/audioFocus";
import { mixLevel } from "../core/mixer";
import { type Scene, TransformNode, Vector3 } from "@babylonjs/core";
import { vertexColorMaterial } from "../player/avatar";
import { recenterYaw } from "../player/cameraRig";
import { buildHeliMeshes, HELI_ROTOR_AT, HELI_TAIL_AT, type HeliPaint } from "../world/heliMesh";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import type { HeliPad } from "../props/heliPad";
import type { Walker } from "../player/walker";
import { type DroneState, stepDrone } from "./drone";
import { board, HELI_COUNT, HELI_RESPAWN_SEC, HELI_RIDERS, leave, myRole, nearHeli, padHeli, respawn, type HeliPose, type HeliState } from "../net/heli";
import { bodyVelocity, heliTilt, liftShare, spool } from "../vehicles/heliFlight";
import type { Net } from "./net";

const H = CONFIG.helicopter, F = H.flight, C = CONFIG.camera, DEG = Math.PI / 180;
const SH = CONFIG.student.height;
const PAD_R = H.padR; // meters from the pad where the deck counts as the ground

/** The helicopter model (src/world/heliMesh.ts), nose toward +z about one unit long, scaled up. */
function build(scene: Scene, paint: HeliPaint, i: number): { root: TransformNode; rotor: TransformNode; tail: TransformNode } {
  const root = new TransformNode("playerHeli", scene), shell = new TransformNode("heliShell", scene); // the shell is lifted so the skids rest on the floor
  shell.parent = root; shell.position.y = H.skidLift;
  const m = buildHeliMeshes(scene, vertexColorMaterial(scene, "playerHeli"), paint, "playerHeli" + i);
  const rotor = new TransformNode("heliRotor", scene), tail = new TransformNode("heliTail", scene);
  rotor.parent = tail.parent = shell;
  rotor.position.set(...HELI_ROTOR_AT); tail.position.set(...HELI_TAIL_AT);
  m.body.parent = shell; m.rotor.parent = rotor; m.tail.parent = tail;
  root.scaling.setAll(H.scale);
  return { root, rotor, tail };
}

/** Where it is drawn: root position (the skids' level) and facing. */
interface Drawn { x: number; y: number; z: number; yaw: number }

/** One helicopter on its rooftop pad. */
interface Unit {
  i: number;
  pad: HeliPad;
  mesh: ReturnType<typeof build>;
  model: HeliState;
  drawn: Drawn;
  vel: { x: number; y: number; z: number }; // smoothed, for the tilt and for a rider who jumps
  acc: { x: number; z: number }; // smoothed
  yawRate: number; // smoothed, rad/s
  tilt: { pitch: number; bank: number };
  rotor: number; // rotor speed 0..1
  spin: number; // rotor angle
  wreck: { vx: number; vy: number; vz: number; rest: boolean } | null;
  wreckSec: number;
  leaving: boolean; // got out, waiting for the relay to agree
}

// Three helicopters on rooftop pads (CONFIG.helicopter.pads: Zeppos tower, VA Medical Center, Medical Center North), shared by the room:
// the first to press E beside one flies it, up to three more climb in while it sits on the ground. The mouse turns it with the camera
// locked behind the tail; W and S fly forward and back, A and D sideways, Space up, C down, Shift fast. Riders look around freely. The body pitches and banks with how it moves (src/vehicles/heliFlight.ts). The rotor
// spins up before it lifts and winds down to a stop once it touches down. E on the ground climbs out; E in the air jumps out in the zip
// pose. When the pilot leaves, the first rider takes the controls; when the last one jumps out in the air it crashes and is back on its
// pad after a minute. The relay decides who is aboard (src/net/heli.ts); offline, and for helicopters an older relay does not know, the
// same rules run here.
// shortcut: no collision with buildings or trees, same as the drone, add it when flying into walls matters.
export class Helicopter implements System {
  private units: (Unit | null)[] = Array.from({ length: HELI_COUNT }, () => null);
  private cur: Unit | null = null; // the one we are aboard
  private role: "none" | "pilot" | "rider" = "none";
  private state: DroneState = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  private heading = 0;
  private camYaw = 0;
  private camPitch = -15 * DEG;
  private mouseIdle = 0;
  private prompted = "";
  private sound = Object.assign(new Audio("/assets/audio/sfx/helicopter.mp3"), { preload: "none" }); // fetched when first heard, not on the loading screen
  private volume: number;
  private paused = false;
  private indoors = false;
  private focused = isTabAudioActive();
  private readonly unwatch: () => void;
  private net: Net | null = null;

  constructor(private scene: Scene, private events: EventBus, private input: Input, private walker: Walker, private heightAt: (x: number, z: number) => number, volume: number) {
    this.volume = volume;
    this.sound.loop = true;
    events.on("settingsChanged", (s) => { this.volume = s.volume * mixLevel(s.mix, "helicopters"); this.syncSound(); });
    events.on("pauseChanged", ({ paused }) => { this.paused = paused; this.syncSound(); });
    events.on("indoorsChanged", ({ indoors }) => { this.indoors = indoors; this.syncSound(); });
    this.unwatch = watchTabAudio((on) => { this.focused = on; this.syncSound(); });
  }

  private syncSound(): void {
    const active = this.role !== "none" && !this.paused && this.focused && !this.indoors;
    this.sound.volume = active ? Math.min(1, this.volume * H.soundGain * (0.25 + 0.75 * (this.cur?.rotor ?? 1))) : 0;
    if (active) { if (this.sound.paused) void this.sound.play().catch(() => { /* needs a gesture, E is one */ }); }
    else if (!this.sound.paused) this.sound.pause();
  }

  /** Join the room's helicopters: the relay's word on who is aboard replaces the local rules. */
  attach(net: Net): void {
    this.net = net;
    this.walker.hooks = (o, look, reach) => this.hook(o, look, reach);
    net.onHeli = (h, state, take) => { const u = this.units[h]; if (u) this.apply(u, state, take); };
  }

  /** Called once pad i's building footprint is known. */
  setPad(i: number, pad: HeliPad): void {
    if (i >= HELI_COUNT || this.units[i]) return;
    const paint = H.pads[i]?.paint ?? H.paint;
    const u: Unit = { i, pad, mesh: build(this.scene, paint, i), model: padHeli(), drawn: { x: pad.x, y: pad.y, z: pad.z, yaw: pad.yaw }, vel: { x: 0, y: 0, z: 0 }, acc: { x: 0, z: 0 },
      yawRate: 0, tilt: { pitch: 0, bank: 0 }, rotor: 0, spin: 0, wreck: null, wreckSec: 0, leaving: false };
    this.units[i] = u;
    this.apply(u, this.net?.sharesHeli(i) ? this.net.helis[i]! : u.model, 0);
  }

  private get me(): number { return this.net?.id || 1; } // offline we are the only one, id 1
  private shared(u: Unit): boolean { return !!this.net?.sharesHeli(u.i); }

  private padPose(u: Unit): HeliPose { const p = u.pad; return { x: p.x, y: p.y, z: p.z, yaw: p.yaw, vx: 0, vy: 0, vz: 0 }; }
  private restPose(u: Unit): HeliPose { return u.model.at ?? this.padPose(u); }

  private ground(u: Unit, x: number, z: number): number {
    const p = u.pad;
    return Math.hypot(x - p.x, z - p.z) < PAD_R ? Math.max(p.y, this.heightAt(x, z)) : this.heightAt(x, z); // the deck holds it up near the building
  }

  /** A new word on who is aboard helicopter u and what it is doing. */
  private apply(u: Unit, state: HeliState, take: number): void {
    const prev = u.model, mine = this.cur === u, was = mine ? this.role : "none";
    u.model = state;
    const { role, leaving } = myRole(state, this.me, u.leaving);
    u.leaving = leaving;
    if (state.phase === "wreck" && prev.phase !== "wreck") {
      const p = state.at ?? this.padPose(u);
      u.drawn = { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
      u.wreck = { vx: p.vx, vy: p.vy, vz: p.vz, rest: false };
      u.wreckSec = 0;
      this.events.emit("toast", { title: "Helicopter down", body: `It will be back on the roof in ${HELI_RESPAWN_SEC} seconds.` });
    } else if (state.phase !== "wreck") u.wreck = null;
    if (role !== "none") this.cur = u;
    if (role === "pilot" && was !== "pilot") {
      const from = take === this.me ? state.at ?? { ...u.drawn, vx: u.vel.x, vy: u.vel.y, vz: u.vel.z } : this.restPose(u); // a handoff carries on from the pose it had
      this.startPilot(from, was === "none");
    } else if (role === "rider" && was !== "rider") this.startRider(u);
    else if (role === "none" && was !== "none") this.release(u);
    if (mine || role !== "none") {
      this.role = role;
      if (role === "none") this.cur = null;
      this.syncSound();
    }
    if (role === "none" && state.phase !== "flying") this.parkAt(u, state.phase === "wreck" ? u.drawn : this.restPose(u));
  }

  private parkAt(u: Unit, p: { x: number; y: number; z: number; yaw: number }): void {
    u.drawn = { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
    u.vel = { x: 0, y: 0, z: 0 };
    u.acc = { x: 0, z: 0 };
  }

  private takeCockpit(yaw: number): void {
    this.camYaw = yaw;
    this.camPitch = -15 * DEG;
    this.mouseIdle = 0;
    this.walker.resetChaseView();
    this.walker.enabled = false;
    this.walker.hideAvatar(); // everyone aboard is inside; placeCamera brings the avatar back once they step out
    this.events.emit("modeChanged", { mode: "drone" });
  }

  private startPilot(from: HeliPose, fresh: boolean): void {
    this.heading = from.yaw;
    this.state = { x: from.x, y: from.y, z: from.z, vx: from.vx, vy: from.vy, vz: from.vz };
    if (fresh) this.takeCockpit(from.yaw);
  }

  private startRider(u: Unit): void { this.takeCockpit(u.drawn.yaw); }

  /** We are no longer aboard (the relay says so, or the room went away): back on our feet beside it if we were still in. */
  private release(u: Unit): void {
    if (!this.walker.enabled) this.stepOut(u);
  }

  /** On our feet out the right side of wherever it is now. In the air we jump with its speed. */
  private stepOut(u: Unit): boolean {
    const d = u.drawn, grounded = this.groundedAt(u, d);
    const side = grounded ? H.exitSide : H.jumpOut, x = d.x + Math.cos(d.yaw) * side, z = d.z - Math.sin(d.yaw) * side;
    this.sound.pause();
    this.walker.heliYaw = null;
    this.walker.enabled = true;
    this.walker.placeAt(x, grounded ? Math.max(d.y, this.heightAt(x, z)) : d.y, z, d.yaw); // its own level: a deck holds us even past the pad circle
    if (!grounded) this.walker.leap(u.vel.x, u.vel.y, u.vel.z);
    this.events.emit("modeChanged", { mode: "student" });
    return grounded;
  }

  /** The cabin of a helicopter someone else is flying, for webs: where a ray along `look` from `o` first meets one within `reach`. */
  hook(o: Vector3, look: Vector3, reach: number): { t: number; pt: Vector3; track: () => { x: number; y: number; z: number } | null } | null {
    let best: { t: number; pt: Vector3; track: () => { x: number; y: number; z: number } | null } | null = null;
    for (const u of this.units) {
      const c = u && this.hookPoint(u);
      if (!u || !c) continue;
      const oc = c.subtract(o), tca = Vector3.Dot(oc, look), d2 = oc.lengthSquared() - tca * tca, R = 0.45 * H.scale; // a generous ball round the cabin: it is a moving target
      if (tca < 0 || d2 > R * R) continue;
      const t = Math.max(0, tca - Math.sqrt(R * R - d2));
      if (t <= reach && (!best || t < best.t)) best = { t, pt: c, track: () => this.hookPoint(u) };
    }
    return best;
  }

  /** The cabin, while someone else is flying it: a web can hold on to it. Null when it is parked, ours, or crashed. */
  private hookPoint(u: Unit): Vector3 | null {
    if (this.cur === u || u.model.phase !== "flying") return null;
    const d = u.drawn;
    return new Vector3(d.x, d.y + H.skidLift * H.scale, d.z);
  }

  /** Admin: land the nearest parked helicopter at (x, z). False when none is free. Online it uses the relay's own rules: climb in, then out again there. */
  bring(x: number, z: number, yaw: number): boolean {
    const far = (u: Unit): number => Math.hypot(u.drawn.x - x, u.drawn.z - z);
    const u = this.units.reduce<Unit | null>((best, n) => (n && n.model.phase === "parked" && (!best || far(n) < far(best)) ? n : best), null);
    if (!u || this.role !== "none") return false;
    const at: HeliPose = { x, y: this.heightAt(x, z), z, yaw, vx: 0, vy: 0, vz: 0 };
    if (!this.shared(u)) { this.apply(u, { ...padHeli(), at }, 0); return true; }
    u.leaving = true; // so the moment we are its pilot does not put us in the seat
    this.net!.heliBoard(u.i);
    this.net!.heliLeave(u.i, true, at);
    return true;
  }

  /** Whether this player is flying one, riding in one, or neither. For the key hints. */
  get seat(): "none" | "pilot" | "rider" { return this.role; }

  private canBoard(): boolean {
    const w = this.walker;
    return w.enabled && !w.indoors && !w.squirrel && !w.flying && !w.motion.riding && !w.seated;
  }

  private groundedAt(u: Unit, p: { x: number; y: number; z: number }): boolean { return p.y - this.ground(u, p.x, p.z) < 0.5; }

  /** The helicopter E would board now, with what it says. */
  private offer(): { text: string; u: Unit | null } {
    if (this.cur && this.role !== "none") return { text: this.groundedAt(this.cur, this.cur.drawn) ? "Climb out" : "Jump out", u: this.cur };
    if (!this.canBoard()) return { text: "", u: null };
    const b = this.walker.body.position;
    for (const u of this.units) {
      if (!u) continue;
      const m = u.model, p = m.phase === "parked" ? this.restPose(u) : u.drawn;
      if (m.phase === "wreck" || !nearHeli(b.x, b.z, p, H.boardRange) || Math.abs(this.walker.pose.y - p.y) > 4) continue;
      if (m.phase === "parked") return { text: "Fly helicopter", u };
      if (m.riders.length < HELI_RIDERS && this.groundedAt(u, u.drawn)) return { text: `Ride with ${this.net?.nameOf(m.pilot) ?? "pilot"}`, u };
    }
    return { text: "", u: null };
  }

  private requestBoard(u: Unit): void {
    if (this.shared(u)) { this.net!.heliBoard(u.i); return; }
    const next = board(u.model, this.me);
    if (next) this.apply(u, next, 0);
  }

  /** Get out, and tell the others. */
  private getOut(u: Unit): void {
    const d = u.drawn, pilot = this.role === "pilot";
    const at: HeliPose = { x: d.x, y: d.y, z: d.z, yaw: d.yaw, vx: u.vel.x, vy: u.vel.y, vz: u.vel.z };
    const grounded = this.stepOut(u);
    this.role = "none";
    this.cur = null;
    if (this.shared(u)) { u.leaving = true; this.net!.heliLeave(u.i, grounded, pilot ? at : null); return; }
    const r = leave(u.model, this.me, grounded, pilot ? at : null);
    this.apply(u, r.state, r.takeover);
  }

  update(dt: number): void {
    const o = this.walker.sitting || (this.walker.onFootOnly && this.role === "none") ? { text: "", u: null } : this.offer(), aboard = this.role !== "none";
    if (o.text !== this.prompted) { this.prompted = o.text; this.events.emit(aboard ? "aboardTip" : "ridePrompt", { text: o.text }); if (aboard) this.events.emit("ridePrompt", { text: "" }); else this.events.emit("aboardTip", { text: "" }); } // boarding offers sit mid screen, the way out is a corner tip
    if (o.text && o.u && this.input.pressed("KeyE")) { if (this.role === "none") this.requestBoard(o.u); else this.getOut(o.u); }
    if (this.role !== "none") this.look(dt);
    for (const u of this.units) if (u) this.step(u, dt);
    if (this.role !== "none") this.syncSound();
  }

  private step(u: Unit, dt: number): void {
    const m = u.model;
    if (!this.shared(u) && m.phase === "wreck" && (u.wreckSec += dt) >= HELI_RESPAWN_SEC) this.apply(u, respawn(m), 0); // offline, the relay is us
    const before = { ...u.drawn };
    const mine = this.cur === u;
    if (mine && this.role === "pilot") this.fly(u, dt);
    else if (m.phase === "flying") this.followPilot(u);
    else if (m.phase === "wreck") this.crash(u, dt);
    else this.parkAt(u, this.restPose(u));
    if (mine) this.aboard(u, dt);
    this.motion(u, before, dt);
    const d = u.drawn, grounded = this.groundedAt(u, d);
    const climbing = mine && this.role === "pilot" && this.input.held("Space");
    u.rotor = spool(u.rotor, m.phase === "flying" && (!grounded || climbing), dt); // winds down once it sits on the ground, even with people aboard
    u.spin += H.rotorSpin * u.rotor * dt;
    const r = u.mesh;
    r.root.position.set(d.x, d.y, d.z);
    r.root.rotation.set(u.tilt.pitch, d.yaw, u.wreck?.rest ? 0.45 : -u.tilt.bank); // bank positive is right side down, which is negative roll
    r.rotor.rotation.y = u.spin; r.tail.rotation.x = u.spin * 1.6;
  }

  /** Smoothed velocity, acceleration and turn rate from how the drawn helicopter moved, and the tilt they give. Same for every helicopter, so everyone sees the lean. */
  private motion(u: Unit, before: Drawn, dt: number): void {
    if (dt <= 0) return;
    const d = u.drawn, k = 1 - Math.exp(-dt / F.velTau);
    const vx = (d.x - before.x) / dt, vy = (d.y - before.y) / dt, vz = (d.z - before.z) / dt;
    if (Math.hypot(vx, vz) > H.maxSpeed * H.boost * 3) { u.vel = { x: 0, y: 0, z: 0 }; u.acc = { x: 0, z: 0 }; return; } // a jump (respawn, handoff), not flight
    const ax = (vx - u.vel.x) / dt, az = (vz - u.vel.z) / dt;
    u.acc = { x: u.acc.x + (ax - u.acc.x) * k, z: u.acc.z + (az - u.acc.z) * k };
    u.vel = { x: u.vel.x + (vx - u.vel.x) * k, y: u.vel.y + (vy - u.vel.y) * k, z: u.vel.z + (vz - u.vel.z) * k };
    const turned = Math.atan2(Math.sin(d.yaw - before.yaw), Math.cos(d.yaw - before.yaw)) / dt;
    u.yawRate += (turned - u.yawRate) * k;
    const grounded = this.groundedAt(u, d) || u.model.phase !== "flying";
    const want = grounded ? { pitch: 0, bank: 0 } : heliTilt(bodyVelocity(u.vel.x, u.vel.z, d.yaw), bodyVelocity(u.acc.x, u.acc.z, d.yaw), u.yawRate, H.maxSpeed, H.accel);
    const e = 1 - Math.exp(-F.tiltEase * dt);
    u.tilt = { pitch: u.tilt.pitch + (want.pitch - u.tilt.pitch) * e, bank: u.tilt.bank + (want.bank - u.tilt.bank) * e };
  }

  /** A crashed helicopter drops and lies where it lands. */
  private crash(u: Unit, dt: number): void {
    const w = u.wreck;
    if (!w || w.rest) return;
    const d = u.drawn;
    w.vy -= 25 * dt;
    d.x += w.vx * dt; d.y += w.vy * dt; d.z += w.vz * dt;
    const g = this.ground(u, d.x, d.z);
    if (d.y <= g) { d.y = g; w.rest = true; w.vx = w.vy = w.vz = 0; }
  }

  /** Riders, and everyone else watching, draw it where the pilot is. */
  private followPilot(u: Unit): void {
    const p = this.net?.poseOf(u.model.pilot);
    if (p) u.drawn = { x: p.x, y: p.y, z: p.z, yaw: p.yaw };
  }

  /** The mouse while aboard. A pilot steers with it and the camera stays behind the tail; a rider looks around freely, the view easing back behind the nose once the mouse rests while moving. */
  private look(dt: number): void {
    const { dx, dy } = this.input.look(), S = this.walker.sensitivityScale;
    this.mouseIdle = dx || dy ? 0 : this.mouseIdle + dt;
    this.camPitch = Math.min(Math.max(this.camPitch - dy * C.sensitivity * S, C.pitchMinDeg * DEG), C.pitchMaxDeg * DEG);
    if (this.role === "pilot") { this.heading += dx * C.sensitivity * S; this.camYaw = this.heading; return; }
    this.camYaw += dx * C.sensitivity * S;
    const u = this.cur;
    if (u) this.camYaw = recenterYaw(this.camYaw, u.drawn.yaw, Math.hypot(u.vel.x, u.vel.z), this.mouseIdle, dt);
  }

  private fly(u: Unit, dt: number): void {
    const held = (c: string) => (this.input.held(c) ? 1 : 0);
    const grounded = this.groundedAt(u, this.state), lift = liftShare(u.rotor), free = grounded ? lift : 1; // a resting helicopter waits for its rotor
    const up = held("Space") - held("KeyC");
    const keys = { forward: (held("KeyW") - held("KeyS") * F.backShare) * free, strafe: (held("KeyD") - held("KeyA")) * free, up: up > 0 ? up * lift : up, boost: this.input.held("ShiftLeft") };
    const s = this.state = stepDrone(this.state, this.heading, keys, dt, this.ground(u, this.state.x, this.state.z), this.state, H);
    const limit = stripCorrection(s.x, s.z);
    if (limit) [s.x, s.z] = limit;
    u.drawn = { x: s.x, y: s.y, z: s.z, yaw: this.heading };
  }

  /** Whoever is aboard: the body rides along (chunks stream, the others see us at the helicopter) and the camera chases it. */
  private aboard(u: Unit, dt: number): void {
    const d = u.drawn;
    this.walker.heliYaw = d.yaw;
    this.walker.body.position.set(d.x, d.y + SH / 2, d.z); // feet at the skids, so the others read the same height
    const cp = Math.cos(this.camPitch), look = new Vector3(Math.sin(this.camYaw) * cp, Math.sin(this.camPitch), Math.cos(this.camYaw) * cp);
    const cam = this.walker.camera, at = new Vector3(d.x, d.y, d.z);
    cam.position.copyFrom(at.subtract(look.scale(H.chaseDistance * this.walker.chaseView(d.x, d.y, d.z, dt))));
    cam.position.y = Math.max(cam.position.y, this.heightAt(cam.position.x, cam.position.z) + 0.5);
    cam.setTarget(at.add(new Vector3(0, 0.2 * H.scale, 0))); // look at the cabin, not the skids
  }

  dispose(): void {
    this.unwatch();
    this.sound.pause();
  }
}
