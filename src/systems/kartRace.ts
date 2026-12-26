import { Color3, Mesh, MeshBuilder, StandardMaterial, type Scene } from "@babylonjs/core";
import { K1_GRID_SLOTS, K1_HALL, K1_LAPS, K1_LOBBY, k1At, k1Grid, k1Local, k1Project, k1World } from "../../shared/k1Track";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import type { Input } from "../core/input";
import { blueFlag, formatLap, gapSec, lapStep, liveOrder, raceDist, startTrack, type LapTrack } from "../modes/kartRules";
import { KART_LIGHTS, KART_TOP_SIZE, type KartMode, type KartRacer, type KartState } from "../net/kart";
import { KartSession } from "../net/kartSession";
import { addTime, type RaceTime } from "../net/race";
import { Barks, type Head } from "../npc/barks";
import { Avatar } from "../player/avatar";
import { avatarPose, smoothYaw, strideLen } from "../player/avatarAnim";
import { faceVariety, randomLook } from "../player/character";
import { mulberry32 } from "../props/ambientMath";
import type { Walker } from "../player/walker";
import { KartHud, modeName, paintBoard, paintRecords, type KartRow, type KartTone, type KartView } from "../ui/kartHud";
import { K1_LAMPS, K1_PIT_BAYS } from "../world/k1Layout";
import { buildKart, type KartRig } from "../world/kartMesh";
import type { Net } from "./net";

const K = CONFIG.kartRace, DEG = Math.PI / 180;
const ALONE = 1; // our id in a session of our own

export interface KartHost {
  inside: () => boolean; // in the K1 hall
  playing: () => boolean; // not back at the title
}
export type KartNet = Pick<Net, "online" | "id" | "name" | "playerOf" | "sendKart" | "onKart" | "onKartTop">;

interface Drive {
  track: LapTrack;
  lapAt: number; // ms, when this lap began
  hold: number; // seconds a marshal still holds us
  coast: number | null; // seconds left rolling after the race is over for us
}
interface Where { x: number; z: number; speed: number }

const racingPhase = (p: KartState["phase"]): boolean => p === "grid" || p === "lights" || p === "race";

/** Go-kart races, while we are in the hall: checking in, driving our kart through a race, and the screen that goes with it. The race itself is
 * run by the relay, or by a session of our own when we are alone. */
export class KartRace implements System {
  readonly runWhenPaused = true; // the race goes on behind the menu
  private hud: KartHud | null = null;
  private lamps: Mesh[] = [];
  private lampMats: StandardMaterial[] = [];
  private parked: KartRig[] = []; // the karts nobody is racing, in the pit
  private inHall = false;
  private relay: boolean | null = null; // which session we follow, null before the first look
  private relayState: KartState | null = null;
  private top: readonly RaceTime[] = []; // the fastest laps of all time, as last heard
  private localTop: RaceTime[] = []; // offline session bests, saved on every completed lap
  private personalBest: number | null = null; // our fastest lap known so far, across races
  private seenRaceBest: number | null = null; // our best lap already celebrated in the current race
  private local: KartSession | null = null;
  private localState: KartState | null = null;
  private seenState: KartState | null = null;
  private stateAt = 0;
  private lightsAt = 0;
  private raceAt = 0;
  private drive: Drive | null = null;
  private gone = false; // out of this race: no getting back in
  private paid = false; // Commodore Cash for finishing this race
  private dist = new Map<number, number>();
  private where = new Map<number, Where>(); // where each kart is drawn, hall-local
  private order: KartRacer[] = [];
  private others: Array<{ x: number; z: number; yaw: number; speed: number }> = [];
  private prompt = "";
  private hostAvatar: Avatar | null = null;
  private hostBarks: Barks | null = null;
  private hostPos = { x: 0, z: 0 };
  private hostYaw = -Math.PI / 2;
  private hostTime = 0;
  private hostWave = 0;
  private hostCool = 0;
  private hostLine = 0;
  private readonly off: () => void;

