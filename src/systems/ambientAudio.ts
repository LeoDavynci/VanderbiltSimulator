import { isTabAudioActive, watchTabAudio } from "../core/audioFocus";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { mixLevel } from "../core/mixer";
import { loadBanks, loopTake, pick, takes, vary, type Banks } from "../core/recordings";
import { renderStreet, streetMix } from "./broadwayStreetMusic";
import { renderBroadway } from "./broadwayMusic";
import { background, ambientGains, isAmbientDay, owlCallNotes, stepFade } from "./ambientAudioMath";

const K = CONFIG.audio;
const LAYERS = [
  { src: "/assets/audio/wind-birds.ogg", gain: K.wind },
  { src: "/assets/audio/birds.ogg", gain: K.birds },
] as const;
const NIGHT_FILES = { night: ["night.ogg"], owl: takes("owl", 3) } as const; // fetched on the first night outdoors

/** Campus nature and the Broadway band share an audio context and the ambience slider. */
export class AmbientAudio implements System {
  readonly runWhenPaused = true;
  private readonly els = LAYERS.map((l) => Object.assign(new Audio(l.src), { loop: true, preload: "none" }));
  private volume: number;
  private started = false;
  private focused = isTabAudioActive();
  private indoors = false;
  private area: ReturnType<typeof background>;
  private band?: { gain: GainNode; filter: BiquadFilterNode; source: AudioBufferSourceNode; inside: boolean };
  private tracks: Partial<Record<"bar" | "street", AudioBuffer>> = {};
  private mixTimer = 0;
  private paused = false;
  private day: boolean;
  private dayMix: number;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private breezeGain: GainNode | null = null;
  private owlBus: GainNode | null = null;
  private banks: Banks<keyof typeof NIGHT_FILES> = {};
  private nightLoad: Promise<void> | null = null;
  private owlT = 1.5;
  private readonly unwatch: () => void;

  constructor(events: EventBus, volume: number, private hour: () => number = () => 12, private campus = () => true, private bar = () => false, private position = () => ({ x: 0, z: 0 })) {
    this.area = background(this.campus(), false, false);
    this.volume = volume;
    this.day = isAmbientDay(this.hour());
    this.dayMix = this.day ? 1 : 0;
    this.apply();
    events.on("settingsChanged", (s) => { this.volume = s.volume * mixLevel(s.mix, "ambience"); this.syncFocus(); });
    events.on("pauseChanged", ({ paused }) => { this.paused = paused; this.syncFocus(); });
    events.on("indoorsChanged", ({ indoors }) => { this.indoors = indoors; this.syncFocus(); });
    this.unwatch = watchTabAudio((on) => { this.focused = on; this.syncFocus(); });
    const start = () => {
      if (this.started) return;
      this.started = true;
      window.removeEventListener("pointerdown", start); window.removeEventListener("keydown", start);
      this.buildContext();
      this.syncFocus();
    };
    window.addEventListener("pointerdown", start); window.addEventListener("keydown", start);
  }

  private get natureAudible(): boolean { return this.area === "nature" && this.focused && !this.paused; }

  private buildContext(): void {
    if (this.ctx) return;
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = this.natureAudible ? this.volume : 0;
    master.connect(ctx.destination);
    const owlBus = ctx.createGain();
    const g = ambientGains(this.natureAudible, this.day, this.dayMix);
    owlBus.gain.value = g.night;
    owlBus.connect(master);
    const bg = ctx.createGain();
    bg.gain.value = g.night;
    bg.connect(master);
    this.ctx = ctx; this.master = master; this.breezeGain = bg; this.owlBus = owlBus;
  }

