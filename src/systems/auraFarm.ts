import { Vector3, type UniversalCamera } from "@babylonjs/core";
import { isTabAudioActive, watchTabAudio } from "../core/audioFocus";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { mixLevel } from "../core/mixer";
import { ease } from "../player/cameraRig";
import type { Walker } from "../player/walker";
import type { SkyDome } from "../world/skyDome";
import { auraHour, heldDistance, mix, moonHeight, moonRadius, moonRise, pullDistance, smooth } from "./auraFarmMath";
import type { TimeOfDay } from "./timeOfDay";

const K = CONFIG.auraFarm, DEG = Math.PI / 180;
const turn = (from: number, to: number): number => Math.atan2(Math.sin(to - from), Math.cos(to - from));

/** bearing: from the player to where the camera starts, the moon opposite. framed: the distance it settles at there. room: what is open where it is now.
 * before, eye and aim: the player's view as the pose began, the last two from the chest. sweep: how far round the camera swings from it. */
interface Shot { bearing: number; held: number; framed: number; room: number; moonEl: number; from: number; before: Walker["view"]; eye: Vector3; aim: Vector3; sweep: number }

/** The show around our own aura farm emote: the camera pulls back and orbits with the mouse, the sky runs into night, a huge moon rises behind and the music plays. */
export class AuraFarm implements System {
  private readonly sound = Object.assign(new Audio("/assets/audio/aura.ogg"), { preload: "none", loop: true, volume: 0 }); // fetched the first time it plays
  private shot: Shot | null = null;
  private t = 0;
  private camK = 0; // 0 the player's own camera, 1 ours
  private skyK = 0; // how much of the shown sky is ours; falls once the pose ends
  private dt = 0;
  private hour = 0; // the last hour shown while posing, to ease back from
  private level = 0; // music, 0..1
  private on = false;
  private paused = false;
  private focused = isTabAudioActive();
  private readonly at = new Vector3(); // where the player was last frame
  private readonly moon = new Vector3();
  private readonly unwatch: () => void;

  constructor(events: EventBus, private volume: number, private readonly walker: Walker, private readonly time: TimeOfDay, private readonly dome: SkyDome) {
    events.on("settingsChanged", (s) => { this.volume = s.volume * mixLevel(s.mix, "crowd"); });
    events.on("pauseChanged", ({ paused }) => { this.paused = paused; if (paused) this.sound.pause(); });
    events.on("screenChanged", ({ screen }) => { if (screen !== "none") this.stop(); });
    this.unwatch = watchTabAudio((on) => { this.focused = on; if (!on) this.sound.pause(); });
  }

  update(dt: number): void {
    const w = this.walker, p = w.body.position, on = w.emoteKind === "aura";
    if (Vector3.Distance(p, this.at) > K.jumpM) this.camK = 0; // set down somewhere else: nothing to swing back from
    this.at.copyFrom(p);
    this.dt = dt;
    if (on && !this.on) { this.t = 0; this.shot = this.frame(); this.sound.currentTime = 0; }
    if (!on && this.on) this.handBack();
    this.on = on;
    const s = this.shot;
    if (!s) return;
    if (on) this.t += dt;
    this.camK = w.reduceMotion ? +on : Math.min(1, Math.max(0, this.camK + (on ? dt / K.swingSec : -dt / K.backSec)));
    this.skyK = on ? 1 : Math.max(0, this.skyK - dt / K.sky.backSec);
    w.shot = this.camK > 0 ? (camera) => this.place(camera, s) : null;
    this.showSky(on, s);
    this.play(on && this.t >= K.music.at, dt);
    if (!on && this.camK === 0 && this.skyK === 0 && this.level === 0) this.shot = null;
  }

  dispose(): void { this.stop(); this.unwatch(); }

  /** Everything back at once, for a menu, which may freeze the game. */
  private stop(): void {
    if (!this.shot) return;
    if (this.walker.emoteKind === "aura") this.walker.stopEmote();
    if (this.on) this.handBack();
    this.shot = this.walker.shot = null;
    this.camK = this.skyK = this.level = 0;
    this.on = false;
    this.time.skyOverride = null;
    this.dome.setBigMoon(this.moon, 1, 0);
    this.sound.pause();
  }

  private chest(): Vector3 {
    const p = this.walker.body.position;
    return new Vector3(p.x, p.y - CONFIG.student.height / 2 + K.chestM, p.z);
  }

  /** From the chest to the camera when it stands `held` meters off, a little over the ground so it looks up. */
  private back(bearing: number, held: number): Vector3 {
    return new Vector3(Math.sin(bearing) * held, K.camUp - K.chestM, Math.cos(bearing) * held);
  }

  /** The view goes on from where the mouse left it, at the player's own zoom. In first person the eyes look where they did before. */
  private handBack(): void {
    const w = this.walker, before = this.shot?.before;
    if (!before) return;
    w.view = w.inFirstPerson ? before : { ...w.view, zoom: before.zoom };
    if (w.inFirstPerson) this.camK = 0;
  }