  constructor(private readonly scene: Scene, private readonly events: EventBus, private readonly input: Input,
    private readonly walker: Walker, private readonly net: KartNet, private readonly host: KartHost) {
    net.onKart = (state) => { this.relayState = state; };
    net.onKartTop = (board, record) => {
      this.top = board;
      if (this.personalBest === null && !record) {
        const mine = board.find((e) => e.name === net.name);
        if (mine) this.personalBest = mine.sec;
      }
      if (record && host.inside()) {
        const best = board[0]!;
        if (best.name === net.name && (this.personalBest === null || best.sec < this.personalBest)) this.personalBest = best.sec;
        events.emit("toast", { title: "Fastest lap of all time", body: `${best.name}: ${formatLap(best.sec)}` });
        this.hud?.celebrate("NEW ALL-TIME RECORD!", `${best.name}: ${formatLap(best.sec)}`, "record", walker.reduceMotion);
      }
    };
    walker.kartOthers = () => this.others;
    this.off = events.on("indoorsChanged", () => { if (!host.inside()) this.exit(); });
  }

  /** The race as we know it, null outside the hall or before the relay has said. */
  get state(): KartState | null { return !this.inHall ? null : this.relay ? this.relayState : this.localState; }
  private get id(): number { return this.relay ? this.net.id : ALONE; }

  /** For the hall's timing boards. */
  readonly paint = (g: CanvasRenderingContext2D): void => paintBoard(g, this.state, this.order);

  /** For the hall's all time screen. */
  readonly paintTop = (g: CanvasRenderingContext2D): void => paintRecords(g, this.relay ? this.top : this.localTop);

  update(dt: number): void {
    if (!this.host.inside()) { this.exit(); return; }
    if (!this.inHall) this.enter();
    const relay = this.net.online && this.net.id !== 0;
    if (relay !== this.relay) this.follow(relay);
    if (!this.host.playing()) { // back at the title: get out and off the list
      if (this.drive) { this.quit(); this.leaveKart(); }
      if (this.state?.next.some((e) => e.id === this.id)) this.leaveList();
      this.hud!.show(null);
      return;
    }
    const now = performance.now(), state = this.state;
    if (state !== this.seenState) this.took(state, now);
    if (!state) { this.hud!.show(null); return; }
    const me = state.racers.find((r) => r.id === this.id);
    if (me?.done && !me.out && !this.paid) { this.paid = true; this.events.emit("earn", { kind: "kart" }); }
    if (!this.drive && me && !me.out && !me.done && !this.gone && (state.phase === "grid" || state.phase === "lights")) this.mount(me, now);
    if (this.drive) this.driveOn(dt, now, state, me);
    if (!this.relay) { const p = this.walker.pose; this.local!.seen(ALONE, p.x, p.z); }
    this.locate(state);
    this.order = state.phase === "results" ? state.racers : liveOrder(state.racers, state.mode, this.dist);
    this.desk(state);
    this.updateHost(dt);
    this.showLamps(state, now);
    this.hud!.show(this.view(state, now));
  }

  private enter(): void {
    this.inHall = true;
    this.hud ??= new KartHud();
    document.body.classList.add("in-k1");
    this.lampMats = [new Color3(0.14, 0.02, 0.02), new Color3(1, 0.06, 0.04)].map((color) => {
      const m = new StandardMaterial("k1Lamp", this.scene);
      m.emissiveColor = color; m.disableLighting = true; m.backFaceCulling = false; m.fogEnabled = false;
      return m;
    });
    const facing = k1At(0).yaw; // a disc faces -z unturned: turned with the track it faces the grid
    this.lamps = K1_LAMPS.map((at) => {
      const lamp = MeshBuilder.CreateDisc("k1StartLamp", { radius: K.lampM / 2, tessellation: 20 }, this.scene);
      lamp.position.set(at.x, at.y, at.z);
      lamp.rotation.y = facing;
      lamp.layerMask = CONFIG.render.interiorLayerMask;
      lamp.material = this.lampMats[0]!;
      lamp.isPickable = false;
      return lamp;
    });
    this.parked = K1_PIT_BAYS.slice(0, K1_GRID_SLOTS).map((bay, i) => {
      const rig = buildKart(this.scene, i + 1);
      rig.root.position.set(bay.x, K1_HALL.y, bay.z);
      rig.root.rotation.y = bay.yaw;
      return rig;
    });
    const H = K.deskHost, rng = mulberry32(H.seed);
    this.hostPos = k1World({ x: K1_LOBBY.desk.x + H.backM, z: K1_LOBBY.desk.z });
    this.hostYaw = -Math.PI / 2;
    this.hostTime = this.hostWave = this.hostCool = 0;
    this.hostAvatar = new Avatar(this.scene, { ...randomLook(rng), ...faceVariety(H.seed), cup: 0, bag: 0 });
    this.hostAvatar.place(this.hostPos.x, K1_HALL.y, this.hostPos.z, this.hostYaw);
    this.hostAvatar.setVisible(true);
    this.hostBarks = new Barks(this.scene, (_i, out: Head) => {
      if (!this.hostAvatar) return false;
      out.x = this.hostPos.x;
      out.y = K1_HALL.y + CONFIG.crowd.barks.head * this.hostAvatar.root.scaling.y;
      out.z = this.hostPos.z;
      return true;
    });
    this.hostBarks.onShown = (text, head, npc) => this.events.emit("speech", { text, ...head, seed: H.seed + npc });
    this.events.emit("sportGuide", { id: "kart" });
  }

