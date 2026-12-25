import { worldJson } from "../core/worldJson";
import { isTabAudioActive, watchTabAudio } from "../core/audioFocus";
import { CONFIG } from "../core/config";
import type { EventBus, GameEvents } from "../core/events";
import { mixLevel, type Mix } from "../core/mixer";
import { loadBanks, loopTake, playTake, takes, type Banks } from "../core/recordings";
import type { System } from "../core/game";
import type { Colliders } from "../props/colliders";
import { speechBeats, type Speech } from "./voiceMath";
import { airGain, earGain, engineBlend, engineTone, rideTone, rustleGain, smooth, stepInterval, stepSurface, SurfaceMap, tireSqueal, type SurfaceBed } from "./playerAudioMath";
import type { RideKind } from "../player/rideFit";
import type { CarState } from "../vehicles/carPhysics";
import { fetchSpecs } from "../world/buildings";
import { fittedPaving } from "../world/fittedPaving";
import { fittedTerracePaths, type PathJson } from "../world/paths";
import { NO_WALKS, outlines, strips, type Walks } from "../world/walkShapes";

const K = CONFIG.audio;
const FILES = {
  stoneL: ["stone-L1.ogg", "stone-L2.ogg", "stone-L3.ogg"],
  stoneR: ["stone-R1.ogg", "stone-R2.ogg", "stone-R3.ogg"],
  stepL: ["step-L1.ogg", "step-L2.ogg", "step-L3.ogg"],
  stepR: ["step-R1.ogg", "step-R2.ogg", "step-R3.ogg"],
  thwip: ["thwip-3.mp3", "thwip-4.mp3", "thwip-5.mp3"],
  rustle: ["rustle-01.mp3", "rustle-02.mp3", "rustle-03.mp3", "rustle-04.mp3"],
  air: ["air.ogg"],
  honk: takes("honk", 3), punch: takes("punch", 4), slap: takes("slap", 4), volley: takes("volley", 3),
} as const;
const FLOOR_FILES = { brick: takes("brick", 6), gravel: takes("gravel", 6), wood: takes("wood", 6), tile: takes("tile", 6), carpet: takes("carpet", 6), metal: takes("metal", 6), leaves: takes("leaves", 6), snow: takes("snow", 6), wet: takes("wet", 6) } as const; // fetched once play has sound; until then these floors sound like pavement
const CAR_FILES = { idle: ["engine-idle.ogg"], rev: ["engine-rev.ogg"], tires: ["tires.ogg"], crash: takes("crash", 3), scrape: takes("scrape", 4) } as const; // fetched the first time you drive
const RIDE_FILES = { bike: ["ride-bike.ogg"], scooter: ["ride-scooter.ogg"], onewheel: ["ride-onewheel.ogg"] } as const; // fetched the first time you ride one, silent without
const METEOR_FILES = { rumble: ["rumble.ogg"], boom: ["boom.ogg"] } as const; // fetched when one is first on its way
type Bank = keyof typeof FILES | keyof typeof FLOOR_FILES | keyof typeof CAR_FILES | RideKind | keyof typeof METEOR_FILES;
type Bus = "steps" | "web" | "impacts" | "horns" | "voices";
const BUSES: readonly Bus[] = ["steps", "web", "impacts", "horns", "voices"];
const BANK_BUS: Partial<Record<Bank, Bus>> = { stoneL: "steps", stoneR: "steps", stepL: "steps", stepR: "steps", rustle: "steps", brick: "steps", gravel: "steps", wood: "steps", tile: "steps", carpet: "steps", metal: "steps", leaves: "steps", snow: "steps", wet: "steps", thwip: "web", air: "web", honk: "horns", idle: "horns", rev: "horns", bike: "horns", scooter: "horns", onewheel: "horns" }; // the rest are impacts
/** What is underfoot besides the map of paths. floor: the material of a room's floor or anything built, null on the ground itself. wet: 0 to 1. */
export interface Footing { floor: string | null; snow: boolean; wet: number }
interface Motion { hs: number; speed: number; grounded: boolean; swinging: boolean; riding: boolean; wheels: RideKind | null; shots: number }
/** A sound that never stops, only fades and changes pitch: a recorded loop or one made in code. pitch is set to Hz / hz. */
interface Tone { gain: GainNode; pitch: AudioParam; hz: number; level: number }

