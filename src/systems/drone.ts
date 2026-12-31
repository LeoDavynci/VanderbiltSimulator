import { stripCorrection } from "../../shared/broadway/playArea";
import { Scene, TransformNode, Vector3 } from "@babylonjs/core";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import type { NetDrone } from "../net/protocol";
import { approach, moveDir } from "../player/math";
import type { Walker } from "../player/walker";
import { DroneHud, droneReadout } from "../ui/droneHud";
import { assembleDrone, buildDroneSources, type DroneSources } from "../world/droneMesh";
import { DroneGear, buildDroneGear, type DroneGearSources } from "../player/droneGear";
import { landState, launchState, liftP, throwArm, throwFlight, throwPhase, zoomK } from "./transitionPlan";
import { pilotGaze } from "./remoteDroneMath";

const D = CONFIG.drone;
const X = CONFIG.transition;
const T = X.droneThrow;
const C = CONFIG.camera;
const DEG = Math.PI / 180;


export interface DroneState { x: number; y: number; z: number; vx: number; vy: number; vz: number }
export interface DroneKeys { forward: number; strafe: number; up: number; boost: boolean }
/** The flight numbers stepDrone reads; the helicopter passes its own. */
export interface FlightSpec { maxSpeed: number; boost: number; verticalSpeed: number; accel: number; range: number; minAltitude: number; maxAltitude: number }

/** One physics step. Speeds ease toward the input, altitude is kept in [ground + min, ground + max], position within `range` of the anchor. Pure. */
export function stepDrone(s: DroneState, yaw: number, k: DroneKeys, dt: number, ground: number, anchor: { x: number; z: number }, spec: FlightSpec = D): DroneState {
  const top = spec.maxSpeed * (k.boost ? spec.boost : 1);
  const dir = moveDir(yaw, k.forward, k.strafe);
  const a = spec.accel * dt;
  const vx = approach(s.vx, dir.x * top, a), vz = approach(s.vz, dir.z * top, a);
  const vy = approach(s.vy, k.up * spec.verticalSpeed, a);
  let x = s.x + vx * dt, z = s.z + vz * dt;
  const dx = x - anchor.x, dz = z - anchor.z, r = Math.hypot(dx, dz);
  if (r > spec.range) { x = anchor.x + (dx / r) * spec.range; z = anchor.z + (dz / r) * spec.range; }
  const y = Math.min(Math.max(s.y + vy * dt, ground + spec.minAltitude), ground + spec.maxAltitude);
  return { x, y, z, vx, vy, vz };
}

/** Pure: how hard the drone leans, each -1..1. forward is +1 flying where the nose points, right is +1 flying to its right, so diagonals lean on both axes. */
export function droneLean(vx: number, vz: number, yaw: number): { forward: number; right: number } {
  const f = vx * Math.sin(yaw) + vz * Math.cos(yaw), r = vx * Math.cos(yaw) - vz * Math.sin(yaw);
  const k = (v: number) => Math.min(1, Math.max(-1, v / D.maxSpeed));
  return { forward: k(f), right: k(r) };
}