  private updateHost(dt: number): void {
    const avatar = this.hostAvatar;
    if (!avatar) return;
    const H = K.deskHost, p = this.walker.pose;
    const dist = Math.hypot(p.x - this.hostPos.x, p.z - this.hostPos.z);
    const watch = dist < H.lookM;
    this.hostYaw = smoothYaw(this.hostYaw, watch ? Math.atan2(p.x - this.hostPos.x, p.z - this.hostPos.z) : -Math.PI / 2, dt * H.turnRate);
    this.hostTime += dt;
    this.hostCool = Math.max(0, this.hostCool - dt);
    this.hostWave = Math.max(0, this.hostWave - dt);
    if (!this.drive && dist < H.greetM && this.hostCool <= 0) {
      const line = H.lines[this.hostLine % H.lines.length]!;
      if (this.hostBarks?.sayText(0, line)) {
        this.hostLine++;
        this.hostWave = H.waveSec;
        this.hostCool = H.cooldownSec;
      }
    }
    avatar.place(this.hostPos.x, K1_HALL.y, this.hostPos.z, this.hostYaw);
    avatar.apply(avatarPose({
      mode: "walk", speed: 0, grounded: true, vy: 0, slide: false, ride: null, phase: 0,
      time: this.hostTime, climbT: 0, idleT: this.hostTime, stride: strideLen(0), scale: avatar.root.scaling.y,
      hands: this.hostWave > 0 ? "wave" : null,
    }), dt);
    this.hostBarks?.update(dt);
  }

  private exit(): void {
    if (!this.inHall) return;
    if (this.drive) { this.quit(); this.dismount(); }
    this.inHall = false;
    this.relay = null;
    this.relayState = this.localState = this.seenState = null;
    this.local?.dispose();
    this.local = null;
    this.gone = false;
    this.order = [];
    for (const lamp of this.lamps) lamp.dispose();
    for (const m of this.lampMats) m.dispose();
    for (const kart of this.parked) kart.dispose();
    this.parked = [];
    this.lamps = []; this.lampMats = [];
    this.hostAvatar?.dispose(); this.hostAvatar = null;
    this.hostBarks?.dispose(); this.hostBarks = null;
    this.say("");
    this.hud!.show(null);
    document.body.classList.remove("in-k1");
  }

  /** Swap between the relay's race and our own, getting out of the kart first. */
  private follow(relay: boolean): void {
    if (this.drive) { this.quit(); this.leaveKart(); }
    this.local?.dispose();
    this.relay = relay;
    this.gone = false;
    this.local = relay ? null : new KartSession((s) => { this.localState = s; });
    if (this.local) {
      this.local.onLap = (_id, name, sec) => {
        const prevTop = this.localTop[0]?.sec ?? Infinity;
        const record = sec < prevTop;
        const pr = !record && (this.personalBest === null || sec < this.personalBest);
        this.localTop = addTime(this.localTop, name, sec).slice(0, KART_TOP_SIZE);
        if (this.personalBest === null || sec < this.personalBest) this.personalBest = sec;
        if (!this.host.inside()) return;
        if (record) {
          this.events.emit("toast", { title: "Fastest lap of all time", body: `${name}: ${formatLap(sec)}` });
          this.hud?.celebrate("NEW ALL-TIME RECORD!", `${name}: ${formatLap(sec)}`, "record", this.walker.reduceMotion);
        } else if (pr) {
          this.hud?.celebrate("NEW PERSONAL BEST!", formatLap(sec), "personal", this.walker.reduceMotion);
        }
      };
    }
    this.localState = this.local?.state ?? null;
    this.seenState = null;
  }