/** One buzzing source per line. Slide two resonances between vowels over a softer low voice. */
export function scheduleVoice(out: AudioNode, line: Speech, gain: number, signal?: AbortSignal): number {
  const notes = line.beats;
  if (!notes.length) return out.context.currentTime;
  const ctx = out.context, V = K.voice, osc = ctx.createOscillator(), envelope = ctx.createGain();
  osc.type = "sawtooth";
  const filterHz = (type: BiquadFilterType, level: number, q?: number) => {
    const filter = ctx.createBiquadFilter(), mix = ctx.createGain();
    filter.type = type;
    if (q !== undefined) filter.Q.value = q;
    mix.gain.value = level;
    osc.connect(filter).connect(mix).connect(envelope);
    return filter.frequency;
  };
  const low = filterHz("bandpass", 1, V.q[0]), high = filterHz("bandpass", V.upperGain, V.q[1]);
  filterHz("lowpass", line.body).value = V.bodyHz;
  if (signal) {
    // A reply can interrupt a word. Fade the whole line without disturbing its scheduled ramps.
    const fade = ctx.createGain();
    envelope.connect(fade).connect(out);
    signal.addEventListener("abort", () => {
      const now = ctx.currentTime;
      if (now >= end) return;
      fade.gain.setValueAtTime(1, now).linearRampToValueAtTime(0, now + V.attackSec);
      osc.stop(now + V.attackSec);
    }, { once: true });
  } else envelope.connect(out);
  const start = ctx.currentTime;
  low.setValueAtTime(notes[0]!.f1, start);
  high.setValueAtTime(notes[0]!.f2, start);
  let end = start;
  for (const n of notes) {
    const t = start + n.at, peak = t + n.sec * V.glide;
    if (t > end || n.at === 0) envelope.gain.setValueAtTime(0, t);
    end = start + (n.at + n.sec);
    low.linearRampToValueAtTime(n.f1, peak).setValueAtTime(n.f1, end);
    high.linearRampToValueAtTime(n.f2, peak).setValueAtTime(n.f2, end);
    osc.frequency.setValueAtTime(n.fromHz, t);
    osc.frequency.linearRampToValueAtTime(n.hz, peak).linearRampToValueAtTime(n.endHz, t + n.sec * V.settle);
    const level = gain * n.level;
    envelope.gain.linearRampToValueAtTime(level, t + Math.min(V.attackSec, n.sec * V.glide));
    envelope.gain.setValueAtTime(level, end - n.sec * V.release).linearRampToValueAtTime(0, end);
  }
  osc.start(start);
  osc.stop(end);
  return start;
}

/** Recorded sound effects (see CREDITS.md): footsteps that change with what is underfoot, web thwip, wind rush in the air, rustling leaves near trees, punches, the car and meteors.
 * Voices are made in code, and so is a stand-in for each hit, car and meteor sound whose file does not load. */
export class PlayerAudio implements System {
  readonly runWhenPaused = true;
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private bus: Partial<Record<Bus, GainNode>> = {}; // one slider each in the Sound tab, all feed the master
  private mix: Mix | undefined;
  private banks: Banks<Bank> = {};
  private air: { gain: GainNode; src: AudioBufferSourceNode } | null = null;
  private noise!: AudioBuffer;
  private carLoad: Promise<void> | null = null;
  private meteorLoad: Promise<void> | null = null;
  private tire: Tone | null = null;
  private meteorWind: { src: AudioBufferSourceNode; filter: BiquadFilterNode; gain: GainNode } | null = null;
  private engine: { idle: Tone; rev: Tone | null } | null = null;
  private scrapeCool = 0;
  private volume: number;
  private paused = false;
  private focused = isTabAudioActive();
  private readonly unwatch: () => void;
  private stepT = 0;
  private rustleT = 0;
  private lastShots = 0;
  private left = false;
  private rides: Partial<Record<RideKind, Tone | null>> = {}; // null while loading
  private surface: SurfaceMap | null = null;
  private thunk: BiquadFilterNode | null = null; // hard paving steps go through it, so they thud instead of slap