// The drone mode: a drone is set down just ahead of the player, spins its props up and lifts off, and then the camera goes to it. WASD move, Space up, C down,
// Shift boost, mouse looks, the camera chases from behind. Landing is the same backwards: the camera returns to the player and the drone sets down and goes.
// ModeSwitch (the hotbar and P) starts and stops it; Esc lands it too (Menus asks ModeSwitch).
// shortcut: no collision with buildings or trees, add capsule vs bounding volumes (PRD drone section) when it matters.
type Phase = "off" | "launch" | "fly" | "land";
export class Drone implements System {
  /** True while the player is flying it (the camera is on the drone). For the key hints. */
  get active(): boolean { return this.phase === "fly"; }
  /** True while it lifts off or sets down beside the player, camera still on the player. */
  get busy(): boolean { return this.phase === "launch" || this.phase === "land"; }
  /** Where it rests on the ground during a launch or landing, for the dust. Null otherwise. */
  get rest(): { x: number; y: number; z: number } | null { return this.busy ? this.restAt : null; }
  private phase: Phase = "off";
  private phaseT = 0;
  private restAt = { x: 0, y: 0, z: 0 };
  private propSpeed = 0; // share of the full spin
  /** Where the drone is while it flies, for the other players in the room. */
  get netState(): NetDrone | null { return this.mesh ? { x: this.state.x, y: this.state.y, z: this.state.z, yaw: this.yaw } : null; }
  private mesh: TransformNode | null = null; // root: position and yaw
  private tilt: TransformNode | null = null; // lean about the body center
  private props: TransformNode[] = [];
  private src: DroneSources | null = null;
  private gearSrc: DroneGearSources | null = null;
  private gear: DroneGear | null = null; // the goggles and radio the pilot wears, from the throw until the drone is put away
  private handAt = new Vector3(); // where the drone sits in the hand, until it is thrown
  private lean = { pitch: 0, roll: 0 };
  private state: DroneState = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
  private yaw = 0;
  private flightSec = 0;
  private lostSec = 0; // seconds spent at the range limit
  private hud: DroneHud | null = null;
  private pitch = -25 * DEG; // look down a little so the campus is in view

  constructor(private scene: Scene, private events: EventBus, private input: Input, private walker: Walker, private heightAt: (x: number, z: number) => number) {
  }

  update(dt: number): void {
    if (this.phase === "launch") return this.updateLaunch(dt);
    if (this.phase === "land") return this.updateLand(dt);
    const m = this.mesh;
    if (!m || this.phase !== "fly") return;
    const { dx, dy } = this.input.look();
    this.yaw += dx * C.sensitivity * this.walker.sensitivityScale;
    this.pitch = Math.min(Math.max(this.pitch - dy * C.sensitivity * this.walker.sensitivityScale, C.pitchMinDeg * DEG), C.pitchMaxDeg * DEG);
    const held = (c: string) => (this.input.held(c) ? 1 : 0);
    const keys = { forward: held("KeyW") - held("KeyS"), strafe: held("KeyD") - held("KeyA"), up: held("Space") - held("KeyC"), boost: this.input.held("ShiftLeft") };
    const p = this.walker.body.position;
    const act = this.walker.droneAct;
    if (act) { act.at = { x: this.state.x, z: this.state.z }; act.gaze = pilotGaze({ x: p.x, y: p.y, z: p.z }, { x: this.state.x, y: this.state.y, z: this.state.z, yaw: this.yaw }); }
    const s = this.state = stepDrone(this.state, this.yaw, keys, dt, this.heightAt(this.state.x, this.state.z), p);
    const limit = stripCorrection(s.x, s.z);
    if (limit) [s.x, s.z] = limit;
    m.position.set(s.x, s.y, s.z);
    this.flightSec += dt;
    const dist = Math.hypot(s.x - p.x, s.z - p.z);
    this.lostSec = dist >= D.range - 0.5 ? this.lostSec + dt : 0; // pinned at the range limit: signal gone
    this.hud?.update(droneReadout(s, s.y - this.heightAt(s.x, s.z), dist, this.flightSec), dt, this.lostSec > 0);
    m.rotation.y = this.yaw;
    this.animate(dt, s);
    const cp = Math.cos(this.pitch);
    const look = new Vector3(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp);
    const cam = this.walker.camera; // the walker's own camera, so the post-processing pipeline (exposure, tone map, bloom) keeps applying and the view is not darker
    cam.position.copyFrom(m.position.subtract(look.scale(C.distance.drone * this.walker.chaseView(m.position.x, m.position.y, m.position.z, dt))));
    cam.position.y = Math.max(cam.position.y, this.heightAt(cam.position.x, cam.position.z) + 0.5); // never under the ground
    cam.setTarget(m.position);
    if (this.lostSec >= D.lostSec) this.land(); // connection lost: the view returns to the player (and the hotbar notices)
  }

