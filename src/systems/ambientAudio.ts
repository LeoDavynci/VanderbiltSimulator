import { isTabAudioActive, watchTabAudio } from "../core/audioFocus";
import { CONFIG } from "../core/config";
import type { EventBus } from "../core/events";
import type { System } from "../core/game";
import { mixLevel } from "../core/mixer";
import { ambientAudible, ambientGains, isAmbientDay, owlCallNotes, stepFade } from "./ambientAudioMath";

const K = CONFIG.audio;
const LAYERS = [
  { src: "/assets/audio/wind-birds.ogg", gain: K.wind },
  { src: "/assets/audio/birds.ogg", gain: K.birds },
] as const;

/** Looping outdoor nature bed: daytime wind/birds from recordings, nighttime breeze and synthesized owls; silenced indoors or when the tab loses focus. */
export class AmbientAudio implements System {
  readonly runWhenPaused = true;
  private readonly els = LAYERS.map((l) => Object.assign(new Audio(l.src), { loop: true, preload: "none" }));
  private volume: number;
  private started = false;
  private focused = isTabAudioActive();
  private indoors = false;
  private day: boolean;
  private dayMix: number;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private breezeGain: GainNode | null = null;
  private owlBus: GainNode | null = null;
  private owlT = 1.5;
  private readonly unwatch: () => void;

  constructor(events: EventBus, volume: number, private hour: () => number = () => 12) {
    this.volume = volume;
    this.day = isAmbientDay(this.hour());
    this.dayMix = this.day ? 1 : 0;
    this.apply();
    events.on("settingsChanged", (s) => { this.volume = s.volume * mixLevel(s.mix, "ambience"); this.syncFocus(); });
    events.on("indoorsChanged", ({ indoors }) => { this.indoors = indoors; this.syncFocus(); });
    this.unwatch = watchTabAudio((on) => { this.focused = on; this.syncFocus(); });
    const start = () => {
      if (this.started) return;
      this.started = true;
      window.removeEventListener("pointerdown", start); window.removeEventListener("keydown", start);
      this.buildNightSynth();
      this.syncDayLayers();
      this.syncFocus();
    };
    window.addEventListener("pointerdown", start); window.addEventListener("keydown", start);
  }

  private get audible(): boolean { return ambientAudible(this.focused, this.indoors); }

  private buildNightSynth(): void {
    if (this.ctx) return;
    const ctx = new AudioContext();
    const master = ctx.createGain();
    master.gain.value = this.audible ? this.volume : 0;
    master.connect(ctx.destination);
    const owlBus = ctx.createGain();
    const g = ambientGains(this.audible, this.day, this.dayMix);
    owlBus.gain.value = g.night;
    owlBus.connect(master);
    // Gentle filtered brown-ish noise for nighttime breeze without any bird chirps.
    const len = Math.ceil(ctx.sampleRate * 2), buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.04 * (Math.random() * 2 - 1)) / 1.04; data[i] = Math.max(-1, Math.min(1, last * 4)); }
    const src = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), bg = ctx.createGain();
    src.buffer = buf; src.loop = true; lp.type = "lowpass"; lp.frequency.value = K.nightWind.cutoffHz;
    bg.gain.value = g.night * K.nightWind.gain;
    src.connect(lp).connect(bg).connect(master); src.start();
    this.ctx = ctx; this.master = master; this.breezeGain = bg; this.owlBus = owlBus;
  }

  private syncFocus(): void {
    this.apply();
    this.syncDayLayers();
    if (!this.ctx) return;
    const needed = this.audible && this.started && this.volume > 0 && !this.day;
    if (needed) { if (this.ctx.state === "suspended") void this.ctx.resume(); }
    else if (this.ctx.state === "running") void this.ctx.suspend();
  }

  private syncDayLayers(): void {
    if (!this.started) return;
    const active = ambientGains(this.audible, this.day, this.dayMix).day > 0.001;
    for (const a of this.els) {
      if (active) { if (a.paused) void a.play().catch(() => { this.started = false; }); }
      else if (!a.paused) a.pause();
    }
  }

  private apply(): void {
    const base = this.audible ? this.volume : 0;
    const g = ambientGains(this.audible, this.day, this.dayMix);
    this.els.forEach((a, i) => { a.volume = Math.min(1, Math.max(0, base * LAYERS[i]!.gain * g.day)); });
    if (this.master) this.master.gain.value = base;
    if (this.breezeGain) this.breezeGain.gain.value = g.night * K.nightWind.gain;
    if (this.owlBus) this.owlBus.gain.value = g.night;
  }

  private playOwl(): void {
    const ctx = this.ctx, owlBus = this.owlBus;
    if (!ctx || !owlBus || !this.audible || this.day || this.volume <= 0) return;
    const O = K.owl, t0 = ctx.currentTime + 0.03;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = O.cutoffHz;
    if (typeof ctx.createStereoPanner === "function") {
      const pan = ctx.createStereoPanner();
      pan.pan.value = (Math.random() * 2 - 1) * O.panMax;
      lp.connect(pan).connect(owlBus);
    } else lp.connect(owlBus);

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
    if (day !== this.day || next !== this.dayMix) {
      this.day = day;
      this.dayMix = next;
      this.syncFocus();
    }
    if (!this.started || !this.audible || day || this.dayMix > 0.001) {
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