  constructor(events: EventBus, volume: number, mix: Mix | undefined, private motion: () => Motion, private pos: () => { x: number; y: number; z: number }, private colliders: Colliders, private indoors: () => boolean, private car: () => Readonly<CarState> | null = () => null, private footing: () => Footing = () => ({ floor: null, snow: false, wet: 0 })) {
    this.volume = volume;
    this.mix = mix;
    events.on("settingsChanged", (s) => { this.volume = s.volume; this.mix = s.mix; this.setMaster(); });
    events.on("pauseChanged", ({ paused }) => { this.paused = paused; this.setMaster(); });
    this.unwatch = watchTabAudio((on) => { this.focused = on; this.setMaster(); });
    events.on("speech", (line) => this.babble(line));
    events.on("meteorApproach", ({ strength }) => this.meteorApproach(strength));
    events.on("meteorImpact", ({ strength }) => {
      if (strength > 0) this.bop("boom", strength);
    });
    events.on("bop", ({ slap }) => this.bop(slap ? "slap" : "punch"));
    events.on("ballHit", ({ x, z, hard }) => {
      const me = this.pos(), near = 1 - Math.hypot(x - me.x, z - me.z) / CONFIG.lawnGames.soundM;
      if (near > 0) this.bop("volley", near * (0.4 + 0.6 * hard));
    });
    events.on("honk", (at) => this.honk(at));
    events.on("crash", ({ force }) => this.crash(force));
    events.on("scrape", ({ force }) => this.scrape(force));
    const start = () => {
      window.removeEventListener("pointerdown", start); window.removeEventListener("keydown", start);
      void this.build();
    };
    window.addEventListener("pointerdown", start); window.addEventListener("keydown", start);
  }

  private setMaster(): void {
    const active = !this.paused && this.focused;
    if (this.master) {
      this.master.gain.value = active ? this.volume : 0;
      for (const b of BUSES) { const g = this.bus[b]; if (g) g.gain.value = mixLevel(this.mix, b); }
    }
    if (!this.ctx) return;
    if (active) { if (this.ctx.state === "suspended") void this.ctx.resume(); }
    else if (this.ctx.state === "running") void this.ctx.suspend();
  }

  private async build(): Promise<void> {
    const ctx = new AudioContext();
    this.master = ctx.createGain(); this.master.connect(ctx.destination);
    for (const b of BUSES) { const g = ctx.createGain(); g.connect(this.master); this.bus[b] = g; }
    this.setMaster();
    const thunk = (this.thunk = ctx.createBiquadFilter());
    thunk.type = "lowpass"; thunk.frequency.value = K.step.thunkHz; thunk.connect(this.bus.steps!);
    await loadBanks(ctx, FILES, this.banks);
    const wind = this.banks.air?.[0];
    if (wind) {
      const src = ctx.createBufferSource(), gain = ctx.createGain();
      src.buffer = wind; src.loop = true; gain.gain.value = 0;
      src.connect(gain).connect(this.bus.web!); src.start(0, Math.random() * wind.duration);
      this.air = { gain, src };
    }
    const len = Math.ceil(ctx.sampleRate * 0.5), data = (this.noise = ctx.createBuffer(1, len, ctx.sampleRate)).getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    try { 
      const [paths, walks, beds, specs] = await Promise.all([worldJson<PathJson[]>("paths.json"), worldJson<Walks>("walks.json").catch(() => NO_WALKS), worldJson<SurfaceBed[]>("ground.json").catch(() => []), fetchSpecs()]);
      this.surface = new SurfaceMap([...strips(paths.flatMap(fittedTerracePaths), walks), ...outlines(walks), ...fittedPaving(specs.values())], K.step.hardEdge, beds);
     } catch { /* no paths: everything is grass */ }
    void loadBanks(ctx, FLOOR_FILES, this.banks);
    this.ctx = ctx; // update() starts once everything is decoded
    this.setMaster();
    if (!this.paused && this.focused) void ctx.resume();
  }