  /** Fly the drone from the hotbar: it lifts off beside the player first. False when it is already out. */
  start(): boolean { if (this.phase !== "off") return false; this.launch(); return true; }

  /** Put the camera back on the player. A drone still lifting off is put away; one already setting down carries on. */
  stop(): void {
    if (this.phase === "fly") this.land();
    else if (this.phase === "launch") this.clear();
  }

  private launch(): void {
    const p = this.walker.pose, x = p.x + Math.sin(p.yaw) * X.launchAhead, z = p.z + Math.cos(p.yaw) * X.launchAhead; // on the ground just ahead, clear of the legs
    this.restAt = { x, y: p.y, z };
    this.yaw = p.yaw;
    this.lean = { pitch: 0, roll: 0 };
    this.mesh = this.build();
    this.mesh.position.set(x, p.y, z);
    this.mesh.rotation.y = this.yaw;
    this.mesh.setEnabled(false); // it is in the player's pocket
    this.gearSrc ??= buildDroneGear(this.scene);
    this.gear = new DroneGear(this.gearSrc, this.walker.avatarView);
    this.gear.setVisible(false);
    this.walker.droneAct = { throwP: 0, pilot: false, at: { x, z }, gaze: 0 };
    this.phase = "launch";
    this.phaseT = 0;
    this.propSpeed = 0;
  }

  /** The player takes the drone out of a pocket and throws it: it grows as it flies and lands ahead, the props spin up and it lifts off, then the camera flies in to it. */
  private updateLaunch(dt: number): void {
    const m = this.mesh, act = this.walker.droneAct;
    if (!m || !this.tilt) { this.phase = "off"; return; }
    this.phaseT += dt;
    const p = Math.min(1, this.phaseT / X.droneLaunchSec), ph = throwPhase(p), S = D.scale;
    if (act) { act.throwP = p < T.throwEnd ? throwArm(p) : null; act.pilot = p >= T.throwEnd; }
    if (p >= T.gogglesAt) this.gear?.setVisible(true);
    const ground = new Vector3(this.restAt.x, this.restAt.y, this.restAt.z);
    this.tilt.rotation.set(0, 0, 0);
    if (ph === "pocket") m.setEnabled(false);
    else if (ph === "hand") {
      m.setEnabled(true);
      this.handAt.copyFrom(this.walker.avatarView.handPos(1) ?? ground.add(new Vector3(0, 1, 0)));
      m.position.copyFrom(this.handAt);
      m.scaling.setAll(S * T.startScale);
      this.propSpeed = 0;
    } else if (ph === "air") {
      m.setEnabled(true);
      const f = throwFlight((p - T.release) / (T.landAt - T.release));
      m.position.copyFrom(Vector3.Lerp(this.handAt, ground, f.along)).addInPlace(new Vector3(0, f.loft, 0));
      m.scaling.setAll(S * f.scale);
      this.tilt.rotation.x = f.tumble;
      this.propSpeed = 0;
    } else {
      m.setEnabled(true);
      m.scaling.setAll(S);
      const s = launchState(liftP(p));
      m.position.set(ground.x, ground.y + s.height, ground.z);
      this.propSpeed = s.spin;
    }
    this.spinProps(dt);
    if (ph === "zoom") this.zoomCamera(m.position, zoomK(p), dt);
    if (p < 1) return;
    const lifted = launchState(1);
    this.state = { x: this.restAt.x, y: Math.max(this.restAt.y + lifted.height, this.heightAt(this.restAt.x, this.restAt.z) + D.minAltitude), z: this.restAt.z, vx: 0, vy: 0, vz: 0 };
    this.phase = "fly";
    this.flightSec = 0;
    this.lostSec = 0;
    this.propSpeed = 1;
    (this.hud ??= new DroneHud()).show(true);
    this.walker.resetChaseView();
    this.walker.enabled = false;
    if (act) { act.throwP = null; act.pilot = true; }
    this.events.emit("modeChanged", { mode: "drone" });
  }