  private took(state: KartState | null, now: number): void {
    const phase = state?.phase, was = this.seenState?.phase;
    this.seenState = state;
    this.stateAt = now;
    if (!phase || phase === was) return;
    this.parked.forEach((kart, i) => kart.root.setEnabled(!racingPhase(phase) || !state!.racers.some((r) => r.slot === i)));
    if (phase === "grid") { this.paid = false; this.dist.clear();this.seenRaceBest = null; }
    if (phase === "lights") this.lightsAt = now;
    if (phase === "race") { this.raceAt = now; if (this.drive) this.drive.lapAt = now; }
    if (!racingPhase(phase)) this.gone = false;
  }

  private mount(me: KartRacer, now: number): void {
    const box = k1Grid(me.slot), at = k1World(box);
    this.walker.placeAt(at.x, K1_HALL.y, at.z, box.yaw);
    this.walker.mountKart(me.slot + 1);
    this.drive = { track: startTrack(k1Project(box.x, box.z).s, now), lapAt: now, hold: 0, coast: null };
    document.body.classList.add("in-kart");
    this.say("");
  }

  private driveOn(dt: number, now: number, state: KartState, me: KartRacer | undefined): void {
    const d = this.drive!;
    if (this.walker.kart === null) { this.quit(); this.leaveKart(); return; } // something else took us out
    if (d.coast !== null) {
      this.walker.kartPower = 0;
      if ((d.coast -= dt) <= 0) this.leaveKart();
      return;
    }
    if (!me || me.done || me.out || !racingPhase(state.phase)) { d.coast = K.coastSec; this.walker.kartPower = 0; return; }
    d.hold = Math.max(0, d.hold - dt);
    const force = this.walker.consumeCarScrape(), { x, z } = this.walker.pose;
    if (force > 0) this.events.emit(force >= K.thudFrom ? "crash" : "scrape", { x, z, force });
    const p = k1Local(this.walker.pose), step = lapStep(d.track, k1Project(p.x, p.z, d.track.s).s, now);
    d.track = step.track;
    if (step.crossed !== null && state.phase === "race") {
      d.lapAt = step.crossed;
      // Everything since lights out less the laps already counted, so one the relay turned down cannot spoil the rest.
      const lap = me.laps + 1, sec = (step.crossed - this.raceAt) / 1000 - me.total;
      if (this.relay) this.net.sendKart({ t: "klap", lap, sec });
      else { const at = this.walker.pose; this.local!.seen(ALONE, at.x, at.z); this.local!.lap(ALONE, lap, sec); }
    }
    if (this.relay && me && me.best !== null && me.best !== this.seenRaceBest) {
      this.seenRaceBest = me.best;
      if (this.personalBest === null || me.best < this.personalBest) {
        this.personalBest = me.best;
        if (this.host.inside()) this.hud?.celebrate("NEW PERSONAL BEST!", formatLap(me.best), "personal", this.walker.reduceMotion);
      }
    }
    if (racingPhase(state.phase) && this.input.pressed("KeyL")) {
      this.quit();
      if (state.phase === "race") { d.coast = K.coastSec; this.walker.kartPower = 0; }
      else this.leaveKart();
      return;
    }
    if (state.phase === "race" && this.input.pressed("KeyK")) this.reset(d);
    this.walker.kartPower = state.phase === "grid" || state.phase === "lights" || d.hold > 0 ? 0 : 1; // held on the grid through the five red lights; launches the instant they go out
  }

  /** A marshal drags the kart back to the middle of the track, facing the right way. */
  private reset(d: Drive): void {
    const spot = k1At(d.track.s), at = k1World(spot);
    this.walker.placeAt(at.x, K1_HALL.y, at.z, spot.yaw);
    d.hold = K.holdSec;
  }