  /** Engine loops at idle and at high revs, and the tire squeal, silent until used. */
  private async loadCar(ctx: AudioContext): Promise<void> {
    await loadBanks(ctx, CAR_FILES, this.banks);
    const idle = this.looped(ctx, "idle", K.engine.idleHz), rev = this.looped(ctx, "rev", K.engine.revHz);
    this.engine = idle && rev ? { idle, rev } : { idle: this.hum(ctx, this.quiet(ctx, "horns")), rev: null };
    this.tire = this.looped(ctx, "tires", K.tire.recordedHz) ?? this.screech(ctx, this.quiet(ctx, "impacts"));
  }

  private quiet(ctx: AudioContext, bus: Bus): GainNode { const g = ctx.createGain(); g.gain.value = 0; g.connect(this.bus[bus]!); return g; }

  /** A recording that repeats, silent until its gain is raised. Null when it did not load. */
  private looped(ctx: AudioContext, bank: "idle" | "rev" | "tires" | RideKind, hz: number): Tone | null {
    const buffer = this.banks[bank]?.[0];
    if (!buffer) return null;
    const gain = this.quiet(ctx, BANK_BUS[bank] ?? "impacts");
    return { gain, pitch: loopTake(gain, buffer).playbackRate, hz, level: K.recorded[bank] };
  }

  /** The bike, scooter or onewheel under the player, faster and louder with speed. */
  private wheels(ctx: AudioContext, on: RideKind | null, hs: number): void {
    if (on && !(on in this.rides)) {
      this.rides[on] = null;
      void loadBanks(ctx, RIDE_FILES, this.banks, [on]).then(() => { this.rides[on] = this.looped(ctx, on, 1); });
    }
    for (const kind of Object.keys(this.rides) as RideKind[]) {
      const tone = this.rides[kind], { gain, pitch } = rideTone(kind === on ? hs : 0, CONFIG[kind].maxSpeed, K.ride.pitch);
      tone?.gain.gain.setTargetAtTime(gain * tone.level, ctx.currentTime, K.ride.easeSec);
      if (gain > 0) tone?.pitch.setTargetAtTime(pitch, ctx.currentTime, K.ride.easeSec);
    }
  }

  private hum(ctx: AudioContext, gain: GainNode): Tone {
    const osc = ctx.createOscillator(), filter = ctx.createBiquadFilter();
    osc.type = "sawtooth"; osc.frequency.value = K.engine.baseHz; filter.type = "lowpass"; filter.frequency.value = K.engine.cutoff;
    osc.connect(filter).connect(gain); osc.start();
    return { gain, pitch: osc.frequency, hz: 1, level: K.engine.gain };
  }

  private screech(ctx: AudioContext, gain: GainNode): Tone {
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass"; filter.frequency.value = K.tire.baseHz; filter.Q.value = K.tire.q; filter.connect(gain);
    loopTake(filter, this.noise);
    return { gain, pitch: filter.frequency, hz: 1, level: K.tire.gain };
  }

  /** False when nothing could be played: no recording, or the sound is off. */
  private play(bank: Bank, gain: number, rate = 1, into?: AudioNode): boolean {
    if (!this.ctx || this.paused || !this.focused) return false;
    return playTake(into ?? this.bus[BANK_BUS[bank] ?? "impacts"]!, this.banks[bank], gain, { rate });
  }