  /** The camera flies from where it is on the player to the chase view behind the drone, with a short push in of the field of view on the way. */
  private zoomCamera(at: Vector3, k: number, dt: number): void {
    void dt;
    const cam = this.walker.camera, from = cam.position.clone(), aim = from.add(cam.getForwardRay(1).direction.scale(10));
    const cp = Math.cos(this.pitch), look = new Vector3(Math.sin(this.yaw) * cp, Math.sin(this.pitch), Math.cos(this.yaw) * cp);
    const goal = at.subtract(look.scale(C.distance.drone));
    goal.y = Math.max(goal.y, this.heightAt(goal.x, goal.z) + 0.5);
    cam.position.copyFrom(Vector3.Lerp(from, goal, k));
    // In first person the body is hidden: show it once the camera has pulled out of the head.
    if (Vector3.Distance(cam.position, from) > CONFIG.student.radius + 0.3) this.walker.avatarView.setVisible(true);
    cam.setTarget(Vector3.Lerp(aim, at, k));
    cam.fov *= 1 - T.zoomFov * Math.sin(Math.PI * k); // the walker sets the field of view afresh every frame, so this does not pile up
  }

  /** The camera returns to the player now, and the drone comes down beside them, props slowing, and goes. */
  private land(): void {
    if (this.phase !== "fly" || !this.mesh || !this.tilt) return;
    const p = this.walker.pose, x = p.x + Math.sin(p.yaw) * X.launchAhead, z = p.z + Math.cos(p.yaw) * X.launchAhead;
    this.restAt = { x, y: p.y, z };
    this.tilt.rotation.set(0, 0, 0);
    this.mesh.rotation.y = p.yaw;
    this.phase = "land";
    this.phaseT = 0;
    this.hud?.show(false);
    this.gear?.setVisible(false);
    this.walker.droneAct = null;
    this.walker.enabled = true;
    this.events.emit("modeChanged", { mode: "student" });
  }

  private updateLand(dt: number): void {
    const m = this.mesh;
    if (!m) { this.phase = "off"; return; }
    this.phaseT += dt;
    const p = Math.min(1, this.phaseT / X.droneLandSec), s = landState(p);
    m.position.set(this.restAt.x, this.restAt.y + s.height, this.restAt.z);
    this.propSpeed = s.spin;
    this.spinProps(dt);
    if (p >= 1) this.clear();
  }

  private clear(): void {
    this.gear?.dispose();
    this.gear = null;
    this.walker.droneAct = null;
    this.mesh?.dispose();
    this.mesh = this.tilt = null;
    this.props = [];
    this.phase = "off";
    this.propSpeed = 0;
  }

  private spinProps(dt: number): void {
    this.props.forEach((p, i) => { p.rotation.y += (i % 2 ? -1 : 1) * D.propSpin * this.propSpeed * dt; });
  }

  /** Lean toward the direction of travel (diagonals included) and spin the props. */
  private animate(dt: number, s: DroneState): void {
    const t = this.tilt;
    if (!t) return;
    const l = droneLean(s.vx, s.vz, this.yaw), max = D.tiltDeg * DEG, k = 1 - Math.exp(-D.tiltEase * dt);
    this.lean.pitch += (l.forward * max - this.lean.pitch) * k; // nose down when flying forward
    this.lean.roll += (l.right * max - this.lean.roll) * k; // bank toward the side it flies to
    t.rotation.x = this.lean.pitch;
    t.rotation.z = -this.lean.roll;
    this.spinProps(dt);
  }

  /** The drone's meshes, built on the first launch and instanced for each flight after. */
  private build(): TransformNode {
    this.src ??= buildDroneSources(this.scene);
    const rig = assembleDrone(this.scene, this.src);
    this.tilt = rig.tilt;
    this.props = rig.props;
    return rig.root;
  }
}