  /** Wind in the trees, or gentle filtered brown-ish noise without the recording. */
  private async loadNight(ctx: AudioContext, out: GainNode): Promise<void> {
    await loadBanks(ctx, NIGHT_FILES, this.banks);
    const level = ctx.createGain(), wind = this.banks.night?.[0];
    level.connect(out);
    if (wind) { level.gain.value = K.recorded.night; loopTake(level, wind); return; }
    const len = Math.ceil(ctx.sampleRate * 2), buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04; data[i] = Math.max(-1, Math.min(1, last * 4)); }
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = K.nightWind.cutoffHz; lp.connect(level);
    level.gain.value = K.nightWind.gain; loopTake(lp, buf);
  }

  private syncFocus(): void {
    this.area = background(this.campus(), this.indoors, this.bar());
    this.apply();
    this.syncDayLayers();
    if (!this.ctx) return;
    const needed = this.natureAudible && this.started && this.volume > 0 && !this.day;
    if (needed && this.breezeGain) this.nightLoad ??= this.loadNight(this.ctx, this.breezeGain);
    const music = this.focused && !this.paused && this.volume > 0 && (this.area === "street" || this.area === "bar");
    const inside = this.area === "bar";
    if (this.band && (!music || this.band.inside !== inside)) {
      this.band.source.stop();
      this.band.gain.disconnect();
      this.band = undefined;
    }
    if (music && !this.band) {
      const ctx = this.ctx, key = inside ? "bar" : "street";
      let buffer = this.tracks[key];
      if (!buffer) {
        const samples = inside ? renderBroadway() : renderStreet();
        buffer = ctx.createBuffer(1, samples.length, K.broadway.sampleRate);
        buffer.getChannelData(0).set(samples);
        this.tracks[key] = buffer;
      }
      const filter = ctx.createBiquadFilter(), gain = ctx.createGain();
      gain.gain.value = 0;
      filter.connect(gain).connect(ctx.destination);
      this.band = { filter, gain, inside, source: loopTake(filter, buffer) };
    }
    this.mixMusic();
    if (needed || music) { if (this.ctx.state === "suspended") void this.ctx.resume(); }
    else if (this.ctx.state === "running") void this.ctx.suspend();
  }

  private mixMusic(): void {
    if (!this.band || !this.ctx) return;
    const m = K.broadway, t = this.ctx.currentTime;
    const mix = this.band.inside ? { hz: m.barHz, gain: m.barGain } : streetMix(this.position());
    this.band.filter.frequency.setTargetAtTime(mix.hz, t, m.easeSec);
    this.band.gain.gain.setTargetAtTime(this.volume * mix.gain, t, m.easeSec);
    this.mixTimer = m.easeSec;
  }

  private syncDayLayers(): void {
    if (!this.started) return;
    const active = ambientGains(this.natureAudible, this.day, this.dayMix).day > 0.001;
    for (const a of this.els) {
      // A quick trip can interrupt a pending play without invalidating the audio context.
      if (active && a.paused) void a.play().catch(() => {});
      else if (!active && !a.paused) a.pause();
    }
  }

  private apply(): void {
    const base = this.natureAudible ? this.volume : 0;
    const g = ambientGains(this.natureAudible, this.day, this.dayMix);
    this.els.forEach((a, i) => { a.volume = Math.min(1, Math.max(0, base * LAYERS[i]!.gain * g.day)); });
    if (this.master) this.master.gain.value = base;
    if (this.breezeGain) this.breezeGain.gain.value = g.night;
    if (this.owlBus) this.owlBus.gain.value = g.night;
  }

  private playOwl(): void {
    const ctx = this.ctx, owlBus = this.owlBus;
    if (!ctx || !owlBus || !this.natureAudible || this.day || this.volume <= 0) return;
    const O = K.owl, t0 = ctx.currentTime + 0.03, call = pick(this.banks.owl ?? []);
    let out: AudioNode = owlBus;
    if (typeof ctx.createStereoPanner === "function") {
      const pan = ctx.createStereoPanner();
      pan.pan.value = (Math.random() * 2 - 1) * O.panMax;
      pan.connect(owlBus); out = pan;
    }
    if (call) {
      const src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = call; src.playbackRate.value = vary(K.vary.rate); g.gain.value = K.recorded.owl * vary(K.vary.gain);
      src.connect(g).connect(out); src.start(t0);
      return;
    }
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = O.cutoffHz; lp.connect(out);

    const pitch = O.hz * (0.94 + Math.random() * 0.12);
    for (const n of owlCallNotes(pitch, O.gain)) {
      const start = t0 + n.delaySec, end = start + n.durSec;
      const g = ctx.createGain(), osc = ctx.createOscillator(), over = ctx.createOscillator(), og = ctx.createGain();
      osc.type = "sine"; over.type = "triangle"; og.gain.value = 0.14;
      osc.frequency.setValueAtTime(n.startHz, start);
      osc.frequency.exponentialRampToValueAtTime(n.endHz, end);
      over.frequency.setValueAtTime(n.startHz * 2, start);
      over.frequency.exponentialRampToValueAtTime(n.endHz * 2, end);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(Math.max(0.0002, n.gain), start + Math.min(0.045, n.durSec * 0.3));
      g.gain.exponentialRampToValueAtTime(0.0001, end);
      osc.connect(g); over.connect(og).connect(g); g.connect(lp);
      osc.start(start); over.start(start); osc.stop(end + 0.02); over.stop(end + 0.02);
    }
  }

  update(dt: number): void {
    const day = isAmbientDay(this.hour()), next = stepFade(this.dayMix, day ? 1 : 0, K.nightWind.fadeSec, dt);
    const area = background(this.campus(), this.indoors, this.bar());
    if (area !== this.area || day !== this.day || next !== this.dayMix) {
      this.day = day;
      this.dayMix = next;
      this.syncFocus();
    }
    if (this.band && !this.band.inside && (this.mixTimer -= dt) <= 0) this.mixMusic();
    if (!this.started || !this.natureAudible || this.volume <= 0 || day || this.dayMix > 0.001) {
      if (day) this.owlT = 1.5;
      return;
    }
    this.owlT -= dt;
    if (this.owlT <= 0) {
      this.owlT = K.owl.minGapSec + Math.random() * (K.owl.maxGapSec - K.owl.minGapSec);
      this.playOwl();
    }
  }

  dispose(): void {
    this.unwatch();
    for (const a of this.els) a.pause();
    void this.ctx?.close();
  }
}