  private babble({ text, x, y, z, seed, dialogue }: GameEvents["speech"]): void {
    const ctx = this.ctx, out = this.bus.voices, V = K.voice, here = this.pos();
    const gain = (dialogue ? V.talkGain : V.gain) * earGain(x - here.x, y - here.y, z - here.z, V.hearM, K.heightSlackM);
    if (!ctx || !out || this.paused || !this.focused || gain <= 0) return;
    const start = scheduleVoice(out, dialogue ?? speechBeats(text, seed), gain, dialogue?.signal);
    if (dialogue && ctx.state === "running") dialogue.elapsed = () => ctx.currentTime - start;
  }

  private meteorApproach(strength: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    if (strength <= 0) {
      this.meteorWind?.src.stop();
      this.meteorWind = null;
      return;
    }
    this.meteorLoad ??= loadBanks(ctx, METEOR_FILES, this.banks);
    const M = K.meteor, rumble = this.banks.rumble;
    if (!rumble) return; // still loading, and it is still far away
    if (!this.meteorWind) {
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      src.buffer = rumble[0] ?? this.noise;
      src.loop = true;
      filter.type = "lowpass";
      filter.frequency.value = M.approachLowHz;
      gain.gain.value = 0;
      src.connect(filter).connect(gain).connect(this.bus.impacts!);
      src.onended = () => { src.disconnect(); filter.disconnect(); gain.disconnect(); };
      src.start();
      this.meteorWind = { src, filter, gain };
    }
    const { gain, filter } = this.meteorWind;
    gain.gain.setTargetAtTime(strength * (rumble[0] ? K.recorded.rumble : M.approachGain), ctx.currentTime, M.smoothingSec);
    filter.frequency.setTargetAtTime(M.approachLowHz + strength * (M.approachHighHz - M.approachLowHz), ctx.currentTime, M.smoothingSec);
  }

