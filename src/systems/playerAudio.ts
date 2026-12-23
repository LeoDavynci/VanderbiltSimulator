import { worldJson } from "../core/worldJson";
import { isTabAudioActive, watchTabAudio } from "../core/audioFocus";
import { CONFIG } from "../core/config";
import type { EventBus, GameEvents } from "../core/events";
import { mixLevel, type Mix } from "../core/mixer";
import type { System } from "../core/game";
import type { Colliders } from "../props/colliders";
import { speechBeats, type Speech } from "./voiceMath";
import { airGain, earGain, engineTone, rustleGain, smooth, stepInterval, SurfaceMap, tireSqueal, type SurfacePath } from "./playerAudioMath";
import type { CarState } from "../vehicles/carPhysics";

const K = CONFIG.audio;
const DIR = "/assets/audio/sfx/";
const FILES = {
  stoneL: ["stone-L1.ogg", "stone-L2.ogg", "stone-L3.ogg"],
  stoneR: ["stone-R1.ogg", "stone-R2.ogg", "stone-R3.ogg"],
  stepL: ["step-L1.ogg", "step-L2.ogg", "step-L3.ogg"],
  stepR: ["step-R1.ogg", "step-R2.ogg", "step-R3.ogg"],
  thwip: ["thwip-3.mp3", "thwip-4.mp3", "thwip-5.mp3"],
  rustle: ["rustle-01.mp3", "rustle-02.mp3", "rustle-03.mp3", "rustle-04.mp3"],
  air: ["air.ogg"],
} as const;
type Bank = keyof typeof FILES;
type Bus = "steps" | "web" | "impacts" | "horns" | "voices";
const BUSES: readonly Bus[] = ["steps", "web", "impacts", "horns", "voices"];
const BANK_BUS: Record<Bank, Bus> = { stoneL: "steps", stoneR: "steps", stepL: "steps", stepR: "steps", rustle: "steps", thwip: "web", air: "web" };
interface Motion { hs: number; speed: number; grounded: boolean; swinging: boolean; riding: boolean; shots: number }
const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!;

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

/** Recorded sound effects (CC0, see CREDITS.md): footsteps that change between grass and pavement, web thwip, wind rush in the air, rustling leaves near trees. */
export class PlayerAudio implements System {
  readonly runWhenPaused = true;
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private bus: Partial<Record<Bus, GainNode>> = {}; // one slider each in the Sound tab, all feed the master
  private mix: Mix | undefined;
  private banks: Partial<Record<Bank, AudioBuffer[]>> = {};
  private air: { gain: GainNode; src: AudioBufferSourceNode } | null = null;
  private tire: { gain: GainNode; filter: BiquadFilterNode; noise: AudioBuffer } | null = null;
  private meteorWind: { src: AudioBufferSourceNode; filter: BiquadFilterNode; gain: GainNode } | null = null;
  private engine: { gain: GainNode; osc: OscillatorNode } | null = null;
  private scrapeCool = 0;
  private volume: number;
  private paused = false;
  private focused = isTabAudioActive();
  private readonly unwatch: () => void;
  private stepT = 0;
  private rustleT = 0;
  private lastShots = 0;
  private left = false;
  private surface: SurfaceMap | null = null;