  /** Meters the camera can stand from the chest that way. */
  private room(chest: Vector3, dir: Vector3, max: number): number {
    return Math.max(K.gapM, this.walker.openDistance(chest, dir, max + K.gapM) - K.gapM);
  }

  /** Looks the player in the face, whichever way they stand, or past their shoulder when a wall is in the way. Hands the mouse the new view. */
  private frame(): Shot {
    const w = this.walker, chest = this.chest(), front = w.facing, camera = w.camera;
    let bearing = front, room = 0;
    for (let i = 0; i < K.bearings && room < K.frontM; i++) { // 0, then a step to each side, two steps...
      const b = front + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 2 * Math.PI / K.bearings, clear = this.room(chest, this.back(b, K.holdM).normalize(), K.holdM);
      if (clear > room) { bearing = b; room = clear; }
    }
    const skyline = (w.indoors ? 0 : K.skylineDeg.find((deg) => {
      const up = Math.sin(deg * DEG), flat = Math.cos(deg * DEG);
      return w.openDistance(chest, new Vector3(-Math.sin(bearing) * flat, up, -Math.cos(bearing) * flat), K.skylineM, K.treeSideM) >= K.skylineM;
    }) ?? 45) * DEG;
    const held = heldDistance(skyline), framed = Math.min(held, room), before = w.view, eye = camera.position.subtract(chest);
    w.view = { yaw: bearing + Math.PI, pitch: -Math.asin(this.back(bearing, held).normalize().y), zoom: 1 };
    return { bearing, held, framed, room, moonEl: moonHeight(framed, skyline), from: this.time.skyHour, before,
      eye, aim: eye.add(camera.getForwardRay(1).direction.scale(eye.length())), sweep: turn(Math.atan2(eye.x, eye.z), bearing) };
  }

  /** Swings from the player's own view to the front of them, then goes round the chest with the mouse, never through a wall. */
  private place(camera: UniversalCamera, s: Shot): void {
    const w = this.walker, chest = this.chest(), k = smooth(this.camK), v = w.view, bearing = v.yaw + Math.PI;
    const d = pullDistance(w.reduceMotion ? Infinity : this.t, s.held) * v.zoom, pitch = Math.min(v.pitch, Math.asin(Math.min(1, (K.chestM - K.lowM) / d)));
    if (this.on) w.view = { yaw: v.yaw, pitch }; // or the mouse would have to come back the extra way first
    const own = this.on ? s.eye : camera.position.subtract(chest), ownDist = own.length();
    const ownAim = this.on ? s.aim : own.add(camera.getForwardRay(1).direction.scale(ownDist));
    const yaw = bearing - (this.on ? s.sweep : turn(Math.atan2(own.x, own.z), bearing)) * (1 - k);
    const tip = mix(Math.asin(own.y / Math.max(ownDist, 0.01)), -pitch, k);
    const dir = new Vector3(Math.sin(yaw) * Math.cos(tip), Math.sin(tip), Math.cos(yaw) * Math.cos(tip));
    const open = this.room(chest, dir, K.holdM * CONFIG.camera.zoom.max);
    s.room = open < s.room ? open : ease(s.room, open, CONFIG.camera.rig.wallOutRate, this.dt);
    camera.position.copyFrom(chest.add(dir.scale(Math.min(s.room, mix(ownDist, d, k)))));
    camera.upVector.set(0, 1, 0);
    camera.setTarget(chest.add(Vector3.Lerp(ownAim, new Vector3(0, Math.max(0, d - K.closeM) * K.tiltUp, 0), k)));
    camera.fov = mix(camera.fov, w.spyFov(K.fovDeg * DEG), k);
  }

  private showSky(on: boolean, s: Shot): void {
    if (this.walker.indoors || this.skyK === 0) { this.time.skyOverride = null; this.dome.setBigMoon(this.moon, 1, 0); return; }
    if (on) this.hour = auraHour(this.t, s.from);
    this.time.skyOverride = mix(this.time.hour, this.hour, smooth(this.skyK));
    const radius = moonRadius(s.framed), el = mix(-radius, s.moonEl, moonRise(this.t, s.from));
    this.moon.set(-Math.sin(s.bearing) * Math.cos(el), Math.sin(el), -Math.cos(s.bearing) * Math.cos(el));
    this.dome.setBigMoon(this.moon, radius, smooth(this.skyK));
  }

  private play(on: boolean, dt: number): void {
    const M = K.music, a = this.sound;
    this.level = Math.min(1, Math.max(0, this.level + (on ? dt / M.inSec : -dt / M.outSec)));
    a.volume = Math.min(1, this.level * this.volume * M.gain);
    if (this.level === 0) { if (!a.paused) a.pause(); return; }
    if (a.paused && !this.paused && this.focused) void a.play().catch(() => {}); // a refused or missing sound just stays quiet
  }
}