  /** Without its recording a slap is a sharp burst of bright noise, and the others a crack over a falling thump. */
  private bop(kind: "slap" | "punch" | "volley" | "boom", volume = 1): void {
    if (this.play(kind, K.recorded[kind] * volume)) return;
    const ctx = this.ctx, slap = kind === "slap", thud = kind === "boom" ? K.meteor.impact : kind === "volley" ? K.ball : K.thud;
    if (!ctx || this.paused || !this.focused) return;
    const B = slap ? K.slap : thud, t = ctx.currentTime;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * B.sec), ctx.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3;
    const noise = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), g = ctx.createGain();
    noise.buffer = buf; filter.type = slap ? "highpass" : "lowpass"; filter.frequency.value = B.cutoff; g.gain.value = B.gain * volume;
    noise.connect(filter).connect(g).connect(this.bus.impacts!); noise.start(t);
    if (slap) return;
    const crack = ctx.createBufferSource(), band = ctx.createBiquadFilter(), cg = ctx.createGain();
    crack.buffer = buf; band.type = "bandpass"; band.frequency.value = thud.crackHz; cg.gain.value = thud.crackGain * volume;
    crack.connect(band).connect(cg).connect(this.bus.impacts!); crack.start(t); crack.stop(t + thud.crackSec);
    const tone = ctx.createOscillator(), tg = ctx.createGain();
    tone.frequency.setValueAtTime(thud.from, t); tone.frequency.exponentialRampToValueAtTime(thud.to, t + B.sec);
    tg.gain.setValueAtTime(B.gain * volume, t); tg.gain.exponentialRampToValueAtTime(0.001, t + B.sec);
    tone.connect(tg).connect(this.bus.impacts!); tone.start(t); tone.stop(t + B.sec);
  }

  /** A car horn, or two sawtooth notes without the recording. Quieter the farther the horn is from you, above or below included. */
  private honk({ x, y, z }: GameEvents["honk"]): void {
    const ctx = this.ctx, H = K.honk, me = this.pos(), near = earGain(x - me.x, y - me.y, z - me.z, H.range, K.heightSlackM);
    if (!ctx || this.paused || !this.focused || near <= 0 || this.play("honk", K.recorded.honk * near)) return;
    const t = ctx.currentTime, g = ctx.createGain(), lp = ctx.createBiquadFilter(), detune = 0.94 + Math.random() * 0.12;
    lp.type = "lowpass"; lp.frequency.value = 1800;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(H.gain * near, t + 0.02); g.gain.setValueAtTime(H.gain * near, t + H.sec - 0.06); g.gain.linearRampToValueAtTime(0, t + H.sec);
    g.connect(lp).connect(this.bus.horns!);
    for (const hz of H.hz) { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz * detune; o.connect(g); o.start(t); o.stop(t + H.sec); }
  }

  /** A hit in a car, louder the harder it is. Without the recording: a dull noise burst, a falling thump and a metal clang. */
  private crash(force: number): void {
    const ctx = this.ctx, C = K.crash;
    if (!ctx || this.paused || !this.focused) return;
    const t = ctx.currentTime, vol = 0.4 + 0.6 * force;
    this.carLoad ??= this.loadCar(ctx); // a hard landing on a bike gets here without a car
    if (this.play("crash", K.recorded.crash * vol)) return;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * C.sec), ctx.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 2;
    const noise = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), ng = ctx.createGain();
    noise.buffer = buf; lp.type = "lowpass"; lp.frequency.value = C.cutoff; ng.gain.value = C.gain * vol;
    noise.connect(lp).connect(ng).connect(this.bus.impacts!); noise.start(t);
    const clang = ctx.createBufferSource(), band = ctx.createBiquadFilter(), cg = ctx.createGain();
    clang.buffer = buf; band.type = "bandpass"; band.frequency.value = C.clangHz; band.Q.value = 6; cg.gain.value = C.clangGain * vol;
    clang.connect(band).connect(cg).connect(this.bus.impacts!); clang.start(t);
    const tone = ctx.createOscillator(), tg = ctx.createGain();
    tone.frequency.setValueAtTime(C.thumpFrom, t); tone.frequency.exponentialRampToValueAtTime(C.thumpTo, t + C.sec);
    tg.gain.setValueAtTime(C.gain * vol, t); tg.gain.exponentialRampToValueAtTime(0.001, t + C.sec);
    tone.connect(tg).connect(this.bus.impacts!); tone.start(t); tone.stop(t + C.sec);
  }

  /** Glancing scrape along a wall in a car: a short grind of metal (or a bandpass noise burst), rate-limited so sliding along a curb rattles naturally. */
  private scrape(force: number): void {
    const ctx = this.ctx, S = K.scrape;
    if (!ctx || this.paused || !this.focused || this.scrapeCool > 0) return;
    this.scrapeCool = S.cooldownSec;
    const vol = Math.min(1, Math.max(0.25, force));
    if (this.play("scrape", K.recorded.scrape * vol)) return;
    const t = ctx.currentTime, buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * S.sec), ctx.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const noise = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    noise.buffer = buf; bp.type = "bandpass"; bp.frequency.value = S.hz * (0.85 + Math.random() * 0.3); bp.Q.value = S.q;
    g.gain.value = S.gain * vol;
    noise.connect(bp).connect(g).connect(this.bus.impacts!); noise.start(t);
  }

  update(dt: number): void {
    const ctx = this.ctx;
    if (!ctx || this.paused || !this.focused) return;
    this.scrapeCool = Math.max(0, this.scrapeCool - dt);
    const m = this.motion(), t = ctx.currentTime;
    // Footsteps alternate feet; running is faster, louder and a little higher pitched.
    const running = m.hs >= K.step.runSpeed, every = m.grounded && !m.riding ? stepInterval(m.hs, running, K.step.walkLen, K.step.runLen) : Infinity;
    this.stepT += dt;
    if (this.stepT >= every) {
      this.stepT = 0; this.left = !this.left;
      const p = this.pos(), S = K.step, f = this.footing(), indoors = this.indoors();
      const on = stepSurface({ indoors, floor: f.floor, snow: f.snow }, this.surface?.at(p.x, p.z) ?? "grass");
      const gain = running ? S.runGain : S.gain, rate = running ? 1.15 : 1, stone = this.left ? "stoneL" : "stoneR";
      if (on === "grass") this.play(this.left ? "stepL" : "stepR", gain * S.loud.grass, rate);
      else {
        const paved = on === "concrete" || on === "brick", into = paved ? this.thunk ?? undefined : undefined, r = paved ? 1 : rate; // running does not sharpen paving
        if (on === "concrete" || !this.play(on, gain * S.loud[on], r, into)) this.play(stone, gain * S.loud.concrete, r, into);
      }
      if (!indoors && on !== "snow" && f.wet > S.wetMin) this.play("wet", gain * S.wet * f.wet, rate);
    } else if (!Number.isFinite(every)) this.stepT = 0.05;
    // Web shot.
    if (m.shots !== this.lastShots) { this.lastShots = m.shots; this.play("thwip", K.thwip.gain); }
    // Wind rush while flying through the air, faster playback and louder with speed.
    if (this.air) {
      this.air.gain.gain.setTargetAtTime(airGain(m.speed, !m.grounded || m.swinging, K.air.minSpeed, K.air.fullSpeed) * K.air.gain, t, 0.15);
      this.air.src.playbackRate.setTargetAtTime(0.9 + smooth(K.air.minSpeed, K.air.fullSpeed, m.speed) * 0.4, t, 0.3);
    }
    // Leaves: random rustles near trees, louder the closer the trunk.
    const p = this.pos(), near = rustleGain(this.colliders.nearestTree(p.x, p.z, K.rustle.range), K.rustle.range);
    this.rustleT -= dt;
    if (near > 0.05 && this.rustleT <= 0 && !this.indoors()) {
      this.rustleT = K.rustle.minGapSec + Math.random() * (K.rustle.maxGapSec - K.rustle.minGapSec);
      this.play("rustle", near * K.rustle.gain, 0.9 + Math.random() * 0.2);
    }
    this.wheels(ctx, m.wheels, m.hs);
    // Car tire squeal and engine pitch while driving.
    const cs = this.car();
    if (cs) this.carLoad ??= this.loadCar(ctx);
    if (this.tire && this.engine) {
      const { idle, rev } = this.engine;
      if (cs) {
        const sp = Math.hypot(cs.vLong, cs.vLat);
        const sq = tireSqueal(Math.max(cs.skidF, cs.skidR), sp, K.tire.minSkid, K.tire.fullSkid, K.tire.minSpeed, K.tire.fullSpeed, K.tire.baseHz, K.tire.spanHz);
        this.tire.gain.gain.setTargetAtTime(sq.gain * this.tire.level, t, 0.05);
        this.tire.pitch.setTargetAtTime(sq.hz / this.tire.hz, t, 0.05);
        const eng = engineTone(cs.rpm, CONFIG.carPhysics.idleRpm, CONFIG.speedo.maxRpm, K.engine.baseHz, K.engine.spanHz, sp);
        const share = rev ? engineBlend(eng.hz, K.engine.blendHz[0], K.engine.blendHz[1]) : { idle: 1, rev: 0 };
        for (const [tone, part] of [[idle, share.idle], [rev, share.rev]] as const) {
          tone?.gain.gain.setTargetAtTime(m.wheels ? 0 : eng.gain * part * tone.level, t, 0.08); // a go-kart is electric: only its wheels hum
          tone?.pitch.setTargetAtTime(eng.hz / tone.hz, t, 0.06);
        }
      } else {
        this.tire.gain.gain.setTargetAtTime(0, t, 0.06);
        for (const tone of [idle, rev]) tone?.gain.gain.setTargetAtTime(0, t, 0.08);
      }
    }
  }

  dispose(): void {
    this.unwatch();
    void this.ctx?.close();
  }
}