  private quit(): void {
    this.gone = true;
    if (this.relay) this.net.sendKart({ t: "kquit" });
    else this.local?.quit(ALONE);
  }

  private dismount(): void {
    this.walker.dismount();
    this.walker.kartPower = 1;
    this.drive = null;
    this.others = [];
    document.body.classList.remove("in-kart");
  }

  /** Out of the kart and back in the lobby. */
  private leaveKart(): void {
    this.dismount();
    this.gone = true;
    const at = k1World(K1_LOBBY.spawn);
    this.walker.placeAt(at.x, K1_HALL.y, at.z, K1_LOBBY.spawn.yaw * DEG);
  }

  /** Where every kart is drawn, how far it has raced, and which of them we can bump. */
  private locate(state: KartState): void {
    this.where.clear();
    this.others = [];
    if (!racingPhase(state.phase)) return;
    for (const r of state.racers) {
      const mine = r.id === this.id;
      const shown = mine ? (this.drive ? { ...this.walker.pose, speed: this.walker.carState?.vLong ?? 0, kart: this.walker.kart } : null) : this.relay ? this.net.playerOf(r.id)?.shown : null;
      if (!shown || (!mine && !shown.kart)) continue;
      if (!mine && this.drive) this.others.push({ x: shown.x, z: shown.z, yaw: shown.yaw, speed: shown.speed });
      const p = k1Local(shown), prev = this.dist.get(r.id);
      this.where.set(r.id, { ...p, speed: shown.speed });
      this.dist.set(r.id, raceDist(prev, k1Project(p.x, p.z, prev).s, r.laps));
    }
  }

  private leaveList(): void {
    if (this.relay) this.net.sendKart({ t: "kleave" });
    else this.local?.leave(ALONE);
  }

  /** Checking in at the desk, and voting once we are on the list. */
  private desk(state: KartState): void {
    const queued = state.next.some((e) => e.id === this.id);
    const p = k1Local(this.walker.pose), D = K1_LOBBY.desk;
    const racing = racingPhase(state.phase) && state.racers.some((r) => r.id === this.id && !r.done && !r.out);
    const near = !this.drive && !racing && this.walker.enabled && !this.walker.sitting && !this.walker.inGame() && Math.hypot(p.x - D.x, p.z - D.z) <= D.reach;
    this.say(near ? (queued ? "Take your name off the list" : "Check in for the next race") : "");
    if (near && this.input.pressed("KeyE")) {
      if (queued) this.leaveList();
      else if (this.relay) this.net.sendKart({ t: "kjoin" });
      else this.local!.join(ALONE, this.net.name);
    }
    if (!queued || this.drive) return;
    for (const [key, mode] of [["Digit1", "trial"], ["Digit2", "grid"]] as const satisfies readonly (readonly [string, KartMode])[]) {
      if (!this.input.pressed(key)) continue;
      if (this.relay) this.net.sendKart({ t: "kvote", mode });
      else this.local!.vote(ALONE, mode);
    }
  }

  /** How many of the five start lights are on, null when they are not part of the picture. */
  private lit(state: KartState, now: number): number | null {
    if (state.phase === "lights") return Math.min(KART_LIGHTS, Math.floor((now - this.lightsAt) / 1000) + 1);
    return state.phase === "race" && now - this.raceAt < 1000 ? 0 : null;
  }

  private showLamps(state: KartState, now: number): void {
    const on = this.lit(state, now) ?? 0;
    this.lamps.forEach((lamp, i) => { lamp.material = this.lampMats[i < on ? 1 : 0]!; });
  }