  constructor(events: EventBus, volume: number, mix: Mix | undefined, private motion: () => Motion, private pos: () => { x: number; y: number; z: number }, private colliders: Colliders, private indoors: () => boolean, private car: () => Readonly<CarState> | null = () => null) {
    this.volume = volume;
    this.mix = mix;
    events.on("settingsChanged", (s) => { this.volume = s.volume; this.mix = s.mix; this.setMaster(); });
    events.on("pauseChanged", ({ paused }) => { this.paused = paused; this.setMaster(); });
    this.unwatch = watchTabAudio((on) => { this.focused = on; this.setMaster(); });
    events.on("speech", (line) => this.babble(line));
    events.on("meteorApproach", ({ strength }) => this.meteorApproach(strength));
    events.on("meteorImpact", ({ strength }) => {
      if (strength > 0) this.bop(false, K.meteor.impact, strength);
    });
    events.on("bop", ({ slap }) => this.bop(slap));
    events.on("ballHit", ({ x, z, hard }) => {
      const me = this.pos(), near = 1 - Math.hypot(x - me.x, z - me.z) / CONFIG.lawnGames.soundM;
      if (near > 0) this.bop(false, K.ball, near * (0.4 + 0.6 * hard));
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
    await Promise.all((Object.keys(FILES) as Bank[]).map(async (k) => {
      this.banks[k] = await Promise.all(FILES[k].map(async (f) => {
        try { return await ctx.decodeAudioData(await (await fetch(DIR + f)).arrayBuffer()); } catch { return null; }
      })).then((list) => list.filter((b): b is AudioBuffer => b !== null));
    }));
    const wind = this.banks.air?.[0];
    if (wind) {
      const src = ctx.createBufferSource(), gain = ctx.createGain();
      src.buffer = wind; src.loop = true; gain.gain.value = 0;
      src.connect(gain).connect(this.bus.web!); src.start(0, Math.random() * wind.duration);
      this.air = { gain, src };
    }
    // Synthesized tire squeal (looped filtered noise) and warm lowpass engine rumble, silent unless driving.
    const tLen = Math.ceil(ctx.sampleRate * 0.5), tBuf = ctx.createBuffer(1, tLen, ctx.sampleRate), tData = tBuf.getChannelData(0);
    for (let i = 0; i < tLen; i++) tData[i] = Math.random() * 2 - 1;
    const tSrc = ctx.createBufferSource(), tFilt = ctx.createBiquadFilter(), tGain = ctx.createGain();
    tSrc.buffer = tBuf; tSrc.loop = true; tFilt.type = "bandpass"; tFilt.frequency.value = K.tire.baseHz; tFilt.Q.value = K.tire.q; tGain.gain.value = 0;
    tSrc.connect(tFilt).connect(tGain).connect(this.bus.impacts!); tSrc.start();
    this.tire = { gain: tGain, filter: tFilt, noise: tBuf };
    const eOsc = ctx.createOscillator(), eFilt = ctx.createBiquadFilter(), eGain = ctx.createGain();
    eOsc.type = "sawtooth"; eOsc.frequency.value = K.engine.baseHz; eFilt.type = "lowpass"; eFilt.frequency.value = K.engine.cutoff; eGain.gain.value = 0;
    eOsc.connect(eFilt).connect(eGain).connect(this.bus.horns!); eOsc.start();
    this.engine = { gain: eGain, osc: eOsc };
    try { this.surface = new SurfaceMap(await worldJson<SurfacePath[]>("paths.json"), K.step.hardEdge); } catch { /* no paths: everything is grass */ }
    this.ctx = ctx; // update() starts once everything is decoded
    this.setMaster();
    if (!this.paused && this.focused) void ctx.resume();
  }

  private play(bank: Bank, gain: number, rate = 1): void {
    const ctx = this.ctx, buf = this.banks[bank] ? pick(this.banks[bank]!) : null;
    if (!ctx || !buf || this.paused || !this.focused) return;
    const src = ctx.createBufferSource(), g = ctx.createGain();
    src.buffer = buf; src.playbackRate.value = rate; g.gain.value = gain;
    src.connect(g).connect(this.bus[BANK_BUS[bank]]!); src.start();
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
    if (!ctx || !this.tire) return;
    if (strength <= 0) {
      this.meteorWind?.src.stop();
      this.meteorWind = null;
      return;
    }
    const M = K.meteor;
    if (!this.meteorWind) {
      const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      src.buffer = this.tire.noise;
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
    gain.gain.setTargetAtTime(strength * M.approachGain, ctx.currentTime, M.smoothingSec);
    filter.frequency.setTargetAtTime(M.approachLowHz + strength * (M.approachHighHz - M.approachLowHz), ctx.currentTime, M.smoothingSec);
  }

  /** Synthesized so there is no asset to credit: a slap is a sharp burst of bright noise, a punch a crack over a falling thump. */
  private bop(slap: boolean, thud: { [K in keyof typeof CONFIG.audio.thud]: number } = K.thud, volume = 1): void {
    const ctx = this.ctx;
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

  /** Two sawtooth horn notes. Quieter the farther the horn is from you, above or below included. */
  private honk({ x, y, z }: GameEvents["honk"]): void {
    const ctx = this.ctx, H = K.honk, me = this.pos(), near = earGain(x - me.x, y - me.y, z - me.z, H.range, K.heightSlackM);
    if (!ctx || this.paused || !this.focused || near <= 0) return;
    const t = ctx.currentTime, g = ctx.createGain(), lp = ctx.createBiquadFilter(), detune = 0.94 + Math.random() * 0.12;
    lp.type = "lowpass"; lp.frequency.value = 1800;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(H.gain * near, t + 0.02); g.gain.setValueAtTime(H.gain * near, t + H.sec - 0.06); g.gain.linearRampToValueAtTime(0, t + H.sec);
    g.connect(lp).connect(this.bus.horns!);
    for (const hz of H.hz) { const o = ctx.createOscillator(); o.type = "sawtooth"; o.frequency.value = hz * detune; o.connect(g); o.start(t); o.stop(t + H.sec); }
  }

  /** A hit in a car: a dull noise burst, a falling thump and a metal clang, louder the harder the hit. */
  private crash(force: number): void {
    const ctx = this.ctx, C = K.crash;
    if (!ctx || this.paused || !this.focused) return;
    const t = ctx.currentTime, vol = 0.4 + 0.6 * force;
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

  /** Glancing scrape along a wall in a car: crisp bandpass noise burst, rate-limited so sliding along a curb rattles naturally. */
  private scrape(force: number): void {
    const ctx = this.ctx, S = K.scrape;
    if (!ctx || this.paused || !this.focused || this.scrapeCool > 0) return;
    this.scrapeCool = S.cooldownSec;
    const t = ctx.currentTime, buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * S.sec), ctx.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const noise = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
    noise.buffer = buf; bp.type = "bandpass"; bp.frequency.value = S.hz * (0.85 + Math.random() * 0.3); bp.Q.value = S.q;
    g.gain.value = S.gain * Math.min(1, Math.max(0.25, force));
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
      const p = this.pos(), hard = this.indoors() || this.surface?.at(p.x, p.z) === "hard";
      this.play(hard ? (this.left ? "stoneL" : "stoneR") : this.left ? "stepL" : "stepR", running ? K.step.runGain : K.step.gain, (running ? 1.15 : 1) * (0.94 + Math.random() * 0.12));
    } else if (!Number.isFinite(every)) this.stepT = 0.05;
    // Web shot.
    if (m.shots !== this.lastShots) { this.lastShots = m.shots; this.play("thwip", K.thwip.gain, 0.95 + Math.random() * 0.1); }
    // Wind rush while flying through the air, faster playback and louder with speed.
    if (this.air) {
      this.air.gain.gain.setTargetAtTime(airGain(m.speed, !m.grounded || m.swinging, K.air.minSpeed, K.air.fullSpeed) * K.air.gain, t, 0.15);
      this.air.src.playbackRate.setTargetAtTime(0.9 + smooth(K.air.minSpeed, K.air.fullSpeed, m.speed) * 0.4, t, 0.3);
    }
    // Leaves: random rustles near trees, louder the closer the trunk.
    const p = this.pos(), near = rustleGain(this.colliders.nearestTree(p.x, p.z, K.rustle.range), K.rustle.range);
    this.rustleT -= dt;
    if (near > 0.05 && this.rustleT <= 0) {
      this.rustleT = K.rustle.minGapSec + Math.random() * (K.rustle.maxGapSec - K.rustle.minGapSec);
      this.play("rustle", near * K.rustle.gain, 0.9 + Math.random() * 0.2);
    }
    // Car tire squeal and engine pitch while driving.
    const cs = this.car();
    if (this.tire && this.engine) {
      if (cs) {
        const sp = Math.hypot(cs.vLong, cs.vLat);
        const sq = tireSqueal(Math.max(cs.skidF, cs.skidR), sp, K.tire.minSkid, K.tire.fullSkid, K.tire.minSpeed, K.tire.fullSpeed, K.tire.baseHz, K.tire.spanHz);
        this.tire.gain.gain.setTargetAtTime(sq.gain * K.tire.gain, t, 0.05);
        this.tire.filter.frequency.setTargetAtTime(sq.hz, t, 0.05);
        const eng = engineTone(cs.rpm, CONFIG.carPhysics.idleRpm, CONFIG.speedo.maxRpm, K.engine.baseHz, K.engine.spanHz, sp);
        this.engine.gain.gain.setTargetAtTime(eng.gain * K.engine.gain, t, 0.08);
        this.engine.osc.frequency.setTargetAtTime(eng.hz, t, 0.06);
      } else {
        this.tire.gain.gain.setTargetAtTime(0, t, 0.06);
        this.engine.gain.gain.setTargetAtTime(0, t, 0.08);
      }
    }
  }

  dispose(): void {
    this.unwatch();
    void this.ctx?.close();
  }
}