  private view(state: KartState, now: number): KartView {
    const d = this.drive, me = state.racers.find((r) => r.id === this.id), results = state.phase === "results";
    const bests = state.racers.flatMap((r) => (r.best === null ? [] : [r.best])), fastest = bests.length ? Math.min(...bests) : null;
    const left = state.left === null ? null : Math.ceil(Math.max(0, state.left - (now - this.stateAt) / 1000));
    const count = (mode: KartMode): number => state.next.filter((e) => e.vote === mode).length;
    const queued = state.next.some((e) => e.id === this.id);
    const tone = (sec: number | null): KartTone => (sec === null ? "" : sec === fastest ? "purple" : sec === me?.best ? "green" : "");
    const time = (sec: number | null | undefined): string => (sec === null || sec === undefined ? "no time" : formatLap(sec));
    return {
      lobby: d ? null : {
        title: state.phase === "open" ? "No race yet" : state.phase === "countdown" ? `Next race in ${left ?? 0} s` : results ? "Race over" : `${modeName(state.mode)} under way`,
        next: state.next.length ? `Next: ${state.next.map((e) => e.name).join(", ")}` : "Nobody is on the next list",
        votes: state.next.length ? `Votes: time trial ${count("trial")}, grid race ${count("grid")}` : "",
        keys: queued ? "[1] Time trial  [2] Grid race" : "Press E at the desk to check in",
      },
      race: d && me ? {
        pos: `P${this.order.indexOf(this.order.find((r) => r.id === me.id)!) + 1}/${this.order.length}`,
        lap: `LAP ${Math.min(K1_LAPS, me.laps + 1)}/${K1_LAPS}`,
        current: formatLap(state.phase === "race" && !me.done ? Math.max(0, now - d.lapAt) / 1000 : 0),
        last: time(me.last), lastTone: tone(me.last), best: time(me.best), bestTone: tone(me.best),
      } : null,
      board: this.order.length ? { title: `${modeName(state.mode)}${results ? " results" : ""}`, rows: this.rows(state, fastest), results: results && !d } : null,
      dots: this.where.size ? [...this.where].map(([id, p]) => ({ x: p.x, z: p.z, me: id === this.id })) : null,
      lamps: this.lit(state, now),
      flag: d && me ? this.flag(state, me, d, now) : null,
    };
  }

  private rows(state: KartState, fastest: number | null): KartRow[] {
    const lead = this.order[0]!;
    return this.order.map((r, i): KartRow => {
      const ahead = this.order[i - 1];
      let gap: string;
      if (state.mode === "trial") gap = r.best === null ? "no time" : r === lead ? formatLap(r.best) : `+${(r.best - lead.best!).toFixed(3)}`;
      else if (r.out) gap = "out";
      else if (state.phase === "results") gap = r.done ? `${formatLap(r.total + r.penalty)}${r.penalty ? ` (+${r.penalty} s)` : ""}` : `${r.laps} laps`;
      else if (r.done) gap = "finished";
      else if (!ahead) gap = "leader";
      else if (ahead.done) gap = "";
      else gap = `+${gapSec((this.dist.get(ahead.id) ?? 0) - (this.dist.get(r.id) ?? 0), this.where.get(r.id)?.speed ?? 0, K.minGapMps).toFixed(1)}`;
      return { name: r.name, gap, me: r.id === this.id, tone: r.out ? "out" : r.best !== null && r.best === fastest ? "purple" : "" };
    });
  }

  private flag(state: KartState, me: KartRacer, d: Drive, now: number): KartView["flag"] {
    if (me.done) return { text: "CHEQUERED FLAG", tone: "checker" };
    if (state.phase !== "race" || d.coast !== null) return null;
    if (d.hold > 0) return { text: "A MARSHAL IS SETTING YOU STRAIGHT", tone: "yellow" };
    if (d.track.back > K.wrongM) return { text: "WRONG WAY", tone: "red" };
    const mine = this.dist.get(me.id) ?? 0;
    const lappers = state.racers.filter((r) => r.id !== me.id && !r.out && !r.done).flatMap((r) => this.dist.get(r.id) ?? []);
    if (state.mode === "grid" && blueFlag(mine, lappers, K.blueM)) return { text: "BLUE FLAG, LET THEM BY", tone: "blue" };
    if (me.penalty && now - this.raceAt < K.jumpShowSec * 1000) return { text: `JUMP START +${me.penalty} s`, tone: "red" };
    if (me.laps === K1_LAPS - 1 || (state.mode === "grid" && state.racers.some((r) => r.done))) return { text: "FINAL LAP", tone: "yellow" };
    return null;
  }

  private say(text: string): void {
    if (text === this.prompt) return;
    this.prompt = text;
    this.events.emit("activityPrompt", { text });
  }

  dispose(): void { this.exit(); this.off(); this.hud?.dispose(); }
}
